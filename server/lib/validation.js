import { z } from 'zod';
import { LANGUAGES, LIMITS, QUIZ_DIFFICULTIES, STUDY_MODES } from './config.js';
import { sanitizeText } from './security.js';

const chunkSchema = z.object({
  id: z.string().trim().min(1).max(120),
  docId: z.string().trim().min(1).max(80),
  docName: z.string().trim().min(1).max(140),
  page: z.number().int().min(1).max(1000),
  text: z
    .string()
    .transform((val) => sanitizeText(val, LIMITS.MAX_CHUNK_TEXT_LENGTH))
    .refine((val) => val.length > 0, 'Chunk text cannot be empty'),
});

const historyItemSchema = z.object({
  role: z.enum(['user', 'model']),
  text: z
    .string()
    .transform((val) => sanitizeText(val, LIMITS.MAX_HISTORY_TEXT_LENGTH))
    .refine((val) => val.length > 0, 'History message cannot be empty'),
});

const profileSchema = z
  .object({
    major: z.string().trim().max(80).default('Computer Science'),
    year: z.string().trim().max(40).default('2nd Year'),
    goal: z.string().trim().max(80).default('Understand Concepts'),
  })
  .optional();

export const chatRequestSchema = z.object({
  message: z
    .string()
    .transform((val) => sanitizeText(val, LIMITS.MAX_MESSAGE_LENGTH))
    .refine((val) => val.length >= 1, 'Please enter a question or prompt.'),
  language: z.enum(LANGUAGES).default('en'),
  mode: z.enum(STUDY_MODES).default('tutor'),
  history: z.array(historyItemSchema).max(LIMITS.MAX_HISTORY_ITEMS).default([]),
  chunks: z.array(chunkSchema).max(LIMITS.MAX_CHUNKS_IN_REQUEST).default([]),
  profile: profileSchema,
});

export const quizRequestSchema = z
  .object({
    topic: z
      .string()
      .transform((val) => sanitizeText(val, LIMITS.MAX_TOPIC_LENGTH))
      .default(''),
    language: z.enum(LANGUAGES).default('en'),
    difficulty: z.enum(QUIZ_DIFFICULTIES).default('medium'),
    count: z.number().int().min(3).max(8).default(5),
    chunks: z.array(chunkSchema).max(LIMITS.MAX_CHUNKS_IN_REQUEST).default([]),
    profile: profileSchema,
  })
  .refine((data) => data.topic.length > 0 || data.chunks.length > 0, {
    message: 'Provide a study topic or upload a PDF document to generate a quiz.',
    path: ['topic'],
  });

export const pdfUploadSchema = z.object({
  filename: z.string().trim().min(1).max(180),
  contentBase64: z
    .string()
    .trim()
    .min(16, 'PDF payload is empty or invalid.')
    .max(LIMITS.MAX_PDF_BASE64_LENGTH, 'PDF exceeds maximum 8 MB upload limit.'),
});

export function formatZodErrors(zodError) {
  return zodError.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}
