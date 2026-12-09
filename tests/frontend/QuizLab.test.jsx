import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuizLab } from '../../src/components/QuizLab';

describe('QuizLab Component', () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            ok: true,
            quiz: {
              title: 'OS Deadlocks Practice',
              topic: 'Deadlocks',
              questions: [
                {
                  id: 'q1',
                  question: 'Which condition breaks Circular Wait?',
                  options: [
                    'Total resource ordering',
                    'Allowing preemption',
                    'Hold and Wait',
                    'Spooling',
                  ],
                  correctIndex: 0,
                  explanation: 'Numbering resources in strict order prevents cycles.',
                  sourceRef: 'OS_Deadlocks_Notes.pdf · Page 2',
                },
              ],
            },
          }),
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('generates an interactive quiz, checks answers, and passes weak topics to tutor', async () => {
    const user = userEvent.setup();
    const onExplainWeakTopics = vi.fn();
    const onError = vi.fn();

    render(
      <QuizLab
        language="en"
        chunks={[]}
        documents={[]}
        profile={{ major: 'CS', year: '2nd Year', goal: 'Exam Prep' }}
        initialTopic="Deadlocks"
        onExplainWeakTopics={onExplainWeakTopics}
        onError={onError}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Generate Quiz/i }));

    await waitFor(() => {
      expect(screen.getByText(/Which condition breaks Circular Wait\?/i)).toBeInTheDocument();
    });

    // Deliberately pick wrong option to test weak-concept flow
    await user.click(screen.getByRole('radio', { name: /Spooling/i }));
    await user.click(screen.getByRole('button', { name: /Check Answer/i }));
    expect(screen.getByText(/Numbering resources in strict order prevents cycles\./i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /View Results/i }));
    expect(screen.getByText(/Quiz Complete!/i)).toBeInTheDocument();
    expect(screen.getByText(/Concepts to Revise \(1\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Explain Weak Concepts in Tutor/i }));
    expect(onExplainWeakTopics).toHaveBeenCalledTimes(1);
  });
});
