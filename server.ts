import "dotenv/config";
import express from "express";
import multer from "multer";
import path from "node:path";
import type { Request, Response } from "express";
import { extractPdfDocument, PdfValidationError } from "./server/pdfProcessor.ts";
import { searchPagesTfIdf } from "./server/searchEngine.ts";
import {
  AiServiceError,
  answerSearchQuery,
  generateChapterSummary,
  generateExamAnswer,
  generatePracticeQuiz,
} from "./server/aiService.ts";
import type { MarkCategory, PdfPage } from "./src/types/study.ts";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "20mb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB max
  },
  fileFilter: (_req, file, cb) => {
    const isPdfMime = file.mimetype === "application/pdf";
    const isPdfExt = file.originalname.toLowerCase().endsWith(".pdf");
    if (isPdfMime || isPdfExt) {
      cb(null, true);
    } else {
      cb(new PdfValidationError("Only PDF (.pdf) files are accepted.", 400));
    }
  },
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true, service: "SmartStudy-AI" });
});

app.post("/api/pdf/upload", (req: Request, res: Response) => {
  upload.single("file")(req, res, async (uploadErr: unknown) => {
    if (uploadErr) {
      if (uploadErr instanceof multer.MulterError && uploadErr.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          error: "File is too large. Please upload a PDF smaller than 25 MB.",
        });
      }
      const message =
        uploadErr instanceof Error ? uploadErr.message : "Failed to receive the uploaded file.";
      return res.status(400).json({ error: message });
    }

    if (!req.file) {
      return res.status(400).json({ error: "Please select a PDF file to upload." });
    }

    try {
      const doc = await extractPdfDocument(
        req.file.buffer,
        req.file.originalname,
        req.file.size
      );
      return res.json({ document: doc });
    } catch (err: unknown) {
      if (err instanceof PdfValidationError) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      return res.status(500).json({
        error: "An unexpected error occurred while reading the PDF. Please try another file.",
      });
    }
  });
});

app.post("/api/study/exam-answer", async (req: Request, res: Response) => {
  try {
    const { question, marks, pages } = req.body as {
      question?: string;
      marks?: MarkCategory;
      pages?: PdfPage[];
    };

    const cleanQuestion = (question ?? "").trim();
    if (!cleanQuestion || cleanQuestion.length < 3) {
      return res.status(400).json({ error: "Please enter a clear exam question." });
    }
    const validMarks: MarkCategory[] = ["2 Marks", "5 Marks", "13 Marks", "16 Marks"];
    const selectedMarks: MarkCategory = marks && validMarks.includes(marks) ? marks : "5 Marks";

    if (!Array.isArray(pages) || pages.length === 0) {
      return res.status(400).json({ error: "Please upload a readable PDF document first." });
    }

    const result = await generateExamAnswer(cleanQuestion, selectedMarks, pages);
    return res.json({ result });
  } catch (err: unknown) {
    if (err instanceof AiServiceError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return res.status(500).json({ error: "Failed to generate exam answer. Please try again." });
  }
});

app.post("/api/study/summary", async (req: Request, res: Response) => {
  try {
    const { startPage, endPage, pages } = req.body as {
      startPage?: number;
      endPage?: number;
      pages?: PdfPage[];
    };

    if (!Array.isArray(pages) || pages.length === 0) {
      return res.status(400).json({ error: "Please upload a readable PDF document first." });
    }

    const sPage = Math.max(1, Number(startPage) || 1);
    const ePage = Math.min(pages.length, Math.max(sPage, Number(endPage) || pages.length));

    const summary = await generateChapterSummary(sPage, ePage, pages);
    return res.json({ summary });
  } catch (err: unknown) {
    if (err instanceof AiServiceError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return res.status(500).json({ error: "Failed to generate chapter summary. Please try again." });
  }
});

app.post("/api/study/quiz", async (req: Request, res: Response) => {
  try {
    const { questionCount, startPage, endPage, pages } = req.body as {
      questionCount?: number;
      startPage?: number;
      endPage?: number;
      pages?: PdfPage[];
    };

    if (!Array.isArray(pages) || pages.length === 0) {
      return res.status(400).json({ error: "Please upload a readable PDF document first." });
    }

    const count: 5 | 10 | 15 =
      questionCount === 10 ? 10 : questionCount === 15 ? 15 : 5;
    const sPage = Math.max(1, Number(startPage) || 1);
    const ePage = Math.min(pages.length, Math.max(sPage, Number(endPage) || pages.length));

    const questions = await generatePracticeQuiz(count, sPage, ePage, pages);
    return res.json({ questions });
  } catch (err: unknown) {
    if (err instanceof AiServiceError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return res.status(500).json({ error: "Failed to generate practice quiz. Please try again." });
  }
});

app.post("/api/study/search", async (req: Request, res: Response) => {
  try {
    const { query, pages } = req.body as {
      query?: string;
      pages?: PdfPage[];
    };

    const cleanQuery = (query ?? "").trim();
    if (!cleanQuery || cleanQuery.length < 2) {
      return res.status(400).json({ error: "Please enter keywords or a question to search." });
    }

    if (!Array.isArray(pages) || pages.length === 0) {
      return res.status(400).json({ error: "Please upload a readable PDF document first." });
    }

    const matches = searchPagesTfIdf(cleanQuery, pages, 5, 0.025);
    if (matches.length === 0) {
      return res.json({
        result: {
          found: false,
          answer: "",
          sources: [],
          message:
            "No matching content was found in your uploaded notes for that query. Try broader keywords or terms directly from your syllabus.",
        },
      });
    }

    const answer = await answerSearchQuery(cleanQuery, pages, matches);
    return res.json({
      result: {
        found: true,
        answer,
        sources: matches,
      },
    });
  } catch (err: unknown) {
    if (err instanceof AiServiceError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return res.status(500).json({ error: "Failed to search your notes. Please try again." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SmartStudy-AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
