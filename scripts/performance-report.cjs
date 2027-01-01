const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const distAssets = path.join(process.cwd(), "dist", "assets");
if (!fs.existsSync(distAssets)) {
  console.warn("performance-report: dist/assets not found, skipping.");
  process.exit(0);
}

const files = fs.readdirSync(distAssets);
const report = [];

for (const file of files) {
  const filePath = path.join(distAssets, file);
  const stat = fs.statSync(filePath);
  if (stat.isFile()) {
    const rawSize = stat.size;
    const content = fs.readFileSync(filePath);
    const gzipSize = zlib.gzipSync(content).length;
    report.push({
      file,
      rawKb: (rawSize / 1024).toFixed(2),
      gzipKb: (gzipSize / 1024).toFixed(2),
      rawBytes: rawSize
    });
  }
}

report.sort((a, b) => b.rawBytes - a.rawBytes);

console.log("\n========================================");
console.log(" SOLVIUM BUNDLE PERFORMANCE REPORT      ");
console.log("========================================");
for (const item of report.slice(0, 12)) {
  console.log(`  ${item.file.padEnd(42)} ${item.rawKb.padStart(8)} kB (gzip: ${item.gzipKb.padStart(7)} kB)`);
}
console.log("========================================\n");

fs.writeFileSync(
  path.join(process.cwd(), "performance-report.json"),
  JSON.stringify({ timestamp: new Date().toISOString(), totalFiles: report.length, topAssets: report }, null, 2),
  "utf8"
);
