import { handlePdfUpload } from '../server/lib/handlers.js';

export default async function handler(req, res) {
  return handlePdfUpload(req, res);
}
