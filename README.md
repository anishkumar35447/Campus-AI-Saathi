# Campus Saathi AI+

> **PromptWars Challenge 3: Human-AI Interaction** — A multilingual (Hindi, English, Hinglish), voice-enabled, document-grounded AI study companion and adaptive quiz lab built specifically for college students.

**Live Deployment:** https://campus-ai-saathi.vercel.app

---

## Judging Criteria Alignment

### 1. Problem Alignment
Generic chatbots fail college students because they give ungrounded answers, ignore regional language comfort, lack university exam structure, and omit active recall. **Campus Saathi AI+** unifies four student-focused workflows:
- **Exam-Ready Study Modes**: `Concept Tutor`, `Exam Prep` (structured 5-mark answers), `PDF Q&A` (strictly grounded), and `Revision Sheet`.
- **Page-Level Source Inspector**: Uploaded lecture PDFs and built-in sample study packs produce clickable `[DocName · p.X]` citation chips that open the exact quoted PDF excerpt and match score.
- **Adaptive Quiz Lab & Tutor Remediation Loop**: Generates 3–8 MCQs (from uploaded PDFs or custom topics), provides instant answer explanations with source references, diagnoses missed questions, and sends weak concepts straight back to the Study Tutor via **Explain Weak Concepts in Tutor**.
- **Session Context & Smart Follow-Ups**: Retains conversation turns and active topic in `sessionStorage`, with 3 contextual follow-up chips generated per AI reply.

### 2. Code Quality
- **Modular Architecture**: Clean separation across framework-agnostic backend services (`server/lib/config.js`, `security.js`, `validation.js`, `pdfParser.js`, `retrieval.js`, `prompts.js`, `geminiClient.js`, `handlers.js`), dual entrypoints (`server/index.js` for Express and `api/*.js` for Vercel serverless with zero duplicated logic), and reusable React hooks/components (`src/hooks/*`, `src/components/*`, `src/services/*`).
- **Clean Error Handling**: Standardized `{ ok: false, error: { code, message } }` backend responses, `AbortController` request cancellation in the UI, and accessible `role="alert"` error banners with actionable messages.

### 3. Security
- **Server-Side API Key Isolation**: `GEMINI_API_KEY` is read strictly on the backend (`process.env.GEMINI_API_KEY`), sent to Gemini via the `x-goog-api-key` header (never in URL query strings), never prefixed with `VITE_`, and verified absent from frontend bundles.
- **`.gitignore` Hygiene**: `.env`, `.env.local`, `.env.*.local`, `node_modules/`, `dist/`, and `*.log` are excluded from version control.
- **Input & Upload Validation**: Strict `zod` schemas (`server/lib/validation.js`), text control-character stripping, path-traversal filename sanitization, `%PDF-` magic-byte header verification, and 8 MB / 60-page upload bounds (`server/lib/pdfParser.js`).
- **Rate & Header Safety**: Sliding-window per-IP rate limiting (`35 req/min`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store`, and sanitized upstream error messages that never leak stack traces or keys.

### 4. Efficiency
- **Fast Structured Inference**: Uses `gemini-3.5-flash-lite` with native JSON schema responses (`responseMimeType: 'application/json'`) for reliable structured answers, follow-ups, cited chunk IDs, and quizzes in a single round-trip.
- **Lightweight Grounded Retrieval**: Extracts per-page PDF text via `unpdf`, splits pages into overlapping chunks, and ranks top-K excerpts in-memory using a Unicode-aware BM25 retriever (`server/lib/retrieval.js`) supporting both English and Hindi Devanagari tokens (`[\p{L}\p{M}\p{N}]+`) without external vector database overhead.

### 5. Testing
- **Automated Test Suite (`npm test`)**: **9/9 test files, 31/31 tests passing** via Vitest + Supertest + React Testing Library covering validation/security (`tests/server/validation.test.js`), prompt builders (`tests/server/prompts.test.js`), multilingual BM25 retrieval (`tests/server/retrieval.test.js`), binary PDF parsing & chunking (`tests/server/pdfParser.test.js`), HTTP API routes (`tests/server/handlers.test.js`), speech helpers (`tests/frontend/speechService.test.js`), Quiz Lab flow (`tests/frontend/QuizLab.test.jsx`), accessibility & modal focus (`tests/frontend/accessibility.test.jsx`), and full app integration (`tests/frontend/App.test.jsx`).
- **Health & Build Checks**: `/api/health` endpoint verifies server readiness and key configuration without exposing secrets, paired with `npm run build` production bundling verification.

### 6. Accessibility & UX
- **Multilingual Switching (`EN` / `हिंदी` / `Hinglish`)**: Translates UI labels (`src/i18n/translations.js`) and adapts AI explanations while preserving English technical terms in parentheses for Indian university exams (e.g., `डेडलॉक (Deadlock)`).
- **Voice Input & Spoken AI Replies**: Browser-native Web Speech API microphone dictation (`hi-IN` / `en-IN`, `Alt+M`) with live interim transcripts, plus markdown-stripped Text-to-Speech (`Listen`, `Auto-Speak`, `0.9x–1.2x` speed).
- **Keyboard-First & Responsive Design**: Semantic HTML5 landmarks, skip-to-content link, `aria-live` status regions, WCAG AA light/dark theme tokens (`Alt+T`), full keyboard shortcut modal (`?`), and responsive mobile drawer layout (`375px+`).

---

## Architecture Overview

```text
React + Vite Frontend (src/)
   ├── Multilingual UI & Session Memory (sessionStorage)
   ├── Web Speech API (STT mic + TTS audio)
   └── Calls /api/* (NEVER touches GEMINI_API_KEY)
            │
            ▼
Secure Backend API (server/index.js + api/*.js sharing server/lib/*)
   ├── Security headers + sliding-window IP rate limiter + Zod validation
   ├── PDF magic-byte check (%PDF-) + unpdf page extraction + BM25 retrieval
   └── Gemini 3.5 Flash Lite proxy using x-goog-api-key header from process.env
```

---

## Quick Start

### 1. Prerequisites
- **Node.js** `>= 20.0.0` (tested on Node 22 LTS)
- A Google Gemini API key from Google AI Studio

### 2. Install & Configure
```bash
npm install
cp .env.example .env
```

Edit `.env` and add your Gemini API key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=3001
```

### 3. Run Locally (Frontend + Backend)
```bash
npm run dev
```
- Frontend: `http://localhost:5173` (proxies `/api/*` to `http://localhost:3001`)
- Backend API: `http://localhost:3001`

### 4. Production Build & Serve
```bash
npm run build
npm start
```

### 5. Run Automated Tests
```bash
npm test
```

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Enter` / `Shift+Enter` | Send prompt / Insert newline |
| `Alt + M` | Toggle Voice Microphone (`hi-IN` / `en-IN`) |
| `Alt + L` | Cycle Language (`EN` → `हिंदी` → `Hinglish`) |
| `Alt + 1` / `Alt + 2` | Switch between Study Tutor & Quiz Lab |
| `Alt + T` | Toggle Dark / Light Mode |
| `?` / `Esc` | Open Shortcuts / Close active modal |

---

## Deployment (Vercel)

1. Push this repository to GitHub/GitLab.
2. Import into Vercel (uses `vercel.json` automatically).
3. Add `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash-lite` in **Project Settings → Environment Variables**.
4. Deploy — `/api/health`, `/api/pdf`, `/api/chat`, and `/api/quiz` run as serverless functions alongside the Vite static bundle.
   *(Note: Vercel Hobby serverless functions enforce a 4.5 MB HTTP request body limit; local/Node server mode supports PDF uploads up to 8 MB.)*
