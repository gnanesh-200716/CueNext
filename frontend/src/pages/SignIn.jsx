import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { mapAuthError } from "../services/authService";
import AuthBackground from "../components/auth/AuthBackground";
import AuthCard from "../components/auth/AuthCard";
import AuthError from "../components/auth/AuthError";
import GoogleButton from "../components/auth/GoogleButton";
import PasswordInput from "../components/auth/PasswordInput";
import LoadingSpinner from "../components/auth/LoadingSpinner";
import "./SignIn.css";

export default function SignIn() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signInWithGoogle, isConfigured } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const fromPath = location.state?.from?.pathname;
  const redirectPath = fromPath && fromPath !== "/login" && fromPath !== "/signup" ? fromPath : "/home";


  function validateForm() {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }

    if (!password) {
      errors.password = "Please enter your password.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleEmailSignIn(e) {
    e.preventDefault();
    setAuthError("");

    if (!validateForm()) return;
    if (submitting || googleSubmitting) return;

    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      navigate(redirectPath, { replace: true });
    } catch (err) {
      console.error("[CineMatch] Sign In error:", err);
      setAuthError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setAuthError("");
    if (submitting || googleSubmitting) return;

    setGoogleSubmitting(true);
    try {
      await signInWithGoogle();
      navigate(redirectPath, { replace: true });
    } catch (err) {
      console.error("[CineMatch] Google Sign In error:", err);
      setAuthError(mapAuthError(err));
    } finally {
      setGoogleSubmitting(false);
    }
  }

  return (
    <>
      <AuthBackground />

      <AuthCard
        title="Sign In"
        footerContent={
          <div className="cm-auth-switch-text">
            <span>New to CineMatch? </span>
            <Link to="/signup" className="cm-auth-switch-link">
              Sign up now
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

        <form onSubmit={handleEmailSignIn} className="cm-auth-form" noValidate>
          {/* Email Input */}
          <div className={`cm-form-group ${fieldErrors.email ? "has-error" : ""}`}>
            <label htmlFor="signin-email" className="cm-input-label">
              Email Address
            </label>
            <input
              id="signin-email"
              type="email"
              name="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: "" }));
                }
              }}
              placeholder="name@example.com"
              autoComplete="email"
              disabled={submitting || googleSubmitting}
              required
              className="cm-auth-input"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "signin-email-error" : undefined}
            />
            {fieldErrors.email && (
              <span id="signin-email-error" className="cm-field-error-text" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </div>

          {/* Password Input */}
          <PasswordInput
            id="signin-password"
            name="password"
            label="Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: "" }));
              }
            }}
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={submitting || googleSubmitting}
            error={fieldErrors.password}
          />

          {/* Remember me & Forgot Password row */}
          <div className="cm-form-aux-row">
            <label className="cm-checkbox-label">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="cm-custom-checkbox"
                disabled={submitting || googleSubmitting}
              />
              <span className="cm-checkbox-custom" />
              <span className="cm-checkbox-text">Remember me</span>
            </label>

            <Link to="/forgot-password" className="cm-forgot-password-link">
              Forgot password?
            </Link>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="cm-auth-primary-btn"
            disabled={submitting || googleSubmitting}
            aria-label="Sign In to CineMatch"
          >
            {submitting ? (
              <LoadingSpinner size="small" color="white" text="Signing in..." />
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        {/* OR Divider */}
        <div className="cm-auth-divider">
          <span className="cm-divider-line" />
          <span className="cm-divider-text">OR</span>
          <span className="cm-divider-line" />
        </div>

        {/* Google Authentication */}
        <GoogleButton
          onClick={handleGoogleSignIn}
          loading={googleSubmitting}
          disabled={submitting}
          text="Continue with Google"
        />
      </AuthCard>
    </>
  );
}
