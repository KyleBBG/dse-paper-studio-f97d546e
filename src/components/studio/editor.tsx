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
  type MatchingLayout,
  type McMode,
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

const SUMMARY_MC_LABEL = "Summary MC (e.g. [A], [B] for __(i)__, __(ii)__ blanks)";
const SUMMARY_MC_PRESET_TEXT =
  "Complete the summary of paragraphs 1 by selecting the best option from the choices below.\nSkateboarding first became an Olympic sport at the Tokyo 2020 Olympics, and the spectators [B]. As a result, the sport [C] at the Paris Olympics in 2024.";
const SUMMARY_MC_PRESET_OPTIONS = [
  "made it popular | loved it | were shocked | responded negatively",
  "became more important | was more popular | appeared again | received attention",
];
const TICK_BOX_PRESET_TEXT =
  "According to paragraphs 4–6, which THREE statements are correct? Put a tick (✓) next to each of the three statements that are correct. Tick THREE boxes only.";
const TICK_BOX_PRESET_OPTIONS = () => [
  {
    id: crypto.randomUUID(),
    text: "Captive animals can develop mental health issues.",
    checked: true,
  },
  {
    id: crypto.randomUUID(),
    text: "Captive animals do not engage in natural play.",
    checked: false,
  },
  {
    id: crypto.randomUUID(),
    text: "Captive animals come to be viewed as inferior to humans.",
    checked: true,
  },
  {
    id: crypto.randomUUID(),
    text: "Captive animals require expensive food and medicine.",
    checked: false,
  },
  {
    id: crypto.randomUUID(),
    text: "Captive animals cannot perform natural behaviours.",
    checked: true,
  },
];

function resolveMcMode(block: Block): McMode {
  if (block.mcMode) return block.mcMode;
  return block.mcInline ? "summary" : "single";
}

