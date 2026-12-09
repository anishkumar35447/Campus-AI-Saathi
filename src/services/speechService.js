export function isSttSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isTtsSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.speechSynthesis && typeof window.SpeechSynthesisUtterance !== 'undefined');
}

/**
 * Strips markdown formatting, code fences, and inline page citations for natural TTS playback.
 * @param {string} markdown
 * @returns {string}
 */
export function stripMarkdownForSpeech(markdown) {
  if (typeof markdown !== 'string') return '';
  return markdown
    .replace(/```[\s\S]*?```/g, ' code snippet omitted. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\[[^\]]*Page\s*\d+[^\]]*\]/gi, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectSpeechLang(text, preferredLang = 'en') {
  if (typeof text === 'string' && /[\u0900-\u097F]/.test(text)) {
    return 'hi-IN';
  }
  if (preferredLang === 'hi') return 'hi-IN';
  return 'en-IN';
}

export function pickBestVoice(voices, targetLang) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const exact = voices.find((v) => v.lang?.toLowerCase() === targetLang.toLowerCase());
  if (exact) return exact;
  const prefix = targetLang.split('-')[0].toLowerCase();
  return voices.find((v) => v.lang?.toLowerCase().startsWith(prefix)) || null;
}

export function createSpeechRecognizer({ lang = 'en-IN', onResult, onError, onEnd }) {
  if (!isSttSupported()) {
    throw new Error('Speech recognition is not supported in this browser.');
  }
  const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new RecognitionCtor();
  recognition.lang = lang;
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    let transcript = '';
    let isFinal = false;
    for (let i = 0; i < event.results.length; i += 1) {
      transcript += event.results[i][0].transcript;
      if (event.results[i].isFinal) isFinal = true;
    }
    onResult?.(transcript.trim(), isFinal);
  };

  recognition.onerror = (event) => {
    onError?.(event.error || 'speech-error');
  };

  recognition.onend = () => {
    onEnd?.();
  };

  return recognition;
}

export function speakText({
  text,
  preferredLang = 'en',
  rate = 1,
  onStart,
  onEnd,
  onError,
}) {
  if (!isTtsSupported()) {
    onError?.('Text-to-speech is not supported in this browser.');
    return false;
  }

  window.speechSynthesis.cancel();
  const cleanText = stripMarkdownForSpeech(text);
  if (!cleanText) return false;

  const utterance = new window.SpeechSynthesisUtterance(cleanText);
  const lang = detectSpeechLang(cleanText, preferredLang);
  utterance.lang = lang;
  utterance.rate = Math.min(1.5, Math.max(0.75, Number(rate) || 1));

  const voices = window.speechSynthesis.getVoices?.() || [];
  const chosenVoice = pickBestVoice(voices, lang);
  if (chosenVoice) {
    utterance.voice = chosenVoice;
  }

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onError?.('Unable to play spoken response.');

  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking() {
  if (isTtsSupported()) {
    window.speechSynthesis.cancel();
  }
}
