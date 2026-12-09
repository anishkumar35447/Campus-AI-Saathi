/**
 * Applies defensive HTTP security headers to every API response.
 * @param {import('http').ServerResponse} res
 */
export function applySecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
}

/**
 * Sets strict CORS headers only when ALLOWED_ORIGIN matches the incoming Origin.
 * @param {import('http').IncomingMessage} req
 * @param {import('http').ServerResponse} res
 * @param {string} [allowedOrigin]
 */
export function applyCorsHeaders(req, res, allowedOrigin = '') {
  if (!allowedOrigin) return;
  const origin = req.headers?.origin;
  if (origin && origin === allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
}

/**
 * Checks whether a character code is a disallowed ASCII control character.
 * Preserves tab (9) and line feed (10).
 * @param {number} code
 * @returns {boolean}
 */
function isDisallowedControlCode(code) {
  return (code >= 0 && code <= 31 && code !== 9 && code !== 10) || code === 127;
}

/**
 * Strips disallowed control characters, trims whitespace, and clamps length.
 * @param {unknown} input
 * @param {number} [maxLength]
 * @returns {string}
 */
export function sanitizeText(input, maxLength = 4000) {
  if (typeof input !== 'string') return '';
  let cleaned = '';
  for (let i = 0; i < input.length; i += 1) {
    if (!isDisallowedControlCode(input.charCodeAt(i))) {
      cleaned += input[i];
    }
  }
  return cleaned.trim().slice(0, maxLength);
}

/**
 * Strips directory traversal and unsafe characters from uploaded filenames.
 * @param {unknown} name
 * @returns {string}
 */
export function sanitizeFilename(name) {
  if (typeof name !== 'string' || !name.trim()) return 'document.pdf';
  const base = name.split(/[/\\]/).pop() || 'document.pdf';
  const safe = base.replace(/[^a-zA-Z0-9._\-\s\u0900-\u097F]/g, '_').trim();
  return (safe || 'document.pdf').slice(0, 120);
}

/**
 * Extracts the client IP address from proxy headers or socket metadata.
 * @param {object} req
 * @returns {string}
 */
export function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || req.ip || 'unknown';
}

/**
 * Creates a sliding-window in-memory rate limiter keyed by client IP.
 * @param {{ windowMs?: number, maxRequests?: number }} [options]
 * @returns {(key: string, now?: number) => { allowed: boolean, remaining: number, resetAfterMs: number }}
 */
export function createRateLimiter({ windowMs = 60_000, maxRequests = 30 } = {}) {
  const buckets = new Map();

  return function checkRateLimit(key, now = Date.now()) {
    const entry = buckets.get(key);
    if (!entry || now >= entry.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, remaining: maxRequests - 1, resetAfterMs: windowMs };
    }
    if (entry.count >= maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetAfterMs: Math.max(1000, entry.resetAt - now),
      };
    }
    entry.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - entry.count),
      resetAfterMs: Math.max(0, entry.resetAt - now),
    };
  };
}

/**
 * Writes a JSON response with UTF-8 headers.
 * @param {import('http').ServerResponse} res
 * @param {number} status
 * @param {unknown} payload
 */
export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

/**
 * Writes a standardized `{ ok: false, error: { code, message } }` JSON response.
 * @param {import('http').ServerResponse} res
 * @param {number} status
 * @param {string} code
 * @param {string} message
 * @param {unknown} [details]
 */
export function sendError(res, status, code, message, details = undefined) {
  return sendJson(res, status, {
    ok: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
}
