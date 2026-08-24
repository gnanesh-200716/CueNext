import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import MovieCard from "../components/MovieCard";
import MovieCardSkeleton from "../components/MovieCardSkeleton";
import { addToWatchlist, isInWatchlist, removeFromWatchlist } from "../utils/watchlist";
import "./Home.css";

const API_URL = "https://cinematch-backend-4e25.onrender.com";
const MOVIES_PER_ROW = 20;
const HERO_INTERVAL = 6000;
const FALLBACK_POSTER = "https://via.placeholder.com/500x750/0b0f15/e50914?text=CineMatch";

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
    overview: movie.overview || "Discover an unforgettable cinematic journey with CineMatch.",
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

  // Loading state for rows
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Hero carousel state
  const [heroMovies, setHeroMovies] = useState([]);
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroMovie, setHeroMovie] = useState(null);
  const heroTimerRef = useRef(null);

  // Content Rows
  const [recommendations, setRecommendations] = useState([]);
  const [trending, setTrending] = useState([]);
  const [top10Movies, setTop10Movies] = useState([]);
  const [popularMovies, setPopularMovies] = useState([]);
  const [popularTV, setPopularTV] = useState([]);
  const [topRatedMovies, setTopRatedMovies] = useState([]);
  const [nowPlayingMovies, setNowPlayingMovies] = useState([]);
  const [upcomingMovies, setUpcomingMovies] = useState([]);
  const [actionMovies, setActionMovies] = useState([]);
  const [sciFiMovies, setSciFiMovies] = useState([]);

  // Watchlist state for active hero
  const [heroWatchlisted, setHeroWatchlisted] = useState(false);

  useEffect(() => {
    loadHomeContent();
    return () => {
      if (heroTimerRef.current) clearInterval(heroTimerRef.current);
    };
  }, []);

  // Hero auto-rotation
  useEffect(() => {
    if (heroMovies.length <= 1) return;
    if (heroTimerRef.current) clearInterval(heroTimerRef.current);

    heroTimerRef.current = setInterval(() => {
      setHeroIndex((curr) => (curr + 1) % heroMovies.length);
    }, HERO_INTERVAL);

    return () => {
      if (heroTimerRef.current) clearInterval(heroTimerRef.current);
    };
  }, [heroMovies.length]);

  // Update active hero item
  useEffect(() => {
    if (!heroMovies.length) return;
    const current = heroMovies[heroIndex];
    if (!current) return;

    setHeroMovie(current);
    setHeroWatchlisted(isInWatchlist(current.id));
  }, [heroIndex, heroMovies]);

  async function loadHomeContent() {
    try {
      setLoading(true);
      setError("");

      const usedIds = new Set();

      // Parallel fetch of core home sections
      const [
        trendingRes,
        popularRes,
        topRatedRes,
        nowPlayingRes,
        upcomingRes,
        tvRes,
        actionRes,
        sciFiRes,
      ] = await Promise.allSettled([
        fetch(`${API_URL}/api/tmdb/trending?page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_URL}/api/tmdb/popular?page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_URL}/api/tmdb/top-rated?page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_URL}/api/tmdb/now-playing?page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_URL}/api/tmdb/upcoming?page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_URL}/api/tmdb/tv/popular?page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_URL}/api/tmdb/discover?genre=Action&page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_URL}/api/tmdb/discover?genre=Sci-Fi&page=1&limit=20`).then((r) => (r.ok ? r.json() : null)),
      ]);

      const trendingItems = trendingRes.status === "fulfilled" && trendingRes.value ? extractItems(trendingRes.value) : [];
      const popularItems = popularRes.status === "fulfilled" && popularRes.value ? extractItems(popularRes.value) : [];
      const topRatedItems = topRatedRes.status === "fulfilled" && topRatedRes.value ? extractItems(topRatedRes.value) : [];
      const nowPlayingItems = nowPlayingRes.status === "fulfilled" && nowPlayingRes.value ? extractItems(nowPlayingRes.value) : [];
      const upcomingItems = upcomingRes.status === "fulfilled" && upcomingRes.value ? extractItems(upcomingRes.value) : [];
      const tvItems = tvRes.status === "fulfilled" && tvRes.value ? extractItems(tvRes.value) : [];
      const actionItems = actionRes.status === "fulfilled" && actionRes.value ? extractItems(actionRes.value) : [];
      const sciFiItems = sciFiRes.status === "fulfilled" && sciFiRes.value ? extractItems(sciFiRes.value) : [];

      // Hero selection: high-res backdrop items from trending & popular
      const heroCandidates = [...trendingItems, ...popularItems]
        .filter((item) => item.backdrop_path || item.backdrop)
        .map(normalizeHeroMovie)
        .filter(Boolean)
        .slice(0, 8);

      if (heroCandidates.length > 0) {
        setHeroMovies(heroCandidates);
        setHeroMovie(heroCandidates[0]);
        setHeroWatchlisted(isInWatchlist(heroCandidates[0].id));
      }

      setTrending(trendingItems);
      setTop10Movies(trendingItems.slice(0, 10));
      setPopularMovies(popularItems);
      setTopRatedMovies(topRatedItems);
      setNowPlayingMovies(nowPlayingItems);
      setUpcomingMovies(upcomingItems);
      setPopularTV(tvItems.map((item) => ({ ...item, media_type: "tv" })));
      setActionMovies(actionItems);
      setSciFiMovies(sciFiItems);

      // AI Recommendations: If user has preferred genres in localStorage, fetch customized AI recs
      try {
        const savedPrefs = localStorage.getItem("cinematch_preferences");
        let prefGenres = "";
        if (savedPrefs) {
          const parsed = JSON.parse(savedPrefs);
          if (Array.isArray(parsed?.genres) && parsed.genres.length > 0) {
            prefGenres = parsed.genres.slice(0, 3).join(",");
          }
        }

        const seedId = trendingItems[0]?.id || 27205; // Inception fallback
        const recUrl = `${API_URL}/api/recommendations/movie/${seedId}?limit=15${
          prefGenres ? `&preferred_genres=${encodeURIComponent(prefGenres)}` : ""
        }`;
        const recRes = await fetch(recUrl);
        if (recRes.ok) {
          const recData = await recRes.json();
          const recList = extractItems(recData);
          setRecommendations(recList);
        }
      } catch (recErr) {
        console.warn("[CineMatch] Recommender init:", recErr);
      }
    } catch (err) {
      console.error("[CineMatch] Failed to load home content:", err);
      setError("Unable to load movie rows. Please ensure backend is running.");
    } finally {
      setLoading(false);
    }
  }

  function handleHeroWatchlistToggle() {
    if (!heroMovie) return;
    if (heroWatchlisted) {
      removeFromWatchlist(heroMovie.id);
      setHeroWatchlisted(false);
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
    }
  }

  return (
    <div className="cm-home-page">
      <Navbar />

      {/* Cinematic Hero Spotlight */}
      <section className="cm-hero" aria-label="Featured movie banner">
        {heroMovie?.backdrop ? (
          <div
            className="cm-hero-backdrop"
            style={{ backgroundImage: `url(${heroMovie.backdrop})` }}
          />
        ) : (
          <div className="cm-hero-backdrop fallback" />
        )}

        <div className="cm-hero-overlay-horizontal" />
        <div className="cm-hero-overlay-vertical" />

        <div className="cm-hero-content">
          <div className="cm-hero-badge-row">
            <span className="cm-hero-spotlight-tag">FEATURED SPOTLIGHT</span>
            {heroMovie?.rating && (
              <span className="cm-hero-rating">★ {Number(heroMovie.rating).toFixed(1)}</span>
            )}
            <span className="cm-hero-quality-tag">4K ULTRA HD</span>
          </div>

          <h1 className="cm-hero-title">{heroMovie?.title || "Discover Endless Cinema"}</h1>

          <div className="cm-hero-meta">
            {heroMovie?.year && <span className="cm-hero-year">{heroMovie.year}</span>}
            {heroMovie?.genres && heroMovie.genres.length > 0 && (
              <span className="cm-hero-genres">{heroMovie.genres.slice(0, 3).join(" • ")}</span>
            )}
          </div>

          <p className="cm-hero-overview">{heroMovie?.overview}</p>

          <div className="cm-hero-actions">
            <button
              type="button"
              className="cm-hero-btn primary"
              onClick={() =>
                navigate(
                  heroMovie?.media_type === "tv" ? `/tv/${heroMovie.id}` : `/movie/${heroMovie.id}`
                )
              }
            >
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              <span>Explore Details</span>
            </button>

            <button
              type="button"
              className={`cm-hero-btn secondary ${heroWatchlisted ? "active" : ""}`}
              onClick={handleHeroWatchlistToggle}
            >
              {heroWatchlisted ? (
                <>
                  <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                  </svg>
                  <span>In My List</span>
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="20" height="20">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  <span>Add to My List</span>
                </>
              )}
            </button>
          </div>

          {/* Hero Carousel Indicators */}
          {heroMovies.length > 1 && (
            <div className="cm-hero-dots" aria-label="Featured slides">
              {heroMovies.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  className={`cm-hero-dot ${idx === heroIndex ? "active" : ""}`}
                  onClick={() => setHeroIndex(idx)}
                  aria-label={`Slide to ${item.title}`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Content Rows Container */}
      <main className="cm-home-main">
        {error && (
          <div className="cm-home-error-banner">
            <span>{error}</span>
            <button type="button" onClick={loadHomeContent}>
              Retry
            </button>
          </div>
        )}

        {/* 1. RECOMMENDED FOR YOU (AI / ML) */}
        {(recommendations.length > 0 || loading) && (
          <MovieCarouselSection
            eyebrow="TAILORED FOR YOUR TASTE"
            title="Recommended For You"
            items={recommendations}
            loading={loading}
            viewAllLink="/recommendations"
            showMatchScore
          />
        )}

        {/* 2. TOP 10 TODAY (NUMERAL BADGES) */}
        {(top10Movies.length > 0 || loading) && (
          <Top10Section items={top10Movies} loading={loading} />
        )}

        {/* 3. TRENDING NOW */}
        {(trending.length > 0 || loading) && (
          <MovieCarouselSection
            eyebrow="WHAT EVERYONE IS WATCHING"
            title="Trending Now"
            items={trending}
            loading={loading}
            viewAllLink="/explore/movies"
          />
        )}

        {/* 4. POPULAR TV SERIES */}
        {(popularTV.length > 0 || loading) && (
          <MovieCarouselSection
            eyebrow="BINGE-WORTHY TELEVISION"
            title="Popular TV Shows"
            items={popularTV}
            loading={loading}
            viewAllLink="/explore/tv-shows"
          />
        )}

        {/* 5. TOP RATED FILMS */}
        {(topRatedMovies.length > 0 || loading) && (
          <MovieCarouselSection
            eyebrow="CRITICALLY ACCLAIMED"
            title="Top Rated Movies"
            items={topRatedMovies}
            loading={loading}
            viewAllLink="/explore/movies"
          />
        )}

        {/* 6. NOW PLAYING IN THEATERS */}
        {(nowPlayingMovies.length > 0 || loading) && (
          <MovieCarouselSection
            eyebrow="NEW RELEASES"
            title="Now Playing in Theaters"
            items={nowPlayingMovies}
            loading={loading}
            viewAllLink="/explore/movies"
          />
        )}

        {/* 7. UPCOMING BLOCKBUSTERS */}
        {(upcomingMovies.length > 0 || loading) && (
          <MovieCarouselSection
            eyebrow="COMING SOON"
            title="Upcoming Blockbusters"
            items={upcomingMovies}
            loading={loading}
            viewAllLink="/explore/movies"
          />
        )}

        {/* 8. GENRE: ACTION */}
        {(actionMovies.length > 0 || loading) && (
          <MovieCarouselSection
            eyebrow="HIGH-OCTANE THRILLS"
            title="Top Action Movies"
            items={actionMovies}
            loading={loading}
            viewAllLink="/explore/movies?genre=Action"
          />
        )}

        {/* 9. GENRE: SCI-FI */}
        {(sciFiMovies.length > 0 || loading) && (
          <MovieCarouselSection
            eyebrow="SPECULATIVE FICTION"
            title="Top Sci-Fi & Speculative"
            items={sciFiMovies}
            loading={loading}
            viewAllLink="/explore/movies?genre=Sci-Fi"
          />
        )}

        {/* Promo Callout Banner */}
        <section className="cm-promo-banner">
          <div className="cm-promo-content">
            <span className="cm-promo-tag">UNLIMITED DISCOVERY</span>
            <h2>Millions of movies & series.<br />Powered by intelligent AI matching.</h2>
            <p>Find your next obsession with personalized recommendations and curated collections.</p>
            <div className="cm-promo-buttons">
              <Link to="/explore/movies" className="cm-promo-btn primary">
                Explore All Movies
              </Link>
              <Link to="/explore/tv-shows" className="cm-promo-btn secondary">
                Explore TV Series
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Modern CineMatch Footer */}
      <footer className="cm-footer">
        <div className="cm-footer-inner">
          <div className="cm-footer-brand">
            <div className="cm-footer-logo">
              <div className="cm-logo-icon">
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              </div>
              <span className="cm-logo-text">
                <span className="logo-cine">CINE</span>
                <span className="logo-match">MATCH</span>
              </span>
            </div>
            <p>The next-generation cinematic discovery and AI recommendation platform.</p>
          </div>

          <div className="cm-footer-nav">
            <Link to="/home">Home</Link>
            <Link to="/explore/movies">Discover</Link>
            <Link to="/explore/tv-shows">TV Shows</Link>
            <Link to="/recommendations">AI Recommendations</Link>
            <Link to="/my-list">My List</Link>
            <Link to="/profile">Profile</Link>
          </div>

          <div className="cm-footer-bottom">
            <span>Powered by TMDB API & CineMatch ML Recommendation Engine</span>
            <span>© 2026 CineMatch. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* =========================================================
   STANDARD CAROUSEL SECTION COMPONENT
   ========================================================= */
function MovieCarouselSection({
  eyebrow,
  title,
  items,
  loading = false,
  viewAllLink,
  showMatchScore = false,
}) {
  const rowRef = useRef(null);

  const scrollLeft = () => {
    if (rowRef.current) rowRef.current.scrollBy({ left: -480, behavior: "smooth" });
  };

  const scrollRight = () => {
    if (rowRef.current) rowRef.current.scrollBy({ left: 480, behavior: "smooth" });
  };

  return (
    <section className="cm-row-section">
      <div className="cm-row-header">
        <div>
          {eyebrow && <span className="cm-row-eyebrow">{eyebrow}</span>}
          <h2 className="cm-row-title">{title}</h2>
        </div>

        <div className="cm-row-controls">
          {viewAllLink && (
            <Link to={viewAllLink} className="cm-row-view-all">
              <span>View All</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="14" height="14">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </Link>
          )}

          <div className="cm-scroll-btns">
            <button type="button" className="cm-scroll-btn" onClick={scrollLeft} aria-label="Scroll left">
              ‹
            </button>
            <button type="button" className="cm-scroll-btn" onClick={scrollRight} aria-label="Scroll right">
              ›
            </button>
          </div>
        </div>
      </div>

      <div className="cm-carousel-container" ref={rowRef}>
        {loading ? (
          <MovieCardSkeleton count={6} />
        ) : (
          items.map((movie) => (
            <div key={`card-${movie.id}`} className="cm-carousel-item">
              <MovieCard movie={movie} showMatchScore={showMatchScore} />
            </div>
          ))
        )}
      </div>
    </section>
  );
}

/* =========================================================
   TOP 10 NUMERAL SECTION
   ========================================================= */
function Top10Section({ items, loading = false }) {
  const navigate = useNavigate();
  const rowRef = useRef(null);

  const scrollLeft = () => {
    if (rowRef.current) rowRef.current.scrollBy({ left: -450, behavior: "smooth" });
  };

  const scrollRight = () => {
    if (rowRef.current) rowRef.current.scrollBy({ left: 450, behavior: "smooth" });
  };

  return (
    <section className="cm-row-section cm-top10-section">
      <div className="cm-row-header">
        <div>
          <span className="cm-row-eyebrow">RANKED TODAY</span>
          <h2 className="cm-row-title">Top 10 Movies Today</h2>
        </div>

        <div className="cm-scroll-btns">
          <button type="button" className="cm-scroll-btn" onClick={scrollLeft} aria-label="Scroll left">
            ‹
          </button>
          <button type="button" className="cm-scroll-btn" onClick={scrollRight} aria-label="Scroll right">
            ›
          </button>
        </div>
      </div>

      <div className="cm-carousel-container cm-top10-carousel" ref={rowRef}>
        {loading ? (
          <MovieCardSkeleton count={6} />
        ) : (
          items.map((item, index) => {
            const rank = index + 1;
            const poster =
              item.poster ||
              (item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : FALLBACK_POSTER);
            const title = item.title || item.name || "Untitled";
            const rating = item.rating ?? item.vote_average;

            return (
              <div
                key={`top10-${item.id}-${rank}`}
                className="cm-top10-card"
                onClick={() => navigate(`/movie/${item.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") navigate(`/movie/${item.id}`);
                }}
              >
                <div className="cm-top10-rank">
                  <span className="cm-top10-numeral">{rank}</span>
                </div>

                <div className="cm-top10-poster">
                  <img
                    src={poster}
                    alt={title}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_POSTER;
                    }}
                  />
                  {rating && (
                    <span className="cm-top10-rating">★ {Number(rating).toFixed(1)}</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
