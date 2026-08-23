import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import MovieCard from "../components/MovieCard";
import { getWatchlist, removeFromWatchlist } from "../utils/watchlist";
import "./Watchlist.css";

export default function Watchlist() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    loadList();
  }, []);

  function loadList() {
    setItems(getWatchlist());
  }

  function handleRemove(id) {
    const updated = removeFromWatchlist(id);
    setItems(updated);
  }

  const filteredItems = useMemo(() => {
    if (filter === "movies") {
      return items.filter((i) => i.media_type !== "tv" && i.type !== "tv");
    }
    if (filter === "tv") {
      return items.filter((i) => i.media_type === "tv" || i.type === "tv");
    }
    return items;
  }, [items, filter]);

  return (
    <div className="watchlist-page">
      <Navbar />

      <main className="watchlist-container">
        {/* Header */}
        <header className="watchlist-header">
          <div>
            <span className="watchlist-label">YOUR SAVED LIBRARY</span>
            <h1>My List</h1>
            <p>Everything you've saved to watch later — movies, series, and recommendations.</p>
          </div>

          <div className="watchlist-stats">
            <span className="stats-badge">
              {items.length} {items.length === 1 ? "Saved Title" : "Saved Titles"}
            </span>
          </div>
        </header>

        {/* Filter Tabs */}
        {items.length > 0 && (
          <div className="watchlist-filter-bar">
            <button
              type="button"
              className={filter === "all" ? "active" : ""}
              onClick={() => setFilter("all")}
            >
              All Titles ({items.length})
            </button>
            <button
              type="button"
              className={filter === "movies" ? "active" : ""}
              onClick={() => setFilter("movies")}
            >
              Movies ({items.filter((i) => i.media_type !== "tv" && i.type !== "tv").length})
            </button>
            <button
              type="button"
              className={filter === "tv" ? "active" : ""}
              onClick={() => setFilter("tv")}
            >
              TV Series ({items.filter((i) => i.media_type === "tv" || i.type === "tv").length})
            </button>
          </div>
        )}

        {/* Empty State */}
        {items.length === 0 ? (
          <div className="empty-watchlist">
            <div className="empty-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="36" height="36">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <h2>Your My List is empty</h2>
            <p>Explore our library and save your favorite movies and TV shows to easily find them later.</p>
            <div className="empty-actions">
              <button type="button" className="empty-btn primary" onClick={() => navigate("/explore/movies")}>
                Explore Movies
              </button>
              <button type="button" className="empty-btn secondary" onClick={() => navigate("/explore/tv-shows")}>
                Browse TV Shows
              </button>
            </div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="empty-watchlist">
            <h2>No {filter === "movies" ? "movies" : "TV series"} found in your list</h2>
            <p>You haven't saved any {filter === "movies" ? "movies" : "TV shows"} yet.</p>
            <button type="button" className="empty-btn primary" onClick={() => setFilter("all")}>
              Show All Saved Titles
            </button>
          </div>
        ) : (
          <div className="watchlist-grid">
            {filteredItems.map((item) => (
              <div className="watchlist-card-wrapper" key={`watchlist-${item.media_type || "movie"}-${item.id}`}>
                <MovieCard
                  movie={item}
                  onWatchlistChange={() => loadList()}
                />
                <button
                  type="button"
                  className="watchlist-remove-btn"
                  onClick={() => handleRemove(item.id)}
                  title="Remove from My List"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                  <span>Remove</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}