
import {
  PDFDocument,
  degrees,
} from "pdf-lib";

import JSZip from "jszip";

export const MAX_FILES = 20;
export const MAX_PAGES = 100;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 60 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 16000000;
export const MAX_BATCH_PIXELS = 48000000;

export type PdfTool =
  | "pdf-merger"
  | "pdf-splitter"
  | "jpg-to-pdf"
  | "pdf-organizer"
  | "pdf-compressor";

export type SourceDocument = {
  id: string;
  name: string;
  size: number;
  bytes: Uint8Array;
  kind: "pdf" | "image";
  count: number;
  pixels: number;
};

export type PageCard = {
  id: string;
  sourceId: string;
  index: number;
  rotation: number;
  preview: string;
};

export type PdfResult = {
  blob: Blob;
  name: string;
  pages: number;
  files: number;
  originalSize: number;
  note: string;
};

export type PdfSettings = {
  paper: "a4" | "letter" | "original";
  orientation: "auto" | "portrait" | "landscape";
  margin: number;
  splitMode: "one" | "individual" | "groups";
  range: string;
  compression: "structural" | "raster";
  quality: number;
  dpi: number;
};

export const defaultPdfSettings: PdfSettings = {
  paper: "a4",
  orientation: "auto",
  margin: 20,
  splitMode: "one",
  range: "",
  compression: "structural",
  quality: 75,
  dpi: 120,
};

let pdfjsLoading:
  | Promise<typeof import("pdfjs-dist")>
  | undefined;

async function getRenderer() {
  if (!pdfjsLoading) {
    pdfjsLoading = Promise.all([
      import("pdfjs-dist"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
    ]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    });
  }

  return pdfjsLoading;
}

export function formatPdfBytes(bytes: number): string {
  if (bytes < 1024) return bytes + " B";

  if (bytes < 1024 * 1024) {
    return (bytes / 1024).toFixed(1) + " KB";
  }

  return (bytes / 1024 / 1024).toFixed(2) + " MB";
}

export function parsePageGroups(
  input: string,
  total: number
): number[][] {
  if (
    !Number.isInteger(total) ||
    total < 1 ||
    total > MAX_PAGES
  ) {
    throw new Error("Invalid document page count.");
  }

  if (!input.trim()) {
    return [
      Array.from({ length: total }, (_, index) => index),
    ];
  }

  if (input.length > 1000) {
    throw new Error("The page range is too long.");
  }

  const tokens = input.split(",");
  const groups: number[][] = [];
  const used = new Set<number>();

  for (const token of tokens) {
    const match = token.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);

    if (!match) {
      throw new Error("Use page ranges such as 1-3, 5, 7-9.");
    }

    const first = Number(match[1]);
    const last = Number(match[2] || match[1]);

    if (first < 1 || last > total || first > last) {
      throw new Error("Page numbers must be between 1 and " + total + ".");
    }

    const group: number[] = [];

    for (let page = first; page <= last; page++) {
      if (used.has(page)) {
        throw new Error("Page " + page + " was selected more than once.");
      }

      used.add(page);
      group.push(page - 1);
    }

    groups.push(group);
  }

  return groups;
}

function makeId() {
  return globalThis.crypto.randomUUID();
}

function isPdf(bytes: Uint8Array) {
  const header = new TextDecoder().decode(bytes.slice(0, 1024));
  return header.includes("%PDF-");
}

function imageType(bytes: Uint8Array) {
  if (
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "jpeg";
  }

  if (
    bytes.length >= 24 &&
    bytes[0] === 137 &&
    bytes[1] === 80 &&
    bytes[2] === 78 &&
    bytes[3] === 71 &&
    bytes[4] === 13 &&
    bytes[5] === 10 &&
    bytes[6] === 26 &&
    bytes[7] === 10
  ) {
    return "png";
  }

  return null;
}

