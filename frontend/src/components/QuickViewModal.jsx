import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_URL } from "../config/api";
import { addToWatchlist, isInWatchlist, removeFromWatchlist } from "../utils/watchlist";
import { useToast } from "../context/ToastContext";
import "./QuickViewModal.css";

function extractTrailerKey(data) {
  const list = Array.isArray(data?.results)
    ? data.results
    : Array.isArray(data?.results?.results)
    ? data.results.results
    : Array.isArray(data)
    ? data
    : [];

  const youtube = list.filter((v) => v?.site === "YouTube" && v?.key);
  const officialTrailer = youtube.find((v) => v.type === "Trailer" && v.official);
  const anyTrailer = youtube.find((v) => v.type === "Trailer");
  const anyTeaser = youtube.find((v) => v.type === "Teaser");
  return (officialTrailer || anyTrailer || anyTeaser || youtube[0])?.key || null;
}

export default function QuickViewModal({ item, autoPlayTrailer = false, onClose }) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const isTv = item?.media_type === "tv" || item?.type === "tv";
  const [saved, setSaved] = useState(() => (item?.id ? isInWatchlist(item.id) : false));
  const [trailerKey, setTrailerKey] = useState(null);
  const [playing, setPlaying] = useState(autoPlayTrailer);
  const [loadingTrailer, setLoadingTrailer] = useState(false);

  useEffect(() => {
    if (!item?.id) return;
    setSaved(isInWatchlist(item.id));
    setPlaying(autoPlayTrailer);
    setTrailerKey(null);

    let active = true;
    setLoadingTrailer(true);

    const endpoint = isTv
      ? `${API_URL}/api/tmdb/tv/${item.id}/videos`
      : `${API_URL}/api/tmdb/movie/${item.id}/videos`;

    fetch(endpoint)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        setTrailerKey(extractTrailerKey(data));
      })
      .catch(() => {
        if (active) setTrailerKey(null);
      })
      .finally(() => {
        if (active) setLoadingTrailer(false);
      });

    return () => {
      active = false;
    };
  }, [item?.id, isTv, autoPlayTrailer]);

  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [item, onClose]);

  if (!item) return null;

  const title = item.title || item.name || "Untitled";
  const backdrop =
    item.backdrop ||
    (item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : null) ||
    item.poster ||
    (item.poster_path ? `https://image.tmdb.org/t/p/w780${item.poster_path}` : null);
  const rating = item.rating ?? item.vote_average ?? null;
  const year =
    item.year ||
    (item.release_date
      ? item.release_date.slice(0, 4)
      : item.first_air_date
      ? item.first_air_date.slice(0, 4)
      : "");
  const genres = Array.isArray(item.genres)
    ? item.genres.map((g) => (typeof g === "string" ? g : g?.name)).filter(Boolean).slice(0, 3)
    : Array.isArray(item.genre)
    ? item.genre.slice(0, 3)
    : typeof item.genre === "string" && item.genre
    ? [item.genre]
    : [];
  const matchScore = item.match_percentage || item.matchScore || null;

  function handleWatchlistToggle() {
    if (!item?.id) return;
    if (saved) {
      removeFromWatchlist(item.id);
      setSaved(false);
      showToast(`Removed "${title}" from My List`);
    } else {
      addToWatchlist({ ...item, media_type: isTv ? "tv" : "movie" });
      setSaved(true);
      showToast(`Added "${title}" to My List`, {
        type: "success",
        actionLabel: "View list",
        onAction: () => {
          onClose?.();
          navigate("/my-list");
        },
      });
    }
  }

  return (
    <div
      className="cm-qv-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview of ${title}`}
      onClick={onClose}
    >
      <div className="cm-qv-dialog" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="cm-qv-close"
          onClick={onClose}
          aria-label="Close preview"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="18" height="18">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* Media Stage (Backdrop or Live Trailer) */}
        <div className="cm-qv-media">
          {playing && trailerKey ? (
            <iframe
              src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&rel=0&modestbranding=1`}
              title={`${title} trailer`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <>
              {backdrop ? (
                <img src={backdrop} alt="" className="cm-qv-backdrop-img" />
              ) : (
                <div className="cm-qv-media-fallback" />
              )}
              <div className="cm-qv-media-scrim" aria-hidden="true" />
              {playing && !loadingTrailer && !trailerKey && (
                <div className="cm-qv-no-trailer">No trailer available for this title</div>
              )}
              <div className="cm-qv-media-content">
                <h2 className="cm-qv-title">{title}</h2>
                <div className="cm-qv-actions">
                  <button
                    type="button"
                    className="cm-qv-btn primary"
                    onClick={() => {
                      if (trailerKey) {
                        setPlaying(true);
                      } else {
                        onClose?.();
                        navigate(isTv ? `/tv/${item.id}` : `/movie/${item.id}`);
                      }
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true">
                      <polygon points="6 4 20 12 6 20 6 4" />
                    </svg>
                    <span>{trailerKey ? "Play trailer" : loadingTrailer ? "Loading trailer..." : "Open details"}</span>
                  </button>

                  <button
                    type="button"
                    className={`cm-qv-btn secondary ${saved ? "active" : ""}`}
                    onClick={handleWatchlistToggle}
                  >
                    {saved ? (
                      <>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" width="16" height="16" aria-hidden="true">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span>In My List</span>
                      </>
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="16" height="16" aria-hidden="true">
                          <line x1="12" y1="5" x2="12" y2="19" />
                          <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        <span>My List</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Details Body */}
        <div className="cm-qv-body">
          <div className="cm-qv-meta tabular-nums">
            {matchScore && <span className="cm-qv-match">{matchScore}% match</span>}
            {year && <span>{year}</span>}
            <span className="cm-qv-type">{isTv ? "Series" : "Film"}</span>
            {rating ? (
              <span className="cm-qv-rating">
                <svg viewBox="0 0 24 24" fill="currentColor" width="13" height="13" aria-hidden="true">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
                {Number(rating).toFixed(1)}
              </span>
            ) : null}
            {genres.length > 0 && <span className="cm-qv-genres">{genres.join(", ")}</span>}
          </div>

          <p className="cm-qv-overview">
            {item.overview || "Open the full title page for cast details, trailers, and similar recommendations."}
          </p>

          <div className="cm-qv-footer">
            <button
              type="button"
              className="cm-qv-full-link"
              onClick={() => {
                onClose?.();
                navigate(isTv ? `/tv/${item.id}` : `/movie/${item.id}`);
              }}
            >
              <span>Full details & cast</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="15" height="15" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
