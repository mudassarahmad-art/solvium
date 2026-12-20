
import {
  useEffect,
  useRef,
  useState
} from "react";

import type {
  ChangeEvent,
  DragEvent,
  PointerEvent
} from "react";

import {
  Link,
  useParams
} from "react-router-dom";

import {
  UploadCloud,
  Download,
  RotateCcw,
  ShieldCheck,
  Image as ImageIcon,
  ArrowLeft,
  ScanLine,
  CheckCircle2,
  AlertCircle,
  Move,
  Sparkles,
  SlidersHorizontal
} from "lucide-react";

import {
  getTool,
  tools
} from "../../data/tools";

import type { ToolId } from "../../data/tools";

import {
  useWorkspace
} from "../../hooks/useWorkspace";

import {
  drawImageOutput,
  extensionFor,
  formatBytes,
  loadImageFile,
  processImage,
  validateDimensions
} from "./imageEngine";

import type {
  ImageFormat,
  ImageResult,
  ImageSettings
} from "./imageEngine";

import "./imageLab.css";

const initialSettings: ImageSettings = {
  width: 800,
  height: 600,
  quality: 82,
  format: "image/jpeg",
  background: "#ffffff",
  transparent: true,
  zoom: 1,
  positionX: 50,
  positionY: 50,
  targetBytes: 0
};

const socialPresets = [
  {
    name: "Instagram square",
    width: 1080,
    height: 1080
  },
  {
    name: "Instagram portrait",
    width: 1080,
    height: 1350
  },
  {
    name: "Story / TikTok",
    width: 1080,
    height: 1920
  },
  {
    name: "YouTube thumbnail",
    width: 1280,
    height: 720
  },
  {
    name: "LinkedIn post",
    width: 1200,
    height: 627
  },
  {
    name: "Facebook cover",
    width: 851,
    height: 315
  }
];

const documentPresets = [
  {
    name: "300 × 300 pixels",
    width: 300,
    height: 300
  },
  {
    name: "600 × 600 pixels",
    width: 600,
    height: 600
  },
  {
    name: "35 × 45 mm at 300 DPI",
    width: 413,
    height: 531
  },
  {
    name: "2 × 2 inches at 300 DPI",
    width: 600,
    height: 600
  }
];

function getError(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unexpected image processing error.";
}

export default function ImageWorkspace() {
  const { toolId } = useParams();

  const tool = getTool(toolId ?? "");

  if (!tool || String(tool.category) !== "images") {
    return (
      <main className="container page">
        <h1>Image tool not found</h1>

        <Link to="/explore" className="text-link">
          Return to tools
        </Link>
      </main>
    );
  }

  return (
    <ImageEditor
      key={tool.id}
      id={tool.id}
    />
  );
}

