import { useEffect, useRef, useState } from "react";
import {
  choices,
  matchLetters,
  numberBlocks,
  numberTextSections,
  packPages,
  parseCloze,
  parseTable,
  partTextCount,
  roman,
  truths,
  type Block,
  type PaperSettings,
  type ReadingText,
  readingInstructionText,
} from "@/lib/paper";
import { readingRows, visibleLineNumber, type ReadingRow } from "@/lib/reading";

function Check({ correct }: { correct: boolean }) {
  return <span className={`exam-check${correct ? " correct" : ""}`}>{correct ? "✓" : ""}</span>;
}

function TickBox({ correct }: { correct: boolean }) {
  return <span className={`exam-tickbox${correct ? " correct" : ""}`}>{correct ? "✓" : ""}</span>;
}

export function Question({
  block,
  number,
  teacher,
}: {
  block: Block;
  number: number;
  teacher: boolean;
}) {
  if (block.type === "section") return <div className="paper-section">{block.text}</div>;
  const [clozePrompt, ...clozeBody] = block.text.split("\n");
  const mcMode = block.mcMode ?? (block.mcInline ? "summary" : "single");
  const hasInlineBody =
    block.type === "cloze" || block.type === "table" || (block.type === "mc" && mcMode === "summary");

  return (
    <div className="paper-question">
      <div className="question-prompt">
        <span className="question-number">{number}.</span>
        <span className="question-copy">
          {hasInlineBody
            ? clozeBody.length
              ? clozePrompt
              : block.type === "table"
                ? "Complete the table below."
                : "Complete the summary below."
            : block.text}
        </span>
        {block.marks > 0 && (
          <span className="question-marks">
            ({block.marks} {block.marks === 1 ? "mark" : "marks"})
          </span>
        )}
      </div>
      {block.type === "short" &&
        (() => {
          const starter = block.starter?.trim() ? `${block.starter.trim()} ` : "";
          const ending = block.ending ?? "";
          const hasLineAddon = Boolean(starter || ending);
          return (
            <div className="answer-lines">
              {Array.from({ length: block.lines }, (_, i) => {
                const isFirst = i === 0;
                const isLast = i === block.lines - 1;
                const answerNode =
                  teacher && isFirst ? <span className="model-answer">{block.answer}</span> : null;
                if (!hasLineAddon) {
                  return (
                    <div className="answer-line" key={i}>
                      {answerNode ?? "\u00a0"}
                    </div>
                  );
                }
                return (
                  <div className="answer-line sentence-line" key={i}>
                    {isFirst && starter && (
                      <span className="sentence-starter">{starter}</span>
                    )}
                    <span className="sentence-fill">{answerNode ?? "\u00a0"}</span>
                    {isLast && ending && <span className="sentence-ending">{ending}</span>}
                  </div>
                );
              })}
            </div>
          );
        })()}
      {block.type === "mc" &&
        (() => {
          if (mcMode === "summary") {
            const parts = parseCloze(clozeBody.length ? clozeBody.join("\n") : block.text);
            const blanks = parts.filter((p) => p.answer);
            return (
              <div className="mc-inline-wrap">
                <div className="cloze-paragraph">
                  {parts.map((part, i) =>
                    part.answer ? (
                      <span className="mc-inline-slot" key={i}>
                        ({roman(part.number)})
                      </span>
                    ) : (
                      <span key={i}>{part.text}</span>
                    ),
                  )}
                </div>
                <div className="mc-inline-rows">
                  {blanks.map((blank, idx) => {
                    const rawRow = block.options[idx] ?? "";
                    const cells = rawRow.split("|").map((s) => s.trim());
                    const correctChoice = blank.text.trim().toUpperCase();
                    return (
                      <div className="mc-inline-row" key={idx}>
                        <span className="statement-number">({roman(idx + 1)})</span>
                        <div className="mc-options">
                          {choices.map((letter, cIdx) => (
                            <div className="mc-option" key={letter}>
                              <span>{letter}</span>
                              <span>{cells[cIdx] ?? ""}</span>
                            </div>
                          ))}
                        </div>
                        <div className="mc-grid">
                          {choices.map((choice) => (
                            <div key={choice}>
                              {choice}
                              <br />
                              <Check correct={teacher && correctChoice === choice} />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          }

          if (mcMode === "tick") {
            const items = block.tickOptions ?? [];
            return (
              <div className="tick-grid">
                {items.map((item) => (
                  <div className="tick-item" key={item.id}>
                    <TickBox correct={teacher && item.checked} />
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            );
          }

          return (
            <div className="mc-content">
              <div className="mc-options">
                {block.options.slice(0, 4).map((option, i) => (
                  <div className="mc-option" key={i}>
                    <span>{choices[i]}.</span>
                    <span>{option}</span>
                  </div>
                ))}
              </div>
              <div className="mc-grid">
                {choices.map((choice) => (
                  <div key={choice}>
                    {choice}
                    <br />
                    <Check correct={teacher && block.correct === choice} />
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      {block.type === "tf" && (
        <table className="truth-table">
          <thead>
            <tr>
              <th></th>
              {truths.map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.statements.map((statement, i) => (
              <tr key={statement.id}>
                <td>
                  <span className="statement-number">({roman(i + 1)})</span>
                  {statement.text}
                </td>
                {truths.map((t) => (
                  <td key={t}>
                    <Check correct={teacher && statement.answer === t} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {block.type === "cloze" && (
        <div className="cloze-paragraph">
          {parseCloze(clozeBody.length ? clozeBody.join("\n") : block.text).map((part, i) =>
            part.answer ? (
              <span className="cloze-blank" key={i}>
                ({roman(part.number)}){" "}
                <span className={`cloze-answer${teacher ? " model-answer" : ""}`}>
                  {teacher ? part.text : "\u00a0"}
                </span>
              </span>
            ) : (
              <span key={i}>{part.text}</span>
            ),
          )}
        </div>
      )}
      {block.type === "proof" &&
        (() => {
          const [summaryHead, middleHead, correctionHead] = block.proofHead ?? [
            "Summary",
            "",
            "Correction",
          ];
          let romanIndex = 0;
          return (
            <table className="proof-table">
              <thead>
                <tr>
                  <th>{summaryHead}</th>
                  <th aria-label={middleHead || "Item number"}>{middleHead}</th>
                  <th>{correctionHead}</th>
                </tr>
              </thead>
              <tbody>
                {block.proofRows.map((row) => {
                  const numLabel = row.example ? "" : `(${roman(++romanIndex)})`;
                  const correctionText = row.example
                    ? row.answer
                      ? `${row.answer} (example)`
                      : "(example)"
                    : teacher && row.answer
                      ? row.answer
                      : "\u00a0";
                  const showAnswerStyle = row.example || (teacher && Boolean(row.answer));
                  return (
                    <tr key={row.id}>
                      <td>{row.summary}</td>
                      <td className="row-roman">{numLabel}</td>
                      <td className={showAnswerStyle ? "model-answer" : ""}>{correctionText}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          );
        })()}
      {block.type === "matching" &&
        (() => {
          const [leftHead, middleHead, answerHead] = block.matchingHead ?? [
            "Person / Group",
            "",
            "Answer",
          ];
          const layout = block.matchingLayout ?? "bottom";
          let romanIndex = 0;

          if (layout === "top") {
            return (
              <div className="matching-layout matching-top-layout">
                <div className="matching-comments matching-top-choices">
                  {block.matchingChoices.map((choice, i) => (
                    <div className="matching-comment" key={i}>
                      <span className="matching-letter">{matchLetters[i]}.</span>
                      <span>{choice}</span>
                    </div>
                  ))}
                </div>
                <div className="matching-top-items">
                  {block.matchingPairs.map((pair) => {
                    const indexLabel = pair.example
                      ? ""
                      : pair.label?.trim() || `(${roman(++romanIndex)})`;
                    const answerValue = pair.example
                      ? pair.answer
                        ? `${pair.answer} (example)`
                        : "(example)"
                      : teacher && pair.answer
                        ? pair.answer
                        : "\u00a0";
                    const showAnswerStyle = pair.example || (teacher && Boolean(pair.answer));
                    return (
                      <div className="matching-top-row" key={pair.id}>
                        <span className="matching-top-num">{indexLabel}</span>
                        {pair.item && <span className="matching-top-text">{pair.item}</span>}
                        <span
                          className={`cloze-answer matching-top-slot${showAnswerStyle ? " model-answer" : ""}`}
                        >
                          {answerValue}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          }

          return (
            <div className="matching-layout">
              <table className="matching-table">
                <thead>
                  <tr>
                    <th>{leftHead}</th>
                    <th aria-label={middleHead || "Item number"}>{middleHead}</th>
                    <th>{answerHead}</th>
                  </tr>
                </thead>
                <tbody>
                  {block.matchingPairs.map((pair) => {
                    const numLabel = pair.example ? "" : `(${roman(++romanIndex)})`;
                    const answerText = pair.example
                      ? pair.answer
                        ? `${pair.answer} (example)`
                        : "(example)"
                      : teacher && pair.answer
                        ? pair.answer
                        : "\u00a0";
                    const showAnswerStyle = pair.example || (teacher && Boolean(pair.answer));
                    return (
                      <tr key={pair.id}>
                        <td>{pair.item}</td>
                        <td className="row-roman">{numLabel}</td>
                        <td className={showAnswerStyle ? "model-answer" : ""}>{answerText}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="matching-comments">
                {block.matchingChoices.map((choice, i) => (
                  <div className="matching-comment" key={i}>
                    <span className="matching-letter">{matchLetters[i]}.</span>
                    <span>{choice}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      {block.type === "table" &&
        (() => {
          let blankIndex = 0;
          const useRowHeader = Boolean(block.tableRowHeader);
          return (
            <table className="completion-table">
              {block.tableHead.length > 0 && (
                <thead>
                  <tr>
                    {block.tableHead.map((head, i) => (
                      <th key={i}>{head}</th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {block.tableRows.map((row) => (
                  <tr key={row.id}>
                    {row.cells.map((cell, cellIdx) => {
                      const CellTag = useRowHeader && cellIdx === 0 ? "th" : "td";
                      return (
                        <CellTag key={cell.id}>
                          {parseTable(cell.text).map((part, i) => {
                            if (!part.answer) {
                              return <span key={i}>{part.text}</span>;
                            }
                            blankIndex += 1;
                            return (
                              <span className="cloze-blank" key={i}>
                                ({roman(blankIndex)}){" "}
                                <span className={`cloze-answer${teacher ? " model-answer" : ""}`}>
                                  {teacher ? part.text : "\u00a0"}
                                </span>
                              </span>
                            );
                          })}
                        </CellTag>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        })()}
    </div>
  );
}

function Footer({
  settings,
  pageNumber,
  totalPages,
  reading,
}: {
  settings: PaperSettings;
  pageNumber: number;
  totalPages: number;
  reading: boolean;
}) {
  const total = Math.max(pageNumber, totalPages, 1);
  return (
    <footer className="paper-footer">
      <div className="footer-row">
        <span>{settings.footerPrefix}</span>
        <span>
          Page {pageNumber} of {total}
        </span>
        <span>{reading ? "Reading Passages" : ""}</span>
      </div>
    </footer>
  );
}

function Header({
  settings,
  partLabel,
}: {
  settings: PaperSettings;
  partLabel?: string | undefined;
}) {
  const badge = partLabel || settings.partLabel;
  return (
    <header className="page-head">
      <div className="head-left">
        <div className="head-year">{settings.title}</div>
        <div>{settings.language}</div>
        <div>{settings.paperLine}</div>
        <div>{settings.bookLine}</div>
      </div>
      <div className="head-center">
        <div className="part-box">
          <strong>{badge}</strong>
          <span>{settings.subtitle}</span>
        </div>
      </div>
      <div className="head-right" aria-hidden="true" />
    </header>
  );
}

function isReadingSubheading(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || /^\[(\d+)\]/.test(trimmed)) return false;
  if (/^#{1,3}\s+/.test(trimmed)) return true;
  if (/^[A-Z][A-Z\s&/'-]{2,28}$/.test(trimmed) && !/[.!?]$/.test(trimmed)) return true;
  if (/^[A-Za-z0-9_.-]+\s+-\s+\d{1,2}\s+[A-Za-z]+(?:\s+\d{1,2}:\d{2})?$/.test(trimmed)) {
    return true;
  }
  return false;
}

function ReadingLine({ row }: { row: ReadingRow }) {
  if (row.kind === "heading")
    return (
      <div className="reading-headline">
        <div className="reading-text-label">Text {row.textNumber}</div>
        <span className="reading-headline-title">{row.title}</span>
      </div>
    );
  if (row.kind === "gap") return <div className="reading-gap" />;
  const paraMatch = row.text.match(/^\[(\d+)\]\s*(.*)$/);
  const subheading = !paraMatch && isReadingSubheading(row.text);
  const cleanText = row.text.replace(/^#{1,3}\s+/, "");
  return (
    <div className={`reading-line${subheading ? " reading-subheading" : ""}`}>
      <span className="reading-line-number">{visibleLineNumber(row.line)}</span>
      <span className="reading-line-text">
        {paraMatch ? (
          <>
            <span className="reading-para-num">[{paraMatch[1]}]</span> {paraMatch[2]}
          </>
        ) : (
          cleanText
        )}
      </span>
    </div>
  );
}

export function PaperPreview({
  blocks,
  texts,
  settings,
  partLabel,
  teacher,
  reading,
  onPageCount,
  numberOffset = 0,
  textNumberOffset = 1,
  pageStartOffset = 0,
  bookTotalPages,
  isLastPart = true,
  showEndOfPaper,
}: {
  blocks: Block[];
  texts: ReadingText[];
  settings: PaperSettings;
  partLabel?: string | undefined;
  teacher: boolean;
  reading: boolean;
  onPageCount: (n: number) => void;
  numberOffset?: number;
  textNumberOffset?: number;
  pageStartOffset?: number;
  bookTotalPages?: number;
  isLastPart?: boolean;
  showEndOfPaper?: boolean;
}) {
  const measured = useRef<HTMLDivElement>(null);
  const initialRows = readingRows(texts, (s) => s.length * 6.7, 627, textNumberOffset);
  const [pages, setPages] = useState<number[][]>(() => [
    (reading ? initialRows : blocks).map((_, i) => i),
  ]);
  const [rows, setRows] = useState<ReadingRow[]>(initialRows);
  const numbered = numberBlocks(numberTextSections(blocks, textNumberOffset));
  const marks = blocks.reduce((sum, b) => sum + b.marks, 0);
  const badge = partLabel || settings.partLabel;
  const effectiveTotalPages = bookTotalPages ?? pageStartOffset + pages.length;

  useEffect(() => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (context) {
      context.font = '12.5px "Times New Roman"';
      setRows(readingRows(texts, (s) => context.measureText(s).width, 627, textNumberOffset));
    }
  }, [texts, textNumberOffset]);

  useEffect(() => {
    const element = measured.current;
    if (!element) return;
    const update = () => {
      const heights = Array.from(element.children).map(
        (child) => child.getBoundingClientRect().height + (reading ? 0 : 24),
      );
      setPages(
        packPages(
          heights,
          reading ? 830 : 730,
          reading ? 865 : 900,
          reading
            ? undefined
            : (index) => numbered[index]?.block.type === "section" && index < heights.length - 1,
        ),
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [blocks, teacher, reading, rows]);

  useEffect(() => onPageCount(pages.length), [pages.length, onPageCount]);

  return (
    <>
      <div className="paper-measure" ref={measured} aria-hidden="true">
        {reading
          ? rows.map((row, i) => (
              <div key={i}>
                <ReadingLine row={row} />
              </div>
            ))
          : numbered.map(({ block, number }) => (
              <div key={block.id}>
                <Question
                  block={block}
                  number={block.type === "section" ? number : number + numberOffset}
                  teacher={teacher}
                />
              </div>
            ))}
      </div>
      <div className="paper-stack">
        {pages.map((indices, pageIndex) => {
          const continuousPage = pageStartOffset + pageIndex + 1;
          return (
            <article
              className="paper-page"
              aria-label={`Paper page ${continuousPage}`}
              key={pageIndex}
            >
              {reading ? (
                <div className="reading-page-body">
                  {pageIndex === 0 && (
                    <div className="reading-part-banner">
                      <div className="reading-part-title">PART {badge}</div>
                      <div className="reading-part-instruction">
                        {settings.autoInstruction
                          ? readingInstructionText(
                              partTextCount({ texts, blocks }),
                              numberOffset + 1,
                              blocks.filter((b) => b.type !== "section").length,
                              badge,
                              textNumberOffset,
                            )
                          : settings.instruction}
                      </div>
                    </div>
                  )}
                  {indices.map((index) => {
                    const row = rows[index];
                    return row ? <ReadingLine key={index} row={row} /> : null;
                  })}
                  {pageIndex === pages.length - 1 && (
                    <div className="end-part reading-end-part">
                      <div>END OF READING PASSAGE FOR PART {badge}</div>
                      {Boolean(showEndOfPaper) && isLastPart && (
                        <div className="end-paper">END OF READING PASSAGES</div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="qa-page-body">
                  {pageIndex === 0 && <Header settings={settings} partLabel={partLabel} />}
                  <div className="margin-note left">{settings.marginWarning}</div>
                  <div className="margin-note right">{settings.marginWarning}</div>
                  <div className="frame-box">
                    {pageIndex === 0 && (
                      <div className="frame-instruction">
                        <span className="frame-instruction-text">{settings.instruction}</span>
                        <span className="frame-marks">
                          ({settings.autoMarks ? marks : settings.marksText}{" "}
                          {(settings.autoMarks ? marks : 1) === 1 ? "mark" : "marks"})
                        </span>
                      </div>
                    )}
                    {indices.map((index) => {
                      const item = numbered[index];
                      return item ? (
                        <Question
                          key={item.block.id}
                          {...item}
                          number={
                            item.block.type === "section" ? item.number : item.number + numberOffset
                          }
                          teacher={teacher}
                        />
                      ) : null;
                    })}
                    {pageIndex === pages.length - 1 && (
                      <div className="end-part">
                        <div>{settings.endLabel}</div>
                        {Boolean(showEndOfPaper) && isLastPart && (
                          <div className="end-paper">END OF PAPER</div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="bottom-warning">{settings.marginWarning}</div>
                </div>
              )}
              <Footer
                settings={settings}
                pageNumber={continuousPage}
                totalPages={effectiveTotalPages}
                reading={reading}
              />
            </article>
          );
        })}
      </div>
    </>
  );
}