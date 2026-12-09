import { useEffect, useState } from 'react';
import { generateQuiz } from '../services/apiClient';
import { QuizGeneratorForm } from './quiz/QuizGeneratorForm';
import { QuizPlayer } from './quiz/QuizPlayer';
import { QuizSummary } from './quiz/QuizSummary';

/**
 * Orchestrates adaptive MCQ generation, interactive quiz play, and weak-concept tutor handoff.
 */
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

  const resetProgress = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setRevealed(false);
    setAnswers([]);
    setIsFinished(false);
  };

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
      resetProgress();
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

  const correctCount = answers.filter((a) => a.isCorrect).length;
  const missedItems = answers.filter((a) => !a.isCorrect);

  return (
    <div className="quiz-workspace">
      <div className="quiz-container">
        {!quiz && (
          <QuizGeneratorForm
            language={language}
            documents={documents}
            topic={topic}
            onTopicChange={setTopic}
            difficulty={difficulty}
            onDifficultyChange={setDifficulty}
            count={count}
            onCountChange={setCount}
            quizLang={quizLang}
            onQuizLangChange={setQuizLang}
            isGenerating={isGenerating}
            onSubmit={handleGenerate}
          />
        )}

        {quiz && !isFinished && currentQuestion && (
          <QuizPlayer
            language={language}
            quizTitle={quiz.title}
            totalQuestions={quiz.questions.length}
            currentIndex={currentIndex}
            question={currentQuestion}
            selectedOption={selectedOption}
            revealed={revealed}
            onSelectOption={setSelectedOption}
            onCheckAnswer={handleCheckAnswer}
            onNext={handleNext}
            onResetQuiz={() => setQuiz(null)}
          />
        )}

        {quiz && isFinished && (
          <QuizSummary
            language={language}
            quizTopic={quiz.topic}
            totalQuestions={quiz.questions.length}
            correctCount={correctCount}
            missedItems={missedItems}
            onExplainWeakTopics={onExplainWeakTopics}
            onRetake={resetProgress}
            onNewQuiz={() => setQuiz(null)}
          />
        )}
      </div>
    </div>
  );
}