function validatePixels(width: number, height: number) {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < 1 ||
    height < 1 ||
    width > 8192 ||
    height > 8192 ||
    width * height > MAX_IMAGE_PIXELS
  ) {
    throw new Error(
      "An image exceeds 16 megapixels or 8192 pixels per side."
    );
  }
}

async function decodeImage(bytes: Uint8Array) {
  const type = imageType(bytes);

  if (!type) {
    throw new Error("Choose a valid JPG or PNG image.");
  }

  if (type === "png") {
    const view = new DataView(
      bytes.buffer,
      bytes.byteOffset,
      bytes.byteLength
    );

    validatePixels(
      view.getUint32(16),
      view.getUint32(20)
    );
  }

  const bitmap = await createImageBitmap(
    new Blob([new Uint8Array(bytes)], {
      type: "image/" + type,
    })
  );

  try {
    validatePixels(bitmap.width, bitmap.height);
    return bitmap;
  } catch (error) {
    bitmap.close();
    throw error;
  }
}

function canvasFor(width: number, height: number) {
  const canvas = document.createElement("canvas");

  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Your browser cannot create a document preview.");
  }

  return { canvas, context };
}

async function jpegBytes(
  canvas: HTMLCanvasElement,
  quality: number
) {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => {
        if (value) resolve(value);
        else reject(new Error("Unable to encode the page image."));
      },
      "image/jpeg",
      quality
    );
  });

  return new Uint8Array(await blob.arrayBuffer());
}

async function openPdfRenderer(bytes: Uint8Array) {
  const pdfjs = await getRenderer();

  const task = pdfjs.getDocument({
    data: bytes.slice(),
    stopAtErrors: true,
    maxImageSize: 16000000,
    useSystemFonts: true,
  });

  try {
    const documentProxy = await task.promise;

    return {
      documentProxy,
      loadingTask: task,
    };
  } catch {
    await task.destroy().catch(() => undefined);

    throw new Error(
      "This PDF is encrypted, damaged or unsupported. " +
      "Choose an unlocked PDF."
    );
  }
}

async function openEditablePdf(bytes: Uint8Array) {
  try {
    return await PDFDocument.load(bytes, {
      updateMetadata: false,
      throwOnInvalidObject: true,
    });
  } catch {
    throw new Error(
      "This PDF cannot be edited. It may be encrypted or damaged."
    );
  }
}

