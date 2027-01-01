const fs = require("fs");
const path = require("path");

const origin = (process.env.SITE_URL || "https://tasknova.favoritein567.workers.dev").replace(/\/+$/, "");
const distDir = path.join(process.cwd(), "dist");
const indexHtmlPath = path.join(distDir, "index.html");

if (!fs.existsSync(indexHtmlPath)) {
  console.warn("generate-seo: dist/index.html not found, skipping SEO generation.");
  process.exit(0);
}

const template = fs.readFileSync(indexHtmlPath, "utf8");

const tools = [
  { id: "pdf-merger", title: "PDF Merger", desc: "Merge multiple PDF documents into a single file directly in your browser." },
  { id: "pdf-splitter", title: "PDF Splitter", desc: "Extract specific pages or split PDF documents into separate files locally." },
  { id: "jpg-to-pdf", title: "JPG to PDF Converter", desc: "Convert images to clean, structured PDF files with custom margins and sizing." },
  { id: "pdf-organizer", title: "PDF Organizer", desc: "Reorder, rotate, and delete PDF pages visually with instant local export." },
  { id: "pdf-compressor", title: "PDF Compressor", desc: "Reduce PDF document file size with structural and raster options locally." },
  { id: "image-compressor", title: "Image Compressor", desc: "Compress JPEG, PNG, and WebP images to exact target file sizes in your browser." },
  { id: "image-resizer", title: "Image Resizer", desc: "Resize images by exact pixel dimensions or percentage with aspect ratio lock." },
  { id: "image-converter", title: "Image Converter", desc: "Convert between JPEG, PNG, and WebP formats with full transparency handling." },
  { id: "image-cropper", title: "Image Cropper", desc: "Crop photos with custom aspect ratios, free crop, and live preview." },
  { id: "passport-photo", title: "Passport Photo Maker", desc: "Format and position ID photos to standard passport dimensions locally." },
  { id: "cv-builder", title: "CV Builder & Resume Studio", desc: "Build ATS-friendly professional resumes with live multipage preview and PDF export." },
  { id: "cv-analyzer", title: "CV & Resume Analyzer", desc: "Audit resume structure, bullet points, dates, and ATS compatibility locally." },
  { id: "cover-letter", title: "Cover Letter Generator", desc: "Write targeted, professional cover letters with customizable templates and PDF export." },
  { id: "job-matcher", title: "Job Description Matcher", desc: "Compare resumes against job postings for keyword and skills coverage." },
  { id: "word-counter", title: "Word & Character Counter", desc: "Count words, characters, sentences, paragraphs, and estimated reading time." },
  { id: "text-cleaner", title: "Text Cleaner & Formatter", desc: "Strip excess whitespace, normalize line breaks, remove duplicates, and fix case." },
  { id: "json-formatter", title: "JSON Formatter & Validator", desc: "Validate, prettify, minify, and inspect JSON with syntax error detection." },
  { id: "qr-generator", title: "QR Code Generator", desc: "Generate custom QR codes for URLs, text, Wi-Fi, and contacts in PNG and SVG." },
  { id: "invoice-generator", title: "Invoice & Quotation Studio", desc: "Create professional client invoices with multi-currency, tax, discount, and PDF export." },
  { id: "freelance-calculator", title: "Freelance Rate & Profit Calculator", desc: "Calculate project margins, platform fees, and effective hourly rates." }
];

const staticPages = [
  { path: "explore", title: "Explore All Tools", desc: "Browse all 20 everyday digital utilities on Solvium." },
  { path: "about", title: "About Solvium", desc: "Learn about Solvium — free, private, client-side digital utility universe." },
  { path: "privacy", title: "Privacy Policy", desc: "Solvium processes files entirely in your browser. Zero telemetry on your files." },
  { path: "terms", title: "Terms of Service", desc: "Solvium terms of use for personal and professional productivity." }
];

function injectMeta(html, title, desc, canonicalUrl, noindex = false) {
  let res = html;
  res = res.replace(/<title>[^<]*<\/title>/i, `<title>${title} | Solvium<\/title>`);
  
  const metaBlock = [
    `<meta name="description" content="${desc.replace(/"/g, '&quot;')}">`,
    noindex ? '<meta name="robots" content="noindex, nofollow">' : '<meta name="robots" content="index, follow">',
    `<link rel="canonical" href="${canonicalUrl}">`,
    `<meta property="og:title" content="${title} | Solvium">`,
    `<meta property="og:description" content="${desc.replace(/"/g, '&quot;')}">`,
    `<meta property="og:url" content="${canonicalUrl}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Solvium">',
    '<meta name="twitter:card" content="summary_large_image">'
  ].join("\n    ");

  res = res.replace("</head>", `    ${metaBlock}\n  </head>`);
  return res;
}

let generated = 0;

// Generate tool pages
for (const tool of tools) {
  const toolDir = path.join(distDir, "tools", tool.id);
  if (!fs.existsSync(toolDir)) fs.mkdirSync(toolDir, { recursive: true });
  const toolUrl = `${origin}/tools/${tool.id}`;
  const toolHtml = injectMeta(template, tool.title, tool.desc, toolUrl);
  fs.writeFileSync(path.join(toolDir, "index.html"), toolHtml, "utf8");
  generated++;
}

// Generate static pages
for (const p of staticPages) {
  const pageDir = path.join(distDir, p.path);
  if (!fs.existsSync(pageDir)) fs.mkdirSync(pageDir, { recursive: true });
  const pageUrl = `${origin}/${p.path}`;
  const pageHtml = injectMeta(template, p.title, p.desc, pageUrl);
  fs.writeFileSync(path.join(pageDir, "index.html"), pageHtml, "utf8");
  generated++;
}

// Noindex routes (my-space, missions)
for (const noindexRoute of ["my-space", "missions"]) {
  const routeDir = path.join(distDir, noindexRoute);
  if (!fs.existsSync(routeDir)) fs.mkdirSync(routeDir, { recursive: true });
  const routeUrl = `${origin}/${noindexRoute}`;
  const routeHtml = injectMeta(template, noindexRoute === "my-space" ? "My Space" : "Missions", "User local workspace", routeUrl, true);
  fs.writeFileSync(path.join(routeDir, "index.html"), routeHtml, "utf8");
  generated++;
}

// Generate sitemap.xml
const sitemapUrls = [
  `  <url><loc>${origin}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
  `  <url><loc>${origin}/explore</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
  ...tools.map(t => `  <url><loc>${origin}/tools/${t.id}</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>`),
  `  <url><loc>${origin}/about</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>`,
  `  <url><loc>${origin}/privacy</loc><changefreq>yearly</changefreq><priority>0.3</priority></url>`,
  `  <url><loc>${origin}/terms</loc><changefreq>yearly</changefreq><priority>0.3</priority></url>`
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.join("\n")}
</urlset>\n`;

fs.writeFileSync(path.join(distDir, "sitemap.xml"), sitemap, "utf8");

// Generate robots.txt
const robots = `User-agent: *
Allow: /
Disallow: /my-space
Disallow: /missions

Sitemap: ${origin}/sitemap.xml\n`;

fs.writeFileSync(path.join(distDir, "robots.txt"), robots, "utf8");

console.log(` + SEO: Generated ${generated} entrypoints, sitemap.xml, and robots.txt for ${origin}`);