function blockSummary(block: Block): string {
  const firstLine = block.text.split("\n")[0]?.trim() || "";
  const marksTag = block.marks > 0 ? `(${block.marks}m)` : "";
  if (block.type === "mc") {
    const mode = resolveMcMode(block);
    if (mode === "summary") {
      const blanks = parseAnswers(block.text);
      return `${marksTag} [${SUMMARY_MC_LABEL}] ${blanks} ${blanks === 1 ? "blank" : "blanks"} · ${firstLine}`.trim();
    }
    if (mode === "tick") {
      const items = block.tickOptions ?? [];
      const ticked = items.filter((t) => t.checked).length;
      return `${marksTag} [Tick boxes] ${ticked}/${items.length} ticked · ${firstLine}`.trim();
    }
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
    const layoutTag = block.matchingLayout === "top" ? " [Top choices]" : "";
    return `${marksTag}${layoutTag} ${items} ${items === 1 ? "item" : "items"} · ${firstLine}`.trim();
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
              <Field
                label={
                  <span className="instruction-label">
                    <span>{reading ? "End of part" : "End label"}</span>
                    <label className="marks-option">
                      <input
                        type="checkbox"
                        aria-label={
                          reading ? "Show END OF READING PASSAGES" : "Show END OF PAPER"
                        }
                        checked={endOfPaperChecked}
                        onChange={(e) =>
                          setSettings({ ...settings, showEndOfPaper: e.target.checked })
                        }
                      />
                      {reading ? "END OF READING PASSAGES" : "END OF PAPER"}
                    </label>
                  </span>
                }
              >
                <Input
                  value={
                    reading
                      ? `END OF READING PASSAGE FOR PART ${currentPartLabel}`
                      : settings.endLabel
                  }
                  readOnly={reading}
                  aria-readonly={reading}
                  onChange={(e) => {
                    if (reading) return;
                    setSettings({ ...settings, endLabel: e.target.value });
                    markCustomized?.("endLabel");
                  }}
                />
              </Field>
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
                        size="icon"
                        title="Delete text"
                        aria-label={`Delete Text ${textLabel}`}
                        onClick={() => setTexts(texts.filter((t) => t.id !== text.id))}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                  <div className="block-body">
                    <Field label="Headline">
                      <Input
                        placeholder="e.g. The heartbeat of a neighbourhood"
                        value={text.title}
                        onChange={(e) => changeText(text.id, { title: e.target.value })}
                      />
                    </Field>
                    <Field label="Passage">
                      <Textarea
                        rows={15}
                        placeholder="Paste or write the reading passage here. Separate paragraphs with a blank line..."
                        value={text.body}
                        onChange={(e) => changeText(text.id, { body: e.target.value })}
                      />
                    </Field>
                  </div>
                </div>
              );
            })
          : numberBlocks(
              numberTextSections(blocks, textNumberOffsets?.[safeIndex] ?? 1),
            ).map(({ block, number }, index) => {
              const expanded = open === block.id;
              const Icon = blockIcons[block.type];
              const mcMode = block.type === "mc" ? resolveMcMode(block) : "single";
              return (
                <div className={`block-card${expanded ? " is-open" : ""}`} key={block.id}>
                  <div className="block-bar">
                    <GripVertical className="block-grip" size={14} />
                    <Button
                      variant="ghost"
                      className="block-expand"
                      onClick={() => setOpen(expanded ? "" : block.id)}
                      aria-expanded={expanded}
                      aria-label={`Edit ${block.type === "section" ? block.text : `question ${number}`}`}
                    >
                      <span className="question-chip" data-type={block.type}>
                        {block.type === "section" ? <Icon size={12} /> : `Q${number}`}
                      </span>
                      <span className="block-kind">
                        {block.type === "section" ? block.text : labels[block.type]}
                      </span>
                    </Button>
                    <div className="block-actions">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Move block up"
                        aria-label={`Move block ${index + 1} up`}
                        disabled={index === 0}
                        onClick={() => reorder(index, -1)}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Move block down"
                        aria-label={`Move block ${index + 1} down`}
                        disabled={index === blocks.length - 1}
                        onClick={() => reorder(index, 1)}
                      >
                        <ArrowDown />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Duplicate block"
                        aria-label={`Duplicate block ${index + 1}`}
                        onClick={() => duplicate(index)}
                      >
                        <Copy />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Delete block"
                        aria-label={`Delete block ${index + 1}`}
                        onClick={() => setBlocks(blocks.filter((b) => b.id !== block.id))}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-5 p-0"
                      title={expanded ? "Collapse block" : "Expand block"}
                      onClick={() => setOpen(expanded ? "" : block.id)}
                    >
                      {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </Button>
                  </div>
                  {expanded ? (
                    <div className="block-body">
                      <Field
                        label={
                          block.type === "section"
                            ? "Section title"
                            : block.type === "cloze" ||
                                block.type === "table" ||
                                (block.type === "mc" && mcMode === "summary")
                              ? "Question and summary"
                              : "Question"
                        }
                      >
                        {block.type === "section" ? (
                          <Input
                            placeholder="e.g. Text 2"
                            value={block.text}
                            onChange={(e) => update(block.id, { text: e.target.value })}
                          />
                        ) : (
                          <Textarea
                            rows={
                              block.type === "cloze" ||
                              block.type === "table" ||
                              (block.type === "mc" && mcMode === "summary")
                                ? 6
                                : 3
                            }
                            placeholder={
                              block.type === "cloze"
                                ? "Complete the summary below.\nWrap each answer in [square brackets], e.g. Hong Kong’s [wet markets]..."
                                : block.type === "mc" && mcMode === "summary"
                                  ? "Complete the summary below by selecting the best option.\nSkateboarding first became an Olympic sport, and spectators [B]..."
                                  : "Enter the question prompt here..."
                            }
                            value={block.text}
                            onChange={(e) => update(block.id, { text: e.target.value })}
                          />
                        )}
                      </Field>
                      {block.type === "cloze" && (
                        <p className="text-[11px] text-muted-foreground">
                          Tip: Wrap answers in [square brackets] (e.g. [heritage]) to create
                          numbered blanks automatically.
                        </p>
                      )}
                      {block.type !== "section" && (
                        <div className="field-row">
                          <Field label="Marks">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              value={block.marks}
                              onChange={(e) =>
                                update(block.id, { marks: Math.max(0, Number(e.target.value)) })
                              }
                            />
                          </Field>
                          {block.type === "short" && (
                            <Field label="Answer lines">
                              <div className="stepper">
                                <Button
                                  variant="ghost"
                                  title="Fewer answer lines"
                                  aria-label="Fewer answer lines"
                                  disabled={block.lines === 1}
                                  onClick={() =>
                                    update(block.id, { lines: answerLines(block.lines - 1) })
                                  }
                                >
                                  <Minus size={12} />
                                </Button>
                                <span>{block.lines}</span>
                                <Button
                                  variant="ghost"
                                  title="More answer lines"
                                  aria-label="More answer lines"
                                  disabled={block.lines === 5}
                                  onClick={() =>
                                    update(block.id, { lines: answerLines(block.lines + 1) })
                                  }
                                >
                                  <Plus size={12} />
                                </Button>
                              </div>
                            </Field>
                          )}
                        </div>
                      )}
                      {block.type === "short" && (
                        <>
                          <div className="field-row">
                            <Field label="Sentence starter (optional)">
                              <Input
                                placeholder="e.g. Skateboarding was invented to"
                                value={block.starter ?? ""}
                                onChange={(e) => update(block.id, { starter: e.target.value })}
                              />
                            </Field>
                            <Field label="End mark">
                              <Input
                                placeholder="."
                                maxLength={4}
                                value={block.ending ?? ""}
                                onChange={(e) => update(block.id, { ending: e.target.value })}
                              />
                            </Field>
                          </div>
                          <Field label="Model answer">
                            <Textarea
                              className="answer-field"
                              rows={2}
                              placeholder="Add a model answer…"
                              value={block.answer}
                              onChange={(e) => update(block.id, { answer: e.target.value })}
                            />
                          </Field>
                        </>
                      )}
                      {block.type === "mc" && (
                        <>
                          <Field label="MC format">
                            <select
                              value={mcMode}
                              onChange={(e) => {
                                const nextMode = e.target.value as McMode;
                                const patch: Partial<Block> = {
                                  mcMode: nextMode,
                                  mcInline: nextMode === "summary",
                                };
                                if (nextMode === "summary") {
                                  const alreadySummaryText = parseAnswers(block.text) > 0;
                                  const alreadySummaryOptions = block.options.some((opt) =>
                                    opt.includes("|"),
                                  );
                                  if (!alreadySummaryText) {
                                    patch.text = SUMMARY_MC_PRESET_TEXT;
                                  }
                                  if (!alreadySummaryOptions) {
                                    patch.options = [...SUMMARY_MC_PRESET_OPTIONS];
                                    patch.marks = Math.max(block.marks, 2);
                                  }
                                } else if (nextMode === "tick") {
                                  if (
                                    !block.text.trim() ||
                                    block.text.trim() === "Enter your question here." ||
                                    parseAnswers(block.text) > 0
                                  ) {
                                    patch.text = TICK_BOX_PRESET_TEXT;
                                  }
                                  if (!block.tickOptions || block.tickOptions.length === 0) {
                                    patch.tickOptions = TICK_BOX_PRESET_OPTIONS();
                                    patch.marks = Math.max(block.marks, 3);
                                  }
                                }
                                update(block.id, patch);
                              }}
                            >
                              <option value="single">Single choice (A–D)</option>
                              <option value="summary">{SUMMARY_MC_LABEL}</option>
                              <option value="tick">
                                Tick-box multi-select (e.g. Tick THREE boxes only)
                              </option>
                            </select>
                          </Field>
                          {mcMode === "summary" && (
                            <>
                              <p className="text-[11px] text-muted-foreground">
                                Tip: Put [A], [B], [C] or [D] in the summary above for each blank,
                                then write each blank’s 4 choices below (one line per blank, separated
                                by |).
                              </p>
                              <Field label="Choices per blank (one line per blank: A | B | C | D)">
                                <Textarea
                                  rows={4}
                                  placeholder={
                                    "made it popular | loved it | were shocked | responded negatively\nbecame more important | was more popular | appeared again | received attention"
                                  }
                                  value={block.options.join("\n")}
                                  onChange={(e) =>
                                    update(block.id, {
                                      options: e.target.value.split("\n"),
                                    })
                                  }
                                />
                              </Field>
                            </>
                          )}
                          {mcMode === "tick" &&
                            (() => {
                              const items = block.tickOptions ?? [];
                              return (
                                <>
                                  <div className="field">
                                    <span>Statements (tick correct boxes)</span>
                                  </div>
                                  {items.map((item, i) => (
                                    <div className="table-row-editor" key={item.id}>
                                      <input
                                        type="checkbox"
                                        aria-label={`Correct statement ${i + 1}`}
                                        checked={item.checked}
                                        onChange={(e) =>
                                          update(block.id, {
                                            tickOptions: items.map((t) =>
                                              t.id === item.id
                                                ? { ...t, checked: e.target.checked }
                                                : t,
                                            ),
                                          })
                                        }
                                      />
                                      <Input
                                        aria-label={`Statement ${i + 1}`}
                                        placeholder={`Statement ${i + 1}...`}
                                        value={item.text}
                                        onChange={(e) =>
                                          update(block.id, {
                                            tickOptions: items.map((t) =>
                                              t.id === item.id
                                                ? { ...t, text: e.target.value }
                                                : t,
                                            ),
                                          })
                                        }
                                      />
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-6"
                                        title="Delete statement"
                                        onClick={() =>
                                          update(block.id, {
                                            tickOptions: items.filter((t) => t.id !== item.id),
                                          })
                                        }
                                      >
                                        <Trash2 size={12} />
                                      </Button>
                                    </div>
                                  ))}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      update(block.id, {
                                        tickOptions: [
                                          ...items,
                                          { id: crypto.randomUUID(), text: "", checked: false },
                                        ],
                                      })
                                    }
                                  >
                                    <Plus />
                                    Add statement
                                  </Button>
                                </>
                              );
                            })()}
                          {mcMode === "single" && (
                            <>
                              <div className="options-editor">
                                {block.options.slice(0, 4).map((option, i) => (
                                  <label className="option-field" key={i}>
                                    <span className="option-letter">{choices[i]}</span>
                                    <Input
                                      placeholder={`Choice ${choices[i]}...`}
                                      value={option}
                                      aria-label={`Option ${choices[i]}`}
                                      onChange={(e) =>
                                        update(block.id, {
                                          options: block.options.map((v, j) =>
                                            i === j ? e.target.value : v,
                                          ),
                                        })
                                      }
                                    />
                                  </label>
                                ))}
                              </div>
                              <Field label="Correct answer">
                                <select
                                  className="answer-field"
                                  value={block.correct}
                                  onChange={(e) =>
                                    update(block.id, { correct: e.target.value as Choice })
                                  }
                                >
                                  {choices.map((c) => (
                                    <option key={c}>{c}</option>
                                  ))}
                                </select>
                              </Field>
                            </>
                          )}
                        </>
                      )}
                      {block.type === "tf" && (
                        <>
                          <div className="field">
                            <span>Statements & answers</span>
                          </div>
                          {block.statements.map((s, i) => (
                            <div className="statement-editor" key={s.id}>
                              <Textarea
                                aria-label={`Statement ${i + 1}`}
                                placeholder={`Statement ${i + 1}...`}
                                value={s.text}
                                rows={2}
                                onChange={(e) =>
                                  update(block.id, {
                                    statements: block.statements.map((t) =>
                                      t.id === s.id ? { ...t, text: e.target.value } : t,
                                    ),
                                  })
                                }
                              />
                              <select
                                aria-label={`Answer to statement ${i + 1}`}
                                value={s.answer}
                                onChange={(e) =>
                                  update(block.id, {
                                    statements: block.statements.map((t) =>
                                      t.id === s.id
                                        ? { ...t, answer: e.target.value as Truth }
                                        : t,
                                    ),
                                  })
                                }
                              >
                                {truths.map((t) => (
                                  <option key={t}>{t}</option>
                                ))}
                              </select>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-6"
                                title="Delete statement"
                                onClick={() =>
                                  update(block.id, {
                                    statements: block.statements.filter((t) => t.id !== s.id),
                                  })
                                }
                              >
                                <Trash2 size={12} />
                              </Button>
                            </div>
                          ))}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              update(block.id, {
                                statements: [
                                  ...block.statements,
                                  { id: crypto.randomUUID(), text: "", answer: "T" },
                                ],
                              })
                            }
                          >
                            <Plus />
                            Add statement
                          </Button>
                        </>
                      )}
                      {block.type === "proof" &&
                        (() => {
                          const [h0, h1, h2] = block.proofHead ?? ["Summary", "", "Correction"];
                          const setProofHead = (idx: 0 | 1 | 2, val: string) => {
                            const next: [string, string, string] = [h0, h1, h2];
                            next[idx] = val;
                            update(block.id, { proofHead: next });
                          };
                          return (
                            <>
                              <div className="field">
                                <span>Table headings</span>
                                <div className="tablerow-editor">
                                  <Input
                                    placeholder="Summary"
                                    value={h0}
                                    onChange={(e) => setProofHead(0, e.target.value)}
                                  />
                                  <Input
                                    placeholder="(blank)"
                                    value={h1}
                                    onChange={(e) => setProofHead(1, e.target.value)}
                                  />
                                  <Input
                                    placeholder="Correction"
                                    value={h2}
                                    onChange={(e) => setProofHead(2, e.target.value)}
                                  />
                                </div>
                              </div>
                              <div className="field">
                                <span>Proofreading rows</span>
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                Tip: Enter a line containing one mistake and its correction. Tick
                                “ex.” for a worked sample row (0 marks).
                              </p>
                              {block.proofRows.map((row, i) => (
                                <div className="table-row-editor" key={row.id}>
                                  <Input
                                    aria-label={`Summary ${i + 1}`}
                                    placeholder="Line with one error..."
                                    value={row.summary}
                                    onChange={(e) =>
                                      update(block.id, {
                                        proofRows: block.proofRows.map((r) =>
                                          r.id === row.id ? { ...r, summary: e.target.value } : r,
                                        ),
                                      })
                                    }
                                  />
                                  <Input
                                    className="answer-field"
                                    aria-label={`Correction ${i + 1}`}
                                    placeholder="Correct word"
                                    value={row.answer}
                                    onChange={(e) =>
                                      update(block.id, {
                                        proofRows: block.proofRows.map((r) =>
                                          r.id === row.id ? { ...r, answer: e.target.value } : r,
                                        ),
                                      })
                                    }
                                  />
                                  <label
                                    className="example-toggle"
                                    title="Mark as example row (shown with answer, excluded from marks)"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={row.example}
                                      onChange={(e) =>
                                        update(block.id, {
                                          proofRows: block.proofRows.map((r) =>
                                            r.id === row.id
                                              ? { ...r, example: e.target.checked }
                                              : r,
                                          ),
                                        })
                                      }
                                    />
                                    ex.
                                  </label>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-6"
                                    title="Delete row"
                                    onClick={() =>
                                      update(block.id, {
                                        proofRows: block.proofRows.filter((r) => r.id !== row.id),
                                      })
                                    }
                                  >
                                    <Trash2 size={12} />
                                  </Button>
                                </div>
                              ))}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  update(block.id, {
                                    proofRows: [
                                      ...block.proofRows,
                                      {
                                        id: crypto.randomUUID(),
                                        summary: "",
                                        correction: "",
                                        answer: "",
                                        example: false,
                                      },
                                    ],
                                  })
                                }
                              >
                                <Plus />
                                Add row
                              </Button>
                            </>
                          );
                        })()}
                      {block.type === "matching" &&
                        (() => {
                          const [m0, m1, m2] = block.matchingHead ?? [
                            "Person / Group",
                            "",
                            "Answer",
                          ];
                          const layout = block.matchingLayout ?? "bottom";
                          const setMatchingHead = (idx: 0 | 1 | 2, val: string) => {
                            const next: [string, string, string] = [m0, m1, m2];
                            next[idx] = val;
                            update(block.id, { matchingHead: next });
                          };
                          return (
                            <>
                              <Field label="Matching layout">
                                <select
                                  value={layout}
                                  onChange={(e) =>
                                    update(block.id, {
                                      matchingLayout: e.target.value as MatchingLayout,
                                    })
                                  }
                                >
                                  <option value="bottom">
                                    Choices below table (default)
                                  </option>
                                  <option value="top">
                                    Choices on top + numbered items below
                                  </option>
                                </select>
                              </Field>
                              {layout === "bottom" && (
                                <div className="field">
                                  <span>Table headings</span>
                                  <div className="tablerow-editor">
                                    <Input
                                      placeholder="Person / Group"
                                      value={m0}
                                      onChange={(e) => setMatchingHead(0, e.target.value)}
                                    />
                                    <Input
                                      placeholder="(blank)"
                                      value={m1}
                                      onChange={(e) => setMatchingHead(1, e.target.value)}
                                    />
                                    <Input
                                      placeholder="Answer"
                                      value={m2}
                                      onChange={(e) => setMatchingHead(2, e.target.value)}
                                    />
                                  </div>
                                </div>
                              )}
                              <div className="field">
                                <span>Items & answers</span>
                              </div>
                              {block.matchingPairs.map((pair, i) => (
                                <div className="table-row-editor" key={pair.id}>
                                  {layout === "top" && (
                                    <Input
                                      aria-label={`Item label ${i + 1}`}
                                      placeholder="(i)"
                                      className="w-14 shrink-0 text-center"
                                      value={pair.label ?? ""}
                                      onChange={(e) =>
                                        update(block.id, {
                                          matchingPairs: block.matchingPairs.map((p) =>
                                            p.id === pair.id ? { ...p, label: e.target.value } : p,
                                          ),
                                        })
                                      }
                                    />
                                  )}
                                  <Input
                                    aria-label={`Item ${i + 1}`}
                                    placeholder={
                                      layout === "top"
                                        ? "Statement or item (optional)..."
                                        : "Person or item..."
                                    }
                                    value={pair.item}
                                    onChange={(e) =>
                                      update(block.id, {
                                        matchingPairs: block.matchingPairs.map((p) =>
                                          p.id === pair.id ? { ...p, item: e.target.value } : p,
                                        ),
                                      })
                                    }
                                  />
                                  <Input
                                    className="answer-field"
                                    aria-label={`Answer to item ${i + 1}`}
                                    placeholder="A–G"
                                    maxLength={1}
                                    value={pair.answer}
                                    onChange={(e) =>
                                      update(block.id, {
                                        matchingPairs: block.matchingPairs.map((p) =>
                                          p.id === pair.id
                                            ? { ...p, answer: e.target.value.toUpperCase() }
                                            : p,
                                        ),
                                      })
                                    }
                                  />
                                  <label
                                    className="example-toggle"
                                    title="Mark as example row (shown with answer, excluded from marks)"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={pair.example}
                                      onChange={(e) =>
                                        update(block.id, {
                                          matchingPairs: block.matchingPairs.map((p) =>
                                            p.id === pair.id
                                              ? { ...p, example: e.target.checked }
                                              : p,
                                          ),
                                        })
                                      }
                                    />
                                    ex.
                                  </label>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-6"
                                    title="Delete row"
                                    onClick={() =>
                                      update(block.id, {
                                        matchingPairs: block.matchingPairs.filter(
                                          (p) => p.id !== pair.id,
                                        ),
                                      })
                                    }
                                  >
                                    <Trash2 size={12} />
                                  </Button>
                                </div>
                              ))}
                              <div className="flex items-center justify-between">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    update(block.id, {
                                      matchingPairs: [
                                        ...block.matchingPairs,
                                        {
                                          id: crypto.randomUUID(),
                                          item: "",
                                          label: "",
                                          answer: "",
                                          example: false,
                                        },
                                      ],
                                    })
                                  }
                                >
                                  <Plus />
                                  Add item
                                </Button>
                                <span className="text-[10px] text-muted-foreground">
                                  Letters A–
                                  {
                                    matchLetters[
                                      Math.max(0, block.matchingChoices.length - 1)
                                    ]
                                  }
                                </span>
                              </div>
                              <Field label="Comment choices (one per line, A–G)">
                                <Textarea
                                  rows={5}
                                  placeholder="Write one choice per line (up to 7 lines, automatically labelled A–G)..."
                                  value={block.matchingChoices.join("\n")}
                                  onChange={(e) =>
                                    update(block.id, {
                                      matchingChoices: e.target.value.split("\n").slice(0, 7),
                                    })
                                  }
                                />
                              </Field>
                            </>
                          );
                        })()}
                      {block.type === "table" &&
                        (() => {
                          const colCount = Math.max(
                            1,
                            block.tableHead.length || block.tableRows[0]?.cells.length || 2,
                          );
                          const setColumnCount = (nextCount: number) => {
                            const target = Math.min(6, Math.max(1, nextCount));
                            const currentHead =
                              block.tableHead.length > 0
                                ? [...block.tableHead]
                                : Array.from(
                                    { length: colCount },
                                    (_, idx) => `Column ${idx + 1}`,
                                  );
                            const nextHead =
                              target > currentHead.length
                                ? [
                                    ...currentHead,
                                    ...Array.from(
                                      { length: target - currentHead.length },
                                      (_, idx) => `Column ${currentHead.length + idx + 1}`,
                                    ),
                                  ]
                                : currentHead.slice(0, target);

                            const nextRows = block.tableRows.map((row) => {
                              const cells = [...row.cells];
                              if (target > cells.length) {
                                for (let c = cells.length; c < target; c++) {
                                  cells.push({ id: crypto.randomUUID(), text: "" });
                                }
                                return { ...row, cells };
                              }
                              if (target < cells.length) {
                                return { ...row, cells: cells.slice(0, target) };
                              }
                              return row;
                            });

                            update(block.id, {
                              tableHead: nextHead,
                              tableRows: nextRows,
                            });
                          };

                          const addTableRow = () => {
                            update(block.id, {
                              tableRows: [
                                ...block.tableRows,
                                {
                                  id: crypto.randomUUID(),
                                  cells: Array.from({ length: colCount }, () => ({
                                    id: crypto.randomUUID(),
                                    text: "",
                                  })),
                                },
                              ],
                            });
                          };

                          return (
                            <>
                              <div className="field-row">
                                <Field label="Columns">
                                  <div className="stepper">
                                    <Button
                                      variant="ghost"
                                      title="Fewer columns"
                                      aria-label="Fewer columns"
                                      disabled={colCount <= 1}
                                      onClick={() => setColumnCount(colCount - 1)}
                                    >
                                      <Minus size={12} />
                                    </Button>
                                    <span>{colCount}</span>
                                    <Button
                                      variant="ghost"
                                      title="More columns"
                                      aria-label="More columns"
                                      disabled={colCount >= 6}
                                      onClick={() => setColumnCount(colCount + 1)}
                                    >
                                      <Plus size={12} />
                                    </Button>
                                  </div>
                                </Field>
                                <Field label="Rows">
                                  <div className="stepper">
                                    <Button
                                      variant="ghost"
                                      title="Fewer rows"
                                      aria-label="Fewer rows"
                                      disabled={block.tableRows.length <= 1}
                                      onClick={() =>
                                        update(block.id, {
                                          tableRows: block.tableRows.slice(0, -1),
                                        })
                                      }
                                    >
                                      <Minus size={12} />
                                    </Button>
                                    <span>{block.tableRows.length}</span>
                                    <Button
                                      variant="ghost"
                                      title="More rows"
                                      aria-label="More rows"
                                      onClick={addTableRow}
                                    >
                                      <Plus size={12} />
                                    </Button>
                                  </div>
                                </Field>
                              </div>
                              <label className="marks-option">
                                <input
                                  type="checkbox"
                                  checked={Boolean(block.tableRowHeader)}
                                  onChange={(e) =>
                                    update(block.id, { tableRowHeader: e.target.checked })
                                  }
                                />
                                First column as row label
                              </label>
                              <Field label="Column headers (comma separated)">
                                <Input
                                  placeholder="e.g. Group, Action, Reason"
                                  value={block.tableHead.join(", ")}
                                  onChange={(e) => {
                                    const headers = e.target.value
                                      .split(",")
                                      .map((h) => h.trim())
                                      .filter(Boolean);
                                    update(block.id, {
                                      tableHead: headers,
                                    });
                                  }}
                                />
                              </Field>
                              <div className="field">
                                <span>Rows — type [answer] for numbered blanks</span>
                              </div>
                              {block.tableRows.map((row, i) => (
                                <div className="tablerow-editor" key={row.id}>
                                  {row.cells.map((cell, j) => (
                                    <Input
                                      key={cell.id}
                                      placeholder="Text or [answer]"
                                      aria-label={`Row ${i + 1} column ${j + 1}`}
                                      value={cell.text}
                                      onChange={(e) =>
                                        update(block.id, {
                                          tableRows: block.tableRows.map((r) =>
                                            r.id === row.id
                                              ? {
                                                  ...r,
                                                  cells: r.cells.map((c) =>
                                                    c.id === cell.id
                                                      ? { ...c, text: e.target.value }
                                                      : c,
                                                  ),
                                                }
                                              : r,
                                          ),
                                        })
                                      }
                                    />
                                  ))}
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-6"
                                    title="Delete row"
                                    onClick={() =>
                                      update(block.id, {
                                        tableRows: block.tableRows.filter((r) => r.id !== row.id),
                                      })
                                    }
                                  >
                                    <Trash2 size={12} />
                                  </Button>
                                </div>
                              ))}
                              <Button size="sm" variant="outline" onClick={addTableRow}>
                                <Plus />
                                Add row
                              </Button>
                            </>
                          );
                        })()}
                      {block.type === "cloze" && (
                        <div className="flex items-center gap-2 text-xs text-primary">
                          <TextCursorInput size={13} />
                          <span>{parseAnswers(block.text)} model answers</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    block.type !== "section" && (
                      <div className="block-summary">{blockSummary(block)}</div>
                    )
                  )}
                </div>
              );
            })}
      </div>
      <div className="editor-bottom">
        {reading ? (
          <Button
            variant="outline"
            className="w-full"
            onClick={() =>
              setTexts([
                ...texts,
                { id: crypto.randomUUID(), title: "Untitled passage", body: "" },
              ])
            }
          >
            <Plus />
            Add reading text
          </Button>
        ) : (
          <div className="add-block">
            {menu && (
              <div className="add-menu">
                {(Object.keys(labels) as BlockType[]).map((type) => {
                  const Icon = blockIcons[type];
                  return (
                    <Button variant="ghost" key={type} onClick={() => add(type)}>
                      <Icon />
                      {labels[type]}
                    </Button>
                  );
                })}
              </div>
            )}
            <Button variant="outline" onClick={() => setMenu(!menu)} aria-expanded={menu}>
              <ListPlus />
              Add question block
              <ChevronDown />
            </Button>
          </div>
        )}
        <div className="editor-bottom-note">
          <Check className="mr-1 inline" size={11} />
          Changes appear in your preview · drafts save automatically
        </div>
      </div>
    </aside>
  );
}

function parseAnswers(text: string) {
  return (text.match(/\[[^\]]+\]/g) ?? []).length;
}
