import crypto from 'node:crypto';
import { getServerConfig, LIMITS } from './config.js';
import { callGeminiApi, GeminiClientError, parseStructuredJson } from './geminiClient.js';
import { parsePdfBuffer } from './pdfParser.js';
import { buildChatPayload, buildQuizPayload } from './prompts.js';
import { retrieveRelevantChunks, sampleRepresentativeChunks } from './retrieval.js';
import {
  applyCorsHeaders,
  applySecurityHeaders,
  createRateLimiter,
  getClientIp,
  sendError,
  sendJson,
} from './security.js';
import {
  chatRequestSchema,
  formatZodErrors,
  pdfUploadSchema,
  quizRequestSchema,
} from './validation.js';

const defaultRateLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 35 });

const DEFAULT_FOLLOWUPS = {
  en: ['Explain with a simpler analogy', 'Turn this into a 5-mark exam answer', 'Quiz me on this concept'],
  hi: ['सरल उदाहरण से समझाएं', 'इसे परीक्षा के 5-अंक उत्तर में लिखें', 'इस पर 3 प्रश्न पूछें'],
  bilingual: ['Iska real-life example do', 'Exam ke liye key points batao', 'Is topic par quiz lo'],
};

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body);
  }
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > 14 * 1024 * 1024) {
      throw new Error('BODY_TOO_LARGE');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function prepareRequest(req, res, allowedMethods, deps = {}) {
  const config = deps.config || getServerConfig();
  applySecurityHeaders(res);
  applyCorsHeaders(req, res, config.allowedOrigin);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return { handled: true, config };
  }

  if (!allowedMethods.includes(req.method)) {
    sendError(res, 405, 'METHOD_NOT_ALLOWED', `Method ${req.method} is not allowed.`);
    return { handled: true, config };
  }

  const limiter = deps.rateLimiter || defaultRateLimiter;
  const ip = getClientIp(req);
  const limitStatus = limiter(ip);
  res.setHeader('X-RateLimit-Remaining', String(limitStatus.remaining));

  if (!limitStatus.allowed) {
    res.setHeader('Retry-After', String(Math.ceil(limitStatus.resetAfterMs / 1000)));
    sendError(
      res,
      429,
      'RATE_LIMITED',
      'Too many requests. Please pause briefly before sending another request.',
    );
    return { handled: true, config };
  }

  return { handled: false, config };
}

export async function handleHealth(req, res, deps = {}) {
  const { handled, config } = prepareRequest(req, res, ['GET'], deps);
  if (handled) return;

  return sendJson(res, 200, {
    ok: true,
    service: 'campus-saathi-ai',
    model: config.model,
    configured: Boolean(config.apiKey),
    limits: {
      maxPdfBytes: LIMITS.MAX_PDF_BYTES,
      maxPdfPages: LIMITS.MAX_PDF_PAGES,
      maxMessageLength: LIMITS.MAX_MESSAGE_LENGTH,
    },
  });
}

export async function handlePdfUpload(req, res, deps = {}) {
  const { handled } = prepareRequest(req, res, ['POST'], deps);
  if (handled) return;

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const isTooLarge = err?.message === 'BODY_TOO_LARGE';
    return sendError(
      res,
      isTooLarge ? 413 : 400,
      isTooLarge ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON',
      isTooLarge ? 'Upload exceeds maximum payload size.' : 'Invalid JSON request body.',
    );
  }

  const parsed = pdfUploadSchema.safeParse(body);
  if (!parsed.success) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid PDF upload payload.', formatZodErrors(parsed.error));
  }

  const base64Clean = parsed.data.contentBase64.replace(/^data:application\/pdf;base64,/i, '');
  const buffer = Buffer.from(base64Clean, 'base64');
  const docId = `doc-${crypto.randomUUID().slice(0, 8)}`;

  try {
    const parser = deps.parsePdfBuffer || parsePdfBuffer;
    const document = await parser({
      buffer,
      filename: parsed.data.filename,
      docId,
    });
    return sendJson(res, 200, { ok: true, document });
  } catch (err) {
    const errorMap = {
      EMPTY_PDF: [400, 'The uploaded PDF file is empty.'],
      PDF_TOO_LARGE: [413, 'PDF exceeds the 8 MB maximum file size.'],
      INVALID_PDF_HEADER: [400, 'File does not appear to be a valid PDF document.'],
      NO_EXTRACTABLE_TEXT: [
        422,
        'No selectable text was found in this PDF. Please upload a text-based PDF rather than scanned images.',
      ],
    };
    const [status, message] = errorMap[err?.message] || [
      422,
      'Could not extract text from this PDF. Please verify the file is not password-protected or corrupted.',
    ];
    return sendError(res, status, err?.message || 'PDF_PARSE_FAILED', message);
  }
}

