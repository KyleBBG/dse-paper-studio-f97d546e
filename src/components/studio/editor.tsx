import {
  cloneElement,
  isValidElement,
  useId,
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  ChevronLeft as AlignLeft,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  GripVertical,
  ListChecks,
  ListPlus,
  Minus,
  Plus,
  Settings2,
  SquarePen,
  Table2,
  TextCursorInput,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  answerLines,
  choices,
  createBlock,
  duplicateBlock,
  labels,
  matchLetters,
  numberBlocks,
  numberTextSections,
  truths,
  type Block,
  type BlockType,
  type Choice,
  type PaperPart,
  type PaperSettings,
  type ReadingText,
  type Truth,
} from "@/lib/paper";

export function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {isValidElement(children)
        ? cloneElement(children as ReactElement<{ id?: string }>, { id })
        : children}
    </div>
  );
}

const blockIcons: Record<BlockType, typeof AlignLeft> = {
  section: AlignLeft,
  short: AlignLeft,
  mc: ListChecks,
  tf: ListChecks,
  cloze: TextCursorInput,
  proof: SquarePen,
  matching: ListPlus,
  table: Table2,
};

function blockSummary(block: Block): string {
  const firstLine = block.text.split("\n")[0]?.trim() || "";
  const marksTag = block.marks > 0 ? `(${block.marks}m)` : "";
  if (block.type === "mc") {
    return `${marksTag} ${firstLine} · Ans: ${block.correct}`.trim();
  }
  if (block.type === "tf") {
    const ans = block.statements.map((s) => s.answer).join(", ");
    return `${marksTag} ${block.statements.length} statements${ans ? ` (${ans})` : ""}`.trim();
  }
  if (block.type === "cloze") {
    const blanks = parseAnswers(block.text);
    return `${marksTag} ${blanks} ${blanks === 1 ? "blank" : "blanks"} · ${firstLine}`.trim();
  }
  if (block.type === "proof") {
    const items = block.proofRows.filter((r) => !r.example).length;
    return `${marksTag} ${items} ${items === 1 ? "item" : "items"} · ${firstLine}`.trim();
  }
  if (block.type === "matching") {
    const items = block.matchingPairs.filter((p) => !p.example).length;
    return `${marksTag} ${items} ${items === 1 ? "item" : "items"} · ${firstLine}`.trim();
  }
  if (block.type === "table") {
    return `${marksTag} ${block.tableRows.length} rows × ${block.tableHead.length || block.tableRows[0]?.cells.length || 0} cols`.trim();
  }
  return `${marksTag} ${firstLine}`.trim();
}

