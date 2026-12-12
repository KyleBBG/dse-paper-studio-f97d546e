import { Packer } from "docx";
import { describe, expect, it } from "vitest";
import { createPaperDocument, docxFilename } from "./docx-export";
import { createPart, defaultSettings, initialBlocks, initialTexts } from "./paper";

function exportParts() {
  const first = createPart("A");
  first.blocks = initialBlocks;
  first.texts = initialTexts;
  const second = createPart("B1");
  second.blocks = initialBlocks.map((block) => ({ ...block, id: `b-${block.id}` }));
  second.texts = initialTexts.map((text) => ({ ...text, id: `b-${text.id}` }));
  return [first, second];
}

describe("Word export", () => {
  it("names downloads from the paper code and current mode", () => {
    const settings = defaultSettings();
    const parts = exportParts();
    expect(docxFilename({ parts, settings, reading: false })).toBe(
      "2026-MOCK-ENG LANG 1-A_QAB.docx",
    );
    expect(docxFilename({ parts, settings, reading: true })).toBe("2026-MOCK-ENG LANG 1-A_RP.docx");
  });

  it.each([
    { reading: false, teacher: false },
    { reading: false, teacher: true },
    { reading: true, teacher: false },
  ])("generates a valid Word package for reading=$reading and teacher=$teacher", async (mode) => {
    const document = createPaperDocument({
      parts: exportParts(),
      settings: { ...defaultSettings(), showEndOfPaper: true },
      ...mode,
    });
    const bytes = await Packer.toBuffer(document);
    expect(bytes.length).toBeGreaterThan(1000);
    expect(String.fromCharCode(bytes[0]!, bytes[1]!)).toBe("PK");
  });
});
