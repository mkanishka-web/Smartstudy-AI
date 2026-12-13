# SmartStudy-AI — Personal AI Study Assistant

SmartStudy-AI is a full-stack educational web application built to help college students prepare for examinations using their own PDF study materials. Upload lecture slides, textbooks, or handouts to generate exam-oriented answers, structured chapter summaries, interactive practice quizzes, and TF-IDF note search results grounded strictly in your uploaded PDF.

## Core Features

1. **Dashboard**: Real-time session overview showing uploaded documents, processed pages, attempted quizzes, latest score, and quick navigation to every study tool.
2. **Upload Study Material**: Page-by-page PDF text extraction with file validation, scanned/image-only PDF detection (with clear OCR notice), document replacement, and an interactive page previewer.
3. **Exam Answer Generator**: Tailored university-exam answers for **2 Marks**, **5 Marks**, **13 Marks**, and **16 Marks**, including definitions, bullet points, examples, diagrams, page citations, and one-click copy.
4. **Chapter Summary**: Page-range selection with structured summaries covering overview, key concepts, formal definitions, high-yield exam points, and copy support.
5. **AI Quiz Generator**: Generates 5, 10, or 15 multiple-choice questions from a selected page range. Keeps answers hidden until submission, calculates score and percentage, provides per-question explanations, and supports retrying while preserving quiz state across navigation.
6. **Search My Notes**: Ranks relevant PDF pages using TF-IDF and cosine similarity, displays source page excerpts and match scores, and synthesizes a concise page-cited answer.
7. **Study Progress**: Tracks session-only statistics including uploaded documents, completed quizzes, individual scores, average quiz percentage, and recent activity.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express, Multer
- **PDF Processing**: `pdfjs-dist` (Mozilla PDF.js legacy Node build)
- **Search Engine**: Custom TypeScript TF-IDF + Cosine Similarity scorer
- **AI SDK**: Official `@google/genai` SDK (`gemini-4-hydrogen`)

## Local Setup in VS Code (Windows / macOS / Linux)

1. **Open the project folder** in VS Code (`File > Open Folder...`).
2. **Check Node.js**: Ensure Node.js `v20+` (`v22` recommended) is installed (`node -v`).
3. **Install dependencies** in the VS Code integrated terminal:
   ```bash
   npm install
   ```
4. **Configure environment variables**:
   - Copy `.env.example` to `.env`:
     ```bash
     copy .env.example .env
     ```
   - Set `GEMINI_API_KEY` in `.env` to your Gemini API key.
5. **Run the development server**:
   ```bash
   npm run dev
   ```
6. **Open in browser**: Navigate to `http://localhost:3000`.

## Production Build & Deployment

```bash
npm run build
npm run start
```

Set `GEMINI_API_KEY` and `NODE_ENV=production` in your hosting platform's environment/secrets configuration before starting the server on port `3000` (or `PORT`).
