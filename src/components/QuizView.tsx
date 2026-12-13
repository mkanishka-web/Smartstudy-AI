import { useEffect, useState } from "react";
import { CheckCircle2, ClipboardCheck, Loader2, RotateCcw, XCircle } from "lucide-react";
import type {
  NavSection,
  QuizQuestion,
  QuizSessionState,
  StudyDocument,
} from "../types/study";
import { AlertBanner, EmptyDocNotice, PageRangeSelector } from "./StudyComponents";

interface QuizViewProps {
  activeDoc: StudyDocument | null;
  quizState: QuizSessionState | null;
  onUpdateQuizState: (next: QuizSessionState | null) => void;
  onQuizSubmitted: (entry: {
    docName: string;
    questionCount: number;
    score: number;
    percentage: number;
    startPage: number;
    endPage: number;
  }) => void;
  onNavigate: (section: NavSection) => void;
}

const QUESTION_COUNTS: Array<5 | 10 | 15> = [5, 10, 15];
const OPTION_LETTERS = ["A", "B", "C", "D"];

export function QuizView({
  activeDoc,
  quizState,
  onUpdateQuizState,
  onQuizSubmitted,
  onNavigate,
}: QuizViewProps) {
  const [questionCount, setQuestionCount] = useState<5 | 10 | 15>(
    quizState?.questionCount ?? 5
  );
  const [startPage, setStartPage] = useState(quizState?.startPage ?? 1);
  const [endPage, setEndPage] = useState(
    quizState?.endPage ?? (activeDoc ? Math.min(10, activeDoc.totalPages) : 1)
  );
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (activeDoc && (!quizState || quizState.docId !== activeDoc.id)) {
      setStartPage(1);
      setEndPage(Math.min(10, activeDoc.totalPages));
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
        <EmptyDocNotice toolName="AI Quiz Generator" onNavigate={onNavigate} />
      </div>
    );
  }

  async function handleGenerateQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDoc) return;

    setErrorMsg(null);
    setIsLoading(true);
    try {
      const response = await fetch("/api/study/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionCount,
          startPage,
          endPage,
          pages: activeDoc.pages,
        }),
      });

      const data = (await response.json()) as {
        questions?: QuizQuestion[];
        error?: string;
      };

      if (!response.ok || !data.questions) {
        setErrorMsg(data.error ?? "Failed to generate practice quiz. Please try again.");
        return;
      }

      onUpdateQuizState({
        docId: activeDoc.id,
        docName: activeDoc.filename,
        questionCount,
        startPage,
        endPage,
        questions: data.questions,
        selectedAnswers: {},
        submitted: false,
        score: 0,
        percentage: 0,
        createdAt: new Date().toISOString(),
      });
    } catch {
      setErrorMsg("Network error while generating your quiz. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleSelectOption(questionId: string, optionIndex: number) {
    if (!quizState || quizState.submitted) return;
    onUpdateQuizState({
      ...quizState,
      selectedAnswers: {
        ...quizState.selectedAnswers,
        [questionId]: optionIndex,
      },
    });
  }

  function handleSubmitQuiz() {
    if (!quizState || quizState.submitted) return;

    let correctCount = 0;
    for (const q of quizState.questions) {
      if (quizState.selectedAnswers[q.id] === q.correctIndex) {
        correctCount += 1;
      }
    }
    const total = quizState.questions.length;
    const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    onUpdateQuizState({
      ...quizState,
      submitted: true,
      score: correctCount,
      percentage: pct,
    });

    onQuizSubmitted({
      docName: quizState.docName,
      questionCount: total,
      score: correctCount,
      percentage: pct,
      startPage: quizState.startPage,
      endPage: quizState.endPage,
    });
  }

  function handleRetrySameQuiz() {
    if (!quizState) return;
    onUpdateQuizState({
      ...quizState,
      selectedAnswers: {},
      submitted: false,
      score: 0,
      percentage: 0,
    });
  }

  const activeQuiz = quizState && quizState.docId === activeDoc.id ? quizState : null;
  const answeredCount = activeQuiz ? Object.keys(activeQuiz.selectedAnswers).length : 0;

  return (
    <div className="space-y-6">
      {/* Quiz Setup Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="font-display text-xl font-bold text-slate-900">AI Quiz Generator</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Test your preparation with multiple-choice questions generated from{" "}
          <span className="font-medium text-slate-900">{activeDoc.filename}</span>. Correct answers
          and explanations stay hidden until you submit your quiz.
        </p>

        <form onSubmit={handleGenerateQuiz} className="mt-6 space-y-5">
          <div>
            <span className="block text-xs font-semibold text-slate-700">
              Number of Questions
            </span>
            <div
              role="radiogroup"
              aria-label="Number of Questions"
              className="mt-2 inline-flex gap-1 rounded-lg bg-slate-100 p-1"
            >
              {QUESTION_COUNTS.map((cnt) => {
                const selected = questionCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setQuestionCount(cnt)}
                    className={`rounded-md px-4 py-2 text-xs font-medium transition-colors tabular-nums whitespace-nowrap shrink-0 cursor-pointer ${
                      selected
                        ? "bg-white text-indigo-800 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {cnt} Questions
                  </button>
                );
              })}
            </div>
          </div>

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
                <span>Generating {questionCount} Questions...</span>
              </>
            ) : (
              <>
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>{activeQuiz ? "Generate New Quiz" : "Generate Practice Quiz"}</span>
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

      {/* Active Quiz Panel */}
      {activeQuiz && (
        <div className="space-y-5">
          {/* Score Summary Banner after Submission */}
          {activeQuiz.submitted && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold text-indigo-800">Quiz Submitted</p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                    Score: {activeQuiz.score} / {activeQuiz.questions.length} ({activeQuiz.percentage}%)
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 tabular-nums">
                    Pages {activeQuiz.startPage}–{activeQuiz.endPage}
                    <span aria-hidden="true"> · </span>
                    Review the correct answers and explanations below.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRetrySameQuiz}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry Quiz</span>
                </button>
              </div>
            </div>
          )}

          {/* Questions List */}
          <div className="space-y-4">
            {activeQuiz.questions.map((q, qIdx) => {
              const userChoice = activeQuiz.selectedAnswers[q.id];
              const isCorrect = userChoice === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 bg-white p-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-display text-sm font-semibold leading-relaxed text-slate-900 sm:text-base">
                      <span className="mr-2 text-indigo-700 tabular-nums">Q{qIdx + 1}.</span>
                      {q.question}
                    </h3>
                    {activeQuiz.submitted && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isCorrect ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span>Correct</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            <span>Incorrect</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = userChoice === optIdx;
                      const isRightAnswer = q.correctIndex === optIdx;

                      let optionStyle =
                        "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50";

                      if (!activeQuiz.submitted && isSelected) {
                        optionStyle =
                          "border-indigo-500 bg-indigo-50/70 text-indigo-950 font-medium";
                      } else if (activeQuiz.submitted) {
                        if (isRightAnswer) {
                          optionStyle =
                            "border-emerald-300 bg-emerald-50 text-emerald-950 font-medium";
                        } else if (isSelected && !isRightAnswer) {
                          optionStyle = "border-red-300 bg-red-50 text-red-900";
                        } else {
                          optionStyle = "border-slate-200 bg-white text-slate-500";
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={activeQuiz.submitted}
                          onClick={() => handleSelectOption(q.id, optIdx)}
                          className={`flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${optionStyle}`}
                        >
                          <span className="mt-0.5 font-mono text-xs font-semibold text-slate-500 shrink-0">
                            {OPTION_LETTERS[optIdx]}.
                          </span>
                          <span className="flex-1 leading-relaxed">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Post-submission Explanation (Strictly hidden before submission) */}
                  {activeQuiz.submitted && (
                    <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                      <p className="font-semibold text-slate-900">
                        Correct Answer: {OPTION_LETTERS[q.correctIndex]}
                        <span aria-hidden="true"> · </span>
                        <span className="font-normal text-slate-500 tabular-nums">
                          Source: Page {q.sourcePage}
                        </span>
                      </p>
                      <p className="mt-1">{q.explanation}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Submit Footer */}
          {!activeQuiz.submitted && (
            <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
              <p className="text-xs text-slate-600 tabular-nums">
                Answered {answeredCount} of {activeQuiz.questions.length} questions
              </p>
              <button
                type="button"
                onClick={handleSubmitQuiz}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>Submit Quiz</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
