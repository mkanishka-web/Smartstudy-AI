import { GoogleGenAI, Type } from "@google/genai";
import type {
  ChapterSummaryResult,
  ExamAnswerResult,
  MarkCategory,
  PdfPage,
  QuizQuestion,
  SearchSourceMatch,
} from "../src/types/study.ts";
import { searchPagesTfIdf } from "./searchEngine.ts";

const MODEL_NAME = "gemini-4-hydrogen";

export class AiServiceError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = "AiServiceError";
    this.statusCode = statusCode;
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new AiServiceError(
      "Gemini API key is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.",
      503
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function mapGeminiError(err: unknown): AiServiceError {
  if (err instanceof AiServiceError) return err;
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes("api_key_invalid") || lower.includes("permission_denied") || lower.includes("403")) {
    return new AiServiceError(
      "Gemini API authentication failed. Please verify your GEMINI_API_KEY in Settings > Secrets.",
      403
    );
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return new AiServiceError(
      "Gemini API rate limit or quota reached. Please wait a moment and try again.",
      429
    );
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return new AiServiceError(
      "The configured Gemini model could not be reached right now. Please try again shortly.",
      502
    );
  }
  return new AiServiceError(
    "Unable to generate AI response right now. Please check your connection and try again.",
    502
  );
}

async function withRetry<T>(operation: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      const isTransient =
        msg.includes("429") ||
        msg.includes("503") ||
        msg.includes("500") ||
        msg.includes("timeout") ||
        msg.includes("econnreset");
      if (!isTransient || attempt === maxRetries) {
        throw mapGeminiError(err);
      }
      const delayMs = 650 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw mapGeminiError(lastError);
}

function formatPagesContext(pages: PdfPage[], maxChars = 42000): string {
  let buffer = "";
  for (const page of pages) {
    const trimmed = page.text.trim();
    if (!trimmed) continue;
    const block = `\n--- [Page ${page.pageNumber}] ---\n${trimmed}\n`;
    if (buffer.length + block.length > maxChars) {
      const remaining = maxChars - buffer.length;
      if (remaining > 200) {
        buffer += block.slice(0, remaining) + "\n...[truncated due to length]";
      }
      break;
    }
    buffer += block;
  }
  return buffer.trim();
}

const MARK_GUIDANCE: Record<MarkCategory, string> = {
  "2 Marks":
    "Target 65-110 words. Start with a crisp 1-2 sentence formal definition, followed by 2-3 concise bullet points and one brief example from the notes.",
  "5 Marks":
    "Target 180-280 words. Use a clear topic heading, formal definition, 4-5 well-structured bullet points explaining key mechanics or features, and a concrete example from the notes.",
  "13 Marks":
    "Target 480-680 words. Format as a complete university exam essay: Introduction & Definition, 3-4 structured subheadings with clear explanations, a clean ASCII/text diagram or step-by-step flow chart in a code block where helpful, relevant examples from the notes, and a brief Conclusion.",
  "16 Marks":
    "Target 680-950 words. Format as a comprehensive university long-answer: Overview & Formal Definitions, Detailed Analysis split into clear thematic subheadings, an ASCII architectural/process diagram or comparison table where relevant, worked or textbook examples, key advantages/limitations (only if present in the notes), and an Exam Conclusion.",
};

