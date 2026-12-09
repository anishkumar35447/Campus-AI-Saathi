const MAX_CLIENT_PDF_BYTES = 8 * 1024 * 1024;

export class ApiClientError extends Error {
  constructor(message, code = 'API_ERROR', status = 500) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
  }
}

async function requestJson(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiClientError('Request cancelled.', 'ABORTED', 0);
    }
    throw new ApiClientError(
      'Cannot connect to the backend server. Ensure the API server is running.',
      'NETWORK_ERROR',
      0,
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || data?.ok === false) {
    const msg =
      data?.error?.message || `Server returned status ${response.status}. Please try again.`;
    const code = data?.error?.code || 'HTTP_ERROR';
    throw new ApiClientError(msg, code, response.status);
  }

  return data;
}

/**
 * Fetches backend readiness and configured limits from `/api/health`.
 */
export async function fetchHealth() {
  return requestJson('/api/health', { method: 'GET' });
}

export async function sendChatMessage(payload, signal) {
  return requestJson('/api/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
}

export async function generateQuiz(payload, signal) {
  return requestJson('/api/quiz', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
}

/**
 * Validates a PDF file client-side (type and 8 MB limit) and encodes it as base64.
 * @param {File} file
 * @returns {Promise<string>}
 */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new ApiClientError('No file selected.', 'INVALID_FILE', 400));
      return;
    }
    const isPdfMime = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdfMime) {
      reject(new ApiClientError('Please select a valid .pdf document.', 'INVALID_FILE_TYPE', 400));
      return;
    }
    if (file.size > MAX_CLIENT_PDF_BYTES) {
      reject(new ApiClientError('PDF exceeds the 8 MB upload limit.', 'FILE_TOO_LARGE', 413));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new ApiClientError('Failed to read the selected PDF file.', 'READ_ERROR', 400));
    reader.readAsDataURL(file);
  });
}

export async function uploadPdfFile(file, signal) {
  const contentBase64 = await fileToBase64(file);
  return requestJson('/api/pdf', {
    method: 'POST',
    body: JSON.stringify({
      filename: file.name,
      contentBase64,
    }),
    signal,
  });
}
