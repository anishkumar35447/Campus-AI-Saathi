import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';

describe('Accessibility & Keyboard Navigation', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    globalThis.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ ok: true, configured: true, model: 'gemini-3.5-flash-lite' }),
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('exposes semantic landmarks, skip link, and accessible labels on interactive controls', async () => {
    render(<App />);
    await screen.findByText(/Gemini Ready/i);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Workspace views' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Study context and documents' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-workspace');

    const skipLink = screen.getByRole('link', { name: /Skip to main workspace/i });
    expect(skipLink).toHaveAttribute('href', '#main-workspace');

    // Every button on initial screen has a non-empty accessible name
    const buttons = screen.getAllByRole('button');
    for (const button of buttons) {
      expect(button).toHaveAccessibleName();
    }

    // Key inputs have accessible labels
    expect(screen.getByLabelText(/Upload PDF/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Ask in English/i)).toBeInTheDocument();
  });

  it('moves focus cleanly into StudyProfileModal and ShortcutsModal when opened', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Customize/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText(/Major \/ Stream/i)).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Keyboard Shortcuts/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Close shortcuts dialog/i })).toHaveFocus();
  });
});
