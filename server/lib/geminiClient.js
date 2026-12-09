import { LIMITS } from './config.js';

export class GeminiClientError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'GeminiClientError';
    this.status = status;
    this.code = code;
  }
}

export function parseStructuredJson(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Empty model response');
  }
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown JSON fences if the model wrapped its response
    const fenced = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    return JSON.parse(fenced);
  }
}

/**
 * Calls the Gemini REST API server-side using `x-goog-api-key` and strict timeout handling.
 * @param {object} options
 * @returns {Promise<string>}
 */
export async function callGeminiApi({
  apiKey,
  model,
  payload,
  fetchImpl = globalThis.fetch,
  timeoutMs = LIMITS.GEMINI_TIMEOUT_MS,
}) {
  if (!apiKey) {
    throw new GeminiClientError(
      503,
      'GEMINI_NOT_CONFIGURED',
      'Gemini API key is not configured on the server. Add GEMINI_API_KEY to your .env file.',
    );
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent`;

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw new GeminiClientError(
        504,
        'UPSTREAM_TIMEOUT',
        'The AI service took too long to respond. Please try a shorter prompt or retry.',
      );
    }
    throw new GeminiClientError(
      502,
      'UPSTREAM_UNREACHABLE',
      'Could not reach the Gemini service. Check your server internet connection and try again.',
    );
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new GeminiClientError(
        429,
        'UPSTREAM_RATE_LIMITED',
        'Gemini rate limit reached. Please wait a few seconds before trying again.',
      );
    }
    if (response.status === 401 || response.status === 403) {
      throw new GeminiClientError(
        502,
        'UPSTREAM_AUTH_FAILED',
        'Server Gemini API key was rejected. Verify GEMINI_API_KEY in server environment variables.',
      );
    }
    if (response.status === 404) {
      throw new GeminiClientError(
        502,
        'UPSTREAM_MODEL_NOT_FOUND',
        `Configured Gemini model "${model}" is unavailable (404). Update GEMINI_MODEL in .env (for example, gemini-3.5-flash-lite).`,
      );
    }
    throw new GeminiClientError(
      502,
      'UPSTREAM_ERROR',
      `Gemini service returned status ${response.status}. Please try again.`,
    );
  }

  const data = await response.json();
  const candidate = data?.candidates?.[0];
  const rawText = candidate?.content?.parts?.map((p) => p.text || '').join('') || '';

  if (!rawText) {
    const finishReason = candidate?.finishReason;
    if (finishReason === 'SAFETY') {
      throw new GeminiClientError(
        422,
        'CONTENT_FILTERED',
        'That prompt could not be answered due to safety guidelines. Please rephrase your study question.',
      );
    }
    throw new GeminiClientError(
      502,
      'EMPTY_MODEL_RESPONSE',
      'Received an empty response from the AI service. Please try again.',
    );
  }

  return rawText;
}
