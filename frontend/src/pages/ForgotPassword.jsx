import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { mapAuthError } from "../services/authService";
import AuthBackground from "../components/auth/AuthBackground";
import AuthCard from "../components/auth/AuthCard";
import AuthError from "../components/auth/AuthError";
import LoadingSpinner from "../components/auth/LoadingSpinner";
import "./ForgotPassword.css";

export default function ForgotPassword() {
  const { resetPassword, isConfigured } = useAuth();

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [success, setSuccess] = useState(false);
  const [authError, setAuthError] = useState("");
  const [fieldError, setFieldError] = useState("");

  function validateEmail() {
    const trimmed = email.trim();
    if (!trimmed) {
      setFieldError("Please enter your email address.");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setFieldError("Please enter a valid email address.");
      return false;
    }
    setFieldError("");
    return true;
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setAuthError("");

    if (!validateEmail()) return;
    if (submitting) return;

    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setSubmittedEmail(email.trim());
      setSuccess(true);
    } catch (err) {
      console.error("[CineMatch] Password Reset error:", err);
      // For security, don't expose if email doesn't exist, but show standard mapping for network errors
      if (err?.code === "auth/user-not-found") {
        setSubmittedEmail(email.trim());
        setSuccess(true);
      } else {
        setAuthError(mapAuthError(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <AuthBackground />

      <AuthCard
        title="Reset Password"
        subtitle={
          success
            ? "Password reset email sent"
            : "Enter the email associated with your CineMatch account"
        }
        footerContent={
          <div className="cm-auth-switch-text">
            <span>Remember your password? </span>
            <Link to="/login" className="cm-auth-switch-link">
              Sign in
            </Link>
          </div>
        }
      >
        {!isConfigured && (
          <div className="cm-auth-setup-notice" role="status">
            <span className="notice-badge">SETUP REQUIRED</span>
            <p>
              Firebase credentials are not set in <code>frontend/.env</code>. Copy{" "}
              <code>.env.example</code> to <code>.env</code> and add your Firebase credentials.
            </p>
          </div>
        )}

        <AuthError message={authError} onDismiss={() => setAuthError("")} />

        {success ? (
          <div className="cm-reset-success-box" role="status" aria-live="polite">
            <div className="cm-reset-success-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="28" height="28">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <h3>Check your email</h3>
            <p>
              If an account exists for <strong>{submittedEmail}</strong>, we've sent a password reset link.
            </p>
            <p className="cm-reset-instruction">
              Click the link in the email to set a new password. If you don't see the email, please check your spam folder.
            </p>
            <Link to="/login" className="cm-auth-primary-btn cm-back-to-signin-btn">
              Return to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleResetPassword} className="cm-auth-form" noValidate>
            <div className={`cm-form-group ${fieldError ? "has-error" : ""}`}>
              <label htmlFor="reset-email" className="cm-input-label">
                Email Address
              </label>
              <input
                id="reset-email"
                type="email"
                name="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldError) setFieldError("");
                }}
                placeholder="name@example.com"
                autoComplete="email"
                disabled={submitting}
                required
                className="cm-auth-input"
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? "reset-email-error" : undefined}
              />
              {fieldError && (
                <span id="reset-email-error" className="cm-field-error-text" role="alert">
                  {fieldError}
                </span>
              )}
            </div>

            <button
              type="submit"
              className="cm-auth-primary-btn"
              disabled={submitting}
              aria-label="Send password reset link"
            >
              {submitting ? (
                <LoadingSpinner size="small" color="white" text="Sending reset link..." />
              ) : (
                "Send Password Reset Link"
              )}
            </button>
          </form>
        )}
      </AuthCard>
    </>
  );
}
