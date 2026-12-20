
import {
  useEffect,
  useId,
  useRef,
  useState
} from "react";

import type {
  DragEvent,
  PointerEvent
} from "react";

import {
  UploadCloud,
  ShieldCheck,
  MousePointer2,
  Zap,
  Goal,
  CircleDot,
  ArrowUpRight
} from "lucide-react";

import "./uploadArena.css";

type ArenaMode =
  | "football"
  | "cricket"
  | "quick";

interface UploadArenaProps {
  busy: boolean;
  dragging: boolean;
  onBrowse: () => void;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
  onDraggingChange: (value: boolean) => void;
  fileLabel?: string;
  formats?: string;
}

const STORAGE_KEY = "solvium.preferred-upload-arena";

function getPreferredArena(): ArenaMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (
      saved === "football" ||
      saved === "cricket" ||
      saved === "quick"
    ) {
      return saved;
    }
  } catch {
    // Storage is optional.
  }

  return "football";
}

function Football() {
  return (
    <svg
      viewBox="0 0 100 100"
      className="sv-ball-art"
      aria-hidden="true"
    >
      <circle
        cx="50"
        cy="50"
        r="46"
        fill="#f5f7fc"
        stroke="#cbd5e5"
        strokeWidth="2.5"
      />

      <path
        d="M50 30 L68 43 L61 64 L39 64 L32 43 Z"
        fill="#142137"
      />

      <path
        d="M50 5 L64 12 L59 22 L41 22 L36 12 Z"
        fill="#142137"
      />

      <path
        d="M8 32 L22 24 L29 37 L20 53 L5 49 Z"
        fill="#142137"
      />

      <path
        d="M92 32 L78 24 L71 37 L80 53 L95 49 Z"
        fill="#142137"
      />

      <path
        d="M15 72 L27 66 L40 78 L36 91 L24 85 Z"
        fill="#142137"
      />

      <path
        d="M85 72 L73 66 L60 78 L64 91 L76 85 Z"
        fill="#142137"
      />

      <g
        stroke="#25364d"
        strokeWidth="2.8"
        fill="none"
      >
        <path d="M50 30 L50 22" />

        <path d="M32 43 L25 40" />

        <path d="M68 43 L75 40" />

        <path d="M39 64 L30 72" />

        <path d="M61 64 L70 72" />

        <path d="M20 53 L27 66" />

        <path d="M80 53 L73 66" />

        <path d="M41 22 L22 24" />

        <path d="M59 22 L78 24" />

        <path d="M40 78 L60 78" />
      </g>

      <path
        d="M13 48 C18 14 50 6 70 17"
        fill="none"
        stroke="white"
        strokeWidth="5"
        strokeLinecap="round"
        opacity=".46"
      />

      <path
        d="M10 65 Q50 110 90 65 Q78 96 50 96 Q22 96 10 65"
        fill="#213354"
        opacity=".16"
      />
    </svg>
  );
}

function CricketBall() {
  return (
    <svg
      viewBox="0 0 100 100"
      className="sv-ball-art"
      aria-hidden="true"
    >
      <circle
        cx="50"
        cy="50"
        r="46"
        fill="#b81e36"
      />

      <path
        d="M15 64 Q4 28 40 8 Q77 1 91 37 Q59 18 15 64Z"
        fill="#ee4051"
      />

      <path
        d="M12 65 Q49 103 88 62 Q79 92 50 96 Q23 94 12 65Z"
        fill="#650d21"
        opacity=".75"
      />

      <g
        transform="rotate(-30 50 50)"
        strokeLinecap="round"
        fill="none"
      >
        <path
          d="M50 5 Q58 50 50 95"
          stroke="#f3d7b0"
          strokeWidth="5"
        />

        <path
          d="M43 7 Q51 50 43 93"
          stroke="#ffe8c9"
          strokeWidth="2.8"
          strokeDasharray="3 4"
        />

        <path
          d="M57 7 Q65 50 57 93"
          stroke="#ffe8c9"
          strokeWidth="2.8"
          strokeDasharray="3 4"
        />
      </g>

      <ellipse
        cx="29"
        cy="25"
        rx="12"
        ry="7"
        transform="rotate(-35 29 25)"
        fill="#fff"
        opacity=".22"
      />

      <circle
        cx="50"
        cy="50"
        r="46"
        stroke="#ff8991"
        strokeWidth="1.5"
        fill="none"
        opacity=".45"
      />
    </svg>
  );
}

