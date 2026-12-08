import { describe, expect, it } from "vitest";
import {
  answerLines,
  createPart,
  defaultSettings,
  initialBlocks,
  numberBlocks,
  numberTextSections,
  normalizeParts,
  packPages,
  parseCloze,
  partInstruction,
  partTextCount,
  readingInstructionText,
  relabelPartDefaults,
  renamePart,
  roman,
  type PaperPart,
} from "./paper";
describe("Paper rules", () => {
  it("numbers questions consecutively without numbering section dividers", () => {
    expect(numberBlocks(initialBlocks).map((item) => item.number)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7,
    ]);
    expect(numberBlocks(initialBlocks.slice(2)).map((item) => item.number)).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
  });
  it("clamps short answers to one through five lines", () => {
    expect(answerLines(0)).toBe(1);
    expect(answerLines(3)).toBe(3);
    expect(answerLines(9)).toBe(5);
  });
  it("turns bracketed answers into consecutively numbered blanks", () => {
    expect(parseCloze("a [traditional] method with [wood]").filter((p) => p.answer)).toEqual([
      { text: "traditional", answer: true, number: 1 },
      { text: "wood", answer: true, number: 2 },
    ]);
  });
  it("uses roman numerals for statements and blanks", () => {
    expect([1, 2, 3, 4, 9, 12].map(roman)).toEqual(["i", "ii", "iii", "iv", "ix", "xii"]);
  });
  it("moves complete question blocks to the next page", () => {
    expect(packPages([200, 400, 300, 500], 700, 900)).toEqual([
      [0, 1],
      [2, 3],
    ]);
  });
  it("builds the reading instruction from texts and questions", () => {
    expect(readingInstructionText(1, 1, 4, "A")).toBe(
      "Read Text 1 and answer questions 1–4 in the Question-Answer Book for Part A.",
    );
    expect(readingInstructionText(2, 5, 1, "B")).toBe(
      "Read Texts 1 and 2 and answer question 5 in the Question-Answer Book for Part B.",
    );
    expect(readingInstructionText(3, 1, 0, "A")).toBe(
      "Read Texts 1, 2 and 3 and answer the questions in the Question-Answer Book for Part A.",
    );
    expect(readingInstructionText(0, 1, 2, "A")).toBe(
      "Read Text 1 and answer questions 1–2 in the Question-Answer Book for Part A.",
    );
  });
  it("updates automatic instructions after reordering and preserves manual instructions", () => {
    const part = createPart("B");
    part.texts = [{ id: "text-b", title: "Text", body: "Passage" }];
    part.blocks = initialBlocks;
    expect(partInstruction(part, 4)).toBe(
      "Read Text 1 and answer questions 5–11 in the Question-Answer Book for Part B.",
    );
    part.autoInstruction = false;
    part.instruction = "Answer in complete sentences.";
    expect(partInstruction(part, 4)).toBe("Answer in complete sentences.");
  });
  it("uses the new label in a part's default header, footer and instruction", () => {
    const part = createPart("B", defaultSettings());
    expect(part.label).toBe("B");
    expect(part.paperLine).toBe("PAPER 1 PART B");
    expect(part.footerPrefix).toBe("2026-MOCK-ENG LANG 1-B-");
    expect(part.code).toBe("2026-MOCK-ENG LANG 1-B");
    expect(part.autoInstruction).toBe(true);
    expect(partInstruction(part)).toBe(
      "Read Text 1 and answer the questions in the Question-Answer Book for Part B.",
    );
  });
  it("renames B to B1 in all automatic part fields", () => {
    const renamed = renamePart(createPart("B"), "B1", defaultSettings());
    expect(renamed.paperLine).toBe("PAPER 1 PART B1");
    expect(renamed.code).toBe("2026-MOCK-ENG LANG 1-B1");
    expect(renamed.footerPrefix).toBe("2026-MOCK-ENG LANG 1-B1-");
    expect(renamed.endLabel).toBe("END OF PART B1");
  });
  it("renames inherited first-part fields without requiring stored overrides", () => {
    const { paperLine: _paper, code: _code, footerPrefix: _footer, ...part } = createPart("A");
    const renamed = renamePart(part, "B1", defaultSettings());
    expect(renamed.paperLine).toBe("PAPER 1 PART B1");
    expect(renamed.code).toBe("2026-MOCK-ENG LANG 1-B1");
    expect(renamed.footerPrefix).toBe("2026-MOCK-ENG LANG 1-B1-");
  });
  it("uses the settings end label when a restored part has none", () => {
    const part = createPart("B");
    delete (part as Partial<PaperPart>).endLabel;
    const renamed = renamePart(part, "B1", defaultSettings());
    expect(renamed.endLabel).toBe("END OF PART B1");
  });
  it("renames a part segment inside a longer paper code and syncs the footer", () => {
    const part = createPart("B");
    part.code = "2026-MOCK-1-B-FINAL";
    part.footerPrefix = "2026-MOCK-1-B-FINAL-";
    const renamed = renamePart(part, "B1", defaultSettings());
    expect(renamed.code).toBe("2026-MOCK-1-B1-FINAL");
    expect(renamed.footerPrefix).toBe("2026-MOCK-1-B1-FINAL-");
  });
  it.each(["paperLine", "code", "footerPrefix", "endLabel"] as const)(
    "preserves a manually edited %s while syncing the other fields",
    (field) => {
      const part = createPart("B");
      part[field] = "Manual field B";
      part.customized = [field];
      const renamed = renamePart(part, "B1", defaultSettings());
      expect(renamed[field]).toBe("Manual field B");
      expect(renamed.label).toBe("B1");
      if (field !== "paperLine") expect(renamed.paperLine).toBe("PAPER 1 PART B1");
      if (field !== "endLabel") expect(renamed.endLabel).toBe("END OF PART B1");
    },
  );
  it("relabels footer segments and trailing labels without changing longer labels", () => {
    expect(relabelPartDefaults("2026-B-", "B", "B1")).toBe("2026-B1-");
    expect(relabelPartDefaults("2026-B", "B", "B1")).toBe("2026-B1");
    expect(relabelPartDefaults("PAPER 1 PART B2", "B", "B1")).toBe("PAPER 1 PART B2");
    expect(relabelPartDefaults("PAPER 1 PART A", "B", "B1")).toBe("PAPER 1 PART A");
  });
  it("retains customization flags when loading an existing draft", () => {
    const part = createPart("B");
    part.customized = ["code", "footerPrefix"];
    const restored = normalizeParts({ ...defaultSettings(), parts: [part] }, [], []);
    expect(restored[0]?.customized).toEqual(["code", "footerPrefix"]);
  });
  it("starts Part B1 at Text 3 after Part A's two passages", () => {
    const part = createPart("B1");
    part.texts = [{ id: "text-3", title: "Third passage", body: "Passage" }];
    part.blocks = initialBlocks;
    expect(partInstruction(part, 7, 3)).toBe(
      "Read Text 3 and answer questions 8–14 in the Question-Answer Book for Part B1.",
    );
    expect(readingInstructionText(2, 8, 7, "B1", 3)).toBe(
      "Read Texts 3 and 4 and answer questions 8–14 in the Question-Answer Book for Part B1.",
    );
    part.autoInstruction = false;
    part.instruction = "Manual instruction";
    expect(partInstruction(part, 7, 3)).toBe("Manual instruction");
  });
  it("counts both passages and standard text dividers for cross-part numbering", () => {
    const section = initialBlocks[0];
    if (!section) throw new Error("Missing starter section");
    const part = createPart("B1");
    part.texts = [{ id: "text-3", title: "Third passage", body: "Passage" }];
    part.blocks = [section, { ...section, id: "section-4", text: "Text 2" }];
    expect(partTextCount(part)).toBe(2);
    expect(partInstruction(part, 7, 3)).toBe(
      "Read Texts 3 and 4 and answer the questions in the Question-Answer Book for Part B1.",
    );
    expect(numberTextSections(part.blocks, 3).map((block) => block.text)).toEqual([
      "Text 3",
      "Text 4",
    ]);
    part.blocks = [section];
    part.texts = [...part.texts, { id: "text-4", title: "Fourth passage", body: "Passage" }];
    expect(partTextCount(part)).toBe(2);
  });
  it("numbers standard Q&A text dividers without mutating blocks or custom titles", () => {
    const section = initialBlocks[0];
    if (!section) throw new Error("Missing starter section");
    const blocks = [
      section,
      { ...section, id: "custom", text: "Vocabulary" },
      { ...section, id: "next", text: "Text 2" },
    ];
    expect(numberTextSections(blocks, 3).map((block) => block.text)).toEqual([
      "Text 3",
      "Vocabulary",
      "Text 5",
    ]);
    expect(section.text).toBe("Text 1");
  });
});
