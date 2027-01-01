import { parseCVDraft, parseInvoiceDraft, readLogo } from "./draftSafety";

import { useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown, ArrowUp, Check, Download, FileText,
  ImagePlus, Plus, Printer, RefreshCw, Trash2, Upload,
} from "lucide-react";
import {
  calculateInvoice, currencies, downloadJson, formatMoney,
  invoiceTemplates, lineTotal, localDate, moveEntry, templates,
  validEmail, validWebLink,
} from "./proEngine";
import { profiles, reviewCareer } from "../career/careerEngine";
import type { CareerData } from "../career/careerEngine";
import "./proStudio.css";

type RecordEntry = {
  title: string;
  organization: string;
  dates: string;
  description: string;
};

type CVSection = "education" | "experience" | "projects";
type SimpleSection = "summary" | "skills" | "certifications" | "achievements" | "languages" | "volunteer";
type Section = CVSection | SimpleSection;

type CVState = {
  name: string;
  email: string;
  phone: string;
  location: string;
  title: string;
  linkedin: string;
  portfolio: string;
  profile: CareerData["profile"];
  summary: string;
  skills: string;
  certifications: string;
  achievements: string;
  languages: string;
  volunteer: string;
  education: RecordEntry[];
  experience: RecordEntry[];
  projects: RecordEntry[];
  order: Section[];
  template: string;
  accent: string;
  font: string;
  spacing: number;
};

type InvoiceState = {
  mode: "Invoice" | "Quotation";
  template: string;
  accent: string;
  company: string;
  companyDetails: string;
  customer: string;
  customerDetails: string;
  number: string;
  date: string;
  due: string;
  currency: string;
  discount: number;
  tax: number;
  bank: string;
  terms: string;
  notes: string;
  signature: string;
  items: { description: string; quantity: number; price: number; }[];
};

const labels: Record<Section, string> = {
  summary: "Professional summary",
  education: "Education",
  experience: "Experience",
  projects: "Projects",
  skills: "Skills",
  certifications: "Certifications",
  achievements: "Achievements",
  volunteer: "Volunteer work",
  languages: "Languages",
};

const fonts = ["Arial", "Georgia", "Verdana", "Times New Roman"];

const defaultOrder: Section[] = [
  "summary", "education", "projects", "experience",
  "skills", "certifications", "achievements", "volunteer", "languages",
];

function emptyEntry(): RecordEntry {
  return { title: "", organization: "", dates: "", description: "" };
}

function newCV(): CVState {
  return {
    name: "Alex Mercer",
    email: "alex.mercer@example.com",
    phone: "+92 300 1234567",
    location: "Lahore, Pakistan",
    title: "Full-Stack Software Engineer",
    linkedin: "https://linkedin.com/in/alexmercer",
    portfolio: "https://alexmercer.dev",
    profile: "Fresh graduate",
    summary: "Motivated software engineer with experience building performant web applications using React, TypeScript, and modern browser APIs.",
    skills: "React, TypeScript, Node.js, Tailwind CSS, PostgreSQL, Git, REST APIs, Vitest",
    certifications: "AWS Certified Cloud Practitioner (2024)",
    achievements: "First place in National University Hackathon 2023 out of 80 teams.",
    languages: "English (Fluent), Urdu (Native)",
    volunteer: "Mentor at CodeForStudents — teaching introductory programming to beginners.",
    education: [
      {
        title: "B.S. in Computer Science",
        organization: "University of Technology",
        dates: "2021 – 2025",
        description: "Graduated with 3.8 GPA. Focused on Distributed Systems and Software Architecture.",
      },
    ],
    experience: [
      {
        title: "Frontend Engineering Intern",
        organization: "NovaTech Solutions",
        dates: "Jun 2024 – Sep 2024",
        description: "Optimized client-side rendering pipeline reducing bundle size by 32%. Developed 8 reusable UI components.",
      },
    ],
    projects: [
      {
        title: "Solvium Productivity Suite",
        organization: "Capstone Project",
        dates: "Jan 2025 – Present",
        description: "Built browser-first utility platform with 20 client-side document, image, and career tools.",
      },
    ],
    order: [...defaultOrder],
    template: "Graduate",
    accent: "#185e58",
    font: "Arial",
    spacing: 1.45,
  };
}

