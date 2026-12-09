import { handleChat } from '../server/lib/handlers.js';

export default async function handler(req, res) {
  return handleChat(req, res);
}
