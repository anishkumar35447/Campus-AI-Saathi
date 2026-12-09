import { useEffect, useRef } from 'react';
import { FileText, MessageSquarePlus, X } from 'lucide-react';

/**
 * Accessible modal drawer displaying the cited PDF page excerpt and quick follow-up action.
 */
export function SourceDrawer({ source, onClose, onAskAboutSource }) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (source) {
      closeBtnRef.current?.focus();
    }
  }, [source]);

  if (!source) return null;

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
        aria-labelledby="source-drawer-title"
      >
        <div className="modal-header">
          <h2 id="source-drawer-title" className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} aria-hidden="true" />
            <span>{source.docName}</span>
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close source reference"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <span className="meta-chip">Page {source.page}</span>
          {typeof source.relevance === 'number' && (
            <span className="meta-chip">
              Match {Math.round(source.relevance * 100)}%
            </span>
          )}
        </div>

        <div className="excerpt-box">{source.excerpt}</div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
          <button type="button" className="secondary-btn" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="primary-btn"
            onClick={() => {
              onAskAboutSource(source);
              onClose();
            }}
          >
            <MessageSquarePlus size={15} aria-hidden="true" />
            <span>Ask deeper about Page {source.page}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
