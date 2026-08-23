import "./MovieCard.css";

export default function MovieCardSkeleton({ count = 1 }) {
  const items = Array.from({ length: count });

  return (
    <>
      {items.map((_, index) => (
        <div key={index} className="cm-card cm-card-skeleton" aria-hidden="true">
          <div className="cm-card-media cm-skeleton">
            <div className="cm-skeleton-badge cm-skeleton" />
          </div>
          <div className="cm-skeleton-info">
            <div className="cm-skeleton-line title cm-skeleton" />
            <div className="cm-skeleton-line sub cm-skeleton" />
          </div>
        </div>
      ))}
    </>
  );
}
