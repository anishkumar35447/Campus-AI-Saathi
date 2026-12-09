import { handleHealth } from '../server/lib/handlers.js';

export default async function handler(req, res) {
  return handleHealth(req, res);
}
