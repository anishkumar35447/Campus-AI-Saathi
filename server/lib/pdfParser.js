import { extractText } from 'unpdf';
import { LIMITS } from './config.js';
import { sanitizeFilename, sanitizeText } from './security.js';

/**
 * Checks for the `%PDF-` signature within the first 1024 bytes of a buffer.
 * @param {Buffer} buffer
 * @returns {boolean}
 */
export function hasPdfMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  const header = buffer.subarray(0, 1024).toString('latin1');
  return header.includes('%PDF-');
}

export function normalizePageText(text) {
  if (typeof text !== 'string') return '';
  return sanitizeText(
    text
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n'),
    50_000,
  );
}

export function chunkDocumentPages({
  docId,
  docName,
  pages,
  chunkSize = 850,
  overlap = 120,
}) {
  const safeDocName = sanitizeFilename(docName);
  const chunks = [];

  for (let i = 0; i < pages.length && i < LIMITS.MAX_PDF_PAGES; i += 1) {
    const pageNumber = i + 1;
    const text = normalizePageText(pages[i]);
    if (!text) continue;

    let cursor = 0;
    let part = 0;

    while (cursor < text.length && chunks.length < LIMITS.MAX_CHUNKS_PER_DOC) {
      let end = Math.min(cursor + chunkSize, text.length);

      if (end < text.length) {
        const windowText = text.slice(cursor, end);
        const sentenceBreak = Math.max(
          windowText.lastIndexOf('. '),
          windowText.lastIndexOf('। '),
          windowText.lastIndexOf('\n'),
        );
        if (sentenceBreak > chunkSize * 0.5) {
          end = cursor + sentenceBreak + 1;
        } else {
          const spaceBreak = windowText.lastIndexOf(' ');
          if (spaceBreak > chunkSize * 0.5) {
            end = cursor + spaceBreak;
          }
        }
      }

      const slice = text.slice(cursor, end).trim();
      if (slice.length > 0) {
        chunks.push({
          id: `${docId}-p${pageNumber}-c${part}`,
          docId,
          docName: safeDocName,
          page: pageNumber,
          text: slice,
        });
        part += 1;
      }

      if (end >= text.length) break;
      const nextCursor = Math.max(cursor + 1, end - overlap);
      cursor = nextCursor;
    }

    if (chunks.length >= LIMITS.MAX_CHUNKS_PER_DOC) break;
  }

  return chunks;
}

/**
 * Validates and extracts page-attributed chunks from a binary PDF buffer.
 * @param {{ buffer: Buffer, filename: string, docId: string }} options
 */
export async function parsePdfBuffer({ buffer, filename, docId }) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('EMPTY_PDF');
  }
  if (buffer.length > LIMITS.MAX_PDF_BYTES) {
    throw new Error('PDF_TOO_LARGE');
  }
  if (!hasPdfMagicBytes(buffer)) {
    throw new Error('INVALID_PDF_HEADER');
  }

  const extracted = await extractText(new Uint8Array(buffer), { mergePages: false });
  const rawPages = Array.isArray(extracted?.text) ? extracted.text : [];
  const totalPages = Math.min(extracted?.totalPages || rawPages.length, LIMITS.MAX_PDF_PAGES);
  const pages = rawPages.slice(0, LIMITS.MAX_PDF_PAGES);

  const chunks = chunkDocumentPages({
    docId,
    docName: filename,
    pages,
  });

  if (chunks.length === 0) {
    throw new Error('NO_EXTRACTABLE_TEXT');
  }

  const totalWords = chunks.reduce(
    (sum, chunk) => sum + chunk.text.split(/\s+/).filter(Boolean).length,
    0,
  );

  return {
    docId,
    docName: sanitizeFilename(filename),
    pageCount: totalPages,
    chunkCount: chunks.length,
    wordCount: totalWords,
    preview: chunks[0].text.slice(0, 220),
    chunks,
  };
}
