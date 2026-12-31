import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext({
  showToast: () => {},
});

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const dismissToast = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message, options = {}) => {
      const { type = "default", duration = 2600, actionLabel, onAction } = options;
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast({ id: Date.now(), message, type, actionLabel, onAction });
      timerRef.current = setTimeout(() => {
        setToast(null);
      }, duration);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {toast && (
        <div
          key={toast.id}
          className={`cm-toast ${toast.type}`}
          role="status"
          aria-live="polite"
        >
          {toast.type === "success" && (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="16" height="16" style={{ color: "var(--match)", flexShrink: 0 }} aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
          {toast.type === "error" && (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16" style={{ color: "var(--danger)", flexShrink: 0 }} aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          )}
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              className="cm-toast-action"
              onClick={() => {
                toast.onAction();
                dismissToast();
              }}
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
