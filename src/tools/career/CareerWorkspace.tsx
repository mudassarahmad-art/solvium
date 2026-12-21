
import {
  useEffect,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Download,
  FileText,
  Printer,
  ScanLine,
} from "lucide-react";

import { getTool } from "../../data/tools";
import { useWorkspace } from "../../hooks/useWorkspace";

import {
  allSections,
  careerText,
  defaultOrder,
  emptyCareer,
  matchJob,
  parseResume,
  profiles,
  reviewCareer,
  sectionLabels,
  validEmail,
  validLink,
  wordCount,
} from "./careerEngine";

import type {
  CareerData,
  Profile,
  Section,
} from "./careerEngine";

import { extractResume } from "./extractResume";

import "./career.css";

const ids = [
  "cv-builder",
  "cv-analyzer",
  "cover-letter",
  "job-matcher",
] as const;

type CareerId = typeof ids[number];

type Review = ReturnType<typeof reviewCareer>;

type Draft = {
  data: CareerData;
  order: Section[];
  original: string;
};

function isCareer(id: string): id is CareerId {
  return ids.some((item) => item === id);
}

function downloadText(text: string, filename: string) {
  const url = URL.createObjectURL(
    new Blob([text], {
      type: "text/plain;charset=utf-8",
    })
  );

  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function ProfileSelect({
  value,
  change,
}: {
  value: Profile;
  change: (value: Profile) => void;
}) {
  return (
    <label>
      Career profile

      <select
        value={value}
        onChange={(event) =>
          change(event.target.value as Profile)
        }
      >
        {profiles.map((profile) => (
          <option key={profile}>{profile}</option>
        ))}
      </select>
    </label>
  );
}

function ReviewPanel({
  review,
  fix,
}: {
  review: Review;
  fix?: (key: keyof CareerData) => void;
}) {
  const [dismissed, setDismissed] = useState<string[]>([]);

  return (
    <section className="cs-box cs-review">
      <span className="cs-label">CAREER READINESS REPORT</span>

      <div className="cs-score">
        {review.score}
        <small>/100</small>
      </div>

      <p className="cs-muted">
        {review.words} words · Local rule-based assessment.
        Not an employer ATS score or a hiring prediction.
      </p>

      {review.categories.map((category) => (
        <details key={category.name}>
          <summary>
            {category.name} — {category.score}/{category.maximum}
          </summary>

          <progress
            max={category.maximum}
            value={category.score}
          />

          <p>{category.explanation}</p>
        </details>
      ))}

      {review.positives.length > 0 && (
        <>
          <h3>What is working well</h3>

          {review.positives.map((positive) => (
            <p className="cs-positive" key={positive}>
              ✓ {positive}
            </p>
          ))}
        </>
      )}

      <h3>Recommended improvements</h3>

      {!review.findings.length && (
        <p>No issues were detected by these basic checks.</p>
      )}

      {review.findings
        .filter((item) => !dismissed.includes(item.message))
        .map((item) => (
          <div
            className={
              "cs-finding " +
              (item.level === "important"
                ? "cs-important"
                : "")
            }
            key={item.message}
          >
            <strong>{item.message}</strong>

            <p>{item.advice}</p>

            <div className="cs-actions">
              {fix && (
                <button
                  type="button"
                  className="cs-secondary"
                  onClick={() => fix(item.section)}
                >
                  Edit section
                </button>
              )}

              <button
                type="button"
                className="cs-secondary"
                onClick={() =>
                  setDismissed((current) => [
                    ...current,
                    item.message,
                  ])
                }
              >
                Dismiss
              </button>
            </div>
          </div>
        ))}

      {dismissed.length > 0 && (
        <button
          type="button"
          className="cs-secondary"
          onClick={() => setDismissed([])}
        >
          Show dismissed suggestions
        </button>
      )}

      {review.weak.length > 0 && (
        <>
          <h3>Wording to review</h3>

          {review.weak.slice(0, 8).map((line, index) => (
            <blockquote key={index}>{line}</blockquote>
          ))}
        </>
      )}

      {review.duplicates.length > 0 && (
        <>
          <h3>Repeated descriptions</h3>

          {review.duplicates.map((line) => (
            <blockquote key={line}>{line}</blockquote>
          ))}
        </>
      )}

      <details>
        <summary>Example of a stronger description</summary>

        <p>Before: Worked on a university project.</p>

        <p>
          Suggested structure: Developed [project] using
          [technology] to address [problem], resulting in
          [verified outcome].
        </p>

        <p>
          Replace brackets only with your own accurate information.
        </p>
      </details>

      <p className="cs-muted">
        This report does not verify qualifications, employment,
        spelling, grammar, working links or actual ATS compatibility.
        Dismissing a suggestion does not change your score.
      </p>
    </section>
  );
}

function ResumeInput({
  value,
  change,
}: {
  value: string;
  change: (text: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load(file: File) {
    setBusy(true);
    setError("");

    try {
      change(await extractResume(file));
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to read your document."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cs-form">
      <label className="cs-scanner">
        <ScanLine size={48} />

        <strong>
          {busy ? "Reading document…" : "Choose a PDF or DOCX"}
        </strong>

        <small>10 MB maximum · PDF up to 20 pages</small>

        <input
          type="file"
          accept=".pdf,.docx"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];

            event.target.value = "";

            if (file) void load(file);
          }}
        />
      </label>

      {error && (
        <p role="alert" className="cs-error">
          {error}
        </p>
      )}

      <label>
        CV text — review and correct extracted content

        <textarea
          rows={14}
          value={value}
          maxLength={100000}
          disabled={busy}
          onChange={(event) => change(event.target.value)}
        />
      </label>

      <p className="cs-muted">
        Text extraction may lose columns, headers, text boxes,
        tables and formatting. Scanned PDFs require OCR.
        Check every extracted section before continuing.
      </p>
    </div>
  );
}

function Builder({
  draft,
  change,
  complete,
}: {
  draft: Draft;
  change: (draft: Draft) => void;
  complete: () => void;
}) {
  const { data, order } = draft;

  const [reviewed, setReviewed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");

  const [font, setFont] = useState("Arial");
  const [spacing, setSpacing] = useState(1.45);

  const review = reviewCareer(data);

  function invalidate() {
    setReviewed(false);
    setConfirmed(false);
    setError("");
  }

  function update(value: Partial<CareerData>) {
    invalidate();

    change({
      ...draft,
      data: { ...data, ...value },
    });
  }

  function move(index: number, direction: number) {
    const target = index + direction;

    if (target < 0 || target >= order.length) return;

    const next = [...order];

    [next[index], next[target]] =
      [next[target], next[index]];

    invalidate();

    change({ ...draft, order: next });
  }

  function runReview() {
    if (
      !data.name.trim() ||
      !validEmail(data.email)
    ) {
      setError("Enter your name and a valid email before final review.");
      return;
    }

    if (
      !validLink(data.linkedin) ||
      !validLink(data.portfolio)
    ) {
      setError("Correct your portfolio or LinkedIn address.");
      return;
    }

    if (!allSections.some((key) => data[key].trim())) {
      setError("Add at least one CV content section.");
      return;
    }

    setError("");

    if (!reviewed) complete();

    setReviewed(true);
    setConfirmed(false);
  }

  const personal = [
    ["name", "Full name"],
    ["title", "Target role / specialization"],
    ["email", "Email"],
    ["phone", "Phone number"],
    ["location", "City and country"],
    ["linkedin", "LinkedIn URL"],
    ["portfolio", "Portfolio URL"],
  ] as const;

  const hints: Record<Section, string> = {
    summary: "Your field, relevant strengths and professional direction.",
    education: "Degree, institution and accurate study dates.",
    experience: "Role, organization, dates and contributions. Optional for students.",
    projects: "Project name, tools, your contribution and actual results.",
    skills: "Separate your skills with commas.",
    certifications: "Certification, issuing organization and date.",
    achievements: "Awards and verified accomplishments.",
    volunteer: "Organization, role and contribution.",
    languages: "Languages and your actual proficiency.",
  };

  const document = (
    <article
      className="cs-paper"
      style={{ fontFamily: font, lineHeight: spacing }}
    >
      <h1>{data.name}</h1>

      {data.title && <h3>{data.title}</h3>}

      <p className="cs-contact">
        {[data.email, data.phone, data.location]
          .filter(Boolean)
          .join(" · ")}
      </p>

      {[data.linkedin, data.portfolio]
        .filter(Boolean)
        .map((link, index) => (
          <p key={index}>
            {validLink(link)
              ? <a href={link}>{link}</a>
              : link}
          </p>
        ))}

      {order
        .filter((key) => data[key].trim())
        .map((key) => (
          <section key={key}>
            <h2>{sectionLabels[key]}</h2>
            <p>{data[key]}</p>
          </section>
        ))}
    </article>
  );

  return (
    <>
      <div className="cs-layout">
        <section className="cs-box cs-form">
          <span className="cs-label">01 / YOUR PROFILE</span>

          <ProfileSelect
            value={data.profile}
            change={(profile) => {
              invalidate();

              change({
                ...draft,
                data: { ...data, profile },
                order: defaultOrder(profile),
              });
            }}
          />

          {(data.profile === "Student" ||
            data.profile === "Fresh graduate") && (
            <p className="cs-positive">
              Paid employment is not required. Highlight projects,
              coursework, internships, volunteering and practical skills.
            </p>
          )}

          {draft.original && (
            <details>
              <summary>Original imported CV — verify all fields</summary>

              <pre className="cs-original">{draft.original}</pre>

              <p>
                Some information may not have been recognized.
                Transfer missing details manually before exporting.
              </p>
            </details>
          )}

          {personal.map(([key, label]) => (
            <label key={key}>
              {label}

              <input
                id={"career-" + key}
                value={data[key]}
                maxLength={300}
                type={key === "email" ? "email" : "text"}
                onChange={(event) =>
                  update({ [key]: event.target.value })
                }
              />
            </label>
          ))}

          <span className="cs-label">02 / YOUR EXPERIENCE</span>

          {order.map((key, index) => (
            <div className="cs-section" key={key}>
              <div className="cs-row">
                <strong>{sectionLabels[key]}</strong>

                <div className="cs-actions">
                  <button
                    type="button"
                    className="cs-secondary"
                    disabled={index === 0}
                    aria-label={"Move " + sectionLabels[key] + " up"}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp size={16} />
                  </button>

                  <button
                    type="button"
                    className="cs-secondary"
                    disabled={index === order.length - 1}
                    aria-label={"Move " + sectionLabels[key] + " down"}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown size={16} />
                  </button>
                </div>
              </div>

              <label>
                <small>{hints[key]}</small>

                <textarea
                  id={"career-" + key}
                  aria-label={sectionLabels[key]}
                  rows={key === "experience" || key === "projects" ? 7 : 4}
                  maxLength={15000}
                  value={data[key]}
                  onChange={(event) =>
                    update({ [key]: event.target.value })
                  }
                />
              </label>
            </div>
          ))}

          <span className="cs-label">03 / PRESENTATION</span>

          <label>
            Document font

            <select
              value={font}
              onChange={(event) => {
                invalidate();
                setFont(event.target.value);
              }}
            >
              <option>Arial</option>
              <option>Georgia</option>
              <option>Times New Roman</option>
              <option>Verdana</option>
            </select>
          </label>

          <label>
            Line spacing: {spacing}

            <input
              type="range"
              min="1.2"
              max="1.8"
              step="0.05"
              value={spacing}
              onChange={(event) => {
                invalidate();
                setSpacing(Number(event.target.value));
              }}
            />
          </label>

          {error && (
            <p className="cs-error" role="alert">{error}</p>
          )}

          <button
            type="button"
            className="cs-primary"
            onClick={runReview}
          >
            Review my CV
          </button>

          <button
            type="button"
            className="cs-secondary"
            onClick={() => {
              if (!window.confirm("Clear your current CV draft?")) return;

              invalidate();

              change({
                data: { ...emptyCareer },
                order: defaultOrder("Student"),
                original: "",
              });
            }}
          >
            Clear CV
          </button>
        </section>

        <div className="cs-stack">
          <section className="cs-box cs-stack">
            <span className="cs-label">LIVE DOCUMENT PREVIEW</span>

            {document}

            <p className="cs-muted">
              Empty sections are excluded. Print pagination may differ
              from this continuous preview.
            </p>
          </section>

          <ReviewPanel
            review={review}
            fix={(key) => {
              window.document.getElementById(
                "career-" + key
              )?.focus();
            }}
          />

          {reviewed && (
            <section className="cs-box cs-stack">
              <h2>Final review</h2>

              <ul>
                <li>Check your contact details and links.</li>
                <li>Confirm every date and qualification.</li>
                <li>Review spelling and grammar.</li>
                <li>Review missing or weak sections.</li>
                <li>Check page breaks in print preview.</li>
              </ul>

              <label className="cs-check">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) =>
                    setConfirmed(event.target.checked)
                  }
                />

                I reviewed my CV and confirm that the information is accurate.
              </label>

              <button
                type="button"
                className="cs-primary"
                disabled={!confirmed}
                onClick={() => window.print()}
              >
                <Printer size={18} />
                Print / Save as PDF
              </button>

              <button
                type="button"
                className="cs-secondary"
                disabled={!confirmed}
                onClick={() =>
                  downloadText(
                    careerText(data, order),
                    "solvium-cv.txt"
                  )
                }
              >
                Download plain text
              </button>
            </section>
          )}
        </div>
      </div>

      {confirmed && reviewed && createPortal(
        <div className="cs-print-only">
          {document}
        </div>,
        window.document.body
      )}
    </>
  );
}

