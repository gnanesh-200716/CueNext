import { useEffect, useMemo, useState, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import MovieCard from "../components/MovieCard";
import MovieCardSkeleton from "../components/MovieCardSkeleton";
import { API_URL } from "../config/api";
import "./Search.css";

const RESULTS_PER_PAGE = 36;

const SUGGESTED_QUERIES = [
  "Oppenheimer",
  "Interstellar",
  "The Dark Knight",
  "Stranger Things",
  "Dune",
  "Cyberpunk",
  "Spider-Man",
  "Inception",
  "The Last of Us",
  "Avengers",
];

function extractItems(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.results?.results)) return data.results.results;
  return [];
}

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get("q") || searchParams.get("search") || "";
  const initialType = searchParams.get("type") || "all";

  const [inputVal, setInputVal] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [mediaTypeFilter, setMediaTypeFilter] = useState(initialType);
  const [rawResults, setRawResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);

  const debounceTimerRef = useRef(null);

  // Synchronize when URL search params change
  useEffect(() => {
    const urlQ = searchParams.get("q") || searchParams.get("search") || "";
    const urlType = searchParams.get("type") || "all";

    if (urlQ !== activeQuery) {
      setInputVal(urlQ);
      setActiveQuery(urlQ);
      setPage(1);
    }
    if (urlType !== mediaTypeFilter) {
      setMediaTypeFilter(urlType);
    }
  }, [searchParams]);

  // Debounced auto-search when typing
  useEffect(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    debounceTimerRef.current = setTimeout(() => {
      const trimmed = inputVal.trim();
      if (trimmed !== activeQuery) {
        setActiveQuery(trimmed);
        setPage(1);
        setSearchParams((prev) => {
          const updated = new URLSearchParams(prev);
          if (trimmed) {
            updated.set("q", trimmed);
          } else {
            updated.delete("q");
          }
          return updated;
        });
      }
    }, 400);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [inputVal]);

  // Fetch unified search results
  useEffect(() => {
    if (!activeQuery.trim()) {
      setRawResults([]);
      setTotalPages(1);
      setTotalResults(0);
      return;
    }

    fetchSearchResults(activeQuery.trim(), page);
  }, [activeQuery, page]);

  async function fetchSearchResults(query, currentPage = 1) {
    try {
      setLoading(true);
      setError("");

      const url = `${API_URL}/api/tmdb/multi-search?query=${encodeURIComponent(
        query
      )}&page=${currentPage}&limit=${RESULTS_PER_PAGE}`;

      const response = await fetch(url);
      if (!response.ok) {
        let msg = "Failed to load search results.";
        try {
          const errData = await response.json();
          if (errData?.detail) msg = errData.detail;
        } catch {
          // ignore
        }
        throw new Error(msg);
      }

      const data = await response.json();
      const items = extractItems(data);

      setRawResults(items);
      setTotalPages(Number(data?.total_pages) || 1);
      setTotalResults(Number(data?.total_results) || items.length);
    } catch (err) {
      console.error("[CueNext] Search error:", err);
      setRawResults([]);
      setTotalPages(1);
      setTotalResults(0);
      setError(err?.message || "Unable to connect to search server.");
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    const trimmed = inputVal.trim();
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    setActiveQuery(trimmed);
    setPage(1);
  }

  function handleFilterChange(type) {
    setMediaTypeFilter(type);
    setSearchParams((prev) => {
      const updated = new URLSearchParams(prev);
      if (type === "all") {
        updated.delete("type");
      } else {
        updated.set("type", type);
      }
      return updated;
    });
  }

  // Filter items by media type (all, movie, tv)
  const filteredResults = useMemo(() => {
    if (!rawResults.length) return [];
    if (mediaTypeFilter === "all") return rawResults;

    return rawResults.filter((item) => {
      const isTv = item?.media_type === "tv" || item?.type === "tv";
      if (mediaTypeFilter === "movie") return !isTv;
      if (mediaTypeFilter === "tv") return isTv;
      return true;
    });
  }, [rawResults, mediaTypeFilter]);

  return (
    <div className="cm-search-page">
      <Navbar />

      <main className="cm-search-main">
        {/* Search Header Container */}
        <section className="cm-search-header">
          <h1 className="cm-search-title">Explore Cinema & Television</h1>
          <p className="cm-search-subtitle">
            Search across millions of movie titles, television series, cast, and genres.
          </p>

          {/* Search Box Form */}
          <form onSubmit={handleFormSubmit} className="cm-search-bar-wrap">
            <div className="cm-search-input-box">
              <svg
                className="cm-search-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                width="20"
                height="20"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>

              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="Search movies, TV shows, actors, genres..."
                className="cm-search-input-field"
                autoFocus
              />

              {inputVal && (
                <button
                  type="button"
                  className="cm-search-clear-btn"
                  onClick={() => {
                    setInputVal("");
                    setActiveQuery("");
                  }}
                  aria-label="Clear query"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>

            <button type="submit" className="cm-search-submit-btn">
              Search
            </button>
          </form>

          {/* Popular Search Suggestions */}
          {!activeQuery && (
            <div className="cm-search-suggestions">
              <span className="cm-suggestions-label">Popular Searches:</span>
              <div className="cm-suggestions-chips">
                {SUGGESTED_QUERIES.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="cm-suggestion-chip"
                    onClick={() => {
                      setInputVal(q);
                      setActiveQuery(q);
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Filter Pills Row */}
          {activeQuery && (
            <div className="cm-search-filters-row">
              <div className="cm-search-filter-pills">
                <button
                  type="button"
                  className={`cm-filter-pill ${mediaTypeFilter === "all" ? "active" : ""}`}
                  onClick={() => handleFilterChange("all")}
                >
                  All Titles
                </button>
                <button
                  type="button"
                  className={`cm-filter-pill ${mediaTypeFilter === "movie" ? "active" : ""}`}
                  onClick={() => handleFilterChange("movie")}
                >
                  Movies Only
                </button>
                <button
                  type="button"
                  className={`cm-filter-pill ${mediaTypeFilter === "tv" ? "active" : ""}`}
                  onClick={() => handleFilterChange("tv")}
                >
                  TV Series
                </button>
              </div>

              {!loading && filteredResults.length > 0 && (
                <span className="cm-search-count-badge">
                  {totalResults} result{totalResults !== 1 ? "s" : ""} found
                </span>
              )}
            </div>
          )}
        </section>

        {/* Results Grid / Loading / Error / Empty States */}
        <section className="cm-search-results-section">
          {/* Error State */}
          {error && (
            <div className="cm-search-error-card">
              <div className="cm-error-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="36" height="36">
                  <circle cx="12" cy="12" r="9" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
              <h3>Connection problem</h3>
              <p>{error}</p>
              <button
                type="button"
                className="cm-retry-btn"
                onClick={() => fetchSearchResults(activeQuery, page)}
              >
                Try Again
              </button>
            </div>
          )}

          {/* Loading Skeletons */}
          {loading && (
            <div className="cm-search-grid">
              <MovieCardSkeleton count={12} />
            </div>
          )}

          {/* Empty Results State */}
          {!loading && !error && activeQuery && filteredResults.length === 0 && (
            <div className="cm-search-empty-card">
              <div className="cm-empty-film-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="48" height="48">
                  <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
                  <line x1="7" y1="2" x2="7" y2="22" />
                  <line x1="17" y1="2" x2="17" y2="22" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <line x1="2" y1="7" x2="7" y2="7" />
                  <line x1="2" y1="17" x2="7" y2="17" />
                  <line x1="17" y1="17" x2="22" y2="17" />
                  <line x1="17" y1="7" x2="22" y2="7" />
                </svg>
              </div>
              <h3>No titles found for &ldquo;{activeQuery}&rdquo;</h3>
              <p>Try searching for a different movie title, actor, director, or genre.</p>
              <div className="cm-empty-suggestions">
                <span>Or explore these trending picks:</span>
                <div className="cm-suggestions-chips">
                  {SUGGESTED_QUERIES.slice(0, 5).map((q) => (
                    <button
                      key={q}
                      type="button"
                      className="cm-suggestion-chip"
                      onClick={() => {
                        setInputVal(q);
                        setActiveQuery(q);
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Results Grid */}
          {!loading && !error && filteredResults.length > 0 && (
            <>
              <div className="cm-search-grid">
                {filteredResults.map((movie) => (
                  <MovieCard key={`search-${movie.id}`} movie={movie} />
                ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="cm-search-pagination">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 120, behavior: "smooth" });
                    }}
                    className="cm-page-btn"
                  >
                    Previous
                  </button>
                  <span className="cm-page-indicator">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 120, behavior: "smooth" });
                    }}
                    className="cm-page-btn"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}

