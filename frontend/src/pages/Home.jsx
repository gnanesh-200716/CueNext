import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import MovieCard from "../components/MovieCard";
import MovieCardSkeleton from "../components/MovieCardSkeleton";
import QuickViewModal from "../components/QuickViewModal";
import MediaShowcase from "../components/MediaShowcase";
import ScrollReveal from "../components/motion/ScrollReveal";
import { API_URL } from "../config/api";
import { useToast } from "../context/ToastContext";
import { addToWatchlist, isInWatchlist, removeFromWatchlist } from "../utils/watchlist";
import "./Home.css";

const HERO_INTERVAL = 7000;
const FALLBACK_POSTER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='500' height='750' viewBox='0 0 500 750'%3E%3Crect width='500' height='750' fill='%23121216'/%3E%3Cpath d='M225 335L295 375L225 415V335Z' fill='%23E5B85C' fill-opacity='0.4'/%3E%3C/svg%3E";

const GENRE_NAMES = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
  10759: "Action & Adventure",
  10762: "Kids",
  10763: "News",
  10764: "Reality",
  10765: "Sci-Fi & Fantasy",
  10766: "Soap",
  10767: "Talk",
  10768: "War & Politics",
};

const QUICK_GENRES = [
  "Action",
  "Sci-Fi",
  "Drama",
  "Thriller",
  "Crime",
  "Comedy",
  "Horror",
  "Romance",
  "Animation",
  "Mystery",
];

function extractItems(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.results?.results)) return data.results.results;
  return [];
}

function getHeroGenres(movie) {
  if (Array.isArray(movie?.genres) && movie.genres.length > 0) {
    return movie.genres.map((g) => (typeof g === "string" ? g : g?.name)).filter(Boolean);
  }
  if (Array.isArray(movie?.genre_ids)) {
    return movie.genre_ids.map((id) => GENRE_NAMES[id]).filter(Boolean);
  }
  if (Array.isArray(movie?.genre)) {
    return movie.genre.map((g) => (typeof g === "string" ? g : g?.name)).filter(Boolean);
  }
  return [];
}

