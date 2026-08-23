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
import "./SignUp.css";

export default function SignUp() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signUp, signInWithGoogle, isConfigured } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const fromPath = location.state?.from?.pathname;
  const redirectPath = fromPath && fromPath !== "/login" && fromPath !== "/signup" ? fromPath : "/home";


  function validateForm() {
    const errors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.fullName = "Please enter your full name.";
    } else if (trimmedName.length < 2) {
      errors.fullName = "Name must be at least 2 characters.";
    }

    if (!trimmedEmail) {
      errors.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }

    if (!password) {
      errors.password = "Please create a password.";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters long.";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleEmailSignUp(e) {
    e.preventDefault();
    setAuthError("");

    if (!validateForm()) return;
    if (submitting || googleSubmitting) return;

    setSubmitting(true);
    try {
      await signUp(email.trim(), password, fullName.trim());
      navigate(redirectPath, { replace: true });
    } catch (err) {
      console.error("[CineMatch] Sign Up error:", err);
      setAuthError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignUp() {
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
        title="Sign Up"
        subtitle="Create your CineMatch streaming account"
        footerContent={
          <div className="cm-auth-switch-text">
            <span>Already have an account? </span>
            <Link to="/login" className="cm-auth-switch-link">
              Sign in now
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

        <form onSubmit={handleEmailSignUp} className="cm-auth-form" noValidate>
          {/* Full Name */}
          <div className={`cm-form-group ${fieldErrors.fullName ? "has-error" : ""}`}>
            <label htmlFor="signup-name" className="cm-input-label">
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              name="fullName"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: "" }));
                }
              }}
              placeholder="e.g. Alex Morgan"
              autoComplete="name"
              disabled={submitting || googleSubmitting}
              required
              className="cm-auth-input"
              aria-invalid={Boolean(fieldErrors.fullName)}
              aria-describedby={fieldErrors.fullName ? "signup-name-error" : undefined}
            />
            {fieldErrors.fullName && (
              <span id="signup-name-error" className="cm-field-error-text" role="alert">
                {fieldErrors.fullName}
              </span>
            )}
          </div>

          {/* Email Address */}
          <div className={`cm-form-group ${fieldErrors.email ? "has-error" : ""}`}>
            <label htmlFor="signup-email" className="cm-input-label">
              Email Address
            </label>
            <input
              id="signup-email"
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
              aria-describedby={fieldErrors.email ? "signup-email-error" : undefined}
            />
            {fieldErrors.email && (
              <span id="signup-email-error" className="cm-field-error-text" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </div>

          {/* Password */}
          <PasswordInput
            id="signup-password"
            name="password"
            label="Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: "" }));
              }
            }}
            placeholder="Create a strong password"
            autoComplete="new-password"
            disabled={submitting || googleSubmitting}
            error={fieldErrors.password}
            showStrength
            showRequirements
          />

          {/* Confirm Password */}
          <PasswordInput
            id="signup-confirm-password"
            name="confirmPassword"
            label="Confirm Password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (fieldErrors.confirmPassword) {
                setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
              }
            }}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            disabled={submitting || googleSubmitting}
            error={fieldErrors.confirmPassword}
          />

          {/* Primary Submit Button */}
          <button
            type="submit"
            className="cm-auth-primary-btn"
            disabled={submitting || googleSubmitting}
            aria-label="Create CineMatch Account"
          >
            {submitting ? (
              <LoadingSpinner size="small" color="white" text="Creating account..." />
            ) : (
              "Sign Up"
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
          onClick={handleGoogleSignUp}
          loading={googleSubmitting}
          disabled={submitting}
          text="Sign up with Google"
        />
      </AuthCard>
    </>
  );
}