function Stadium({
  cricket,
  shooting
}: {
  cricket: boolean;
  shooting: boolean;
}) {
  const uid = useId().replace(/:/g, "");

  const gradientId = "pitch-" + uid;
  const skyId = "sky-" + uid;
  const sandId = "sand-" + uid;
  const lightId = "light-" + uid;
  const netId = "net-" + uid;

  return (
    <svg
      viewBox="0 0 900 420"
      preserveAspectRatio="xMidYMid meet"
      className="sv-stadium-art"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={skyId}
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop stopColor="#101433" />

          <stop offset="1" stopColor="#253769" />
        </linearGradient>

        <linearGradient
          id={gradientId}
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop stopColor="#177457" />

          <stop offset=".5" stopColor="#11694e" />

          <stop offset="1" stopColor="#0a4339" />
        </linearGradient>

        <linearGradient
          id={sandId}
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop stopColor="#b68c55" />

          <stop offset=".5" stopColor="#d1ad70" />

          <stop offset="1" stopColor="#9c7147" />
        </linearGradient>

        <linearGradient
          id={lightId}
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop stopColor="#e4f9ff" stopOpacity=".22" />

          <stop
            offset="1"
            stopColor="#b6e6ff"
            stopOpacity="0"
          />
        </linearGradient>

        <pattern
          id={netId}
          width="13"
          height="11"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 13 0 L 0 0 0 11"
            stroke="#d3e9ff"
            strokeOpacity=".52"
            strokeWidth="1"
            fill="none"
          />
        </pattern>
      </defs>

      {/* Night sky */}

      <rect
        width="900"
        height="420"
        fill={"url(#" + skyId + ")"}
      />

      {Array.from({ length: 37 }, (_, index) => (
        <circle
          key={"star-" + index}
          cx={18 + (index * 73) % 865}
          cy={7 + (index * 37) % 84}
          r={index % 5 === 0 ? 1.5 : .8}
          fill="#f2f7ff"
          opacity={index % 3 === 0 ? .65 : .28}
        />
      ))}

      {/* Stadium roof */}

      <path
        d="M0 63 Q450 125 900 63 L900 159 L0 159Z"
        fill="#111c38"
      />

      <path
        d="M0 61 Q450 123 900 61"
        stroke="#6477ac"
        strokeWidth="4"
        fill="none"
        opacity=".55"
      />

      {/* Crowd */}

      {Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 80 }, (_, column) => {
          const x = 4 + column * 11.3;

          const bend =
            Math.sin((x / 900) * Math.PI) * 26;

          const colors = [
            "#8b93d9",
            "#54c6d1",
            "#edf2ff",
            "#b291e5",
            "#e3b57b",
            "#627da8"
          ];

          return (
            <circle
              key={"crowd-" + row + "-" + column}
              cx={x + (row % 2) * 4}
              cy={74 + row * 10 + bend}
              r={2.2}
              fill={
                colors[
                  (column * 7 + row * 13) %
                  colors.length
                ]
              }
              opacity={.35 + (column % 3) * .15}
            />
          );
        })
      )}

      {/* Stadium advertising boards */}

      <rect
        x="0"
        y="143"
        width="900"
        height="25"
        fill="#101d38"
      />

      <rect
        x="0"
        y="144"
        width="900"
        height="2"
        fill="#66dcee"
        opacity=".55"
      />

      {[80, 230, 670, 820].map(x => (
        <text
          key={x}
          x={x}
          y="160"
          fill="#a0b6df"
          textAnchor="middle"
          fontSize="10"
          letterSpacing="2.8"
          fontWeight="700"
        >
          SOLVIUM
        </text>
      ))}

      {/* Field */}

      <path
        d="M0 168 H900 V420 H0Z"
        fill={"url(#" + gradientId + ")"}
      />

      {Array.from({ length: 8 }, (_, index) => (
        <path
          key={"grass-" + index}
          d={
            "M" + index * 112.5 +
            " 168 L" + (index + 1) * 112.5 +
            " 168 L" + ((index + 1) * 146 - 134) +
            " 420 L" + (index * 146 - 134) +
            " 420Z"
          }
          fill={index % 2 ? "#82dcaa" : "#082e28"}
          opacity=".045"
        />
      ))}

      {/* Floodlight towers */}

      {[85, 815].map((x, index) => (
        <g key={"light-" + index}>
          <path
            d={
              "M" + x + " 43 V140"
            }
            stroke="#64789a"
            strokeWidth="5"
          />

          <rect
            x={x - 42}
            y="22"
            width="84"
            height="32"
            rx="5"
            fill="#344665"
            stroke="#7e96bd"
          />

          {Array.from({ length: 10 }, (_, lamp) => (
            <rect
              key={lamp}
              x={x - 34 + (lamp % 5) * 15}
              y={27 + Math.floor(lamp / 5) * 12}
              width="10"
              height="8"
              rx="2"
              fill="#e1f6ff"
            />
          ))}

          <path
            d={
              "M" + (x - 35) + " 49 " +
              "L" + (x + 35) + " 49 " +
              "L" + (x + 230) + " 280 " +
              "L" + (x - 230) + " 280Z"
            }
            fill={"url(#" + lightId + ")"}
          />
        </g>
      ))}

      {/* Main scoreboard */}

      <rect
        x="345"
        y="17"
        width="210"
        height="45"
        rx="9"
        fill="#0b142c"
        stroke="#5684aa"
        strokeWidth="1.5"
      />

      <circle
        cx="365"
        cy="39"
        r="4"
        fill="#5df4be"
      />

      <text
        x="457"
        y="44"
        textAnchor="middle"
        fill="#e8f4ff"
        fontSize="15"
        letterSpacing="3"
        fontWeight="700"
      >
        {shooting
          ? cricket
            ? "WICKET!"
            : "GOAL!"
          : "SOLVIUM"}
      </text>

      {!cricket && (
        <>
          {/* Football penalty area */}

          <path
            d="M253 169 L170 310 H730 L647 169"
            fill="none"
            stroke="#ddfff3"
            strokeWidth="2"
            opacity=".65"
          />

          <path
            d="M337 169 L306 221 H594 L563 169"
            fill="none"
            stroke="#ddfff3"
            strokeWidth="2"
            opacity=".65"
          />

          <path
            d="M365 310 C390 355 510 355 535 310"
            fill="none"
            stroke="#ddfff3"
            strokeWidth="2"
            opacity=".55"
          />

          <ellipse
            cx="450"
            cy="280"
            rx="5"
            ry="3.5"
            fill="#e5fff8"
            opacity=".85"
          />

          {/* Goal shadow */}

          <ellipse
            cx="450"
            cy="180"
            rx="147"
            ry="14"
            fill="#061c20"
            opacity=".29"
          />

          {/* Goal depth */}

          <path
            d="M324 176 L348 148 L348 82 L324 100Z"
            fill={"url(#" + netId + ")"}
            stroke="#a6c9df"
            opacity=".7"
          />

          <path
            d="M576 176 L552 148 L552 82 L576 100Z"
            fill={"url(#" + netId + ")"}
            stroke="#a6c9df"
            opacity=".7"
          />

          <path
            d="M324 100 L348 82 H552 L576 100Z"
            fill={"url(#" + netId + ")"}
            stroke="#c8deec"
            opacity=".6"
          />

          {/* Goal net */}

          <g className={shooting ? "sv-net-hit" : ""}>
            <rect
              x="324"
              y="100"
              width="252"
              height="76"
              fill="#0e4053"
              opacity=".32"
            />

            <rect
              x="324"
              y="100"
              width="252"
              height="76"
              fill={"url(#" + netId + ")"}
            />
          </g>

          {/* Goal frame */}

          <path
            d="M324 177 V100 H576 V177"
            fill="none"
            stroke="#94aebf"
            strokeWidth="10"
            strokeLinejoin="round"
          />

          <path
            d="M324 177 V100 H576 V177"
            fill="none"
            stroke="#f1f8ff"
            strokeWidth="6"
            strokeLinejoin="round"
          />

          <rect
            x="420"
            y="121"
            width="60"
            height="26"
            rx="6"
            fill="#11283e"
            opacity=".82"
          />

          <text
            x="450"
            y="138"
            textAnchor="middle"
            fill="#ccf9ff"
            fontSize="10"
            fontWeight="700"
            letterSpacing="1.8"
          >
            GOAL
          </text>
        </>
      )}

      {cricket && (
        <>
          {/* Cricket ground markings */}

          <ellipse
            cx="450"
            cy="292"
            rx="365"
            ry="107"
            stroke="#c8f8df"
            strokeWidth="2"
            strokeDasharray="12 11"
            fill="none"
            opacity=".5"
          />

          {/* Cricket pitch */}

          <path
            d="M383 157 H517 L604 420 H296Z"
            fill={"url(#" + sandId + ")"}
            stroke="#d9bd8b"
            strokeWidth="2"
          />

          {Array.from({ length: 38 }, (_, index) => (
            <circle
              key={"sand-" + index}
              cx={394 + (index * 31) % 112}
              cy={171 + (index * 47) % 232}
              r={1.2}
              fill="#6d5139"
              opacity=".2"
            />
          ))}

          {/* Bowling crease */}

          <path
            d="M374 182 H526 M354 222 H546 M315 369 H585"
            stroke="#fff3d9"
            strokeWidth="3"
            fill="none"
            opacity=".9"
          />

          <path
            d="M394 172 L382 224 M506 172 L518 224"
            stroke="#fff3d9"
            strokeWidth="2.5"
            fill="none"
          />

          <ellipse
            cx="450"
            cy="183"
            rx="55"
            ry="8"
            fill="#583c27"
            opacity=".3"
          />

          {/* Stumps */}

          {[428, 450, 472].map((x, index) => (
            <g
              key={"stump-" + x}
              className={
                shooting && index === 1
                  ? "sv-stump-hit"
                  : ""
              }
            >
              <rect
                x={x - 5}
                y="107"
                width="10"
                height="76"
                rx="4"
                fill="#f1d292"
              />

              <rect
                x={x - 4}
                y="108"
                width="3"
                height="73"
                rx="1.5"
                fill="#fff3cb"
              />

              <path
                d={
                  "M" + (x - 5) +
                  " 135 H" + (x + 5)
                }
                stroke="#ae653d"
                strokeWidth="4"
              />
            </g>
          ))}

          {/* Animated bails */}

          <g className={shooting ? "sv-bail-left" : ""}>
            <rect
              x="424"
              y="101"
              width="29"
              height="7"
              rx="3"
              fill="#fff0c1"
            />
          </g>

          <g className={shooting ? "sv-bail-right" : ""}>
            <rect
              x="447"
              y="101"
              width="29"
              height="7"
              rx="3"
              fill="#fff0c1"
            />
          </g>
        </>
      )}

      {/* Aiming line */}

      <path
        d={
          cricket
            ? "M450 313 Q423 247 450 192"
            : "M450 313 Q474 238 450 183"
        }
        fill="none"
        stroke="#d7fff3"
        strokeWidth="3"
        strokeDasharray="7 10"
        opacity=".7"
        className="sv-aim-line"
      />

      <path
        d="M440 198 L450 185 L460 198"
        stroke="#edfff8"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity=".8"
      />

      {/* Ball landing shadow */}

      <ellipse
        cx="450"
        cy="371"
        rx="47"
        ry="10"
        fill="#051f20"
        opacity=".4"
      />

      {/* Celebration particles */}

      {shooting &&
        Array.from({ length: 14 }, (_, index) => (
          <circle
            key={"celebration-" + index}
            cx={365 + (index * 37) % 175}
            cy={104 + (index * 23) % 77}
            r={3 + index % 3}
            fill={
              ["#88f6d7", "#ffeaa4", "#7edfff"][
                index % 3
              ]
            }
            className="sv-celebration"
            style={{
              animationDelay:
                220 + index * 12 + "ms"
            }}
          />
        ))}
    </svg>
  );
}

