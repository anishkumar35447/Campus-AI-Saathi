// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createRateLimiter, sanitizeFilename, sanitizeText } from '../../server/lib/security.js';
import { chatRequestSchema, quizRequestSchema } from '../../server/lib/validation.js';

describe('Security & Validation utilities', () => {
  it('strips control characters and trims text', () => {
    expect(sanitizeText('  Hello\u0000\u0007 World\nLine 2  ')).toBe('Hello World\nLine 2');
  });

  it('sanitizes filenames against path traversal', () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('passwd');
    expect(sanitizeFilename('notes<script>.pdf')).toBe('notes_script_.pdf');
  });

  it('enforces sliding rate limit window', () => {
    const limiter = createRateLimiter({ windowMs: 1000, maxRequests: 2 });
    expect(limiter('1.2.3.4', 100).allowed).toBe(true);
    expect(limiter('1.2.3.4', 200).allowed).toBe(true);
    expect(limiter('1.2.3.4', 300).allowed).toBe(false);
    expect(limiter('1.2.3.4', 1200).allowed).toBe(true);
  });

  it('validates chat payload and rejects empty messages', () => {
    const emptyRes = chatRequestSchema.safeParse({ message: '   ' });
    expect(emptyRes.success).toBe(false);

    const validRes = chatRequestSchema.safeParse({
      message: 'What is a deadlock?',
      language: 'hi',
      mode: 'exam',
    });
    expect(validRes.success).toBe(true);
    expect(validRes.data.language).toBe('hi');
  });

  it('requires either topic or chunks for quiz generation', () => {
    const emptyQuiz = quizRequestSchema.safeParse({ topic: '', chunks: [] });
    expect(emptyQuiz.success).toBe(false);

    const topicQuiz = quizRequestSchema.safeParse({ topic: 'Normalization', count: 5 });
    expect(topicQuiz.success).toBe(true);
  });
});
