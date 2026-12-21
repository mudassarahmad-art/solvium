
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
} from "react";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BriefcaseBusiness,
  Calculator,
  Code2,
  Command,
  CornerDownLeft,
  Crop,
  FileImage,
  Files,
  FileText,
  Grid2X2,
  House,
  ImageDown,
  Info,
  LayoutGrid,
  Mail,
  Maximize2,
  Minimize2,
  QrCode,
  ReceiptText,
  RefreshCw,
  ScanFace,
  ScanLine,
  Scissors,
  Search,
  Sparkles,
  Star,
  Target,
  TextCursorInput,
  Wrench,
  X,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import { tools } from "../../data/tools";

import "../../styles/professionalInterface.css";

type Entry = {
  id: string;
  title: string;
  description: string;
  category: string;
  color: string;
  path: string;
  icon: LucideIcon;
  searchable: string;
  isTool: boolean;
};

const icons: Record<string, LucideIcon> = {
  "pdf-merger": Files,
  "pdf-splitter": Scissors,
  "jpg-to-pdf": FileImage,
  "pdf-organizer": Grid2X2,
  "pdf-compressor": Minimize2,

  "image-compressor": ImageDown,
  "image-resizer": Maximize2,
  "image-converter": RefreshCw,
  "image-cropper": Crop,
  "passport-photo": ScanFace,

  "cv-builder": FileText,
  "cv-analyzer": ScanLine,
  "cover-letter": Mail,
  "job-matcher": BriefcaseBusiness,

  "qr-generator": QrCode,
  "invoice-generator": ReceiptText,
  "freelance-calculator": Calculator,

  "word-counter": TextCursorInput,
  "text-cleaner": Sparkles,
  "json-formatter": Code2,
};

const aliases: Record<string, string> = {
  "pdf-merger":
    "join combine multiple files append documents together",

  "pdf-splitter":
    "separate cut divide extract individual pages",

  "jpg-to-pdf":
    "picture image photo jpeg png convert document",

  "pdf-organizer":
    "rotate rearrange reorder remove delete move pages",

  "pdf-compressor":
    "reduce shrink smaller size kb mb",

  "image-compressor":
    "reduce image size shrink small photo kb mb quality",

  "image-resizer":
    "change dimensions pixels resolution width height",

  "image-converter":
    "change format jpeg jpg png webp",

  "image-cropper":
    "cut trim aspect ratio square social instagram",

  "passport-photo":
    "visa identity passport application id picture",

  "cv-builder":
    "make create write build resume curriculum vitae student graduate",

  "cv-analyzer":
    "check analyse review resume improve score ats",

  "cover-letter":
    "job application motivation write letter employer",

  "job-matcher":
    "compare job description resume keywords skills vacancy",

  "qr-generator":
    "qr code wifi contact email website url",

  "invoice-generator":
    "receipt quotation quote billing make bill price customer",

  "freelance-calculator":
    "salary income earnings fees hourly profit exchange rate",

  "word-counter":
    "count letters words characters sentences reading time",

  "text-cleaner":
    "remove spaces duplicate format uppercase lowercase",

  "json-formatter":
    "developer code syntax validate pretty minify beautify",
};

const categories: Record<
  string,
  { label: string; color: string }
> = {
  documents: {
    label: "Documents",
    color: "#83acff",
  },

  images: {
    label: "Images",
    color: "#bd9aff",
  },

  career: {
    label: "Career",
    color: "#63e4c4",
  },

  business: {
    label: "Business",
    color: "#f2c279",
  },

  text: {
    label: "Text & Code",
    color: "#7dddea",
  },
};

function normalize(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9+#]+/g, " ")
    .trim();
}

const navigation: Entry[] = [
  {
    id: "nav-home",
    title: "Home",
    description: "Discover Solvium",
    category: "Navigation",
    color: "#76e8cb",
    icon: House,
    path: "/",
    searchable: "home homepage start cinematic introduction",
    isTool: false,
  },
  {
    id: "nav-explore",
    title: "Explore all tools",
    description: "Open the complete tool library",
    category: "Navigation",
    color: "#76e8cb",
    icon: LayoutGrid,
    path: "/explore",
    searchable: "explore dashboard tools all library applications",
    isTool: false,
  },
  {
    id: "nav-space",
    title: "My Space",
    description: "Your personal workspace",
    category: "Navigation",
    color: "#f2c279",
    icon: Star,
    path: "/my-space",
    searchable: "my space favorites favourites personal workspace history",
    isTool: false,
  },
  {
    id: "nav-missions",
    title: "Missions",
    description: "View your challenges and achievements",
    category: "Navigation",
    color: "#bd9aff",
    icon: Target,
    path: "/missions",
    searchable: "missions rewards achievements challenge badges xp",
    isTool: false,
  },
  {
    id: "nav-about",
    title: "About Solvium",
    description: "Learn about the platform",
    category: "Navigation",
    color: "#83acff",
    icon: Info,
    path: "/about",
    searchable: "about information platform solvium",
    isTool: false,
  },
];

