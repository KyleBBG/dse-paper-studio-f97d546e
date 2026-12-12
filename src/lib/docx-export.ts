import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeightRule,
  LineNumberRestartFormat,
  PageNumber,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import {
  choices,
  matchLetters,
  numberBlocks,
  parseCloze,
  parseTable,
  partInstruction,
  roman,
  type Block,
  type PaperPart,
  type PaperSettings,
} from "./paper";

const FONT = "Times New Roman";
const SIZE = 23; // 11.5pt in half-points
const INK = "000000";
const NIL = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const LINE = { style: BorderStyle.SINGLE, size: 6, color: INK };
const BOX = { top: LINE, bottom: LINE, left: LINE, right: LINE, insideHorizontal: NIL, insideVertical: NIL };
const NO_BOX = { top: NIL, bottom: NIL, left: NIL, right: NIL, insideHorizontal: NIL, insideVertical: NIL };

type Runs = (TextRun | string)[];

function run(text: string, opts: { bold?: boolean; italics?: boolean; underline?: boolean } = {}) {
  return new TextRun({ text, font: FONT, size: SIZE, ...opts });
}
function para(text: string, opts: { bold?: boolean; italics?: boolean; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; spacing?: number } = {}) {
  return new Paragraph({
    alignment: opts.align,
    spacing: opts.spacing ? { line: opts.spacing, lineRule: "auto" } : undefined,
    children: [run(text, { bold: opts.bold, italics: opts.italics })],
  });
}
function cell(children: (Paragraph | Table)[], opts: { width?: number; borders?: object; span?: number; align?: (typeof AlignmentType)[keyof typeof AlignmentType] } = {}) {
  return new TableCell({
    columnSpan: opts.span,
    width: opts.width ? { size: opts.width, type: WidthType.DXA } : undefined,
    borders: opts.borders ?? NO_BOX,
    verticalAlign: VerticalAlign.CENTER,
    children,
  });
}
function row(cells: TableCell[], height?: number) {
  return new TableRow({
    children: cells,
    ...(height ? { height: { value: height, rule: HeightRule.EXACT } } : {}),
  });
}

/** Blanks rendered from [answers]: numbered roman in student mode, answers in teacher mode. */
function blankRuns(source: string, teacher: boolean): Runs {
  const runs: Runs = [];
  parseCloze(source).forEach((part, i, all) => {
    if (part.answer) {
      runs.push(run(`(${roman(part.number)}) `));
      runs.push(
        teacher
          ? new TextRun({ text: part.text, font: FONT, size: SIZE, bold: true, underline: {} })
          : run("\u00a0".repeat(6)),
      );
    } else if (part.text) {
      runs.push(run(part.text));
    } else if (i === all.length - 1) {
      runs.push(run(""));
    }
  });
  return runs;
}

