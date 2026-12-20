
import {
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  ChangeEvent,
  DragEvent,
} from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  FileText,
  Plus,
  RotateCw,
  Trash2,
  Undo2,
} from "lucide-react";

import {
  getTool,
} from "../../data/tools";

import {
  useWorkspace,
} from "../../hooks/useWorkspace";

import {
  DocumentArena,
  DocumentScene,
  OutputTicket,
  pdfExperiences,
} from "./DocumentArena";

import {
  MAX_BATCH_PIXELS,
  MAX_FILES,
  MAX_PAGES,
  MAX_TOTAL_BYTES,
  defaultPdfSettings,
  formatPdfBytes,
  generatePdfResult,
  loadSourceDocument,
  parsePageGroups,
} from "./pdfEngine";

import type {
  PageCard,
  PdfResult,
  PdfSettings,
  PdfTool,
  SourceDocument,
} from "./pdfEngine";

import "./pdfLab.css";

function isPdfTool(id: string): id is PdfTool {
  return Object.prototype.hasOwnProperty.call(
    pdfExperiences,
    id
  );
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to process this document.";
}

function reorder<T>(
  items: T[],
  from: number,
  to: number
): T[] {
  if (
    from < 0 ||
    to < 0 ||
    from >= items.length ||
    to >= items.length ||
    from === to
  ) {
    return items;
  }

  const copy = [...items];
  const [item] = copy.splice(from, 1);

  copy.splice(to, 0, item);

  return copy;
}

export default function PdfWorkspace() {
  const { toolId = "" } = useParams();

  if (!isPdfTool(toolId)) {
    return (
      <main className="container page">
        <h1>Document tool not found</h1>

        <Link to="/explore">Explore Solvium</Link>
      </main>
    );
  }

  return <PdfStudio key={toolId} id={toolId} />;
}

