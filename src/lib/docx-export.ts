import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  FrameAnchorType,
  Header,
  HeightRule,
  HorizontalPositionAlign,
  LineNumberRestartFormat,
  PageNumber,
  Packer,
  Paragraph,
  SectionType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  VerticalPositionAlign,
  WidthType,
  type IBorderOptions,
  type ITableBordersOptions,
  type ITableCellBorders,
  type TableVerticalAlign,
} from "docx";
import {
  choices,
  matchLetters,
  numberBlocks,
  numberTextSections,
  parseCloze,
  parseTable,
  partInstruction,
  partTextCount,
  roman,
  truths,
  type Block,
  type PaperPart,
  type PaperSettings,
} from "./paper";

const FONT = "Times New Roman";
const SIZE = 23; // 11.5pt in half-points
const LINE_NUM_SIZE = 18; // 9pt in half-points
const MARGIN_NOTE_SIZE = 17; // 8.5pt in half-points
const INK = "000000";
const ANSWER_COLOR = "C82829";
const PAGE_WIDTH = 11906;
const PAGE_HEIGHT = 16838;
const PAGE_MARGIN = 1134;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2;
const BOX_WIDTH = CONTENT_WIDTH;
const QUESTION_WIDTH = BOX_WIDTH - 240;
const NUMBER_WIDTH = 454; // 0.8cm
const MARKS_WIDTH = 1650;
const PROMPT_WIDTH = QUESTION_WIDTH - NUMBER_WIDTH - MARKS_WIDTH;
const ANSWER_LINE_HEIGHT = 480;

const NIL: IBorderOptions = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const LINE: IBorderOptions = { style: BorderStyle.SINGLE, size: 6, color: INK };
const THICK_LINE: IBorderOptions = { style: BorderStyle.SINGLE, size: 12, color: INK };
const GRID: ITableBordersOptions = {
  top: LINE,
  bottom: LINE,
  left: LINE,
  right: LINE,
  insideHorizontal: LINE,
  insideVertical: LINE,
};
const ITEM_BOX_BORDERS: ITableBordersOptions = {
  top: NIL,
  bottom: NIL,
  left: LINE,
  right: LINE,
  insideHorizontal: NIL,
  insideVertical: NIL,
};
const TOP_BOX_BORDERS: ITableBordersOptions = {
  top: LINE,
  bottom: NIL,
  left: LINE,
  right: LINE,
  insideHorizontal: NIL,
  insideVertical: NIL,
};
const BOTTOM_BOX_BORDERS: ITableBordersOptions = {
  top: NIL,
  bottom: LINE,
  left: LINE,
  right: LINE,
  insideHorizontal: NIL,
  insideVertical: NIL,
};
const NO_TABLE_BORDERS: ITableBordersOptions = {
  top: NIL,
  bottom: NIL,
  left: NIL,
  right: NIL,
  insideHorizontal: NIL,
  insideVertical: NIL,
};
const BOTTOM_CELL_BORDER: ITableCellBorders = {
  top: NIL,
  bottom: LINE,
  left: NIL,
  right: NIL,
};

type Alignment = (typeof AlignmentType)[keyof typeof AlignmentType];
type CellContent = Paragraph | Table;

function run(
  text: string,
  opts: {
    bold?: boolean;
    italics?: boolean;
    underline?: boolean;
    color?: string;
    size?: number;
  } = {},
) {
  return new TextRun({
    text,
    font: FONT,
    size: opts.size ?? SIZE,
    color: opts.color ?? INK,
    ...(opts.bold !== undefined ? { bold: opts.bold } : {}),
    ...(opts.italics !== undefined ? { italics: opts.italics } : {}),
    ...(opts.underline ? { underline: {} } : {}),
  });
}

function para(
  text: string,
  opts: {
    bold?: boolean;
    italics?: boolean;
    align?: Alignment;
    spacing?: { before?: number; after?: number; line?: number };
    color?: string;
    size?: number;
  } = {},
) {
  return new Paragraph({
    ...(opts.align !== undefined ? { alignment: opts.align } : {}),
    ...(opts.spacing !== undefined
      ? {
          spacing: {
            ...(opts.spacing.before !== undefined ? { before: opts.spacing.before } : {}),
            ...(opts.spacing.after !== undefined ? { after: opts.spacing.after } : {}),
            line: opts.spacing.line ?? 276,
            lineRule: "auto",
          },
        }
      : { spacing: { line: 276, lineRule: "auto" } }),
    children: [
      run(text, {
        ...(opts.bold !== undefined ? { bold: opts.bold } : {}),
        ...(opts.italics !== undefined ? { italics: opts.italics } : {}),
        ...(opts.color !== undefined ? { color: opts.color } : {}),
        ...(opts.size !== undefined ? { size: opts.size } : {}),
      }),
    ],
  });
}

