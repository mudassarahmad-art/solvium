
import {
  FileUser as SolviumCareerBuilderIcon,
  ScanLine as SolviumCareerAnalyzerIcon,
  Mail as SolviumLetterIcon,
  BriefcaseBusiness as SolviumMatcherIcon,
} from "lucide-react";

import {
  QrCode as SolviumQrIcon,
  Receipt as SolviumReceiptIcon,
  Wallet as SolviumWalletIcon,
} from "lucide-react";

import {
  Files as SolviumMergeIcon,
  Scissors as SolviumSplitIcon,
  Images as SolviumPhotoPdfIcon,
  PanelsTopLeft as SolviumOrganizeIcon,
  FileDown as SolviumPdfCompressIcon,
} from "lucide-react";

import {
  Minimize2 as SolviumCompressIcon,
  Scaling as SolviumResizeIcon,
  Repeat2 as SolviumConvertIcon,
  Crop as SolviumCropIcon,
  Contact as SolviumPassportIcon
} from "lucide-react";

import {
  AlignLeft,
  Braces,
  FileText,
  Image,
  BriefcaseBusiness,
  Wrench,
  Wallet,
  TextCursorInput
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

export const categories = [
  {
    id: "documents",
    name: "Document Arena",
    shortName: "Documents",
    color: "#ad91ff",
    icon: FileText
  },
  {
    id: "images",
    name: "Image Lab",
    shortName: "Images",
    color: "#51dff5",
    icon: Image
  },
  {
    id: "career",
    name: "Career Center",
    shortName: "Career",
    color: "#86a7ff",
    icon: BriefcaseBusiness
  },
  {
    id: "text",
    name: "Productivity Workshop",
    shortName: "Productivity",
    color: "#55e6b0",
    icon: Wrench
  },
  {
    id: "business",
    name: "Business HQ",
    shortName: "Business",
    color: "#ffcb7e",
    icon: Wallet
  }
] as const;

export type CategoryId =
  (typeof categories)[number]["id"];

export interface ToolDefinition {
  id: string;
  name: string;
  category: CategoryId;
  description: string;
  keywords: string[];
  icon: LucideIcon;
  xp: number;
  guide: string;
  example: string;
}

export const tools = [
  {
    id: "cv-builder",
    name: "Professional CV Builder",
    category: "career",
    description: "Build a professional CV with live preview, guided sections and a transparent readiness review.",
    keywords: [
      "cv", "resume", "student", "graduate",
      "job", "portfolio", "career", "ats", "builder"
    ],
    icon: SolviumCareerBuilderIcon,
    xp: 50,
    guide: "Choose your career profile, enter your genuine qualifications and experience, review the suggestions and save your CV as PDF.",
    example: "Build a student CV highlighting university projects and practical skills.",
  },
  {
    id: "cv-analyzer",
    name: "CV & Resume Analyzer",
    category: "career",
    description: "Review resume text for missing sections, weak descriptions and basic readability indicators.",
    keywords: [
      "resume analysis", "cv checker", "ats",
      "pdf", "docx", "career", "resume review"
    ],
    icon: SolviumCareerAnalyzerIcon,
    xp: 35,
    guide: "Upload a text-based PDF or DOCX, verify extracted text and review the rule-based suggestions.",
    example: "Check your CV for missing education and vague project descriptions.",
  },
  {
    id: "cover-letter",
    name: "Cover Letter Studio",
    category: "career",
    description: "Prepare a personalized, editable cover letter using your real qualifications and job information.",
    keywords: [
      "cover letter", "application", "job",
      "hiring", "employment", "letter", "graduate"
    ],
    icon: SolviumLetterIcon,
    xp: 30,
    guide: "Enter your target job and supporting experience, edit the generated draft and review it before saving.",
    example: "Prepare an application letter for a graduate internship.",
  },
  {
    id: "job-matcher",
    name: "Job Description Matcher",
    category: "career",
    description: "Compare your CV against job requirements and identify matched and missing keywords.",
    keywords: [
      "job description", "skills", "matching",
      "keyword", "cv", "resume", "job requirements"
    ],
    icon: SolviumMatcherIcon,
    xp: 30,
    guide: "Enter your resume and a job description, compare literal keyword coverage and identify relevant improvements.",
    example: "Compare a software developer CV against a frontend job description.",
  },

  {
    id: "qr-generator",
    name: "QR Portal Creator",
    category: "business",
    description: "Generate customizable QR codes for websites, text, Wi-Fi, email and contacts.",
    keywords: [
      "qr code", "qr generator", "wifi", "website",
      "contact card", "barcode", "png", "svg"
    ],
    icon: SolviumQrIcon,
    xp: 25,
    guide: "Choose a QR type, enter your content, customize colors and download a tested QR code.",
    example: "Create a QR code for your portfolio or business website.",
  },
  {
    id: "invoice-generator",
    name: "Invoice & Quotation Generator",
    category: "business",
    description: "Create professional invoices and quotations with automatic totals, tax and discounts.",
    keywords: [
      "invoice", "quotation", "bill", "receipt",
      "business", "freelancer", "PKR", "PDF", "tax"
    ],
    icon: SolviumReceiptIcon,
    xp: 35,
    guide: "Enter business and client details, add products or services, review totals and print or save your document as a PDF.",
    example: "Prepare a professional invoice for a freelance design project.",
  },
  {
    id: "freelance-calculator",
    name: "Freelance Payment Calculator",
    category: "business",
    description: "Estimate take-home earnings after platform fees, expenses and currency conversion.",
    keywords: [
      "freelance", "payment", "earnings", "income",
      "hourly", "fees", "exchange rate", "USD", "PKR"
    ],
    icon: SolviumWalletIcon,
    xp: 20,
    guide: "Enter your project earnings, fees and manual exchange rate to calculate estimated net income.",
    example: "Estimate a 500 USD project after platform fees and conversion into PKR.",
  },

  {
    id: "pdf-merger",
    name: "PDF Merger",
    category: "documents",
    description: "Combine PDF documents, rearrange pages and export one organized file.",
    keywords: [
      "merge pdf", "combine pdf", "join documents",
      "assignment", "multiple files", "attach pages"
    ],
    icon: SolviumMergeIcon,
    xp: 30,
    guide: "Choose two or more PDF documents. Arrange, rotate or remove pages. Assemble and download the combined PDF.",
    example: "Combine your assignment, cover page and supporting documents.",
  },
  {
    id: "pdf-splitter",
    name: "PDF Splitter",
    category: "documents",
    description: "Extract selected PDF pages or split documents into separate files.",
    keywords: [
      "split pdf", "extract pages", "separate documents",
      "pdf cutter", "page range", "zip"
    ],
    icon: SolviumSplitIcon,
    xp: 25,
    guide: "Choose a PDF document. Select pages or enter page ranges. Cut your ticket and download the result.",
    example: "Extract pages 1-3 and 7 from your notes.",
  },
  {
    id: "jpg-to-pdf",
    name: "JPG to PDF",
    category: "documents",
    description: "Turn multiple JPG and PNG images into an ordered PDF document.",
    keywords: [
      "jpg to pdf", "jpeg to pdf", "png to pdf",
      "photos", "image document", "assignment", "scan"
    ],
    icon: SolviumPhotoPdfIcon,
    xp: 25,
    guide: "Select JPG or PNG images. Arrange images and choose the page layout. Produce and download your PDF.",
    example: "Combine photographs of handwritten homework into one PDF.",
  },
  {
    id: "pdf-organizer",
    name: "PDF Page Organizer",
    category: "documents",
    description: "Reorder, rotate and remove PDF pages with a visual document wall.",
    keywords: [
      "organize pdf", "reorder pages", "rotate pdf",
      "delete pages", "sort pages", "arrange document"
    ],
    icon: SolviumOrganizeIcon,
    xp: 30,
    guide: "Choose a PDF document. Move, rotate or remove pages. Download the organized document.",
    example: "Correct the order of scanned lecture notes.",
  },
  {
    id: "pdf-compressor",
    name: "PDF Compressor",
    category: "documents",
    description: "Reduce PDF size with structural or image-based compression options.",
    keywords: [
      "compress pdf", "reduce pdf size", "smaller pdf",
      "optimize document", "email attachment", "kb", "mb"
    ],
    icon: SolviumPdfCompressIcon,
    xp: 30,
    guide: "Choose a PDF and compression method. Review quality and document preservation options. Compare the actual output size before downloading.",
    example: "Try reducing a scanned document before submitting it online.",
  },


  {
    id: "image-compressor",
    name: "Image Compressor",
    category: "images",
    description:
      "Reduce image file size using adjustable quality and optional target KB or MB.",
    keywords: [
      "compress image",
      "compress jpg",
      "reduce photo size",
      "50kb",
      "100kb",
      "200kb",
      "image quality",
      "photo compression"
    ],
    icon: SolviumCompressIcon,
    xp: 25,
    guide:
      "Select a JPG, PNG or WebP image. Choose an output format, adjust maximum quality and optionally enter a target size. Generate the result and check its actual file size before downloading.",
    example:
      "Try reducing a university admission photograph to approximately 100 KB. If the target cannot be reached, resize the image first."
  },
  {
    id: "image-resizer",
    name: "Image Resizer",
    category: "images",
    description:
      "Resize images by pixels or percentage with optional aspect-ratio protection.",
    keywords: [
      "resize photo",
      "image size",
      "pixels",
      "dimensions",
      "instagram",
      "facebook",
      "youtube",
      "linkedin",
      "photo width height"
    ],
    icon: SolviumResizeIcon,
    xp: 20,
    guide:
      "Upload an image, enter dimensions or select a percentage. Keep the aspect ratio locked to avoid distortion, or choose a social preset and use the crop controls.",
    example:
      "Create a 1280 by 720 pixel YouTube thumbnail from a larger photograph."
  },
  {
    id: "image-converter",
    name: "Image Format Converter",
    category: "images",
    description:
      "Convert between JPG, PNG and WebP with transparent-area handling.",
    keywords: [
      "jpg to png",
      "png to jpg",
      "webp to jpg",
      "jpg to webp",
      "convert image",
      "image format"
    ],
    icon: SolviumConvertIcon,
    xp: 20,
    guide:
      "Choose your image, select the destination format and review transparency settings. JPG cannot preserve transparent pixels, so choose a background fill when converting.",
    example:
      "Convert a WebP image to JPG for a website or application that does not accept WebP."
  },
  {
    id: "image-cropper",
    name: "Image Crop Studio",
    category: "images",
    description:
      "Frame your photograph with adjustable crop dimensions, zoom and positioning.",
    keywords: [
      "crop image",
      "square photo",
      "crop picture",
      "aspect ratio",
      "portrait",
      "crop instagram"
    ],
    icon: SolviumCropIcon,
    xp: 25,
    guide:
      "Choose a crop aspect ratio or enter custom output dimensions. Zoom in and move the image inside the frame using touch, mouse or range controls.",
    example:
      "Create a square social media profile photograph while keeping your face centered."
  },
  {
    id: "passport-photo",
    name: "Passport & Document Photo Resizer",
    category: "images",
    description:
      "Prepare document photographs using custom dimensions and positioning controls.",
    keywords: [
      "passport photo",
      "document photo",
      "admission photo",
      "35x45",
      "600x600",
      "2x2",
      "application picture"
    ],
    icon: SolviumPassportIcon,
    xp: 25,
    guide:
      "Choose the dimensions required by your application. Position the photograph inside the frame, adjust the zoom and inspect the output. Confirm all official requirements separately.",
    example:
      "Prepare a 600 by 600 pixel photograph for an application that requests those dimensions."
  },

  {
    id: "word-counter",
    name: "Word & Character Counter",
    category: "text",
    description:
      "Measure words, characters, paragraphs and estimated reading time.",
    keywords: [
      "count words",
      "essay length",
      "reading time",
      "character limit",
      "paragraphs",
      "sentences"
    ],
    icon: TextCursorInput,
    xp: 15,
    guide:
      "Paste or type a passage. The reading dashboard updates immediately. Export a report when you are finished.",
    example:
      "Check whether an assignment is within its word limit or estimate how long an article takes to read."
  },
  {
    id: "text-cleaner",
    name: "Text Cleaner & Formatter",
    category: "text",
    description:
      "Repair messy copied text and compare each transformation.",
    keywords: [
      "remove spaces",
      "duplicate lines",
      "uppercase",
      "lowercase",
      "title case",
      "remove line breaks",
      "clean copied text"
    ],
    icon: AlignLeft,
    xp: 20,
    guide:
      "Paste the original text and select repair operations. Compare the live result before copying or downloading it.",
    example:
      "Remove repeated lines and extra spaces from text copied from a document."
  },
  {
    id: "json-formatter",
    name: "JSON Formatter & Validator",
    category: "text",
    description:
      "Inspect JSON syntax, format structured data or create compact output.",
    keywords: [
      "pretty print",
      "validate json",
      "minify json",
      "json error",
      "format data",
      "developer"
    ],
    icon: Braces,
    xp: 20,
    guide:
      "Enter JSON and select a formatting mode. Syntax errors appear beside the input instead of producing an invalid download.",
    example:
      "Turn a compact API response into readable, indented JSON."
  }
] as const satisfies readonly ToolDefinition[];

export type ToolId = (typeof tools)[number]["id"];

export function getCategory(id: CategoryId) {
  return categories.find(category => category.id === id)!;
}

export function getTool(id: string) {
  return tools.find(tool => tool.id === id);
}

function normalize(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function searchTools(
  query: string,
  category?: CategoryId
) {
  const normalized = normalize(query);

  const terms = normalized
    .split(/\s+/)
    .filter(Boolean);

  return tools
    .filter(tool => !category || tool.category === category)
    .map(tool => {
      const title = normalize(tool.name);

      const searchIndex = normalize([
        tool.name,
        tool.description,
        getCategory(tool.category).name,
        ...tool.keywords
      ].join(" "));

      if (!terms.every(term => searchIndex.includes(term))) {
        return { tool, score: -1 };
      }

      const score =
        (title === normalized ? 100 : 0) +
        (title.startsWith(normalized) ? 30 : 0) +
        terms.reduce(
          (sum, term) => sum + (title.includes(term) ? 10 : 1),
          0
        );

      return { tool, score };
    })
    .filter(result => result.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map(result => result.tool);
}