export async function loadSourceDocument(
  file: File,
  imageMode: boolean,
  remainingPages: number,
  onStatus: (message: string) => void
): Promise<{
  source: SourceDocument;
  cards: PageCard[];
}> {
  if (!file.size) {
    throw new Error(file.name + " is empty.");
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new Error(file.name + " exceeds the 25 MB file limit.");
  }

  if (remainingPages < 1) {
    throw new Error("The 100-page workspace limit was reached.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const id = makeId();

  if (imageMode) {
    let bitmap: ImageBitmap;

    try {
      bitmap = await decodeImage(bytes);
    } catch {
      throw new Error(
        file.name + ": choose an intact JPG or PNG up to 16 megapixels."
      );
    }

    try {
      const scale = Math.min(
        1,
        190 / Math.max(bitmap.width, bitmap.height)
      );

      const { canvas, context } = canvasFor(
        bitmap.width * scale,
        bitmap.height * scale
      );

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);

      context.drawImage(
        bitmap,
        0,
        0,
        canvas.width,
        canvas.height
      );

      const preview = canvas.toDataURL("image/jpeg", 0.8);

      canvas.width = 1;
      canvas.height = 1;

      return {
        source: {
          id,
          name: file.name,
          size: file.size,
          bytes,
          kind: "image",
          count: 1,
          pixels: bitmap.width * bitmap.height,
        },
        cards: [
          {
            id: makeId(),
            sourceId: id,
            index: 0,
            rotation: 0,
            preview,
          },
        ],
      };
    } finally {
      bitmap.close();
    }
  }

  if (!isPdf(bytes)) {
    throw new Error(file.name + " does not appear to be a PDF.");
  }

  const editable = await openEditablePdf(bytes);
  const count = editable.getPageCount();

  if (count < 1 || count > remainingPages) {
    throw new Error(
      "Choose a non-empty PDF within the remaining " +
      remainingPages +
      "-page limit."
    );
  }

  const {
    documentProxy: pdf,
    loadingTask: solviumLoadingTask,
  } = await openPdfRenderer(bytes);

  try {
    if (count !== pdf.numPages) {
      throw new Error("The PDF page structure is inconsistent.");
    }

    const cards: PageCard[] = [];

    for (let index = 0; index < count; index++) {
      onStatus(
        "Rendering " + file.name +
        " · Page " + (index + 1) + " of " + count
      );

      const page = await pdf.getPage(index + 1);

      try {
        const base = page.getViewport({ scale: 1 });

        if (
          !Number.isFinite(base.width + base.height) ||
          base.width < 1 ||
          base.height < 1
        ) {
          throw new Error("Invalid PDF page dimensions.");
        }

        const viewport = page.getViewport({
          scale: 190 / Math.max(base.width, base.height),
        });

        const { canvas, context } = canvasFor(
          viewport.width,
          viewport.height
        );

        await page.render({
          canvas,
          canvasContext: context,
          viewport,
          background: "white",
        }).promise;

        cards.push({
          id: makeId(),
          sourceId: id,
          index,
          rotation: 0,
          preview: canvas.toDataURL("image/jpeg", 0.76),
        });

        canvas.width = 1;
        canvas.height = 1;
      } finally {
        page.cleanup();
      }
    }

    return {
      source: {
        id,
        name: file.name,
        size: file.size,
        bytes,
        kind: "pdf",
        count,
        pixels: 0,
      },
      cards,
    };
  } finally {
    await solviumLoadingTask.destroy();
  }
}

function toPdfBlob(bytes: Uint8Array): Blob {
  return new Blob([new Uint8Array(bytes)], {
    type: "application/pdf",
  });
}

async function savePdf(pdf: PDFDocument) {
  const bytes = await pdf.save({
    useObjectStreams: true,
    addDefaultPage: false,
    updateFieldAppearances: false,
  });

  if (bytes.length > 100 * 1024 * 1024) {
    throw new Error(
      "The generated file is too large for this browser workspace."
    );
  }

  return bytes;
}

async function assemblePdf(
  sources: SourceDocument[],
  cards: PageCard[],
  onStatus: (message: string) => void
) {
  const output = await PDFDocument.create();

  const documents = new Map<string, PDFDocument>();

  for (const source of sources) {
    if (cards.some((card) => card.sourceId === source.id)) {
      documents.set(
        source.id,
        await openEditablePdf(source.bytes)
      );
    }
  }

  for (let index = 0; index < cards.length; index++) {
    const card = cards[index];
    const source = documents.get(card.sourceId);

    if (!source) throw new Error("A source document is missing.");

    onStatus(
      "Assembling page " + (index + 1) + " of " + cards.length
    );

    const [page] = await output.copyPages(source, [card.index]);

    page.setRotation(
      degrees(
        (page.getRotation().angle + card.rotation + 360) % 360
      )
    );

    output.addPage(page);
  }

  return savePdf(output);
}

async function splitPdf(
  source: SourceDocument,
  settings: PdfSettings,
  onStatus: (message: string) => void
) {
  const groups = parsePageGroups(settings.range, source.count);

  const selected = groups.flat();

  const outputs =
    settings.splitMode === "individual"
      ? selected.map((page) => [page])
      : settings.splitMode === "groups"
        ? groups
        : [selected];

  const original = await openEditablePdf(source.bytes);

  const zip = new JSZip();

  let totalBytes = 0;
  let single: Uint8Array | undefined;

  for (let index = 0; index < outputs.length; index++) {
    onStatus(
      "Creating PDF " + (index + 1) + " of " + outputs.length
    );

    const output = await PDFDocument.create();

    const copied = await output.copyPages(
      original,
      outputs[index]
    );

    for (const page of copied) {
      output.addPage(page);
    }

    const bytes = await savePdf(output);

    totalBytes += bytes.byteLength;

    if (totalBytes > 100 * 1024 * 1024) {
      throw new Error(
        "Split output exceeds 100 MB. Select fewer pages."
      );
    }

    if (outputs.length === 1) {
      single = bytes;
    } else {
      const filename =
        "solvium-part-" +
        String(index + 1).padStart(3, "0") +
        ".pdf";

      zip.file(filename, bytes);
    }
  }

  if (single) {
    return {
      blob: toPdfBlob(single),
      name: "solvium-extracted.pdf",
      files: 1,
      pages: selected.length,
    };
  }

  onStatus("Packaging the PDF files into a ZIP archive…");

  const blob = await zip.generateAsync({
    type: "blob",
    compression: "STORE",
  });

  return {
    blob,
    name: "solvium-split-documents.zip",
    files: outputs.length,
    pages: selected.length,
  };
}

async function photosToPdf(
  sources: SourceDocument[],
  cards: PageCard[],
  settings: PdfSettings,
  onStatus: (message: string) => void
) {
  const output = await PDFDocument.create();

  let encodedBytes = 0;

  for (let index = 0; index < cards.length; index++) {
    const card = cards[index];

    const source = sources.find(
      (item) => item.id === card.sourceId
    );

    if (!source) {
      throw new Error("A photograph is missing.");
    }

    onStatus(
      "Preparing photograph " +
      (index + 1) + " of " + cards.length
    );

    const bitmap = await decodeImage(source.bytes);

    try {
      const rotated = card.rotation % 180 !== 0;

      const imageWidth = rotated ? bitmap.height : bitmap.width;
      const imageHeight = rotated ? bitmap.width : bitmap.height;

      const { canvas, context } = canvasFor(
        imageWidth,
        imageHeight
      );

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, imageWidth, imageHeight);

      context.translate(imageWidth / 2, imageHeight / 2);
      context.rotate(card.rotation * Math.PI / 180);

      context.drawImage(
        bitmap,
        -bitmap.width / 2,
        -bitmap.height / 2
      );

      const jpeg = await jpegBytes(canvas, 0.94);

      encodedBytes += jpeg.byteLength;

      canvas.width = 1;
      canvas.height = 1;

      if (encodedBytes > 90 * 1024 * 1024) {
        throw new Error("Choose fewer or smaller photographs.");
      }

      const image = await output.embedJpg(jpeg);

      let width = 595.28;
      let height = 841.89;

      if (settings.paper === "letter") {
        width = 612;
        height = 792;
      }

      if (settings.paper === "original") {
        width = imageWidth * 0.75;
        height = imageHeight * 0.75;
      }

      const landscape =
        settings.orientation === "landscape" ||
        (
          settings.orientation === "auto" &&
          imageWidth > imageHeight
        );

      if (
        (landscape && width < height) ||
        (!landscape && width > height)
      ) {
        [width, height] = [height, width];
      }

      const margin = settings.margin;

      if (width <= margin * 2 || height <= margin * 2) {
        throw new Error(
          "The margin is too large. Reduce it or choose A4."
        );
      }

      const scale = Math.min(
        (width - margin * 2) / imageWidth,
        (height - margin * 2) / imageHeight
      );

      const drawWidth = imageWidth * scale;
      const drawHeight = imageHeight * scale;

      const page = output.addPage([width, height]);

      page.drawImage(image, {
        x: (width - drawWidth) / 2,
        y: (height - drawHeight) / 2,
        width: drawWidth,
        height: drawHeight,
      });
    } finally {
      bitmap.close();
    }
  }

  return savePdf(output);
}

