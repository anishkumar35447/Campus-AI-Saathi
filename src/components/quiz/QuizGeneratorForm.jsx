import { FileText, Loader2, Sparkles } from 'lucide-react';
import { t } from '../../i18n/translations';

/**
 * Renders the adaptive quiz configuration form (topic, difficulty, count, language).
 */
export function QuizGeneratorForm({
  language,
  documents,
  topic,
  onTopicChange,
  difficulty,
  onDifficultyChange,
  count,
  onCountChange,
  quizLang,
  onQuizLangChange,
  isGenerating,
  onSubmit,
}) {
  return (
    <section className="quiz-card" aria-labelledby="quiz-gen-title">
      <h2 id="quiz-gen-title" style={{ margin: '0 0 6px', fontSize: '1.2rem' }}>
        {t(language, 'quizGeneratorTitle')}
      </h2>
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        {t(language, 'quizGeneratorSubtitle')}
      </p>

      {documents.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginTop: 12,
            padding: '9px 12px',
            borderRadius: 10,
            background: 'var(--accent-soft)',
            color: 'var(--accent-soft-text)',
            fontSize: '0.82rem',
            fontWeight: 600,
          }}
        >
          <FileText size={15} aria-hidden="true" />
          <span>
            {documents.length} PDF(s) loaded ({documents.map((d) => d.docName).join(', ')}).{' '}
            {t(language, 'quizSourcePdfHint')}
          </span>
        </div>
      )}

      <form className="form-grid" onSubmit={onSubmit}>
        <div className="field-group full">
          <label htmlFor="quiz-topic-input" className="field-label">
            {t(language, 'quizTopicLabel')}
          </label>
          <input
            id="quiz-topic-input"
            type="text"
            className="text-input"
            maxLength={300}
            placeholder={t(language, 'quizTopicPlaceholder')}
            value={topic}
            onChange={(e) => onTopicChange(e.target.value)}
          />
        </div>

        <div className="field-group">
          <label htmlFor="quiz-difficulty-select" className="field-label">
            {t(language, 'quizDifficultyLabel')}
          </label>
          <select
            id="quiz-difficulty-select"
            className="select-input"
            value={difficulty}
            onChange={(e) => onDifficultyChange(e.target.value)}
          >
            <option value="easy">Easy (Foundational)</option>
            <option value="medium">Medium (Semester Exam)</option>
            <option value="hard">Hard (GATE / Analytical)</option>
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="quiz-count-select" className="field-label">
            {t(language, 'quizCountLabel')}
          </label>
          <select
            id="quiz-count-select"
            className="select-input"
            value={count}
            onChange={(e) => onCountChange(Number(e.target.value))}
          >
            <option value={3}>3 Questions</option>
            <option value={5}>5 Questions</option>
            <option value={8}>8 Questions</option>
          </select>
        </div>

        <div className="field-group full">
          <label htmlFor="quiz-lang-select" className="field-label">
            {t(language, 'languageLabel')}
          </label>
          <select
            id="quiz-lang-select"
            className="select-input"
            value={quizLang}
            onChange={(e) => onQuizLangChange(e.target.value)}
          >
            <option value="en">English</option>
            <option value="hi">हिंदी (Hindi)</option>
            <option value="bilingual">Hinglish (Bilingual)</option>
          </select>
        </div>

        <div className="field-group full" style={{ marginTop: 4 }}>
          <button type="submit" className="primary-btn" disabled={isGenerating}>
            {isGenerating ? (
              <>
                <Loader2 size={16} aria-hidden="true" />
                <span>{t(language, 'generatingQuiz')}</span>
              </>
            ) : (
              <>
                <Sparkles size={16} aria-hidden="true" />
                <span>{t(language, 'generateQuiz')}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
