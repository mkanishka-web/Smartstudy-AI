import { useState } from "react";
import { GraduationCap, Loader2 } from "lucide-react";
import type { ExamAnswerResult, MarkCategory, NavSection, StudyDocument } from "../types/study";
import {
  AlertBanner,
  CopyButton,
  EmptyDocNotice,
  MarkdownContent,
} from "./StudyComponents";

interface ExamAnswerViewProps {
  activeDoc: StudyDocument | null;
  onNavigate: (section: NavSection) => void;
  onLogActivity: (title: string, detail: string) => void;
}

const MARK_OPTIONS: Array<{ value: MarkCategory; hint: string }> = [
  { value: "2 Marks", hint: "Short definition & key points (~80 words)" },
  { value: "5 Marks", hint: "Structured heading, bullets & example (~220 words)" },
  { value: "13 Marks", hint: "Detailed essay, subheadings & diagram (~550 words)" },
  { value: "16 Marks", hint: "Comprehensive long answer with diagram & examples (~800 words)" },
];

export function ExamAnswerView({
  activeDoc,
  onNavigate,
  onLogActivity,
}: ExamAnswerViewProps) {
  const [question, setQuestion] = useState("");
  const [marks, setMarks] = useState<MarkCategory>("5 Marks");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ExamAnswerResult | null>(null);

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
        <EmptyDocNotice toolName="Exam Answer Generator" onNavigate={onNavigate} />
      </div>
    );
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDoc) return;

    const trimmed = question.trim();
    if (trimmed.length < 3) {
      setErrorMsg("Please enter a clear exam question first.");
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);
    try {
      const response = await fetch("/api/study/exam-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          marks,
          pages: activeDoc.pages,
        }),
      });

      const data = (await response.json()) as {
        result?: ExamAnswerResult;
        error?: string;
      };

      if (!response.ok || !data.result) {
        setErrorMsg(data.error ?? "Failed to generate exam answer. Please try again.");
        return;
      }

      setResult(data.result);
      onLogActivity(
        `Generated ${marks} exam answer`,
        `"${trimmed.slice(0, 60)}${trimmed.length > 60 ? "..." : ""}" (${activeDoc.filename})`
      );
    } catch {
      setErrorMsg("Network error while contacting SmartStudy-AI. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  const activeMarkHint = MARK_OPTIONS.find((m) => m.value === marks)?.hint ?? "";

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="font-display text-xl font-bold text-slate-900">
          Exam Answer Generator
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Enter any exam question and choose your target marks weightage. Answers are structured for
          university exams and grounded strictly in{" "}
          <span className="font-medium text-slate-900">{activeDoc.filename}</span>.
        </p>

        <form onSubmit={handleGenerate} className="mt-6 space-y-5">
          <div>
            <label htmlFor="exam-question-input" className="block text-xs font-semibold text-slate-700">
              Exam Question
            </label>
            <textarea
              id="exam-question-input"
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., Explain the working principle and key advantages described in Chapter 2..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700">
              Answer Weightage
            </span>
            <div
              role="radiogroup"
              aria-label="Answer Weightage"
              className="mt-2 inline-flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1"
            >
              {MARK_OPTIONS.map((opt) => {
                const selected = marks === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setMarks(opt.value)}
                    className={`rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selected
                        ? "bg-white text-indigo-800 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {opt.value}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-500">{activeMarkHint}</p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Generating {marks} Answer...</span>
                </>
              ) : (
                <>
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  <span>Generate Answer</span>
                </>
              )}
            </button>
          </div>
        </form>

        {errorMsg && (
          <div className="mt-4">
            <AlertBanner variant="error" message={errorMsg} />
          </div>
        )}
      </div>

      {/* Generated Output */}
      {result && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          {!result.sufficientInfo ? (
            <AlertBanner
              variant="warning"
              title="Not enough relevant information in the uploaded PDF"
              message={
                result.insufficientReason ||
                "Your uploaded PDF does not appear to cover this question in enough detail. Try rephrasing with terms from your notes or uploading the relevant chapter."
              }
            />
          ) : (
            <div>
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    {marks} Exam Answer
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {result.citedPages.length > 0
                      ? `Referenced pages: ${result.citedPages.join(", ")}`
                      : "Grounded in uploaded notes"}
                    {result.keyTerms.length > 0 && (
                      <>
                        <span aria-hidden="true"> · </span>
                        Key terms: {result.keyTerms.join(", ")}
                      </>
                    )}
                  </p>
                </div>
                <CopyButton text={result.answerMarkdown} label="Copy Answer" />
              </div>

              <div className="mt-5">
                <MarkdownContent content={result.answerMarkdown} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
