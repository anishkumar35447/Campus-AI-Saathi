import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';

describe('Campus Saathi AI+ App Integration', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    globalThis.fetch = vi.fn((url) => {
      if (url === '/api/health') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ ok: true, configured: true, model: 'gemini-2.5-flash' }),
        });
      }
      if (url === '/api/chat') {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              ok: true,
              answer: 'Coffman listed four deadlock conditions [Page 1].',
              followUps: ['Give a hostel analogy', 'Explain in Hindi', 'Quiz me on Deadlocks'],
              detectedTopic: 'OS Deadlocks',
              sources: [
                {
                  id: 'sample-os-p1-c0',
                  docId: 'sample-os-deadlocks',
                  docName: 'OS_Deadlocks_Notes.pdf',
                  page: 1,
                  excerpt: 'Coffman (1971) proved four necessary conditions must hold simultaneously.',
                  relevance: 0.95,
                },
              ],
            }),
        });
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('switches languages, toggles dark mode, loads a sample PDF, and opens source citations', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Verify Hindi language switch updates UI copy
    await user.click(screen.getByRole('button', { name: 'हिंदी' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('कैंपस साथी AI+');

    // Switch back to English
    await user.click(screen.getByRole('button', { name: 'EN' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Campus Saathi AI+');

    // Toggle dark theme
    await user.click(screen.getByRole('button', { name: /Switch to dark mode/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    // Load a sample PDF pack
    await user.click(screen.getByRole('button', { name: /OS: Deadlocks & Banker’s Algo/i }));
    expect(screen.getByText('OS_Deadlocks_Notes.pdf')).toBeInTheDocument();

    // Ask a question and verify response + source drawer + follow-ups
    const input = screen.getByPlaceholderText(/Ask in English/i);
    await user.type(input, 'What causes deadlock?');
    await user.click(screen.getByRole('button', { name: /^Send$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Coffman listed four deadlock conditions/i)).toBeInTheDocument();
    });

    // Click source citation chip to open SourceDrawer
    await user.click(screen.getByRole('button', { name: /OS_Deadlocks_Notes\.pdf · p\.1/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Coffman \(1971\) proved four necessary conditions/i)).toBeInTheDocument();

    // Close drawer via Close button
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Verify smart follow-up chip is rendered
    expect(screen.getByRole('button', { name: /Give a hostel analogy/i })).toBeInTheDocument();
  });

  it('opens and closes keyboard shortcuts modal', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Keyboard Shortcuts/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Toggle Voice Microphone/i)).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
