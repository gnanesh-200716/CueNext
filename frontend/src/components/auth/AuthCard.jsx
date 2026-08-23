import { useNavigate } from "react-router-dom";
import "./AuthCard.css";

export default function AuthCard({
  title,
  subtitle,
  children,
  footerContent,
  showSecurityBadge = true,
}) {
  const navigate = useNavigate();

  return (
    <div className="cm-auth-page-wrapper">
      {/* Top Header with CineMatch Logo */}
      <header className="cm-auth-header">
        <button
          type="button"
          className="cm-auth-brand-logo"
          onClick={() => navigate("/")}
          aria-label="CineMatch Home"
        >
          <span className="cm-auth-logo-badge">
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              width="18"
              height="18"
              aria-hidden="true"
            >
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          </span>
          <span className="cm-auth-logo-text">
            <span className="cm-logo-cine">CINE</span>
            <span className="cm-logo-match">MATCH</span>
          </span>
        </button>
      </header>

      {/* Centered Authentication Card */}
      <main className="cm-auth-main">
        <section className="cm-auth-card-container">
          <div className="cm-auth-card">
            {title && (
              <div className="cm-auth-card-head">
                <h1 className="cm-auth-card-title">{title}</h1>
                {subtitle && <p className="cm-auth-card-subtitle">{subtitle}</p>}
              </div>
            )}

            <div className="cm-auth-card-body">{children}</div>

            {footerContent && (
              <div className="cm-auth-card-footer">{footerContent}</div>
            )}
          </div>

          {showSecurityBadge && (
            <div className="cm-auth-security-footnote">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14" aria-hidden="true">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>Your information is protected and secure.</span>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
