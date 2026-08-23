import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addToWatchlist, isInWatchlist, removeFromWatchlist } from "../utils/watchlist";
import "./MovieCard.css";

const FALLBACK_POSTER = "https://via.placeholder.com/500x750/0b0f15/e50914?text=CineMatch";

export default function MovieCard({
  movie,
  onWatchlistChange,
  rank,
  showMatchScore = false,
}) {
  const navigate = useNavigate();
  const isTv = movie?.media_type === "tv" || movie?.type === "tv";
  const [saved, setSaved] = useState(() => (movie?.id ? isInWatchlist(movie.id) : false));

  function handleClick() {
    if (!movie?.id) return;
    navigate(isTv ? `/tv/${movie.id}` : `/movie/${movie.id}`);
  }

  function handleSaveClick(event) {
    event.stopPropagation();
    if (!movie?.id) return;

    if (saved) {
      removeFromWatchlist(movie.id);
      setSaved(false);
    } else {
      addToWatchlist({
        ...movie,
        media_type: isTv ? "tv" : "movie",
      });
      setSaved(true);
    }

    if (onWatchlistChange) {
      onWatchlistChange(movie.id, !saved);
    }
  }

  const title = movie?.title || movie?.name || "Untitled";
  const poster =
    movie?.poster ||
    movie?.image ||
    (movie?.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : FALLBACK_POSTER);
  const rating = movie?.rating ?? movie?.vote_average ?? null;
  const year =
    movie?.year ||
    (movie?.release_date ? movie.release_date.slice(0, 4) : movie?.first_air_date ? movie.first_air_date.slice(0, 4) : "");
  const genre = Array.isArray(movie?.genre)
    ? movie.genre.slice(0, 2).join(" • ")
    : movie?.genre || (isTv ? "TV Series" : "Movie");

  // ML Match Score percentage (e.g. 96% Match)
  const matchScore = movie?.match_percentage || movie?.matchScore || null;

  return (
    <article
      className="cm-card"
      onClick={handleClick}
      role="button"
      tabIndex={0}
      aria-label={`${title} (${year || "Movie"})`}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleClick();
        }
      }}
    >
      <div className="cm-card-media">
        <img
          src={poster}
          alt={title}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.src = FALLBACK_POSTER;
          }}
        />

        {/* Top Badges Row */}
        <div className="cm-card-badge-row">
          {rating ? (
            <span className="cm-rating-tag">
              ★ {Number(rating).toFixed(1)}
            </span>
          ) : null}

          {matchScore ? (
            <span className="cm-match-tag">
              {matchScore}% Match
            </span>
          ) : null}

          <span className="cm-type-tag">{isTv ? "TV" : "FILM"}</span>
        </div>

        {/* Bookmark Action */}
        <button
          type="button"
          className={`cm-quick-save ${saved ? "saved" : ""}`}
          onClick={handleSaveClick}
          aria-label={saved ? `Remove ${title} from My List` : `Add ${title} to My List`}
          title={saved ? "Remove from My List" : "Add to My List"}
        >
          {saved ? (
            <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          )}
        </button>

        {/* Hover Play Icon Overlay */}
        <div className="cm-card-hover-play">
          <div className="cm-play-circle">
            <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          </div>
        </div>

        {/* Bottom Details Overlay */}
        <div className="cm-card-overlay">
          <div className="cm-overlay-inner">
            <h3 className="cm-card-title">{title}</h3>
            <div className="cm-card-meta">
              {year && <span className="cm-card-year">{year}</span>}
              <span className="cm-card-genre">{genre}</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}