function Analyzer({
  initial,
  send,
  complete,
}: {
  initial: string;
  send: (text: string, profile: Profile) => void;
  complete: () => void;
}) {
  const [text, setText] = useState(initial);
  const [profile, setProfile] = useState<Profile>("Student");
  const [result, setResult] = useState<Review | null>(null);

  const [error, setError] = useState("");

  function analyze() {
    if (!text.trim()) {
      setError("Upload a resume or paste your CV text first.");
      return;
    }

    setError("");

    const parsed = parseResume(text, profile);

    if (!result) complete();

    setResult(reviewCareer(parsed.data, true));
  }

  return (
    <div className="cs-layout">
      <section className="cs-box cs-form">
        <span className="cs-label">RESUME SCANNER</span>

        <ProfileSelect
          value={profile}
          change={(value) => {
            setProfile(value);
            setResult(null);
          }}
        />

        <ResumeInput
          value={text}
          change={(value) => {
            setText(value);
            setResult(null);
            setError("");
          }}
        />

        <p className="cs-muted">
          {wordCount(text)} extracted words
        </p>

        {error && <p className="cs-error">{error}</p>}

        <button
          type="button"
          className="cs-primary"
          onClick={analyze}
        >
          Analyze my CV
        </button>

        <button
          type="button"
          className="cs-secondary"
          onClick={() => {
            setText("");
            setResult(null);
            setError("");
          }}
        >
          Clear document
        </button>
      </section>

      <div className="cs-stack">
        <section className="cs-box cs-stack">
          <h2>Understand your report</h2>

          <p className="cs-muted">
            This analyzer recognizes common English section headings.
            Unrecognized content can reduce the score even when it is
            present in the original CV. Your name and target role
            require manual confirmation.
          </p>

          {result && (
            <button
              type="button"
              className="cs-primary"
              onClick={() => send(text, profile)}
            >
              Review and edit in CV Builder
            </button>
          )}
        </section>

        {result && <ReviewPanel review={result} />}
      </div>
    </div>
  );
}

