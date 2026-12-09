# Campus Saathi AI+

> **PromptWars Challenge 3: Human-AI Interaction** — A multilingual (Hindi, English, Hinglish), voice-enabled, document-grounded AI study companion and adaptive quiz lab built specifically for college students.

---

## Why Campus Saathi AI+ (Problem Alignment)

Generic chatbots fail college students because they give ungrounded wall-of-text answers, ignore regional language comfort, lack exam formatting, and offer no active recall loop. **Campus Saathi AI+** solves this with four integrated study workflows:

1. **Multilingual Hindi, English & Hinglish Conversations**: Switch seamlessly between `English`, `हिंदी` (Devanagari), and `Hinglish`. Both UI labels and AI explanations adapt, keeping key technical terms in English brackets for Indian university exams (e.g., `डेडलॉक (Deadlock)`).
2. **Voice Input & Spoken AI Replies**: Browser-native speech recognition (`en-IN` / `hi-IN`) with live interim transcript preview, plus markdown-cleaned spoken audio (`Listen` / `Auto-Speak` / `0.9x–1.2x` speed).
3. **PDF Upload & Grounded Page Citations**: Upload lecture notes (`.pdf`, up to 8 MB) or load built-in sample study packs. The backend validates `%PDF-` magic bytes, extracts per-page text, runs Unicode-aware BM25 retrieval across English and Devanagari text, and cites exact `[DocName · Page X]` sources in a clickable **Source Inspector** drawer.
4. **Personalized Study Modes & Adaptive Quiz Lab**:
   - **Study Profile**: Personalize by Major, Year, and Study Goal.
   - **4 Study Modes**: `Concept Tutor`, `Exam Prep` (5-mark answer structure), `PDF Q&A` (strictly grounded), and `Revision Sheet`.
   - **Adaptive Quiz Lab**: Generate 3–8 MCQs from uploaded PDFs or any topic in English, Hindi, or Hinglish, get instant feedback with explanations, and send missed concepts directly back to the Tutor for targeted remediation.
   - **Session Memory & Smart Follow-ups**: Multi-turn context persisted within the session (`sessionStorage`) plus 3 dynamic follow-up chips on every reply.

---

## Architecture & Security

```text
React + Vite Frontend (src/)
   ├── Multilingual UI & Study Session State (sessionStorage)
   ├── Web Speech API (STT mic + TTS audio)
   └── Calls /api/* (NEVER touches GEMINI_API_KEY)
            │
            ▼
Secure Backend API (server/index.js + api/*.js sharing server/lib/*)
   ├── Security headers (X-Content-Type-Options, X-Frame-Options, Referrer-Policy)
   ├── Sliding-window IP rate limiter + Zod schema validation
   ├── PDF magic-byte check (%PDF-) + unpdf page extraction + BM25 retrieval
   └── Gemini API proxy using x-goog-api-key header from process.env
```

- **Zero API Key Exposure**: `GEMINI_API_KEY` is read exclusively on the server (`server/lib/config.js`) and never prefixed with `VITE_`.
- **Dual Deployment Support**: Runs identically via Express (`npm run dev` / `npm start`) and Vercel Serverless Functions (`api/*.js` + `vercel.json`).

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

## Keyboard Shortcuts & Accessibility

| Shortcut | Action |
|---|---|
| `Enter` / `Shift+Enter` | Send prompt / Insert newline |
| `Alt + M` | Toggle Voice Microphone (`hi-IN` / `en-IN`) |
| `Alt + L` | Cycle Language (`EN` → `हिंदी` → `Hinglish`) |
| `Alt + 1` / `Alt + 2` | Switch between Study Tutor & Quiz Lab |
| `Alt + T` | Toggle Dark / Light Mode |
| `?` / `Esc` | Open Shortcuts / Close active modal |

Built with semantic HTML5 landmarks, skip-to-content link, `aria-live` announcements, `prefers-reduced-motion` support, and WCAG AA contrast tokens in both Light and Dark themes.

---

## Deployment (Vercel)

1. Push this repository to GitHub/GitLab.
2. Import into Vercel (uses `vercel.json` automatically).
3. Add `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash-lite` in **Project Settings → Environment Variables**.
4. Deploy — `/api/health`, `/api/pdf`, `/api/chat`, and `/api/quiz` run as serverless functions alongside the Vite static bundle.
