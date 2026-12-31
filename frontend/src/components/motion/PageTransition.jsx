import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Smoothly fades and lifts every route on navigation and resets scroll to top.
 */
export default function PageTransition({ children }) {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  return (
    <div key={location.pathname} className="cm-page-transition">
      {children}
    </div>
  );
}
