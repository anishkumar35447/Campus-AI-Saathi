// @vitest-environment node
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../server/index.js';
import { createRateLimiter } from '../../server/lib/security.js';

function createTestApp(overrides = {}) {
  return createApp({
    config: { apiKey: 'test-key', model: 'gemini-3.5-flash-lite', allowedOrigin: '' },
    rateLimiter: createRateLimiter({ maxRequests: 50 }),
    ...overrides,
  });
}

describe('Backend API Routes', () => {
  it('returns health status without leaking secrets', async () => {
    const app = createTestApp({
      config: { apiKey: 'secret-test-key', model: 'gemini-3.5-flash-lite', allowedOrigin: '' },
    });
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.configured).toBe(true);
    expect(res.body.model).toBe('gemini-3.5-flash-lite');
    expect(JSON.stringify(res.body)).not.toContain('secret-test-key');
  });

  it('enforces allowed HTTP methods and rate limits', async () => {
    const app = createTestApp({
      rateLimiter: createRateLimiter({ windowMs: 60_000, maxRequests: 1 }),
    });

    const methodRes = await request(app).post('/api/health');
    expect(methodRes.status).toBe(405);
    expect(methodRes.body.error.code).toBe('METHOD_NOT_ALLOWED');

    const okRes = await request(app).get('/api/health');
    expect(okRes.status).toBe(200);

    const throttledRes = await request(app).get('/api/health');
    expect(throttledRes.status).toBe(429);
    expect(throttledRes.body.error.code).toBe('RATE_LIMITED');
  });

  it('returns 503 when GEMINI_API_KEY is missing', async () => {
    const app = createTestApp({
      config: { apiKey: '', model: 'gemini-3.5-flash-lite', allowedOrigin: '' },
    });
    const res = await request(app).post('/api/chat').send({ message: 'Explain OSI model' });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('GEMINI_NOT_CONFIGURED');
  });

  it('returns grounded chat answer, follow-ups, and cited sources', async () => {
    const mockGemini = vi.fn().mockResolvedValue(
      JSON.stringify({
        answer: 'Deadlock requires Mutual Exclusion and Circular Wait [Page 1].',
        followUps: ['Give a campus analogy', 'Explain in Hindi', 'Quiz me on Coffman'],
        citedChunkIds: ['chunk-1'],
        detectedTopic: 'OS Deadlocks',
      }),
    );

    const app = createTestApp({ callGeminiApi: mockGemini });
    const res = await request(app)
      .post('/api/chat')
      .send({
        message: 'What causes deadlock?',
        language: 'en',
        mode: 'document',
        chunks: [
          {
            id: 'chunk-1',
            docId: 'd1',
            docName: 'OS_Notes.pdf',
            page: 1,
            text: 'Four Coffman conditions cause deadlock: Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait.',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.followUps).toHaveLength(3);
    expect(res.body.sources).toHaveLength(1);
    expect(res.body.sources[0].page).toBe(1);
    expect(res.body.detectedTopic).toBe('OS Deadlocks');
  });

  it('falls back cleanly when model returns plain text in Hindi or omits document citations', async () => {
    const mockPlainHindi = vi.fn().mockResolvedValue('डेडलॉक चार शर्तों के कारण होता है।');
    const app = createTestApp({ callGeminiApi: mockPlainHindi });

    const res = await request(app)
      .post('/api/chat')
      .send({
        message: 'डेडलॉक समझाएं',
        language: 'hi',
        mode: 'document',
        chunks: [
          {
            id: 'chunk-hi',
            docId: 'd1',
            docName: 'OS_Notes.pdf',
            page: 3,
            text: 'Deadlock prevention breaks Coffman conditions.',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.answer).toContain('डेडलॉक');
    expect(res.body.followUps).toHaveLength(3);
    expect(res.body.followUps[0]).toMatch(/[\u0900-\u097F]/);
    expect(res.body.sources).toHaveLength(1);
    expect(res.body.sources[0].page).toBe(3);
  });

  it('generates structured quiz questions and handles invalid quiz outputs', async () => {
    const mockGemini = vi.fn().mockResolvedValue(
      JSON.stringify({
        title: 'DBMS Quiz',
        topic: 'Normalization',
        questions: [
          {
            id: 'q1',
            question: 'Which normal form eliminates transitive dependency?',
            options: ['1NF', '2NF', '3NF', 'Unnormalized'],
            correctIndex: 2,
            explanation: '3NF eliminates non-prime transitive dependencies.',
            sourceRef: 'DBMS.pdf · Page 1',
          },
        ],
      }),
    );

    const app = createTestApp({ callGeminiApi: mockGemini });
    const badRes = await request(app).post('/api/quiz').send({ topic: '', chunks: [] });
    expect(badRes.status).toBe(400);

    const goodRes = await request(app)
      .post('/api/quiz')
      .send({ topic: 'Normalization', count: 3, difficulty: 'medium', language: 'en' });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.quiz.questions[0].correctIndex).toBe(2);

    const emptyQuizApp = createTestApp({
      callGeminiApi: vi.fn().mockResolvedValue(JSON.stringify({ title: 'Empty', topic: 'X', questions: [] })),
    });
    const emptyQuizRes = await request(emptyQuizApp).post('/api/quiz').send({ topic: 'X', count: 3 });
    expect(emptyQuizRes.status).toBe(502);
    expect(emptyQuizRes.body.error.code).toBe('INVALID_QUIZ_OUTPUT');
  });
});
