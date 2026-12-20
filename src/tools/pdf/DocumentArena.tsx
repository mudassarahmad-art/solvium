
import {
  useEffect,
  useRef,
  useState,
} from "react";

import type { DragEvent } from "react";

import {
  ArrowDownToLine,
  CheckCircle2,
  FileText,
  Film,
  Layers3,
  Puzzle,
  Scissors,
  ShieldCheck,
  UploadCloud,
  Zap,
} from "lucide-react";

import type {
  PdfResult,
  PdfTool,
} from "./pdfEngine";

import {
  formatPdfBytes,
} from "./pdfEngine";

export const pdfExperiences = {
  "pdf-merger": {
    label: "ASSEMBLY STATION",
    title: "Bring your documents together",
    action: "Add PDF pieces",
    process: "Assemble PDF",
    hint: "Choose two or more PDFs to begin assembling.",
    icon: Puzzle,
  },
  "pdf-splitter": {
    label: "SOLVIUM EXPRESS",
    title: "Your document. Your destination.",
    action: "Generate your ticket",
    process: "Prepare ticket",
    hint: "Choose a PDF and decide which pages travel with you.",
    icon: Scissors,
  },
  "jpg-to-pdf": {
    label: "FILM PRODUCTION STUDIO",
    title: "Turn photographs into a document",
    action: "Load photographs",
    process: "Produce PDF",
    hint: "Arrange your photographs into a finished PDF.",
    icon: Film,
  },
  "pdf-organizer": {
    label: "DOCUMENT CONTROL ROOM",
    title: "Put every page in its place",
    action: "Open document wall",
    process: "Finalize arrangement",
    hint: "Move, rotate and remove pages visually.",
    icon: Layers3,
  },
  "pdf-compressor": {
    label: "COMPRESSION CHAMBER",
    title: "Make room for what matters",
    action: "Load compression chamber",
    process: "Run compression",
    hint: "Compare the actual file sizes after processing.",
    icon: Zap,
  },
} as const;

type SceneProps = {
  tool: PdfTool;
  active: boolean;
};

export function DocumentScene({
  tool,
  active,
}: SceneProps) {
  return (
    <div
      aria-hidden="true"
      className={"pd-scene " + (active ? "pd-active" : "")}
    >
      <div className="pd-orbit" />

      {tool === "pdf-merger" && (
        <div className="pd-puzzle">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className={"pd-piece pd-piece-" + item}
            >
              <FileText size={32} />
              <span>0{item + 1}</span>
            </div>
          ))}
        </div>
      )}

      {tool === "pdf-splitter" && (
        <div className="pd-demo-ticket">
          <span>SOLVIUM EXPRESS</span>
          <strong>PDF</strong>
          <div className="pd-barcode" />
          <div className="pd-perforation">
            <Scissors size={21} />
          </div>
          <small>DOCUMENT PASS</small>
        </div>
      )}

      {tool === "jpg-to-pdf" && (
        <div className="pd-film">
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className={"pd-frame pd-frame-" + item}
            >
              <span>0{item}</span>
              <div className="pd-mountain" />
            </div>
          ))}
        </div>
      )}

      {tool === "pdf-organizer" && (
        <div className="pd-wall">
          {[3, 1, 5, 2, 6, 4].map((item, index) => (
            <div
              key={item}
              className={"pd-wall-card pd-wall-" + index}
            >
              <FileText size={21} />
              <span>0{item}</span>
            </div>
          ))}
        </div>
      )}

      {tool === "pdf-compressor" && (
        <div className="pd-machine">
          <div className="pd-press pd-press-top" />
          <div className="pd-machine-paper">
            <FileText size={32} />
            <span>PDF</span>
          </div>
          <div className="pd-press pd-press-bottom" />
          <div className="pd-rail pd-rail-left" />
          <div className="pd-rail pd-rail-right" />
        </div>
      )}
    </div>
  );
}

type ArenaProps = {
  tool: PdfTool;
  busy: boolean;
  onBrowse: () => void;
  onFiles: (files: File[]) => void;
};

