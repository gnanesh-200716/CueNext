import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import MovieCard from "../components/MovieCard";
import MovieCardSkeleton from "../components/MovieCardSkeleton";
import QuickViewModal from "../components/QuickViewModal";
import { API_URL } from "../config/api";
import "./Explore.css";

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
  const [sortBy, setSortBy] = useState("default");
  const [previewItem, setPreviewItem] = useState(null);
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
      setError(err?.message || "Unable to connect to CueNext server.");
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

  const sortedMovies = useMemo(() => {
    if (sortBy === "rating") {
      return [...movies].sort(
        (a, b) => Number(b.rating ?? b.vote_average ?? 0) - Number(a.rating ?? a.vote_average ?? 0)
      );
    }
    if (sortBy === "newest") {
      return [...movies].sort((a, b) => {
        const ya = Number((a.release_date || a.year || "0").toString().slice(0, 4));
        const yb = Number((b.release_date || b.year || "0").toString().slice(0, 4));
        return yb - ya;
      });
    }
    return movies;
  }, [movies, sortBy]);

  return (
    <div className="explore-page">
      <Navbar />

      <main className="explore-container">
        {/* Header */}
        <header className="explore-header">
          <div className="explore-header-text">
            <h1>Movies</h1>
            <p>Browse popular films by genre or title.</p>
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
                ? `Results for "${activeSearch}"`
                : currentGenreLabel === "All"
                ? "Popular movies"
                : currentGenreLabel}
            </h2>
          </div>

          <div className="results-heading-right">
            {!loading && totalMovies > 0 && (
              <span className="results-count">
                {totalMovies.toLocaleString()} {totalMovies === 1 ? "movie" : "movies"}
              </span>
            )}
            <select
              className="explore-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort movies"
            >
              <option value="default">Sort: Featured</option>
              <option value="rating">Sort: Highest rated</option>
              <option value="newest">Sort: Newest</option>
            </select>
          </div>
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
            <div className="error-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="36" height="36">
                <circle cx="12" cy="12" r="9" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <h3>Unable to load movies</h3>
            <p>{error}</p>
            <button type="button" onClick={() => fetchMovies(activeSearch, genre, page)}>
              Try again
            </button>
          </div>
        )}

        {/* Movie Grid */}
        {!loading && !error && movies.length > 0 && (
          <>
            <div className="explore-grid">
              {sortedMovies.map((movie) => (
                <MovieCard
                  key={`movie-${movie.id}`}
                  movie={{ ...movie, media_type: "movie" }}
                  onPreview={(item) => setPreviewItem(item)}
                />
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
            <div className="no-results-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="40" height="40">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <line x1="7" y1="4" x2="7" y2="20" />
                <line x1="17" y1="4" x2="17" y2="20" />
                <line x1="2" y1="12" x2="22" y2="12" />
              </svg>
            </div>
            <h3>No movies found</h3>
            <p>Try searching for a different title or select another genre filter above.</p>
            <button type="button" className="no-results-btn" onClick={clearSearch}>
              Reset filters
            </button>
          </div>
        )}
      </main>
      {previewItem && (
        <QuickViewModal item={previewItem} onClose={() => setPreviewItem(null)} />
      )}
    </div>
  );
}
