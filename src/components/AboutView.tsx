import { BookOpen, ClipboardCheck, FileSearch, FileUp, GraduationCap, ShieldCheck } from "lucide-react";
import type { NavSection } from "../types/study";

export function AboutView({ onNavigate }: { onNavigate: (section: NavSection) => void }) {
  const capabilities = [
    {
      icon: FileUp,
      title: "Page-by-Page PDF Processing",
      detail:
        "Extracts readable text per page with validation for empty, invalid, or image-only scanned PDFs.",
    },
    {
      icon: GraduationCap,
      title: "Mark-Tailored Exam Answers",
      detail:
        "Generates 2, 5, 13, and 16 Marks exam answers with definitions, examples, and diagrams strictly from your notes.",
    },
    {
      icon: BookOpen,
      title: "Structured Chapter Summaries",
      detail:
        "Summarizes any selected page range into key concepts, formal definitions, and high-yield exam takeaways.",
    },
    {
      icon: ClipboardCheck,
      title: "Interactive Practice Quizzes",
      detail:
        "Creates 5, 10, or 15 MCQs from your chosen pages, preserving state across navigation and explaining answers only after submission.",
    },
    {
      icon: FileSearch,
      title: "TF-IDF + Cosine Similarity Search",
      detail:
        "Ranks the most relevant pages mathematically using TF-IDF vectors and synthesizes concise page-cited answers.",
    },
    {
      icon: ShieldCheck,
      title: "Grounded & Private Architecture",
      detail:
        "API keys stay strictly server-side, uploaded files remain scoped to your active session, and unsupported claims are refused.",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img
              src="/src/assets/images/smartstudy_logo_1797090809379.jpg"
              alt="SmartStudy-AI logo"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">About SmartStudy-AI</h1>
            <p className="mt-1 text-sm text-slate-600">
              Your Personal AI Study Assistant for Focused Exam Preparation
            </p>
          </div>
        </div>

        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-slate-700 sm:text-base">
          SmartStudy-AI is built to help college students turn dense lecture slides, handouts, and
          textbook PDFs into structured exam preparation. Instead of generic answers from the open
          web, every explanation, chapter summary, practice quiz, and search result stays anchored
          in the study material you upload.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate("upload")}
            className="rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 cursor-pointer"
          >
            Upload Study Material
          </button>
          <button
            type="button"
            onClick={() => onNavigate("dashboard")}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {capabilities.map((cap) => {
          const Icon = cap.icon;
          return (
            <div key={cap.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <h2 className="mt-3 font-display text-sm font-semibold text-slate-900">
                {cap.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{cap.detail}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
