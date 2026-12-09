export const LANGUAGES = ['en', 'hi', 'bilingual'];
export const STUDY_MODES = ['tutor', 'exam', 'document', 'summary'];
export const QUIZ_DIFFICULTIES = ['easy', 'medium', 'hard'];

export const LIMITS = {
  MAX_MESSAGE_LENGTH: 4000,
  MAX_HISTORY_ITEMS: 16,
  MAX_HISTORY_TEXT_LENGTH: 6000,
  MAX_TOPIC_LENGTH: 300,
  MAX_PDF_BYTES: 8 * 1024 * 1024, // 8 MB
  MAX_PDF_BASE64_LENGTH: 11_500_000,
  MAX_PDF_PAGES: 60,
  MAX_CHUNKS_PER_DOC: 180,
  MAX_CHUNKS_IN_REQUEST: 250,
  MAX_CHUNK_TEXT_LENGTH: 2000,
  GEMINI_TIMEOUT_MS: 28_000,
};

/**
 * Reads runtime server configuration exclusively from backend environment variables.
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {{ apiKey: string, model: string, port: number, allowedOrigin: string }}
 */
export function getServerConfig(env = process.env) {
  return {
    apiKey: (env.GEMINI_API_KEY || '').trim(),
    model: (env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
    port: Number.parseInt(env.PORT || '3001', 10) || 3001,
    allowedOrigin: (env.ALLOWED_ORIGIN || '').trim(),
  };
}
