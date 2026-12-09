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

  it('validates chat payload and rejects empty or oversized messages', () => {
    const emptyRes = chatRequestSchema.safeParse({ message: '   ' });
    expect(emptyRes.success).toBe(false);

    const validRes = chatRequestSchema.safeParse({
      message: 'What is a deadlock?',
      language: 'hi',
      mode: 'exam',
    });
    expect(validRes.success).toBe(true);
    expect(validRes.data.language).toBe('hi');

    // sanitizeText clamps to 4000 chars cleanly without crashing
    const longRes = chatRequestSchema.safeParse({ message: 'a'.repeat(5000) });
    expect(longRes.success).toBe(true);
    expect(longRes.data.message.length).toBe(4000);
  });

  it('rejects unsupported language, study mode, and excessive history items', () => {
    expect(chatRequestSchema.safeParse({ message: 'Hi', language: 'fr' }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: 'Hi', mode: 'invalid' }).success).toBe(false);

    const tooMuchHistory = Array.from({ length: 17 }, () => ({ role: 'user', text: 'turn' }));
    expect(chatRequestSchema.safeParse({ message: 'Hi', history: tooMuchHistory }).success).toBe(false);
  });

  it('validates quiz topic/chunks requirement and count/difficulty bounds', () => {
    expect(quizRequestSchema.safeParse({ topic: '', chunks: [] }).success).toBe(false);
    expect(quizRequestSchema.safeParse({ topic: 'DBMS', count: 2 }).success).toBe(false);
    expect(quizRequestSchema.safeParse({ topic: 'DBMS', count: 9 }).success).toBe(false);
    expect(quizRequestSchema.safeParse({ topic: 'DBMS', difficulty: 'extreme' }).success).toBe(false);

    const validQuiz = quizRequestSchema.safeParse({
      topic: 'Normalization',
      count: 5,
      difficulty: 'hard',
      language: 'bilingual',
    });
    expect(validQuiz.success).toBe(true);
  });
});
