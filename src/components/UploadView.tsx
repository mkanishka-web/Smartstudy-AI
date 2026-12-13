import { useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileUp,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { NavSection, StudyDocument } from "../types/study";
import { AlertBanner, formatBytes, formatTime } from "./StudyComponents";

interface UploadViewProps {
  activeDoc: StudyDocument | null;
  documents: StudyDocument[];
  onUploadSuccess: (doc: StudyDocument) => void;
  onSelectActiveDoc: (docId: string) => void;
  onNavigate: (section: NavSection) => void;
}

export function UploadView({
  activeDoc,
  documents,
  onUploadSuccess,
  onSelectActiveDoc,
  onNavigate,
}: UploadViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [previewPage, setPreviewPage] = useState(1);

  async function processSelectedFile(file: File) {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setErrorMsg("Unsupported file format. Please choose a valid .pdf study document.");
      return;
    }

    if (file.size === 0) {
      setErrorMsg("The selected PDF file is empty (0 bytes).");
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setErrorMsg("File exceeds the 25 MB upload limit. Please upload a smaller PDF.");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/pdf/upload", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as { document?: StudyDocument; error?: string };

      if (!response.ok || !data.document) {
        setErrorMsg(data.error ?? "Could not extract text from this PDF. Please try another file.");
        return;
      }

      onUploadSuccess(data.document);
      setPreviewPage(1);
      setSuccessMsg(
        `Processed "${data.document.filename}" (${data.document.totalPages} pages, ${data.document.readablePages} with selectable text).`
      );
    } catch {
      setErrorMsg("Network error while uploading your PDF. Please check your connection and retry.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  const currentPageObj = activeDoc
    ? activeDoc.pages[Math.min(Math.max(previewPage - 1, 0), activeDoc.pages.length - 1)]
    : null;

  return (
    <div className="space-y-6">
      {/* Instructions Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="font-display text-xl font-bold text-slate-900">Upload Study Material</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Upload your lecture notes, textbook chapters, or syllabus PDFs (up to 25 MB). SmartStudy-AI
          extracts text page by page so every answer, summary, quiz, and search result stays grounded
          in your actual notes.
        </p>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const droppedFile = e.dataTransfer.files?.[0];
            if (droppedFile) void processSelectedFile(droppedFile);
          }}
          className={`mt-5 rounded-xl border border-dashed p-8 text-center transition-colors ${
            isDragging
              ? "border-indigo-500 bg-indigo-50/70"
              : "border-slate-300 bg-slate-50/60 hover:border-slate-400"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => {
              const selected = e.target.files?.[0];
              if (selected) void processSelectedFile(selected);
            }}
            className="hidden"
            id="pdf-upload-input"
          />

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white border border-slate-200 text-indigo-700">
            {isUploading ? (
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            ) : (
              <FileUp className="h-6 w-6" aria-hidden="true" />
            )}
          </div>

          <h2 className="mt-4 font-display text-base font-semibold text-slate-900">
            {isUploading
              ? "Extracting text from PDF pages..."
              : activeDoc
                ? "Upload or replace your study PDF"
                : "Drop your PDF here, or browse from your device"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Accepts selectable-text PDF files up to 25 MB
          </p>

          <div className="mt-5">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activeDoc ? (
                <>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Replace / Upload New PDF</span>
                </>
              ) : (
                <>
                  <FileUp className="h-4 w-4" aria-hidden="true" />
                  <span>Select PDF File</span>
                </>
              )}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4">
            <AlertBanner variant="error" title="Upload failed" message={errorMsg} />
          </div>
        )}
        {successMsg && (
          <div className="mt-4">
            <AlertBanner variant="success" title="PDF processed" message={successMsg} />
          </div>
        )}
      </div>

      {/* Session Document Switcher (if multiple uploaded) */}
      {documents.length > 1 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-700">
            Uploaded Documents in Current Session ({documents.length})
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {documents.map((doc) => {
              const isSelected = activeDoc?.id === doc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    onSelectActiveDoc(doc.id);
                    setPreviewPage(1);
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? "border-indigo-300 bg-indigo-50 text-indigo-800"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="max-w-[220px] truncate">{doc.filename}</span>
                  <span className="text-slate-400 tabular-nums">({doc.totalPages}p)</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Document Details & Page Preview */}
      {activeDoc && (
        <div className="space-y-6">
          {/* Scanned / OCR Warning */}
          {activeDoc.isScannedOnly ? (
            <AlertBanner
              variant="warning"
              title="Scanned or image-only PDF detected"
              message="OCR is not currently supported for image-only or scanned PDFs. This file contains little or no selectable text, so AI answers, summaries, and quizzes cannot be generated from it. Please upload a PDF with selectable text."
            />
          ) : (
            activeDoc.scannedPageNumbers.length > 0 && (
              <AlertBanner
                variant="warning"
                title="Some pages appear to be scanned images"
                message={`Pages ${activeDoc.scannedPageNumbers.join(", ")} had minimal selectable text (OCR is not supported). All other ${activeDoc.readablePages} pages were extracted cleanly and are ready for study tools.`}
              />
            )
          )}

          {/* Metadata Summary Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <h2 className="truncate font-display text-lg font-semibold text-slate-900">
                  {activeDoc.filename}
                </h2>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {formatBytes(activeDoc.fileSizeBytes)}
                  <span aria-hidden="true"> · </span>
                  {activeDoc.totalPages} total pages
                  <span aria-hidden="true"> · </span>
                  {activeDoc.readablePages} readable pages
                  <span aria-hidden="true"> · </span>
                  {activeDoc.totalCharacters.toLocaleString()} characters
                  <span aria-hidden="true"> · </span>
                  Uploaded {formatTime(activeDoc.uploadedAt)}
                </p>
              </div>
              {!activeDoc.isScannedOnly && (
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate("exam-answer")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-800 whitespace-nowrap cursor-pointer"
                  >
                    <span>Generate Exam Answers</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("summary")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                  >
                    <span>Chapter Summary</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Extracted Text Preview */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Extracted Content Preview
                </h3>
                <p className="text-xs text-slate-500">
                  Inspect the text extracted from each page of your PDF
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={previewPage <= 1}
                  onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-1.5 text-xs text-slate-700 tabular-nums">
                  <span>Page</span>
                  <input
                    type="number"
                    min={1}
                    max={activeDoc.pages.length}
                    value={previewPage}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 1;
                      setPreviewPage(Math.max(1, Math.min(activeDoc.pages.length, val)));
                    }}
                    aria-label="Preview page number"
                    className="w-14 rounded-md border border-slate-200 px-2 py-1 text-center text-xs font-medium text-slate-900 tabular-nums"
                  />
                  <span>of {activeDoc.pages.length}</span>
                </div>
                <button
                  type="button"
                  disabled={previewPage >= activeDoc.pages.length}
                  onClick={() =>
                    setPreviewPage((p) => Math.min(activeDoc.pages.length, p + 1))
                  }
                  aria-label="Next page"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {currentPageObj && (
              <div className="mt-4">
                {currentPageObj.isLikelyScanned ? (
                  <AlertBanner
                    variant="warning"
                    message={`Page ${currentPageObj.pageNumber} contains little or no selectable text (likely a diagram or scanned image).`}
                  />
                ) : (
                  <div className="max-h-96 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
                    {currentPageObj.text}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
