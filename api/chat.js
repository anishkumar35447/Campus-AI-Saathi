import { handleChat } from '../server/lib/handlers.js';
import { sendError } from '../server/lib/security.js';

/**
 * Vercel serverless entrypoint for POST /api/chat.
 * @param {import('http').IncomingMessage} req
 * @param {import('http').ServerResponse} res
 */
export default async function handler(req, res) {
  try {
    return await handleChat(req, res);
  } catch {
    return sendError(res, 500, 'INTERNAL_ERROR', 'Chat request failed unexpectedly.');
  }
}