function PdfStudio({ id }: { id: PdfTool }) {
  const { openTool, complete } = useWorkspace();

  const tool = getTool(id);
  const experience = pdfExperiences[id];

  const [sources, setSources] = useState<SourceDocument[]>([]);
  const [cards, setCards] = useState<PageCard[]>([]);

  const [settings, setSettings] = useState<PdfSettings>({
    ...defaultPdfSettings,
  });

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const [result, setResult] = useState<PdfResult | null>(
    null
  );

  const [rasterConsent, setRasterConsent] = useState(false);

  const input = useRef<HTMLInputElement>(null);
  const dragIndex = useRef<number | null>(null);
  const locked = useRef(false);
  const opened = useRef(false);
  const active = useRef(true);
  const completed = useRef(false);

  const resultArea = useRef<HTMLDivElement>(null);

  const photoMode = id === "jpg-to-pdf";

  const multiple =
    id === "pdf-merger" || photoMode;

  const editable =
    multiple || id === "pdf-organizer";

  const totalSize = sources.reduce(
    (sum, item) => sum + item.size,
    0
  );

  useEffect(() => {
    active.current = true;

    if (!opened.current) {
      opened.current = true;
      openTool(id);
    }

    return () => {
      active.current = false;
    };
  }, [id, openTool]);

  useEffect(() => {
    if (result && resultArea.current) {
      resultArea.current.focus({
        preventScroll: true,
      });

      resultArea.current.scrollIntoView({
        behavior: window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches
          ? "auto"
          : "smooth",
        block: "nearest",
      });
    }
  }, [result]);

  function invalidate() {
    setResult(null);
    setError("");
    completed.current = false;
  }

  function updateSettings(change: Partial<PdfSettings>) {
    invalidate();

    setSettings((current) => ({
      ...current,
      ...change,
    }));
  }

  function reset() {
    if (locked.current) return;

    setSources([]);
    setCards([]);
    setSettings({ ...defaultPdfSettings });
    setRasterConsent(false);

    setBusy(false);
    setStatus("");

    invalidate();

    if (input.current) {
      input.current.value = "";
    }
  }

  async function addFiles(files: File[]) {
    if (!files.length || locked.current) return;

    locked.current = true;
    setBusy(true);
    setError("");

    try {
      if (!multiple && files.length !== 1) {
        throw new Error(
          "Please choose one PDF for this document tool."
        );
      }

      const existingSources = multiple ? sources : [];
      const existingCards = multiple ? cards : [];

      if (existingSources.length + files.length > MAX_FILES) {
        throw new Error("You can use up to 20 files.");
      }

      const bytes =
        existingSources.reduce(
          (sum, source) => sum + source.size,
          0
        ) +
        files.reduce(
          (sum, file) => sum + file.size,
          0
        );

      if (bytes > MAX_TOTAL_BYTES) {
        throw new Error("Combined files must not exceed 60 MB.");
      }

      const newSources: SourceDocument[] = [];
      const newCards: PageCard[] = [];

      let pixels = existingSources.reduce(
        (sum, source) => sum + source.pixels,
        0
      );

      let pageCount = existingSources.reduce(
        (sum, source) => sum + source.count,
        0
      );

      for (const file of files) {
        if (!active.current) return;

        setStatus("Opening " + file.name + "…");

        const loaded = await loadSourceDocument(
          file,
          photoMode,
          MAX_PAGES - pageCount,
          (message) => {
            if (active.current) setStatus(message);
          }
        );

        pixels += loaded.source.pixels;
        pageCount += loaded.source.count;

        if (pixels > MAX_BATCH_PIXELS) {
          throw new Error(
            "The photos exceed 48 megapixels combined. " +
            "Use fewer or smaller images."
          );
        }

        newSources.push(loaded.source);
        newCards.push(...loaded.cards);
      }

      if (!active.current) return;

      invalidate();

      setSources([...existingSources, ...newSources]);
      setCards([...existingCards, ...newCards]);

      if (!multiple) {
        setSettings({ ...defaultPdfSettings });
        setRasterConsent(false);
      }
    } catch (failure) {
      if (active.current) {
        setError(errorMessage(failure));
      }
    } finally {
      locked.current = false;

      if (active.current) {
        setBusy(false);
        setStatus("");
      }
    }
  }

  function onFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(
      event.currentTarget.files ?? []
    );

    event.currentTarget.value = "";

    void addFiles(files);
  }

  function removeSource(sourceId: string) {
    if (busy) return;

    invalidate();

    const nextSources = sources.filter(
      (source) => source.id !== sourceId
    );

    const nextCards = cards.filter(
      (card) => card.sourceId !== sourceId
    );

    if (!nextCards.length) {
      reset();
      return;
    }

    setSources(nextSources);
    setCards(nextCards);
  }

  function moveSource(from: number, to: number) {
    if (busy) return;

    const nextSources = reorder(sources, from, to);

    if (nextSources === sources) return;

    invalidate();

    setSources(nextSources);

    setCards(
      nextSources.flatMap((source) =>
        cards.filter(
          (card) => card.sourceId === source.id
        )
      )
    );
  }

  function moveCard(from: number, to: number) {
    if (!editable || busy) return;

    invalidate();

    setCards((current) =>
      reorder(current, from, to)
    );
  }

  function rotateCard(cardId: string) {
    if (busy) return;

    invalidate();

    setCards((current) =>
      current.map((card) =>
        card.id === cardId
          ? {
              ...card,
              rotation: (card.rotation + 90) % 360,
            }
          : card
      )
    );
  }

  function deleteCard(cardId: string) {
    if (busy) return;

    if (cards.length === 1) {
      reset();
      return;
    }

    invalidate();

    const next = cards.filter(
      (card) => card.id !== cardId
    );

    setCards(next);

    setSources((current) =>
      current.filter((source) =>
        next.some(
          (card) => card.sourceId === source.id
        )
      )
    );
  }

  function dropCard(
    event: DragEvent<HTMLElement>,
    index: number
  ) {
    event.preventDefault();

    if (dragIndex.current !== null) {
      moveCard(dragIndex.current, index);
    }

    dragIndex.current = null;
  }

  function selectedPages(): number[] {
    if (id !== "pdf-splitter" || !sources[0]) {
      return [];
    }

    try {
      return parsePageGroups(
        settings.range,
        sources[0].count
      ).flat();
    } catch {
      return [];
    }
  }

  const selected = selectedPages();

  function togglePage(index: number) {
    const next = selected.includes(index)
      ? selected.filter((page) => page !== index)
      : [...selected, index];

    if (!next.length) {
      setError(
        "Keep at least one page selected."
      );

      return;
    }

    updateSettings({
      range: next
        .sort((a, b) => a - b)
        .map((page) => page + 1)
        .join(", "),
    });
  }

  async function processDocument() {
    if (locked.current) return;

    locked.current = true;

    setBusy(true);
    setError("");
    setResult(null);
    setStatus("Preparing your document…");

    completed.current = false;

    try {
      if (
        id === "pdf-compressor" &&
        settings.compression === "raster" &&
        !rasterConsent
      ) {
        throw new Error(
          "Please confirm that you understand the image-based compression warning."
        );
      }

      const output = await generatePdfResult(
        id,
        sources,
        cards,
        settings,
        (message) => {
          if (active.current) setStatus(message);
        }
      );

      if (active.current) {
        setResult(output);
      }
    } catch (failure) {
      if (active.current) {
        setError(errorMessage(failure));
      }
    } finally {
      locked.current = false;

      if (active.current) {
        setBusy(false);
        setStatus("");
      }
    }
  }

  function download() {
    if (!result) return;

    const url = URL.createObjectURL(result.blob);

    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = result.name;

    document.body.appendChild(anchor);

    anchor.click();
    anchor.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 60000);

    if (!completed.current) {
      completed.current = true;
      complete(id);
    }
  }

  const change = result
    ? (1 - result.blob.size / result.originalSize) * 100
    : 0;

  return (
    <main
      className={"container page pdf-lab pd-" + id}
    >
      <div className="pd-heading">
        <Link to="/explore" className="pd-back">
          <ArrowLeft size={16} />
          Explore tools
        </Link>

        <div className="pd-label">
          SOLVIUM / DOCUMENT LAB
        </div>

        <h1>{tool?.name}</h1>
        <p>{tool?.description}</p>
      </div>

      <input
        ref={input}
        type="file"
        hidden
        accept={
          photoMode
            ? ".jpg,.jpeg,.png,image/jpeg,image/png"
            : ".pdf,application/pdf"
        }
        multiple={multiple}
        onChange={onFileChange}
      />

      {!sources.length && (
        <DocumentArena
          tool={id}
          busy={busy}
          onBrowse={() => input.current?.click()}
          onFiles={(files) => void addFiles(files)}
        />
      )}

      {busy && (
        <section
          className="pd-panel pd-working"
          role="status"
          aria-live="polite"
        >
          {sources.length > 0 && (
            <DocumentScene tool={id} active />
          )}

          <div className="pd-spinner" />

          <strong>
            {status || "Processing document…"}
          </strong>

          <p className="pd-muted">
            Keep this tab open while your browser works.
          </p>
        </section>
      )}

      {error && (
        <div role="alert" className="pd-error">
          {error}
        </div>
      )}

      {sources.length > 0 && (
        <>
          <section className="pd-panel">
            <div className="pd-toolbar">
              <div>
                <div className="pd-label">
                  {experience.label}
                </div>

                <h2>
                  {cards.length} pages · {formatPdfBytes(totalSize)}
                </h2>
              </div>

              <div className="pd-actions">
                <button
                  type="button"
                  disabled={busy}
                  className="pd-secondary"
                  onClick={() => input.current?.click()}
                >
                  <Plus size={17} />

                  {multiple ? "Add files" : "Replace file"}
                </button>

                <button
                  type="button"
                  disabled={busy}
                  className="pd-secondary"
                  onClick={reset}
                >
                  <Undo2 size={16} />
                  Reset
                </button>
              </div>
            </div>

            <div className="pd-sources">
              {sources.map((source, index) => (
                <div
                  key={source.id}
                  className="pd-source"
                >
                  <FileText size={20} />

                  <div className="pd-source-name">
                    <strong>{source.name}</strong>

                    <small>
                      {source.count} original pages
                      {" · "}
                      {formatPdfBytes(source.size)}
                    </small>
                  </div>

                  {multiple && sources.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="pd-icon"
                        disabled={busy || index === 0}
                        aria-label={"Move " + source.name + " up"}
                        onClick={() => moveSource(index, index - 1)}
                      >
                        <ArrowUp size={16} />
                      </button>

                      <button
                        type="button"
                        className="pd-icon"
                        disabled={
                          busy || index === sources.length - 1
                        }
                        aria-label={"Move " + source.name + " down"}
                        onClick={() => moveSource(index, index + 1)}
                      >
                        <ArrowDown size={16} />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    className="pd-icon pd-danger"
                    disabled={busy}
                    aria-label={"Remove " + source.name}
                    onClick={() => removeSource(source.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            {id === "pdf-merger" && (
              <p className="pd-muted">
                Moving whole documents groups their pages again.
                Use the page controls below for individual ordering.
              </p>
            )}
          </section>

          {id === "pdf-splitter" && (
            <section className="pd-panel">
              <h2>Choose your destination</h2>

              <div className="pd-form">
                <label>
                  Page ranges

                  <input
                    value={settings.range}
                    disabled={busy}
                    maxLength={1000}
                    placeholder="All pages, or 1-3, 5, 7-9"
                    onChange={(event) =>
                      updateSettings({
                        range: event.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Output method

                  <select
                    value={settings.splitMode}
                    disabled={busy}
                    onChange={(event) =>
                      updateSettings({
                        splitMode: event.target.value as
                          PdfSettings["splitMode"],
                      })
                    }
                  >
                    <option value="one">
                      One PDF containing selected pages
                    </option>

                    <option value="individual">
                      Separate PDF for every selected page
                    </option>

                    <option value="groups">
                      Separate PDF for each comma-separated range
                    </option>
                  </select>
                </label>
              </div>

              <p className="pd-muted">
                Leave the range empty for all pages.
                Selecting thumbnails creates individual page entries.
                Multiple output files are packaged as a ZIP.
              </p>

              <div className="pd-actions">
                <button
                  className="pd-secondary"
                  type="button"
                  disabled={busy}
                  onClick={() => updateSettings({ range: "" })}
                >
                  Select all pages
                </button>

                <button
                  className="pd-secondary"
                  type="button"
                  disabled={busy}
                  onClick={() => updateSettings({ range: "1" })}
                >
                  Start with page 1
                </button>
              </div>

              <p className="pd-muted">
                {selected.length} pages selected
              </p>
            </section>
          )}

          {photoMode && (
            <section className="pd-panel">
              <h2>Production settings</h2>

              <div className="pd-form">
                <label>
                  Paper size

                  <select
                    value={settings.paper}
                    disabled={busy}
                    onChange={(event) =>
                      updateSettings({
                        paper: event.target.value as
                          PdfSettings["paper"],
                      })
                    }
                  >
                    <option value="a4">A4</option>
                    <option value="letter">US Letter</option>
                    <option value="original">
                      Image dimensions at 96 PPI
                    </option>
                  </select>
                </label>

                <label>
                  Orientation

                  <select
                    value={settings.orientation}
                    disabled={busy}
                    onChange={(event) =>
                      updateSettings({
                        orientation: event.target.value as
                          PdfSettings["orientation"],
                      })
                    }
                  >
                    <option value="auto">Automatic</option>
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </label>

                <label>
                  Margin: {settings.margin} pt

                  <input
                    type="range"
                    min="0"
                    max="72"
                    step="2"
                    disabled={busy}
                    value={settings.margin}
                    onChange={(event) =>
                      updateSettings({
                        margin: Number(event.target.value),
                      })
                    }
                  />
                </label>
              </div>

              <p className="pd-muted">
                Each photograph fits inside its page without stretching.
                Images are re-encoded as high-quality JPEG with a white
                background. Thumbnails show source images, not final margins.
              </p>
            </section>
          )}

          {id === "pdf-compressor" && (
            <section className="pd-panel">
              <h2>Compression controls</h2>

              <div className="pd-form">
                <label>
                  Compression method

                  <select
                    disabled={busy}
                    value={settings.compression}
                    onChange={(event) => {
                      setRasterConsent(false);

                      updateSettings({
                        compression: event.target.value as
                          PdfSettings["compression"],
                      });
                    }}
                  >
                    <option value="structural">
                      Structural optimization
                    </option>

                    <option value="raster">
                      Image-based compression
                    </option>
                  </select>
                </label>

                {settings.compression === "raster" && (
                  <>
                    <label>
                      Image quality: {settings.quality}%

                      <input
                        type="range"
                        min="30"
                        max="95"
                        value={settings.quality}
                        disabled={busy}
                        onChange={(event) =>
                          updateSettings({
                            quality: Number(event.target.value),
                          })
                        }
                      />
                    </label>

                    <label>
                      Rendering resolution

                      <select
                        value={settings.dpi}
                        disabled={busy}
                        onChange={(event) =>
                          updateSettings({
                            dpi: Number(event.target.value),
                          })
                        }
                      >
                        <option value="72">
                          72 DPI · Smaller
                        </option>

                        <option value="96">
                          96 DPI · Screen
                        </option>

                        <option value="120">
                          120 DPI · Balanced
                        </option>

                        <option value="150">
                          150 DPI · Clearer
                        </option>

                        <option value="200">
                          200 DPI · Higher quality
                        </option>
                      </select>
                    </label>
                  </>
                )}
              </div>

              {settings.compression === "structural" ? (
                <p className="pd-muted">
                  Rewrites document objects without converting text
                  into images. Already optimized PDFs may remain the
                  same size or become larger.
                </p>
              ) : (
                <div className="pd-warning">
                  <strong>Important: image-based compression</strong>

                  <p>
                    Pages become images. Selectable text, search,
                    hyperlinks, forms, accessibility information
                    and document structure can be lost. Quality can
                    decrease. Large pages may use a lower effective
                    resolution for browser safety.
                  </p>

                  <p>
                    This is not OCR. Keep the original PDF and check
                    every output page before submitting it.
                  </p>

                  <label className="pd-check">
                    <input
                      type="checkbox"
                      checked={rasterConsent}
                      disabled={busy}
                      onChange={(event) => {
                        invalidate();
                        setRasterConsent(event.target.checked);
                      }}
                    />

                    I understand and want an image-based PDF.
                  </label>
                </div>
              )}
            </section>
          )}

          <section className="pd-panel">
            <div className="pd-toolbar">
              <h2>
                {photoMode
                  ? "Your film sequence"
                  : "Document page wall"}
              </h2>

              <span className="pd-label">
                {cards.length} PAGES
              </span>
            </div>

            {editable && (
              <p className="pd-muted">
                Drag page cards on desktop or use the arrow controls
                on mobile and keyboard. Rotate or remove any page.
              </p>
            )}

            {id === "pdf-splitter" && (
              <p className="pd-muted">
                Select or deselect pages using their previews.
              </p>
            )}

            <div className="pd-grid">
              {cards.map((card, index) => {
                const source = sources.find(
                  (item) => item.id === card.sourceId
                );

                const chosen =
                  id === "pdf-splitter" &&
                  selected.includes(card.index);

                return (
                  <article
                    key={card.id}
                    className={
                      "pd-card " +
                      (chosen ? "pd-chosen" : "")
                    }
                    draggable={editable && !busy}
                    onDragStart={(event) => {
                      dragIndex.current = index;

                      event.dataTransfer.setData(
                        "text/plain",
                        String(index)
                      );

                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(event) => {
                      if (editable && !busy) {
                        event.preventDefault();
                      }
                    }}
                    onDragEnd={() => {
                      dragIndex.current = null;
                    }}
                    onDrop={(event) =>
                      dropCard(event, index)
                    }
                  >
                    <div className="pd-card-number">
                      <span>
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      {chosen && <CheckCircle2 size={18} />}
                    </div>

                    {id === "pdf-splitter" ? (
                      <button
                        type="button"
                        className="pd-preview"
                        disabled={busy}
                        aria-pressed={chosen}
                        aria-label={
                          "Select page " + (card.index + 1)
                        }
                        onClick={() => togglePage(card.index)}
                      >
                        <img
                          src={card.preview}
                          alt={"Page " + (card.index + 1)}
                          draggable={false}
                        />
                      </button>
                    ) : (
                      <div className="pd-preview">
                        <img
                          src={card.preview}
                          alt={"Page " + (index + 1)}
                          draggable={false}
                          style={{
                            transform:
                              "rotate(" +
                              card.rotation +
                              "deg)",
                          }}
                        />
                      </div>
                    )}

                    <div className="pd-card-info">
                      <strong title={source?.name}>
                        {source?.name}
                      </strong>

                      <small>
                        Source page {card.index + 1}
                      </small>
                    </div>

                    {editable && (
                      <div className="pd-card-actions">
                        <button
                          type="button"
                          className="pd-icon"
                          disabled={busy || index === 0}
                          aria-label={
                            "Move page " + (index + 1) + " earlier"
                          }
                          onClick={() =>
                            moveCard(index, index - 1)
                          }
                        >
                          <ArrowLeft size={15} />
                        </button>

                        <button
                          type="button"
                          className="pd-icon"
                          disabled={
                            busy || index === cards.length - 1
                          }
                          aria-label={
                            "Move page " + (index + 1) + " later"
                          }
                          onClick={() =>
                            moveCard(index, index + 1)
                          }
                        >
                          <ArrowRight size={15} />
                        </button>

                        <button
                          type="button"
                          className="pd-icon"
                          disabled={busy}
                          aria-label={
                            "Rotate page " + (index + 1)
                          }
                          onClick={() => rotateCard(card.id)}
                        >
                          <RotateCw size={15} />
                        </button>

                        <button
                          type="button"
                          className="pd-icon pd-danger"
                          disabled={busy}
                          aria-label={
                            "Remove page " + (index + 1)
                          }
                          onClick={() => deleteCard(card.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          <section className="pd-panel pd-run">
            <div>
              <h2>Ready for the next step?</h2>

              <p className="pd-muted">
                Your original files will not be modified.
              </p>
            </div>

            <button
              type="button"
              className="pd-primary"
              disabled={busy}
              onClick={() => void processDocument()}
            >
              {busy ? "Processing…" : experience.process}
              <ArrowRight size={18} />
            </button>
          </section>
        </>
      )}

      {result && !busy && (
        <div
          ref={resultArea}
          tabIndex={-1}
          className="pd-result-area"
        >
          {id === "pdf-splitter" ? (
            <OutputTicket
              result={result}
              onDownload={download}
            />
          ) : (
            <section className="pd-panel pd-result">
              <div className="pd-success">
                <CheckCircle2 size={26} />

                <h2>Your document is ready</h2>
              </div>

              <div className="pd-comparison">
                <div>
                  <small>Original input</small>
                  <strong>
                    {formatPdfBytes(result.originalSize)}
                  </strong>
                </div>

                <div>
                  <small>Generated PDF</small>
                  <strong>
                    {formatPdfBytes(result.blob.size)}
                  </strong>
                </div>

                <div>
                  <small>
                    {id === "pdf-compressor"
                      ? "Size difference"
                      : "Output pages"}
                  </small>

                  <strong>
                    {id === "pdf-compressor"
                      ? change > 0
                        ? change.toFixed(1) + "% smaller"
                        : change < 0
                          ? Math.abs(change).toFixed(1) + "% larger"
                          : "Unchanged"
                      : result.pages}
                  </strong>
                </div>
              </div>

              {id === "pdf-compressor" && (
                <div className="pd-size-chart">
                  <span>Original</span>

                  <div>
                    <i
                      style={{
                        width:
                          (
                            result.originalSize /
                            Math.max(
                              result.originalSize,
                              result.blob.size
                            ) *
                            100
                          ) + "%",
                      }}
                    />
                  </div>

                  <span>Output</span>

                  <div>
                    <i
                      style={{
                        width:
                          (
                            result.blob.size /
                            Math.max(
                              result.originalSize,
                              result.blob.size
                            ) *
                            100
                          ) + "%",
                      }}
                    />
                  </div>
                </div>
              )}

              <p className="pd-muted">{result.note}</p>

              <button
                className="pd-primary"
                type="button"
                onClick={download}
              >
                <ArrowDownToLine size={19} />

                Download PDF
              </button>
            </section>
          )}
        </div>
      )}

      <section className="pd-panel pd-help">
        <h2>Before you begin</h2>

        <ul>
          <li>
            Your selected documents are processed in this browser.
            They are not saved to Solvium's local storage.
          </li>

          <li>
            Maximum 20 files, 25 MB each, 60 MB combined and
            100 source pages. Complex files may exceed browser
            memory even within these limits.
          </li>

          {photoMode ? (
            <li>
              Up to 16 megapixels per image and 48 megapixels
              combined. JPG and PNG are supported.
            </li>
          ) : (
            <>
              <li>
                Password-protected PDFs are not supported.
                Scanned documents remain scans; this tool
                does not perform OCR.
              </li>

              <li>
                Editing PDFs can invalidate digital signatures
                or affect forms, bookmarks, links, annotations,
                accessibility and other advanced document features.
              </li>

              <li>
                Some embedded fonts, large images and complex PDFs
                may not render correctly. Review your downloaded
                document before relying on it.
              </li>
            </>
          )}
        </ul>
      </section>

      <section className="pd-related">
        <h2>Explore the Document Lab</h2>

        <div className="pd-related-links">
          {(Object.keys(pdfExperiences) as PdfTool[])
            .filter((item) => item !== id)
            .map((item) => (
              <Link
                key={item}
                to={"/tools/" + item}
                className="pd-secondary"
              >
                {getTool(item)?.name}
                <ArrowRight size={16} />
              </Link>
            ))}
        </div>
      </section>
    </main>
  );
}