function cell(
  children: CellContent[],
  opts: {
    width: number;
    borders?: ITableCellBorders;
    span?: number;
    margins?: { top: number; bottom: number; left: number; right: number };
    verticalAlign?: TableVerticalAlign;
  },
) {
  return new TableCell({
    ...(opts.span !== undefined ? { columnSpan: opts.span } : {}),
    width: { size: opts.width, type: WidthType.DXA },
    ...(opts.borders ? { borders: opts.borders } : {}),
    ...(opts.margins ? { margins: opts.margins } : {}),
    verticalAlign: opts.verticalAlign ?? VerticalAlign.CENTER,
    children,
  });
}

function row(cells: TableCell[], height?: number) {
  return new TableRow({
    cantSplit: true,
    children: cells,
    ...(height !== undefined ? { height: { value: height, rule: HeightRule.EXACT } } : {}),
  });
}

function nativeTable(
  rows: TableRow[],
  columnWidths: number[],
  borders: ITableBordersOptions = NO_TABLE_BORDERS,
) {
  return new Table({
    width: { size: columnWidths.reduce((sum, width) => sum + width, 0), type: WidthType.DXA },
    columnWidths,
    borders,
    rows,
  });
}

function blankRuns(source: string, teacher: boolean, numberOffset = 0): TextRun[] {
  const runs: TextRun[] = [];
  parseCloze(source).forEach((part) => {
    if (part.answer) {
      runs.push(run(`(${roman(part.number + numberOffset)}) `, { bold: false }));
      runs.push(
        new TextRun({
          text: teacher ? part.text : "\u00a0".repeat(8),
          font: FONT,
          size: SIZE,
          bold: teacher,
          color: teacher ? ANSWER_COLOR : INK,
          underline: {},
        }),
      );
    } else if (part.text) {
      runs.push(run(part.text));
    }
  });
  return runs;
}

function summaryBlankRuns(source: string): TextRun[] {
  return parseCloze(source).flatMap((part) =>
    part.answer ? [run(`(${roman(part.number)})`)] : part.text ? [run(part.text)] : [],
  );
}

function shortAnswerTable(block: Block, teacher: boolean): Table {
  const starter = block.starter?.trim() ? `${block.starter.trim()} ` : "";
  const ending = block.ending ?? "";
  return nativeTable(
    Array.from({ length: block.lines }, (_, index) => {
      const children: TextRun[] = [];
      if (index === 0 && starter) children.push(run(starter));
      if (teacher && index === 0 && block.answer) {
        children.push(run(block.answer, { bold: true, color: ANSWER_COLOR }));
      }
      if (index === block.lines - 1 && ending) children.push(run(ending));
      if (children.length === 0) children.push(run(""));
      return row(
        [
          cell([new Paragraph({ children })], {
            width: PROMPT_WIDTH,
            borders: BOTTOM_CELL_BORDER,
          }),
        ],
        ANSWER_LINE_HEIGHT,
      );
    }),
    [PROMPT_WIDTH],
  );
}

