const LANGUAGE_GUIDANCE = {
  en: 'Respond in clear, encouraging academic English suitable for Indian college students.',
  hi: 'Respond in natural, clear Hindi using Devanagari script (हिंदी). Keep standard technical terms in English inside parentheses when helpful for college exams, e.g., डेडलॉक (Deadlock).',
  bilingual:
    'Respond in clear Bilingual / Hinglish style: explain intuition warmly in conversational Hindi/Hinglish while keeping formal definitions and exam keywords in crisp English.',
};

const MODE_GUIDANCE = {
  tutor:
    'Study Mode: Concept Tutor. Break down the concept intuitively with a real-world analogy, step-by-step reasoning, and one common mistake students make.',
  exam:
    'Study Mode: Exam Prep. Structure the response like a high-scoring university exam answer (Core Definition, Key Steps/Formula, Quick Diagram or Example, and an Exam Tip).',
  document:
    'Study Mode: Document Q&A. Ground every factual claim strictly in the provided Document Excerpts. Cite sources inline as [DocName · Page X]. If the uploaded excerpts do not cover a detail, state that clearly instead of guessing.',
  summary:
    'Study Mode: Quick Revision Sheet. Provide a scannable cheat-sheet with bullet points, key formulas/terms, and 3 high-yield takeaways.',
};

export const CHAT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    answer: {
      type: 'string',
      description: 'Markdown-formatted study response with inline [Page X] citations when grounded in documents.',
    },
    followUps: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exactly 3 concise, actionable next-step follow-up prompts for the student in the active language.',
    },
    citedChunkIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'IDs of the provided document chunks actually used to support the answer. Empty array if no documents were used.',
    },
    detectedTopic: {
      type: 'string',
      description: 'Short 2-4 word academic topic label for session memory.',
    },
  },
  required: ['answer', 'followUps', 'citedChunkIds', 'detectedTopic'],
};

export const QUIZ_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    topic: { type: 'string' },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          question: { type: 'string' },
          options: {
            type: 'array',
            items: { type: 'string' },
          },
          correctIndex: { type: 'integer' },
          explanation: { type: 'string' },
          sourceRef: { type: 'string' },
        },
        required: ['id', 'question', 'options', 'correctIndex', 'explanation', 'sourceRef'],
      },
    },
  },
  required: ['title', 'topic', 'questions'],
};

function formatChunksForPrompt(chunks) {
  if (!Array.isArray(chunks) || chunks.length === 0) {
    return 'No study PDF excerpts provided for this turn.';
  }
  return chunks
    .map(
      (c) =>
        `[ChunkID: ${c.id} | Document: ${c.docName} | Page: ${c.page}]\n${c.text}`,
    )
    .join('\n\n---\n\n');
}

/**
 * Builds a structured Gemini `generateContent` request for multilingual study tutoring.
 * @param {object} options
 */
export function buildChatPayload({
  message,
  language,
  mode,
  history,
  retrievedChunks,
  profile,
}) {
  const profileLine = profile
    ? `Student Profile: ${profile.major} (${profile.year}), Primary Goal: ${profile.goal}.`
    : 'Student Profile: Undergraduate college student.';

  const systemInstruction = [
    'You are Campus Saathi AI+, a specialized multimodal college study mentor.',
    profileLine,
    LANGUAGE_GUIDANCE[language] || LANGUAGE_GUIDANCE.en,
    MODE_GUIDANCE[mode] || MODE_GUIDANCE.tutor,
    'Grounding Rules: When Document Excerpts are supplied below, cite the exact chunk IDs you relied on in `citedChunkIds` and mention `[Page X]` in `answer`. Never fabricate page numbers or references.',
    'Follow-ups Rules: Provide exactly 3 short, helpful follow-up suggestions (under 55 characters each) matching the selected language, such as asking for an analogy, Hindi/English switch, 5-mark exam answer, or practice question.',
  ].join('\n\n');

  const contents = [];

  for (const item of history) {
    contents.push({
      role: item.role,
      parts: [{ text: item.text }],
    });
  }

  const contextBlock = formatChunksForPrompt(retrievedChunks);
  const userTurnText =
    retrievedChunks.length > 0
      ? `Document Excerpts:\n${contextBlock}\n\nStudent Question:\n${message}`
      : message;

  contents.push({
    role: 'user',
    parts: [{ text: userTurnText }],
  });

  return {
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents,
    generationConfig: {
      temperature: mode === 'document' ? 0.25 : 0.55,
      maxOutputTokens: 2048,
      responseMimeType: 'application/json',
      responseSchema: CHAT_RESPONSE_SCHEMA,
    },
  };
}

/**
 * Builds a structured Gemini `generateContent` request for adaptive MCQ quiz generation.
 * @param {object} options
 */
export function buildQuizPayload({
  topic,
  language,
  difficulty,
  count,
  retrievedChunks,
  profile,
}) {
  const profileLine = profile
    ? `Tailor difficulty and examples for: ${profile.major} (${profile.year}), goal: ${profile.goal}.`
    : '';

  const systemInstruction = [
    'You are Campus Saathi AI+ Quiz Lab, creating rigorous, clear college-level MCQ quizzes.',
    profileLine,
    LANGUAGE_GUIDANCE[language] || LANGUAGE_GUIDANCE.en,
    `Difficulty: ${difficulty}. Generate exactly ${count} multiple-choice questions, each with exactly 4 distinct options (no "All of the above" filler unless pedagogically justified) and 0-based correctIndex (0..3).`,
    'Provide a concise, instructive explanation for each question. If Document Excerpts are provided, base questions on them and cite the Document & Page in `sourceRef`; otherwise set `sourceRef` to the subtopic name.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const promptParts = [];
  if (topic) {
    promptParts.push(`Target Study Topic: ${topic}`);
  }
  if (retrievedChunks.length > 0) {
    promptParts.push(`Uploaded Study Material Excerpts:\n${formatChunksForPrompt(retrievedChunks)}`);
  }

  return {
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: promptParts.join('\n\n') }],
      },
    ],
    generationConfig: {
      temperature: 0.45,
      maxOutputTokens: 2800,
      responseMimeType: 'application/json',
      responseSchema: QUIZ_RESPONSE_SCHEMA,
    },
  };
}
