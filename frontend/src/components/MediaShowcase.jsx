import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./MediaShowcase.css";

const FALLBACK_WIDE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='960' height='540' viewBox='0 0 960 540'%3E%3Crect width='960' height='540' fill='%23121216'/%3E%3Cpath d='M455 225L525 270L455 315V225Z' fill='%23E5B85C' fill-opacity='0.35'/%3E%3C/svg%3E";

/**
 * Interactive Apple TV+ / Netflix style widescreen Media Showcase deck.
 * Hover or click items in the selector queue to crossfade the main stage.
 */
export default function MediaShowcase({
  title = "Coming up spotlight",
  subtitle = "Hover or select a title to preview",
  items = [],
  onPlayTrailer,
}) {
  const navigate = useNavigate();
  const showcaseItems = items
    .filter((item) => item && (item.backdrop_path || item.backdrop))
    .slice(0, 5);

  const [activeIdx, setActiveIdx] = useState(0);

  if (showcaseItems.length === 0) return null;

  const active = showcaseItems[Math.min(activeIdx, showcaseItems.length - 1)];
  const isTv = active?.media_type === "tv" || active?.type === "tv";
  const activeRating = active?.rating ?? active?.vote_average ?? null;
  const activeYear =
    active?.year ||
    (active?.release_date
      ? active.release_date.slice(0, 4)
      : active?.first_air_date
      ? active.first_air_date.slice(0, 4)
      : "");

  return (
    <section className="cm-showcase-section" aria-label={title}>
      <div className="cm-showcase-header">
        <h2 className="cm-row-title">{title}</h2>
        {subtitle && <span className="cm-row-subtitle">{subtitle}</span>}
      </div>

      <div className="cm-showcase-grid">
        {/* Main Crossfading Stage */}
        <div className="cm-showcase-stage">
          {showcaseItems.map((item, idx) => {
            const bg =
              item.backdrop ||
              (item.backdrop_path
                ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}`
                : FALLBACK_WIDE);
            return (
              <img
                key={`stage-${item.id}`}
                src={bg}
                alt=""
                loading="lazy"
                className={`cm-showcase-bg ${idx === activeIdx ? "active" : ""}`}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_WIDE;
                }}
              />
            );
          })}

          <div className="cm-showcase-scrim" aria-hidden="true" />

          <div className="cm-showcase-overlay" key={`copy-${active.id}`}>
            <div className="cm-showcase-meta tabular-nums">
              <span className="cm-showcase-tag">{isTv ? "Series" : "Film"}</span>
              {activeYear && <span>{activeYear}</span>}
              {activeRating ? (
                <span className="cm-showcase-rating">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12" aria-hidden="true">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                  {Number(activeRating).toFixed(1)}
                </span>
              ) : null}
            </div>

            <h3 className="cm-showcase-title">{active.title || active.name}</h3>
            <p className="cm-showcase-overview">
              {active.overview || "Explore this upcoming release on CineMatch."}
            </p>

            <div className="cm-showcase-actions">
              <button
                type="button"
                className="cm-hero-btn primary"
                onClick={() => onPlayTrailer?.(active)}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
                <span>Play trailer</span>
              </button>

              <button
                type="button"
                className="cm-hero-btn secondary"
                onClick={() => navigate(isTv ? `/tv/${active.id}` : `/movie/${active.id}`)}
              >
                Details
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Queue List */}
        <div className="cm-showcase-queue" role="tablist" aria-label="Showcase titles">
          {showcaseItems.map((item, idx) => {
            const isSelected = idx === activeIdx;
            const thumb =
              item.poster ||
              (item.poster_path
                ? `https://image.tmdb.org/t/p/w185${item.poster_path}`
                : FALLBACK_WIDE);
            const itemRating = item.rating ?? item.vote_average ?? null;
            const itemYear =
              item.year ||
              (item.release_date
                ? item.release_date.slice(0, 4)
                : item.first_air_date
                ? item.first_air_date.slice(0, 4)
                : "");

            return (
              <button
                key={`queue-${item.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`cm-showcase-item ${isSelected ? "active" : ""}`}
                onClick={() => setActiveIdx(idx)}
                onMouseEnter={() => setActiveIdx(idx)}
              >
                <span className="cm-showcase-indicator" aria-hidden="true" />
                <img src={thumb} alt="" className="cm-showcase-thumb" loading="lazy" />
                <div className="cm-showcase-item-text">
                  <span className="cm-showcase-item-title">{item.title || item.name}</span>
                  <span className="cm-showcase-item-meta tabular-nums">
                    {itemYear}
                    {itemRating ? ` · ${Number(itemRating).toFixed(1)}` : ""}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
