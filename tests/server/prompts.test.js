// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildChatPayload, buildQuizPayload } from '../../server/lib/prompts.js';

describe('Prompt Builders', () => {
  it('builds multilingual chat payloads with language and mode guidance', () => {
    const hiPayload = buildChatPayload({
      message: 'डेडलॉक समझाएं',
      language: 'hi',
      mode: 'document',
      history: [{ role: 'user', text: 'Previous turn' }],
      retrievedChunks: [
        { id: 'c1', docId: 'd1', docName: 'OS.pdf', page: 2, text: 'Coffman conditions' },
      ],
      profile: { major: 'CSE', year: '2nd Year', goal: 'Exam Prep' },
    });

    const sysText = hiPayload.systemInstruction.parts[0].text;
    expect(sysText).toContain('Devanagari');
    expect(sysText).toContain('Document Q&A');
    expect(sysText).toContain('CSE (2nd Year)');
    expect(hiPayload.generationConfig.temperature).toBe(0.25);
    expect(hiPayload.contents).toHaveLength(2);
    expect(hiPayload.contents[1].parts[0].text).toContain('[ChunkID: c1 | Document: OS.pdf | Page: 2]');
  });

  it('supports bilingual Hinglish mode and higher tutor temperature', () => {
    const bilingualPayload = buildChatPayload({
      message: 'Graphs vs Trees?',
      language: 'bilingual',
      mode: 'tutor',
      history: [],
      retrievedChunks: [],
    });

    expect(bilingualPayload.systemInstruction.parts[0].text).toContain('Hinglish');
    expect(bilingualPayload.generationConfig.temperature).toBe(0.55);
  });

  it('builds structured quiz payloads with question count and difficulty', () => {
    const quizPayload = buildQuizPayload({
      topic: 'DBMS Normalization',
      language: 'en',
      difficulty: 'hard',
      count: 8,
      retrievedChunks: [],
      profile: { major: 'IT', year: '3rd Year', goal: 'GATE Prep' },
    });

    const sysText = quizPayload.systemInstruction.parts[0].text;
    expect(sysText).toContain('Difficulty: hard');
    expect(sysText).toContain('exactly 8 multiple-choice questions');
    expect(quizPayload.generationConfig.responseMimeType).toBe('application/json');
  });
});
