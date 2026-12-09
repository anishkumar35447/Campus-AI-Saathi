import { AlertTriangle, X } from 'lucide-react';

export function ErrorBanner({ message, variant = 'error', onDismiss }) {
  if (!message) return null;

  return (
    <div
      className={`alert-banner ${variant === 'info' ? 'info' : ''}`}
      role={variant === 'info' ? 'status' : 'alert'}
      aria-live={variant === 'info' ? 'polite' : 'assertive'}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <AlertTriangle size={17} aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          className="text-link-btn"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          style={{ color: 'inherit' }}
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