function ImageEditor({ id }: { id: ToolId }) {
  const tool = getTool(id)!;

  const { openTool, complete } = useWorkspace();

  const inputRef = useRef<HTMLInputElement>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const bitmapRef = useRef<ImageBitmap | null>(null);

  const generation = useRef(0);

  const dragStart = useRef<{
    x: number;
    y: number;
    px: number;
    py: number;
  } | null>(null);

  const [file, setFile] = useState<File | null>(null);

  const [bitmap, setBitmap] =
    useState<ImageBitmap | null>(null);

  const [originalUrl, setOriginalUrl] = useState("");

  const [outputUrl, setOutputUrl] = useState("");

  const [result, setResult] =
    useState<ImageResult | null>(null);

  const [settings, setSettings] =
    useState<ImageSettings>(initialSettings);

  const [dragging, setDragging] = useState(false);

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const [message, setMessage] = useState("");

  const [lockRatio, setLockRatio] = useState(true);

  const [percentage, setPercentage] = useState(100);

  const [target, setTarget] = useState("");

  const [targetUnit, setTargetUnit] =
    useState<"KB" | "MB">("KB");

  const [comparison, setComparison] = useState(50);

  const [fitCrop, setFitCrop] = useState(false);

  const [cropRatio, setCropRatio] = useState("free");

  const isCompressor = id === "image-compressor";

  const isResizer = id === "image-resizer";

  const isConverter = id === "image-converter";

  const isCropper = id === "image-cropper";

  const isPassport = id === "passport-photo";

  const usesCrop =
    isCropper || isPassport || (isResizer && fitCrop);

  useEffect(() => {
    openTool(id);
  }, [id, openTool]);

  useEffect(() => {
    return () => {
      generation.current++;
      bitmapRef.current?.close();
    };
  }, []);

  useEffect(() => {
    if (!file) {
      setOriginalUrl("");
      return;
    }

    const url = URL.createObjectURL(file);

    setOriginalUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!result) {
      setOutputUrl("");
      return;
    }

    const url = URL.createObjectURL(result.blob);

    setOutputUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [result]);

  useEffect(() => {
    if (!bitmap || !canvasRef.current) return;

    try {
      drawImageOutput(
        canvasRef.current,
        bitmap,
        settings,
        usesCrop,
        true
      );
    } catch {
      canvasRef.current.width = 1;
      canvasRef.current.height = 1;
    }
  }, [bitmap, settings, usesCrop]);

  function invalidateOutput() {
    setResult(null);
    setOutputUrl("");
    setMessage("");
    setError("");
  }

  function update(patch: Partial<ImageSettings>) {
    invalidateOutput();

    setSettings(previous => ({
      ...previous,
      ...patch
    }));
  }

  function reset() {
    generation.current++;

    bitmapRef.current?.close();
    bitmapRef.current = null;

    setFile(null);
    setBitmap(null);

    setSettings(initialSettings);
    setTarget("");
    setTargetUnit("KB");
    setPercentage(100);
    setComparison(50);
    setLockRatio(true);
    setFitCrop(false);
    setCropRatio("free");
    setBusy(false);
    setDragging(false);

    invalidateOutput();

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function chooseFile(selected: File) {
    if (busy) return;

    const request = ++generation.current;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const loaded = await loadImageFile(selected);

      if (request !== generation.current) {
        loaded.close();
        return;
      }

      bitmapRef.current?.close();

      bitmapRef.current = loaded;

      setBitmap(loaded);
      setFile(selected);
      setResult(null);
      setOutputUrl("");

      setPercentage(100);
      setTarget("");
      setCropRatio("free");
      setLockRatio(true);
      setFitCrop(false);

      const sourceFormat: ImageFormat =
        selected.type === "image/png"
          ? "image/png"
          : selected.type === "image/webp"
            ? "image/webp"
            : "image/jpeg";

      setSettings({
        ...initialSettings,

        width: isPassport ? 413 : loaded.width,

        height: isPassport ? 531 : loaded.height,

        format:
          isCompressor || isPassport
            ? "image/jpeg"
            : isConverter
              ? sourceFormat === "image/png"
                ? "image/jpeg"
                : "image/png"
              : sourceFormat,

        transparent: !isPassport
      });
    } catch (reason) {
      if (request === generation.current) {
        setError(getError(reason));
      }
    } finally {
      if (request === generation.current) {
        setBusy(false);
      }

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  function onFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const selected = event.target.files?.[0];

    if (selected) {
      void chooseFile(selected);
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();

    setDragging(false);

    if (busy) return;

    if (event.dataTransfer.files.length !== 1) {
      setError("Please select one image at a time.");
      return;
    }

    const selected = event.dataTransfer.files[0];

    if (selected) {
      void chooseFile(selected);
    }
  }

  function changeDimension(
    key: "width" | "height",
    value: number
  ) {
    if (!bitmap) return;

    const next = {
      width: settings.width,
      height: settings.height
    };

    next[key] = value;

    if (isResizer && lockRatio && !fitCrop) {
      const ratio = bitmap.width / bitmap.height;

      if (key === "width") {
        next.height = Math.max(
          1,
          Math.round(value / ratio)
        );
      } else {
        next.width = Math.max(
          1,
          Math.round(value * ratio)
        );
      }
    }

    if (isCropper && cropRatio !== "free") {
      const ratio = Number(cropRatio);

      if (key === "width") {
        next.height = Math.max(
          1,
          Math.round(value / ratio)
        );
      } else {
        next.width = Math.max(
          1,
          Math.round(value * ratio)
        );
      }
    }

    update(next);
  }

  function applyPercentage(value: number) {
    if (!bitmap) return;

    setPercentage(value);

    if (
      !Number.isFinite(value) ||
      value <= 0 ||
      value > 500
    ) {
      invalidateOutput();

      setError("Use a percentage between 1 and 500.");

      return;
    }

    update({
      width: Math.max(
        1,
        Math.round(bitmap.width * value / 100)
      ),

      height: Math.max(
        1,
        Math.round(bitmap.height * value / 100)
      )
    });
  }

  function changeCropRatio(value: string) {
    setCropRatio(value);

    if (!bitmap) return;

    if (value === "free") {
      invalidateOutput();
      return;
    }

    const ratio = Number(value);

    const width = Math.min(
      bitmap.width,
      Math.floor(bitmap.height * ratio)
    );

    update({
      width: Math.max(1, width),

      height: Math.max(
        1,
        Math.round(width / ratio)
      ),

      zoom: 1,
      positionX: 50,
      positionY: 50
    });
  }

  function startMove(
    event: PointerEvent<HTMLDivElement>
  ) {
    if (!usesCrop || busy) return;

    event.currentTarget.setPointerCapture(
      event.pointerId
    );

    dragStart.current = {
      x: event.clientX,
      y: event.clientY,
      px: settings.positionX,
      py: settings.positionY
    };
  }

  function moveImage(
    event: PointerEvent<HTMLDivElement>
  ) {
    const start = dragStart.current;

    if (!start || !usesCrop || busy || !bitmap) {
      return;
    }

    const rect = canvasRef.current?.getBoundingClientRect();

    if (!rect || !rect.width || !rect.height) return;

    const scale = Math.max(
      rect.width / bitmap.width,
      rect.height / bitmap.height
    ) * settings.zoom;

    const overflowX =
      bitmap.width * scale - rect.width;

    const overflowY =
      bitmap.height * scale - rect.height;

    const deltaX = overflowX > 1
      ? (event.clientX - start.x) / overflowX * 100
      : 0;

    const deltaY = overflowY > 1
      ? (event.clientY - start.y) / overflowY * 100
      : 0;

    update({
      positionX: Math.max(
        0,
        Math.min(100, start.px - deltaX)
      ),

      positionY: Math.max(
        0,
        Math.min(100, start.py - deltaY)
      )
    });
  }

  async function generate() {
    if (!bitmap || !file || busy) return;

    setError("");
    setMessage("");
    setResult(null);
    setOutputUrl("");

    const request = ++generation.current;

    try {
      validateDimensions(
        settings.width,
        settings.height
      );

      if (
        isResizer &&
        (!Number.isFinite(percentage) ||
          percentage <= 0 ||
          percentage > 500)
      ) {
        throw new Error(
          "Choose a percentage between 1 and 500."
        );
      }

      let targetBytes = 0;

      if (isCompressor && target.trim()) {
        const value = Number(target);

        if (!Number.isFinite(value) || value <= 0) {
          throw new Error(
            "Enter a positive target file size."
          );
        }

        targetBytes = Math.floor(
          value * (targetUnit === "KB"
            ? 1024
            : 1024 * 1024)
        );

        if (targetBytes < 1) {
          throw new Error(
            "The requested target size is too small."
          );
        }
      }

      setBusy(true);

      const output = await processImage(
        bitmap,

        {
          ...settings,
          targetBytes
        },

        usesCrop
      );

      if (request !== generation.current) return;

      setResult(output);

      if (!output.targetReached) {
        setMessage(
          "The requested file size could not be reached with these dimensions. Try resizing the image first."
        );
      } else if (output.blob.size >= file.size && isCompressor) {
        setMessage(
          "The resulting file is not smaller than the original. Try a different format or lower quality."
        );
      } else {
        setMessage(
          "Your image has been processed successfully."
        );
      }
    } catch (reason) {
      if (request === generation.current) {
        setError(getError(reason));
      }
    } finally {
      if (request === generation.current) {
        setBusy(false);
      }
    }
  }

  function download() {
    if (!result || !outputUrl) return;

    const extension = extensionFor(
      result.blob.type as ImageFormat
    );

    const anchor = document.createElement("a");

    anchor.href = outputUrl;

    anchor.download =
      "solvium-" + id + "." + extension;

    document.body.appendChild(anchor);

    anchor.click();

    anchor.remove();

    complete(id);

    setMessage("Download requested.");
  }

  const actionLabel = isCompressor
    ? "Compress image"
    : isResizer
      ? "Resize image"
      : isConverter
        ? "Convert image"
        : isCropper
          ? "Apply crop"
          : "Create document photo";

  const related = tools.filter(
    item =>
      String(item.category) === "images" &&
      item.id !== id
  );

  return (
    <div className="container page image-lab">
      <Link className="text-link" to="/explore">
        <ArrowLeft size={17} />

        Explore tools
      </Link>

      <div className="il-heading">
        <div>
          <div className="il-eyebrow">
            <Sparkles size={16} />
            SOLVIUM IMAGE LAB
          </div>

          <h1>{tool.name}</h1>

          <p>{tool.description}</p>
        </div>

        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={reset}
        >
          <RotateCcw size={17} />

          Reset
        </button>
      </div>

      <div className="il-privacy">
        <ShieldCheck size={18} />

        Your image is processed locally in this browser.
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={onFileChange}
      />

      {error && (
        <div className="il-notice il-error" role="alert">
          <AlertCircle size={20} />

          {error}
        </div>
      )}

      {!bitmap && (
        <div
          className={
            dragging
              ? "il-upload il-dragging"
              : "il-upload"
          }
          onDragOver={event => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="il-reactor">
            <div className="il-reactor-ring" />

            <div className="il-reactor-ring il-ring-two" />

            <button
              type="button"
              className="il-reactor-core"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              aria-label="Choose an image"
            >
              <UploadCloud size={36} />
            </button>
          </div>

          <h2>
            {busy
              ? "Reading your image…"
              : "Drop an image into the lab"}
          </h2>

          <p>
            JPG, PNG or WebP · Up to 20 MB
          </p>

          <button
            type="button"
            className="button primary"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <ImageIcon size={19} />

            Browse images
          </button>

          <p className="il-hint">
            Maximum 16 megapixels and 8192 pixels per side.
            Animated images are exported as a single frame.
          </p>
        </div>
      )}

      {bitmap && file && (
        <>
          <div className="il-filebar glass">
            <div>
              <strong>{file.name}</strong>

              <p>
                {bitmap.width} × {bitmap.height} px
                {" · "}
                {formatBytes(file.size)}
              </p>
            </div>

            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              Replace image
            </button>
          </div>

          <div className="il-grid">
            <section className="il-preview glass">
              <div className="il-row">
                <h2>
                  {usesCrop
                    ? "Position your image"
                    : "Composition preview"}
                </h2>

                <ScanLine size={22} />
              </div>

              <div
                className={
                  usesCrop
                    ? "il-canvas-stage il-movable"
                    : "il-canvas-stage"
                }
                onPointerDown={startMove}
                onPointerMove={moveImage}
                onPointerUp={() => {
                  dragStart.current = null;
                }}
                onPointerCancel={() => {
                  dragStart.current = null;
                }}
                onLostPointerCapture={() => {
                  dragStart.current = null;
                }}
              >
                <canvas
                  ref={canvasRef}
                  aria-label="Image composition preview"
                />

                {usesCrop && (
                  <div className="il-guides" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                )}
              </div>

              <div className="il-row il-dimensions">
                <span>Output dimensions</span>

                <strong>
                  {settings.width} × {settings.height}
                </strong>
              </div>

              {usesCrop && (
                <p className="il-hint">
                  <Move size={16} />

                  Drag to reposition, or use the adjustment
                  sliders. Zoom in for more movement.
                </p>
              )}

              {(isCompressor || isConverter) && (
                <p className="il-hint">
                  This preview shows composition.
                  Generate the image to inspect actual encoded quality.
                </p>
              )}
            </section>

            <section className="il-controls glass">
              <div className="il-row">
                <h2>
                  {isCompressor
                    ? "Compression chamber"
                    : isResizer
                      ? "Dimension controller"
                      : isConverter
                        ? "Format chamber"
                        : isCropper
                          ? "Crop controls"
                          : "Photo booth"}
                </h2>

                <SlidersHorizontal size={21} />
              </div>

              <fieldset disabled={busy}>
                {isCompressor && (
                  <div className="il-group">
                    <label htmlFor="il-target">
                      Target file size — optional
                    </label>

                    <div className="il-target">
                      <input
                        id="il-target"
                        type="number"
                        min="0.01"
                        step="any"
                        value={target}
                        placeholder="100"
                        onChange={event => {
                          setTarget(event.target.value);
                          invalidateOutput();
                        }}
                      />

                      <select
                        aria-label="Target size unit"
                        value={targetUnit}
                        onChange={event => {
                          setTargetUnit(
                            event.target.value as "KB" | "MB"
                          );

                          invalidateOutput();
                        }}
                      >
                        <option value="KB">KB</option>
                        <option value="MB">MB</option>
                      </select>
                    </div>

                    <div className="il-presets">
                      {[50, 100, 200, 500].map(size => (
                        <button
                          type="button"
                          key={size}
                          onClick={() => {
                            setTarget(String(size));
                            setTargetUnit("KB");
                            invalidateOutput();
                          }}
                        >
                          {size} KB
                        </button>
                      ))}
                    </div>

                    <p className="il-hint">
                      Solvium searches for a suitable quality
                      level. Exact target sizes are not guaranteed.
                    </p>
                  </div>
                )}

                {(isResizer || isPassport || isCropper) && (
                  <div className="il-group">
                    {isResizer && (
                      <>
                        <label htmlFor="il-percentage">
                          Resize percentage
                        </label>

                        <input
                          id="il-percentage"
                          type="number"
                          min="1"
                          max="500"
                          value={percentage || ""}
                          onChange={event =>
                            applyPercentage(
                              Number(event.target.value)
                            )
                          }
                        />

                        <div className="il-presets">
                          {[25, 50, 75, 100, 150].map(value => (
                            <button
                              type="button"
                              key={value}
                              onClick={() =>
                                applyPercentage(value)
                              }
                            >
                              {value}%
                            </button>
                          ))}
                        </div>
                      </>
                    )}

                    {isCropper && (
                      <>
                        <label htmlFor="il-ratio">
                          Crop aspect ratio
                        </label>

                        <select
                          id="il-ratio"
                          value={cropRatio}
                          onChange={event =>
                            changeCropRatio(event.target.value)
                          }
                        >
                          <option value="free">
                            Free dimensions
                          </option>

                          <option value="1">Square · 1:1</option>

                          <option value="1.7777777778">
                            Landscape · 16:9
                          </option>

                          <option value="0.5625">
                            Story · 9:16
                          </option>

                          <option value="0.8">
                            Portrait · 4:5
                          </option>

                          <option value="1.3333333333">
                            Standard · 4:3
                          </option>
                        </select>
                      </>
                    )}

                    <div className="il-dimension-inputs">
                      <label>
                        Width (px)

                        <input
                          type="number"
                          min="1"
                          max="8192"
                          value={settings.width || ""}
                          onChange={event =>
                            changeDimension(
                              "width",
                              Number(event.target.value)
                            )
                          }
                        />
                      </label>

                      <label>
                        Height (px)

                        <input
                          type="number"
                          min="1"
                          max="8192"
                          value={settings.height || ""}
                          onChange={event =>
                            changeDimension(
                              "height",
                              Number(event.target.value)
                            )
                          }
                        />
                      </label>
                    </div>

                    {isResizer && (
                      <>
                        <label className="il-checkbox">
                          <input
                            type="checkbox"
                            checked={lockRatio}
                            disabled={fitCrop}
                            onChange={event => {
                              const checked =
                                event.target.checked;

                              setLockRatio(checked);

                              if (checked) {
                                update({
                                  height: Math.max(
                                    1,
                                    Math.round(
                                      settings.width *
                                      bitmap.height /
                                      bitmap.width
                                    )
                                  )
                                });
                              } else {
                                invalidateOutput();
                              }
                            }}
                          />

                          Maintain aspect ratio
                        </label>

                        <label className="il-checkbox">
                          <input
                            type="checkbox"
                            checked={fitCrop}
                            onChange={event => {
                              setFitCrop(event.target.checked);
                              setLockRatio(false);
                              invalidateOutput();
                            }}
                          />

                          Fill dimensions without stretching
                        </label>
                      </>
                    )}

                    {(isResizer || isPassport) && (
                      <>
                        <label htmlFor="il-presets">
                          {isPassport
                            ? "Document photo presets"
                            : "Social media presets"}
                        </label>

                        <select
                          id="il-presets"
                          value=""
                          onChange={event => {
                            if (!event.target.value) return;

                            const presets = isPassport
                              ? documentPresets
                              : socialPresets;

                            const selected = presets[
                              Number(event.target.value)
                            ];

                            if (!selected) return;

                            setFitCrop(true);
                            setLockRatio(false);
                            setPercentage(100);

                            update({
                              width: selected.width,
                              height: selected.height,
                              zoom: 1,
                              positionX: 50,
                              positionY: 50
                            });
                          }}
                        >
                          <option value="">
                            Choose a preset
                          </option>

                          {(isPassport
                            ? documentPresets
                            : socialPresets
                          ).map((preset, index) => (
                            <option
                              key={preset.name}
                              value={index}
                            >
                              {preset.name}
                            </option>
                          ))}
                        </select>
                      </>
                    )}
                  </div>
                )}

                {usesCrop && (
                  <div className="il-group">
                    <label>
                      Zoom · {settings.zoom.toFixed(2)}×
                    </label>

                    <input
                      type="range"
                      aria-label="Zoom"
                      min="1"
                      max="5"
                      step="0.01"
                      value={settings.zoom}
                      onChange={event =>
                        update({
                          zoom: Number(event.target.value)
                        })
                      }
                    />

                    <label>Horizontal position</label>

                    <input
                      type="range"
                      aria-label="Horizontal image position"
                      min="0"
                      max="100"
                      value={settings.positionX}
                      onChange={event =>
                        update({
                          positionX: Number(event.target.value)
                        })
                      }
                    />

                    <label>Vertical position</label>

                    <input
                      type="range"
                      aria-label="Vertical image position"
                      min="0"
                      max="100"
                      value={settings.positionY}
                      onChange={event =>
                        update({
                          positionY: Number(event.target.value)
                        })
                      }
                    />

                    <button
                      type="button"
                      className="button secondary"
                      onClick={() =>
                        update({
                          zoom: 1,
                          positionX: 50,
                          positionY: 50
                        })
                      }
                    >
                      Center image
                    </button>
                  </div>
                )}

                <div className="il-group">
                  <label htmlFor="il-format">
                    Output format
                  </label>

                  <select
                    id="il-format"
                    value={settings.format}
                    onChange={event =>
                      update({
                        format:
                          event.target.value as ImageFormat
                      })
                    }
                  >
                    <option value="image/jpeg">JPG</option>

                    {!isCompressor && (
                      <option value="image/png">PNG</option>
                    )}

                    <option value="image/webp">WebP</option>
                  </select>

                  {settings.format !== "image/png" && (
                    <>
                      <div className="il-row">
                        <label htmlFor="il-quality">
                          {isCompressor
                            ? "Maximum quality"
                            : "Output quality"}
                        </label>

                        <strong>
                          {settings.quality}%
                        </strong>
                      </div>

                      <input
                        id="il-quality"
                        type="range"
                        min="1"
                        max="100"
                        value={settings.quality}
                        onChange={event =>
                          update({
                            quality: Number(event.target.value)
                          })
                        }
                      />
                    </>
                  )}

                  {settings.format !== "image/jpeg" && (
                    <label className="il-checkbox">
                      <input
                        type="checkbox"
                        checked={settings.transparent}
                        onChange={event =>
                          update({
                            transparent: event.target.checked
                          })
                        }
                      />

                      Preserve transparent pixels
                    </label>
                  )}

                  {(settings.format === "image/jpeg" ||
                    !settings.transparent) && (
                    <>
                      <label htmlFor="il-background">
                        Transparent-area background fill
                      </label>

                      <input
                        id="il-background"
                        type="color"
                        value={settings.background}
                        onChange={event =>
                          update({
                            background: event.target.value
                          })
                        }
                      />

                      <p className="il-hint">
                        Fills transparent areas only. It does
                        not automatically remove the existing
                        background of a photograph.
                      </p>
                    </>
                  )}
                </div>
              </fieldset>

              <button
                type="button"
                className="button primary il-process"
                disabled={busy}
                onClick={generate}
              >
                <Sparkles size={18} />

                {busy ? "Processing image…" : actionLabel}
              </button>
            </section>
          </div>

          {isPassport && (
            <div className="il-notice">
              <AlertCircle size={20} />

              <span>
                These are dimension presets, not verified
                official passport specifications. Check your
                issuing authority's requirements. DPI values
                describe the pixel calculation, not guaranteed
                print metadata.
              </span>
            </div>
          )}

          {result && outputUrl && (
            <section className="il-result glass">
              <div className="il-row">
                <h2>Processing results</h2>

                <CheckCircle2 size={23} />
              </div>

              <div className="il-results-grid">
                <article>
                  <span>Original file</span>

                  <strong>
                    {formatBytes(file.size)}
                  </strong>
                </article>

                <article>
                  <span>Output file</span>

                  <strong>
                    {formatBytes(result.blob.size)}
                  </strong>
                </article>

                <article>
                  <span>
                    {result.blob.size <= file.size
                      ? "Size reduction"
                      : "Size increase"}
                  </span>

                  <strong>
                    {Math.abs(
                      (1 - result.blob.size / file.size) * 100
                    ).toFixed(1)}%
                  </strong>
                </article>

                <article>
                  <span>Dimensions</span>

                  <strong>
                    {result.width} × {result.height}
                  </strong>
                </article>
              </div>

              {isCompressor && result.quality !== null && (
                <p>
                  Applied encoder quality: {result.quality}%.
                  This setting is not a measured visual quality score.
                </p>
              )}

              {isCompressor && originalUrl ? (
                <div className="il-comparison">
                  <div className="il-comparison-images">
                    <img
                      src={outputUrl}
                      alt="Compressed result"
                    />

                    <img
                      src={originalUrl}
                      alt="Original image"
                      className="il-comparison-original"
                      style={{
                        clipPath:
                          "inset(0 " +
                          (100 - comparison) +
                          "% 0 0)"
                      }}
                    />

                    <div
                      className="il-comparison-line"
                      style={{ left: comparison + "%" }}
                    />
                  </div>

                  <div className="il-row">
                    <span>Original</span>
                    <span>Compressed</span>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={comparison}
                    aria-label="Compare original and compressed image"
                    onChange={event =>
                      setComparison(
                        Number(event.target.value)
                      )
                    }
                  />
                </div>
              ) : (
                <div className="il-before-after">
                  <div>
                    <h3>Original</h3>

                    <img
                      src={originalUrl}
                      alt="Original image"
                    />
                  </div>

                  <div>
                    <h3>Processed</h3>

                    <img
                      src={outputUrl}
                      alt="Processed image"
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                className="button primary il-download"
                disabled={busy}
                onClick={download}
              >
                <Download size={19} />

                Download image
              </button>
            </section>
          )}

          {message && (
            <div className="il-notice" role="status">
              {message}
            </div>
          )}
        </>
      )}

      <section className="il-guide glass">
        <h2>How to use {tool.name}</h2>

        <p>{tool.guide}</p>

        <h3>Example</h3>

        <p>{tool.example}</p>

        <h3>Privacy and processing</h3>

        <p>
          This tool uses your browser's image processing
          capabilities. Image content is not saved in your
          Solvium workspace. Reset the tool to release the
          current image or close this page when finished.
        </p>

        <h3>Before you download</h3>

        <p>
          Review your output carefully. Converting an image
          can remove metadata, alter transparency or change
          visual quality. Retain your original file.
        </p>
      </section>

      <section className="il-related">
        <h2>Explore related image tools</h2>

        <div className="il-related-grid">
          {related.map(item => (
            <Link
              key={item.id}
              className="glass"
              to={"/tools/" + item.id}
            >
              <item.icon size={22} />

              {item.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