export async function handleChat(req, res, deps = {}) {
  const { handled, config } = prepareRequest(req, res, ['POST'], deps);
  if (handled) return;

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendError(res, 400, 'INVALID_JSON', 'Invalid JSON request body.');
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return sendError(
      res,
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message || 'Invalid chat request.',
      formatZodErrors(parsed.error),
    );
  }

  const { message, language, mode, history, chunks, profile } = parsed.data;
  const retrievedChunks = retrieveRelevantChunks(message, chunks, { topK: 5, history });
  const payload = buildChatPayload({
    message,
    language,
    mode,
    history,
    retrievedChunks,
    profile,
  });

  try {
    const geminiCall = deps.callGeminiApi || callGeminiApi;
    const rawText = await geminiCall({
      apiKey: config.apiKey,
      model: config.model,
      payload,
      fetchImpl: deps.fetchImpl,
    });

    let result;
    try {
      result = parseStructuredJson(rawText);
    } catch {
      result = {
        answer: rawText,
        followUps: DEFAULT_FOLLOWUPS[language] || DEFAULT_FOLLOWUPS.en,
        citedChunkIds: [],
        detectedTopic: 'Study Discussion',
      };
    }

    const answer = typeof result.answer === 'string' && result.answer.trim() ? result.answer.trim() : rawText;
    const rawFollowUps = Array.isArray(result.followUps)
      ? result.followUps.filter((item) => typeof item === 'string' && item.trim()).slice(0, 3)
      : [];
    const followUps =
      rawFollowUps.length > 0
        ? rawFollowUps
        : DEFAULT_FOLLOWUPS[language] || DEFAULT_FOLLOWUPS.en;

    const citedIds = new Set(Array.isArray(result.citedChunkIds) ? result.citedChunkIds : []);
    let sources = retrievedChunks.filter((chunk) => citedIds.has(chunk.id));
    if (sources.length === 0 && retrievedChunks.length > 0 && mode === 'document') {
      sources = retrievedChunks.slice(0, 3);
    }

    return sendJson(res, 200, {
      ok: true,
      answer,
      followUps,
      detectedTopic:
        typeof result.detectedTopic === 'string' && result.detectedTopic.trim()
          ? result.detectedTopic.trim().slice(0, 60)
          : 'Study Session',
      sources: sources.map((s) => ({
        id: s.id,
        docId: s.docId,
        docName: s.docName,
        page: s.page,
        excerpt: s.excerpt || s.text.slice(0, 260),
        relevance: s.relevance ?? 0.5,
      })),
    });
  } catch (err) {
    if (err instanceof GeminiClientError) {
      return sendError(res, err.status, err.code, err.message);
    }
    return sendError(res, 500, 'INTERNAL_ERROR', 'Unexpected error while generating study response.');
  }
}

export async function handleQuiz(req, res, deps = {}) {
  const { handled, config } = prepareRequest(req, res, ['POST'], deps);
  if (handled) return;

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendError(res, 400, 'INVALID_JSON', 'Invalid JSON request body.');
  }

  const parsed = quizRequestSchema.safeParse(body);
  if (!parsed.success) {
    return sendError(
      res,
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message || 'Invalid quiz request.',
      formatZodErrors(parsed.error),
    );
  }

  const { topic, language, difficulty, count, chunks, profile } = parsed.data;
  const retrievedChunks =
    chunks.length > 0
      ? topic
        ? retrieveRelevantChunks(topic, chunks, { topK: 6 })
        : sampleRepresentativeChunks(chunks, 6)
      : [];

  const payload = buildQuizPayload({
    topic,
    language,
    difficulty,
    count,
    retrievedChunks,
    profile,
  });

  try {
    const geminiCall = deps.callGeminiApi || callGeminiApi;
    const rawText = await geminiCall({
      apiKey: config.apiKey,
      model: config.model,
      payload,
      fetchImpl: deps.fetchImpl,
    });

    const parsedQuiz = parseStructuredJson(rawText);
    const rawQuestions = Array.isArray(parsedQuiz?.questions) ? parsedQuiz.questions : [];

    const questions = rawQuestions
      .filter((q) => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length >= 2)
      .slice(0, count)
      .map((q, idx) => {
        const normalizedOptions = q.options.slice(0, 4).map((opt) => String(opt));
        while (normalizedOptions.length < 4) {
          normalizedOptions.push(`Option ${normalizedOptions.length + 1}`);
        }
        const safeCorrect =
          Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4
            ? q.correctIndex
            : 0;
        return {
          id: q.id || `q-${idx + 1}`,
          question: q.question.trim(),
          options: normalizedOptions,
          correctIndex: safeCorrect,
          explanation:
            typeof q.explanation === 'string' && q.explanation.trim()
              ? q.explanation.trim()
              : 'Review the core definition and try again.',
          sourceRef:
            typeof q.sourceRef === 'string' && q.sourceRef.trim()
              ? q.sourceRef.trim()
              : topic || 'Study Notes',
        };
      });

    if (questions.length === 0) {
      return sendError(
        res,
        502,
        'INVALID_QUIZ_OUTPUT',
        'Could not generate valid quiz questions. Please try refining your topic.',
      );
    }

    return sendJson(res, 200, {
      ok: true,
      quiz: {
        title: parsedQuiz?.title || `${topic || 'Document'} Practice Quiz`,
        topic: parsedQuiz?.topic || topic || 'Uploaded Study Material',
        difficulty,
        language,
        questions,
      },
    });
  } catch (err) {
    if (err instanceof GeminiClientError) {
      return sendError(res, err.status, err.code, err.message);
    }
    return sendError(res, 500, 'INTERNAL_ERROR', 'Unexpected error while generating quiz.');
  }
}
