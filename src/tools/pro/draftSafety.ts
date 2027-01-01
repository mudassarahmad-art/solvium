import { currencies, invoiceTemplates, templates } from "./proEngine";

type Data = Record<string, unknown>;

function check(ok: boolean): void {
  if (!ok) throw new Error("This draft file is damaged or incomplete.");
}
function object(value: unknown): Data {
  check(!!value && typeof value === "object" && !Array.isArray(value));
  return value as Data;
}
function text(value: unknown): string {
  check(typeof value === "string" && value.length <= 20000);
  return value as string;
}
function num(value: unknown, max: number): number {
  check(typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max);
  return value as number;
}
function pick(value: unknown, allowed: readonly string[]): string {
  check(typeof value === "string" && allowed.includes(value));
  return value as string;
}
function list(value: unknown): unknown[] {
  check(Array.isArray(value) && value.length <= 100);
  return value as unknown[];
}
function texts(source: Data, keys: string[]): Data {
  return Object.fromEntries(keys.map((key) => [key, text(source[key])]));
}
function color(value: unknown): string {
  check(/^#[0-9a-fA-F]{6}$/.test(text(value)));
  return value as string;
}

export function parseCVDraft<T>(value: unknown): T {
  const d = object(value);
  const records = (v: unknown) =>
    list(v).map((entry) => texts(object(entry), ["title", "organization", "dates", "description"]));
  const sections = ["summary", "education", "projects", "experience", "skills",
    "certifications", "achievements", "volunteer", "languages"];
  return {
    ...texts(d, ["name", "email", "phone", "location", "title", "linkedin", "portfolio",
      "summary", "skills", "certifications", "achievements", "languages", "volunteer"]),
    profile: pick(d.profile, ["Student", "Fresh graduate", "Experienced professional",
      "Freelancer", "Career changer"]),
    education: records(d.education),
    experience: records(d.experience),
    projects: records(d.projects),
    order: list(d.order).map((s) => pick(s, sections)),
    template: pick(d.template, templates),
    accent: color(d.accent),
    font: pick(d.font, ["Arial", "Georgia", "Verdana", "Times New Roman"]),
    spacing: num(d.spacing, 100),
  } as T;
}

export function parseInvoiceDraft<T>(value: unknown): T {
  const d = object(value);
  return {
    ...texts(d, ["company", "companyDetails", "customer", "customerDetails", "number",
      "date", "due", "bank", "terms", "notes", "signature"]),
    mode: pick(d.mode, ["Invoice", "Quotation"]),
    template: pick(d.template, invoiceTemplates),
    accent: color(d.accent),
    currency: pick(d.currency, currencies),
    discount: num(d.discount, 100),
    tax: num(d.tax, 100),
    items: list(d.items).map((entry) => {
      const item = object(entry);
      return {
        description: text(item.description),
        quantity: num(item.quantity, 10000),
        price: num(item.price, 100000000),
      };
    }),
  } as T;
}

export async function readLogo(file: File): Promise<string> {
  if (file.size > 2 * 1024 * 1024) throw new Error("Logo must be 2 MB or smaller.");
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const png = head[0] === 137 && head[1] === 80 && head[2] === 78 && head[3] === 71;
  const jpg = head[0] === 255 && head[1] === 216 && head[2] === 255;
  if (!png && !jpg) throw new Error("Logo must be a real PNG or JPG image.");
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("This image is damaged and cannot be used.");
  });
  const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not process this logo.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL(png ? "image/png" : "image/jpeg", 0.92);
}
