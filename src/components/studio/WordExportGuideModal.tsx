import React from "react";

interface WordExportGuideModalProps {
  open: boolean;
  filename?: string;
  onClose: () => void;
}

export const WordExportGuideModal: React.FC<WordExportGuideModalProps> = ({
  open,
  filename,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="word-export-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 text-slate-900 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h2 id="word-export-guide-title" className="text-lg font-bold">
              Word Export Complete — Formatting Guide
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {filename ? (
                <>
                  Downloaded <span className="font-medium text-slate-800">{filename}</span>. Use
                  this step-by-step guide in Microsoft Word to add the frame and margin notes.
                </>
              ) : (
                "Your .docx file has been downloaded. Follow these steps in Microsoft Word to add the frame and margin notes."
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-5 text-sm leading-relaxed text-slate-800">
          <section>
            <h3 className="font-semibold text-slate-950">
              Step 1: Add a border around your questions
            </h3>
            <ol className="mt-1.5 list-decimal space-y-1 pl-5">
              <li>Select the question block(s) you want inside a box.</li>
              <li>
                Go to <strong>Insert</strong> → <strong>Table</strong> → <strong>1×1 Table</strong>{" "}
                (create separate boxes per page or section so large blocks do not get pushed onto
                the next page).
              </li>
              <li>
                Place your questions inside the cell, then open <strong>Table Design</strong> →{" "}
                <strong>Borders</strong> → <strong>Borders and Shading</strong>.
              </li>
              <li>
                Select <strong>Box</strong>, set a clean line weight (such as{" "}
                <code>0.75 pt</code> or <code>1 pt</code>), and click <strong>OK</strong>.{" "}
                <em>(Tip: You can also use Design → Page Borders → Box for full-page borders.)</em>
              </li>
            </ol>
          </section>

          <section>
            <h3 className="font-semibold text-slate-950">
              Step 2: Add the bottom-left margin note (horizontal)
            </h3>
            <ol className="mt-1.5 list-decimal space-y-1 pl-5">
              <li>
                Below the bottom-left corner of the question box, type:{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5">
                  Answers written in the margins will not be marked.
                </code>
              </li>
              <li>
                Format it in <strong>Times New Roman</strong> (around <strong>8–9 pt</strong>),
                left-aligned.
              </li>
            </ol>
          </section>

          <section>
            <h3 className="font-semibold text-slate-950">
              Step 3: Add the left and right vertical margin notes
            </h3>
            <ol className="mt-1.5 list-decimal space-y-1 pl-5">
              <li>
                Go to <strong>Insert</strong> → <strong>Text Box</strong> →{" "}
                <strong>Draw Text Box</strong> and draw a narrow box in the left margin outside the
                question frame.
              </li>
              <li>
                Type:{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5">
                  Answers written in the margins will not be marked.
                </code>
              </li>
              <li>
                Select the text box, go to <strong>Shape Format</strong> (or right-click) →{" "}
                <strong>Text Direction</strong>, and rotate it vertically along the margin.
              </li>
              <li>
                Set <strong>Shape Fill</strong> to <strong>No Fill</strong> and{" "}
                <strong>Shape Outline</strong> to <strong>No Outline</strong>, and configure text
                wrapping so it stays in the margin without shifting questions.
              </li>
              <li>
                Duplicate the text box to the right margin and adjust its vertical orientation to
                match your layout.
              </li>
              <li>
                <em>(Optional — Every page)</em> Cut (<code>Ctrl+X</code> / <code>Cmd+X</code>)
                both vertical text boxes, open the <strong>Header</strong> area, and paste (
                <code>Ctrl+V</code> / <code>Cmd+V</code>) them there so they repeat on every page.
              </li>
            </ol>
          </section>
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