function Letter({
  data,
  complete,
}: {
  data: CareerData;
  complete: () => void;
}) {
  const [form, setForm] = useState({
    name: data.name,
    email: data.email,
    role: data.title,
    company: "",
    recipient: "",
    motivation: "",
    evidence: "",
    requirements: "",
    closing: "",
  });

  const [letter, setLetter] = useState("");
  const [error, setError] = useState("");
  const [reviewed, setReviewed] = useState(false);

  const fields = [
    ["name", "Your name"],
    ["email", "Your email"],
    ["role", "Job title"],
    ["company", "Company name"],
    ["recipient", "Hiring manager (optional)"],
    ["requirements", "Relevant job requirements, in your own words (optional)"],
    ["motivation", "Why are you interested in this company?"],
    ["evidence", "Describe your actual experience, projects or qualifications in full sentences."],
    ["closing", "Additional closing statement (optional)"],
  ] as const;

  function generate() {
    if (
      !form.name.trim() ||
      !validEmail(form.email) ||
      !form.role.trim() ||
      !form.company.trim() ||
      !form.evidence.trim() ||
      !form.motivation.trim()
    ) {
      setError(
        "Complete your name, valid email, position, company, motivation and supporting experience."
      );
      return;
    }

    if (
      letter &&
      !window.confirm("Replace your current letter with a new draft?")
    ) {
      return;
    }

    const draft = [
      form.name.trim(),
      form.email.trim(),
      new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      "",
      "Dear " + (form.recipient.trim() || "Hiring Manager") + ",",
      "",
      "I am writing to apply for the " +
        form.role.trim() + " position at " +
        form.company.trim() + ".",
      "",
      form.motivation.trim(),
      "",
      ...(form.requirements.trim()
        ? [
            "I understand that this position involves " +
              form.requirements.trim().replace(/[.]+$/, "") + ".",
            "",
          ]
        : []),
      form.evidence.trim(),
      "",
      ...(form.closing.trim()
        ? [form.closing.trim(), ""]
        : []),
      "I would welcome the opportunity to discuss how my background could contribute to your team. Thank you for considering my application.",
      "",
      "Sincerely,",
      form.name.trim(),
    ].join("\n");

    setLetter(draft);
    setReviewed(false);
    setError("");

    if (!letter) complete();
  }

  const document = (
    <article className="cs-paper cs-letter">
      <p>{letter}</p>
    </article>
  );

  return (
    <>
      <div className="cs-layout">
        <section className="cs-box cs-form">
          <span className="cs-label">APPLICATION WRITING DESK</span>

          {fields.map(([key, label]) => (
            <label key={key}>
              {label}

              {["requirements", "motivation", "evidence", "closing"]
                .includes(key) ? (
                <textarea
                  rows={5}
                  value={form[key]}
                  maxLength={5000}
                  onChange={(event) => {
                    setReviewed(false);

                    setForm({
                      ...form,
                      [key]: event.target.value,
                    });
                  }}
                />
              ) : (
                <input
                  value={form[key]}
                  maxLength={200}
                  onChange={(event) => {
                    setReviewed(false);

                    setForm({
                      ...form,
                      [key]: event.target.value,
                    });
                  }}
                />
              )}
            </label>
          ))}

          {error && <p className="cs-error">{error}</p>}

          <button
            type="button"
            className="cs-primary"
            onClick={generate}
          >
            {letter ? "Regenerate draft" : "Create cover letter"}
          </button>

          <p className="cs-muted">
            This is an editable template, not an AI-written assessment.
            Changes to input fields require regenerating the draft.
          </p>
        </section>

        <section className="cs-box cs-form">
          <span className="cs-label">LETTER PREVIEW</span>

          {letter ? (
            <>
              <label>
                Edit your complete letter

                <textarea
                  rows={18}
                  value={letter}
                  onChange={(event) => {
                    setLetter(event.target.value);
                    setReviewed(false);
                  }}
                />
              </label>

              <p className="cs-muted">
                {wordCount(letter)} words
              </p>

              {document}

              <label className="cs-check">
                <input
                  type="checkbox"
                  checked={reviewed}
                  onChange={(event) =>
                    setReviewed(event.target.checked)
                  }
                />

                I reviewed this letter and confirmed its accuracy.
              </label>

              <button
                type="button"
                disabled={!reviewed || !letter.trim()}
                className="cs-primary"
                onClick={() => window.print()}
              >
                <Printer size={18} />
                Print / Save as PDF
              </button>

              <button
                type="button"
                disabled={!reviewed || !letter.trim()}
                className="cs-secondary"
                onClick={() =>
                  downloadText(letter, "solvium-cover-letter.txt")
                }
              >
                Download editable text
              </button>
            </>
          ) : (
            <p className="cs-muted">
              Complete your information to generate an editable letter.
              Only use genuine qualifications and achievements.
            </p>
          )}
        </section>
      </div>

      {letter && reviewed && createPortal(
        <div className="cs-print-only">
          {document}
        </div>,
        window.document.body
      )}
    </>
  );
}

