
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type {
  CSSProperties,
} from "react";

import { Link } from "react-router-dom";

import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Calculator,
  Check,
  Code2,
  Crop,
  FileImage,
  Files,
  FileText,
  Grid2X2,
  ImageDown,
  Images,
  LayoutGrid,
  Mail,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  QrCode,
  ReceiptText,
  RefreshCw,
  ScanFace,
  ScanLine,
  Scissors,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TextCursorInput,
  Wrench,
  X,
  Zap,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { tools } from "../data/tools";

import "../styles/solviumStudio.css";

type Category = {
  id: string;
  name: string;
  color: string;
  rgb: string;
  icon: LucideIcon;
};

const categories: Category[] = [
  {
    id: "all",
    name: "All tools",
    color: "#58e6c1",
    rgb: "88,230,193",
    icon: LayoutGrid,
  },
  {
    id: "documents",
    name: "Documents",
    color: "#79aaff",
    rgb: "121,170,255",
    icon: Files,
  },
  {
    id: "images",
    name: "Images",
    color: "#b698ff",
    rgb: "182,152,255",
    icon: Images,
  },
  {
    id: "career",
    name: "Career",
    color: "#5edfc0",
    rgb: "94,223,192",
    icon: BriefcaseBusiness,
  },
  {
    id: "business",
    name: "Business",
    color: "#f1c477",
    rgb: "241,196,119",
    icon: ReceiptText,
  },
  {
    id: "text",
    name: "Text & Code",
    color: "#73dbea",
    rgb: "115,219,234",
    icon: Code2,
  },
];

const toolDesign: Record<
  string,
  {
    title: string;
    icon: LucideIcon;
    keywords: string;
  }
> = {
  "pdf-merger": {
    title: "Merge PDF",
    icon: Files,
    keywords: "join combine multiple files documents",
  },

  "pdf-splitter": {
    title: "Split PDF",
    icon: Scissors,
    keywords: "cut separate extract pages divide",
  },

  "jpg-to-pdf": {
    title: "JPG to PDF",
    icon: FileImage,
    keywords: "images photos pictures png jpeg convert",
  },

  "pdf-organizer": {
    title: "Organize PDF",
    icon: Grid2X2,
    keywords: "reorder rotate remove delete pages",
  },

  "pdf-compressor": {
    title: "Compress PDF",
    icon: Minimize2,
    keywords: "reduce size smaller shrink kb mb",
  },

  "image-compressor": {
    title: "Compress Image",
    icon: ImageDown,
    keywords: "reduce image size kb mb shrink smaller photo",
  },

  "image-resizer": {
    title: "Resize Image",
    icon: Maximize2,
    keywords: "resolution dimensions pixels width height",
  },

  "image-converter": {
    title: "Convert Image",
    icon: RefreshCw,
    keywords: "jpeg png jpg webp change format",
  },

  "image-cropper": {
    title: "Crop Image",
    icon: Crop,
    keywords: "trim cut square instagram social",
  },

  "passport-photo": {
    title: "Passport Photo",
    icon: ScanFace,
    keywords: "identity visa passport id application picture",
  },

  "cv-builder": {
    title: "CV Builder",
    icon: FileText,
    keywords: "make create write resume student curriculum vitae",
  },

  "cv-analyzer": {
    title: "CV Analyzer",
    icon: ScanLine,
    keywords: "check review resume improve score ats",
  },

  "cover-letter": {
    title: "Cover Letter",
    icon: Mail,
    keywords: "job application write professional letter",
  },

  "job-matcher": {
    title: "Job Matcher",
    icon: BriefcaseBusiness,
    keywords: "skills compare keywords vacancy resume description",
  },

  "qr-generator": {
    title: "QR Creator",
    icon: QrCode,
    keywords: "qr code generator wifi url contact barcode",
  },

  "invoice-generator": {
    title: "Invoice & Quote",
    icon: ReceiptText,
    keywords: "receipt quotation make bill payment billing",
  },

  "freelance-calculator": {
    title: "Freelance Pay",
    icon: Calculator,
    keywords: "salary income freelancer fees hourly earnings",
  },

  "word-counter": {
    title: "Word Counter",
    icon: TextCursorInput,
    keywords: "reading characters paragraphs sentences count",
  },

  "text-cleaner": {
    title: "Text Cleaner",
    icon: Sparkles,
    keywords: "remove spaces duplicates lowercase uppercase format",
  },

  "json-formatter": {
    title: "JSON Studio",
    icon: Code2,
    keywords: "json beautify developer validate syntax minify",
  },
};

