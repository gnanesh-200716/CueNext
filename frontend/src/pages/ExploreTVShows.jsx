import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import MovieCard from "../components/MovieCard";
import MovieCardSkeleton from "../components/MovieCardSkeleton";
import "./Explore.css";

const API_URL = "https://cinematch-backend-4e25.onrender.com";
const TV_PER_PAGE = 40;

const TV_GENRES = [
  { label: "All", value: "All" },
  { label: "Action & Adventure", value: "Action & Adventure" },
  { label: "Animation", value: "Animation" },
  { label: "Comedy", value: "Comedy" },
  { label: "Crime", value: "Crime" },
  { label: "Documentary", value: "Documentary" },
  { label: "Drama", value: "Drama" },
  { label: "Family", value: "Family" },
  { label: "Kids", value: "Kids" },
  { label: "Mystery", value: "Mystery" },
  { label: "News", value: "News" },
  { label: "Reality", value: "Reality" },
  { label: "Sci-Fi & Fantasy", value: "Sci-Fi & Fantasy" },
  { label: "Soap", value: "Soap" },
  { label: "Talk", value: "Talk" },
  { label: "War & Politics", value: "War & Politics" },
  { label: "Western", value: "Western" },
];

function extractShows(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.results?.results)) return data.results.results;
  return [];
}

export default function ExploreTVShows() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSearch = searchParams.get("search") || "";
  const initialGenre = searchParams.get("genre") || "All";

  const [query, setQuery] = useState(initialSearch);
  const [activeSearch, setActiveSearch] = useState(initialSearch);
  const [genre, setGenre] = useState(initialGenre);
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalShows, setTotalShows] = useState(0);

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
    fetchShows(activeSearch, genre, page);
  }, [activeSearch, genre, page]);

  async function fetchShows(searchQuery = "", selectedGenre = "All", currentPage = 1) {
    try {
      setLoading(true);
      setError("");

      let url = "";

      if (searchQuery.trim()) {
        url = `${API_URL}/api/tmdb/tv/search?query=${encodeURIComponent(
          searchQuery.trim()
        )}&page=${currentPage}&limit=${TV_PER_PAGE}`;
      } else if (selectedGenre && selectedGenre !== "All") {
        url = `${API_URL}/api/tmdb/tv/discover?genre=${encodeURIComponent(
          selectedGenre
        )}&page=${currentPage}&limit=${TV_PER_PAGE}`;
      } else {
        url = `${API_URL}/api/tmdb/tv/popular?page=${currentPage}&limit=${TV_PER_PAGE}`;
      }

      const response = await fetch(url);
      if (!response.ok) {
        let msg = "Failed to load TV shows.";
        try {
          const errData = await response.json();
          if (errData?.detail) msg = errData.detail;
        } catch {
          // ignore
        }
        throw new Error(msg);
      }

      const data = await response.json();
      const rawShows = extractShows(data);

      setShows(rawShows);
      setTotalPages(Number(data?.total_pages) || 1);
      setTotalShows(Number(data?.total_results) || rawShows.length);
    } catch (err) {
      console.error("Explore TV shows error:", err);
      setShows([]);
      setTotalPages(1);
      setTotalShows(0);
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
    () => TV_GENRES.find((item) => item.value === genre)?.label || genre,
    [genre]
  );

  return (
    <div className="explore-page">
      <Navbar />

      <main className="explore-container">
        {/* Header */}
        <header className="explore-header">
          <div className="explore-header-text">
            <span className="explore-label">TELEVISION & SERIES</span>
            <h1>Explore TV Shows</h1>
            <p>Browse top-rated television series, discover new genres, and stream full season catalogs from TMDB.</p>
          </div>

          {/* Single Search Bar on TV Explore page */}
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
              placeholder="Search TV series..."
              aria-label="Search TV series"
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

        {/* TV Genre Pill Bar */}
        <div className="genre-bar" role="tablist" aria-label="TV genre filters">
          {TV_GENRES.map((item) => (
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
                ? "Popular TV Shows"
                : `${currentGenreLabel} Shows`}
            </h2>
            <span className="results-badge">40 per page</span>
          </div>

          {!loading && totalShows > 0 && (
            <span className="results-count">
              {totalShows.toLocaleString()} {totalShows === 1 ? "show" : "shows"} found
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
            <h3>Unable to load TV shows</h3>
            <p>{error}</p>
            <button type="button" onClick={() => fetchShows(activeSearch, genre, page)}>
              Try Again
            </button>
          </div>
        )}

        {/* TV Grid */}
        {!loading && !error && shows.length > 0 && (
          <>
            <div className="explore-grid">
              {shows.map((show) => (
                <MovieCard key={`tv-${show.id}`} movie={{ ...show, media_type: "tv" }} />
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
        {!loading && !error && shows.length === 0 && (
          <div className="no-results">
            <div className="no-results-icon">📺</div>
            <h3>No TV shows found</h3>
            <p>Try searching for another series title or select a different genre filter above.</p>
            <button type="button" className="no-results-btn" onClick={clearSearch}>
              Reset Filters
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

