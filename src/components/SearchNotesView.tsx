import { useState } from "react";
import { FileSearch, Loader2, Search } from "lucide-react";
import type { NavSection, SearchNotesResult, StudyDocument } from "../types/study";
import {
  AlertBanner,
  CopyButton,
  EmptyDocNotice,
  MarkdownContent,
} from "./StudyComponents";

interface SearchNotesViewProps {
  activeDoc: StudyDocument | null;
  onNavigate: (section: NavSection) => void;
  onLogActivity: (title: string, detail: string) => void;
}

export function SearchNotesView({
  activeDoc,
  onNavigate,
  onLogActivity,
}: SearchNotesViewProps) {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<SearchNotesResult | null>(null);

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
        <EmptyDocNotice toolName="Search My Notes" onNavigate={onNavigate} />
      </div>
    );
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDoc) return;

    const clean = query.trim();
    if (clean.length < 2) {
      setErrorMsg("Please enter a keyword or question to search in your notes.");
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);
    try {
      const response = await fetch("/api/study/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: clean,
          pages: activeDoc.pages,
        }),
      });

      const data = (await response.json()) as {
        result?: SearchNotesResult;
        error?: string;
      };

      if (!response.ok || !data.result) {
        setErrorMsg(data.error ?? "Failed to search your notes. Please try again.");
        return;
      }

      setResult(data.result);
      onLogActivity(
        "Searched study notes",
        `"${clean.slice(0, 60)}${clean.length > 60 ? "..." : ""}" (${activeDoc.filename})`
      );
    } catch {
      setErrorMsg("Network error while searching your notes. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="font-display text-xl font-bold text-slate-900">Search My Notes</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Ask a question or search keywords across{" "}
          <span className="font-medium text-slate-900">{activeDoc.filename}</span>. SmartStudy-AI
          ranks the most relevant pages using TF-IDF and cosine similarity, then synthesizes a
          concise, page-cited answer.
        </p>

        <form onSubmit={handleSearch} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., What is virtual memory page replacement?"
              aria-label="Search query"
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Searching...</span>
              </>
            ) : (
              <>
                <FileSearch className="h-4 w-4" aria-hidden="true" />
                <span>Search Notes</span>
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

      {result && (
        <div className="space-y-6">
          {!result.found ? (
            <AlertBanner
              variant="info"
              title="No matching pages found"
              message={
                result.message ||
                "No relevant content was found in the uploaded PDF for this query. Try using keywords from your chapter headings or notes."
              }
            />
          ) : (
            <>
              {/* Synthesized AI Answer */}
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      Answer from Your Notes
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 tabular-nums">
                      Source pages: {result.sources.map((s) => `Page ${s.pageNumber}`).join(", ")}
                    </p>
                  </div>
                  <CopyButton text={result.answer} label="Copy Answer" />
                </div>
                <div className="mt-4">
                  <MarkdownContent content={result.answer} />
                </div>
              </div>

              {/* Ranked TF-IDF Source Pages */}
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Most Relevant Page References
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Ranked by TF-IDF & cosine similarity against your query
                </p>

                <div className="mt-4 divide-y divide-slate-100">
                  {result.sources.map((src) => (
                    <div key={src.pageNumber} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 tabular-nums">
                          Page {src.pageNumber}
                        </p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">
                          Similarity {(src.similarityScore * 100).toFixed(1)}%
                          <span aria-hidden="true"> · </span>
                          Matched: {src.matchedTerms.join(", ")}
                        </p>
                      </div>
                      <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                        {src.excerpt}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