const toolOrder = Object.keys(toolDesign);

function categoryOf(id: string): Category {
  return (
    categories.find((item) => item.id === id) ??
    categories[0]!
  );
}

function theme(category: Category): CSSProperties {
  return {
    "--sv-color": category.color,
    "--sv-rgb": category.rgb,
  } as CSSProperties;
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9+#]+/g, " ")
    .trim();
}

const library = [...tools]
  .sort((a, b) => {
    const first = toolOrder.indexOf(a.id);
    const second = toolOrder.indexOf(b.id);

    return (
      (first < 0 ? 999 : first) -
      (second < 0 ? 999 : second)
    );
  })
  .map((tool) => {
    const design = toolDesign[tool.id];

    return {
      tool,
      title: design?.title ?? tool.name,
      icon: design?.icon ?? Wrench,
      category: categoryOf(tool.category),
      search: normalize(
        [
          tool.name,
          tool.description,
          tool.category,
          String(tool.keywords),
          design?.title ?? "",
          design?.keywords ?? "",
        ].join(" ")
      ),
    };
  });

const densityKey = "solvium.studio.density.v1";

function initialCompact() {
  try {
    return (
      window.localStorage.getItem(densityKey) !==
      "comfortable"
    );
  } catch {
    return true;
  }
}

function OrbitalCore({
  active,
  choose,
}: {
  active: string;
  choose: (id: string) => void;
}) {
  const [paused, setPaused] = useState(false);

  const [hidden, setHidden] = useState(
    () => document.hidden
  );

  useEffect(() => {
    function visibility() {
      setHidden(document.hidden);
    }

    document.addEventListener(
      "visibilitychange",
      visibility
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        visibility
      );
    };
  }, []);

  const selected = categoryOf(active);

  return (
    <div
      className={
        "sv-instrument" +
        (paused || hidden ? " sv-paused" : "")
      }
      style={theme(selected)}
    >
      <div className="sv-core-art" aria-hidden="true">
        <div className="sv-halo" />

        <div className="sv-outer-dial" />

        <div className="sv-orbit sv-orbit-a">
          <span />
        </div>

        <div className="sv-orbit sv-orbit-b">
          <span />
        </div>

        <div className="sv-orbit sv-orbit-c">
          <span />
        </div>
      </div>

      <button
        className="sv-nucleus"
        type="button"
        aria-label="Show all tools"
        onClick={() => choose("all")}
      >
        <span>Sv</span>
      </button>

      {categories.slice(1).map((entry, index) => {
        const Icon = entry.icon;

        return (
          <button
            key={entry.id}
            className={
              "sv-satellite sv-satellite-" +
              (index + 1)
            }
            style={theme(entry)}
            type="button"
            title={entry.name}
            aria-label={"Show " + entry.name + " tools"}
            aria-pressed={active === entry.id}
            onClick={() => choose(entry.id)}
          >
            <Icon size={16} />
          </button>
        );
      })}

      <button
        className="sv-pause"
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={
          paused ? "Resume animation" : "Pause animation"
        }
        title={
          paused ? "Resume animation" : "Pause animation"
        }
      >
        {paused ? (
          <Play size={14} />
        ) : (
          <Pause size={14} />
        )}
      </button>
    </div>
  );
}

