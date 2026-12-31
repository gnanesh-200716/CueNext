import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addToWatchlist, isInWatchlist, removeFromWatchlist } from "../utils/watchlist";
import { useToast } from "../context/ToastContext";
import "./MovieCard.css";

const FALLBACK_POSTER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='500' height='750' viewBox='0 0 500 750'%3E%3Crect width='500' height='750' fill='%23121216'/%3E%3Cpath d='M225 335L295 375L225 415V335Z' fill='%23E5B85C' fill-opacity='0.4'/%3E%3C/svg%3E";

const FALLBACK_WIDE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='450' viewBox='0 0 800 450'%3E%3Crect width='800' height='450' fill='%23121216'/%3E%3Cpath d='M375 185L445 225L375 265V185Z' fill='%23E5B85C' fill-opacity='0.4'/%3E%3C/svg%3E";

export default function MovieCard({
  movie,
  onWatchlistChange,
  onPreview,
  showMatchScore = false,
  variant = "poster", // "poster" (2:3) | "landscape" (16:9)
}) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const isTv = movie?.media_type === "tv" || movie?.type === "tv";
  const isWide = variant === "landscape";
  const [saved, setSaved] = useState(() => (movie?.id ? isInWatchlist(movie.id) : false));
  const [popping, setPopping] = useState(false);

  const title = movie?.title || movie?.name || "Untitled";
  const rating = movie?.rating ?? movie?.vote_average ?? null;
  const year =
    movie?.year ||
    (movie?.release_date
      ? movie.release_date.slice(0, 4)
      : movie?.first_air_date
      ? movie.first_air_date.slice(0, 4)
      : "");
  const genre = Array.isArray(movie?.genre)
    ? movie.genre.slice(0, 2).join(" / ")
    : movie?.genre || (isTv ? "Series" : "Film");
  const matchScore = movie?.match_percentage || movie?.matchScore || null;

  const poster =
    movie?.poster ||
    movie?.image ||
    (movie?.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : FALLBACK_POSTER);
  const wideImg =
    (movie?.backdrop_path ? `https://image.tmdb.org/t/p/w780${movie.backdrop_path}` : null) ||
    movie?.backdrop ||
    poster ||
    FALLBACK_WIDE;
  const imgSrc = isWide ? wideImg : poster;

  function handleClick() {
    if (!movie?.id) return;
    navigate(isTv ? `/tv/${movie.id}` : `/movie/${movie.id}`);
  }

  function handleSaveClick(event) {
    event.stopPropagation();
    if (!movie?.id) return;

    setPopping(true);
    setTimeout(() => setPopping(false), 360);

    if (saved) {
      removeFromWatchlist(movie.id);
      setSaved(false);
      showToast(`Removed "${title}" from My List`);
    } else {
      addToWatchlist({
        ...movie,
        media_type: isTv ? "tv" : "movie",
      });
      setSaved(true);
      showToast(`Added "${title}" to My List`, {
        type: "success",
        actionLabel: "View list",
        onAction: () => navigate("/my-list"),
      });
    }

    if (onWatchlistChange) {
      onWatchlistChange(movie.id, !saved);
    }
  }

  function handlePreviewClick(event) {
    event.stopPropagation();
    if (onPreview) {
      onPreview({ ...movie, media_type: isTv ? "tv" : "movie" });
    }
  }

  return (
    <article
      className={`cm-card ${isWide ? "cm-card-wide" : ""}`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      aria-label={`${title}${year ? ` (${year})` : ""}`}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleClick();
        }
      }}
    >
      <div className="cm-card-media">
        <img
          src={imgSrc}
          alt={title}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.src = isWide ? FALLBACK_WIDE : FALLBACK_POSTER;
          }}
        />

        {showMatchScore && matchScore ? (
          <span className="cm-match-indicator tabular-nums">{matchScore}% match</span>
        ) : null}

        <div className="cm-card-hover-layer">
          <div className="cm-card-top-actions">
            {rating ? (
              <span className="cm-card-rating tabular-nums">
                <svg viewBox="0 0 24 24" fill="currentColor" width="11" height="11" aria-hidden="true">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
                {Number(rating).toFixed(1)}
              </span>
            ) : (
              <span />
            )}

            <button
              type="button"
              className={`cm-quick-save ${saved ? "saved" : ""} ${popping ? "cm-pop" : ""}`}
              onClick={handleSaveClick}
              aria-label={saved ? `Remove ${title} from My List` : `Add ${title} to My List`}
              title={saved ? "Remove from My List" : "Add to My List"}
            >
              {saved ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="15" height="15">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              )}
            </button>
          </div>

          <div className="cm-card-bottom-info">
            <h3 className="cm-card-title">{title}</h3>
            <div className="cm-card-meta">
              {year && <span className="tabular-nums">{year}</span>}
              {year && <span className="cm-meta-dot" aria-hidden="true">·</span>}
              <span className="cm-card-genre">{isTv ? "Series" : genre}</span>
            </div>
            <div className="cm-card-action-hint">
              {onPreview ? (
                <button
                  type="button"
                  className="cm-card-play-pill"
                  onClick={handlePreviewClick}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" width="10" height="10" aria-hidden="true">
                    <polygon points="6 4 20 12 6 20 6 4" />
                  </svg>
                  Preview
                </button>
              ) : (
                <span className="cm-card-play-pill">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="10" height="10" aria-hidden="true">
                    <polygon points="6 4 20 12 6 20 6 4" />
                  </svg>
                  Details
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Landscape rails always show a subtle crisp caption below artwork (Apple TV+ style) */}
      {isWide ? (
        <div className="cm-card-wide-caption">
          <div className="cm-card-wide-title">{title}</div>
          <div className="cm-card-wide-meta tabular-nums">
            {year}
            {rating ? ` · ${Number(rating).toFixed(1)}` : ""}
            {genre ? ` · ${isTv ? "Series" : genre}` : ""}
          </div>
        </div>
      ) : (
        <div className="cm-card-touch-caption">
          <div className="cm-card-touch-title">{title}</div>
          <div className="cm-card-touch-meta tabular-nums">
            {year}
            {rating ? ` · ${Number(rating).toFixed(1)}` : ""}
          </div>
        </div>
      )}
    </article>
  );
}
