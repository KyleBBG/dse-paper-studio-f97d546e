export type BlockType =
  "section" | "short" | "mc" | "tf" | "cloze" | "proof" | "matching" | "table";
export type Choice = "A" | "B" | "C" | "D";
export type Truth = "T" | "F" | "NG";
export type MatchingLayout = "bottom" | "top";
export type McMode = "single" | "summary" | "tick";

export interface TickOption {
  id: string;
  text: string;
  checked: boolean;
}
export interface Statement {
  id: string;
  text: string;
  answer: Truth;
}
export interface ProofRow {
  id: string;
  summary: string;
  correction: string;
  answer: string;
  example: boolean;
}
export interface MatchingPair {
  id: string;
  item: string;
  label?: string;
  answer: string;
  example: boolean;
}
export interface TableCell {
  id: string;
  text: string;
}
export interface TableRow {
  id: string;
  cells: TableCell[];
}
export interface Block {
  id: string;
  type: BlockType;
  text: string;
  marks: number;
  lines: number;
  starter?: string;
  ending?: string;
  answer: string;
  options: string[];
  correct: Choice;
  mcInline?: boolean;
  mcMode?: McMode;
  tickOptions?: TickOption[];
  statements: Statement[];
  proofRows: ProofRow[];
  matchingPairs: MatchingPair[];
  matchingChoices: string[];
  matchingLayout?: MatchingLayout;
  tableHead: string[];
  tableRows: TableRow[];
  tableRowHeader?: boolean;
  proofHead?: [string, string, string];
  matchingHead?: [string, string, string];
}
export interface ReadingText {
  id: string;
  title: string;
  body: string;
}
export interface PaperPart {
  id: string;
  label: string;
  subtitle: string;
  instruction: string;
  autoInstruction?: boolean;
  paperLine?: string;
  footerPrefix?: string;
  code?: string;
  marksText: string;
  endLabel: string;
  customized?: string[];
  blocks: Block[];
  texts: ReadingText[];
}
export interface PaperSettings {
  title: string;
  language: string;
  paperLine: string;
  bookLine: string;
  part: "A" | "B1" | "B2";
  partLabel: string;
  subtitle: string;
  instruction: string;
  autoInstruction: boolean;
  readingInstruction?: string;
  code: string;
  autoMarks: boolean;
  marksText: string;
  marginWarning: string;
  endLabel: string;
  showEndOfPaper?: boolean;
  startPage: number;
  footerPrefix: string;
  parts?: PaperPart[];
}
export const labels: Record<BlockType, string> = {
  section: "Section divider",
  short: "Short answer",
  mc: "Multiple choice",
  tf: "True / False / Not Given",
  cloze: "Summary cloze",
  proof: "Proofreading",
  matching: "Matching",
  table: "Table completion",
};
export const addLabels: Record<BlockType, string> = {
  section: "Section Divider",
  short: "Short Answer",
  mc: "MC",
  tf: "T/F/NG",
  cloze: "Summary Cloze",
  proof: "Proofreading",
  matching: "Matching",
  table: "Table Completion",
};
export const choices: Choice[] = ["A", "B", "C", "D"];
export const truths: Truth[] = ["T", "F", "NG"];
export const matchLetters = ["A", "B", "C", "D", "E", "F", "G"];
export function roman(n: number): string {
  const values: [number, string][] = [
    [1000, "m"],
    [900, "cm"],
    [500, "d"],
    [400, "cd"],
    [100, "c"],
    [90, "xc"],
    [50, "l"],
    [40, "xl"],
    [10, "x"],
    [9, "ix"],
    [5, "v"],
    [4, "iv"],
    [1, "i"],
  ];
  let result = "";
  for (const [value, symbol] of values) {
    while (n >= value) {
      result += symbol;
      n -= value;
    }
  }
  return result;
}
export function parseCloze(text: string): { text: string; answer: boolean; number: number }[] {
  let number = 0;
  return text
    .split(/(\[[^\]]+\])/g)
    .filter(Boolean)
    .map((part) => {
      const answer = part.startsWith("[") && part.endsWith("]");
      if (answer) number++;
      return { text: answer ? part.slice(1, -1) : part, answer, number };
    });
}
export function parseTable(text: string): { text: string; answer: boolean; number: number }[] {
  let number = 0;
  return text
    .split(/(\[[^\]]+\])/g)
    .filter(Boolean)
    .map((part) => {
      const answer = part.startsWith("[") && part.endsWith("]");
      if (answer) number++;
      return { text: answer ? part.slice(1, -1) : part, answer, number };
    });
}
export function numberBlocks(blocks: Block[]): { block: Block; number: number }[] {
  let number = 0;
  return blocks.map((block) => ({ block, number: block.type === "section" ? 0 : ++number }));
}
export function answerLines(value: number): number {
  return Math.min(5, Math.max(1, Math.round(value) || 1));
}
export function packPages(
  heights: number[],
  first: number,
  following: number,
  keepWithNext?: (index: number) => boolean,
): number[][] {
  const pages: number[][] = [[]];
  let used = 0;
  heights.forEach((height, index) => {
    const capacity = pages.length === 1 ? first : following;
    const extra = keepWithNext?.(index) ? (heights[index + 1] ?? 0) : 0;
    if (used + height + extra > capacity && (pages.at(-1)?.length ?? 0) > 0) {
      pages.push([]);
      used = 0;
    }
    pages.at(-1)?.push(index);
    used += height;
  });
  return pages;
}
export function createBlock(type: BlockType): Block {
  return {
    id: crypto.randomUUID(),
    type,
    text:
      type === "section"
        ? "Text 2"
        : type === "cloze"
          ? "Complete the summary below.\nThe writer describes a [traditional] way of life."
          : type === "table"
            ? "Complete the table below.\nUse [ONE WORD] for each answer."
            : "Enter your question here.",
    marks: type === "section" ? 0 : 1,
    lines: 2,
    starter: "",
    ending: "",
    answer: "",
    options: ["Option A", "Option B", "Option C", "Option D"],
    correct: "A",
    mcInline: false,
    mcMode: "single",
    tickOptions: [
      { id: crypto.randomUUID(), text: "Statement A", checked: true },
      { id: crypto.randomUUID(), text: "Statement B", checked: false },
      { id: crypto.randomUUID(), text: "Statement C", checked: true },
      { id: crypto.randomUUID(), text: "Statement D", checked: false },
      { id: crypto.randomUUID(), text: "Statement E", checked: true },
    ],
    statements: [{ id: crypto.randomUUID(), text: "Enter a statement here.", answer: "T" }],
    proofHead: ["Summary", "", "Correction"],
    proofRows: [
      { id: crypto.randomUUID(), summary: "", correction: "", answer: "", example: true },
      { id: crypto.randomUUID(), summary: "", correction: "", answer: "", example: false },
      { id: crypto.randomUUID(), summary: "", correction: "", answer: "", example: false },
    ],
    matchingHead: ["Person / Group", "", "Answer"],
    matchingPairs: [
      { id: crypto.randomUUID(), item: "Mrs Chan", label: "", answer: "B", example: true },
      { id: crypto.randomUUID(), item: "", label: "", answer: "", example: false },
      { id: crypto.randomUUID(), item: "", label: "", answer: "", example: false },
      { id: crypto.randomUUID(), item: "", label: "", answer: "", example: false },
    ],
    matchingChoices: [
      "Comment text A",
      "Comment text B",
      "Comment text C",
      "Comment text D",
      "Comment text E",
    ],
    matchingLayout: "bottom",
    tableHead: ["Name", "Habit", "Reason"],
    tableRows: [
      {
        id: crypto.randomUUID(),
        cells: [
          { id: crypto.randomUUID(), text: "Mrs Chan" },
          { id: crypto.randomUUID(), text: "[vegetarian]" },
          { id: crypto.randomUUID(), text: "" },
        ],
      },
      {
        id: crypto.randomUUID(),
        cells: [
          { id: crypto.randomUUID(), text: "" },
          { id: crypto.randomUUID(), text: "" },
          { id: crypto.randomUUID(), text: "" },
        ],
      },
      {
        id: crypto.randomUUID(),
        cells: [
          { id: crypto.randomUUID(), text: "" },
          { id: crypto.randomUUID(), text: "" },
          { id: crypto.randomUUID(), text: "" },
        ],
      },
    ],
    tableRowHeader: false,
  };
}
export function duplicateBlock(block: Block): Block {
  return {
    ...block,
    id: crypto.randomUUID(),
    options: [...block.options],
    ...(block.tickOptions
      ? { tickOptions: block.tickOptions.map((t) => ({ ...t, id: crypto.randomUUID() })) }
      : {}),
    statements: block.statements.map((s) => ({ ...s, id: crypto.randomUUID() })),
    ...(block.proofHead ? { proofHead: [...block.proofHead] } : {}),
    proofRows: block.proofRows.map((r) => ({ ...r, id: crypto.randomUUID() })),
    ...(block.matchingHead ? { matchingHead: [...block.matchingHead] } : {}),
    matchingPairs: block.matchingPairs.map((p) => ({ ...p, id: crypto.randomUUID() })),
    matchingChoices: [...block.matchingChoices],
    tableHead: [...block.tableHead],
    tableRows: block.tableRows.map((r) => ({
      ...r,
      id: crypto.randomUUID(),
      cells: r.cells.map((c) => ({ ...c, id: crypto.randomUUID() })),
    })),
  };
}
const base: Omit<Block, "id" | "type" | "text"> = {
  marks: 1,
  lines: 2,
  starter: "",
  ending: "",
  answer: "",
  options: ["", "", "", ""],
  correct: "A",
  mcInline: false,
  mcMode: "single",
  tickOptions: [],
  statements: [],
  proofRows: [],
  matchingPairs: [],
  matchingChoices: [],
  matchingLayout: "bottom",
  tableHead: [],
  tableRows: [],
  tableRowHeader: false,
};
export const initialBlocks: Block[] = [
  { ...base, id: "section-1", type: "section", text: "Text 1", marks: 0 },
  {
    ...base,
    id: "q1",
    type: "short",
    text: "According to paragraph 1, give two reasons why traditional wet markets remain popular in Hong Kong.",
    marks: 2,
    answer: "They offer fresh produce and a sense of community.",
  },
  {
    ...base,
    id: "q2",
    type: "mc",
    text: "What does the phrase “a disappearing art” in paragraph 2 refer to?",
    options: [
      "Shopping at supermarkets",
      "The skill of choosing fresh ingredients",
      "Cooking with modern appliances",
      "Growing vegetables at home",
    ],
    correct: "B",
  },
  {
    ...base,
    id: "q3",
    type: "tf",
    text: "Decide whether the following statements are True (T), False (F) or Not Given (NG).",
    marks: 3,
    statements: [
      { id: "s1", text: "Wet markets are only visited by older residents.", answer: "F" },
      { id: "s2", text: "Some stallholders have worked in the market for decades.", answer: "T" },
      { id: "s3", text: "All wet markets will close within the next five years.", answer: "NG" },
    ],
  },
  {
    ...base,
    id: "q4",
    type: "cloze",
    text: "Complete the summary below using words from the text.\nHong Kong’s wet markets are more than places to buy food. They are an important part of the city’s [heritage]. Stallholders build strong [relationships] with their customers, passing on knowledge from one [generation] to the next.",
    marks: 3,
  },
  {
    ...base,
    id: "q5",
    type: "proof",
    text: "Each line below contains one mistake. Correct the mistake without changing the meaning of the text.",
    marks: 2,
    proofHead: ["Summary", "", "Correction"],
    proofRows: [
      {
        id: "pr1",
        summary: "Mrs Chan have sold vegetables for thirty years.",
        correction: "",
        answer: "has",
        example: true,
      },
      {
        id: "pr2",
        summary: "Fewer young people has the chance to learn it.",
        correction: "",
        answer: "have",
        example: false,
      },
      {
        id: "pr3",
        summary: "Community groups organises tours to share stories.",
        correction: "",
        answer: "organise",
        example: false,
      },
    ],
  },
  {
    ...base,
    id: "q6",
    type: "matching",
    text: "Match each person (i–ii) with the comment (A–D) that best describes their view.",
    marks: 2,
    matchingHead: ["Person / Group", "", "Answer"],
    matchingPairs: [
      { id: "mp1", item: "Mrs Chan", answer: "B", example: true },
      { id: "mp2", item: "Young chefs", answer: "A", example: false },
      { id: "mp3", item: "Community groups", answer: "D", example: false },
    ],
    matchingChoices: [
      "Wet markets are great places to find local ingredients.",
      "Regular customers feel more like neighbours than shoppers.",
      "Online deliveries will soon replace all physical markets.",
      "Sharing market stories helps keep local heritage alive.",
    ],
  },
  {
    ...base,
    id: "q7",
    type: "table",
    text: "Complete the table below based on paragraphs 2 and 3.",
    marks: 2,
    tableHead: ["Group", "Action in wet markets"],
    tableRows: [
      {
        id: "tr1",
        cells: [
          { id: "tc1", text: "Shoppers" },
          { id: "tc2", text: "Check if melons and [fish] are fresh" },
        ],
      },
      {
        id: "tr2",
        cells: [
          { id: "tc3", text: "Stallholders" },
          { id: "tc4", text: "Set aside favourite items for [regular] customers" },
        ],
      },
    ],
  },
];
export const initialTexts: ReadingText[] = [
  {
    id: "text-1",
    title: "The heartbeat of a neighbourhood",
    body: "Before the city wakes, Hong Kong’s wet markets are already alive. Under fluorescent lights, stallholders arrange glistening fish, stack leafy vegetables and greet familiar faces. For generations, these markets have offered more than fresh produce at reasonable prices. They have provided a sense of community in a city that never stops changing.\n\nChoosing the freshest ingredients is a skill learned over years. A customer might gently press a melon, examine the eyes of a fish or ask a stallholder which vegetables are in season. Yet some people now call this knowledge “a disappearing art”. As supermarkets and online deliveries become more convenient, fewer young people have the chance to learn it.\n\nAt a market in Sham Shui Po, Mrs Chan has sold vegetables for more than thirty years. She remembers what her regular customers like and often sets aside their favourites. “They are not just customers,” she says. “They are neighbours.” These relationships make the market a meeting place as much as a place of business.\n\nA new generation is beginning to recognise the value of these spaces. Young chefs visit markets to discover local ingredients, while community groups organise tours to share their stories. Rather than treating wet markets as relics of the past, they see them as a living part of Hong Kong’s heritage.\n\nThe future of wet markets remains uncertain. But preserving them is about more than protecting old buildings. It is about keeping the knowledge, relationships and everyday traditions that give a neighbourhood its heartbeat.",
  },
];
export function relabelPartDefaults(
  value: string,
  previousLabel: string,
  nextLabel: string,
): string {
  const escape = (label: string) => label.replace(/[.*+?^${}()|[\]\\]/g, "\\$" + "&");
  const previous = escape(previousLabel || "A");
  return value
    .replace(new RegExp(`PART\\s+${previous}(?![\\w])`, "gi"), () => `PART ${nextLabel}`)
    .replace(new RegExp(`-${previous}(?=-|$)`, "gi"), () => `-${nextLabel}`);
}

