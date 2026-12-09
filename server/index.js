import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getServerConfig } from './lib/config.js';
import { handleChat, handleHealth, handlePdfUpload, handleQuiz } from './lib/handlers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '../dist');

export function createApp(deps = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '14mb' }));

  app.all('/api/health', (req, res) => handleHealth(req, res, deps));
  app.all('/api/pdf', (req, res) => handlePdfUpload(req, res, deps));
  app.all('/api/chat', (req, res) => handleChat(req, res, deps));
  app.all('/api/quiz', (req, res) => handleQuiz(req, res, deps));

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  const config = getServerConfig();
  const app = createApp({ config });
  app.listen(config.port, () => {
    console.log(
      `[Campus Saathi AI+] API server running on http://localhost:${config.port} (Gemini configured: ${Boolean(
        config.apiKey,
      )})`,
    );
  });
}
