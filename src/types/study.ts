export type NavSection =
  | "dashboard"
  | "upload"
  | "exam-answer"
  | "summary"
  | "quiz"
  | "search"
  | "progress"
  | "about";

export type MarkCategory = "2 Marks" | "5 Marks" | "13 Marks" | "16 Marks";

export interface PdfPage {
  pageNumber: number;
  text: string;
  charCount: number;
  isLikelyScanned: boolean;
}

export interface StudyDocument {
  id: string;
  filename: string;
  fileSizeBytes: number;
  totalPages: number;
  readablePages: number;
  totalCharacters: number;
  isScannedOnly: boolean;
  scannedPageNumbers: number[];
  uploadedAt: string;
  pages: PdfPage[];
}

export interface ExamAnswerResult {
  sufficientInfo: boolean;
  answerMarkdown: string;
  citedPages: number[];
  keyTerms: string[];
  insufficientReason?: string;
}

export interface ChapterSummaryResult {
  title: string;
  overview: string;
  keyConcepts: { concept: string; explanation: string }[];
  definitions: { term: string; definition: string }[];
  importantPoints: string[];
  markdownSummary: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourcePage: number;
}

export interface QuizSessionState {
  docId: string;
  docName: string;
  questionCount: 5 | 10 | 15;
  startPage: number;
  endPage: number;
  questions: QuizQuestion[];
  selectedAnswers: Record<string, number>;
  submitted: boolean;
  score: number;
  percentage: number;
  createdAt: string;
}

export interface QuizHistoryEntry {
  id: string;
  docName: string;
  questionCount: number;
  score: number;
  percentage: number;
  startPage: number;
  endPage: number;
  completedAt: string;
}

export interface SearchSourceMatch {
  pageNumber: number;
  similarityScore: number;
  matchedTerms: string[];
  excerpt: string;
}

export interface SearchNotesResult {
  found: boolean;
  answer: string;
  sources: SearchSourceMatch[];
  message?: string;
}

export interface ActivityLogItem {
  id: string;
  type: "upload" | "answer" | "summary" | "quiz" | "search";
  title: string;
  detail: string;
  timestamp: string;
}
