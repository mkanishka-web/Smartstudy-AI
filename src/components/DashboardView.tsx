import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FileSearch,
  FileText,
  FileUp,
  GraduationCap,
} from "lucide-react";
import type {
  ActivityLogItem,
  NavSection,
  QuizHistoryEntry,
  StudyDocument,
} from "../types/study";
import { formatBytes, formatTime } from "./StudyComponents";

interface DashboardViewProps {
  activeDoc: StudyDocument | null;
  documents: StudyDocument[];
  quizHistory: QuizHistoryEntry[];
  activities: ActivityLogItem[];
  onNavigate: (section: NavSection) => void;
}

export function DashboardView({
  activeDoc,
  documents,
  quizHistory,
  activities,
  onNavigate,
}: DashboardViewProps) {
  const totalPagesProcessed = documents.reduce((sum, d) => sum + d.totalPages, 0);
  const quizzesAttempted = quizHistory.length;
  const latestQuiz = quizHistory.length > 0 ? quizHistory[0] : null;

  const featureCards: Array<{
    section: NavSection;
    title: string;
    description: string;
    actionLabel: string;
    icon: typeof GraduationCap;
  }> = [
    {
      section: "exam-answer",
      title: "Exam Answer Generator",
      description:
        "Generate mark-tailored answers (2, 5, 13, or 16 Marks) with definitions, examples, and diagrams grounded in your PDF.",
      actionLabel: "Open Generator",
      icon: GraduationCap,
    },
    {
      section: "summary",
      title: "Chapter Summary",
      description:
        "Select any page range to extract structured key concepts, definitions, and high-yield exam revision points.",
      actionLabel: "Summarize Pages",
      icon: BookOpen,
    },
    {
      section: "quiz",
      title: "AI Quiz Generator",
      description:
        "Practice with 5, 10, or 15 multiple-choice questions from chosen pages, with post-submission explanations.",
      actionLabel: "Start Practice",
      icon: ClipboardCheck,
    },
    {
      section: "search",
      title: "Search My Notes",
      description:
        "Find answers across your notes using TF-IDF & cosine similarity page ranking paired with concise AI synthesis.",
      actionLabel: "Search Notes",
      icon: FileSearch,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Split */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
            <p className="text-xs font-medium text-indigo-700">
              AI-Powered Exam Preparation Workspace
            </p>
            <h1 className="mt-2 max-w-xl font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              Turn your PDF study notes into exam-ready mastery
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Upload your lecture slides, textbooks, or class handouts. SmartStudy-AI generates
              structured exam answers, chapter summaries, practice quizzes, and cited search results
              strictly from your own materials.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate("upload")}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileUp className="h-4 w-4" aria-hidden="true" />
                {activeDoc ? "Manage or Upload PDF" : "Upload Study PDF"}
              </button>
              {activeDoc && (
                <button
                  type="button"
                  onClick={() => onNavigate("exam-answer")}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Generate Exam Answer</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="relative min-h-[210px] border-t border-slate-200 bg-slate-100 lg:col-span-5 lg:border-t-0 lg:border-l">
            <img
              src="/src/assets/images/hero_study_workspace_1797090811500.jpg"
              alt="Clean academic study desk illustration with textbook and structured notes"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Session KPI Strip (Real Session Metrics Only) */}
      <section aria-label="Session Metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Uploaded Documents</p>
            <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
              {documents.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Current session</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Pages Processed</p>
            <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
              {totalPagesProcessed}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {activeDoc
                ? `${activeDoc.readablePages} readable in active PDF`
                : "Awaiting PDF upload"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Quizzes Attempted</p>
            <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
              {quizzesAttempted}
            </p>
            <p className="mt-1 text-xs text-slate-500">Submitted this session</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Latest Quiz Score</p>
            <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
              {latestQuiz ? `${latestQuiz.percentage}%` : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {latestQuiz
                ? `${latestQuiz.score}/${latestQuiz.questionCount} correct`
                : "No quiz submitted yet"}
            </p>
          </div>
        </div>
      </section>

      {/* Active Document Status */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-900">
                {activeDoc ? activeDoc.filename : "No study material uploaded yet"}
              </h2>
              {activeDoc ? (
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {formatBytes(activeDoc.fileSizeBytes)}
                  <span aria-hidden="true"> · </span>
                  {activeDoc.totalPages} pages ({activeDoc.readablePages} readable)
                  <span aria-hidden="true"> · </span>
                  Uploaded at {formatTime(activeDoc.uploadedAt)}
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  Upload a PDF lecture handout, chapter, or textbook excerpt to unlock all AI study tools.
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("upload")}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeDoc ? "Inspect or Replace PDF" : "Choose PDF File"}
          </button>
        </div>
      </section>

      {/* Core Study Tools Grid */}
      <section aria-label="Study Tools">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900">Study Tools</h2>
          <p className="text-xs text-slate-500">Select a tool to start studying</p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {featureCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.section}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {card.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{card.description}</p>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => onNavigate(card.section)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 transition-colors hover:text-indigo-900 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{card.actionLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Session Activity */}
      {activities.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Session Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("progress")}
              className="text-xs font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer"
            >
              View Study Progress
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {activities.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                  <p className="truncate text-xs text-slate-500">{item.detail}</p>
                </div>
                <span className="text-xs text-slate-400 tabular-nums shrink-0">
                  {formatTime(item.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
