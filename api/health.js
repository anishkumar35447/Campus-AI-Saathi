import { handleHealth } from '../server/lib/handlers.js';
import { sendError } from '../server/lib/security.js';

/**
 * Vercel serverless entrypoint for GET /api/health.
 * @param {import('http').IncomingMessage} req
 * @param {import('http').ServerResponse} res
 */
export default async function handler(req, res) {
  try {
    return await handleHealth(req, res);
  } catch {
    return sendError(res, 500, 'INTERNAL_ERROR', 'Health check failed unexpectedly.');
  }
}