export function renamePart(part: PaperPart, label: string, settings: PaperSettings): PaperPart {
  if (part.label === label) return part;
  const custom = new Set(part.customized ?? []);
  const previous = part.label;
  const oldCode = part.code ?? settings.code;
  const code = custom.has("code") ? oldCode : relabelPartDefaults(oldCode, previous, label);
  return {
    ...part,
    label,
    paperLine: custom.has("paperLine")
      ? (part.paperLine ?? settings.paperLine)
      : relabelPartDefaults(part.paperLine ?? settings.paperLine, previous, label),
    code,
    footerPrefix: custom.has("footerPrefix")
      ? (part.footerPrefix ?? settings.footerPrefix)
      : code !== oldCode
        ? `${code}-`
        : relabelPartDefaults(part.footerPrefix ?? settings.footerPrefix, previous, label),
    endLabel: custom.has("endLabel")
      ? (part.endLabel || `END OF PART ${label}`)
      : part.endLabel
        ? relabelPartDefaults(part.endLabel, previous, label)
        : `END OF PART ${label}`,
  };
}

export function partTextCount(part: Pick<PaperPart, "blocks" | "texts">): number {
  const sectionCount = part.blocks.filter(
    (block) => block.type === "section" && /^Text\s+\d+$/i.test(block.text.trim()),
  ).length;
  return Math.max(part.texts.length, sectionCount);
}

