import { useEffect, useRef, useState } from "react";
import Navbar from "../components/Navbar";
import MovieCard from "../components/MovieCard";
import MovieCardSkeleton from "../components/MovieCardSkeleton";
import { API_URL } from "../config/api";
import "./Recommendations.css";

const PREFERENCES_KEY = "cuenext_preferences";

const QUICK_PICK_MOVIES = [
  {
    id: 872585,
    title: "Oppenheimer",
    year: 2023,
    rating: 8.1,
    genre: ["Drama", "History"],
    poster: "https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
    overview: "The story of J. Robert Oppenheimer's role in the development of the atomic bomb during World War II.",
  },
  {
    id: 27205,
    title: "Inception",
    year: 2010,
    rating: 8.4,
    genre: ["Action", "Sci-Fi", "Adventure"],
    poster: "https://image.tmdb.org/t/p/w500/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg",
    overview: "Cobb, a skilled thief who steals corporate secrets through dream-sharing technology, is given the inverse task of planting an idea.",
  },
  {
    id: 157336,
    title: "Interstellar",
    year: 2014,
    rating: 8.4,
    genre: ["Adventure", "Drama", "Sci-Fi"],
    poster: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    overview: "A team of explorers travel through a wormhole in space in an attempt to ensure humanity's survival.",
  },
  {
    id: 155,
    title: "The Dark Knight",
    year: 2008,
    rating: 8.5,
    genre: ["Drama", "Action", "Crime"],
    poster: "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
    overview: "Batman raises the stakes in his war on crime with the help of Lt. Jim Gordon and DA Harvey Dent against the Joker.",
  },
  {
    id: 438631,
    title: "Dune",
    year: 2021,
    rating: 7.8,
    genre: ["Sci-Fi", "Adventure"],
    poster: "https://image.tmdb.org/t/p/w500/d5NXSklXo0qyIYkgV94XAgMIckC.jpg",
    overview: "Paul Atreides leads nomadic tribes in a battle to control the desert planet Arrakis.",
  },
  {
    id: 335984,
    title: "Blade Runner 2049",
    year: 2017,
    rating: 7.6,
    genre: ["Sci-Fi", "Mystery"],
    poster: "https://image.tmdb.org/t/p/w500/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg",
    overview: "Young Blade Runner K's discovery of a long-buried secret leads him to track down former Blade Runner Rick Deckard.",
  },
  {
    id: 569094,
    title: "Spider-Man: Across the Spider-Verse",
    year: 2023,
    rating: 8.4,
    genre: ["Animation", "Action", "Adventure"],
    poster: "https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg",
    overview: "Miles Morales catapults across the Multiverse, where he encounters a team of Spider-People charged with protecting its existence.",
  },
  {
    id: 496243,
    title: "Parasite",
    year: 2019,
    rating: 8.5,
    genre: ["Comedy", "Thriller", "Drama"],
    poster: "https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg",
    overview: "All unemployed, Ki-taek's family takes peculiar interest in the wealthy and glamorous Parks for their livelihood.",
  },
];

function extractRecommendations(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.recommendations)) return data.recommendations;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.results?.results)) return data.results.results;
  return [];
}

