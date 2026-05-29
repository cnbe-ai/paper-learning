// Copies the pdf.js worker into /public so it can be served statically and
// matched exactly to the installed pdfjs-dist version (avoids CDN/version drift).
import { copyFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const candidates = [
  "node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  "node_modules/pdfjs-dist/build/pdf.worker.mjs",
];

const src = candidates.map((c) => resolve(root, c)).find((p) => existsSync(p));
if (!src) {
  console.warn("[copy-pdf-worker] pdfjs-dist worker not found; skipping.");
  process.exit(0);
}

const destDir = resolve(root, "public");
const dest = resolve(destDir, "pdf.worker.min.mjs");
await mkdir(destDir, { recursive: true });
await copyFile(src, dest);
console.log(`[copy-pdf-worker] copied worker -> ${dest}`);
