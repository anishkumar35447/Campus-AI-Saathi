const STOPWORDS = new Set([
  // English
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'have',
  'how', 'in', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'this', 'to',
  'was', 'what', 'when', 'where', 'which', 'who', 'why', 'will', 'with', 'you',
  'your', 'can', 'could', 'would', 'should', 'explain', 'tell', 'give', 'me',
  // Hindi (Devanagari & transliterated)
  'का', 'की', 'के', 'को', 'में', 'से', 'पर', 'है', 'हैं', 'था', 'थे', 'थी', 'और',
  'या', 'एक', 'यह', 'वह', 'इस', 'उस', 'क्या', 'कैसे', 'क्यों', 'कब', 'बताओ', 'समझाओ',
  'kya', 'hai', 'aur', 'kaise', 'mein', 'ko', 'ke', 'ki', 'ka', 'batao', 'samjhao',
]);

/**
 * Tokenizes English and Hindi Devanagari text (including combining marks) while filtering stopwords.
 * @param {string} text
 * @returns {string[]}
 */
export function tokenize(text) {
  if (typeof text !== 'string' || !text) return [];
  const matches = text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  return matches.filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

function buildEffectiveQuery(query, history = []) {
  const tokens = tokenize(query);
  // If the current prompt is very short or referential (e.g. "explain in Hindi", "give example"),
  // blend recent user turns so retrieval preserves active topic context.
  if (tokens.length <= 3 && Array.isArray(history) && history.length > 0) {
    const recentUserTurns = history
      .filter((item) => item.role === 'user')
      .slice(-2)
      .map((item) => item.text)
      .join(' ');
    return `${query} ${recentUserTurns}`.trim();
  }
  return query;
}

/**
 * Ranks document chunks using BM25 scoring with exact-phrase boost and history blending.
 * @param {string} query
 * @param {Array<object>} chunks
 * @param {{ topK?: number, history?: Array<{ role: string, text: string }> }} [options]
 */
export function retrieveRelevantChunks(query, chunks, { topK = 5, history = [] } = {}) {
  if (!Array.isArray(chunks) || chunks.length === 0) return [];

  const effectiveQuery = buildEffectiveQuery(query, history);
  const queryTokens = tokenize(effectiveQuery);

  if (queryTokens.length === 0) {
    return sampleRepresentativeChunks(chunks, topK);
  }

  const docCount = chunks.length;
  const docFreq = new Map();
  const chunkTokensList = chunks.map((chunk) => {
    const tokens = tokenize(`${chunk.docName} ${chunk.text}`);
    const unique = new Set(tokens);
    for (const token of unique) {
      docFreq.set(token, (docFreq.get(token) || 0) + 1);
    }
    return tokens;
  });

  const avgLen =
    chunkTokensList.reduce((sum, list) => sum + list.length, 0) / Math.max(1, docCount);
  const k1 = 1.4;
  const b = 0.75;
  const lowerQuery = effectiveQuery.toLowerCase();

  const scored = chunks.map((chunk, idx) => {
    const tokens = chunkTokensList[idx];
    const tfMap = new Map();
    for (const t of tokens) {
      tfMap.set(t, (tfMap.get(t) || 0) + 1);
    }

    let score = 0;
    for (const qToken of queryTokens) {
      const tf = tfMap.get(qToken) || 0;
      if (tf === 0) continue;
      const df = docFreq.get(qToken) || 0;
      const idf = Math.log(1 + (docCount - df + 0.5) / (df + 0.5));
      const norm = tf + k1 * (1 - b + b * (tokens.length / Math.max(1, avgLen)));
      score += idf * ((tf * (k1 + 1)) / norm);
    }

    // Bonus for exact phrase substring match
    if (lowerQuery.length >= 4 && chunk.text.toLowerCase().includes(lowerQuery)) {
      score += 2.5;
    }

    return { chunk, score };
  });

  const sorted = scored.sort((a, b) => b.score - a.score);
  const maxScore = sorted[0]?.score || 0;

  if (maxScore <= 0) {
    return sampleRepresentativeChunks(chunks, topK);
  }

  return sorted
    .filter((entry) => entry.score > 0)
    .slice(0, topK)
    .map((entry) => ({
      ...entry.chunk,
      relevance: Number((entry.score / maxScore).toFixed(2)),
      excerpt: entry.chunk.text.slice(0, 260),
    }));
}

export function sampleRepresentativeChunks(chunks, limit = 5) {
  if (!Array.isArray(chunks) || chunks.length === 0) return [];
  if (chunks.length <= limit) {
    return chunks.map((chunk) => ({
      ...chunk,
      relevance: 0.5,
      excerpt: chunk.text.slice(0, 260),
    }));
  }
  const step = chunks.length / limit;
  const sampled = [];
  for (let i = 0; i < limit; i += 1) {
    const chunk = chunks[Math.floor(i * step)];
    sampled.push({
      ...chunk,
      relevance: 0.5,
      excerpt: chunk.text.slice(0, 260),
    });
  }
  return sampled;
}
