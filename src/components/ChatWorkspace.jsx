import { useEffect, useRef } from 'react';
import {
  BookOpenCheck,
  FileSearch,
  GraduationCap,
  ListChecks,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { MessageBubble } from './MessageBubble';

const MODE_OPTIONS = [
  { id: 'tutor', Icon: GraduationCap },
  { id: 'exam', Icon: BookOpenCheck },
  { id: 'document', Icon: FileSearch },
  { id: 'summary', Icon: ListChecks },
];

export function ChatWorkspace({
  language,
  mode,
  onModeChange,
  messages,
  inputText,
  onInputChange,
  onSendMessage,
  onStopGenerating,
  isLoading,
  speech,
  onSelectSource,
  onQuizFromTopic,
  documentCount,
}) {
  const feedEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [inputText]);

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (inputText.trim() && !isLoading) {
        onSendMessage(inputText);
      }
    }
  };

  const starterPrompts = t(language, 'starterPrompts');
  const latestModelMsgId = [...messages].reverse().find((m) => m.role === 'model')?.id;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {/* Study Mode & Voice Output Bar */}
      <div className="tutor-toolbar">
        <div
          className="mode-pills"
          role="group"
          aria-label={t(language, 'studyModeLabel')}
        >
          {MODE_OPTIONS.map(({ id, Icon }) => (
            <button
              key={id}
              type="button"
              className="mode-pill"
              aria-pressed={mode === id}
              title={t(language, `modes.${id}.desc`)}
              onClick={() => onModeChange(id)}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{t(language, `modes.${id}.label`)}</span>
            </button>
          ))}
        </div>

        <div className="voice-controls-bar">
          {speech.ttsSupported && (
            <>
              <button
                type="button"
                className={`mode-pill ${speech.autoSpeak ? 'active' : ''}`}
                aria-pressed={speech.autoSpeak}
                onClick={() => speech.setAutoSpeak((prev) => !prev)}
              >
                {speech.autoSpeak ? (
                  <Volume2 size={14} aria-hidden="true" />
                ) : (
                  <VolumeX size={14} aria-hidden="true" />
                )}
                <span>{t(language, 'autoSpeak')}</span>
              </button>

              <label className="sr-only" htmlFor="tts-speed-select">
                {t(language, 'voiceSpeed')}
              </label>
              <select
                id="tts-speed-select"
                className="speed-select"
                value={speech.speechRate}
                onChange={(e) => speech.setSpeechRate(Number(e.target.value))}
                aria-label={t(language, 'voiceSpeed')}
              >
                <option value={0.9}>0.9x</option>
                <option value={1}>1.0x</option>
                <option value={1.2}>1.2x</option>
              </select>
            </>
          )}
        </div>
      </div>

      {/* Scrollable Feed */}
      <div className="chat-scroll-area" role="log" aria-live="polite" aria-relevant="additions">
        {messages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-badge">
              <Sparkles size={14} aria-hidden="true" />
              <span>
                {documentCount > 0
                  ? `${documentCount} PDF loaded · Grounded citations active`
                  : 'Hindi + English + Voice + PDF Q&A'}
              </span>
            </div>
            <h2 className="empty-title">{t(language, 'emptyTitle')}</h2>
            <p className="empty-subtitle">{t(language, 'emptySubtitle')}</p>

            <div className="capability-strip" aria-hidden="true">
              <span className="cap-pill">EN / हिंदी / Hinglish</span>
              <span className="cap-pill">Voice Mic &amp; Spoken Audio</span>
              <span className="cap-pill">Page-Cited PDF Q&amp;A</span>
              <span className="cap-pill">Adaptive Quiz Lab</span>
            </div>

            <div className="starter-grid">
              {Array.isArray(starterPrompts) &&
                starterPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`starter-card starter-tone-${(idx % 4) + 1}`}
                    onClick={() => onSendMessage(prompt)}
                  >
                    <span className="starter-icon-box" aria-hidden="true">
                      <Sparkles size={16} />
                    </span>
                    <span className="starter-text">{prompt}</span>
                  </button>
                ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              language={language}
              isLatestModelMessage={msg.id === latestModelMsgId}
              isSpeaking={speech.speakingMessageId === msg.id}
              ttsSupported={speech.ttsSupported}
              onToggleSpeak={speech.speakMessage}
              onSelectSource={onSelectSource}
              onSelectFollowUp={(suggestion) => onSendMessage(suggestion)}
              onQuizFromTopic={onQuizFromTopic}
            />
          ))
        )}

        {isLoading && (
          <div className="message-row model" aria-live="polite">
            <div className="message-bubble model thinking-bubble">
              <span className="thinking-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span>{t(language, 'thinking')}</span>
            </div>
          </div>
        )}
        <div ref={feedEndRef} />
      </div>

      {/* Composer */}
      <div className="composer-wrap">
        <form
          className="composer-box"
          onSubmit={(e) => {
            e.preventDefault();
            if (inputText.trim() && !isLoading) {
              onSendMessage(inputText);
            }
          }}
        >
          {speech.isListening && (
            <div className="listening-banner" role="status" aria-live="polite">
              <span className="pulse-dot" aria-hidden="true" />
              <span className="voice-bars" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
              </span>
              <span>
                {t(language, 'listening')}
                {speech.interimTranscript ? ` — "${speech.interimTranscript}"` : ''}
              </span>
            </div>
          )}

          <div className="composer-input-row">
            <label htmlFor="study-prompt-input" className="sr-only">
              {t(language, 'inputPlaceholder')}
            </label>
            <textarea
              id="study-prompt-input"
              ref={textareaRef}
              className="composer-textarea"
              rows={1}
              maxLength={4000}
              placeholder={t(language, 'inputPlaceholder')}
              value={inputText}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
            />

            <button
              type="button"
              className={`mic-btn ${speech.isListening ? 'listening' : ''}`}
              aria-label={speech.isListening ? t(language, 'micStop') : t(language, 'micStart')}
              aria-pressed={speech.isListening}
              title={`${speech.isListening ? t(language, 'micStop') : t(language, 'micStart')} (Alt+M)`}
              onClick={speech.toggleListening}
            >
              {speech.isListening ? (
                <MicOff size={18} aria-hidden="true" />
              ) : (
                <Mic size={18} aria-hidden="true" />
              )}
            </button>

            {isLoading ? (
              <button
                type="button"
                className="secondary-btn"
                onClick={onStopGenerating}
              >
                <Square size={15} aria-hidden="true" />
                <span>{t(language, 'stopGenerating')}</span>
              </button>
            ) : (
              <button
                type="submit"
                className="primary-btn"
                disabled={!inputText.trim()}
              >
                <Send size={15} aria-hidden="true" />
                <span>{t(language, 'send')}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
