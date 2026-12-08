import { describe, expect, it } from "vitest";
import {
  answerLines,
  createPart,
  defaultSettings,
  initialBlocks,
  numberBlocks,
  packPages,
  parseCloze,
  partInstruction,
  readingInstructionText,
  roman,
} from "./paper";
describe("Paper rules", () => {
  it("numbers questions consecutively without numbering section dividers", () => {
    expect(numberBlocks(initialBlocks).map((item) => item.number)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(numberBlocks(initialBlocks.slice(2)).map((item) => item.number)).toEqual([1, 2, 3, 4, 5, 6]);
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
    expect(readingInstructionText(1, 1, 4, "A")).toBe("Read Text 1 and answer questions 1–4 in the Question-Answer Book for Part A.");
    expect(readingInstructionText(2, 5, 1, "B")).toBe("Read Texts 1 and 2 and answer question 5 in the Question-Answer Book for Part B.");
    expect(readingInstructionText(3, 1, 0, "A")).toBe("Read Texts 1, 2 and 3 and answer the questions in the Question-Answer Book for Part A.");
    expect(readingInstructionText(0, 1, 2, "A")).toBe("Read Text 1 and answer questions 1–2 in the Question-Answer Book for Part A.");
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
});
