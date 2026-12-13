import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AlertCircle, Check, Copy, FileUp, Info, AlertTriangle } from "lucide-react";
import type { NavSection, StudyDocument } from "../types/study";

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="study-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy via temporary textarea
      const el = document.createElement("textarea");
      el.value = text;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          <span className="text-emerald-700">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

export function AlertBanner({
  variant,
  title,
  message,
}: {
  variant: "error" | "warning" | "info" | "success";
  title?: string;
  message: string;
}) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    info: "border-indigo-200 bg-indigo-50/70 text-slate-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  }[variant];

  const Icon =
    variant === "error"
      ? AlertCircle
      : variant === "warning"
        ? AlertTriangle
        : variant === "success"
          ? Check
          : Info;

  const iconColor = {
    error: "text-red-600",
    warning: "text-amber-600",
    info: "text-indigo-600",
    success: "text-emerald-600",
  }[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${styles}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="space-y-0.5 leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        <p>{message}</p>
      </div>
    </div>
  );
}

export function EmptyDocNotice({
  toolName,
  onNavigate,
}: {
  toolName: string;
  onNavigate: (section: NavSection) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
        <FileUp className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-slate-900">
        Upload study material to use {toolName}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
        SmartStudy-AI grounds every answer, summary, quiz, and search result directly in your
        uploaded PDF notes. Upload a lecture deck, textbook chapter, or study guide to begin.
      </p>
      <div className="mt-6">
        <button
          type="button"
          onClick={() => onNavigate("upload")}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileUp className="h-4 w-4" aria-hidden="true" />
          Upload PDF Notes
        </button>
      </div>
    </div>
  );
}

export function PageRangeSelector({
  doc,
  startPage,
  endPage,
  onStartChange,
  onEndChange,
}: {
  doc: StudyDocument;
  startPage: number;
  endPage: number;
  onStartChange: (page: number) => void;
  onEndChange: (page: number) => void;
}) {
  const maxPage = doc.totalPages;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label
          htmlFor="start-page-input"
          className="block text-xs font-medium text-slate-700"
        >
          Start Page (1–{maxPage})
        </label>
        <input
          id="start-page-input"
          type="number"
          min={1}
          max={maxPage}
          value={startPage}
          onChange={(e) => {
            const val = Math.max(1, Math.min(maxPage, Number(e.target.value) || 1));
            onStartChange(val);
            if (val > endPage) onEndChange(val);
          }}
          className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </div>
      <div>
        <label
          htmlFor="end-page-input"
          className="block text-xs font-medium text-slate-700"
        >
          End Page (1–{maxPage})
        </label>
        <input
          id="end-page-input"
          type="number"
          min={startPage}
          max={maxPage}
          value={endPage}
          onChange={(e) => {
            const val = Math.max(startPage, Math.min(maxPage, Number(e.target.value) || startPage));
            onEndChange(val);
          }}
          className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </div>
    </div>
  );
}
