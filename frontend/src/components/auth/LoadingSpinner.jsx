import "./LoadingSpinner.css";

export default function LoadingSpinner({ size = "small", text = "", color = "red" }) {
  return (
    <div className={`cm-spinner-wrap ${size}`}>
      <span className={`cm-spinner-ring ${color}`} aria-hidden="true" />
      {text && <span className="cm-spinner-text">{text}</span>}
      <span className="sr-only">{text || "Loading..."}</span>
    </div>
  );
}