export function numberTextSections(blocks: Block[], startText = 1): Block[] {
  let section = 0;
  return blocks.map((block) => {
    if (block.type !== "section") return block;
    const textNumber = startText + section++;
    return /^Text\s+\d+$/i.test(block.text.trim())
      ? { ...block, text: `Text ${textNumber}` }
      : block;
  });
}

export function createPart(
  label: string,
  settings: PaperSettings = defaultSettings(),
  startQuestionNum = 1,
): PaperPart {
  return {
    id: crypto.randomUUID(),
    label,
    subtitle: "COMPULSORY",
    instruction: readingInstructionText(1, startQuestionNum, 0, label),
    autoInstruction: true,
    paperLine: relabelPartDefaults(settings.paperLine, settings.partLabel, label),
    footerPrefix: relabelPartDefaults(settings.footerPrefix, settings.partLabel, label),
    code: relabelPartDefaults(settings.code, settings.partLabel, label),
    marksText: "",
    endLabel: `END OF PART ${label}`,
    blocks: [],
    texts: [],
  };
}
export function normalizeParts(
  settings: PaperSettings,
  blocks: Block[],
  texts: ReadingText[],
): PaperPart[] {
  const saved = settings.parts;
  if (Array.isArray(saved) && saved.length > 0 && saved.every((p) => Array.isArray(p?.blocks))) {
    return saved.map((p, i) => ({
      id: p.id || crypto.randomUUID(),
      label: p.label || String.fromCharCode(65 + i),
      subtitle: p.subtitle ?? "",
      instruction: p.instruction ?? "",
      autoInstruction: p.autoInstruction ?? true,
      ...(p.paperLine !== undefined ? { paperLine: p.paperLine } : {}),
      ...(p.footerPrefix !== undefined ? { footerPrefix: p.footerPrefix } : {}),
      ...(p.code !== undefined ? { code: p.code } : {}),
      marksText: p.marksText ?? "",
      endLabel: p.endLabel ?? "",
      ...(p.customized ? { customized: [...p.customized] } : {}),
      blocks: p.blocks,
      texts: Array.isArray(p.texts) ? p.texts : [],
    }));
  }
  return [
    {
      id: crypto.randomUUID(),
      label: settings.partLabel || settings.part || "A",
      subtitle: settings.subtitle,
      instruction: settings.instruction,
      autoInstruction: settings.autoInstruction,
      paperLine: settings.paperLine,
      footerPrefix: settings.footerPrefix,
      code: settings.code,
      marksText: settings.marksText,
      endLabel: settings.endLabel,
      blocks,
      texts,
    },
  ];
}
export function defaultSettings(): PaperSettings {
  return {
    title: "MOCK EXAM 2026",
    language: "ENGLISH LANGUAGE",
    paperLine: "PAPER 1 PART A",
    bookLine: "QUESTION-ANSWER BOOK",
    part: "A",
    partLabel: "A",
    subtitle: "COMPULSORY",
    instruction: "Read Text 1 and answer questions 1–7.",
    autoInstruction: true,
    code: "2026-MOCK-ENG LANG 1-A",
    autoMarks: true,
    marksText: "",
    marginWarning: "Answers written in the margins will not be marked.",
    endLabel: "END OF PART A",
    showEndOfPaper: false,
    startPage: 1,
    footerPrefix: "2026-MOCK-ENG LANG 1-A-",
    parts: [],
  };
}

export function partInstruction(part: PaperPart, numberOffset = 0, startText = 1): string {
  if (part.autoInstruction === false) return part.instruction;
  return readingInstructionText(
    partTextCount(part),
    numberOffset + 1,
    part.blocks.filter((block) => block.type !== "section").length,
    part.label || "A",
    startText,
  );
}

export function readingInstructionText(
  textCount: number,
  startNum: number,
  questionCount: number,
  badge: string,
  startText = 1,
): string {
  const n = Math.max(1, textCount);
  const nums = Array.from({ length: n }, (_, i) => String(startText + i));
  const textsPhrase =
    n === 1 ? `Text ${startText}` : `Texts ${nums.slice(0, -1).join(", ")} and ${nums[n - 1]}`;
  const questionsPhrase =
    questionCount <= 0
      ? "answer the questions"
      : questionCount === 1
        ? `answer question ${startNum}`
        : `answer questions ${startNum}–${startNum + questionCount - 1}`;
  return `Read ${textsPhrase} and ${questionsPhrase} in the Question-Answer Book for Part ${badge}.`;
}