export function DocumentArena({
  tool,
  busy,
  onBrowse,
  onFiles,
}: ArenaProps) {
  const [dragging, setDragging] = useState(false);

  const experience = pdfExperiences[tool];
  const Icon = experience.icon;

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();

    setDragging(false);

    if (!busy) {
      onFiles(Array.from(event.dataTransfer.files));
    }
  }

  return (
    <div
      className={
        "pd-arena " + (dragging ? "pd-dragging" : "")
      }
      onDragOver={(event) => {
        event.preventDefault();
        if (!busy) setDragging(true);
      }}
      onDragLeave={(event) => {
        if (
          !event.currentTarget.contains(
            event.relatedTarget as Node | null
          )
        ) {
          setDragging(false);
        }
      }}
      onDrop={drop}
    >
      <div className="pd-label">
        <Icon size={16} />
        {experience.label}
      </div>

      <button
        type="button"
        className="pd-scene-button"
        disabled={busy}
        aria-label={experience.action}
        onClick={onBrowse}
      >
        <DocumentScene tool={tool} active={busy || dragging} />
      </button>

      <h2>{experience.title}</h2>

      <p>{experience.hint}</p>

      <button
        type="button"
        className="pd-primary"
        onClick={onBrowse}
        disabled={busy}
      >
        <Icon size={19} />
        {experience.action}
      </button>

      <button
        type="button"
        className="pd-simple"
        onClick={onBrowse}
        disabled={busy}
      >
        <UploadCloud size={17} />
        Browse files instead
      </button>

      <p className="pd-muted">
        Or drag and drop your files here
      </p>

      <p className="pd-muted">
        {tool === "jpg-to-pdf" ? "JPG / PNG" : "PDF"}
        {" · "}25 MB per file · 60 MB total · 100 pages
      </p>

      <div className="pd-private">
        <ShieldCheck size={16} />
        Processed locally in your browser
      </div>
    </div>
  );
}

type TicketProps = {
  result: PdfResult;
  onDownload: () => void;
};

export function OutputTicket({
  result,
  onDownload,
}: TicketProps) {
  const [state, setState] = useState<
    "ready" | "cutting" | "opened"
  >("ready");

  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearTimeout(timer.current);
  }, []);

  function openImmediately() {
    window.clearTimeout(timer.current);
    setState("opened");
  }

  function cut() {
    if (state !== "ready") return;

    if (
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) {
      openImmediately();
      return;
    }

    setState("cutting");

    timer.current = window.setTimeout(() => {
      setState("opened");
    }, 950);
  }

  return (
    <section
      className={"pd-ticket-zone pd-ticket-" + state}
      aria-label="Your completed PDF ticket"
    >
      <div className="pd-ticket">
        <div className="pd-ticket-header">
          <div>
            <small>SOLVIUM</small>
            <h3>Document Express</h3>
          </div>

          <div className="pd-ticket-stamp">
            READY
          </div>
        </div>

        <div className="pd-ticket-data">
          <div>
            <small>PAGES</small>
            <strong>{result.pages}</strong>
          </div>

          <div>
            <small>PDF FILES</small>
            <strong>{result.files}</strong>
          </div>

          <div>
            <small>OUTPUT</small>
            <strong>{formatPdfBytes(result.blob.size)}</strong>
          </div>
        </div>

        <div className="pd-barcode" />

        <div className="pd-ticket-cut">
          <Scissors size={24} />
        </div>

        {state !== "opened" && (
          <button
            type="button"
            className="pd-ticket-bottom"
            disabled={state === "cutting"}
            onClick={cut}
          >
            <Scissors size={21} />

            {state === "cutting"
              ? "Cutting your ticket…"
              : "CUT TO REVEAL DOWNLOAD"}
          </button>
        )}

        {state === "opened" && (
          <div className="pd-ticket-reveal">
            <CheckCircle2 size={25} />

            <strong>Your documents are ready</strong>

            <button
              type="button"
              className="pd-primary"
              onClick={onDownload}
            >
              <ArrowDownToLine size={19} />

              {result.files > 1
                ? "Download ZIP"
                : "Download PDF"}
            </button>
          </div>
        )}
      </div>

      {state !== "opened" && (
        <button
          type="button"
          className="pd-simple"
          onClick={openImmediately}
        >
          Skip animation and show download
        </button>
      )}
    </section>
  );
}
