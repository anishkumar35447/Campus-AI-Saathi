import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowRight,
  Check,
  Copy,
  FileText,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { t } from '../i18n/translations';

export function MessageBubble({
  message,
  language,
  isLatestModelMessage,
  isSpeaking,
  ttsSupported,
  onToggleSpeak,
  onSelectSource,
  onSelectFollowUp,
  onQuizFromTopic,
}) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <article
      className={`message-row ${isUser ? 'user' : 'model'}`}
      aria-label={isUser ? 'Your message' : 'Campus Saathi response'}
    >
      <div className={`message-bubble ${isUser ? 'user' : 'model'}`}>
        <div className="message-meta">
          <strong>{isUser ? 'You' : t(language, 'appName')}</strong>
          <span>
            {message.detectedTopic ? `${message.detectedTopic} · ` : ''}
            {message.timestamp}
          </span>
        </div>

        <div className="markdown-body">
          {isUser ? (
            <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{message.text}</p>
          ) : (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.text}</ReactMarkdown>
          )}
        </div>

        {!isUser && Array.isArray(message.sources) && message.sources.length > 0 && (
          <div className="sources-row" aria-label={t(language, 'sourcesLabel')}>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              {t(language, 'sourcesLabel')}:
            </span>
            {message.sources.map((source) => (
              <button
                key={source.id}
                type="button"
                className="source-chip"
                aria-label={`Inspect source ${source.docName} page ${source.page}`}
                onClick={() => onSelectSource(source)}
              >
                <FileText size={13} aria-hidden="true" />
                <span>
                  {source.docName} · p.{source.page}
                </span>
              </button>
            ))}
          </div>
        )}

        {!isUser && (
          <div className="message-actions">
            {ttsSupported && (
              <button
                type="button"
                className={`action-chip ${isSpeaking ? 'active' : ''}`}
                aria-pressed={isSpeaking}
                onClick={() => onToggleSpeak(message.id, message.text)}
              >
                {isSpeaking ? (
                  <>
                    <Square size={13} aria-hidden="true" />
                    <span className="voice-bars compact" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                    <span>{t(language, 'stopAudio')}</span>
                  </>
                ) : (
                  <>
                    <Volume2 size={13} aria-hidden="true" />
                    <span>{t(language, 'listen')}</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              className="action-chip"
              aria-label={copied ? t(language, 'copied') : t(language, 'copy')}
              onClick={handleCopy}
            >
              {copied ? (
                <>
                  <Check size={13} aria-hidden="true" />
                  <span>{t(language, 'copied')}</span>
                </>
              ) : (
                <>
                  <Copy size={13} aria-hidden="true" />
                  <span>{t(language, 'copy')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="action-chip"
              onClick={() => onQuizFromTopic(message.detectedTopic || 'Current Study Topic')}
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>{t(language, 'quizMeOnThis')}</span>
            </button>
          </div>
        )}
      </div>

      {!isUser &&
        isLatestModelMessage &&
        Array.isArray(message.followUps) &&
        message.followUps.length > 0 && (
          <div className="followups-row" aria-label={t(language, 'followUpsLabel')}>
            {message.followUps.map((suggestion, idx) => (
              <button
                key={`${message.id}-fu-${idx}`}
                type="button"
                className="followup-chip"
                onClick={() => onSelectFollowUp(suggestion)}
              >
                <span>{suggestion}</span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
    </article>
  );
}
