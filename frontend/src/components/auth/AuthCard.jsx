import { useNavigate } from "react-router-dom";
import "./AuthCard.css";

export default function AuthCard({
  title,
  subtitle,
  children,
  footerContent,
}) {
  const navigate = useNavigate();

  return (
    <div className="cm-auth-page-wrapper">
      <header className="cm-auth-header">
        <button
          type="button"
          className="cm-auth-brand-logo"
          onClick={() => navigate("/")}
          aria-label="CueNext Home"
        >
          <svg
            className="cm-auth-logo-mark"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M5 4.2c0-.9.98-1.46 1.76-.99l13.2 7.8c.76.45.76 1.53 0 1.98l-13.2 7.8C5.98 21.26 5 20.7 5 19.8V4.2z" />
          </svg>
          <span className="cm-auth-logo-text">
            <span className="cm-logo-cue">Cue</span>
            <span className="cm-logo-next">Next</span>
          </span>
        </button>
      </header>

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
        </section>
      </main>
    </div>
  );
}
