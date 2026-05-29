"use client";

import * as pdfjsLib from "pdfjs-dist";

// The worker file is copied into /public by scripts/copy-pdf-worker.mjs
// (runs automatically on `npm install` / `npm run dev`).
if (typeof window !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
}

export interface ExtractedPdf {
  text: string;
  pageCount: number;
  title: string;
}

/** Extract plain text + metadata from a PDF File chosen by the user. */
export async function extractPdf(file: File): Promise<ExtractedPdf> {
  const data = await file.arrayBuffer();
  const doc = await pdfjsLib.getDocument({ data }).promise;
  const pageCount = doc.numPages;
  const parts: string[] = [];

  for (let i = 1; i <= pageCount; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (pageText) parts.push(pageText);
  }

  const text = parts.join("\n\n");
  const title = await deriveTitle(doc, file.name, text);
  await doc.cleanup();
  return { text, pageCount, title };
}

async function deriveTitle(
  doc: pdfjsLib.PDFDocumentProxy,
  fileName: string,
  text: string,
): Promise<string> {
  try {
    const meta = await doc.getMetadata();
    const info = meta.info as { Title?: string } | undefined;
    const metaTitle = info?.Title?.trim();
    if (metaTitle && metaTitle.length > 3) return metaTitle;
  } catch {
    // ignore metadata errors
  }
  // Fall back to the first meaningful line of text.
  const firstLine = text.split(/\s{2,}|\n/).find((s) => s.trim().length > 8);
  if (firstLine) return firstLine.trim().slice(0, 120);
  return fileName.replace(/\.pdf$/i, "");
}