function normalizeHeroMovie(movie) {
  if (!movie) return null;
  const releaseDate = movie.release_date || movie.first_air_date || "";
  const year = movie.year || (releaseDate ? Number(releaseDate.slice(0, 4)) : null);

  return {
    ...movie,
    id: movie.id,
    title: movie.title || movie.name || "Untitled",
    overview: movie.overview || "",
    year,
    genres: getHeroGenres(movie),
    rating: movie.rating ?? movie.vote_average ?? null,
    poster: movie.poster || (movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : null),
    backdrop: movie.backdrop || (movie.backdrop_path ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}` : null),
    media_type: movie.media_type || "movie",
  };
}

export default function Home() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [heroMovies, setHeroMovies] = useState([]);
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const heroTimerRef = useRef(null);

  const [previewState, setPreviewState] = useState({ item: null, autoPlay: false });

  const [recommendations, setRecommendations] = useState([]);
  const [trending, setTrending] = useState([]);
  const [top10Movies, setTop10Movies] = useState([]);
  const [popularTV, setPopularTV] = useState([]);
  const [topRatedMovies, setTopRatedMovies] = useState([]);
  const [nowPlayingMovies, setNowPlayingMovies] = useState([]);
  const [upcomingMovies, setUpcomingMovies] = useState([]);

  const [heroWatchlisted, setHeroWatchlisted] = useState(false);

  const heroMovie = heroMovies[heroIndex] || null;

  useEffect(() => {
    loadHomeContent();
    return () => {
      if (heroTimerRef.current) clearInterval(heroTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (heroMovies.length <= 1 || heroPaused || previewState.item) return;
    if (heroTimerRef.current) clearInterval(heroTimerRef.current);

    heroTimerRef.current = setInterval(() => {
      setHeroIndex((curr) => (curr + 1) % heroMovies.length);
    }, HERO_INTERVAL);

    return () => {
      if (heroTimerRef.current) clearInterval(heroTimerRef.current);
    };
  }, [heroMovies.length, heroPaused, heroIndex, previewState.item]);

  useEffect(() => {
    if (heroMovies.length <= 1) return;
    const onKey = (e) => {
      if (previewState.item) return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      if (e.key === "ArrowLeft" && window.scrollY < 320) {
        setHeroIndex((curr) => (curr - 1 + heroMovies.length) % heroMovies.length);
      } else if (e.key === "ArrowRight" && window.scrollY < 320) {
        setHeroIndex((curr) => (curr + 1) % heroMovies.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [heroMovies.length, previewState.item]);

  useEffect(() => {
    if (!heroMovie) return;
    setHeroWatchlisted(isInWatchlist(heroMovie.id));
  }, [heroMovie]);

  async function loadHomeContent() {
    try {
      setLoading(true);
      setError("");

      const [
        trendingRes,
        popularRes,
        topRatedRes,
        nowPlayingRes,
        upcomingRes,
        tvRes,
      ] = await Promise.allSettled([
        fetch(`${API_URL}/api/tmdb/trending?page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_URL}/api/tmdb/popular?page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_URL}/api/tmdb/top-rated?page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_URL}/api/tmdb/now-playing?page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_URL}/api/tmdb/upcoming?page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_URL}/api/tmdb/tv/popular?page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
      ]);

      const trendingItems = trendingRes.status === "fulfilled" && trendingRes.value ? extractItems(trendingRes.value) : [];
      const popularItems = popularRes.status === "fulfilled" && popularRes.value ? extractItems(popularRes.value) : [];
      const topRatedItems = topRatedRes.status === "fulfilled" && topRatedRes.value ? extractItems(topRatedRes.value) : [];
      const nowPlayingItems = nowPlayingRes.status === "fulfilled" && nowPlayingRes.value ? extractItems(nowPlayingRes.value) : [];
      const upcomingItems = upcomingRes.status === "fulfilled" && upcomingRes.value ? extractItems(upcomingRes.value) : [];
      const tvItems = tvRes.status === "fulfilled" && tvRes.value ? extractItems(tvRes.value) : [];

      const seen = new Set();
      const heroCandidates = [...trendingItems, ...popularItems]
        .filter((item) => {
          if (!item || seen.has(item.id)) return false;
          if (!(item.backdrop_path || item.backdrop)) return false;
          seen.add(item.id);
          return true;
        })
        .map(normalizeHeroMovie)
        .filter(Boolean)
        .slice(0, 5);

      if (heroCandidates.length > 0) {
        setHeroMovies(heroCandidates);
        setHeroWatchlisted(isInWatchlist(heroCandidates[0].id));
      }

      setTrending(trendingItems);
      setTop10Movies(trendingItems.slice(0, 10));
      setTopRatedMovies(topRatedItems);
      setNowPlayingMovies(nowPlayingItems);
      setUpcomingMovies(upcomingItems);
      setPopularTV(tvItems.map((item) => ({ ...item, media_type: "tv" })));

      try {
        const savedPrefs = localStorage.getItem("cuenext_preferences");
        let prefGenres = "";
        if (savedPrefs) {
          const parsed = JSON.parse(savedPrefs);
          if (Array.isArray(parsed?.genres) && parsed.genres.length > 0) {
            prefGenres = parsed.genres.slice(0, 3).join(",");
          }
        }

        const seedId = trendingItems[0]?.id || 27205;
        const recUrl = `${API_URL}/api/recommendations/movie/${seedId}?limit=15${
          prefGenres ? `&preferred_genres=${encodeURIComponent(prefGenres)}` : ""
        }`;
        const recRes = await fetch(recUrl);
        if (recRes.ok) {
          const recData = await recRes.json();
          setRecommendations(extractItems(recData));
        }
      } catch (recErr) {
        console.warn("[CueNext] Recommender init:", recErr);
      }
    } catch (err) {
      console.error("[CueNext] Failed to load home content:", err);
      setError("Unable to load titles right now. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleHeroWatchlistToggle() {
    if (!heroMovie) return;
    if (heroWatchlisted) {
      removeFromWatchlist(heroMovie.id);
      setHeroWatchlisted(false);
      showToast(`Removed "${heroMovie.title}" from My List`);
    } else {
      addToWatchlist({
        id: heroMovie.id,
        title: heroMovie.title,
        poster: heroMovie.poster,
        rating: heroMovie.rating,
        year: heroMovie.year,
        media_type: heroMovie.media_type || "movie",
      });
      setHeroWatchlisted(true);
      showToast(`Added "${heroMovie.title}" to My List`, {
        type: "success",
        actionLabel: "View list",
        onAction: () => navigate("/my-list"),
      });
    }
  }

  function openPreview(item, autoPlay = false) {
    setPreviewState({ item, autoPlay });
  }

  return (
    <div className="cm-home-page">
      <Navbar />

      {/* Clean Full-Bleed Hero Stage */}
      <section
        className="cm-hero"
        aria-label="Featured title"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
      >
        <div className="cm-hero-stage">
          {heroMovies.length > 0 ? (
            heroMovies.map((item, idx) => (
              <div
                key={`hero-bg-${item.id}`}
                className={`cm-hero-backdrop ${idx === heroIndex ? "active" : ""}`}
                style={{ backgroundImage: `url(${item.backdrop})` }}
                aria-hidden="true"
              />
            ))
          ) : (
            <div className="cm-hero-backdrop fallback active" aria-hidden="true" />
          )}
        </div>

        <div className="cm-hero-scrim-left" aria-hidden="true" />
        <div className="cm-hero-scrim-bottom" aria-hidden="true" />

        <div className="cm-hero-inner">
          <div className="cm-hero-content" key={heroMovie?.id || "empty"}>
            {heroMovie && (
              <div className="cm-hero-meta-top tabular-nums">
                {heroMovie.year && <span>{heroMovie.year}</span>}
                {heroMovie.genres?.length > 0 && (
                  <span>{heroMovie.genres.slice(0, 2).join(", ")}</span>
                )}
                {heroMovie.rating ? (
                  <span className="cm-hero-meta-rating">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="13" height="13" aria-hidden="true">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    {Number(heroMovie.rating).toFixed(1)}
                  </span>
                ) : null}
              </div>
            )}

            <h1 className="cm-hero-title">
              {heroMovie?.title || "CueNext"}
            </h1>

            {heroMovie?.overview && (
              <p className="cm-hero-overview">{heroMovie.overview}</p>
            )}

            <div className="cm-hero-actions">
              <button
                type="button"
                className="cm-hero-btn primary"
                onClick={() => heroMovie && openPreview(heroMovie, true)}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
                <span>Watch trailer</span>
              </button>

              <button
                type="button"
                className="cm-hero-btn secondary"
                onClick={() =>
                  heroMovie &&
                  navigate(
                    heroMovie.media_type === "tv"
                      ? `/tv/${heroMovie.id}`
                      : `/movie/${heroMovie.id}`
                  )
                }
              >
                Details
              </button>

              <button
                type="button"
                className={`cm-hero-btn icon-only ${heroWatchlisted ? "active" : ""}`}
                onClick={handleHeroWatchlistToggle}
                aria-label={heroWatchlisted ? "Remove from My List" : "Add to My List"}
                title={heroWatchlisted ? "In My List" : "Add to My List"}
              >
                {heroWatchlisted ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" width="18" height="18" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="18" height="18" aria-hidden="true">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {heroMovies.length > 1 && (
            <div className="cm-hero-indicators" role="tablist" aria-label="Featured slides">
              {heroMovies.map((item, idx) => {
                const active = idx === heroIndex;
                return (
                  <button
                    key={`ind-${item.id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Show ${item.title}`}
                    className={`cm-hero-bar ${active ? "active" : ""} ${heroPaused && active ? "paused" : ""}`}
                    onClick={() => setHeroIndex(idx)}
                  >
                    <span className="cm-hero-bar-fill" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <main className="cm-home-main">
        {error && (
          <div className="cm-home-error-banner">
            <span>{error}</span>
            <button type="button" onClick={loadHomeContent}>
              Retry
            </button>
          </div>
        )}

        {/* Genre Quick Filter */}
        <section className="cm-genre-strip-section" aria-label="Browse by genre">
          <div className="cm-genre-strip no-scrollbar">
            {QUICK_GENRES.map((genre) => (
              <Link
                key={genre}
                to={`/explore/movies?genre=${encodeURIComponent(genre)}`}
                className="cm-genre-pill"
              >
                {genre}
              </Link>
            ))}
          </div>
        </section>

        {(recommendations.length > 0 || loading) && (
          <MovieCarouselSection
            title="Recommended for you"
            items={recommendations}
            loading={loading}
            viewAllLink="/recommendations"
            showMatchScore
            onPreview={(item) => openPreview(item, false)}
          />
        )}

        {(nowPlayingMovies.length > 0 || loading) && (
          <MovieCarouselSection
            title="In theaters"
            items={nowPlayingMovies}
            loading={loading}
            viewAllLink="/explore/movies"
            variant="landscape"
            onPreview={(item) => openPreview(item, false)}
          />
        )}

        {(top10Movies.length > 0 || loading) && (
          <Top10Section items={top10Movies} loading={loading} />
        )}

        {(trending.length > 0 || loading) && (
          <MovieCarouselSection
            title="Trending now"
            items={trending}
            loading={loading}
            viewAllLink="/explore/movies"
            onPreview={(item) => openPreview(item, false)}
          />
        )}

        {(popularTV.length > 0 || loading) && (
          <MovieCarouselSection
            title="Popular series"
            items={popularTV}
            loading={loading}
            viewAllLink="/explore/tv-shows"
            onPreview={(item) => openPreview(item, false)}
          />
        )}

        {(topRatedMovies.length > 0 || loading) && (
          <MovieCarouselSection
            title="Top rated"
            items={topRatedMovies}
            loading={loading}
            viewAllLink="/explore/movies"
            variant="landscape"
            onPreview={(item) => openPreview(item, false)}
          />
        )}

        {upcomingMovies.length > 0 && (
          <ScrollReveal variant="fade-up">
            <MediaShowcase
              title="Coming soon"
              items={upcomingMovies}
              onPlayTrailer={(item) => openPreview(item, true)}
            />
          </ScrollReveal>
        )}
      </main>

      <footer className="cm-footer">
        <div className="cm-footer-inner">
          <div className="cm-footer-top">
            <div className="cm-footer-brand">
              <Link to="/home" className="cm-logo">
                <svg className="cm-logo-mark" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                  <path d="M5 4.2c0-.9.98-1.46 1.76-.99l13.2 7.8c.76.45.76 1.53 0 1.98l-13.2 7.8C5.98 21.26 5 20.7 5 19.8V4.2z" />
                </svg>
                <span className="cm-logo-text">
                  <span className="logo-cue">Cue</span>
                  <span className="logo-next">Next</span>
                </span>
              </Link>
              <p>Film and series discovery with content-based recommendations.</p>
            </div>

            <div className="cm-footer-columns">
              <div className="cm-footer-col">
                <h3>Browse</h3>
                <Link to="/home">Home</Link>
                <Link to="/explore/movies">Movies</Link>
                <Link to="/explore/tv-shows">Series</Link>
                <Link to="/recommendations">For You</Link>
              </div>
              <div className="cm-footer-col">
                <h3>Library</h3>
                <Link to="/my-list">My List</Link>
                <Link to="/search">Search</Link>
                <Link to="/profile">Profile</Link>
              </div>
            </div>
          </div>

          <div className="cm-footer-bottom">
            <span>Metadata by TMDB</span>
            <span>CueNext</span>
          </div>
        </div>
      </footer>

      {previewState.item && (
        <QuickViewModal
          item={previewState.item}
          autoPlayTrailer={previewState.autoPlay}
          onClose={() => setPreviewState({ item: null, autoPlay: false })}
        />
      )}
    </div>
  );
}

function MovieCarouselSection({
  title,
  items,
  loading = false,
  viewAllLink,
  showMatchScore = false,
  variant = "poster",
  onPreview,
}) {
  const rowRef = useRef(null);
  const isWide = variant === "landscape";

  const scrollLeft = () => {
    if (rowRef.current)
      rowRef.current.scrollBy({
        left: -Math.max(480, rowRef.current.clientWidth * 0.78),
        behavior: "smooth",
      });
  };

  const scrollRight = () => {
    if (rowRef.current)
      rowRef.current.scrollBy({
        left: Math.max(480, rowRef.current.clientWidth * 0.78),
        behavior: "smooth",
      });
  };

  return (
    <ScrollReveal className="cm-row-section" stagger as="section">
      <div className="cm-row-header">
        <h2 className="cm-row-title">{title}</h2>

        {viewAllLink && (
          <Link to={viewAllLink} className="cm-row-view-all">
            <span>See all</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="14" height="14" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </Link>
        )}
      </div>

      <div className="cm-carousel-wrap">
        <button
          type="button"
          className="cm-paddle left"
          onClick={scrollLeft}
          aria-label={`Scroll ${title} left`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" width="22" height="22">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div className="cm-carousel-container no-scrollbar" ref={rowRef}>
          {loading ? (
            <MovieCardSkeleton count={isWide ? 5 : 8} variant={variant} />
          ) : (
            items.map((movie) => (
              <div
                key={`card-${movie.id}`}
                className={isWide ? "cm-carousel-item-wide" : "cm-carousel-item"}
              >
                <MovieCard
                  movie={movie}
                  showMatchScore={showMatchScore}
                  variant={variant}
                  onPreview={onPreview}
                />
              </div>
            ))
          )}
        </div>

        <button
          type="button"
          className="cm-paddle right"
          onClick={scrollRight}
          aria-label={`Scroll ${title} right`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" width="22" height="22">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </ScrollReveal>
  );
}

function Top10Section({ items, loading = false }) {
  const navigate = useNavigate();
  const rowRef = useRef(null);

  const scrollLeft = () => {
    if (rowRef.current)
      rowRef.current.scrollBy({
        left: -Math.max(480, rowRef.current.clientWidth * 0.78),
        behavior: "smooth",
      });
  };

  const scrollRight = () => {
    if (rowRef.current)
      rowRef.current.scrollBy({
        left: Math.max(480, rowRef.current.clientWidth * 0.78),
        behavior: "smooth",
      });
  };

  return (
    <ScrollReveal className="cm-row-section cm-top10-section" stagger as="section">
      <div className="cm-row-header">
        <h2 className="cm-row-title">Top 10 today</h2>
      </div>

      <div className="cm-carousel-wrap">
        <button
          type="button"
          className="cm-paddle left"
          onClick={scrollLeft}
          aria-label="Scroll Top 10 left"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" width="22" height="22">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div className="cm-carousel-container cm-top10-carousel no-scrollbar" ref={rowRef}>
          {loading ? (
            <MovieCardSkeleton count={6} />
          ) : (
            items.map((item, index) => {
              const rank = index + 1;
              const poster =
                item.poster ||
                (item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : FALLBACK_POSTER);
              const title = item.title || item.name || "Untitled";

              return (
                <div
                  key={`top10-${item.id}-${rank}`}
                  className="cm-top10-card"
                  onClick={() => navigate(`/movie/${item.id}`)}
                  role="button"
                  tabIndex={0}
                  aria-label={`#${rank} ${title}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/movie/${item.id}`);
                    }
                  }}
                >
                  <span className="cm-top10-numeral tabular-nums" aria-hidden="true">
                    {rank}
                  </span>

                  <div className="cm-top10-poster">
                    <img
                      src={poster}
                      alt={title}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_POSTER;
                      }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <button
          type="button"
          className="cm-paddle right"
          onClick={scrollRight}
          aria-label="Scroll Top 10 right"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" width="22" height="22">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </ScrollReveal>
  );
}