function newInvoice(): InvoiceState {
  return {
    mode: "Invoice",
    template: "Modern",
    accent: "#164b70",
    company: "Solvium Creative Studio",
    companyDetails: "Suite 402, Technology Park\ncontact@solvium.dev · +92 42 35000000",
    customer: "Global Client Ltd.",
    customerDetails: "Attn: Accounts Department\n100 Enterprise Way, London, UK",
    number: "INV-2025-001",
    date: localDate(),
    due: "",
    currency: "PKR",
    discount: 10,
    tax: 5,
    bank: "Bank Alfalah — Account: 0123-4567890123\nIBAN: PK36ALFH01234567890123",
    terms: "Payment is requested within 14 days of invoice issue date.",
    notes: "Thank you for your business!",
    signature: "Director of Accounts",
    items: [
      { description: "UI/UX Design & Brand System", quantity: 1, price: 45000 },
      { description: "Frontend Implementation (React + TS)", quantity: 2, price: 30000 },
    ],
  };
}

function recordText(entries: RecordEntry[]) {
  return entries
    .map((e) => [e.title, e.organization, e.dates, e.description].filter((v) => v.trim()).join("\n"))
    .filter(Boolean)
    .join("\n\n");
}

function isRecordSection(s: Section): s is CVSection {
  return s === "education" || s === "experience" || s === "projects";
}

function asCareerData(cv: CVState): CareerData {
  return {
    profile: cv.profile,
    name: cv.name,
    email: cv.email,
    phone: cv.phone,
    location: cv.location,
    title: cv.title,
    linkedin: cv.linkedin,
    portfolio: cv.portfolio,
    summary: cv.summary,
    skills: cv.skills,
    certifications: cv.certifications,
    achievements: cv.achievements,
    languages: cv.languages,
    volunteer: cv.volunteer,
    education: recordText(cv.education),
    experience: recordText(cv.experience),
    projects: recordText(cv.projects),
  };
}

function Field({
  label, value, change, multiline = false, type = "text", placeholder = "",
}: {
  label: string; value: string; change: (v: string) => void; multiline?: boolean; type?: string; placeholder?: string;
}) {
  return (
    <label className="pro-field">
      <span>{label}</span>
      {multiline ? (
        <textarea
          value={value}
          maxLength={12000}
          placeholder={placeholder}
          onChange={(e) => change(e.target.value)}
        />
      ) : (
        <input
          type={type}
          value={value}
          maxLength={500}
          placeholder={placeholder}
          onChange={(e) => change(e.target.value)}
        />
      )}
    </label>
  );
}

function Panel({
  title, children, expanded = false,
}: {
  title: string; children: ReactNode; expanded?: boolean;
}) {
  return (
    <details className="pro-panel" open={expanded || undefined}>
      <summary>{title}</summary>
      <div className="pro-panel-body">{children}</div>
    </details>
  );
}

function Paper({
  children, accent, template, font = "Arial", spacing = 1.45,
}: {
  children: ReactNode; accent: string; template: string; font?: string; spacing?: number;
}) {
  const content = (
    <div
      className={"pro-paper pro-design-" + template.toLowerCase()}
      style={{
        "--paper-accent": accent,
        fontFamily: font,
        lineHeight: spacing,
      } as CSSProperties}
    >
      {children}
    </div>
  );

  return (
    <>
      <div className="pro-preview-wrap">
        <div className="pro-preview-head">
          <span><FileText size={16} /> Live Document Preview</span>
          <span>Template: <strong>{template}</strong></span>
        </div>
        {content}
        <p className="pro-help">
          Selectable PDF export. Headers and backgrounds match your browser print settings.
        </p>
      </div>

      {createPortal(<div className="pro-print" aria-hidden="true">{content}</div>, document.body)}
    </>
  );
}

function DraftControls({
  kind, data, restore,
}: {
  kind: "cv" | "invoice"; data: CVState | InvoiceState; restore: (v: unknown) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  return (
    <div className="pro-draft">
      <div className="pro-actions">
        <button
          type="button"
          onClick={() => downloadJson("solvium-" + kind + "-draft.json", { kind, version: 1, data })}
        >
          <Download size={15} /> Save JSON Draft
        </button>
        <button type="button" onClick={() => file.current?.click()}>
          <Upload size={15} /> Load JSON Draft
        </button>
        <input
          ref={file}
          hidden
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const selected = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (!selected) return;
            try {
              const parsed = JSON.parse(await selected.text());
              if (parsed?.kind !== kind || parsed?.version !== 1) {
                throw new Error("Incompatible Solvium draft.");
              }
              restore(parsed.data);
              setMessage("Draft successfully loaded!");
            } catch (err) {
              setMessage(err instanceof Error ? err.message : "Invalid draft.");
            }
          }}
        />
      </div>
      {message && <p className="pro-help" role="status" style={{ color: "#76e8cb" }}>{message}</p>}
    </div>
  );
}

