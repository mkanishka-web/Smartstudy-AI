import path from "node:path";
import { pathToFileURL } from "node:url";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PdfPage, StudyDocument } from "../src/types/study.ts";

// Point PDF.js workerSrc to the legacy worker module for Node compatibility
const workerPath = path.resolve(
  process.cwd(),
  "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"
);
pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;

const MAX_PAGES_TO_EXTRACT = 250;
const MIN_READABLE_PAGE_CHARS = 25;
const MIN_TOTAL_READABLE_CHARS = 60;

export class PdfValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "PdfValidationError";
    this.statusCode = statusCode;
  }
}

function cleanPageText(rawItems: Array<{ str?: string; hasEOL?: boolean }>): string {
  const parts: string[] = [];
  for (const item of rawItems) {
    const str = item.str ?? "";
    if (!str) {
      if (item.hasEOL) parts.push("\n");
      continue;
    }
    parts.push(str);
    parts.push(item.hasEOL ? "\n" : " ");
  }

  return parts
    .join("")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export async function extractPdfDocument(
  fileBuffer: Buffer,
  filename: string,
  fileSizeBytes: number
): Promise<StudyDocument> {
  if (!fileBuffer || fileBuffer.length === 0) {
    throw new PdfValidationError("The uploaded PDF file is empty (0 bytes). Please choose a valid PDF.");
  }

  // Verify %PDF header within first 1024 bytes
  const headerSlice = fileBuffer.subarray(0, 1024).toString("latin1");
  if (!headerSlice.includes("%PDF-")) {
    throw new PdfValidationError(
      "This file does not appear to be a valid PDF document. Please upload a standard .pdf file."
    );
  }

  let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
  let pdfDoc: Awaited<ReturnType<typeof pdfjsLib.getDocument>["promise"]>;
  try {
    const uint8Data = new Uint8Array(fileBuffer);
    loadingTask = pdfjsLib.getDocument({
      data: uint8Data,
      useSystemFonts: true,
      verbosity: 0,
    });
    pdfDoc = await loadingTask.promise;
  } catch (err: unknown) {
    if (loadingTask) {
      await loadingTask.destroy().catch(() => {});
    }
    const message = err instanceof Error ? err.message.toLowerCase() : "";
    if (message.includes("password")) {
      throw new PdfValidationError(
        "This PDF is password-protected. Please remove the password protection and re-upload."
      );
    }
    throw new PdfValidationError(
      "Unable to read this PDF file. It may be corrupted or use an unsupported PDF encoding."
    );
  }

  const totalPages = pdfDoc.numPages;
  if (!totalPages || totalPages < 1) {
    await pdfDoc.cleanup().catch(() => {});
    await loadingTask.destroy().catch(() => {});
    throw new PdfValidationError("The PDF contains zero pages.");
  }

  const pagesToProcess = Math.min(totalPages, MAX_PAGES_TO_EXTRACT);
  const pages: PdfPage[] = [];
  const scannedPageNumbers: number[] = [];
  let readablePages = 0;
  let totalCharacters = 0;

  try {
    for (let pageNum = 1; pageNum <= pagesToProcess; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const text = cleanPageText(
        textContent.items as Array<{ str?: string; hasEOL?: boolean }>
      );
      const nonWhitespaceCount = text.replace(/\s+/g, "").length;
      const isLikelyScanned = nonWhitespaceCount < MIN_READABLE_PAGE_CHARS;

      if (isLikelyScanned) {
        scannedPageNumbers.push(pageNum);
      } else {
        readablePages += 1;
      }

      totalCharacters += text.length;
      pages.push({
        pageNumber: pageNum,
        text,
        charCount: text.length,
        isLikelyScanned,
      });
    }
  } finally {
    await pdfDoc.cleanup().catch(() => {});
    await loadingTask.destroy().catch(() => {});
  }

  const isScannedOnly =
    readablePages === 0 || totalCharacters < MIN_TOTAL_READABLE_CHARS;

  return {
    id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    filename,
    fileSizeBytes,
    totalPages,
    readablePages,
    totalCharacters,
    isScannedOnly,
    scannedPageNumbers,
    uploadedAt: new Date().toISOString(),
    pages,
  };
}