export async function generateExamAnswer(
  question: string,
  marks: MarkCategory,
  pages: PdfPage[]
): Promise<ExamAnswerResult> {
  const ai = getGeminiClient();

  // Retrieve top relevant pages via TF-IDF; if query is broad or document is small, include context up to budget
  const rankedMatches = searchPagesTfIdf(question, pages, 8, 0.015);
  let selectedPages: PdfPage[] = [];

  if (rankedMatches.length > 0) {
    const pageMap = new Map(pages.map((p) => [p.pageNumber, p]));
    selectedPages = rankedMatches
      .map((m) => pageMap.get(m.pageNumber))
      .filter((p): p is PdfPage => Boolean(p));
  } else {
    // Fallback to readable pages in case of general conceptual wording
    selectedPages = pages.filter((p) => p.text.trim().length > 0).slice(0, 8);
  }

  const contextText = formatPagesContext(selectedPages, 38000);
  if (!contextText) {
    return {
      sufficientInfo: false,
      answerMarkdown: "",
      citedPages: [],
      keyTerms: [],
      insufficientReason:
        "No readable text was found in the uploaded PDF to answer this question.",
    };
  }

  const prompt = `Student Exam Question: "${question}"
Selected Weightage: ${marks}
Format & Length Target: ${MARK_GUIDANCE[marks]}

Uploaded Study Material Excerpts:
${contextText}

Instructions:
1. Answer ONLY using facts, definitions, and concepts explicitly supported by the uploaded study material excerpts above.
2. Do NOT invent outside facts, statistics, or examples not backed by the provided text.
3. If the uploaded excerpts do NOT contain enough relevant information to reliably answer the question, set "sufficientInfo" to false and explain clearly in "insufficientReason" what topic is missing from the uploaded notes.
4. Otherwise set "sufficientInfo" to true, write a student-friendly, well-formatted Markdown answer matching the ${marks} structure (headings, bold definitions, bullet points, examples, and ASCII diagram/table for 13/16 Marks where appropriate), list the exact source page numbers used in "citedPages", and list 3-6 key exam terms in "keyTerms".`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          "You are SmartStudy-AI, a careful university academic tutor. Write clear, simple, exam-ready answers strictly grounded in the student's uploaded PDF notes. Never fabricate unsupported claims.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sufficientInfo: {
              type: Type.BOOLEAN,
              description: "True if the PDF excerpts contain enough relevant material to answer the question.",
            },
            insufficientReason: {
              type: Type.STRING,
              description: "Clear explanation if sufficientInfo is false.",
            },
            answerMarkdown: {
              type: Type.STRING,
              description: "Complete formatted Markdown exam answer tailored to the selected mark weightage.",
            },
            citedPages: {
              type: Type.ARRAY,
              items: { type: Type.INTEGER },
              description: "Page numbers from the excerpts that support the answer.",
            },
            keyTerms: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 to 6 important keywords or definitions highlighted in the answer.",
            },
          },
          required: ["sufficientInfo", "answerMarkdown", "citedPages", "keyTerms"],
        },
      },
    })
  );

  const rawText = (response.text ?? "{}").trim();
  const parsed = JSON.parse(rawText) as ExamAnswerResult;
  return {
    sufficientInfo: Boolean(parsed.sufficientInfo),
    answerMarkdown: parsed.answerMarkdown ?? "",
    citedPages: Array.isArray(parsed.citedPages) ? parsed.citedPages : [],
    keyTerms: Array.isArray(parsed.keyTerms) ? parsed.keyTerms : [],
    insufficientReason: parsed.insufficientReason,
  };
}

