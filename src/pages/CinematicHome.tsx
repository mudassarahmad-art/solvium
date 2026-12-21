
import {
  useEffect,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  GraduationCap,
  Image,
  LockKeyhole,
  Pause,
  Play,
  Sparkles,
  UserRound,
} from "lucide-react";

import SolviumFilm from
  "../components/cinematic/SolviumFilm";

import { tools } from "../data/tools";

import "../styles/cinematicHome.css";

const chapters = [
  {
    label: "01 / THE ELEMENT",
    first: "One element.",
    second: "Endless possibilities.",
    body: "A collection of practical tools for documents, images, careers, business and text.",
    action: "Explore all tools",
    path: "/explore",
    color: "#7cebd0",
  },
  {
    label: "02 / DOCUMENTS",
    first: "Bring order",
    second: "to every page.",
    body: "Combine files, extract pages, reorganize documents and prepare PDFs for sharing.",
    action: "Explore PDF tools",
    path: "/explore?category=documents",
    color: "#91b9ff",
  },
  {
    label: "03 / IMAGE LAB",
    first: "Every pixel.",
    second: "In your control.",
    body: "Resize, crop, convert and compress images without opening a complicated editor.",
    action: "Explore image tools",
    path: "/explore?category=images",
    color: "#c4a4ff",
  },
  {
    label: "04 / CAREER STUDIO",
    first: "Your next",
    second: "chapter starts here.",
    body: "Build a professional CV, review your application and compare your skills with a job description.",
    action: "Open Career Studio",
    path: "/explore?category=career",
    color: "#74e5cc",
  },
  {
    label: "05 / YOUR WORKSPACE",
    first: "Less friction.",
    second: "More finished work.",
    body: "Create invoices, calculate freelance earnings, generate QR codes and clean up everyday text.",
    action: "Find your next tool",
    path: "/explore",
    color: "#9bcfff",
  },
];

const people = [
  {
    title: "Students",
    icon: GraduationCap,
    text: "Prepare assignments, organize PDFs and build your first CV.",
    destination: "/tools/jpg-to-pdf",
    action: "Create a PDF",
  },
  {
    title: "Job seekers",
    icon: UserRound,
    text: "Review your CV and prepare a more relevant application.",
    destination: "/tools/cv-builder",
    action: "Build your CV",
  },
  {
    title: "Freelancers",
    icon: BriefcaseBusiness,
    text: "Estimate earnings, prepare quotations and invoice your clients.",
    destination: "/tools/invoice-generator",
    action: "Create an invoice",
  },
  {
    title: "Creators",
    icon: Image,
    text: "Make images fit the formats and dimensions you need.",
    destination: "/tools/image-resizer",
    action: "Resize an image",
  },
];

