import { useEffect } from 'react';

export function useKeyboardShortcuts(handlers) {
  useEffect(() => {
    function onKeyDown(event) {
      const target = event.target;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      if (event.key === 'Escape') {
        handlers.onEscape?.();
        return;
      }

      if (event.altKey && event.key.toLowerCase() === 'm') {
        event.preventDefault();
        handlers.onToggleMic?.();
        return;
      }

      if (event.altKey && event.key.toLowerCase() === 'l') {
        event.preventDefault();
        handlers.onCycleLanguage?.();
        return;
      }

      if (event.altKey && event.key.toLowerCase() === 't') {
        event.preventDefault();
        handlers.onToggleTheme?.();
        return;
      }

      if (event.altKey && event.key === '1') {
        event.preventDefault();
        handlers.onSwitchView?.('tutor');
        return;
      }

      if (event.altKey && event.key === '2') {
        event.preventDefault();
        handlers.onSwitchView?.('quiz');
        return;
      }

      if (!isTyping && event.key === '?') {
        event.preventDefault();
        handlers.onOpenShortcuts?.();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers]);
}
