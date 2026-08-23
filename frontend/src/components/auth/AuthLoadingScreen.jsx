import "./AuthLoadingScreen.css";

export default function AuthLoadingScreen({ message = "Loading CineMatch..." }) {
  return (
    <div className="cm-loading-screen-root" role="status" aria-live="polite">
      <div className="cm-loading-screen-bg" />
      <div className="cm-loading-screen-content">
        {/* CineMatch Animated Brand Logo */}
        <div className="cm-loading-brand">
          <div className="cm-loading-logo-badge">
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              width="24"
              height="24"
              aria-hidden="true"
            >
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          </div>
          <div className="cm-loading-logo-text">
            <span className="logo-cine">CINE</span>
            <span className="logo-match">MATCH</span>
          </div>
        </div>

        {/* Subtle Loading Animation */}
        <div className="cm-loading-spinner-wrap">
          <div className="cm-loading-ring" />
          <span className="cm-loading-label">{message}</span>
        </div>
      </div>
    </div>
  );
}
