import { useId, useState } from "react";
import "./PasswordInput.css";

export function getPasswordStrength(password = "") {
  if (!password) return { score: 0, label: "", color: "" };

  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (password.length < 8) {
    return { score: 1, label: "Too Short", color: "#e50914" };
  }
  if (score <= 2) {
    return { score: 2, label: "Weak", color: "#ff8c00" };
  }
  if (score <= 3) {
    return { score: 3, label: "Fair", color: "#ffd166" };
  }
  if (score <= 4) {
    return { score: 4, label: "Good", color: "#4ade80" };
  }
  return { score: 5, label: "Strong", color: "#2dd4bf" };
}

export default function PasswordInput({
  id,
  name = "password",
  label = "Password",
  value = "",
  onChange,
  placeholder = "Enter your password",
  disabled = false,
  autoComplete = "current-password",
  required = true,
  error = "",
  showStrength = false,
  showRequirements = false,
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const [showPassword, setShowPassword] = useState(false);

  const strength = showStrength ? getPasswordStrength(value) : null;

  return (
    <div className={`cm-password-group ${error ? "has-error" : ""}`}>
      {label && (
        <div className="cm-input-label-row">
          <label htmlFor={inputId} className="cm-input-label">
            {label}
          </label>
        </div>
      )}

      <div className="cm-password-field-wrap">
        <input
          id={inputId}
          name={name}
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete={autoComplete}
          required={required}
          className="cm-auth-input cm-password-input"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
        />

        <button
          type="button"
          className="cm-password-toggle-btn"
          onClick={() => setShowPassword((v) => !v)}
          aria-label={showPassword ? "Hide password" : "Show password"}
          tabIndex={0}
        >
          {showPassword ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="19" height="19">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="19" height="19">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>

      {showStrength && value.length > 0 && (
        <div className="cm-strength-container" aria-live="polite">
          <div className="cm-strength-bars">
            {[1, 2, 3, 4, 5].map((lvl) => (
              <span
                key={lvl}
                className="cm-strength-bar"
                style={{
                  backgroundColor:
                    strength.score >= lvl ? strength.color : "rgba(255, 255, 255, 0.12)",
                }}
              />
            ))}
          </div>
          <span className="cm-strength-label" style={{ color: strength.color }}>
            {strength.label}
          </span>
        </div>
      )}

      {showRequirements && value.length > 0 && (
        <ul className="cm-password-rules">
          <li className={value.length >= 8 ? "valid" : ""}>
            <span className="rule-dot">•</span> At least 8 characters
          </li>
          <li className={/[A-Z]/.test(value) && /[a-z]/.test(value) ? "valid" : ""}>
            <span className="rule-dot">•</span> Uppercase and lowercase letters
          </li>
          <li className={/[0-9]/.test(value) || /[^A-Za-z0-9]/.test(value) ? "valid" : ""}>
            <span className="rule-dot">•</span> At least one number or symbol
          </li>
        </ul>
      )}

      {error && (
        <span id={`${inputId}-error`} className="cm-field-error-text" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
