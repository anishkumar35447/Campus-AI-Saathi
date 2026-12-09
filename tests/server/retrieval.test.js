// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { retrieveRelevantChunks, tokenize } from '../../server/lib/retrieval.js';

const SAMPLE_CHUNKS = [
  {
    id: 'c1',
    docId: 'd1',
    docName: 'OS.pdf',
    page: 1,
    text: 'Deadlock occurs when four Coffman conditions hold: Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait.',
  },
  {
    id: 'c2',
    docId: 'd1',
    docName: 'OS.pdf',
    page: 2,
    text: 'Banker algorithm checks safe state before allocating resources in operating systems.',
  },
  {
    id: 'c3',
    docId: 'd2',
    docName: 'Hindi_Polity.pdf',
    page: 4,
    text: 'भारतीय संविधान के अनुच्छेद 21 में जीवन और व्यक्तिगत स्वतंत्रता का मौलिक अधिकार दिया गया है।',
  },
];

describe('Multilingual BM25 Retrieval', () => {
  it('tokenizes both English and Hindi Devanagari text cleanly', () => {
    const tokens = tokenize('संविधान का अनुच्छेद 21 और Deadlock conditions');
    expect(tokens).toContain('संविधान');
    expect(tokens).toContain('अनुच्छेद');
    expect(tokens).toContain('deadlock');
    expect(tokens).not.toContain('का');
  });

  it('ranks the most relevant English chunk highest', () => {
    const results = retrieveRelevantChunks('Explain Banker algorithm safe state', SAMPLE_CHUNKS, {
      topK: 2,
    });
    expect(results[0].id).toBe('c2');
    expect(results[0].relevance).toBeGreaterThan(0);
  });

  it('retrieves Hindi Devanagari chunks accurately', () => {
    const results = retrieveRelevantChunks('संविधान अनुच्छेद 21 मौलिक अधिकार', SAMPLE_CHUNKS, {
      topK: 2,
    });
    expect(results[0].id).toBe('c3');
  });

  it('uses recent user history when follow-up prompt is referential', () => {
    const results = retrieveRelevantChunks('Explain in Hindi', SAMPLE_CHUNKS, {
      topK: 2,
      history: [{ role: 'user', text: 'Tell me about Coffman conditions for deadlock' }],
    });
    expect(results[0].id).toBe('c1');
  });
});