export default function Recommendations() {
  // Search Bar State
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  // Selected Movie State
  const [selectedMovie, setSelectedMovie] = useState(QUICK_PICK_MOVIES[0]);

  // Recommendations State
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userGenres, setUserGenres] = useState([]);

  const searchContainerRef = useRef(null);
  const searchInputRef = useRef(null);

  // Load User Preferences from LocalStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREFERENCES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.genres)) setUserGenres(parsed.genres);
      }
    } catch {
      // ignore
    }
  }, []);

  // Fetch Recommendations when Selected Movie Changes
  useEffect(() => {
    if (selectedMovie?.id || selectedMovie?.title) {
      fetchRecommendationsForMovie(selectedMovie);
    }
  }, [selectedMovie]);

  // Handle Debounced Autocomplete Search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSuggestions([]);
      setSearching(false);
      setShowDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        const res = await fetch(
          `${API_URL}/api/tmdb/search?query=${encodeURIComponent(trimmed)}&limit=6`
        );
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        const results = data?.results || [];
        setSuggestions(results);
        setShowDropdown(results.length > 0);
        setSelectedIndex(-1);
      } catch (err) {
        console.error("Autocomplete search error:", err);
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Click Outside to Close Autocomplete Dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Main Recommendation API Caller
  async function fetchRecommendationsForMovie(movie) {
    try {
      setLoading(true);
      setError("");

      const genreParam =
        userGenres.length > 0 ? userGenres.slice(0, 3).join(",") : "";

      let url = "";
      if (movie.id) {
        url = `${API_URL}/api/recommendations/movie/${movie.id}?limit=24${
          genreParam ? `&preferred_genres=${encodeURIComponent(genreParam)}` : ""
        }`;
      } else {
        url = `${API_URL}/api/recommendations/${encodeURIComponent(
          movie.title
        )}?limit=24${
          genreParam ? `&preferred_genres=${encodeURIComponent(genreParam)}` : ""
        }`;
      }

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Unable to connect to ML recommendation service.");
      }

      const data = await response.json();
      const recs = extractRecommendations(data);
      setRecommendations(recs);
    } catch (err) {
      console.error("[CueNext] ML Recommendation Error:", err);
      setError("Unable to generate recommendations right now.");
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  }

  // Handle Selecting a Movie from Autocomplete or Search
  function handleSelectMovie(movie) {
    const formattedMovie = {
      id: movie.id || movie.tmdb_id,
      title: movie.title || movie.name || "Untitled",
      year: movie.year || (movie.release_date ? movie.release_date.slice(0, 4) : ""),
      rating: movie.rating || movie.vote_average || 0,
      genre: Array.isArray(movie.genre)
        ? movie.genre
        : Array.isArray(movie.genres)
        ? movie.genres
        : [],
      poster: movie.poster || (movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : null),
      overview: movie.overview || "",
    };

    setSelectedMovie(formattedMovie);
    setSearchQuery("");
    setShowDropdown(false);
    setSuggestions([]);
  }

  // Keyboard Navigation for Autocomplete
  function handleKeyDown(e) {
    if (!showDropdown || suggestions.length === 0) {
      if (e.key === "Enter" && searchQuery.trim()) {
        e.preventDefault();
        // If user pressed enter with typed query, select first result or search by title
        if (suggestions.length > 0) {
          handleSelectMovie(suggestions[0]);
        } else {
          handleSelectMovie({ title: searchQuery.trim() });
        }
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
        handleSelectMovie(suggestions[selectedIndex]);
      } else if (suggestions.length > 0) {
        handleSelectMovie(suggestions[0]);
      }
    } else if (e.key === "Escape") {
      setShowDropdown(false);
    }
  }

  function clearSearch() {
    setSearchQuery("");
    setSuggestions([]);
    setShowDropdown(false);
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }

  return (
    <div className="cm-recs-page">
      <Navbar />

      <main className="cm-recs-main">
        {/* Header Hero */}
        <section className="cm-recs-header">
          <div className="cm-recs-badge">
            <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
              <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
            </svg>
            <span>INTELLIGENT CONTENT MATCHING</span>
          </div>

          <h1 className="cm-recs-title">AI Recommendation Engine</h1>
          <p className="cm-recs-subtitle">
            Powered by TF-IDF & Cosine Similarity vector analysis. Search for any film to compute personalized content matches based on genres, keywords, themes, and narrative depth.
          </p>

          {/* Cinematic Search Component */}
          <div className="cm-recs-search-wrapper" ref={searchContainerRef}>
            <div className="cm-recs-search-bar">
              <span className="cm-search-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="20" height="20">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>

              <input
                ref={searchInputRef}
                type="text"
                className="cm-search-input"
                placeholder="Search for a movie (e.g. Oppenheimer, Interstellar, Batman)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => {
                  if (suggestions.length > 0) setShowDropdown(true);
                }}
                aria-label="Search movies for AI recommendation"
                autoComplete="off"
              />

              {searching && (
                <div className="cm-search-spinner" aria-label="Searching...">
                  <div className="spinner-dot" />
                </div>
              )}

              {searchQuery && !searching && (
                <button
                  type="button"
                  className="cm-search-clear-btn"
                  onClick={clearSearch}
                  aria-label="Clear search"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>

            {/* Autocomplete Suggestions Dropdown */}
            {showDropdown && suggestions.length > 0 && (
              <div className="cm-search-dropdown" role="listbox">
                {suggestions.map((item, idx) => (
                  <div
                    key={`sugg-${item.id}-${idx}`}
                    className={`cm-suggestion-item ${
                      idx === selectedIndex ? "highlighted" : ""
                    }`}
                    onClick={() => handleSelectMovie(item)}
                    role="option"
                    aria-selected={idx === selectedIndex}
                  >
                    <div className="sugg-poster">
                      {item.poster ? (
                        <img src={item.poster} alt={item.title} />
                      ) : (
                        <div className="sugg-poster-placeholder" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="18" height="18" style={{ opacity: 0.4 }}>
                            <rect x="2" y="4" width="20" height="16" rx="2" />
                            <line x1="7" y1="4" x2="7" y2="20" />
                            <line x1="17" y1="4" x2="17" y2="20" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="sugg-info">
                      <span className="sugg-title">{item.title || item.name}</span>
                      <div className="sugg-meta">
                        {item.year && <span className="sugg-year">{item.year}</span>}
                        {item.rating > 0 && (
                          <span className="sugg-rating">★ {Number(item.rating).toFixed(1)}</span>
                        )}
                        {item.genre && item.genre.length > 0 && (
                          <span className="sugg-genre">
                            {Array.isArray(item.genre)
                              ? item.genre.slice(0, 2).join(", ")
                              : item.genre}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick-Pick Seed Movies */}
          <div className="cm-quick-picks-container">
            <span className="cm-quick-picks-label">Or explore similar titles to:</span>
            <div className="cm-quick-picks-chips">
              {QUICK_PICK_MOVIES.map((seed) => {
                const isSelected = selectedMovie?.id === seed.id;
                return (
                  <button
                    key={`seed-${seed.id}`}
                    type="button"
                    className={`cm-quick-pick-chip ${isSelected ? "active" : ""}`}
                    onClick={() => handleSelectMovie(seed)}
                  >
                    <span className="quick-title">{seed.title}</span>
                    <span className="quick-year">({seed.year})</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Selected Movie Spotlight Card */}
        {selectedMovie && (
          <section className="cm-selected-movie-card">
            <div className="cm-selected-movie-poster">
              {selectedMovie.poster ? (
                <img src={selectedMovie.poster} alt={selectedMovie.title} />
              ) : (
                <div className="cm-poster-placeholder" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="28" height="28" style={{ opacity: 0.4 }}>
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <line x1="7" y1="4" x2="7" y2="20" />
                    <line x1="17" y1="4" x2="17" y2="20" />
                  </svg>
                </div>
              )}
            </div>

            <div className="cm-selected-movie-info">
              <h2 className="cm-selected-title">{selectedMovie.title}</h2>

              <div className="cm-selected-meta-row">
                {selectedMovie.year && (
                  <span className="meta-year">{selectedMovie.year}</span>
                )}
                {selectedMovie.rating > 0 && (
                  <span className="meta-rating">
                    ★ {Number(selectedMovie.rating).toFixed(1)}
                  </span>
                )}
                {selectedMovie.genre && selectedMovie.genre.length > 0 && (
                  <span className="meta-genres">
                    {Array.isArray(selectedMovie.genre)
                      ? selectedMovie.genre.join(" • ")
                      : selectedMovie.genre}
                  </span>
                )}
              </div>

              {selectedMovie.overview && (
                <p className="cm-selected-overview">{selectedMovie.overview}</p>
              )}
            </div>
          </section>
        )}

        <section className="cm-recs-context-bar">
          <div className="context-left">
            <h3 className="context-title">
              Similar to &ldquo;{selectedMovie?.title || "this title"}&rdquo;
            </h3>
          </div>

          <div className="context-right">
            {userGenres.length > 0 && (
              <div className="taste-affinity-badge">
                <span>Tailored to </span>
                <strong>{userGenres.slice(0, 2).join(", ")}</strong>
              </div>
            )}
          </div>
        </section>

        {/* Recommendations Section */}
        <section className="cm-recs-grid-section">
          <div className="recs-section-header">
            <h2 className="recs-heading">Recommended Movies For You</h2>
            <span className="recs-count-badge">
              {loading ? "Analyzing..." : `${recommendations.length} Matches Found`}
            </span>
          </div>

          {/* Error State */}
          {!loading && error && (
            <div className="cm-recs-error-card">
              <div className="error-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="36" height="36">
                  <circle cx="12" cy="12" r="9" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
              <h3>Unable to generate recommendations right now</h3>
              <p>Please check your connection or try another movie title.</p>
              <button
                type="button"
                className="cm-retry-btn"
                onClick={() => fetchRecommendationsForMovie(selectedMovie)}
              >
                Try Again
              </button>
            </div>
          )}

          {/* Loading Skeleton State */}
          {loading && (
            <div className="cm-recs-grid">
              <MovieCardSkeleton count={12} />
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && recommendations.length === 0 && (
            <div className="cm-recs-empty-card">
              <div className="empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="38" height="38" style={{ opacity: 0.5 }}>
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <line x1="7" y1="4" x2="7" y2="20" />
                  <line x1="17" y1="4" x2="17" y2="20" />
                </svg>
              </div>
              <h3>No similar movies found for &ldquo;{selectedMovie?.title}&rdquo;</h3>
              <p>Try searching for a different movie title in the search bar above or choose a quick pick.</p>
            </div>
          )}

          {/* Recommendations Movie Cards */}
          {!loading && !error && recommendations.length > 0 && (
            <div className="cm-recs-grid">
              {recommendations.map((movie) => (
                <MovieCard
                  key={`rec-${movie.id}-${movie.title}`}
                  movie={{
                    ...movie,
                    media_type: "movie",
                  }}
                  showMatchScore
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