function multipleChoiceContent(block: Block, teacher: boolean, body: string): CellContent[] {
  const mode = block.mcMode ?? (block.mcInline ? "summary" : "single");

  if (mode === "tick") {
    return (block.tickOptions ?? []).map((option) => {
      const checked = Boolean(teacher && option.checked);
      return new Paragraph({
        indent: { left: 454 },
        spacing: { after: 40, line: 276, lineRule: "auto" },
        children: [
          run(checked ? "☑ " : "☐ ", {
            bold: checked,
            ...(checked ? { color: ANSWER_COLOR } : {}),
          }),
          run(option.text),
        ],
      });
    });
  }

  if (mode === "summary") {
    const content: CellContent[] = [];
    const source = body || block.text;
    content.push(
      new Paragraph({
        spacing: { after: 70, line: 290, lineRule: "auto" },
        children: summaryBlankRuns(source),
      }),
    );
    const blanks = parseCloze(source).filter((part) => part.answer);
    blanks.forEach((blank, index) => {
      const options = (block.options[index] ?? "").split("|").map((option) => option.trim());
      const correct = blank.text.trim().toUpperCase();
      content.push(
        new Paragraph({
          indent: { left: 454 },
          spacing: { after: 60, line: 276, lineRule: "auto" },
          children: [
            run(`(${roman(index + 1)})  `),
            ...choices.flatMap((letter, choiceIndex) => {
              const isCorrect = Boolean(teacher && correct === letter);
              return [
                run(letter, { bold: false }),
                run(` ${options[choiceIndex] ?? ""}`),
                ...(isCorrect ? [run(" ✓", { bold: true, color: ANSWER_COLOR })] : []),
                ...(choiceIndex < choices.length - 1 ? [run("   ")] : []),
              ];
            }),
          ],
        }),
      );
    });
    return content;
  }

  const gridWidth = 1520;
  const leftWidth = PROMPT_WIDTH - gridWidth;
  const circleColWidth = Math.floor(gridWidth / 4);
  const optionRows = block.options.slice(0, 4).map((option, index) => {
    const letter = choices[index] ?? "";
    return new Paragraph({
      spacing: { after: 40, line: 276, lineRule: "auto" },
      children: [run(letter, { bold: false }), run(`   ${option}`)],
    });
  });

  const gridHeader = row(
    choices.map((letter) =>
      cell([para(letter, { align: AlignmentType.CENTER, bold: false, spacing: { after: 20 } })], {
        width: circleColWidth,
      }),
    ),
  );

  const gridCircles = row(
    choices.map((letter) => {
      const isCorrect = Boolean(teacher && block.correct === letter);
      return cell(
        [
          para(isCorrect ? "●" : "○", {
            align: AlignmentType.CENTER,
            bold: isCorrect,
            color: isCorrect ? ANSWER_COLOR : INK,
            spacing: { after: 0 },
          }),
        ],
        { width: circleColWidth },
      );
    }),
  );

  const rightGrid = nativeTable([gridHeader, gridCircles], Array(4).fill(circleColWidth));

  return [
    nativeTable(
      [
        row([
          cell(optionRows, { width: leftWidth, verticalAlign: VerticalAlign.TOP }),
          cell([rightGrid], { width: gridWidth, verticalAlign: VerticalAlign.BOTTOM }),
        ]),
      ],
      [leftWidth, gridWidth],
    ),
  ];
}

function truthTable(block: Block, teacher: boolean): Table {
  const colWidth = 520;
  const widths = [PROMPT_WIDTH - colWidth * 3, colWidth, colWidth, colWidth];
  return nativeTable(
    [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          cell([para("")], { width: widths[0]! }),
          ...truths.map((truth, index) =>
            cell([para(truth, { align: AlignmentType.CENTER, bold: true, spacing: { after: 20 } })], {
              width: widths[index + 1]!,
            }),
          ),
        ],
      }),
      ...block.statements.map((statement, index) =>
        row([
          cell([para(`(${roman(index + 1)}) ${statement.text}`, { spacing: { after: 40 } })], {
            width: widths[0]!,
          }),
          ...truths.map((truth, truthIndex) => {
            const isCorrect = Boolean(teacher && statement.answer === truth);
            return cell(
              [
                para(isCorrect ? "✓" : "○", {
                  align: AlignmentType.CENTER,
                  bold: isCorrect,
                  color: isCorrect ? ANSWER_COLOR : INK,
                  spacing: { after: 20 },
                }),
              ],
              { width: widths[truthIndex + 1]! },
            );
          }),
        ]),
      ),
    ],
    widths,
    GRID,
  );
}

function proofTable(block: Block, teacher: boolean): Table {
  const [summaryHead, middleHead, correctionHead] = block.proofHead ?? [
    "Summary",
    "",
    "Correction",
  ];
  const widths = [PROMPT_WIDTH - 2100, 700, 1400];
  let romanIndex = 0;
  return nativeTable(
    [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [summaryHead, middleHead, correctionHead].map((head, index) =>
          cell(
            [
              para(head, {
                bold: true,
                spacing: { after: 40 },
                ...(index === 1 ? { align: AlignmentType.CENTER } : {}),
              }),
            ],
            { width: widths[index]! },
          ),
        ),
      }),
      ...block.proofRows.map((proofRow) => {
        const number = proofRow.example ? "" : `(${roman(++romanIndex)})`;
        const showAnswer = proofRow.example || teacher;
        const answer = showAnswer
          ? proofRow.example
            ? proofRow.answer
              ? `${proofRow.answer} (example)`
              : "(example)"
            : proofRow.answer
          : "";
        return row([
          cell([para(proofRow.summary, { spacing: { after: 40 } })], { width: widths[0]! }),
          cell([para(number, { align: AlignmentType.CENTER, spacing: { after: 40 } })], {
            width: widths[1]!,
          }),
          cell(
            [
              para(answer, {
                bold: Boolean(answer),
                color: answer ? ANSWER_COLOR : INK,
                spacing: { after: 40 },
              }),
            ],
            { width: widths[2]! },
          ),
        ]);
      }),
    ],
    widths,
    GRID,
  );
}

