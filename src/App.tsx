import { useEffect, useState } from "react";
import { FileUp, Menu } from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import { DashboardView } from "./components/DashboardView";
import { UploadView } from "./components/UploadView";
import { ExamAnswerView } from "./components/ExamAnswerView";
import { SummaryView } from "./components/SummaryView";
import { QuizView } from "./components/QuizView";
import { SearchNotesView } from "./components/SearchNotesView";
import { ProgressView } from "./components/ProgressView";
import { AboutView } from "./components/AboutView";
import type {
  ActivityLogItem,
  NavSection,
  QuizHistoryEntry,
  QuizSessionState,
  StudyDocument,
} from "./types/study";

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: "Dashboard",
  upload: "Upload Study Material",
  "exam-answer": "Exam Answer Generator",
  summary: "Chapter Summary",
  quiz: "AI Quiz Generator",
  search: "Search My Notes",
  progress: "Study Progress",
  about: "About SmartStudy-AI",
};

const STORAGE_KEY = "smartstudy_ai_session_v1";

interface PersistedSession {
  documents: StudyDocument[];
  activeDocId: string | null;
  quizState: QuizSessionState | null;
  quizHistory: QuizHistoryEntry[];
  activities: ActivityLogItem[];
}

function loadSession(): PersistedSession {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        documents: [],
        activeDocId: null,
        quizState: null,
        quizHistory: [],
        activities: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedSession>;
    return {
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      activeDocId: typeof parsed.activeDocId === "string" ? parsed.activeDocId : null,
      quizState: parsed.quizState ?? null,
      quizHistory: Array.isArray(parsed.quizHistory) ? parsed.quizHistory : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    };
  } catch {
    return {
      documents: [],
      activeDocId: null,
      quizState: null,
      quizHistory: [],
      activities: [],
    };
  }
}

export default function App() {
  const [initial] = useState<PersistedSession>(() => loadSession());
  const [activeSection, setActiveSection] = useState<NavSection>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [documents, setDocuments] = useState<StudyDocument[]>(initial.documents);
  const [activeDocId, setActiveDocId] = useState<string | null>(initial.activeDocId);
  const [quizState, setQuizState] = useState<QuizSessionState | null>(initial.quizState);
  const [quizHistory, setQuizHistory] = useState<QuizHistoryEntry[]>(initial.quizHistory);
  const [activities, setActivities] = useState<ActivityLogItem[]>(initial.activities);

  useEffect(() => {
    try {
      const payload: PersistedSession = {
        documents,
        activeDocId,
        quizState,
        quizHistory,
        activities,
      };
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore sessionStorage quota overflow gracefully
    }
  }, [documents, activeDocId, quizState, quizHistory, activities]);

  const activeDoc = documents.find((d) => d.id === activeDocId) ?? documents[0] ?? null;

  function logActivity(type: ActivityLogItem["type"], title: string, detail: string) {
    const entry: ActivityLogItem = {
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      title,
      detail,
      timestamp: new Date().toISOString(),
    };
    setActivities((prev) => [entry, ...prev].slice(0, 30));
  }

  function handleUploadSuccess(doc: StudyDocument) {
    setDocuments((prev) => [doc, ...prev]);
    setActiveDocId(doc.id);
    logActivity(
      "upload",
      `Uploaded ${doc.filename}`,
      `${doc.readablePages}/${doc.totalPages} readable pages extracted`
    );
  }

  function handleQuizSubmitted(entry: {
    docName: string;
    questionCount: number;
    score: number;
    percentage: number;
    startPage: number;
    endPage: number;
  }) {
    const record: QuizHistoryEntry = {
      id: `quiz_${Date.now()}`,
      ...entry,
      completedAt: new Date().toISOString(),
    };
    setQuizHistory((prev) => [record, ...prev]);
    logActivity(
      "quiz",
      `Completed ${entry.questionCount}-question quiz (${entry.percentage}%)`,
      `${entry.score}/${entry.questionCount} correct · ${entry.docName}`
    );
  }

  function handleResetSession() {
    setDocuments([]);
    setActiveDocId(null);
    setQuizState(null);
    setQuizHistory([]);
    setActivities([]);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        activeDoc={activeDoc}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Shell */}
      <div className="lg:pl-66">
        {/* Clean Top Header Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden font-medium text-slate-400 sm:inline whitespace-nowrap">
                SmartStudy-AI
              </span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-display font-semibold text-slate-900">
                {SECTION_TITLES[activeSection]}
              </span>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection("upload")}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{activeDoc ? "Upload / Replace PDF" : "Upload PDF"}</span>
            </button>
          </div>
        </header>

        {/* Active Page Viewport */}
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          {activeSection === "dashboard" && (
            <DashboardView
              activeDoc={activeDoc}
              documents={documents}
              quizHistory={quizHistory}
              activities={activities}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === "upload" && (
            <UploadView
              activeDoc={activeDoc}
              documents={documents}
              onUploadSuccess={handleUploadSuccess}
              onSelectActiveDoc={setActiveDocId}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === "exam-answer" && (
            <ExamAnswerView
              activeDoc={activeDoc}
              onNavigate={setActiveSection}
              onLogActivity={(title, detail) => logActivity("answer", title, detail)}
            />
          )}

          {activeSection === "summary" && (
            <SummaryView
              activeDoc={activeDoc}
              onNavigate={setActiveSection}
              onLogActivity={(title, detail) => logActivity("summary", title, detail)}
            />
          )}

          {activeSection === "quiz" && (
            <QuizView
              activeDoc={activeDoc}
              quizState={quizState}
              onUpdateQuizState={setQuizState}
              onQuizSubmitted={handleQuizSubmitted}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === "search" && (
            <SearchNotesView
              activeDoc={activeDoc}
              onNavigate={setActiveSection}
              onLogActivity={(title, detail) => logActivity("search", title, detail)}
            />
          )}

          {activeSection === "progress" && (
            <ProgressView
              documents={documents}
              quizHistory={quizHistory}
              activities={activities}
              onResetSession={handleResetSession}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === "about" && <AboutView onNavigate={setActiveSection} />}
        </main>
      </div>
    </div>
  );
}
