
import type { PDFDocumentLoadingTask } from "pdfjs-dist";

const MAX_FILE = 10 * 1024 * 1024;
const MAX_TEXT = 100000;

export async function extractResume(file: File) {
  if (!file.size || file.size > MAX_FILE) {
    throw new Error("Choose a non-empty PDF or DOCX up to 10 MB.");
  }

  const buffer = await file.arrayBuffer();

  const bytes = new Uint8Array(buffer);

  const header = new TextDecoder().decode(
    bytes.slice(0, 1024)
  );

  let text = "";

  if (header.includes("%PDF-")) {
    const [pdfjs, worker] = await Promise.all([
      import("pdfjs-dist"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
    ]);

    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

    const task: PDFDocumentLoadingTask = pdfjs.getDocument({
      data: bytes,
      stopAtErrors: true,
      maxImageSize: 16000000,
    });

    try {
      const pdf = await task.promise;

      if (pdf.numPages > 20) {
        throw new Error("Resume PDFs are limited to 20 pages.");
      }

      for (let index = 1; index <= pdf.numPages; index++) {
        const page = await pdf.getPage(index);

        try {
          const content = await page.getTextContent();

          for (const item of content.items) {
            if (!("str" in item)) continue;

            text += item.str;

            text += item.hasEOL ? "\n" : " ";

            if (text.length > MAX_TEXT) {
              throw new Error("The extracted CV text is too long.");
            }
          }

          text += "\n";
        } finally {
          page.cleanup();
        }
      }
    } finally {
      await task.destroy();
    }
  } else if (
    bytes[0] === 80 &&
    bytes[1] === 75 &&
    file.name.toLowerCase().endsWith(".docx")
  ) {
    const { default: JSZip } = await import("jszip");

    const zip = await JSZip.loadAsync(buffer);

    const entries = Object.keys(zip.files);

    if (
      entries.length > 300 ||
      !zip.file("[Content_Types].xml")
    ) {
      throw new Error("Unsupported DOCX document structure.");
    }

    const document = zip.file("word/document.xml");

    if (!document) {
      throw new Error("The DOCX document content was not found.");
    }

    const xml = await new Promise<string>((resolve, reject) => {
      
      type SolviumZipStream = {
        on(
          event: "data",
          handler: (chunk: Uint8Array) => void
        ): SolviumZipStream;

        on(
          event: "error",
          handler: (error: Error) => void
        ): SolviumZipStream;

        on(
          event: "end",
          handler: () => void
        ): SolviumZipStream;

        pause(): void;
        resume(): void;
      };

      type SolviumStreamingEntry = {
        internalStream(
          type: "uint8array"
        ): SolviumZipStream;
      };

      function supportsStreaming(
        entry: object
      ): entry is object & SolviumStreamingEntry {
        return (
          "internalStream" in entry &&
          typeof entry.internalStream === "function"
        );
      }

      if (!supportsStreaming(document)) {
        reject(
          new Error(
            "DOCX streaming is unavailable in this browser build. " +
            "Paste your CV text instead."
          )
        );

        return;
      }

      const stream = document.internalStream("uint8array");


      const decoder = new TextDecoder();

      let output = "";
      let length = 0;
      let stopped = false;

      stream.on("data", (chunk: Uint8Array) => {
        if (stopped) return;

        length += chunk.byteLength;

        if (length > 4 * 1024 * 1024) {
          stopped = true;
          stream.pause();

          reject(new Error("The DOCX content is too large."));
          return;
        }

        output += decoder.decode(chunk, { stream: true });
      });

      stream.on("error", (error: Error) => {
        stopped = true;
        reject(error);
      });

      stream.on("end", () => {
        if (!stopped) {
          resolve(output + decoder.decode());
        }
      });

      stream.resume();
    });

    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) {
      throw new Error("Unsupported XML declarations.");
    }

    const parsed = new DOMParser().parseFromString(
      xml,
      "application/xml"
    );

    if (parsed.getElementsByTagName("parsererror").length) {
      throw new Error("The DOCX content is damaged.");
    }

    const paragraphs = Array.from(
      parsed.getElementsByTagNameNS("*", "p")
    );

    for (const paragraph of paragraphs) {
      const runs = Array.from(
        paragraph.getElementsByTagNameNS("*", "t")
      );

      text += runs.map(
        (node) => node.textContent || ""
      ).join("") + "\n";

      if (text.length > MAX_TEXT) {
        throw new Error("The extracted CV text is too long.");
      }
    }
  } else {
    throw new Error("Choose a valid PDF or DOCX file.");
  }

  if (text.length > MAX_TEXT) {
    throw new Error("The extracted CV text is too long.");
  }

  if (!text.trim()) {
    throw new Error(
      "No readable text was found. Scanned documents require OCR, which is not provided here. Paste your CV text instead."
    );
  }

  return text.trim();
}