function Matcher({
  initial,
  complete,
}: {
  initial: string;
  complete: () => void;
}) {
  const [cv, setCv] = useState(initial);
  const [job, setJob] = useState("");

  const [result, setResult] = useState<
    ReturnType<typeof matchJob> | null
  >(null);

  const [error, setError] = useState("");

  function compare() {
    try {
      const output = matchJob(cv, job);

      if (!result) complete();

      setResult(output);
      setError("");
    } catch (failure) {
      setResult(null);

      setError(
        failure instanceof Error
          ? failure.message
          : "Check your inputs."
      );
    }
  }

  return (
    <div className="cs-layout">
      <section className="cs-box cs-form">
        <span className="cs-label">01 / CANDIDATE PROFILE</span>

        <ResumeInput
          value={cv}
          change={(text) => {
            setCv(text);
            setResult(null);
            setError("");
          }}
        />

        <label>
          Job description

          <textarea
            rows={12}
            maxLength={50000}
            value={job}
            onChange={(event) => {
              setJob(event.target.value);
              setResult(null);
              setError("");
            }}
          />
        </label>

        {error && <p className="cs-error">{error}</p>}

        <button
          type="button"
          className="cs-primary"
          onClick={compare}
        >
          Compare CV with job
        </button>

        <button
          type="button"
          className="cs-secondary"
          onClick={() => {
            setCv("");
            setJob("");
            setError("");
            setResult(null);
          }}
        >
          Clear comparison
        </button>
      </section>

      <section className="cs-box cs-stack">
        <span className="cs-label">02 / KEYWORD COVERAGE</span>

        {result ? (
          <>
            <div className="cs-score">
              {result.percentage}%
            </div>

            <p>
              {result.matched.length} of {result.total}
              {" "}distinct job keywords found.
            </p>

            <progress value={result.percentage} max={100} />

            <h3>Matched terms</h3>

            <div className="cs-tags">
              {result.matched.map((term) => (
                <span className="cs-match" key={term}>
                  {term}
                </span>
              ))}
            </div>

            <h3>Terms not detected</h3>

            <div className="cs-tags">
              {result.missing.map((term) => (
                <span className="cs-missing" key={term}>
                  {term}
                </span>
              ))}
            </div>

            <p className="cs-muted">
              Review missing terms individually. If you genuinely
              possess a relevant skill, demonstrate it through your
              real experience. Otherwise, consider it a learning
              opportunity rather than adding an unsupported claim.
            </p>

            <button
              type="button"
              className="cs-secondary"
              onClick={() =>
                downloadText(
                  [
                    "SOLVIUM KEYWORD COVERAGE REPORT",
                    "",
                    "Coverage: " + result.percentage + "%",
                    "Matched: " + result.matched.join(", "),
                    "",
                    "Not detected: " + result.missing.join(", "),
                    "",
                    "This is a literal keyword comparison, not an ATS score or hiring prediction.",
                  ].join("\n"),
                  "solvium-job-match.txt"
                )
              }
            >
              <Download size={17} />
              Download matching report
            </button>
          </>
        ) : (
          <FileText size={65} />
        )}

        <p className="cs-muted">
          This comparison uses distinct literal terms after basic
          filtering. It does not understand synonyms, seniority,
          context, qualifications or employer priorities.
          A missing keyword does not necessarily mean a missing skill.
        </p>
      </section>
    </div>
  );
}