function matchingContent(block: Block, teacher: boolean): CellContent[] {
  const [leftHead, middleHead, answerHead] = block.matchingHead ?? ["Person / Group", "", "Answer"];
  const widths = [PROMPT_WIDTH - 2100, 700, 1400];
  let romanIndex = 0;
  const pairs = nativeTable(
    [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [leftHead, middleHead, answerHead].map((head, index) =>
          cell(
            [
              para(head, {
                bold: true,
                spacing: { after: 40 },
                ...(index === 1 ? { align: AlignmentType.CENTER } : {}),
              }),
            ],
            { width: widths[index]! },
          ),
        ),
      }),
      ...block.matchingPairs.map((pair) => {
        const number = pair.example ? "" : pair.label?.trim() || `(${roman(++romanIndex)})`;
        const showAnswer = pair.example || teacher;
        const answer = showAnswer
          ? pair.example
            ? pair.answer
              ? `${pair.answer} (example)`
              : "(example)"
            : pair.answer
          : "";
        return row([
          cell([para(pair.item, { spacing: { after: 40 } })], { width: widths[0]! }),
          cell([para(number, { align: AlignmentType.CENTER, spacing: { after: 40 } })], {
            width: widths[1]!,
          }),
          cell(
            [
              para(answer, {
                bold: Boolean(answer),
                color: answer ? ANSWER_COLOR : INK,
                spacing: { after: 40 },
              }),
            ],
            { width: widths[2]! },
          ),
        ]);
      }),
    ],
    widths,
    GRID,
  );
  const choiceParagraphs = block.matchingChoices.map(
    (choice, index) =>
      new Paragraph({
        indent: { left: 340 },
        spacing: { before: index === 0 ? 80 : 0, after: 40, line: 276, lineRule: "auto" },
        children: [run(`${matchLetters[index] ?? ""}`, { bold: false }), run(`   ${choice}`)],
      }),
  );
  return block.matchingLayout === "top"
    ? [...choiceParagraphs, pairs]
    : [pairs, ...choiceParagraphs];
}

function completionTable(block: Block, teacher: boolean): Table {
  const columnCount = Math.max(
    block.tableHead.length,
    ...block.tableRows.map((tableRow) => tableRow.cells.length),
    1,
  );
  const baseWidth = Math.floor(PROMPT_WIDTH / columnCount);
  const widths = Array.from({ length: columnCount }, (_, index) =>
    index === columnCount - 1 ? PROMPT_WIDTH - baseWidth * (columnCount - 1) : baseWidth,
  );
  let blankIndex = 0;
  return nativeTable(
    [
      ...(block.tableHead.length
        ? [
            new TableRow({
              tableHeader: true,
              cantSplit: true,
              children: block.tableHead.map((head, index) =>
                cell([para(head, { bold: true, spacing: { after: 40 } })], {
                  width: widths[index]!,
                }),
              ),
            }),
          ]
        : []),
      ...block.tableRows.map((tableRow) =>
        row(
          tableRow.cells.map((tableCell, index) => {
            const parts = parseTable(tableCell.text);
            const cellBlankCount = parts.filter((part) => part.answer).length;
            const children = blankRuns(tableCell.text, teacher, blankIndex);
            blankIndex += cellBlankCount;
            return cell(
              [
                new Paragraph({
                  spacing: { after: 40, line: 276, lineRule: "auto" },
                  children,
                }),
              ],
              { width: widths[index]! },
            );
          }),
        ),
      ),
    ],
    widths,
    GRID,
  );
}

function questionContent(block: Block, teacher: boolean): CellContent[] {
  const [prompt = "", ...rest] = block.text.split("\n");
  const body = rest.join("\n");
  const mode = block.mcMode ?? (block.mcInline ? "summary" : "single");
  const content: CellContent[] = [];

  if (
    (block.type === "cloze" ||
      block.type === "table" ||
      (block.type === "mc" && mode === "summary")) &&
    !body
  ) {
    content.push(
      para(
        block.type === "table"
          ? "Complete the table below."
          : block.type === "mc"
            ? "Complete the summary below."
            : prompt,
        { spacing: { after: 70 } },
      ),
    );
  } else {
    content.push(para(prompt, { spacing: { after: 70 } }));
  }

  if (block.type === "short") content.push(shortAnswerTable(block, teacher));
  if (block.type === "mc") content.push(...multipleChoiceContent(block, teacher, body));
  if (block.type === "tf") content.push(truthTable(block, teacher));
  if (block.type === "cloze" && body) {
    content.push(
      new Paragraph({
        spacing: { after: 90, line: 300, lineRule: "auto" },
        children: blankRuns(body, teacher),
      }),
    );
  }
  if (block.type === "proof") content.push(proofTable(block, teacher));
  if (block.type === "matching") content.push(...matchingContent(block, teacher));
  if (block.type === "table") content.push(completionTable(block, teacher));
  return content;
}

