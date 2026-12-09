import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

const SHORTCUTS = [
  { keys: 'Enter', desc: 'Send message in Study Tutor' },
  { keys: 'Shift + Enter', desc: 'Insert a new line' },
  { keys: 'Alt + M', desc: 'Toggle Voice Microphone (Hindi / English)' },
  { keys: 'Alt + L', desc: 'Cycle Language (English / हिंदी / Hinglish)' },
  { keys: 'Alt + 1 / Alt + 2', desc: 'Switch between Study Tutor & Quiz Lab' },
  { keys: 'Alt + T', desc: 'Toggle Dark / Light Theme' },
  { keys: '?', desc: 'Open Keyboard Shortcuts' },
  { keys: 'Esc', desc: 'Close active dialog or drawer' },
];

/**
 * Accessible reference dialog listing all keyboard navigation shortcuts.
 */
export function ShortcutsModal({ isOpen, onClose }) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      closeBtnRef.current?.focus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
      >
        <div className="modal-header">
          <h2 id="shortcuts-modal-title" className="modal-title">
            Keyboard Shortcuts
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div>
          {SHORTCUTS.map((item) => (
            <div key={item.keys} className="shortcut-row">
              <span>{item.desc}</span>
              <kbd>{item.keys}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
