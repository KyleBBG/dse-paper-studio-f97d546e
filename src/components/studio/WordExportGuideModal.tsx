import React, { useState } from "react";

type LanguageMode = "en" | "zh";

interface WordExportGuideModalProps {
  open: boolean;
  filename?: string;
  downloading?: boolean;
  onConfirmDownload: () => void | Promise<void>;
  onClose: () => void;
}

export const WordExportGuideModal: React.FC<WordExportGuideModalProps> = ({
  open,
  filename,
  downloading = false,
  onConfirmDownload,
  onClose,
}) => {
  const [lang, setLang] = useState<LanguageMode>("en");

  if (!open) return null;

  const isZh = lang === "zh";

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
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="word-export-guide-title" className="text-lg font-bold">
                {isZh
                  ? "Word 匯出指引（確認後下載 .docx）"
                  : "Word Formatting Guide — Confirm to Download"}
              </h2>
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className={`rounded px-2 py-0.5 font-medium transition ${
                    !isZh
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang("zh")}
                  className={`rounded px-2 py-0.5 font-medium transition ${
                    isZh
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  中文
                </button>
              </div>
            </div>

            <p className="mt-1.5 text-sm text-slate-600">
              {isZh ? (
                <>
                  準備下載檔案：{" "}
                  <span className="font-medium text-slate-800">
                    {filename || "exam-paper.docx"}
                  </span>
                  。呢份 `.docx` 採用乾淨易改字嘅原生排版，方便你喺 Microsoft Word 自由修改題目同行距。請先閱讀以下步驟，再撳下方「確認下載」：
                </>
              ) : (
                <>
                  Ready to download{" "}
                  <span className="font-medium text-slate-800">
                    {filename || "exam-paper.docx"}
                  </span>
                  . This `.docx` file uses a clean, editable layout so you can edit text in Microsoft
                  Word without breaking page flow. Review these steps, then click{" "}
                  <strong>Confirm &amp; Download</strong>:
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={downloading}
            className="rounded px-2 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
            aria-label={isZh ? "關閉視窗" : "Close modal"}
          >
            ✕
          </button>
        </div>

        {isZh ? (
          <div className="mt-4 space-y-5 text-sm leading-relaxed text-slate-800">
            <section>
              <h3 className="font-semibold text-slate-950">
                步驟 1：喺題目周圍加返外框
              </h3>
              <ol className="mt-1.5 list-decimal space-y-1 pl-5">
                <li>揀選你想包入外框嘅題目段落或範圍。</li>
                <li>
                  去 <strong>「插入」→「表格」→「1×1 表格」</strong>（建議按頁或按部分分開建立獨立表格，避免整組大內容被推去下一頁）。
                </li>
                <li>
                  將題目放喺表格格仔入面，然後去 <strong>「表格設計」→「框線」→「框線與網底」</strong>。
                </li>
                <li>
                  揀選 <strong>「方塊」</strong>，設定合適線條粗細（例如{" "}
                  <code>0.75 pt</code> 或 <code>1 pt</code>），再撳 <strong>「確定」</strong>。{" "}
                  <em>（提示：亦可用「設計」→「頁面框線」→「方塊」為整頁加框。）</em>
                </li>
              </ol>
            </section>

            <section>
              <h3 className="font-semibold text-slate-950">
                步驟 2：加上框左下角橫排提示字
              </h3>
              <ol className="mt-1.5 list-decimal space-y-1 pl-5">
                <li>
                  喺題目外框左下角對落位置輸入：{" "}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5">
                    Answers written in the margins will not be marked.
                  </code>
                </li>
                <li>
                  字型設為 <strong>Times New Roman</strong>（約 <strong>8–9 pt</strong>），靠左對齊。
                </li>
              </ol>
            </section>

            <section>
              <h3 className="font-semibold text-slate-950">
                步驟 3：加上左右兩邊直排 Margin 提示字
              </h3>
              <ol className="mt-1.5 list-decimal space-y-1 pl-5">
                <li>
                  去 <strong>「插入」→「文字方塊」→「繪製文字方塊」</strong>，喺外框左邊 margin 畫一個窄長方塊。
                </li>
                <li>
                  輸入：{" "}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5">
                    Answers written in the margins will not be marked.
                  </code>
                </li>
                <li>
                  揀中文字方塊，去 <strong>「圖形格式」</strong>（或撳右鍵）→{" "}
                  <strong>「文字方向」</strong>，將文字轉為垂直方向貼住邊界。
                </li>
                <li>
                  將 <strong>「圖案填滿」</strong>設為 <strong>「無填滿」</strong>、
                  <strong>「圖案外框」</strong>設為 <strong>「無外框」</strong>，並設定適當文繞圖方式，以免推郁題目。
                </li>
                <li>
                  複製呢個文字方塊去右邊 margin，並調整垂直方向配合版面。
                </li>
                <li>
                  <em>（選用 — 每頁顯示）</em> 剪下（<code>Ctrl+X</code> / <code>Cmd+X</code>）左右兩個直排文字方塊，雙擊 <strong>「頁首」</strong> 區域並貼上（<code>Ctrl+V</code> / <code>Cmd+V</code>），即可令每頁自動出現。
                </li>
              </ol>
            </section>
          </div>
        ) : (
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
        )}

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={downloading}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {isZh ? "取消" : "Cancel"}
          </button>
          <button
            type="button"
            onClick={onConfirmDownload}
            disabled={downloading}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {downloading
              ? isZh
                ? "正在下載…"
                : "Downloading…"
              : isZh
                ? "確認下載 .docx"
                : "Confirm & Download"}
          </button>
        </div>
      </div>
    </div>
  );
};