export function Editor({
  blocks,
  setBlocks,
  texts,
  setTexts,
  settings,
  setSettings,
  reading,
  parts,
  activeIndex,
  setActiveIndex,
  addPart,
  removePart,
  movePart,
  onRenamePart,
  markCustomized,
  onOpenReading,
  onSelectPart,
  textNumberOffsets,
}: {
  blocks: Block[];
  setBlocks: (b: Block[]) => void;
  texts: ReadingText[];
  setTexts: (t: ReadingText[]) => void;
  settings: PaperSettings;
  setSettings: (p: PaperSettings) => void;
  reading: boolean;
  parts: PaperPart[];
  activeIndex: number;
  setActiveIndex: (i: number) => void;
  addPart: () => void;
  removePart: (index: number) => void;
  movePart: (from: number, to: number) => void;
  onRenamePart?: (index: number, label: string) => void;
  markCustomized?: (field: string) => void;
  onOpenReading?: () => void;
  onSelectPart?: (index: number) => void;
  textNumberOffsets?: number[];
}) {
  const [details, setDetails] = useState(true);
  const [open, setOpen] = useState("q4");
  const [menu, setMenu] = useState(false);
  const [editingLabel, setEditingLabel] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  useEffect(() => {
    if (!confirmRemove) return;
    const timer = setTimeout(() => setConfirmRemove(null), 3000);
    return () => clearTimeout(timer);
  }, [confirmRemove]);

  const safeIndex = Math.min(activeIndex, Math.max(0, parts.length - 1));
  const activePart = parts[safeIndex];
  const currentPartLabel = activePart?.label || settings.partLabel || "A";
  const endOfPaperChecked = Boolean(settings.showEndOfPaper);

  const applyPartLabel = (index: number, nextLabel: string) => {
    if (onRenamePart) {
      onRenamePart(index, nextLabel);
      return;
    }
    if (index === safeIndex) {
      setSettings({ ...settings, partLabel: nextLabel });
    }
  };

  const update = (id: string, patch: Partial<Block>) =>
    setBlocks(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  const reorder = (index: number, direction: number) => {
    const next = [...blocks];
    const current = next[index];
    const other = next[index + direction];
    if (!current || !other) return;
    next[index] = other;
    next[index + direction] = current;
    setBlocks(next);
  };

  const moveText = (index: number, direction: number) => {
    const next = [...texts];
    const current = next[index];
    const other = next[index + direction];
    if (!current || !other) return;
    next[index] = other;
    next[index + direction] = current;
    setTexts(next);
  };

  const add = (type: BlockType) => {
    const block = createBlock(type);
    setBlocks([...blocks, block]);
    setOpen(block.id);
    setMenu(false);
  };

  const duplicate = (index: number) => {
    const copy = duplicateBlock(blocks[index]!);
    const next = [...blocks];
    next.splice(index + 1, 0, copy);
    setBlocks(next);
    setOpen(copy.id);
  };

  const changeText = (id: string, patch: Partial<ReadingText>) =>
    setTexts(texts.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const questionCount = blocks.filter((b) => b.type !== "section").length;
  const sectionCount = blocks.filter((b) => b.type === "section").length;
  const hasOpenBlock = Boolean(open) && blocks.some((b) => b.id === open);

  return (
    <aside className="editor-panel">
      <div className="editor-heading">
        <div className="eyebrow">
          <span className="live-dot" />
          Paper editor
        </div>
        <h1>{reading ? "Reading passages" : "Question-answer book"}</h1>
        <p>
          {reading
            ? `${texts.length} ${texts.length === 1 ? "text" : "texts"}`
            : `${questionCount} questions`}
          <span className="mx-2">·</span>Part {currentPartLabel}
          {!reading && (
            <>
              <span className="mx-2">·</span>
              {blocks.reduce((n, b) => n + b.marks, 0)} marks
            </>
          )}
        </p>
      </div>
      <div className="editor-scroll">
        {!reading && sectionCount > texts.length && (
          <div className="sync-banner" role="status">
            <span>
              This part has {sectionCount} text {sectionCount === 1 ? "divider" : "dividers"} but
              only {texts.length} reading {texts.length === 1 ? "text" : "texts"}.
            </span>
            <span className="sync-banner-actions">
              <Button variant="outline" size="sm" onClick={() => onOpenReading?.()}>
                <BookOpen size={12} />
                Review texts
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setTexts([
                    ...texts,
                    { id: crypto.randomUUID(), title: "Untitled passage", body: "" },
                  ])
                }
              >
                <Plus size={12} />
                Add text
              </Button>
            </span>
          </div>
        )}
        <div className="part-tabs" role="tablist" aria-label="Paper parts">
          {parts.map((part, i) => {
            const active = i === safeIndex;
            return (
              <Button
                key={part.id}
                role="tab"
                aria-selected={active}
                variant="ghost"
                data-active={active}
                data-dragging={dragIndex === i || undefined}
                data-drop-target={dropIndex === i && dragIndex !== i ? true : undefined}
                draggable={!editingLabel}
                onDragStart={(e) => {
                  setDragIndex(i);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(i));
                }}
                onDragOver={(e) => {
                  if (dragIndex === null) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dropIndex !== i) setDropIndex(i);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null) movePart(dragIndex, i);
                  setDragIndex(null);
                  setDropIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDropIndex(null);
                }}
                onClick={() => {
                  setActiveIndex(i);
                  onSelectPart?.(i);
                  setEditingLabel(false);
                }}
              >
                {editingLabel && active ? (
                  <input
                    className="part-label-input"
                    aria-label="Part label"
                    maxLength={6}
                    value={part.label}
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => applyPartLabel(i, e.target.value)}
                    onBlur={() => setEditingLabel(false)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setEditingLabel(false);
                    }}
                  />
                ) : (
                  <span
                    className="part-label-text"
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setEditingLabel(true);
                    }}
                  >
                    {part.label || `Part ${i + 1}`}
                  </span>
                )}
                {parts.length > 1 && (
                  <span
                    role="button"
                    tabIndex={0}
                    className="part-remove"
                    data-confirm={confirmRemove === part.id || undefined}
                    title={
                      confirmRemove === part.id
                        ? "Click again to delete"
                        : `Remove part ${part.label}`
                    }
                    aria-label={
                      confirmRemove === part.id
                        ? `Confirm remove part ${part.label}`
                        : `Remove part ${part.label}`
                    }
                    onBlur={() => setConfirmRemove((c) => (c === part.id ? null : c))}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirmRemove === part.id) {
                        setConfirmRemove(null);
                        if (parts.length > 1) removePart(i);
                      } else {
                        setConfirmRemove(part.id);
                        e.currentTarget.focus();
                      }
                    }}
                  >
                    {confirmRemove === part.id ? "Sure?" : <Trash2 size={11} />}
                  </span>
                )}
              </Button>
            );
          })}
          <Button
            variant="ghost"
            className="part-add"
            title="Add part"
            aria-label="Add part"
            onClick={addPart}
          >
            <Plus size={13} />
          </Button>
        </div>
        <Button
          variant="ghost"
          className="details-toggle"
          onClick={() => setDetails(!details)}
          aria-expanded={details}
        >
          <span className="flex items-center gap-2">
            <Settings2 size={14} />
            Paper details
          </span>
          {details ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </Button>
        {details && (
          <div className="details-fields">
            <div className="field-row">
              <Field label="Exam title">
                <Input
                  value={settings.title}
                  onChange={(e) => setSettings({ ...settings, title: e.target.value })}
                />
              </Field>
              <Field label="Part badge">
                <Input
                  value={activePart?.label ?? settings.partLabel}
                  maxLength={6}
                  onChange={(e) => applyPartLabel(safeIndex, e.target.value)}
                />
              </Field>
            </div>
            <Field label="Header line 2 (subject)">
              <Input
                value={settings.language}
                onChange={(e) => setSettings({ ...settings, language: e.target.value })}
              />
            </Field>
            <Field label="Header line 3 (paper)">
              <Input
                value={settings.paperLine}
                onChange={(e) => {
                  setSettings({ ...settings, paperLine: e.target.value });
                  markCustomized?.("paperLine");
                }}
              />
            </Field>
            <Field label="Header line 4 (book type)">
              <Input
                value={settings.bookLine}
                onChange={(e) => setSettings({ ...settings, bookLine: e.target.value })}
              />
            </Field>
            <Field label="Part box subtitle">
              <Input
                value={settings.subtitle}
                onChange={(e) => setSettings({ ...settings, subtitle: e.target.value })}
              />
            </Field>
            <Field
              label={
                <span className="instruction-label">
                  <span>Instruction line</span>
                  <span className="marks-option">
                    <input
                      type="checkbox"
                      aria-label="Automatic instruction line"
                      checked={settings.autoInstruction}
                      onChange={(e) =>
                        setSettings({ ...settings, autoInstruction: e.target.checked })
                      }
                    />
                    Auto
                  </span>
                </span>
              }
            >
              <Input
                value={settings.instruction}
                readOnly={settings.autoInstruction}
                aria-readonly={settings.autoInstruction}
                title={
                  settings.autoInstruction
                    ? "Turn off Auto to edit the instruction manually"
                    : "Manual instruction"
                }
                onChange={(e) => setSettings({ ...settings, instruction: e.target.value })}
              />
            </Field>
            <div className="field-row">
              <Field label="Total marks">
                <div className="marks-toggle">
                  <label className="marks-option">
                    <input
                      type="checkbox"
                      checked={settings.autoMarks}
                      onChange={(e) => setSettings({ ...settings, autoMarks: e.target.checked })}
                    />
                    Auto
                  </label>
                  {!settings.autoMarks && (
                    <Input
                      value={settings.marksText}
                      onChange={(e) => setSettings({ ...settings, marksText: e.target.value })}
                      placeholder="42"
                    />
                  )}
                </div>
              </Field>
              <Field label="Start page no.">
                <Input
                  type="number"
                  min={1}
                  value={settings.startPage}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      startPage: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                />
              </Field>
            </div>
            <Field label="Margin warning">
              <Input
                value={settings.marginWarning}
                onChange={(e) => setSettings({ ...settings, marginWarning: e.target.value })}
              />
            </Field>
            <div className="field-row">
              <Field label="Footer prefix">
                <Input
                  value={settings.footerPrefix}
                  onChange={(e) => {
                    setSettings({ ...settings, footerPrefix: e.target.value });
                    markCustomized?.("footerPrefix");
                  }}
                />
              </Field>
              {!reading && (
                <Field
                  label={
                    <span className="instruction-label">
                      <span>End label</span>
                      <label className="marks-option">
                        <input
                          type="checkbox"
                          aria-label="Show END OF PAPER"
                          checked={endOfPaperChecked}
                          onChange={(e) =>
                            setSettings({ ...settings, showEndOfPaper: e.target.checked })
                          }
                        />
                        END OF PAPER
                      </label>
                    </span>
                  }
                >
                  <Input
                    value={settings.endLabel}
                    onChange={(e) => {
                      setSettings({ ...settings, endLabel: e.target.value });
                      markCustomized?.("endLabel");
                    }}
                  />
                </Field>
              )}
            </div>
            <Field label="Paper code (footer prefix helper)">
              <Input
                value={settings.code}
                onChange={(e) => {
                  setSettings({
                    ...settings,
                    code: e.target.value,
                    ...(!activePart?.customized?.includes("footerPrefix")
                      ? { footerPrefix: `${e.target.value}-` }
                      : {}),
                  });
                  markCustomized?.("code");
                }}
              />
            </Field>
          </div>
        )}
        <div className="blocks-label">
          <span>{reading ? "READING TEXTS" : "QUESTION BLOCKS"}</span>
          <span className="flex items-center gap-2">
            <span>{reading ? texts.length : blocks.length} blocks</span>
            {!reading && hasOpenBlock && (
              <button
                type="button"
                className="text-[11px] text-primary hover:underline cursor-pointer"
                onClick={() => setOpen("")}
              >
                Collapse all
              </button>
            )}
          </span>
        </div>
        {reading
          ? texts.map((text, index) => {
              const textLabel = (textNumberOffsets?.[safeIndex] ?? 1) + index;
              return (
                <div className="block-card is-open" key={text.id}>
                  <div className="block-bar">
                    <GripVertical className="block-grip" size={14} />
                    <span className="question-chip">T{textLabel}</span>
                    <strong className="flex-1 text-xs">Text {textLabel}</strong>
                    <div className="block-actions">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Move text up"
                        aria-label={`Move Text ${textLabel} up`}
                        disabled={index === 0}
                        onClick={() => moveText(index, -1)}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Move text down"
                        aria-label={`Move Text ${textLabel} down`}
                        disabled={index === texts.length - 1}
                        onClick={() => moveText(index, 1)}
                      >
                        <ArrowDown />
                      </Button>
                      <Button
                        variant="ghost"
