import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookOpen, Check, Download, FileText, Layers2, Printer, ScanEye, GraduationCap, ShieldCheck, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Editor } from "@/components/studio/editor";
import { PaperPreview } from "@/components/studio/paper-preview";
import {
  defaultSettings,
  initialBlocks,
  initialTexts,
  type Block,
  type PaperSettings,
  type ReadingText,
} from "@/lib/paper";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "DSE Paper Studio — HKDSE English Reading Paper Editor" },
      {
        name: "description",
        content:
          "Create authentic HKDSE English Paper 1 reading passages and question-answer books with live A4 previews and teacher answer keys.",
      },
      { property: "og:title", content: "DSE Paper Studio — HKDSE English Paper 1" },
      {
        property: "og:description",
        content:
          "A focused workspace for creating, editing and printing authentic HKDSE reading papers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
const DRAFT_KEY = "dse-paper-draft-v2";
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
function Index() {
  const [blocks, setBlocks] = useState(initialBlocks);
  const [texts, setTexts] = useState(initialTexts);
  const [settings, setSettings] = useState<PaperSettings>(() =>
    savedDraftSettings(defaultSettings(), loadDraft()?.settings),
  );
  const [reading, setReading] = useState(false);
  const [teacher, setTeacher] = useState(false);
  const [pageCount, setPageCount] = useState(1);
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setBlocks(draft.blocks);
      setTexts(draft.texts);
      setRestored(true);
    }
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ blocks, texts, settings }));
      } catch {
        // Storage full or unavailable: keep editing without persistence.
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [blocks, texts, settings]);
  const saveJson = () => {
    const blob = new Blob([JSON.stringify({ blocks, texts, settings }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dse-paper.json";
    link.click();
    URL.revokeObjectURL(url);
  };
  const loadJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<Draft>;
        if (Array.isArray(parsed.blocks)) setBlocks(parsed.blocks);
        if (Array.isArray(parsed.texts)) setTexts(parsed.texts);
        if (parsed.settings) setSettings(savedDraftSettings(defaultSettings(), parsed.settings));
      } catch {
        // Ignore malformed files; keep the current paper.
      }
    };
    reader.readAsText(file);
  };
  return (
    <main className="studio">
      <header className="app-header">
        <div className="brand">
          <div className="brand-symbol">
            <Layers2 size={23} strokeWidth={1.7} />
          </div>
          <div>
            <div className="brand-title">DSE Paper Studio</div>
            <div className="brand-caption">ENGLISH LANGUAGE · PAPER 1</div>
          </div>
        </div>
        <nav className="doc-tabs" aria-label="Document view">
          <Button
            variant="ghost"
            data-active={!reading}
            aria-pressed={!reading}
            onClick={() => setReading(false)}
          >
            <FileText />
            Question-Answer Book
          </Button>
          <Button
            variant="ghost"
            data-active={reading}
            aria-pressed={reading}
            onClick={() => setReading(true)}
          >
            <BookOpen />
            Reading Passages
          </Button>
        </nav>
        <div className="header-actions">
          <span className="session-note">
            <Check size={13} />
            {restored ? "Draft restored" : "Current session"}
          </span>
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
          <Button variant="outline" onClick={saveJson}>
            <Download />
            Save JSON
          </Button>
          <Button variant="outline" asChild>
            <label htmlFor="load-json" className="cursor-pointer">
              <Upload />
              Load JSON
            </label>
          </Button>
          <span
            className="print-tip"
            data-tip="Print tip: choose A4, 100% scale, and turn off browser “Headers and footers”."
          >
            <Button onClick={() => window.print()}>
              <Printer />
              Export / Print PDF
            </Button>
          </span>
        </div>
      </header>
      <div className="workspace">
        <Editor {...{ blocks, setBlocks, texts, setTexts, settings, setSettings, reading }} />
        <section className="preview-panel" aria-label="Live paper preview">
          <div className="preview-toolbar">
            <div className="preview-title">
              <span className="live-dot" />
              Live preview
            </div>
            <div className="mode-tabs" role="group" aria-label="Preview mode">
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
          <div className="preview-scroll">
            <div className="page-caption">
              <span>
                {reading ? "Reading passages" : "Question-answer book"}
                <span className="mx-2">/</span>Part {settings.part}
              </span>
              <span>A4 · 210 × 297 mm</span>
            </div>
            <PaperPreview
              {...{ blocks, texts, settings, teacher, reading }}
              onPageCount={setPageCount}
            />
          </div>
          <div className="preview-status">
            <span>
              <FileText size={12} />
              {pageCount} {pageCount === 1 ? "page" : "pages"}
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
    </main>
  );
}
