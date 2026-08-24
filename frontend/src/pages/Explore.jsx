import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import MovieCard from "../components/MovieCard";
import MovieCardSkeleton from "../components/MovieCardSkeleton";
import "./Explore.css";

const API_URL = "https://cinematch-backend-4e25.onrender.com";
const MOVIES_PER_PAGE = 40;

const MOVIE_GENRES = [
  { label: "All", value: "All" },
  { label: "Action", value: "Action" },
  { label: "Adventure", value: "Adventure" },
  { label: "Animation", value: "Animation" },
  { label: "Comedy", value: "Comedy" },
  { label: "Crime", value: "Crime" },
  { label: "Documentary", value: "Documentary" },
  { label: "Drama", value: "Drama" },
  { label: "Family", value: "Family" },
  { label: "Fantasy", value: "Fantasy" },
  { label: "History", value: "History" },
  { label: "Horror", value: "Horror" },
  { label: "Music", value: "Music" },
  { label: "Mystery", value: "Mystery" },
  { label: "Romance", value: "Romance" },
  { label: "Sci-Fi", value: "Sci-Fi" },
  { label: "Thriller", value: "Thriller" },
  { label: "War", value: "War" },
  { label: "Western", value: "Western" },
];

function extractMovies(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.results?.results)) return data.results.results;
  return [];
}

