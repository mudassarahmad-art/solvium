
import {
  useEffect,
  useRef,
  useState,
} from "react";

import QRCode from "qrcode";

import {
  Download,
  QrCode,
  RotateCcw,
} from "lucide-react";

import {
  contrastRatio,
  downloadBusinessFile,
  qrPayload,
} from "./businessEngine";

import type { QrInput } from "./businessEngine";

const defaults: QrInput = {
  mode: "website",
  value: "",
  subject: "",
  message: "",
  password: "",
  security: "WPA",
  hidden: false,
  name: "",
  phone: "",
  contactEmail: "",
};

type Level = "L" | "M" | "Q" | "H";

export default function QrStudio({
  onComplete,
}: {
  onComplete: () => void;
}) {
  const [data, setData] = useState<QrInput>({ ...defaults });

  const [dark, setDark] = useState("#111827");
  const [light, setLight] = useState("#ffffff");

  const [level, setLevel] = useState<Level>("M");
  const [size, setSize] = useState(1024);

  const [preview, setPreview] = useState("");
  const [svg, setSvg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const completed = useRef(false);

  const contrast = contrastRatio(dark, light);

  function clearOutput() {
    setPreview("");
    setSvg("");
    setError("");
    completed.current = false;
  }

  function update(change: Partial<QrInput>) {
    clearOutput();

    setData((current) => ({
      ...current,
      ...change,
    }));
  }

  useEffect(() => {
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      if (
        !data.value.trim() &&
        data.mode !== "contact"
      ) {
        setBusy(false);
        return;
      }

      if (
        data.mode === "contact" &&
        !data.name.trim() &&
        !data.phone.trim() &&
        !data.contactEmail.trim()
      ) {
        setBusy(false);
        return;
      }

      setBusy(true);

      try {
        const payload = qrPayload(data);

        if (new TextEncoder().encode(payload).length > 2900) {
          throw new Error("Your content is too long for a QR code.");
        }

        const options = {
          errorCorrectionLevel: level,
          margin: 4,
          width: size,
          color: {
            dark,
            light,
          },
        };

        const [png, vector] = await Promise.all([
          QRCode.toDataURL(payload, options),
          QRCode.toString(payload, {
            ...options,
            type: "svg",
          }),
        ]);

        if (!cancelled) {
          setPreview(png);
          setSvg(vector);
          setError("");
        }
      } catch (failure) {
        if (!cancelled) {
          setPreview("");
          setSvg("");

          setError(
            failure instanceof Error
              ? failure.message
              : "Unable to generate QR code."
          );
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [data, dark, light, size, level]);

  function markComplete() {
    if (!completed.current) {
      completed.current = true;
      onComplete();
    }
  }

  function downloadPng() {
    if (!preview) return;

    const anchor = document.createElement("a");

    anchor.href = preview;
    anchor.download = "solvium-qr.png";

    document.body.appendChild(anchor);

    anchor.click();
    anchor.remove();

    markComplete();
  }

  function downloadSvg() {
    if (!svg) return;

    downloadBusinessFile(
      new Blob([svg], {
        type: "image/svg+xml;charset=utf-8",
      }),
      "solvium-qr.svg"
    );

    markComplete();
  }

  function reset() {
    clearOutput();
    setData({ ...defaults });
    setDark("#111827");
    setLight("#ffffff");
    setLevel("M");
    setSize(1024);
  }

  return (
    <div className="bs-layout">
      <section className="bs-panel">
        <span className="bs-label">01 / PORTAL INPUT</span>

        <h2>What should your QR code open?</h2>

        <div className="bs-form">
          <label>
            QR type

            <select
              value={data.mode}
              onChange={(event) => {
                clearOutput();

                setData({
                  ...defaults,
                  mode: event.target.value as QrInput["mode"],
                });
              }}
            >
              <option value="website">Website</option>
              <option value="text">Custom text</option>
              <option value="email">Email</option>
              <option value="wifi">Wi-Fi</option>
              <option value="contact">Contact card</option>
            </select>
          </label>

          {data.mode === "text" ? (
            <label>
              Your text

              <textarea
                rows={5}
                maxLength={2900}
                value={data.value}
                onChange={(event) =>
                  update({ value: event.target.value })
                }
              />
            </label>
          ) : data.mode !== "contact" ? (
            <label>
              {data.mode === "website"
                ? "Website address"
                : data.mode === "wifi"
                  ? "Network name (SSID)"
                  : "Recipient email"}

              <input
                value={data.value}
                maxLength={1500}
                placeholder={
                  data.mode === "website"
                    ? "https://example.com"
                    : ""
                }
                onChange={(event) =>
                  update({ value: event.target.value })
                }
              />
            </label>
          ) : null}

          {data.mode === "email" && (
            <>
              <label>
                Subject

                <input
                  value={data.subject}
                  maxLength={200}
                  onChange={(event) =>
                    update({ subject: event.target.value })
                  }
                />
              </label>

              <label>
                Email message

                <textarea
                  rows={4}
                  value={data.message}
                  maxLength={1200}
                  onChange={(event) =>
                    update({ message: event.target.value })
                  }
                />
              </label>
            </>
          )}

          {data.mode === "wifi" && (
            <>
              <label>
                Network security

                <select
                  value={data.security}
                  onChange={(event) =>
                    update({
                      security: event.target.value as
                        QrInput["security"],
                    })
                  }
                >
                  <option value="WPA">WPA / WPA2</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">Open network</option>
                </select>
              </label>

              {data.security !== "nopass" && (
                <label>
                  Wi-Fi password

                  <input
                    type="password"
                    autoComplete="off"
                    value={data.password}
                    maxLength={256}
                    onChange={(event) =>
                      update({ password: event.target.value })
                    }
                  />
                </label>
              )}

              <label className="bs-check">
                <input
                  type="checkbox"
                  checked={data.hidden}
                  onChange={(event) =>
                    update({ hidden: event.target.checked })
                  }
                />

                Hidden network
              </label>

              <p className="bs-warning">
                Anyone with this QR code may read the network
                credentials. Share it only with trusted people.
              </p>
            </>
          )}

          {data.mode === "contact" && (
            <>
              <label>
                Full name

                <input
                  value={data.name}
                  maxLength={150}
                  onChange={(event) =>
                    update({ name: event.target.value })
                  }
                />
              </label>

              <label>
                Phone number

                <input
                  type="tel"
                  value={data.phone}
                  maxLength={50}
                  onChange={(event) =>
                    update({ phone: event.target.value })
                  }
                />
              </label>

              <label>
                Email address

                <input
                  type="email"
                  value={data.contactEmail}
                  maxLength={254}
                  onChange={(event) =>
                    update({ contactEmail: event.target.value })
                  }
                />
              </label>
            </>
          )}

          <div className="bs-two">
            <label>
              QR color

              <input
                type="color"
                value={dark}
                onChange={(event) => {
                  clearOutput();
                  setDark(event.target.value);
                }}
              />
            </label>

            <label>
              Background

              <input
                type="color"
                value={light}
                onChange={(event) => {
                  clearOutput();
                  setLight(event.target.value);
                }}
              />
            </label>
          </div>

          <div className="bs-two">
            <label>
              PNG resolution

              <select
                value={size}
                onChange={(event) => {
                  clearOutput();
                  setSize(Number(event.target.value));
                }}
              >
                <option value="512">512 px</option>
                <option value="1024">1024 px</option>
                <option value="2048">2048 px</option>
              </select>
            </label>

            <label>
              Error correction

              <select
                value={level}
                onChange={(event) => {
                  clearOutput();
                  setLevel(event.target.value as Level);
                }}
              >
                <option value="L">Low</option>
                <option value="M">Medium</option>
                <option value="Q">High</option>
                <option value="H">Maximum</option>
              </select>
            </label>
          </div>

          <button
            type="button"
            className="bs-secondary"
            onClick={reset}
          >
            <RotateCcw size={17} />
            Reset portal
          </button>
        </div>
      </section>

      <section className="bs-panel bs-output">
        <span className="bs-label">02 / QUANTUM PORTAL</span>

        <div className={
          "bs-portal " + (preview ? "bs-portal-active" : "")
        }>
          <div className="bs-ring bs-ring-one" />
          <div className="bs-ring bs-ring-two" />
          <div className="bs-ring bs-ring-three" />

          {preview ? (
            <img
              className="bs-qr"
              src={preview}
              alt="Generated QR code"
            />
          ) : (
            <QrCode
              size={88}
              className="bs-portal-icon"
            />
          )}
        </div>

        <h2 aria-live="polite">
          {busy
            ? "Generating QR code…"
            : preview
              ? "Portal active"
              : "Awaiting your input"}
        </h2>

        {error && (
          <p role="alert" className="bs-error">
            {error}
          </p>
        )}

        {preview && (
          <>
            <p className="bs-muted">
              Contrast ratio: {contrast.ratio.toFixed(1)}:1
            </p>

            {(contrast.ratio < 4.5 || contrast.inverted) && (
              <p className="bs-warning">
                These colors may be difficult to scan.
                Prefer a dark code on a light background.
              </p>
            )}

            <div className="bs-actions">
              <button
                type="button"
                className="bs-primary"
                onClick={downloadPng}
                disabled={busy}
              >
                <Download size={17} />
                PNG
              </button>

              <button
                type="button"
                className="bs-secondary"
                onClick={downloadSvg}
                disabled={busy}
              >
                <Download size={17} />
                SVG
              </button>
            </div>

            <p className="bs-muted">
              Test the code with a phone camera before
              printing or sharing it. This is a static QR code;
              its destination cannot be changed after export.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