export default function CareerWorkspace() {
  const { toolId = "" } = useParams();

  const navigate = useNavigate();

  const { openTool, complete } = useWorkspace();

  const last = useRef("");

  const [draft, setDraft] = useState<Draft>({
    data: { ...emptyCareer },
    order: defaultOrder("Student"),
    original: "",
  });

  useEffect(() => {
    if (isCareer(toolId) && last.current !== toolId) {
      last.current = toolId;
      openTool(toolId);
    }
  }, [toolId, openTool]);

  if (!isCareer(toolId)) {
    return (
      <main className="container page">
        <h1>Career tool not found</h1>
      </main>
    );
  }

  const tool = getTool(toolId);

  const draftText = careerText(draft.data, draft.order);

  function importResume(text: string, profile: Profile) {
    if (
      draftText.trim() &&
      !window.confirm("Replace your current builder draft with this imported CV?")
    ) {
      return;
    }

    const parsed = parseResume(text, profile);

    setDraft({
      data: parsed.data,
      original: text,
      order: defaultOrder(profile),
    });

    navigate("/tools/cv-builder");
  }

  return (
    <main className="container page career-studio">
      <Link className="cs-back" to="/explore">
        <ArrowLeft size={17} />
        Explore tools
      </Link>

      <header className="cs-header">
        <span className="cs-label">SOLVIUM / CAREER STUDIO</span>

        <h1>{tool?.name}</h1>

        <p>{tool?.description}</p>
      </header>

      <div className="cs-notice">
        Your information is processed locally. Drafts are held in
        page memory, not permanently saved. Download important
        work before refreshing or leaving Career Studio.
      </div>

      {toolId === "cv-builder" && (
        <Builder
          draft={draft}
          change={setDraft}
          complete={() => complete(toolId)}
        />
      )}

      {toolId === "cv-analyzer" && (
        <Analyzer
          initial={draftText}
          send={importResume}
          complete={() => complete(toolId)}
        />
      )}

      {toolId === "cover-letter" && (
        <Letter
          data={draft.data}
          complete={() => complete(toolId)}
        />
      )}

      {toolId === "job-matcher" && (
        <Matcher
          initial={draftText}
          complete={() => complete(toolId)}
        />
      )}

      <section className="cs-box cs-related">
        <h2>Continue your career journey</h2>

        <div className="cs-actions">
          {ids.filter((id) => id !== toolId).map((id) => (
            <Link
              className="cs-secondary"
              key={id}
              to={"/tools/" + id}
            >
              {getTool(id)?.name}
            </Link>
          ))}
        </div>

        <p className="cs-muted">
          Builder information can be reused while this workspace
          stays open. Analyzer, matcher and letter edits are not
          preserved when switching tools.
        </p>
      </section>
    </main>
  );
}
