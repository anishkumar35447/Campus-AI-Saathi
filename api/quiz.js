import { handleQuiz } from '../server/lib/handlers.js';

export default async function handler(req, res) {
  return handleQuiz(req, res);
}
