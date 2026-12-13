import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Download,
  FileText,
  FileType2,
  History,
  Layers2,
  MessageSquarePlus,
  Printer,
  RotateCcw,
  ScanEye,
  GraduationCap,
  ShieldCheck,
  Upload,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Editor } from "@/components/studio/editor";
import { PaperPreview } from "@/components/studio/paper-preview";
import { WordExportGuideModal } from "@/components/studio/WordExportGuideModal";
import { docxFilename, exportDocx } from "@/lib/docx-export";
import {
  createBlock,
  createPart,
  defaultSettings,
  initialBlocks,
  initialTexts,
  normalizeParts,
  numberTextSections,
  partInstruction,
  partTextCount,
  renamePart,
  type Block,
  type PaperPart,
  type PaperSettings,
  type ReadingText,
} from "@/lib/paper";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Exam Paper Studio – Mock Exam English Reading Paper Editor" },
      {
        name: "description",
        content:
          "Create authentic Mock Exam English Paper 1 reading passages and question-answer books with live A4 previews and teacher answer keys.",
      },
      { property: "og:title", content: "Exam Paper Studio – Mock Exam English Paper 1" },
      {
        property: "og:description",
        content:
          "A focused workspace for creating, editing and printing authentic Mock Exam reading papers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const DRAFT_KEY = "dse-paper-draft-v2";
const FEEDBACK_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSeKX_bJGWR8MMT8r3x4jZTVuTS-wxy2Oz_N_ZN46yPvwjAOKw/viewform";
const COVER_TIP_EN =
  "To include a school cover page, export this paper as a PDF first, insert your cover page at the front using Preview or a PDF merge tool, and adjust Start page no. in Paper details to match the page numbering.";

type Draft = { blocks: Block[]; texts: ReadingText[]; settings: PaperSettings };

function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Draft>;
    if (!Array.isArray(parsed.blocks) || !Array.isArray(parsed.texts) || !parsed.settings) {
      return null;
    }
    return { blocks: parsed.blocks, texts: parsed.texts, settings: parsed.settings };
  } catch {
    return null;
  }
}

function savedDraftSettings(base: PaperSettings, saved: PaperSettings | undefined): PaperSettings {
  if (!saved) return base;
  return { ...base, ...saved, part: saved.part ?? base.part };
}

const PART_KEYS: (keyof PaperSettings)[] = [
  "subtitle",
  "instruction",
  "autoInstruction",
  "paperLine",
  "footerPrefix",
  "code",
  "marksText",
  "endLabel",
];

