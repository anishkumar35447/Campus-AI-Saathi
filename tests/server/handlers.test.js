// @vitest-environment node
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../server/index.js';
import { createRateLimiter } from '../../server/lib/security.js';

describe('Backend API Routes', () => {
  it('returns health status without leaking secrets', async () => {
    const app = createApp({
      config: { apiKey: 'secret-test-key', model: 'gemini-2.5-flash', allowedOrigin: '' },
      rateLimiter: createRateLimiter({ maxRequests: 50 }),
    });
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.configured).toBe(true);
    expect(res.body.model).toBe('gemini-2.5-flash');
    expect(JSON.stringify(res.body)).not.toContain('secret-test-key');
  });

  it('returns 503 when GEMINI_API_KEY is missing', async () => {
    const app = createApp({
      config: { apiKey: '', model: 'gemini-2.5-flash', allowedOrigin: '' },
      rateLimiter: createRateLimiter({ maxRequests: 50 }),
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

    const app = createApp({
      config: { apiKey: 'test-key', model: 'gemini-2.5-flash', allowedOrigin: '' },
      rateLimiter: createRateLimiter({ maxRequests: 50 }),
      callGeminiApi: mockGemini,
    });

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

  it('generates structured quiz questions and validates input', async () => {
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

    const app = createApp({
      config: { apiKey: 'test-key', model: 'gemini-2.5-flash', allowedOrigin: '' },
      rateLimiter: createRateLimiter({ maxRequests: 50 }),
      callGeminiApi: mockGemini,
    });

    const badRes = await request(app).post('/api/quiz').send({ topic: '', chunks: [] });
    expect(badRes.status).toBe(400);

    const goodRes = await request(app)
      .post('/api/quiz')
      .send({ topic: 'Normalization', count: 3, difficulty: 'medium', language: 'en' });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.quiz.questions[0].correctIndex).toBe(2);
  });
});
