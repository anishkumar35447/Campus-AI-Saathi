// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { chunkDocumentPages, hasPdfMagicBytes, parsePdfBuffer } from '../../server/lib/pdfParser.js';

function createMinimalPdfBuffer(text = 'Campus Saathi Deadlock Notes') {
  const safeText = text.replace(/[()\\]/g, '');
  const streamContent = safeText ? `BT /F1 12 Tf 72 720 Td (${safeText}) Tj ET` : '';
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n',
    `4 0 obj << /Length ${Buffer.byteLength(streamContent, 'utf8')} >> stream\n${streamContent}\nendstream endobj\n`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

describe('PDF Parser & Chunker', () => {
  it('verifies %PDF- magic bytes', () => {
    expect(hasPdfMagicBytes(Buffer.from('%PDF-1.5\n...'))).toBe(true);
    expect(hasPdfMagicBytes(Buffer.from('<html>not a pdf</html>'))).toBe(false);
  });

  it('splits multi-page text into page-attributed chunks', () => {
    const longPage = 'Operating systems manage CPU and memory. '.repeat(35);
    const chunks = chunkDocumentPages({
      docId: 'doc-1',
      docName: 'Lecture1.pdf',
      pages: [longPage, 'Page two discusses virtual memory paging.'],
      chunkSize: 400,
      overlap: 50,
    });
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks[0].page).toBe(1);
    expect(chunks[chunks.length - 1].page).toBe(2);
  });

  it('rejects empty buffers, disguised non-PDF files, and textless PDFs', async () => {
    await expect(
      parsePdfBuffer({ buffer: Buffer.alloc(0), filename: 'empty.pdf', docId: 'doc-empty' }),
    ).rejects.toThrow('EMPTY_PDF');

    await expect(
      parsePdfBuffer({
        buffer: Buffer.from('MZ fake executable'),
        filename: 'fake.pdf',
        docId: 'doc-bad',
      }),
    ).rejects.toThrow('INVALID_PDF_HEADER');

    await expect(
      parsePdfBuffer({
        buffer: createMinimalPdfBuffer(''),
        filename: 'scanned.pdf',
        docId: 'doc-scanned',
      }),
    ).rejects.toThrow('NO_EXTRACTABLE_TEXT');
  });

  it('extracts text and metadata from a real PDF binary buffer', async () => {
    const buffer = createMinimalPdfBuffer('Operating System Deadlock Prevention');
    const doc = await parsePdfBuffer({
      buffer,
      filename: 'OS_Unit3.pdf',
      docId: 'doc-real',
    });
    expect(doc.pageCount).toBe(1);
    expect(doc.chunkCount).toBe(1);
    expect(doc.chunks[0].text).toContain('Operating System Deadlock Prevention');
  });
});
