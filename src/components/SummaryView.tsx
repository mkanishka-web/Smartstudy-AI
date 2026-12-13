import { useEffect, useState } from "react";
import { BookOpen, Loader2 } from "lucide-react";
import type { ChapterSummaryResult, NavSection, StudyDocument } from "../types/study";
import {
  AlertBanner,
  CopyButton,
  EmptyDocNotice,
  PageRangeSelector,
} from "./StudyComponents";

interface SummaryViewProps {
  activeDoc: StudyDocument | null;
  onNavigate: (section: NavSection) => void;
  onLogActivity: (title: string, detail: string) => void;
}

export function SummaryView({
  activeDoc,
  onNavigate,
  onLogActivity,
}: SummaryViewProps) {
  const [startPage, setStartPage] = useState(1);
  const [endPage, setEndPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<ChapterSummaryResult | null>(null);

  useEffect(() => {
    if (activeDoc) {
      setStartPage(1);
      setEndPage(Math.min(10, activeDoc.totalPages));
      setSummary(null);
      setErrorMsg(null);
    }
  }, [activeDoc?.id]);

  if (!activeDoc || activeDoc.isScannedOnly) {
    return (
      <div className="space-y-4">
        {activeDoc?.isScannedOnly && (
          <AlertBanner
            variant="warning"
            title="Readable text required"
            message="The active PDF appears to be scanned/image-only without selectable text. Please upload a readable PDF document."
          />
        )}
        <EmptyDocNotice toolName="Chapter Summary" onNavigate={onNavigate} />
      </div>
    );
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDoc) return;

    setErrorMsg(null);
    setIsLoading(true);
    try {
      const response = await fetch("/api/study/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startPage,
          endPage,
          pages: activeDoc.pages,
        }),
      });

      const data = (await response.json()) as {
        summary?: ChapterSummaryResult;
        error?: string;
      };

      if (!response.ok || !data.summary) {
        setErrorMsg(data.error ?? "Failed to generate chapter summary. Please try again.");
        return;
      }

      setSummary(data.summary);
      onLogActivity(
        `Summarized pages ${startPage}–${endPage}`,
        `${data.summary.title} (${activeDoc.filename})`
      );
    } catch {
      setErrorMsg("Network error while generating summary. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  const copyPayload = summary
    ? summary.markdownSummary ||
      [
        `# ${summary.title}`,
        "",
        summary.overview,
        "",
        "## Key Concepts",
        ...summary.keyConcepts.map((c) => `- **${c.concept}**: ${c.explanation}`),
        "",
        "## Key Definitions",
        ...summary.definitions.map((d) => `- **${d.term}**: ${d.definition}`),
        "",
        "## Important Exam Points",
        ...summary.importantPoints.map((p) => `- ${p}`),
      ].join("\n")
    : "";

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="font-display text-xl font-bold text-slate-900">
          Chapter Summary Generator
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Choose a starting and ending page range from{" "}
          <span className="font-medium text-slate-900">{activeDoc.filename}</span> to generate a
          structured revision summary with key concepts, definitions, and exam takeaways.
        </p>

        <form onSubmit={handleGenerate} className="mt-6 space-y-5">
          <PageRangeSelector
            doc={activeDoc}
            startPage={startPage}
            endPage={endPage}
            onStartChange={setStartPage}
            onEndChange={setEndPage}
          />

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Summarizing Pages {startPage}–{endPage}...</span>
              </>
            ) : (
              <>
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>Generate Chapter Summary</span>
              </>
            )}
          </button>
        </form>

        {errorMsg && (
          <div className="mt-4">
            <AlertBanner variant="error" message={errorMsg} />
          </div>
        )}
      </div>

      {summary && (
        <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-medium text-indigo-700 tabular-nums">
                Pages {startPage}–{endPage}
                <span aria-hidden="true"> · </span>
                {activeDoc.filename}
              </p>
              <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                {summary.title}
              </h2>
            </div>
            <CopyButton text={copyPayload} label="Copy Summary" />
          </div>

          {/* Overview */}
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900">Overview</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{summary.overview}</p>
          </div>

          {/* Key Concepts */}
          {summary.keyConcepts.length > 0 && (
            <div className="border-t border-slate-100 pt-5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Important Concepts
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                {summary.keyConcepts.map((item, idx) => (
                  <div
                    key={`${item.concept}_${idx}`}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <p className="text-sm font-semibold text-slate-900">{item.concept}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key Definitions */}
          {summary.definitions.length > 0 && (
            <div className="border-t border-slate-100 pt-5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Key Definitions
              </h3>
              <dl className="mt-3 divide-y divide-slate-100">
                {summary.definitions.map((def, idx) => (
                  <div key={`${def.term}_${idx}`} className="py-2.5 first:pt-0 last:pb-0">
                    <dt className="text-sm font-semibold text-indigo-900">{def.term}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-slate-700">
                      {def.definition}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* High-Yield Points */}
          {summary.importantPoints.length > 0 && (
            <div className="border-t border-slate-100 pt-5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Important Exam Points
              </h3>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
                {summary.importantPoints.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
