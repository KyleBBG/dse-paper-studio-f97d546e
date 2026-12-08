import type { ReadingText } from "./paper";
export type ReadingRow =
  | { kind: "heading"; title: string; textNumber: number }
  | { kind: "line"; text: string; line: number }
  | { kind: "gap" };
export function readingRows(
  texts: ReadingText[],
  measure: (text: string) => number,
  width = 627,
  startNumber = 1,
): ReadingRow[] {
  const rows: ReadingRow[] = [];
  texts.forEach((text, textIndex) => {
    let line = 1;
    rows.push({ kind: "heading", title: text.title, textNumber: startNumber + textIndex });
    text.body
      .split(/\n\s*\n/)
      .filter((p) => p.trim())
      .forEach((paragraph, paragraphIndex) => {
        if (paragraphIndex) rows.push({ kind: "gap" });
        const words = `[${paragraphIndex + 1}] ${paragraph.trim()}`.split(/\s+/);
        let current = "";
        words.forEach((word) => {
          const candidate = current ? `${current} ${word}` : word;
          if (current && measure(candidate) > width) {
            rows.push({ kind: "line", text: current, line: line++ });
            current = word;
          } else {
            current = candidate;
          }
        });
        if (current) rows.push({ kind: "line", text: current, line: line++ });
      });
    rows.push({ kind: "gap" });
  });
  return rows;
}
export function visibleLineNumber(line: number): string {
  return line === 1 || line % 5 === 0 ? String(line) : "";
}
