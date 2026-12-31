import { useEffect, useRef, useState } from "react";

/**
 * Lightweight IntersectionObserver reveal wrapper for sections, cards, and callouts.
 */
export default function ScrollReveal({
  children,
  className = "",
  variant = "fade-up", // "fade-up" | "fade" | "scale" | "left"
  stagger = false,
  band = false,
  delay = 0,
  threshold = 0.08,
  as: Tag = "div",
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return true;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return true;
    return false;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(node);
            break;
          }
        }
      },
      { threshold, rootMargin: "0px 0px -48px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, threshold]);

  const classes = [
    "cm-reveal",
    variant !== "fade-up" ? `variant-${variant}` : "",
    stagger ? "cm-reveal-stagger" : "",
    band ? "cm-section-band" : "",
    visible ? "is-visible" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Tag
      ref={ref}
      className={classes}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}