function Index() {
  const [parts, setParts] = useState<PaperPart[]>(() => [
    {
      id: "part-a",
      label: defaultSettings().partLabel,
      subtitle: "COMPULSORY",
      instruction: "Read Text 1 and answer questions 1–4.",
      autoInstruction: true,
      marksText: "",
      endLabel: "END OF PART A",
      blocks: initialBlocks,
      texts: initialTexts,
    },
  ]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [settings, setSettings] = useState<PaperSettings>(defaultSettings);
  const [reading, setReading] = useState(true);
  const [teacher, setTeacher] = useState(false);
  const [pageCounts, setPageCounts] = useState<number[]>([1]);
  const [loadError, setLoadError] = useState("");
  const [exportLog, setExportLog] = useState<{ time: string; mode: string; part: string }[]>([]);
  const [restored, setRestored] = useState(false);
  const [showBreakTip, setShowBreakTip] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const partRefs = useRef<(HTMLDivElement | null)[]>([]);

  const activePart = parts[Math.min(activeIndex, parts.length - 1)] ?? parts[0]!;
  const blocks = activePart.blocks;
  const texts = activePart.texts;

  const numberOffsets: number[] = [];
  const textNumberOffsets: number[] = [];
  parts.reduce((acc, p) => {
    numberOffsets.push(acc);
    return acc + p.blocks.filter((b) => b.type !== "section").length;
  }, 0);
  parts.reduce((acc, p) => {
    textNumberOffsets.push(acc + 1);
    return acc + partTextCount(p);
  }, 0);

  const activeSettings: PaperSettings = {
    ...settings,
    part: (activePart.label || "A") as PaperSettings["part"],
    partLabel: activePart.label,
    subtitle: activePart.subtitle,
    instruction: partInstruction(
      activePart,
      numberOffsets[activeIndex] ?? 0,
      textNumberOffsets[activeIndex] ?? 1,
    ),
    autoInstruction: activePart.autoInstruction ?? true,
    paperLine: activePart.paperLine ?? settings.paperLine,
    footerPrefix: activePart.footerPrefix ?? settings.footerPrefix,
    code: activePart.code ?? settings.code,
    marksText: activePart.marksText,
    endLabel: activePart.endLabel,
  };

  const updateActivePart = (patch: Partial<PaperPart>) =>
    setParts((ps) =>
      ps.map((p, i) => (i === Math.min(activeIndex, ps.length - 1) ? { ...p, ...patch } : p)),
    );

  const setBlocks = (b: Block[]) => updateActivePart({ blocks: b });

  const setTexts = (nextTexts: ReadingText[]) => {
    const addedCount = nextTexts.length - texts.length;
    if (addedCount <= 0) {
      updateActivePart({ texts: nextTexts });
      return;
    }
    const startTextNum = textNumberOffsets[activeIndex] ?? 1;
    let nextBlocks = numberTextSections(blocks, startTextNum);
    for (let i = 0; i < addedCount; i++) {
      const textNumber = startTextNum + texts.length + i;
      const nextTextLabel = `Text ${textNumber}`;
      const exists = nextBlocks.some(
        (b) => b.type === "section" && b.text.trim().toLowerCase() === nextTextLabel.toLowerCase(),
      );
      if (!exists) {
        const section = createBlock("section");
        section.text = nextTextLabel;
        nextBlocks = [...nextBlocks, section];
      }
    }
    updateActivePart({ texts: nextTexts, blocks: nextBlocks });
  };

  const updateSettings = (patch: PaperSettings) => {
    const partPatch: Partial<PaperPart> = {};
    const global: Partial<PaperSettings> = { ...patch };
    for (const key of PART_KEYS) {
      partPatch[key as keyof PaperPart] = patch[key] as never;
      delete global[key];
    }
    setSettings((s) => ({ ...s, ...global }));
    if (Object.keys(partPatch).length > 0) updateActivePart(partPatch);
  };

  const markCustomized = (field: string) =>
    setParts((ps) =>
      ps.map((p, i) =>
        i === activeIndex
          ? { ...p, customized: [...new Set([...(p.customized ?? []), field])] }
          : p,
      ),
    );

  const updatePartLabel = (index: number, newLabel: string) => {
    setParts((ps) => ps.map((p, i) => (i === index ? renamePart(p, newLabel, settings) : p)));
  };

  const addPart = () => {
    const used = new Set(parts.map((p) => p.label.trim().toUpperCase()));
    let label = "";
    for (let i = 0; i < 26 && !label; i++) {
      const candidate = String.fromCharCode(65 + i);
      if (!used.has(candidate)) label = candidate;
    }
    setParts((ps) => [...ps, createPart(label || String(ps.length + 1), activeSettings)]);
    setActiveIndex(parts.length);
  };

  const removePart = (index: number) => {
    if (parts.length === 1) return;
    setParts((ps) => ps.filter((_, i) => i !== index));
    setActiveIndex((i) => Math.max(0, Math.min(i >= index ? i - 1 : i, parts.length - 2)));
  };

  const movePart = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= parts.length || to >= parts.length) return;
    const activeId = activePart.id;
    const next = [...parts];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved!);
    setParts(next);
    setActiveIndex(
      Math.max(
        0,
        next.findIndex((p) => p.id === activeId),
      ),
    );
  };

  const jumpToPart = (index: number) => {
    setActiveIndex(index);
    setTimeout(() => {
      const container = previewScrollRef.current;
      const target = partRefs.current[index];
      if (!container || !target) return;

      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const nextScrollTop = container.scrollTop + (targetRect.top - containerRect.top);

      container.scrollTop = Math.max(0, nextScrollTop);
    }, 0);
  };

  const resetPaper = () => {
    const fresh = defaultSettings();
    fresh.showEndOfPaper = false;
    setParts([
      {
        id: "part-a",
        label: fresh.partLabel,
        subtitle: fresh.subtitle,
        instruction: fresh.instruction,
        autoInstruction: true,
        marksText: "",
        endLabel: fresh.endLabel,
        blocks: initialBlocks,
        texts: initialTexts,
      },
    ]);
    setSettings(fresh);
    setActiveIndex(0);
    setRestored(false);
  };

  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setParts(normalizeParts(draft.settings, draft.blocks, draft.texts));
      setActiveIndex(0);
      setRestored(true);
    }
  }, []);

  useEffect(() => {
    let elapsedSeconds = 0;
    let hideTimer: number | undefined;

    const interval = window.setInterval(() => {
      if (document.hidden) return;
      elapsedSeconds += 60;
      if (elapsedSeconds >= 45 * 60) {
        elapsedSeconds = 0;
        setShowBreakTip(true);
        window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(() => setShowBreakTip(false), 60_000);
      }
    }, 60_000);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ blocks, texts, settings: { ...settings, parts } }),
        );
      } catch {
        // Storage full or unavailable: keep editing without persistence.
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [blocks, texts, settings, parts, activeIndex]);

  const totalPages = parts.reduce((sum, _, i) => sum + (pageCounts[i] ?? 1), 0);

  const saveJson = () => {
    const blob = new Blob(
      [JSON.stringify({ blocks, texts, settings: { ...settings, parts } }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "exam-paper.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const loadJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<Draft>;
        const hasParts = parsed.settings?.parts?.some((p) => Array.isArray(p?.blocks));
        if (!Array.isArray(parsed.blocks) && !hasParts) {
          setLoadError("Invalid paper file — no question blocks found.");
          return;
        }
        setLoadError("");
        if (hasParts || Array.isArray(parsed.blocks) || Array.isArray(parsed.texts)) {
          setParts(
            normalizeParts(
              parsed.settings ?? defaultSettings(),
              Array.isArray(parsed.blocks) ? parsed.blocks : [],
              Array.isArray(parsed.texts) ? parsed.texts : [],
            ),
          );
          setActiveIndex(0);
        }
        if (parsed.settings) setSettings(savedDraftSettings(defaultSettings(), parsed.settings));
      } catch {
        setLoadError("Invalid paper file — could not read JSON.");
      }
    };
    reader.readAsText(file);
  };

  const [exportingDocx, setExportingDocx] = useState(false);
  const pendingWordFilename = docxFilename({ parts, settings, reading });

  const openWordGuide = () => {
    setLoadError("");
    setGuideOpen(true);
  };

  const confirmAndDownloadWord = async () => {
    setExportingDocx(true);
    try {
      await exportDocx({ parts, settings, reading, teacher });
      setGuideOpen(false);
    } catch {
      setLoadError("Could not generate the Word file.");
      setGuideOpen(false);
    } finally {
      setExportingDocx(false);
    }
  };

  const printPaper = () => {
    setExportLog((log) =>
      [
        {
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          mode: teacher ? "Teacher" : "Student",
          part: activePart.label || "A",
        },
        ...log,
      ].slice(0, 5),
    );
    window.print();
  };

  return (
    <main className="studio">
      <header className="app-header">
        <div className="brand">
          <div className="brand-symbol">
            <Layers2 size={23} strokeWidth={1.7} />
          </div>
          <div>
            <div className="brand-title">Exam Paper Studio</div>
            <div className="brand-caption">ENGLISH LANGUAGE · PAPER 1</div>
          </div>
        </div>
        <nav className="doc-tabs" aria-label="Document view">
          <Button
            variant="ghost"
            data-active={reading}
            aria-pressed={reading}
            onClick={() => setReading(true)}
          >
            <BookOpen />
            Reading Passages
          </Button>
          <Button
            variant="ghost"
            data-active={!reading}
            aria-pressed={!reading}
            onClick={() => setReading(false)}
          >
            <FileText />
            Question-Answer Book
          </Button>
        </nav>
        <div className="header-actions">
          <span
            className="session-note"
            title="Drafts auto-save in this browser. Use Save Draft (.json) to back up or switch devices."
          >
            <Check size={13} />
            {restored ? "Draft restored" : "Auto-saved in browser"}
          </span>
          {loadError && <span className="load-error">{loadError}</span>}
          {exportLog.length > 0 && (
            <span
              className="session-note"
              title={exportLog.map((e) => `${e.time} · ${e.mode} mode · Part ${e.part}`).join("\n")}
            >
              <History size={13} />
              Last export {exportLog[0]?.time} · {exportLog[0]?.mode} mode · Part{" "}
              {exportLog[0]?.part}
            </span>
          )}
          <input
            type="file"
            accept="application/json"
            className="sr-only"
            id="load-json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) loadJson(file);
              e.target.value = "";
            }}
          />
          <Button variant="outline" asChild>
            <a href={FEEDBACK_FORM_URL} target="_blank" rel="noopener noreferrer">
              <MessageSquarePlus />
              Feedback / 意見
            </a>
          </Button>
          <Button
            variant="outline"
            onClick={saveJson}
            title="Download a draft file (.json) so you can resume editing later or on another computer"
          >
            <Download />
            Save Draft (.json)
          </Button>
          <Button
            variant="outline"
            asChild
            title="Restore a previously saved .json draft file to continue editing"
          >
            <label htmlFor="load-json" className="cursor-pointer">
              <Upload />
              Load Draft (.json)
            </label>
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline">
                <RotateCcw />
                Reset
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset this paper?</AlertDialogTitle>
                <AlertDialogDescription>
                  This clears every part, question block and reading text, and restores the starter
                  paper. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={resetPaper}>Confirm Reset</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <span
            className="print-tip"
            data-tip={`Print tip: choose A4, 100% scale, and turn off browser “Headers and footers”.\n${COVER_TIP_EN}`}
          >
            <Button onClick={printPaper}>
              <Printer />
              Export / Print PDF
            </Button>
          </span>
        </div>
      </header>
      {showBreakTip && (
        <div className="break-top-banner no-print" role="status" aria-live="polite">
          <span>
            You’ve been working for 45 minutes — take a quick break and look at some greenery to
            rest your eyes.
          </span>
          <button
            type="button"
            className="break-toast-btn"
            onClick={() => setShowBreakTip(false)}
          >
            Got it
          </button>
        </div>
      )}
      <div className="workspace">
        <Editor
          {...{
            blocks,
            setBlocks,
            texts,
            setTexts,
            settings: activeSettings,
            setSettings: updateSettings,
            markCustomized,
            reading,
            parts,
            textNumberOffsets,
            activeIndex,
            setActiveIndex,
            addPart,
            removePart,
            movePart,
            onRenamePart: updatePartLabel,
            onOpenReading: () => setReading(true),
            onSelectPart: jumpToPart,
          }}
        />
        <section className="preview-panel" aria-label="Live paper preview">
          <div className="preview-toolbar">
            <div className="preview-title">
              <span className="live-dot" />
              Live preview
            </div>
            <div className="mode-tabs" role="group" aria-label="Preview mode">
              <Button
                variant="ghost"
                onClick={openWordGuide}
                disabled={exportingDocx}
                title="Export as Word (.docx)"
              >
                <FileType2 />
                {exportingDocx ? "Exporting…" : "Export Word (.docx)"}
              </Button>
              <Button
                variant="ghost"
                data-active={!teacher}
                aria-pressed={!teacher}
                onClick={() => setTeacher(false)}
              >
                <GraduationCap />
                Student Mode
              </Button>
              <Button
                variant="ghost"
                data-active={teacher}
                aria-pressed={teacher}
                onClick={() => setTeacher(true)}
              >
                <ShieldCheck />
                Teacher Answer Key
              </Button>
            </div>
          </div>
          <p className="px-4 py-1.5 text-xs text-muted-foreground border-b border-border/60 no-print">
            Drafts auto-save in this browser. Use Save Draft (.json) to back up or switch devices.
          </p>
          <div className="preview-scroll" ref={previewScrollRef}>
            <div className="page-caption">
              <span>
                {reading ? "Reading passages" : "Question-answer book"}
                <span className="mx-2">/</span>Part {activeSettings.part}
              </span>
              <span>A4 · 210 × 297 mm</span>
            </div>
            <div className="cover-tip no-print">{COVER_TIP_EN}</div>
            {parts.map((part, partIndex) => {
              const pageOffset = pageCounts.slice(0, partIndex).reduce((sum, n) => sum + n, 0);
              const partSettings: PaperSettings = {
                ...settings,
                part: (part.label || "A") as PaperSettings["part"],
                partLabel: part.label,
                subtitle: part.subtitle,
                instruction: partInstruction(
                  part,
                  numberOffsets[partIndex] ?? 0,
                  textNumberOffsets[partIndex] ?? 1,
                ),
                autoInstruction: part.autoInstruction ?? true,
                paperLine: part.paperLine ?? settings.paperLine,
                footerPrefix: part.footerPrefix ?? settings.footerPrefix,
                code: part.code ?? settings.code,
                marksText: part.marksText,
                endLabel: part.endLabel,
                startPage: settings.startPage + pageOffset,
              };
              return (
                <div
                  key={part.id}
                  ref={(el) => {
                    partRefs.current[partIndex] = el;
                  }}
                >
                  <PaperPreview
                    {...{
                      blocks: part.blocks,
                      texts: part.texts,
                      settings: partSettings,
                      teacher,
                      reading,
                    }}
                    onPageCount={(n) =>
                      setPageCounts((cs) => {
                        if (cs[partIndex] === n) return cs;
                        const next = [...cs];
                        next[partIndex] = n;
                        return next;
                      })
                    }
                    numberOffset={numberOffsets[partIndex] ?? 0}
                    textNumberOffset={textNumberOffsets[partIndex] ?? 1}
                    isLastPart={partIndex === parts.length - 1}
                    showEndOfPaper={settings.showEndOfPaper === true}
                  />
                </div>
              );
            })}
          </div>
          <div className="preview-status">
            <span>
              <FileText size={12} />
              {totalPages} {totalPages === 1 ? "page" : "pages"}
              <span className="mx-1">·</span>A4 portrait
            </span>
            <span className={teacher ? "teacher-indicator" : ""}>
              <ScanEye size={12} />
              {teacher ? "Answer key visible" : "Student copy"}
              <span className="mx-1">·</span>Print ready
            </span>
          </div>
        </section>
      </div>
      <WordExportGuideModal
        open={guideOpen}
        filename={pendingWordFilename}
        downloading={exportingDocx}
        onConfirmDownload={confirmAndDownloadWord}
        onClose={() => setGuideOpen(false)}
      />
    </main>
  );
}
