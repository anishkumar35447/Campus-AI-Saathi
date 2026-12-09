import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { t } from '../../i18n/translations';

/**
 * Resolves the CSS state class for a quiz option button.
 * @param {boolean} isSelected
 * @param {boolean} isCorrect
 * @param {boolean} revealed
 * @returns {string}
 */
function getOptionStateClass(isSelected, isCorrect, revealed) {
  if (revealed) {
    if (isCorrect) return 'correct';
    if (isSelected) return 'incorrect';
    return '';
  }
  return isSelected ? 'selected' : '';
}

/**
 * Renders an interactive single-question MCQ player with immediate answer feedback.
 */
export function QuizPlayer({
  language,
  quizTitle,
  totalQuestions,
  currentIndex,
  question,
  selectedOption,
  revealed,
  onSelectOption,
  onCheckAnswer,
  onNext,
  onResetQuiz,
}) {
  const progressPercent = ((currentIndex + 1) / totalQuestions) * 100;

  return (
    <section className="quiz-card" aria-labelledby="active-quiz-title">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <h2 id="active-quiz-title" style={{ margin: 0, fontSize: '1.05rem' }}>
          {quizTitle}
        </h2>
        <span className="meta-chip">
          Question {currentIndex + 1} / {totalQuestions}
        </span>
      </div>

      <div className="quiz-progress-bar" aria-hidden="true">
        <div className="quiz-progress-fill" style={{ width: `${progressPercent}%` }} />
      </div>

      <p style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 8px' }}>
        {question.question}
      </p>
      <span className="meta-chip" style={{ marginBottom: 8 }}>
        Ref: {question.sourceRef}
      </span>

      <div
        className="quiz-options-list"
        role="radiogroup"
        aria-label={`Options for question ${currentIndex + 1}`}
      >
        {question.options.map((opt, idx) => {
          const isSelected = selectedOption === idx;
          const isCorrectOpt = idx === question.correctIndex;
          const stateClass = getOptionStateClass(isSelected, isCorrectOpt, revealed);

          return (
            <button
              key={idx}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={revealed}
              className={`quiz-option-btn ${stateClass}`}
              onClick={() => onSelectOption(idx)}
            >
              <span className="option-index">{String.fromCharCode(65 + idx)}</span>
              <span style={{ flex: 1 }}>{opt}</span>
              {revealed && isCorrectOpt && (
                <CheckCircle2 size={18} style={{ color: 'var(--success)' }} aria-label="Correct option" />
              )}
              {revealed && isSelected && !isCorrectOpt && (
                <XCircle size={18} style={{ color: 'var(--danger)' }} aria-label="Incorrect selection" />
              )}
            </button>
          );
        })}
      </div>

      {revealed && (
        <div
          role="status"
          aria-live="polite"
          style={{
            padding: '12px 14px',
            borderRadius: 10,
            background: 'var(--bg-subtle)',
            marginBottom: 14,
            fontSize: '0.9rem',
          }}
        >
          <strong>
            {selectedOption === question.correctIndex ? 'Correct! ' : 'Review: '}
          </strong>
          {question.explanation}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="secondary-btn" onClick={onResetQuiz}>
          {t(language, 'newQuiz')}
        </button>

        {!revealed ? (
          <button
            type="button"
            className="primary-btn"
            disabled={selectedOption === null}
            onClick={onCheckAnswer}
          >
            <span>{t(language, 'checkAnswer')}</span>
          </button>
        ) : (
          <button type="button" className="primary-btn" onClick={onNext}>
            <span>
              {currentIndex + 1 >= totalQuestions
                ? t(language, 'finishQuiz')
                : t(language, 'nextQuestion')}
            </span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
