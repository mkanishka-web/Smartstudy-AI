import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileSearch,
  FileText,
  FileUp,
  GraduationCap,
  Info,
  LayoutDashboard,
  X,
} from "lucide-react";
import type { NavSection, StudyDocument } from "../types/study";

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  activeDoc: StudyDocument | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "upload", label: "Upload Study Material", icon: FileUp },
  { id: "exam-answer", label: "Exam Answer Generator", icon: GraduationCap },
  { id: "summary", label: "Chapter Summary", icon: BookOpen },
  { id: "quiz", label: "AI Quiz Generator", icon: ClipboardCheck },
  { id: "search", label: "Search My Notes", icon: FileSearch },
  { id: "progress", label: "Study Progress", icon: BarChart3 },
  { id: "about", label: "About SmartStudy-AI", icon: Info },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  activeDoc,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sidebarBody = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white">
      {/* Brand Block */}
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
            <img
              src="/src/assets/images/smartstudy_logo_1797090809379.jpg"
              alt="SmartStudy-AI logo"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-base font-bold tracking-tight text-slate-900">
              SmartStudy-AI
            </p>
            <p className="truncate text-xs text-slate-500">
              Personal Exam Prep Assistant
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary Navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSection(item.id);
                    onCloseMobile();
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 cursor-pointer ${
                    isActive
                      ? "bg-indigo-50 text-indigo-800"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-indigo-700" : "text-slate-400"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Active Study Document Footer */}
      <div className="border-t border-slate-200 p-4">
        {activeDoc ? (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-500">Active Study Material</p>
            <div className="flex items-start gap-2">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900" title={activeDoc.filename}>
                  {activeDoc.filename}
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {activeDoc.readablePages}/{activeDoc.totalPages} readable pages
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-slate-500">No PDF loaded in this session</p>
            <button
              type="button"
              onClick={() => {
                onSelectSection("upload");
                onCloseMobile();
              }}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              Upload Study PDF
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-66">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw]">{sidebarBody}</aside>
        </div>
      )}
    </>
  );
}