async function rasterCompress(
  source: SourceDocument,
  settings: PdfSettings,
  onStatus: (message: string) => void
) {
  const {
    documentProxy: renderer,
    loadingTask: solviumRendererTask,
  } = await openPdfRenderer(source.bytes);
  const output = await PDFDocument.create();

  let encodedBytes = 0;

  try {
    for (let index = 1; index <= renderer.numPages; index++) {
      onStatus(
        "Compressing page " + index +
        " of " + renderer.numPages
      );

      const page = await renderer.getPage(index);

      try {
        const original = page.getViewport({ scale: 1 });

        if (
          !Number.isFinite(original.width + original.height) ||
          original.width < 1 ||
          original.height < 1 ||
          original.width > 14400 ||
          original.height > 14400
        ) {
          throw new Error("Unsupported page dimensions.");
        }

        const scale = Math.min(
          settings.dpi / 72,
          4096 / Math.max(original.width, original.height),
          Math.sqrt(
            12000000 / (original.width * original.height)
          )
        );

        const viewport = page.getViewport({ scale });

        const { canvas, context } = canvasFor(
          viewport.width,
          viewport.height
        );

        await page.render({
          canvas,
          canvasContext: context,
          viewport,
          background: "white",
        }).promise;

        const jpeg = await jpegBytes(
          canvas,
          settings.quality / 100
        );

        canvas.width = 1;
        canvas.height = 1;

        encodedBytes += jpeg.byteLength;

        if (encodedBytes > 90 * 1024 * 1024) {
          throw new Error(
            "Compressed output is too large. Reduce DPI or quality."
          );
        }

        const image = await output.embedJpg(jpeg);

        const target = output.addPage([
          original.width,
          original.height,
        ]);

        target.drawImage(image, {
          x: 0,
          y: 0,
          width: original.width,
          height: original.height,
        });
      } finally {
        page.cleanup();
      }
    }

    return savePdf(output);
  } finally {
    await solviumRendererTask.destroy();
  }
}