export default function CinematicHome() {
  const track = useRef<HTMLElement>(null);

  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function preference() {
      setReduced(media.matches);
    }

    preference();

    media.addEventListener("change", preference);

    return () => {
      media.removeEventListener(
        "change",
        preference
      );
    };
  }, []);

  useEffect(() => {
    let frame = 0;

    function calculate() {
      frame = 0;

      const element = track.current;

      if (!element) {
        return;
      }

      const rect =
        element.getBoundingClientRect();

      const travel = Math.max(
        1,
        rect.height - window.innerHeight
      );

      const value = Math.min(
        1,
        Math.max(0, -rect.top / travel)
      );

      setProgress(value);
    }

    function request() {
      if (!frame) {
        frame = requestAnimationFrame(calculate);
      }
    }

    calculate();

    window.addEventListener("scroll", request, {
      passive: true,
    });

    window.addEventListener("resize", request);

    return () => {
      cancelAnimationFrame(frame);

      window.removeEventListener(
        "scroll",
        request
      );

      window.removeEventListener(
        "resize",
        request
      );
    };
  }, []);

  const position =
    progress * (chapters.length - 1);

  const active = Math.round(position);

  const chapter = chapters[active] ?? chapters[0]!;

  const fade = Math.max(
    0.25,
    1 - Math.abs(position - active) * 1.5
  );

  return (
    <div className="film-home">
      <section className="film-opening">
        <div className="film-opening-art">
          <div className="film-aura film-aura-one" />
          <div className="film-aura film-aura-two" />
          <div className="film-grid" />
          <div className="film-circle film-circle-one" />
          <div className="film-circle film-circle-two" />
        </div>

        <div className="film-opening-copy">
          <div className="film-element">
            Sv
          </div>

          <p className="film-eyebrow">
            THE ELEMENT OF PRODUCTIVITY
          </p>

          <h1>Solvium<span>.</span></h1>

          <p className="film-lead">
            Everyday problems.
            <br />
            One powerful universe.
          </p>

          <div className="film-opening-actions">
            <Link
              className="film-primary"
              to="/explore"
            >
              Explore {tools.length} tools
              <ArrowUpRight size={18} />
            </Link>

            <a
              href="#discover"
              className="film-secondary"
            >
              Discover Solvium
              <ArrowDown size={17} />
            </a>
          </div>

          <div className="film-opening-meta">
            <span>Free to use</span>
            <i />
            <span>No account required</span>
          </div>
        </div>

        <a
          href="#discover"
          className="film-scroll"
          aria-label="Scroll to discover Solvium"
        >
          <span>SCROLL TO DISCOVER</span>

          <span className="film-mouse">
            <i />
          </span>
        </a>
      </section>

      <section
        className="film-track"
        id="discover"
        ref={track}
        aria-label="Solvium product introduction"
      >
        <div className="film-sticky">
          <div className="film-stage">
            <div
              className="film-visual"
              aria-hidden="true"
            >
              <SolviumFilm
                progress={progress}
                paused={paused}
              />
            </div>

            <div className="film-story">
              <div
                className="film-story-inner"
                style={{
                  opacity: reduced ? 1 : fade,
                }}
              >
                <p
                  className="film-chapter"
                  style={{ color: chapter.color }}
                >
                  {chapter.label}
                </p>

                <h2>
                  {chapter.first}
                  <br />
                  <span
                    style={{ color: chapter.color }}
                  >
                    {chapter.second}
                  </span>
                </h2>

                <p className="film-body">
                  {chapter.body}
                </p>

                <Link
                  className="film-story-link"
                  to={chapter.path}
                  style={{ color: chapter.color }}
                >
                  {chapter.action}
                  <ArrowUpRight size={18} />
                </Link>
              </div>
            </div>
          </div>

          <div className="film-controls">
            <div className="film-progress">
              {chapters.map((item, index) => (
                <button
                  key={item.label}
                  type="button"
                  aria-label={
                    "View " + item.first +
                    " " + item.second
                  }
                  aria-pressed={index === active}
                  onClick={() => {
                    const element = track.current;

                    if (!element) {
                      return;
                    }

                    const start =
                      window.scrollY +
                      element.getBoundingClientRect().top;

                    const distance =
                      element.offsetHeight -
                      window.innerHeight;

                    window.scrollTo({
                      top:
                        start +
                        distance *
                          (index /
                            (chapters.length - 1)),
                      behavior:
                        reduced ? "auto" : "smooth",
                    });
                  }}
                >
                  <i
                    style={{
                      transform:
                        "scaleX(" +
                        Math.min(
                          1,
                          Math.max(
                            0,
                            position - index + 1
                          )
                        ) +
                        ")",
                    }}
                  />
                </button>
              ))}
            </div>

            {!reduced && (
              <button
                type="button"
                className="film-pause"
                onClick={() =>
                  setPaused((value) => !value)
                }
                aria-label={
                  paused
                    ? "Resume ambient animation"
                    : "Pause ambient animation"
                }
              >
                {paused ? (
                  <Play size={16} />
                ) : (
                  <Pause size={16} />
                )}
              </button>
            )}

            <a
              href="#people"
              className="film-skip"
            >
              Skip story
              <ArrowDown size={14} />
            </a>
          </div>
        </div>
      </section>

      <section
        className="film-people"
        id="people"
      >
        <div className="film-width">
          <p className="film-eyebrow">
            MADE FOR EVERYDAY WORK
          </p>

          <h2>
            Built for
            <br />
            <span>real life.</span>
          </h2>

          <div className="film-person-list">
            {people.map((person, index) => {
              const Icon = person.icon;

              return (
                <Link
                  key={person.title}
                  to={person.destination}
                  className="film-person"
                >
                  <span className="film-person-no">
                    0{index + 1}
                  </span>

                  <Icon
                    size={27}
                    strokeWidth={1.5}
                  />

                  <h3>{person.title}</h3>

                  <p>{person.text}</p>

                  <span className="film-person-action">
                    {person.action}
                    <ArrowUpRight size={17} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="film-privacy">
        <div className="film-width film-privacy-inner">
          <div className="film-lock">
            <div />
            <div />
            <div />

            <LockKeyhole
              size={51}
              strokeWidth={1.3}
            />
          </div>

          <div>
            <p className="film-eyebrow">
              PRIVACY BY DESIGN
            </p>

            <h2>
              Your files.
              <br />
              <span>Your control.</span>
            </h2>

            <p className="film-privacy-body">
              Solvium processes supported files
              in your browser. You don't need
              to create an account to get started.
            </p>

            <div className="film-privacy-points">
              <span>
                <Check size={17} />
                No mandatory registration
              </span>

              <span>
                <Check size={17} />
                Browser-based processing
              </span>

              <span>
                <Check size={17} />
                Free access to all {tools.length} tools
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="film-ending">
        <div className="film-ending-light" />

        <Sparkles
          className="film-ending-star"
          size={30}
        />

        <h2>
          What will you
          <br />
          <span>solve today?</span>
        </h2>

        <Link
          to="/explore"
          className="film-primary"
        >
          Explore all tools
          <ArrowRight size={19} />
        </Link>
      </section>
    </div>
  );
}