let cachedTools: Entry[] | null = null;

function getEntries() {
  if (cachedTools) {
    return cachedTools;
  }

  cachedTools = tools.map((tool) => {
    const category = categories[tool.category];

    return {
      id: tool.id,
      title: tool.name,
      description: tool.description,

      category:
        category?.label ?? tool.category,

      color:
        category?.color ?? "#76e8cb",

      icon: icons[tool.id] ?? Wrench,

      path: "/tools/" + tool.id,

      searchable: normalize(
        [
          tool.name,
          tool.description,
          tool.category,
          String(tool.keywords),
          aliases[tool.id] ?? "",
        ].join(" ")
      ),

      isTool: true,
    };
  });

  return cachedTools;
}

function searchEntries(
  query: string,
  recent: string[]
) {
  const entries = getEntries();

  const text = normalize(query);

  if (!text) {
    const recentEntries = recent
      .map((id) =>
        entries.find((entry) => entry.id === id)
      )
      .filter(
        (entry): entry is Entry =>
          entry !== undefined
      );

    const remaining = entries.filter(
      (entry) => !recent.includes(entry.id)
    );

    return [
      ...recentEntries,
      ...navigation,
      ...remaining,
    ];
  }

  const terms = text
    .split(/\s+/)
    .filter(Boolean);

  return [...entries, ...navigation]
    .filter((entry) =>
      terms.every((term) =>
        entry.searchable.includes(term)
      )
    )
    .map((entry) => {
      const title = normalize(entry.title);

      let score = 0;

      if (title === text) {
        score += 100;
      }

      if (title.startsWith(text)) {
        score += 40;
      }

      if (title.includes(text)) {
        score += 20;
      }

      for (const term of terms) {
        if (title.includes(term)) {
          score += 8;
        }
      }

      if (recent.includes(entry.id)) {
        score += 2;
      }

      return { entry, score };
    })
    .sort((a, b) => b.score - a.score)
    .map(({ entry }) => entry);
}

