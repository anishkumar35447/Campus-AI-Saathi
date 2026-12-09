import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { generateQuiz } from '../services/apiClient';

export function QuizLab({
  language,
  chunks,
  documents,
  profile,
  initialTopic,
  onExplainWeakTopics,
  onError,
}) {
  const [topic, setTopic] = useState(initialTopic || '');
  const [difficulty, setDifficulty] = useState('medium');
  const [count, setCount] = useState(5);
  const [quizLang, setQuizLang] = useState(language);
  const [isGenerating, setIsGenerating] = useState(false);

  const [quiz, setQuiz] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [answers, setAnswers] = useState([]);
  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
    }
  }, [initialTopic]);

  const handleGenerate = async (event) => {
    event.preventDefault();
    onError('');

    if (!topic.trim() && chunks.length === 0) {
      onError('Enter a study topic or load a PDF document first.');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await generateQuiz({
        topic: topic.trim(),
        language: quizLang,
        difficulty,
        count,
        chunks,
        profile,
      });
      setQuiz(response.quiz);
      setCurrentIndex(0);
      setSelectedOption(null);
      setRevealed(false);
      setAnswers([]);
      setIsFinished(false);
    } catch (err) {
      onError(err?.message || 'Failed to generate quiz.');
    } finally {
      setIsGenerating(false);
    }
  };

  const currentQuestion = quiz?.questions?.[currentIndex];

  const handleCheckAnswer = () => {
    if (selectedOption === null || !currentQuestion) return;
    setRevealed(true);
    setAnswers((prev) => [
      ...prev,
      {
        questionId: currentQuestion.id,
        question: currentQuestion.question,
        selectedIndex: selectedOption,
        correctIndex: currentQuestion.correctIndex,
        isCorrect: selectedOption === currentQuestion.correctIndex,
        sourceRef: currentQuestion.sourceRef,
      },
    ]);
  };

  const handleNext = () => {
    if (!quiz) return;
    if (currentIndex + 1 >= quiz.questions.length) {
      setIsFinished(true);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedOption(null);
    setRevealed(false);
  };

  const handleRetake = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setRevealed(false);
    setAnswers([]);
    setIsFinished(false);
  };

  const correctCount = answers.filter((a) => a.isCorrect).length;
  const missedItems = answers.filter((a) => !a.isCorrect);

  return (
    <div className="quiz-workspace">
      <div className="quiz-container">
        {/* Generator Card */}
        {!quiz && (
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

            <form className="form-grid" onSubmit={handleGenerate}>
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
                  onChange={(e) => setTopic(e.target.value)}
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
                  onChange={(e) => setDifficulty(e.target.value)}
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
                  onChange={(e) => setCount(Number(e.target.value))}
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
                  onChange={(e) => setQuizLang(e.target.value)}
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
        )}

        {/* Active Quiz Player */}
        {quiz && !isFinished && currentQuestion && (
          <section className="quiz-card" aria-labelledby="active-quiz-title">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <h2 id="active-quiz-title" style={{ margin: 0, fontSize: '1.05rem' }}>
                {quiz.title}
              </h2>
              <span className="meta-chip">
                Question {currentIndex + 1} / {quiz.questions.length}
              </span>
            </div>

            <div className="quiz-progress-bar" aria-hidden="true">
              <div
                className="quiz-progress-fill"
                style={{ width: `${((currentIndex + 1) / quiz.questions.length) * 100}%` }}
              />
            </div>

            <p style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 8px' }}>
              {currentQuestion.question}
            </p>
            <span className="meta-chip" style={{ marginBottom: 8 }}>
              Ref: {currentQuestion.sourceRef}
            </span>

            <div
              className="quiz-options-list"
              role="radiogroup"
              aria-label={`Options for question ${currentIndex + 1}`}
            >
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrectOpt = idx === currentQuestion.correctIndex;
                let stateClass = '';
                if (revealed) {
                  if (isCorrectOpt) stateClass = 'correct';
                  else if (isSelected) stateClass = 'incorrect';
                } else if (isSelected) {
                  stateClass = 'selected';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={revealed}
                    className={`quiz-option-btn ${stateClass}`}
                    onClick={() => setSelectedOption(idx)}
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
                  {selectedOption === currentQuestion.correctIndex ? 'Correct! ' : 'Review: '}
                </strong>
                {currentQuestion.explanation}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setQuiz(null)}
              >
                {t(language, 'newQuiz')}
              </button>

              {!revealed ? (
                <button
                  type="button"
                  className="primary-btn"
                  disabled={selectedOption === null}
                  onClick={handleCheckAnswer}
                >
                  <span>{t(language, 'checkAnswer')}</span>
                </button>
              ) : (
                <button type="button" className="primary-btn" onClick={handleNext}>
                  <span>
                    {currentIndex + 1 >= quiz.questions.length
                      ? t(language, 'finishQuiz')
                      : t(language, 'nextQuestion')}
                  </span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </section>
        )}

        {/* Quiz Summary */}
        {quiz && isFinished && (
          <section className="quiz-card" aria-labelledby="quiz-summary-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <Award size={28} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
              <div>
                <h2 id="quiz-summary-title" style={{ margin: 0, fontSize: '1.25rem' }}>
                  {t(language, 'quizCompleted')}
                </h2>
                <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                  Score: <strong>{correctCount}</strong> / {quiz.questions.length} (
                  {Math.round((correctCount / quiz.questions.length) * 100)}%)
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
                  onClick={() => onExplainWeakTopics(missedItems, quiz.topic)}
                >
                  <Sparkles size={15} aria-hidden="true" />
                  <span>{t(language, 'explainMistakes')}</span>
                </button>
              )}

              <button type="button" className="secondary-btn" onClick={handleRetake}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>{t(language, 'retakeQuiz')}</span>
              </button>

              <button type="button" className="secondary-btn" onClick={() => setQuiz(null)}>
                <span>{t(language, 'newQuiz')}</span>
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