export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSearch = searchParams.get("search") || "";
  const initialGenre = searchParams.get("genre") || "All";

  const [query, setQuery] = useState(initialSearch);
  const [activeSearch, setActiveSearch] = useState(initialSearch);
  const [genre, setGenre] = useState(initialGenre);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMovies, setTotalMovies] = useState(0);

  // Synchronize when URL search parameters change
  useEffect(() => {
    const urlSearch = searchParams.get("search") || "";
    const urlGenre = searchParams.get("genre") || "All";
    if (urlSearch !== activeSearch) {
      setQuery(urlSearch);
      setActiveSearch(urlSearch);
      setPage(1);
    }
    if (urlGenre !== genre) {
      setGenre(urlGenre);
      setPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchMovies(activeSearch, genre, page);
  }, [activeSearch, genre, page]);

  async function fetchMovies(searchQuery = "", selectedGenre = "All", currentPage = 1) {
    try {
      setLoading(true);
      setError("");

      let url = "";

      if (searchQuery.trim()) {
        url = `${API_URL}/api/tmdb/search?query=${encodeURIComponent(
          searchQuery.trim()
        )}&page=${currentPage}&limit=${MOVIES_PER_PAGE}`;
      } else if (selectedGenre && selectedGenre !== "All") {
        url = `${API_URL}/api/tmdb/discover?genre=${encodeURIComponent(
          selectedGenre
        )}&page=${currentPage}&limit=${MOVIES_PER_PAGE}`;
      } else {
        url = `${API_URL}/api/tmdb/popular?page=${currentPage}&limit=${MOVIES_PER_PAGE}`;
      }

      const response = await fetch(url);
      if (!response.ok) {
        let msg = "Failed to load movies.";
        try {
          const errData = await response.json();
          if (errData?.detail) msg = errData.detail;
        } catch {
          // ignore
        }
        throw new Error(msg);
      }

      const data = await response.json();
      const rawMovies = extractMovies(data);

      setMovies(rawMovies);
      setTotalPages(Number(data?.total_pages) || 1);
      setTotalMovies(Number(data?.total_results) || rawMovies.length);
    } catch (err) {
      console.error("Explore movies error:", err);
      setMovies([]);
      setTotalPages(1);
      setTotalMovies(0);
      setError(err?.message || "Unable to connect to CineMatch server.");
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(event) {
    event.preventDefault();
    const trimmed = query.trim();
    setPage(1);
    setActiveSearch(trimmed);
    if (trimmed) {
      setGenre("All");
      setSearchParams({ search: trimmed });
    } else {
      setSearchParams({});
    }
  }

  function clearSearch() {
    setQuery("");
    setActiveSearch("");
    setGenre("All");
    setPage(1);
    setSearchParams({});
  }

  function handleGenreChange(selectedGenre) {
    setGenre(selectedGenre);
    setPage(1);
    setQuery("");
    setActiveSearch("");
    if (selectedGenre !== "All") {
      setSearchParams({ genre: selectedGenre });
    } else {
      setSearchParams({});
    }
  }

  function previousPage() {
    if (page <= 1) return;
    setPage((p) => p - 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function nextPage() {
    if (page >= totalPages) return;
    setPage((p) => p + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const currentGenreLabel = useMemo(
    () => MOVIE_GENRES.find((item) => item.value === genre)?.label || genre,
    [genre]
  );

  return (
    <div className="explore-page">
      <Navbar />

      <main className="explore-container">
        {/* Header */}
        <header className="explore-header">
          <div className="explore-header-text">
            <span className="explore-label">FEATURE FILMS</span>
            <h1>Explore Movies</h1>
            <p>Discover thousands of popular films, filtered by genre, title, and release from TMDB.</p>
          </div>

          {/* Single Search Bar on Explore page */}
          <form className="explore-search-wrapper" onSubmit={handleSearch}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              className="explore-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search movie titles..."
              aria-label="Search movie titles"
            />
            {query ? (
              <button type="button" className="explore-search-clear" onClick={clearSearch}>
                ✕
              </button>
            ) : null}
            <button type="submit" className="explore-search-btn">
              Search
            </button>
          </form>
        </header>

        {/* Genre Pill Bar */}
        <div className="genre-bar" role="tablist" aria-label="Movie genre filters">
          {MOVIE_GENRES.map((item) => (
            <button
              key={item.value}
              type="button"
              className={genre === item.value ? "selected" : ""}
              onClick={() => handleGenreChange(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Results Heading */}
        <div className="results-heading">
          <div className="results-heading-left">
            <h2>
              {activeSearch
                ? `Search: "${activeSearch}"`
                : currentGenreLabel === "All"
                ? "Popular Movies"
                : `${currentGenreLabel} Movies`}
            </h2>
            <span className="results-badge">40 per page</span>
          </div>

          {!loading && totalMovies > 0 && (
            <span className="results-count">
              {totalMovies.toLocaleString()} {totalMovies === 1 ? "movie" : "movies"} found
            </span>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="explore-grid">
            <MovieCardSkeleton count={15} />
          </div>
        )}


        {/* Error State */}
        {!loading && error && (
          <div className="explore-message error">
            <div className="error-icon">⚠️</div>
            <h3>Unable to load movies</h3>
            <p>{error}</p>
            <button type="button" onClick={() => fetchMovies(activeSearch, genre, page)}>
              Try Again
            </button>
          </div>
        )}

        {/* Movie Grid */}
        {!loading && !error && movies.length > 0 && (
          <>
            <div className="explore-grid">
              {movies.map((movie) => (
                <MovieCard key={`movie-${movie.id}`} movie={{ ...movie, media_type: "movie" }} />
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  type="button"
                  className="pagination-button"
                  disabled={page <= 1}
                  onClick={previousPage}
                >
                  ← Previous
                </button>

                <div className="page-indicator">
                  <span>Page</span>
                  <strong>{page}</strong>
                  <span>of</span>
                  <strong>{totalPages}</strong>
                </div>

                <button
                  type="button"
                  className="pagination-button"
                  disabled={page >= totalPages}
                  onClick={nextPage}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}

        {/* No Results */}
        {!loading && !error && movies.length === 0 && (
          <div className="no-results">
            <div className="no-results-icon">🎬</div>
            <h3>No movies found</h3>
            <p>Try searching for a different title or select another genre filter above.</p>
            <button type="button" className="no-results-btn" onClick={clearSearch}>
              Reset Filters
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