export default function SolviumStudio() {
  const [query, setQuery] = useState("");

  const [category, setCategory] = useState("all");

  const [compact, setCompact] = useState(initialCompact);

  const [favoritesOnly, setFavoritesOnly] =
    useState(false);

  const [favorites, setFavorites] = useState<string[]>(
    () => {
      try {
        const saved = JSON.parse(
          window.localStorage.getItem(
            "solvium.studio.pins.v1"
          ) ?? "[]"
        );

        return Array.isArray(saved)
          ? saved.filter(
              (id): id is string =>
                typeof id === "string" &&
                tools.some((tool) => tool.id === id)
            )
          : [];
      } catch {
        return [];
      }
    }
  );

  const input = useRef<HTMLInputElement>(null);

  const libraryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;

      if (
        target instanceof HTMLElement &&
        (
          target.isContentEditable ||
          target.closest(
            "input, textarea, select, [contenteditable]"
          )
        )
      ) {
        return;
      }

      if (event.key === "/") {
        event.preventDefault();

        input.current?.focus();
        input.current?.select();
      }
    }

    document.addEventListener("keydown", keyboard);

    return () => {
      document.removeEventListener("keydown", keyboard);
    };
  }, []);

  function switchDensity(value: boolean) {
    setCompact(value);

    try {
      window.localStorage.setItem(
        densityKey,
        value ? "compact" : "comfortable"
      );
    } catch {
      // Optional preference storage.
    }
  }

  function toggleFavorite(id: string) {
    const next = favorites.includes(id)
      ? favorites.filter((entry) => entry !== id)
      : [...favorites, id];

    setFavorites(next);

    try {
      window.localStorage.setItem(
        "solvium.studio.pins.v1",
        JSON.stringify(next)
      );
    } catch {
      // Still usable during this visit.
    }
  }

  function chooseCategory(id: string) {
    setCategory(id);
    setFavoritesOnly(false);
  }

  function chooseOrbitalCategory(id: string) {
    setQuery("");
    chooseCategory(id);

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    libraryRef.current?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "nearest",
    });
  }

  function clear() {
    setQuery("");
    setCategory("all");
    setFavoritesOnly(false);
  }

  const filtered = useMemo(() => {
    const terms = normalize(query)
      .split(/\s+/)
      .filter(Boolean);

    return library.filter((entry) => {
      if (
        category !== "all" &&
        entry.tool.category !== category
      ) {
        return false;
      }

      if (
        favoritesOnly &&
        !favorites.includes(entry.tool.id)
      ) {
        return false;
      }

      return terms.every((term) =>
        entry.search.includes(term)
      );
    });
  }, [query, category, favoritesOnly, favorites]);

  const workflows = [
    {
      title: "Prepare documents",
      description: "Resize, convert and combine files.",
      color: "#79aaff",
      steps: [
        ["Resize", "image-resizer"],
        ["Convert", "jpg-to-pdf"],
        ["Merge", "pdf-merger"],
      ],
    },
    {
      title: "Apply for a job",
      description: "Build and review your application.",
      color: "#5edfc0",
      steps: [
        ["Build CV", "cv-builder"],
        ["Review", "cv-analyzer"],
        ["Match", "job-matcher"],
      ],
    },
    {
      title: "Manage freelance work",
      description: "Estimate earnings and bill clients.",
      color: "#f1c477",
      steps: [
        ["Calculate", "freelance-calculator"],
        ["Invoice", "invoice-generator"],
      ],
    },
  ];

  return (
    <div className="sv-studio">
      <div className="sv-inner">
        <section
          className="sv-hero"
          aria-labelledby="sv-main-title"
        >
          <div className="sv-hero-copy">
            <div className="sv-kicker">
              <span />
              THE ELEMENT OF PRODUCTIVITY
            </div>

            <h1 id="sv-main-title">
              Everyday tasks.
              <br />
              <em>Effortlessly solved.</em>
            </h1>

            <p className="sv-intro">
              Create, convert and organize your work
              with free tools that run in your browser.
            </p>

            <div className="sv-search">
              <Search size={20} aria-hidden="true" />

              <input
                ref={input}
                type="search"
                value={query}
                autoComplete="off"
                placeholder="What do you need to solve?"
                aria-label="Search all tools"
                onChange={(event) => {
                  setQuery(event.target.value);
                  setCategory("all");
                  setFavoritesOnly(false);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    clear();
                  }
                }}
              />

              {query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    clear();
                    input.current?.focus();
                  }}
                >
                  <X size={18} />
                </button>
              ) : (
                <kbd>/</kbd>
              )}
            </div>

            <div className="sv-trust">
              <span>
                <Zap size={14} />
                {tools.length} free tools
              </span>

              <span>
                <Check size={14} />
                No sign-up
              </span>

              <span>
                <ShieldCheck size={14} />
                Local processing
              </span>
            </div>
          </div>

          <OrbitalCore
            active={category}
            choose={chooseOrbitalCategory}
          />
        </section>

        <div
          className="sv-library"
          ref={libraryRef}
        >
          <div className="sv-library-head">
            <div className="sv-heading">
              <h2>Tool library</h2>

              <span
                className="sv-result-count"
                aria-live="polite"
              >
                {filtered.length}
              </span>
            </div>

            <div className="sv-density">
              <button
                type="button"
                aria-pressed={compact}
                onClick={() => switchDensity(true)}
              >
                Compact
              </button>

              <button
                type="button"
                aria-pressed={!compact}
                onClick={() => switchDensity(false)}
              >
                Comfort
              </button>
            </div>
          </div>

          <div
            className="sv-tabs"
            role="group"
            aria-label="Filter tool library"
          >
            {categories.map((entry) => {
              const Icon = entry.icon;

              return (
                <button
                  key={entry.id}
                  type="button"
                  style={theme(entry)}
                  aria-pressed={
                    category === entry.id &&
                    !favoritesOnly
                  }
                  onClick={() =>
                    chooseCategory(entry.id)
                  }
                >
                  <Icon size={15} />

                  {entry.name}
                </button>
              );
            })}

            <button
              type="button"
              aria-pressed={favoritesOnly}
              className="sv-pin-filter"
              onClick={() => {
                setCategory("all");
                setFavoritesOnly((value) => !value);
              }}
              style={
                {
                  "--sv-rgb": "241,196,119",
                  "--sv-color": "#f1c477",
                } as CSSProperties
              }
            >
              <Star size={15} />

              Pinned {favorites.length}
            </button>
          </div>

          {filtered.length > 0 ? (
            <div
              className={
                "sv-tool-grid " +
                (compact
                  ? "sv-compact"
                  : "sv-comfortable")
              }
            >
              {filtered.map((entry) => {
                const Icon = entry.icon;

                const pinned = favorites.includes(
                  entry.tool.id
                );

                return (
                  <article
                    key={entry.tool.id}
                    className="sv-app"
                    style={theme(entry.category)}
                    data-tool={entry.tool.id}
                  >
                    <Link
                      to={"/tools/" + entry.tool.id}
                      className="sv-app-link"
                      title={entry.tool.description}
                      aria-label={
                        entry.tool.name +
                        ". " +
                        entry.tool.description
                      }
                    >
                      <span className="sv-app-icon">
                        <Icon
                          size={23}
                          strokeWidth={1.7}
                          aria-hidden="true"
                        />
                      </span>

                      <span className="sv-app-title">
                        {entry.title}
                      </span>

                      {!compact && (
                        <span className="sv-app-description">
                          {entry.tool.description}
                        </span>
                      )}
                    </Link>

                    <button
                      type="button"
                      className="sv-pin"
                      aria-pressed={pinned}
                      aria-label={
                        (pinned ? "Unpin " : "Pin ") +
                        entry.title
                      }
                      title={
                        pinned
                          ? "Remove homepage pin"
                          : "Pin to homepage"
                      }
                      onClick={() =>
                        toggleFavorite(entry.tool.id)
                      }
                    >
                      <Star
                        size={14}
                        fill={
                          pinned
                            ? "currentColor"
                            : "none"
                        }
                      />
                    </button>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="sv-empty">
              {favoritesOnly ? (
                <Star size={30} />
              ) : (
                <Search size={30} />
              )}

              <h3>
                {favoritesOnly
                  ? "No matching pinned tools"
                  : "No matching tools"}
              </h3>

              <p>
                {favoritesOnly
                  ? "Use the star on a tool to pin it here."
                  : "Try a shorter search or another category."}
              </p>

              <button type="button" onClick={clear}>
                Show all tools
              </button>
            </div>
          )}

          <div className="sv-library-bottom">
            <span>
              Pin frequently used tools for quick access.
            </span>

            <Link to="/explore?view=detailed">
              Detailed tool descriptions
              <ArrowUpRight size={15} />
            </Link>
          </div>

          {favorites.length > 0 && (
            <button
              type="button"
              className="sv-clear-pins"
              onClick={() => {
                setFavorites([]);

                try {
                  window.localStorage.removeItem(
                    "solvium.studio.pins.v1"
                  );
                } catch {
                  // Optional storage.
                }
              }}
            >
              Clear homepage pins
            </button>
          )}
        </div>

        <section
          className="sv-workflows"
          aria-labelledby="sv-workflow-heading"
        >
          <div className="sv-workflow-heading">
            <h2 id="sv-workflow-heading">
              Common workflows
            </h2>

            <span>
              Choose a task to get started.
            </span>
          </div>

          <div className="sv-workflow-grid">
            {workflows.map((workflow) => (
              <article
                key={workflow.title}
                className="sv-workflow"
                style={
                  {
                    "--sv-color": workflow.color,
                  } as CSSProperties
                }
              >
                <h3>{workflow.title}</h3>

                <p>{workflow.description}</p>

                <div className="sv-workflow-steps">
                  {workflow.steps.map(
                    ([label, id], index) => (
                      <span key={id}>
                        {index > 0 && (
                          <ArrowRight
                            size={13}
                            aria-hidden="true"
                          />
                        )}

                        <Link to={"/tools/" + id}>
                          {label}
                        </Link>
                      </span>
                    )
                  )}
                </div>
              </article>
            ))}
          </div>

          <p className="sv-workflow-note">
            Open each step as needed. Files are not
            automatically transferred between tools.
          </p>
        </section>
      </div>
    </div>
  );
}
