import { Award, RefreshCw, Sparkles } from 'lucide-react';
import { t } from '../../i18n/translations';

/**
 * Displays final quiz score, weak concepts to revise, and remediation actions.
 */
export function QuizSummary({
  language,
  quizTopic,
  totalQuestions,
  correctCount,
  missedItems,
  onExplainWeakTopics,
  onRetake,
  onNewQuiz,
}) {
  const accuracyPercent = Math.round((correctCount / totalQuestions) * 100);

  return (
    <section className="quiz-card" aria-labelledby="quiz-summary-title">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
        <Award size={28} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
        <div>
          <h2 id="quiz-summary-title" style={{ margin: 0, fontSize: '1.25rem' }}>
            {t(language, 'quizCompleted')}
          </h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Score: <strong>{correctCount}</strong> / {totalQuestions} ({accuracyPercent}%)
          </p>
        </div>
      </div>

      {missedItems.length > 0 && (
        <div style={{ margin: '14px 0' }}>
          <h3 style={{ fontSize: '0.92rem', margin: '0 0 8px' }}>
            Concepts to Revise ({missedItems.length})
          </h3>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            {missedItems.map((item) => (
              <li key={item.questionId} style={{ marginBottom: 6 }}>
                <strong>{item.question}</strong> ({item.sourceRef})
              </li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
        {missedItems.length > 0 && (
          <button
            type="button"
            className="primary-btn"
            onClick={() => onExplainWeakTopics(missedItems, quizTopic)}
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>{t(language, 'explainMistakes')}</span>
          </button>
        )}

        <button type="button" className="secondary-btn" onClick={onRetake}>
          <RefreshCw size={15} aria-hidden="true" />
          <span>{t(language, 'retakeQuiz')}</span>
        </button>

        <button type="button" className="secondary-btn" onClick={onNewQuiz}>
          <span>{t(language, 'newQuiz')}</span>
        </button>
      </div>
    </section>
  );
}
