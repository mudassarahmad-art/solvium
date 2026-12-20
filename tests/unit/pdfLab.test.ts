
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  PDFDocument,
} from "pdf-lib";

import {
  defaultPdfSettings,
  formatPdfBytes,
  generatePdfResult,
  parsePageGroups,
} from "../../src/tools/pdf/pdfEngine";

import type {
  PageCard,
  SourceDocument,
} from "../../src/tools/pdf/pdfEngine";

async function sourceWithPages(
  id: string,
  widths: number[]
): Promise<SourceDocument> {
  const document = await PDFDocument.create();

  for (const width of widths) {
    document.addPage([width, 500]);
  }

  const bytes = await document.save();

  return {
    id,
    name: id + ".pdf",
    kind: "pdf",
    bytes,
    count: widths.length,
    size: bytes.byteLength,
    pixels: 0,
  };
}

function card(
  sourceId: string,
  index: number,
  rotation = 0
): PageCard {
  return {
    id: sourceId + "-" + index,
    sourceId,
    index,
    rotation,
    preview: "",
  };
}

describe("Solvium document page ranges", () => {
  it("accepts page ranges and individual pages", () => {
    expect(
      parsePageGroups("1-3, 5, 7-8", 8)
    ).toEqual([
      [0, 1, 2],
      [4],
      [6, 7],
    ]);
  });

  it("selects every page when the range is empty", () => {
    expect(parsePageGroups("", 3)).toEqual([[0, 1, 2]]);
  });

  it("rejects page zero", () => {
    expect(() => parsePageGroups("0", 4)).toThrow();
  });

  it("rejects out-of-bounds pages", () => {
    expect(() => parsePageGroups("1-8", 4)).toThrow();
  });

  it("rejects reversed ranges", () => {
    expect(() => parsePageGroups("4-2", 4)).toThrow();
  });

  it("rejects duplicate selections", () => {
    expect(() => parsePageGroups("1-3, 2", 4)).toThrow();
  });

  it("rejects malformed input", () => {
    expect(() => parsePageGroups("1,,3", 4)).toThrow();
  });

  it("formats actual file size", () => {
    expect(formatPdfBytes(1024)).toBe("1.0 KB");
  });
});

describe("Solvium generated documents", () => {
  it("merges PDF pages in the requested order", async () => {
    const first = await sourceWithPages("first", [301]);
    const second = await sourceWithPages("second", [402]);

    const result = await generatePdfResult(
      "pdf-merger",
      [first, second],
      [card("second", 0), card("first", 0)],
      defaultPdfSettings,
      () => undefined
    );

    const generated = await PDFDocument.load(
      await result.blob.arrayBuffer()
    );

    expect(generated.getPageCount()).toBe(2);
    expect(generated.getPage(0).getWidth()).toBe(402);
    expect(generated.getPage(1).getWidth()).toBe(301);
  });

  it("extracts only selected PDF pages", async () => {
    const source = await sourceWithPages(
      "split",
      [301, 302, 303]
    );

    const result = await generatePdfResult(
      "pdf-splitter",
      [source],
      [card("split", 0), card("split", 1), card("split", 2)],
      {
        ...defaultPdfSettings,
        range: "1,3",
      },
      () => undefined
    );

    const generated = await PDFDocument.load(
      await result.blob.arrayBuffer()
    );

    expect(generated.getPageCount()).toBe(2);
    expect(generated.getPage(1).getWidth()).toBe(303);
  });

  it("rotates and removes PDF pages", async () => {
    const source = await sourceWithPages(
      "organize",
      [301, 302, 303]
    );

    const result = await generatePdfResult(
      "pdf-organizer",
      [source],
      [card("organize", 2, 90)],
      defaultPdfSettings,
      () => undefined
    );

    const generated = await PDFDocument.load(
      await result.blob.arrayBuffer()
    );

    expect(generated.getPageCount()).toBe(1);
    expect(generated.getPage(0).getWidth()).toBe(303);
    expect(generated.getPage(0).getRotation().angle).toBe(90);
  });

  it("creates a readable structurally optimized PDF", async () => {
    const source = await sourceWithPages(
      "compress",
      [310, 320]
    );

    const result = await generatePdfResult(
      "pdf-compressor",
      [source],
      [card("compress", 0), card("compress", 1)],
      defaultPdfSettings,
      () => undefined
    );

    const generated = await PDFDocument.load(
      await result.blob.arrayBuffer()
    );

    expect(generated.getPageCount()).toBe(2);
    expect(result.originalSize).toBe(source.size);
    expect(result.blob.size).toBeGreaterThan(0);
  });
});
