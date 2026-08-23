import "./AuthError.css";

export default function AuthError({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="cm-auth-error-banner" role="alert" aria-live="assertive">
      <div className="cm-auth-error-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="18" height="18">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>
      <div className="cm-auth-error-body">
        <p className="cm-auth-error-msg">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          className="cm-auth-error-dismiss"
          onClick={onDismiss}
          aria-label="Dismiss error"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </div>
  );
}
