import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import TvSeasonsSection from "../components/TvSeasonsSection";
import { addToWatchlist, isInWatchlist, removeFromWatchlist } from "../utils/watchlist";
import { getMovieRating, saveRating } from "../utils/ratings";
import { API_URL } from "../config/api";
import "./MovieDetails.css";

const FALLBACK_POSTER = "https://via.placeholder.com/500x750?text=No+Poster";
const FALLBACK_BACKDROP = "https://via.placeholder.com/1920x1080?text=CueNext";
const PREFERENCES_KEY = "cuenext_preferences";

export default function MovieDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const isTv = location.pathname.startsWith("/tv");

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cast, setCast] = useState([]);
  const [castLoading, setCastLoading] = useState(false);

  const [watchlisted, setWatchlisted] = useState(false);
  const [userRating, setUserRating] = useState(null);

  const [trailer, setTrailer] = useState(null);
  const [trailerLoading, setTrailerLoading] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);

  const [recommendations, setRecommendations] = useState([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);

  useEffect(() => {
    fetchItemDetails();
  }, [id, isTv]);

  async function fetchItemDetails() {
    try {
      setLoading(true);
      setError("");
      setItem(null);

      const endpoint = isTv ? `/api/tmdb/tv/${id}` : `/api/tmdb/movie/${id}`;
      const response = await fetch(`${API_URL}${endpoint}`);

      if (!response.ok) {
        throw new Error(`Failed to load ${isTv ? "TV show" : "movie"} details.`);
      }

      const data = await response.json();
      setItem(data);
      setWatchlisted(isInWatchlist(data.id));
      setUserRating(getMovieRating(data.id));

      // Fetch credits & trailer
      fetchCredits(data.id);
      fetchTrailer(data.id);

      // Fetch recommendations
      if (isTv) {
        fetchTvRecommendations(data.id);
      } else {
        fetchMovieRecommendations(data.id, data.title || data.original_title);
      }
    } catch (err) {
      console.error("Details error:", err);
      setError(err?.message || "Unable to load details.");
    } finally {
      setLoading(false);
    }
  }

  async function fetchCredits(itemId) {
    try {
      setCastLoading(true);
      const endpoint = isTv ? `/api/tmdb/tv/${itemId}/credits` : `/api/tmdb/movie/${itemId}/credits`;
      const response = await fetch(`${API_URL}${endpoint}`);
      if (response.ok) {
        const data = await response.json();
        setCast((data?.cast || []).slice(0, 12));
      }
    } catch {
      setCast([]);
    } finally {
      setCastLoading(false);
    }
  }

  async function fetchTrailer(itemId) {
    try {
      setTrailerLoading(true);
      const endpoint = isTv ? `/api/tmdb/tv/${itemId}/videos` : `/api/tmdb/movie/${itemId}/videos`;
      const response = await fetch(`${API_URL}${endpoint}`);
      if (response.ok) {
        const data = await response.json();
        const videos = data?.results || [];
        const found =
          videos.find((v) => v.site === "YouTube" && v.type === "Trailer") ||
          videos.find((v) => v.site === "YouTube" && v.type === "Teaser") ||
          videos.find((v) => v.site === "YouTube");
        setTrailer(found || null);
      }
    } catch {
      setTrailer(null);
    } finally {
      setTrailerLoading(false);
    }
  }

  async function fetchTvRecommendations(itemId) {
    if (!itemId) return;
    try {
      setRecommendationsLoading(true);

      let genres = [];
      let minRating = 0;
      try {
        const saved = localStorage.getItem(PREFERENCES_KEY);
        if (saved) {
          const pref = JSON.parse(saved);
          if (Array.isArray(pref.genres)) genres = pref.genres;
          minRating = Number(pref.minRating || 0);
        }
      } catch {
        // ignore
      }

      const params = new URLSearchParams();
      params.set("limit", "12");
      if (genres.length) params.set("preferred_genres", genres.join(","));
      if (minRating > 0) params.set("min_rating", String(minRating));

      // Call CueNext Cosine Similarity TV recommendation endpoint
      const response = await fetch(`${API_URL}/api/recommendations/tv/${itemId}?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setRecommendations(data?.recommendations || []);
      } else {
        const tmdbRes = await fetch(`${API_URL}/api/tmdb/tv/${itemId}/recommendations?limit=12`);
        if (tmdbRes.ok) {
          const tmdbData = await tmdbRes.json();
          setRecommendations(tmdbData?.results || []);
        }
      }
    } catch {
      setRecommendations([]);
    } finally {
      setRecommendationsLoading(false);
    }
  }

  async function fetchMovieRecommendations(movieId, title) {
    if (!movieId && !title) return;
    try {
      setRecommendationsLoading(true);

      let genres = [];
      let minRating = 0;
      try {
        const saved = localStorage.getItem(PREFERENCES_KEY);
        if (saved) {
          const pref = JSON.parse(saved);
          if (Array.isArray(pref.genres)) genres = pref.genres;
          minRating = Number(pref.minRating || 0);
        }
      } catch {
        // ignore
      }

      const params = new URLSearchParams();
      params.set("limit", "12");
      if (genres.length) params.set("preferred_genres", genres.join(","));
      if (minRating > 0) params.set("min_rating", String(minRating));

      let fetched = false;

      // 1. Try Cosine Similarity by Movie ID
      if (movieId) {
        const resById = await fetch(`${API_URL}/api/recommendations/movie/${movieId}?${params.toString()}`);
        if (resById.ok) {
          const dataById = await resById.json();
          if (Array.isArray(dataById?.recommendations) && dataById.recommendations.length > 0) {
            setRecommendations(dataById.recommendations);
            fetched = true;
          }
        }
      }

      // 2. Try by Title
      if (!fetched && title) {
        const resByTitle = await fetch(
          `${API_URL}/api/recommendations/${encodeURIComponent(title)}?${params.toString()}`
        );
        if (resByTitle.ok) {
          const dataByTitle = await resByTitle.json();
          if (Array.isArray(dataByTitle?.recommendations) && dataByTitle.recommendations.length > 0) {
            setRecommendations(dataByTitle.recommendations);
            fetched = true;
          }
        }
      }

      // 3. Fallback to TMDB recommendations if needed
      if (!fetched && movieId) {
        const tmdbRes = await fetch(`${API_URL}/api/tmdb/movie/${movieId}/recommendations?limit=12`);
        if (tmdbRes.ok) {
          const tmdbData = await tmdbRes.json();
          setRecommendations(tmdbData?.results || []);
        }
      }
    } catch {
      setRecommendations([]);
    } finally {
      setRecommendationsLoading(false);
    }
  }

  function handleWatchlistToggle() {
    if (!item) return;
    if (watchlisted) {
      removeFromWatchlist(item.id);
      setWatchlisted(false);
    } else {
      addToWatchlist({
        ...item,
        media_type: isTv ? "tv" : "movie",
      });
      setWatchlisted(true);
    }
  }

  function handleRatingClick(stars) {
    if (!item?.id) return;
    const newRating = userRating === stars ? 0 : stars;
    saveRating(item.id, newRating);
    setUserRating(newRating > 0 ? newRating : null);
  }

  if (loading) {
    return (
      <div className="movie-details-page">
        <Navbar />
        <div className="details-loading-state">
          <div className="details-spinner" />
          <h2>Loading {isTv ? "TV show" : "movie"} details...</h2>
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="movie-details-page">
        <Navbar />
        <div className="details-error-state">
          <div className="error-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="36" height="36">
              <circle cx="12" cy="12" r="9" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <h2>Unable to find {isTv ? "show" : "movie"}</h2>
          <p>{error || "The requested title could not be loaded."}</p>
          <button type="button" onClick={() => navigate(isTv ? "/explore/tv-shows" : "/explore/movies")}>
            Back to {isTv ? "TV Shows" : "Movies"}
          </button>
        </div>
      </div>
    );
  }

  const title = item.title || item.name || "Untitled";
  const backdrop = item.backdrop || (item.backdrop_path ? `https://image.tmdb.org/t/p/original${item.backdrop_path}` : FALLBACK_BACKDROP);
  const poster = item.poster || (item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : FALLBACK_POSTER);
  const releaseDate = item.release_date || item.first_air_date;
  const year = item.year || (releaseDate ? releaseDate.slice(0, 4) : "");
  const rating = item.rating ?? item.vote_average;
  const genres = Array.isArray(item.genres)
    ? item.genres.map((g) => (typeof g === "string" ? g : g?.name)).filter(Boolean)
    : Array.isArray(item.genre)
    ? item.genre
    : [];

  return (
    <div className="movie-details-page">
      <Navbar />

      {/* Hero Backdrop Banner */}
      <section className="details-hero">
        <div
          className="details-hero-parallax-bg"
          style={{ backgroundImage: `url("${backdrop}")` }}
          aria-hidden="true"
        />
        <div className="details-hero-overlay" />

        <div className="details-hero-content">
          <div className="details-poster-box">
            <img
              src={poster}
              alt={title}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_POSTER;
              }}
            />
          </div>

          <div className="details-info-box">
            <div className="details-tag-row">
              {rating ? <span className="details-rating-badge">★ {Number(rating).toFixed(1)}</span> : null}
            </div>

            <h1 className="details-title">{title}</h1>

            <div className="details-metadata-row">
              {year && <span className="details-meta-item">{year}</span>}

              {isTv && (item.number_of_seasons || item.number_of_episodes) ? (
                <>
                  {item.number_of_seasons ? (
                    <>
                      <span className="meta-bullet">•</span>
                      <span className="details-meta-item">
                        {item.number_of_seasons} Season{item.number_of_seasons > 1 ? "s" : ""}
                      </span>
                    </>
                  ) : null}

                  {item.number_of_episodes ? (
                    <>
                      <span className="meta-bullet">•</span>
                      <span className="details-meta-item">
                        {item.number_of_episodes} Episode{item.number_of_episodes > 1 ? "s" : ""}
                      </span>
                    </>
                  ) : null}
                </>
              ) : null}

              {!isTv && item.runtime ? (
                <>
                  <span className="meta-bullet">•</span>
                  <span className="details-meta-item">
                    {Math.floor(item.runtime / 60)}h {item.runtime % 60}m
                  </span>
                </>
              ) : null}

              {genres.length > 0 && (
                <>
                  <span className="meta-bullet">•</span>
                  <span className="details-meta-item">{genres.slice(0, 3).join(" • ")}</span>
                </>
              )}

              <span className="details-quality-badge">4K ULTRA HD</span>
            </div>

            <p className="details-overview">{item.overview || "No overview is available for this title."}</p>

            <div className="details-actions">
              {trailer ? (
                <button type="button" className="details-play-btn" onClick={() => setTrailerOpen(true)}>
                  <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  <span>Watch Trailer</span>
                </button>
              ) : null}

              <button
                type="button"
                className={`details-watchlist-btn ${watchlisted ? "saved" : ""}`}
                onClick={handleWatchlistToggle}
              >
                {watchlisted ? (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="18" height="18">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>In My List</span>
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="18" height="18">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    <span>Add to My List</span>
                  </>
                )}
              </button>

              <div className="user-rating-box">
                <span className="rating-box-label">Your Rating:</span>
                <div className="stars-row">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={`star-${star}`}
                      type="button"
                      className={`star-btn ${userRating && userRating >= star ? "filled" : ""}`}
                      onClick={() => handleRatingClick(star)}
                      aria-label={`Rate ${star} stars`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trailer Modal */}
      {trailerOpen && trailer && (
        <div className="trailer-modal" onClick={() => setTrailerOpen(false)}>
          <div className="trailer-modal-content" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="close-trailer-btn" onClick={() => setTrailerOpen(false)}>
              ✕
            </button>
            <iframe
              title={trailer.name || "Trailer"}
              src={`https://www.youtube.com/embed/${trailer.key}?autoplay=1`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}

      {/* Main Details Body */}
      <main className="details-body">
        {/* TV Show Seasons & Episodes Section */}
        {isTv && item && (
          <TvSeasonsSection
            tvId={item.id}
            seasons={item.seasons}
            numberOfSeasons={item.number_of_seasons}
            numberOfEpisodes={item.number_of_episodes}
          />
        )}

        {/* Cast & Characters */}
        {cast.length > 0 && (
          <section className="details-section">
            <h2 className="section-title">Top Billed Cast</h2>
            <div className="cast-grid">
              {cast.map((person) => (
                <div key={`cast-${person.id}-${person.credit_id || person.name}`} className="cast-card">
                  <div className="cast-avatar">
                    <img
                      src={
                        person.profile_path
                          ? `https://image.tmdb.org/t/p/w185${person.profile_path}`
                          : "https://via.placeholder.com/185x275?text=Actor"
                      }
                      alt={person.name}
                      loading="lazy"
                    />
                  </div>
                  <strong className="cast-name">{person.name}</strong>
                  <span className="cast-role">{person.character || "Cast"}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CueNext Cosine Similarity Recommendations */}
        {recommendations.length > 0 && (
          <section className="details-section">
            <div className="recs-header">
              <span className="recs-tag">Similar titles</span>
              <h2 className="section-title">More Like This</h2>
            </div>

            <div className="recs-grid">
              {recommendations.map((rec) => {
                const recId = rec.tmdb_id || rec.id;
                const recTitle = rec.title || rec.name || "Untitled";
                const recPoster =
                  rec.poster ||
                  rec.image ||
                  (rec.poster_path ? `https://image.tmdb.org/t/p/w500${rec.poster_path}` : FALLBACK_POSTER);
                const recRating = rec.rating ?? rec.vote_average;
                const recYear = rec.year || (rec.release_date ? rec.release_date.slice(0, 4) : rec.first_air_date ? rec.first_air_date.slice(0, 4) : "");

                let matchPercentage = rec.match_percentage;
                if (!matchPercentage && rec.similarity) {
                  const s = Number(rec.similarity);
                  matchPercentage = Math.min(98, Math.max(52, Math.round(50 + Math.pow(s, 0.55) * 52)));
                } else if (!matchPercentage && rec.score) {
                  const sc = Number(rec.score);
                  matchPercentage = Math.min(98, Math.max(52, Math.round(50 + Math.pow(sc, 0.55) * 52)));
                }

                const genreArr = Array.isArray(rec.genres)
                  ? rec.genres.map((g) => (typeof g === "string" ? g : g?.name)).filter(Boolean)
                  : Array.isArray(rec.genre)
                  ? rec.genre
                  : [];
                const genreText = genreArr.slice(0, 2).join(" • ");

                return (
                  <div
                    key={`rec-${recId}`}
                    className="rec-card"
                    onClick={() => {
                      navigate(isTv ? `/tv/${recId}` : `/movie/${recId}`);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="rec-poster">
                      <img
                        src={recPoster}
                        alt={recTitle}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_POSTER;
                        }}
                      />
                      {recRating && <span className="rec-rating">★ {Number(recRating).toFixed(1)}</span>}
                    </div>

                    <div className="rec-card-details">
                      <div className="rec-title-header-row">
                        <h4 className="rec-card-title" title={recTitle}>{recTitle}</h4>
                        {matchPercentage ? (
                          <span className="rec-match-pill">{matchPercentage}% Match</span>
                        ) : null}
                      </div>

                      {(recYear || genreText) && (
                        <div className="rec-meta-sub-row">
                          {recYear && <span className="rec-meta-year">{recYear}</span>}
                          {recYear && genreText && <span className="rec-meta-dot">•</span>}
                          {genreText && <span className="rec-meta-genre">{genreText}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