export async function generatePdfResult(
  tool: PdfTool,
  sources: SourceDocument[],
  cards: PageCard[],
  settings: PdfSettings,
  onStatus: (message: string) => void
): Promise<PdfResult> {
  if (!sources.length || !cards.length) {
    throw new Error("Choose at least one valid page.");
  }

  const originalSize = sources.reduce(
    (sum, source) => sum + source.size,
    0
  );

  if (tool === "pdf-splitter") {
    const result = await splitPdf(
      sources[0],
      settings,
      onStatus
    );

    return {
      ...result,
      originalSize,
      note: "Your selected pages have been extracted.",
    };
  }

  let bytes: Uint8Array;
  let name: string;
  let note: string;

  if (tool === "jpg-to-pdf") {
    bytes = await photosToPdf(
      sources,
      cards,
      settings,
      onStatus
    );

    name = "solvium-photo-document.pdf";
    note = "Photographs were placed on PDF pages with white backgrounds.";
  } else if (tool === "pdf-compressor") {
    if (settings.compression === "raster") {
      bytes = await rasterCompress(
        sources[0],
        settings,
        onStatus
      );

      note = "Image-based PDF created. Review the text quality before use.";
    } else {
      onStatus("Rewriting PDF objects and document structure…");

      const document = await openEditablePdf(
        sources[0].bytes
      );

      bytes = await savePdf(document);

      note = "Structural optimization completed without rasterizing pages.";
    }

    name = "solvium-compressed.pdf";

    if (bytes.byteLength >= originalSize) {
      note += " No size reduction was achieved. Keep your original if smaller.";
    }
  } else {
    if (
      tool === "pdf-merger" &&
      new Set(cards.map((card) => card.sourceId)).size < 2
    ) {
      throw new Error(
        "Keep pages from at least two PDFs to merge them."
      );
    }

    bytes = await assemblePdf(
      sources,
      cards,
      onStatus
    );

    name =
      tool === "pdf-merger"
        ? "solvium-merged.pdf"
        : "solvium-organized.pdf";

    note = "Your new document contains the pages in the displayed order.";
  }

  return {
    blob: toPdfBlob(bytes),
    name,
    pages: cards.length,
    files: 1,
    originalSize,
    note,
  };
}
