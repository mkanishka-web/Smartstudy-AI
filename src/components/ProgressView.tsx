import { FileUp, Trash2 } from "lucide-react";
import type {
  ActivityLogItem,
  NavSection,
  QuizHistoryEntry,
  StudyDocument,
} from "../types/study";
import { AlertBanner, formatBytes, formatTime } from "./StudyComponents";

interface ProgressViewProps {
  documents: StudyDocument[];
  quizHistory: QuizHistoryEntry[];
  activities: ActivityLogItem[];
  onResetSession: () => void;
  onNavigate: (section: NavSection) => void;
}

export function ProgressView({
  documents,
  quizHistory,
  activities,
  onResetSession,
  onNavigate,
}: ProgressViewProps) {
  const quizzesCompleted = quizHistory.length;
  const averageScore =
    quizzesCompleted > 0
      ? Math.round(
          quizHistory.reduce((sum, q) => sum + q.percentage, 0) / quizzesCompleted
        )
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Study Progress</h1>
          <p className="mt-1 text-sm text-slate-600">
            Live session statistics computed directly from the PDFs you uploaded and quizzes you
            completed.
          </p>
        </div>
        {(documents.length > 0 || quizHistory.length > 0 || activities.length > 0) && (
          <button
            type="button"
            onClick={onResetSession}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-red-50 hover:border-red-200 hover:text-red-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear Session Data</span>
          </button>
        )}
      </div>

      <AlertBanner
        variant="info"
        title="Session-based storage"
        message="Your uploaded study materials, quiz scores, and activity history are stored only in your current browser session and clear automatically when the session ends."
      />

      {/* Real Session Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Uploaded Documents</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {documents.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Quizzes Completed</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {quizzesCompleted}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Average Quiz Score</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {averageScore !== null ? `${averageScore}%` : "—"}
          </p>
        </div>
      </div>

      {/* Quiz Scores Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">Quiz Scores</h2>
        {quizHistory.length === 0 ? (
          <div className="mt-4 py-6 text-center">
            <p className="text-sm text-slate-600">
              No quizzes completed in this session yet.
            </p>
            <button
              type="button"
              onClick={() => onNavigate("quiz")}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-indigo-700 hover:bg-slate-50 cursor-pointer"
            >
              Go to AI Quiz Generator
            </button>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Document</th>
                  <th className="py-2.5 px-4">Page Range</th>
                  <th className="py-2.5 px-4 text-right">Score</th>
                  <th className="py-2.5 px-4 text-right">Percentage</th>
                  <th className="py-2.5 pl-4 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quizHistory.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/60">
                    <td className="py-3 pr-4 font-medium text-slate-900 max-w-[220px] truncate">
                      {entry.docName}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                      Pages {entry.startPage}–{entry.endPage}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-800 tabular-nums">
                      {entry.score}/{entry.questionCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                      {entry.percentage}%
                    </td>
                    <td className="py-3 pl-4 text-right text-xs text-slate-500 tabular-nums">
                      {formatTime(entry.completedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Uploaded Documents List */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Uploaded Study Materials
        </h2>
        {documents.length === 0 ? (
          <div className="mt-4 py-6 text-center">
            <p className="text-sm text-slate-600">No PDF files uploaded yet.</p>
            <button
              type="button"
              onClick={() => onNavigate("upload")}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-800 cursor-pointer"
            >
              <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload Study Material</span>
            </button>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{doc.filename}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {formatBytes(doc.fileSizeBytes)}
                    <span aria-hidden="true"> · </span>
                    {doc.readablePages}/{doc.totalPages} readable pages
                  </p>
                </div>
                <span className="text-xs text-slate-400 tabular-nums shrink-0">
                  {formatTime(doc.uploadedAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Activity Log */}
      {activities.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-base font-semibold text-slate-900">Recent Activity</h2>
          <div className="mt-4 divide-y divide-slate-100">
            {activities.map((item) => (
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
        </div>
      )}
    </div>
  );
}