export async function generateChapterSummary(
  startPage: number,
  endPage: number,
  pages: PdfPage[]
): Promise<ChapterSummaryResult> {
  const ai = getGeminiClient();
  const rangePages = pages.filter(
    (p) => p.pageNumber >= startPage && p.pageNumber <= endPage && p.text.trim().length > 0
  );

  const contextText = formatPagesContext(rangePages, 42000);
  if (!contextText) {
    throw new AiServiceError(
      `No readable text was found between pages ${startPage} and ${endPage}. Please select pages that contain extracted text.`,
      400
    );
  }

  const prompt = `Summarize pages ${startPage} to ${endPage} of the student's uploaded study notes.

Study Material (Pages ${startPage}–${endPage}):
${contextText}

Requirements:
- Use simple, clear English suitable for fast college exam revision.
- Stay strictly grounded in the provided pages.
- Provide a clear title summarizing the chapter/section topic.
- Provide a concise overview paragraph.
- Extract 4 to 7 important concepts with brief explanations.
- Extract key definitions found in these pages.
- List 5 to 8 high-yield exam revision bullet points.
- Also provide a clean combined Markdown version in "markdownSummary" so the student can copy the entire summary easily.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          "You are SmartStudy-AI, an expert academic summarizer. Produce clear, structured, student-friendly chapter summaries strictly from the uploaded PDF pages.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            overview: { type: Type.STRING },
            keyConcepts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  concept: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ["concept", "explanation"],
              },
            },
            definitions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  term: { type: Type.STRING },
                  definition: { type: Type.STRING },
                },
                required: ["term", "definition"],
              },
            },
            importantPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            markdownSummary: { type: Type.STRING },
          },
          required: [
            "title",
            "overview",
            "keyConcepts",
            "definitions",
            "importantPoints",
            "markdownSummary",
          ],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? "{}").trim()) as ChapterSummaryResult;
  return parsed;
}

export async function generatePracticeQuiz(
  questionCount: 5 | 10 | 15,
  startPage: number,
  endPage: number,
  pages: PdfPage[]
): Promise<QuizQuestion[]> {
  const ai = getGeminiClient();
  const rangePages = pages.filter(
    (p) => p.pageNumber >= startPage && p.pageNumber <= endPage && p.text.trim().length > 0
  );

  const contextText = formatPagesContext(rangePages, 42000);
  if (!contextText) {
    throw new AiServiceError(
      `No readable text was found between pages ${startPage} and ${endPage} to build a quiz.`,
      400
    );
  }

  const prompt = `Create exactly ${questionCount} multiple-choice exam practice questions strictly from pages ${startPage} to ${endPage} of the uploaded study notes.

Study Material:
${contextText}

Requirements:
- Generate EXACTLY ${questionCount} distinct, meaningful college-level questions grounded in the text.
- Each question must have EXACTLY 4 answer options (no "All of the above" shortcuts unless directly tested, make distractors plausible).
- "correctIndex" must be an integer 0, 1, 2, or 3 corresponding to the right option in "options".
- Include a clear, concise 1-2 sentence "explanation" explaining why the correct answer is right based on the notes.
- Include the integer "sourcePage" number from the material.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          "You are SmartStudy-AI, a university exam question designer. Generate accurate, fair multiple-choice questions strictly grounded in the provided study notes.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                  sourcePage: { type: Type.INTEGER },
                },
                required: ["question", "options", "correctIndex", "explanation", "sourcePage"],
              },
            },
          },
          required: ["questions"],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? "{}").trim()) as {
    questions?: Array<{
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
      sourcePage: number;
    }>;
  };

  const list = Array.isArray(parsed.questions) ? parsed.questions : [];
  if (list.length === 0) {
    throw new AiServiceError(
      "Could not generate quiz questions from the selected pages. Try expanding the page range.",
      422
    );
  }

  return list.slice(0, questionCount).map((q, idx) => {
    const opts = Array.isArray(q.options) ? q.options.slice(0, 4) : [];
    while (opts.length < 4) opts.push(`Option ${opts.length + 1}`);
    const validIndex =
      typeof q.correctIndex === "number" && q.correctIndex >= 0 && q.correctIndex <= 3
        ? q.correctIndex
        : 0;
    return {
      id: `q_${idx + 1}_${Date.now()}`,
      question: q.question,
      options: opts,
      correctIndex: validIndex,
      explanation: q.explanation || "Verified against the uploaded study material.",
      sourcePage: typeof q.sourcePage === "number" ? q.sourcePage : startPage,
    };
  });
}

export async function answerSearchQuery(
  query: string,
  pages: PdfPage[],
  matches: SearchSourceMatch[]
): Promise<string> {
  const ai = getGeminiClient();
  const pageMap = new Map(pages.map((p) => [p.pageNumber, p]));
  const retrievedPages = matches
    .map((m) => pageMap.get(m.pageNumber))
    .filter((p): p is PdfPage => Boolean(p));

  const contextText = formatPagesContext(retrievedPages, 24000);

  const prompt = `Student Search Question: "${query}"

Top Relevant Pages Retrieved via TF-IDF Similarity:
${contextText}

Instructions:
- Provide a concise, direct, helpful answer (100-220 words) based ONLY on the retrieved PDF pages above.
- Explicitly mention the relevant page number(s) inline (e.g., "According to Page 4...").
- If the retrieved excerpts only partially touch the keywords and do not actually answer the question, state that clearly.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          "You are SmartStudy-AI's note search assistant. Synthesize concise, page-cited answers strictly from the retrieved study note pages.",
      },
    })
  );

  return (response.text ?? "").trim();
}