function ProfessionalCV() {
  const [cv, setCV] = useState<CVState>(newCV);
  const [reviewed, setReviewed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  function update<K extends keyof CVState>(key: K, value: CVState[K]) {
    setCV((c) => ({ ...c, [key]: value }));
    setReviewed(false);
    setConfirmed(false);
  }

  const data = asCareerData(cv);
  const report = reviewCareer(data);

  const problems: string[] = [];
  if (!cv.name.trim()) problems.push("Enter your full name.");
  if (!validEmail(cv.email)) problems.push("Enter a valid email address.");
  if (!validWebLink(cv.linkedin) || !validWebLink(cv.portfolio)) {
    problems.push("Use complete web addresses beginning with https:// or http://.");
  }

  function recordEditor(section: CVSection) {
    return (
      <>
        {cv[section].map((entry, index) => (
          <div key={index} className="pro-record">
            <div className="pro-record-head">
              <strong>{labels[section]} #{index + 1}</strong>
              <button
                type="button"
                aria-label="Remove record"
                onClick={() => update(section, cv[section].filter((_, p) => p !== index))}
              >
                <Trash2 size={14} />
              </button>
            </div>
            {(["title", "organization", "dates", "description"] as const).map((field) => (
              <Field
                key={field}
                label={
                  field === "title"
                    ? section === "education" ? "Degree / Qualification" : section === "projects" ? "Project Name" : "Job Title"
                    : field === "organization" ? "Institution / Company"
                    : field === "dates" ? "Dates" : "Description / Bullets"
                }
                value={entry[field]}
                multiline={field === "description"}
                placeholder={field === "dates" ? "2022 – 2024" : ""}
                change={(v) =>
                  update(
                    section,
                    cv[section].map((item, p) => (p === index ? { ...item, [field]: v } : item))
                  )
                }
              />
            ))}
          </div>
        ))}
        <button
          type="button"
          onClick={() => update(section, [...cv[section], emptyEntry()])}
        >
          <Plus size={15} /> Add {labels[section]} Entry
        </button>
      </>
    );
  }

  return (
    <div className="pro-layout">
      <div className="pro-editor">
        <DraftControls kind="cv" data={cv} restore={(v) => { setCV(parseCVDraft<CVState>(v)); setReviewed(false); setConfirmed(false); }} />

        <Panel title="🎨 01 · Professional Template & Design" expanded>
          <div className="pro-templates">
            {templates.map((tpl) => (
              <button
                key={tpl}
                type="button"
                aria-pressed={cv.template === tpl}
                onClick={() => update("template", tpl)}
              >
                {tpl}
              </button>
            ))}
          </div>

          <label className="pro-field">
            <span>Font Family</span>
            <select value={cv.font} onChange={(e) => update("font", e.target.value)}>
              {fonts.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>

          <label className="pro-field">
            <span>Accent Theme Color</span>
            <input type="color" value={cv.accent} onChange={(e) => update("accent", e.target.value)} />
          </label>

          <label className="pro-field">
            <span>Line Spacing ({cv.spacing})</span>
            <input
              type="range"
              min="1.2"
              max="1.8"
              step="0.05"
              value={cv.spacing}
              onChange={(e) => update("spacing", Number(e.target.value))}
            />
          </label>
        </Panel>

        <Panel title="👤 02 · Personal Information" expanded>
          <label className="pro-field">
            <span>Target Profile</span>
            <select
              value={cv.profile}
              onChange={(e) => update("profile", e.target.value as CVState["profile"])}
            >
              {profiles.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>

          <Field label="Full Name" value={cv.name} change={(v) => update("name", v)} />
          <Field label="Professional Title" value={cv.title} change={(v) => update("title", v)} />
          <Field label="Email" value={cv.email} change={(v) => update("email", v)} />
          <Field label="Phone" value={cv.phone} change={(v) => update("phone", v)} />
          <Field label="Location" value={cv.location} change={(v) => update("location", v)} />
          <Field label="LinkedIn Profile" value={cv.linkedin} change={(v) => update("linkedin", v)} />
          <Field label="Portfolio / Website" value={cv.portfolio} change={(v) => update("portfolio", v)} />
        </Panel>

        <div className="pro-advice">
          💡 <strong>Student Tip:</strong> If you do not have paid work experience, prioritize coursework, projects, volunteer work and technical skills.
        </div>

        {cv.order.map((section, index) => (
          <Panel key={section} title={labels[section]}>
            <div className="pro-actions" style={{ marginBottom: 12 }}>
              <button
                type="button"
                disabled={index === 0}
                onClick={() => update("order", moveEntry(cv.order, index, -1))}
              >
                <ArrowUp size={14} /> Move Section Up
              </button>
              <button
                type="button"
                disabled={index === cv.order.length - 1}
                onClick={() => update("order", moveEntry(cv.order, index, 1))}
              >
                <ArrowDown size={14} /> Move Section Down
              </button>
            </div>

            {isRecordSection(section) ? (
              recordEditor(section)
            ) : (
              <Field
                label={labels[section]}
                multiline
                value={cv[section]}
                change={(v) => update(section, v)}
              />
            )}
          </Panel>
        ))}

        <div className="pro-review">
          <h3>ATS Quality & Readiness Review</h3>
          <strong className="pro-score">{report.score}/100</strong>
          <progress max={100} value={report.score} />

          <button type="button" className="pro-primary" onClick={() => setReviewed(true)}>
            <Check size={16} /> Run ATS & Completeness Audit
          </button>

          {reviewed && (
            <>
              {report.categories.map((item) => (
                <div key={item.name} className="pro-category-score">
                  <span>{item.name}</span>
                  <strong>{item.score}/{item.maximum}</strong>
                </div>
              ))}

              {report.positives.map((p, i) => (
                <p key={i} className="pro-positive">✓ {p}</p>
              ))}

              {report.findings.map((f, i) => (
                <div key={i} className="pro-finding">
                  <strong>⚠️ {f.message}</strong>
                  <p>{f.advice}</p>
                </div>
              ))}

              {problems.map((p) => (
                <p className="pro-error" key={p}>✕ {p}</p>
              ))}

              <label className="pro-confirm">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                <span>I have reviewed my CV and verified all information is accurate.</span>
              </label>

              <button
                type="button"
                className="pro-primary"
                disabled={!confirmed || problems.length > 0}
                onClick={() => window.print()}
              >
                <Printer size={16} /> Print / Save Selectable PDF
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (window.confirm("Reset all CV fields to clean template?")) {
              setCV(newCV());
            }
          }}
        >
          <RefreshCw size={14} /> Reset CV
        </button>
      </div>

      <Paper accent={cv.accent} template={cv.template} font={cv.font} spacing={cv.spacing}>
        <div className="pro-document-header">
          <h1>{cv.name || "Your Full Name"}</h1>
          {cv.title && <h2>{cv.title}</h2>}
          <p>{[cv.email, cv.phone, cv.location].filter(Boolean).join(" · ")}</p>
          {cv.linkedin && <p>{cv.linkedin}</p>}
          {cv.portfolio && <p>{cv.portfolio}</p>}
        </div>

        {cv.order.map((section) => {
          if (!String(data[section]).trim()) return null;
          return (
            <section key={section} className="pro-cv-section">
              <h3>{labels[section]}</h3>
              {isRecordSection(section) ? (
                cv[section].map((entry, idx) => (
                  recordText([entry]) ? (
                    <div key={idx} className="pro-cv-entry">
                      <h4>{entry.title}</h4>
                      <p>{[entry.organization, entry.dates].filter(Boolean).join(" · ")}</p>
                      {entry.description && <p>{entry.description}</p>}
                    </div>
                  ) : null
                ))
              ) : (
                <p>{cv[section]}</p>
              )}
            </section>
          );
        })}
      </Paper>
    </div>
  );
}

function ProfessionalInvoice() {
  const [invoice, setInvoice] = useState<InvoiceState>(newInvoice);
  const [logo, setLogo] = useState("");
  const [logoError, setLogoError] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  function update<K extends keyof InvoiceState>(key: K, value: InvoiceState[K]) {
    setInvoice((c) => ({ ...c, [key]: value }));
    setConfirmed(false);
  }

  let totals = { subtotal: 0, discount: 0, taxable: 0, tax: 0, total: 0 };
  try {
    totals = calculateInvoice(invoice.items, invoice.discount, invoice.tax);
  } catch {
    // handled gracefully
  }

  function money(cents: number) {
    return formatMoney(cents, invoice.currency);
  }

  async function handleLogo(file: File) {
    try {
      setLogoError("");
      setLogo(await readLogo(file));
      setConfirmed(false);
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : "Could not read this logo.");
    }
  }

  return (
    <div className="pro-layout">
      <div className="pro-editor">
        <DraftControls kind="invoice" data={invoice} restore={(v) => { setInvoice(parseInvoiceDraft<InvoiceState>(v)); setConfirmed(false); }} />

        <Panel title="🎨 01 · Invoice Template & Branding" expanded>
          <div className="pro-templates">
            {invoiceTemplates.map((tpl) => (
              <button
                key={tpl}
                type="button"
                aria-pressed={invoice.template === tpl}
                onClick={() => update("template", tpl)}
              >
                {tpl}
              </button>
            ))}
          </div>

          <label className="pro-field">
            <span>Brand Accent Color</span>
            <input type="color" value={invoice.accent} onChange={(e) => update("accent", e.target.value)} />
          </label>

          <label className="pro-logo-upload">
            <ImagePlus size={22} />
            <span>Upload Company / Freelancer Logo</span>
            <small>PNG or JPG · Live in Preview & PDF</small>
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={(e) => {
                const f = e.currentTarget.files?.[0];
                e.currentTarget.value = "";
                if (f) void handleLogo(f);
              }}
            />
          </label>

          {logoError && <p className="pro-help" role="alert">{logoError}</p>}
          {logo && (
            <button type="button" onClick={() => setLogo("")}>
              <Trash2 size={14} /> Remove Uploaded Logo
            </button>
          )}
        </Panel>

        <Panel title="📄 02 · Document & Currency Details" expanded>
          <label className="pro-field">
            <span>Document Mode</span>
            <select value={invoice.mode} onChange={(e) => update("mode", e.target.value as InvoiceState["mode"])}>
              <option>Invoice</option>
              <option>Quotation</option>
            </select>
          </label>

          <Field label="Document #" value={invoice.number} change={(v) => update("number", v)} />
          <Field label="Issue Date" type="date" value={invoice.date} change={(v) => update("date", v)} />
          <Field label={invoice.mode === "Invoice" ? "Due Date" : "Valid Until"} type="date" value={invoice.due} change={(v) => update("due", v)} />

          <label className="pro-field">
            <span>Currency</span>
            <select value={invoice.currency} onChange={(e) => update("currency", e.target.value)}>
              {currencies.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </Panel>

        <Panel title="🏢 03 · Business & Client Information" expanded>
          <Field label="Your Business / Freelancer Name" value={invoice.company} change={(v) => update("company", v)} />
          <Field label="Business Address & Contacts" multiline value={invoice.companyDetails} change={(v) => update("companyDetails", v)} />
          <Field label="Client Name" value={invoice.customer} change={(v) => update("customer", v)} />
          <Field label="Client Address & Contacts" multiline value={invoice.customerDetails} change={(v) => update("customerDetails", v)} />
        </Panel>

        <Panel title="📦 04 · Line Items & Taxes" expanded>
          {invoice.items.map((item, idx) => (
            <div key={idx} className="pro-record">
              <Field
                label={"Item #" + (idx + 1) + " Description"}
                value={item.description}
                change={(d) =>
                  update("items", invoice.items.map((entry, p) => (p === idx ? { ...entry, description: d } : entry)))
                }
              />
              <div className="pro-two">
                <label className="pro-field">
                  <span>Quantity</span>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={item.quantity}
                    onChange={(e) =>
                      update("items", invoice.items.map((entry, p) => (p === idx ? { ...entry, quantity: e.target.valueAsNumber || 0 } : entry)))
                    }
                  />
                </label>
                <label className="pro-field">
                  <span>Unit Price ({invoice.currency})</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.price}
                    onChange={(e) =>
                      update("items", invoice.items.map((entry, p) => (p === idx ? { ...entry, price: e.target.valueAsNumber || 0 } : entry)))
                    }
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={invoice.items.length <= 1}
                onClick={() => update("items", invoice.items.filter((_, p) => p !== idx))}
              >
                <Trash2 size={14} /> Remove Item
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={() => update("items", [...invoice.items, { description: "", quantity: 1, price: 0 }])}
          >
            <Plus size={15} /> Add Line Item
          </button>

          <div className="pro-two">
            <label className="pro-field">
              <span>Discount %</span>
              <input
                type="number"
                min="0"
                max="100"
                value={invoice.discount}
                onChange={(e) => update("discount", e.target.valueAsNumber || 0)}
              />
            </label>
            <label className="pro-field">
              <span>Tax / GST %</span>
              <input
                type="number"
                min="0"
                max="100"
                value={invoice.tax}
                onChange={(e) => update("tax", e.target.valueAsNumber || 0)}
              />
            </label>
          </div>
        </Panel>

        <Panel title="💳 05 · Bank Details & Payment Notes">
          <Field label="Bank / Payment Instructions" multiline value={invoice.bank} change={(v) => update("bank", v)} />
          <Field label="Terms & Conditions" multiline value={invoice.terms} change={(v) => update("terms", v)} />
          <Field label="Authorized Signatory Name" value={invoice.signature} change={(v) => update("signature", v)} />
        </Panel>

        <div className="pro-review">
          <h3>Calculated Net Total</h3>
          <strong className="pro-score">{money(totals.total)}</strong>

          <label className="pro-confirm">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            <span>I verified the line items, currency ({invoice.currency}), discount and tax amounts.</span>
          </label>

          <button
            type="button"
            className="pro-primary"
            disabled={!confirmed}
            onClick={() => window.print()}
          >
            <Printer size={16} /> Print / Save Branded PDF
          </button>
        </div>
      </div>

      <Paper accent={invoice.accent} template={invoice.template}>
        <div className="pro-invoice-top">
          <div>
            {logo && <img className="pro-invoice-logo" src={logo} alt="Business logo" />}
            <h2>{invoice.company || "Your Business Name"}</h2>
            <p>{invoice.companyDetails}</p>
          </div>
          <div className="pro-invoice-meta">
            <h1>{invoice.mode}</h1>
            <p><strong>#{invoice.number || "INV-001"}</strong></p>
            <p>Issued: {invoice.date}</p>
            {invoice.due && <p>Due: {invoice.due}</p>}
          </div>
        </div>

        <div className="pro-customer">
          <h3>Billed To</h3>
          <strong>{invoice.customer || "Client Name"}</strong>
          <p>{invoice.customerDetails}</p>
        </div>

        <table className="pro-table">
          <thead>
            <tr>
              <th>Description</th>
              <th>Qty</th>
              <th>Price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, idx) => {
              let amount = "—";
              try { amount = money(lineTotal(item)); } catch { /* ignore */ }
              return (
                <tr key={idx}>
                  <td>{item.description || "Service / Item"}</td>
                  <td>{item.quantity}</td>
                  <td>{money(Math.round(item.price * 100))}</td>
                  <td>{amount}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="pro-totals">
          <p><span>Subtotal</span><strong>{money(totals.subtotal)}</strong></p>
          <p><span>Discount ({invoice.discount}%)</span><strong>−{money(totals.discount)}</strong></p>
          <p><span>Tax ({invoice.tax}%)</span><strong>{money(totals.tax)}</strong></p>
          <p className="pro-total"><span>Total Payable</span><strong>{money(totals.total)}</strong></p>
        </div>

        {invoice.bank && (
          <section className="pro-invoice-section">
            <h3>Payment Information</h3>
            <p>{invoice.bank}</p>
          </section>
        )}

        {invoice.terms && (
          <section className="pro-invoice-section">
            <h3>Terms & Conditions</h3>
            <p>{invoice.terms}</p>
          </section>
        )}

        {invoice.signature && (
          <div className="pro-signature">
            <strong>{invoice.signature}</strong>
            <p>Authorized Signatory</p>
          </div>
        )}
      </Paper>
    </div>
  );
}

export default function ProStudio({ mode }: { mode: "cv" | "invoice" }) {
  return (
    <section className="pro-studio">
      <div className="pro-heading">
        <div>
          <span className="pro-eyebrow">SOLVIUM / PROFESSIONAL DOCUMENT SUITE</span>
          <h1>{mode === "cv" ? "Professional CV & Resume Studio" : "Branded Invoice & Quotation Studio"}</h1>
          <p>
            {mode === "cv"
              ? "Choose from 3 ATS-optimized templates, live styling and instant selectable PDF print."
              : "Generate client-ready branded invoices with logos, discount/tax calculations and multi-currency support."}
          </p>
        </div>
        <span className="pro-free">Free · In-Browser Processing</span>
      </div>
      {mode === "cv" ? <ProfessionalCV /> : <ProfessionalInvoice />}
    </section>
  );
}
