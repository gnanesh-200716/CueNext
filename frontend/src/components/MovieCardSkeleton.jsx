import "./MovieCard.css";

export default function MovieCardSkeleton({ count = 1, variant = "poster" }) {
  const items = Array.from({ length: count });
  const isWide = variant === "landscape";

  return (
    <>
      {items.map((_, index) => (
        <div
          key={index}
          className={`cm-card cm-card-skeleton ${isWide ? "cm-card-wide" : ""}`}
          aria-hidden="true"
        >
          <div className="cm-card-media cm-skeleton" />
        </div>
      ))}
    </>
  );
}
