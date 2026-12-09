export function applySecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
}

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

export function sanitizeText(input, maxLength = 4000) {
  if (typeof input !== 'string') return '';
  // Strip ASCII control characters except \n and \t
  const cleaned = input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  return cleaned.slice(0, maxLength);
}

export function sanitizeFilename(name) {
  if (typeof name !== 'string' || !name.trim()) return 'document.pdf';
  const base = name.split(/[/\\]/).pop() || 'document.pdf';
  const safe = base.replace(/[^a-zA-Z0-9._\-\s\u0900-\u097F]/g, '_').trim();
  return (safe || 'document.pdf').slice(0, 120);
}

export function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || req.ip || 'unknown';
}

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

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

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