function questionTable(
  block: Block,
  number: number,
  numberOffset: number,
  teacher: boolean,
): Table {
  const isSection = block.type === "section";
  const label = isSection ? "" : `${number + numberOffset}.`;
  return nativeTable(
    [
      row([
        cell([para(label, { bold: true, spacing: { after: 90 } })], {
          width: NUMBER_WIDTH,
          verticalAlign: VerticalAlign.TOP,
        }),
        cell(
          isSection
            ? [para(block.text, { bold: true, spacing: { after: 90 } })]
            : questionContent(block, teacher),
          {
            width: PROMPT_WIDTH,
            margins: { top: 30, bottom: 110, left: 60, right: 60 },
            verticalAlign: VerticalAlign.TOP,
          },
        ),
        cell(
          [
            para(
              !isSection && block.marks > 0
                ? `(${block.marks} ${block.marks === 1 ? "mark" : "marks"})`
                : "",
              {
                italics: true,
                align: AlignmentType.RIGHT,
                spacing: { after: 90 },
              },
            ),
          ],
          { width: MARKS_WIDTH, verticalAlign: VerticalAlign.TOP },
        ),
      ]),
    ],
    [NUMBER_WIDTH, PROMPT_WIDTH, MARKS_WIDTH],
  );
}

function qabTitleBanner(part: PaperPart, settings: PaperSettings): Table {
  const info = [
    settings.title,
    settings.language,
    part.paperLine ?? settings.paperLine,
    settings.bookLine,
  ];
  const badgeWidth = 1720;
  const sideWidth = Math.floor((CONTENT_WIDTH - badgeWidth) / 2);
  const leftWidth = CONTENT_WIDTH - badgeWidth - sideWidth;
  return nativeTable(
    [
      row([
        cell(
          [
            para(info[0]!, { bold: true, size: 25, spacing: { after: 20, line: 250 } }),
            ...info
              .slice(1)
              .map((line) => para(line, { bold: true, spacing: { after: 20, line: 250 } })),
          ],
          { width: leftWidth, verticalAlign: VerticalAlign.TOP },
        ),
        new TableCell({
          width: { size: badgeWidth, type: WidthType.DXA },
          borders: {
            top: THICK_LINE,
            bottom: THICK_LINE,
            left: THICK_LINE,
            right: THICK_LINE,
          },
          margins: { top: 60, bottom: 60, left: 60, right: 60 },
          verticalAlign: VerticalAlign.CENTER,
          children: [
            para(part.label, {
              bold: true,
              align: AlignmentType.CENTER,
              size: 54,
              spacing: { after: 20, line: 220 },
            }),
            para(part.subtitle, {
              bold: true,
              align: AlignmentType.CENTER,
              size: 16,
              spacing: { after: 0, line: 180 },
            }),
          ],
        }),
        cell([para("")], { width: sideWidth, verticalAlign: VerticalAlign.TOP }),
      ]),
    ],
    [leftWidth, badgeWidth, sideWidth],
  );
}

function boxedItem(
  innerContent: CellContent[],
  boxBorders: ITableBordersOptions,
  margins: { top: number; bottom: number; left: number; right: number },
): Table {
  return nativeTable(
    [
      row([
        cell(innerContent, {
          width: BOX_WIDTH,
          margins,
          verticalAlign: VerticalAlign.TOP,
        }),
      ]),
    ],
    [BOX_WIDTH],
    boxBorders,
  );
}

function qabPartChildren(
  part: PaperPart,
  numberOffset: number,
  textOffset: number,
  teacher: boolean,
  settings: PaperSettings,
  isLast: boolean,
): CellContent[] {
  const numbered = numberBlocks(numberTextSections(part.blocks, textOffset));
  const marks = part.blocks.reduce((sum, block) => sum + block.marks, 0);
  const marksText = settings.autoMarks ? String(marks) : part.marksText || String(marks);
  const instruction = partInstruction(part, numberOffset, textOffset);
  const warningText = settings.marginWarning || "Answers written in the margins will not be marked.";

  const children: CellContent[] = [
    qabTitleBanner(part, settings),
    para("", { spacing: { before: 0, after: 60, line: 160 } }),
    boxedItem(