function questionContent(block: Block, teacher: boolean): (Paragraph | Table)[] {
  const content: (Paragraph | Table)[] = [];
  const [prompt, ...rest] = block.text.split("\n");
  const body = rest.join("\n");
  if (block.type === "cloze" && body) {
    content.push(new Paragraph({ children: blankRuns(prompt, teacher) }));
  } else {
    prompt.split("\n").forEach((line) => content.push(para(line)));
  }
  if (block.type === "short") {
    content.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: NO_BOX,
        children: Array.from({ length: block.lines }, (_, i) =>
          row([
            cell(
              [para(teacher && i === 0 ? block.answer : "", { spacing: 240 })],
              { borders: { ...NO_BOX, bottom: LINE } },
            ),
          ], 482), // 0.85cm
        ),
      }),
    );
  }
  if (block.type === "mc") {
    const indent = { left: 454 };
    if (block.mcMode === "tick") {
      (block.tickOptions ?? []).forEach((option) => {
        const checked = option.checked;
        content.push(
          new Paragraph({
            indent,
            children: [
              run(teacher && checked ? "\u2611 " : "\u2610 "),
              run(option.text),
            ],
          }),
        );
      });
    } else if (block.mcInline) {
      content.push(
        new Paragraph({
          indent,
          children: choices.flatMap((letter, i): Runs => {
            const correct = teacher && block.correct === letter;
            return [
              run(`${letter} ${block.options[i] ?? ""}${correct ? " \u2713" : ""}`, { bold: correct }),
              ...(i < choices.length - 1 ? [run("   ")] : []),
            ];
          }),
        }),
      );
    } else {
      block.options.forEach((option, i) => {
        const correct = teacher && block.correct === choices[i];
        content.push(
          new Paragraph({
            indent,
            children: [run(choices[i], { bold: correct }), run(`  ${option}${correct ? "  \u2713" : ""}`)],
          }),
        );
      });
    }
  }
  if (block.type === "tf") {
    content.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: BOX,
        children: [
          new TableRow({
            tableHeader: true,
            children: [
              cell([para("")], { borders: NO_BOX }),
              ...(["T", "F", "NG"] as const).map((t) => cell([para(t, { align: AlignmentType.CENTER })], { borders: NO_BOX })),
            ],
          }),
          ...block.statements.map((statement, i) =>
            row([
              cell([para(`(${roman(i + 1)}) ${statement.text}`)]),
              ...(["T", "F", "NG"] as const).map((t) =>
                cell([para(teacher && statement.answer === t ? "\u2713" : "", { align: AlignmentType.CENTER })]),
              ),
            ]),
          ),
        ],
      }),
    );
  }
  if (block.type === "cloze" && body) {
    content.push(new Paragraph({ spacing: { line: 312, lineRule: "auto" }, children: blankRuns(body, teacher) }));
  }
  if (block.type === "proof") {
    const head = block.proofHead ?? ["Summary", "", "Correction"];
    content.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: BOX,
        children: [
          new TableRow({
            tableHeader: true,
            children: [
              cell([para(head[0], { bold: true })], { borders: NO_BOX }),
              cell([para(head[1], { bold: true, align: AlignmentType.CENTER })], { borders: NO_BOX, width: 700 }),
              cell([para(head[2], { bold: true })], { borders: NO_BOX }),
            ],
          }),
          ...block.proofRows.map((r, i) =>
            row([
              cell([para(`${r.example ? "(example) " : ""}${r.summary}`)]),
              cell([para(`(${roman(i + 1)})`, { align: AlignmentType.CENTER })], { width: 700 }),
              cell([para(teacher && r.answer ? r.answer : "")]),
            ]),
          ),
        ],
      }),
    );
  }
  if (block.type === "matching") {
    const choicesFirst = block.matchingLayout === "top";
    const pairsTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: BOX,
      children: [
        new TableRow({
          tableHeader: true,
          children: [
            cell([para(block.matchingHead?.[0] ?? "", { bold: true })], { borders: NO_BOX }),
            cell([para(block.matchingHead?.[2] ?? "Answer", { bold: true })], { borders: NO_BOX, width: 1200 }),
          ],
        }),
        ...block.matchingPairs.map((p) =>
          row([
            cell([para(`${p.example ? "(example) " : ""}${p.label ? `${p.label} ` : ""}${p.item}`)]),
            cell([para(teacher && p.answer ? p.answer : "")], { width: 1200 }),
          ]),
        ),
      ],
    });
    const choicesParas = block.matchingChoices.map((choice, i) =>
      new Paragraph({ indent: { left: 340 }, children: [run(`${matchLetters[i]} `, { bold: false }), run(choice)] }),
    );
    content.push(...(choicesFirst ? choicesParas : []), pairsTable, ...(choicesFirst ? [] : choicesParas));
  }
  if (block.type === "table") {
    content.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: BOX,
        children: [
          ...(block.tableHead.length
            ? [
                new TableRow({
                  tableHeader: true,
                  children: block.tableHead.map((head) => cell([para(head, { bold: true })], { borders: NO_BOX })),
                }),
              ]
            : []),
          ...block.tableRows.map((r) =>
            row(
              r.cells.map((c, j) =>
                cell(
                  [new Paragraph({ children: blankRuns(c.text, teacher) })],
                  { borders: NO_BOX, ...(block.tableRowHeader && j === 0 ? {} : {}) },
                ),
              ),
            ),
          ),
        ],
      }),
    );
  }
  if (block.type === "table" && body === "" && block.text.includes("\n")) {
    // prompt-only fallback handled above; nothing extra
  }
  return content;
}

function qabPartChildren(part: PaperPart, numberOffset: number, teacher: boolean, settings: PaperSettings, isLast: boolean): (Paragraph | Table)[] {
  const numbered = numberBlocks(part.blocks);
  const marks = part.blocks.reduce((sum, b) => sum + b.marks, 0);
  const marksText = settings.autoMarks ? String(marks) : part.marksText || String(marks);
  const instruction = partInstruction(part, numberOffset);
  const children: (Paragraph | Table)[] = [];
  const rows: TableRow[] = [
    row([cell([new Paragraph({ children: [run(instruction), run(`  (${marksText} ${marks === 1 ? "mark" : "marks"})`, { italics: true })] })], { span: 3 })]),
  ];
  numbered.forEach(({ block, number }) => {
    const label = block.type === "section" ? "" : `${number + numberOffset}.`;
    const isSection = block.type === "section";
    rows.push(
      row([
        cell([para(label, { bold: true })], { width: 454 }),
        cell(
          isSection
            ? [para(block.text, { bold: true })]
            : questionContent(block, teacher),
          { width: 7900 },
        ),
        cell(
          [para(!isSection && block.marks > 0 ? `(${block.marks} ${block.marks === 1 ? "mark" : "marks"})` : "", { italics: true, align: AlignmentType.RIGHT })],
          { width: 1247 },
        ),
      ]),
    );
  });
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      columnWidths: [454, 7900, 1247],
      borders: { ...BOX, insideHorizontal: NIL, insideVertical: NIL },
      children: rows,
    }),
  );
  children.push(para(part.endLabel, { bold: true, align: AlignmentType.CENTER }));
  if (isLast && settings.showEndOfPaper) {
    children.push(para("END OF PAPER", { bold: true, align: AlignmentType.CENTER }));
  }
  return children;
}