export default function CommandPalette() {
  const navigate = useNavigate();

  const location = useLocation();

  const dialog = useRef<HTMLDialogElement>(null);

  const input = useRef<HTMLInputElement>(null);

  const trigger = useRef<HTMLButtonElement>(null);

  const previousFocus = useRef<HTMLElement | null>(
    null
  );

  const [open, setOpen] = useState(false);

  const [query, setQuery] = useState("");

  const [selected, setSelected] = useState(0);

  const [recent, setRecent] = useState<string[]>(
    []
  );

  const listId = useId();

  const titleId = useId();

  useEffect(() => {
    const match =
      /^\/tools\/([^/]+)\/?$/.exec(
        location.pathname
      );

    const id = match?.[1];

    if (
      id &&
      tools.some((tool) => tool.id === id)
    ) {
      setRecent((old) => [
        id,
        ...old.filter((value) => value !== id),
      ].slice(0, 5));
    }
  }, [location.pathname]);

  const entries = useMemo(
    () =>
      open
        ? searchEntries(query, recent)
        : [],
    [open, query, recent]
  );

  const activeIndex = Math.min(
    selected,
    Math.max(0, entries.length - 1)
  );

  function show() {
    if (
      document.querySelector("dialog[open]") &&
      !dialog.current?.open
    ) {
      return;
    }

    previousFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : trigger.current;

    setQuery("");
    setSelected(0);
    setOpen(true);
  }

  function close() {
    setOpen(false);
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.isComposing
      ) {
        return;
      }

      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();

        if (event.repeat) {
          return;
        }

        if (dialog.current?.open) {
          setOpen(false);
        } else {
          show();
        }
      }
    }

    document.addEventListener(
      "keydown",
      shortcut
    );

    return () => {
      document.removeEventListener(
        "keydown",
        shortcut
      );
    };
  }, []);

  useEffect(() => {
    const element = dialog.current;

    if (!element) {
      return;
    }

    if (open) {
      if (!element.open) {
        element.showModal();
      }

      input.current?.focus();

      const previousOverflow =
        document.body.style.overflow;

      document.body.style.overflow = "hidden";

      return () => {
        document.body.style.overflow =
          previousOverflow;

        if (element.open) {
          element.close();
        }
      };
    }

    if (element.open) {
      element.close();
    }

    if (
      previousFocus.current &&
      previousFocus.current.isConnected
    ) {
      previousFocus.current.focus({
        preventScroll: true,
      });

      previousFocus.current = null;
    }
  }, [open]);

  useEffect(() => {
    if (!open || entries.length === 0) {
      return;
    }

    const node = document.getElementById(
      listId + "-" + activeIndex
    );

    node?.scrollIntoView({
      block: "nearest",
    });
  }, [activeIndex, entries, listId, open]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  function choose(entry: Entry) {
    const destination =
      location.pathname + location.search;

    if (entry.path === destination) {
      close();
      return;
    }

    if (
      location.pathname.startsWith("/tools/") &&
      !window.confirm(
        "Leave this tool? Unsaved work may be lost. " +
        "Download or save anything you need before continuing."
      )
    ) {
      return;
    }

    previousFocus.current = null;

    close();

    navigate(entry.path);
  }

  function keyboard(
    event: ReactKeyboardEvent<HTMLInputElement>
  ) {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();

      if (entries.length) {
        setSelected(
          (activeIndex + 1) % entries.length
        );
      }
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      if (entries.length) {
        setSelected(
          (activeIndex - 1 + entries.length) %
            entries.length
        );
      }
    }

    if (event.key === "Enter") {
      event.preventDefault();

      const entry = entries[activeIndex];

      if (entry) {
        choose(entry);
      }
    }

    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="sp-launch"
        aria-label="Search tools and pages"
        aria-keyshortcuts="Control+K Meta+K"
        title="Search Solvium — Ctrl + K"
        onClick={show}
      >
        <Search size={18} />

        <span>Quick find</span>

        <kbd>
          <Command size={11} />
          K
        </kbd>
      </button>

      <dialog
        ref={dialog}
        className="sp-dialog"
        aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            const rect =
              event.currentTarget.getBoundingClientRect();

            if (
              event.clientX < rect.left ||
              event.clientX > rect.right ||
              event.clientY < rect.top ||
              event.clientY > rect.bottom
            ) {
              close();
            }
          }
        }}
      >
        <div className="sp-panel">
          <h2 id={titleId} className="sp-sr">
            Search Solvium
          </h2>

          <div className="sp-search">
            <Search
              size={22}
              aria-hidden="true"
            />

            <input
              ref={input}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSelected(0);
              }}
              onKeyDown={keyboard}
              placeholder="Search tools and pages..."
              role="combobox"
              aria-label="Search"
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={listId}
              aria-activedescendant={
                entries.length
                  ? listId + "-" + activeIndex
                  : undefined
              }
              autoComplete="off"
              spellCheck={false}
            />

            <button
              type="button"
              className="sp-close"
              onClick={close}
              aria-label="Close command palette"
            >
              <X size={18} />
            </button>
          </div>

          <div
            className="sp-caption"
            aria-live="polite"
          >
            {query ? (
              <span>
                {entries.length} matching
                {entries.length === 1
                  ? " result"
                  : " results"}
              </span>
            ) : (
              <span>
                {recent.length
                  ? "Recently opened and all destinations"
                  : "Quick navigation and all tools"}
              </span>
            )}

            <span>{tools.length} tools</span>
          </div>

          <div
            className="sp-results"
            role="listbox"
            id={listId}
            aria-label="Search results"
          >
            {entries.map((entry, index) => {
              const Icon = entry.icon;

              const active = index === activeIndex;

              return (
                <div
                  role="option"
                  id={listId + "-" + index}
                  key={entry.id}
                  aria-selected={active}
                  className={
                    "sp-entry" +
                    (active ? " sp-selected" : "")
                  }
                  style={
                    {
                      "--sp-accent": entry.color,
                    } as CSSProperties
                  }
                  onClick={() => choose(entry)}
                >
                  <span className="sp-entry-icon">
                    <Icon
                      size={20}
                      strokeWidth={1.65}
                    />
                  </span>

                  <span className="sp-entry-main">
                    <strong>{entry.title}</strong>

                    <span>{entry.description}</span>
                  </span>

                  <span className="sp-entry-category">
                    {entry.category}
                  </span>

                  <span className="sp-entry-enter">
                    {active ? (
                      <CornerDownLeft size={16} />
                    ) : (
                      <ArrowUpRight size={15} />
                    )}
                  </span>
                </div>
              );
            })}
          </div>

          {entries.length === 0 && (
            <div className="sp-empty">
              <Search size={30} />

              <h3>No matching tools</h3>

              <p>
                Try searching for PDF, resume,
                image or invoice.
              </p>

              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelected(0);
                  input.current?.focus();
                }}
              >
                Clear search
              </button>
            </div>
          )}

          <div className="sp-footer">
            <span>
              <ArrowUp size={13} />
              <ArrowDown size={13} />
              Navigate
            </span>

            <span>
              <CornerDownLeft size={13} />
              Open
            </span>

            <span>Esc to close</span>
          </div>
        </div>
      </dialog>
    </>
  );
}