export default function UploadArena({
  busy,
  dragging,
  onBrowse,
  onDrop,
  onDraggingChange,
  fileLabel = "image",
  formats = "JPG, PNG or WebP · Up to 20 MB"
}: UploadArenaProps) {
  const [mode, setMode] =
    useState<ArenaMode>(getPreferredArena);

  const [shooting, setShooting] =
    useState(false);

  const [offset, setOffset] =
    useState({ x: 0, y: 0 });

  const [aiming, setAiming] =
    useState(false);

  const timer = useRef<number | null>(null);

  const dragStart = useRef<{
    x: number;
    y: number;
  } | null>(null);

  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // The arena still works without storage.
    }
  }, [mode]);

  useEffect(() => {
    return () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }
    };
  }, []);

  function changeMode(next: ArenaMode) {
    setMode(next);
    setShooting(false);
    setAiming(false);

    dragStart.current = null;

    setOffset({ x: 0, y: 0 });

    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }

  function chooseFile() {
    if (busy) return;

    setOffset({ x: 0, y: 0 });
    setAiming(false);

    if (mode !== "quick") {
      setShooting(true);

      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }

      timer.current = window.setTimeout(() => {
        setShooting(false);
        timer.current = null;
      }, 950);
    }

    /*
      Open the picker during the user gesture.
      Do not delay it with an animation timeout.
    */

    onBrowse();
  }

  function beginAim(
    event: PointerEvent<HTMLButtonElement>
  ) {
    if (
      busy ||
      !event.isPrimary ||
      event.button !== 0
    ) {
      return;
    }

    dragStart.current = {
      x: event.clientX,
      y: event.clientY
    };

    event.currentTarget.setPointerCapture(
      event.pointerId
    );

    setAiming(true);
  }

  function moveAim(
    event: PointerEvent<HTMLButtonElement>
  ) {
    if (!dragStart.current || busy) return;

    const horizontal =
      event.clientX - dragStart.current.x;

    const vertical =
      event.clientY - dragStart.current.y;

    setOffset({
      x: Math.max(-80, Math.min(80, horizontal)),
      y: Math.max(-95, Math.min(12, vertical))
    });
  }

  function finishAim() {
    dragStart.current = null;

    setAiming(false);
    setOffset({ x: 0, y: 0 });
  }

  const cricket = mode === "cricket";

  const modeOptions = [
    {
      id: "football" as const,
      name: "Football",
      icon: Goal
    },
    {
      id: "cricket" as const,
      name: "Cricket",
      icon: CircleDot
    },
    {
      id: "quick" as const,
      name: "Quick upload",
      icon: Zap
    }
  ];

  return (
    <section className="sv-upload-arena">
      <div className="sv-arena-header">
        <div>
          <div className="sv-arena-kicker">
            SOLVIUM INTERACTIVE
          </div>

          <h2>Upload Arena</h2>
        </div>

        <div className="sv-arena-private">
          <ShieldCheck size={16} />

          Local processing
        </div>
      </div>

      <div
        className="sv-arena-modes"
        role="group"
        aria-label="Choose upload experience"
      >
        {modeOptions.map(item => {
          const Icon = item.icon;

          return (
            <button
              type="button"
              key={item.id}
              disabled={busy}
              aria-pressed={mode === item.id}
              className={
                mode === item.id
                  ? "sv-mode sv-mode-active"
                  : "sv-mode"
              }
              onClick={() => changeMode(item.id)}
            >
              <Icon size={18} />

              {item.name}
            </button>
          );
        })}
      </div>

      <div
        className={
          dragging
            ? "sv-drop-area sv-drop-active"
            : "sv-drop-area"
        }
        onDragEnter={event => {
          event.preventDefault();
          onDraggingChange(true);
        }}
        onDragOver={event => {
          event.preventDefault();
          onDraggingChange(true);
        }}
        onDragLeave={event => {
          const next = event.relatedTarget;

          if (
            next instanceof Node &&
            event.currentTarget.contains(next)
          ) {
            return;
          }

          onDraggingChange(false);
        }}
        onDrop={onDrop}
      >
        {mode !== "quick" ? (
          <>
            <div
              className={
                cricket
                  ? "sv-arena-field sv-cricket-field"
                  : "sv-arena-field"
              }
            >
              <Stadium
                cricket={cricket}
                shooting={shooting}
              />

              <button
                type="button"
                ref={buttonRef}
                className={
                  "sv-arena-ball" +
                  (aiming ? " sv-aiming" : "") +
                  (shooting ? " sv-shooting" : "") +
                  (cricket ? " sv-cricket-ball" : "")
                }
                aria-label={
                  cricket
                    ? "Bowl the ball to choose a " + fileLabel
                    : "Shoot the ball to choose a " + fileLabel
                }
                disabled={busy}
                onPointerDown={beginAim}
                onPointerMove={moveAim}
                onPointerUp={finishAim}
                onPointerCancel={finishAim}
                onLostPointerCapture={finishAim}
                onClick={chooseFile}
              >
                <span
                  className="sv-ball-position"
                  style={{
                    transform:
                      "translate(" +
                      offset.x + "px, " +
                      offset.y + "px)"
                  }}
                >
                  {cricket
                    ? <CricketBall />
                    : <Football />}
                </span>
              </button>

              {dragging && (
                <div className="sv-drop-overlay">
                  <UploadCloud size={42} />

                  <strong>Release to upload</strong>
                </div>
              )}
            </div>

            <div className="sv-arena-instruction">
              <div className="sv-action-symbol">
                <MousePointer2 size={21} />
              </div>

              <div>
                <h3>
                  {busy
                    ? "Reading your file…"
                    : cricket
                      ? "Bowl to upload"
                      : "Shoot to upload"}
                </h3>

                <p>
                  {cricket
                    ? "Tap or drag the cricket ball toward the wickets."
                    : "Tap or drag the football toward the goal."}
                </p>
              </div>

              <button
                type="button"
                className="sv-arena-play"
                disabled={busy}
                onClick={chooseFile}
              >
                {cricket ? "Bowl" : "Shoot"}

                <ArrowUpRight size={17} />
              </button>
            </div>
          </>
        ) : (
          <div className="sv-quick-upload">
            <button
              type="button"
              className="sv-quick-core"
              onClick={onBrowse}
              disabled={busy}
              aria-label={"Choose a " + fileLabel}
            >
              <UploadCloud size={38} />
            </button>

            <h3>
              {busy
                ? "Reading your file…"
                : "Drop your " + fileLabel + " here"}
            </h3>

            <p>Fast, familiar and straightforward.</p>
          </div>
        )}

        <div className="sv-arena-bottom">
          <div>
            <strong>
              Prefer a regular upload?
            </strong>

            <p>
              Drag and drop your {fileLabel} anywhere
              in the arena.
            </p>
          </div>

          <button
            type="button"
            className="button primary sv-arena-browse"
            disabled={busy}
            onClick={onBrowse}
          >
            <UploadCloud size={18} />

            Browse Files
          </button>
        </div>
      </div>

      <div className="sv-arena-formats">
        <span>{formats}</span>

        <span>Gameplay is optional</span>
      </div>
    </section>
  );
}