function rpPartChildren(part: PaperPart, textStart: number, settings: PaperSettings, isLast: boolean): (Paragraph | Table)[] {
  const children: (Paragraph | Table)[] = [];
  part.texts.forEach((text, i) => {
    children.push(para(`Text ${textStart + i}`, { bold: true }));
    children.push(para(text.title, { bold: true }));
    text.body
      .split(/\n\s*\n/)
      .filter((p) => p.trim())
      .forEach((paragraph, pIndex) => {
        children.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { line: 312, lineRule: "auto" },
            children: [run(`[${pIndex + 1}] `, { bold: true }), run(paragraph.trim())],
          }),
        );
      });
  });
  children.push(para(`END OF READING PASSAGE FOR PART ${part.label}`, { bold: true, align: AlignmentType.CENTER }));
  if (isLast && settings.showEndOfPaper) {
    children.push(para("END OF READING PASSAGES", { bold: true, align: AlignmentType.CENTER }));
  }
  return children;
}

function pageHeader(part: PaperPart, settings: PaperSettings, reading: boolean) {
  const info = [settings.title, settings.language, part.paperLine ?? settings.paperLine, settings.bookLine];
  return new Header({
    children: [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: NO_BOX,
        children: [
          row([
            cell([para(info[0], { bold: true }), ...info.slice(1).map((line) => para(line))], { width: 6500 }),
            ...(reading
              ? [cell([para("")], { width: 2500 })]
              : [
                  new TableCell({
                    width: { size: 2500, type: WidthType.DXA },
                    borders: { top: LINE, bottom: LINE, left: LINE, right: LINE },
                    verticalAlign: VerticalAlign.CENTER,
                    children: [para(part.label, { bold: true, align: AlignmentType.CENTER }), para(part.subtitle, { align: AlignmentType.CENTER })],
                  }),
                ]),
            cell([para("")], { width: 900 }),
          ]),
        ],
      }),
    ],
  });
}

function pageFooter(part: PaperPart, settings: PaperSettings) {
  const prefix = part.footerPrefix ?? settings.footerPrefix;
  return new Footer({
    children: [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: NO_BOX,
        children: [
          row([
            cell([para(prefix)], { width: 3600 }),
            cell(
              [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: "Page ", font: FONT, size: SIZE }),
                    new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: SIZE }),
                    new TextRun({ text: " of ", font: FONT, size: SIZE }),
                    new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: SIZE }),
                  ],
                }),
              ],
              { width: 3600 },
            ),
            cell([para("")], { width: 3600 }),
          ]),
        ],
      }),
    ],
  });
}

export async function exportDocx(options: {
  parts: PaperPart[];
  settings: PaperSettings;
  reading: boolean;
  teacher: boolean;
}) {
  const { parts, settings, reading, teacher } = options;
  const questionOffsets: number[] = [];
  const textOffsets: number[] = [];
  parts.reduce((acc, p) => {
    questionOffsets.push(acc);
    return acc + p.blocks.filter((b) => b.type !== "section").length;
  }, 0);
  parts.reduce((acc, p) => {
    textOffsets.push(acc);
    return acc + p.texts.length;
  }, 0);

  const doc = new Document({
    styles: { default: { document: { run: { font: FONT, size: SIZE } } } },
    sections: parts.map((part, i) => ({
      properties: {
        page: {
          size: { width: 11906, height: 16838 }, // A4 portrait
          margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
        },
        ...(reading
          ? { lineNumbers: { countBy: 5, restart: LineNumberRestartFormat.NEW_PAGE } }
          : {}),
      },
      headers: { default: pageHeader(part, settings, reading) },
      footers: { default: pageFooter(part, settings) },
      children: reading
        ? rpPartChildren(part, textOffsets[i] ?? 0, settings, i === parts.length - 1)
        : qabPartChildren(part, questionOffsets[i] ?? 0, teacher, settings, i === parts.length - 1),
    })),
  });

  const blob = await Packer.toBlob(doc);
  const base = (parts[0]?.code ?? settings.code ?? settings.footerPrefix.replace(/-+$/, "")).replace(/-+$/, "");
  const name = `${base.replace(/[\\/:*?"<>|]/g, "-")}_${reading ? "RP" : "QAB"}.docx`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
