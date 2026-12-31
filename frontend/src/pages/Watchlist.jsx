import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import MovieCard from "../components/MovieCard";
import QuickViewModal from "../components/QuickViewModal";
import { getWatchlist, removeFromWatchlist } from "../utils/watchlist";
import "./Watchlist.css";

export default function Watchlist() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("added");
  const [previewItem, setPreviewItem] = useState(null);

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
    let list = items;
    if (filter === "movies") {
      list = items.filter((i) => i.media_type !== "tv" && i.type !== "tv");
    } else if (filter === "tv") {
      list = items.filter((i) => i.media_type === "tv" || i.type === "tv");
    }

    if (sortBy === "rating") {
      return [...list].sort(
        (a, b) => Number(b.rating ?? b.vote_average ?? 0) - Number(a.rating ?? a.vote_average ?? 0)
      );
    }
    if (sortBy === "newest") {
      return [...list].sort((a, b) => {
        const ya = Number((a.year || a.release_date || a.first_air_date || "0").toString().slice(0, 4));
        const yb = Number((b.year || b.release_date || b.first_air_date || "0").toString().slice(0, 4));
        return yb - ya;
      });
    }
    return list;
  }, [items, filter, sortBy]);

  return (
    <div className="watchlist-page">
      <Navbar />

      <main className="watchlist-container">
        {/* Header */}
        <header className="watchlist-header">
          <div>
            <h1>My List</h1>
            <p>Saved movies and series to watch later.</p>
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
            <div className="watchlist-filter-tabs">
              <button
                type="button"
                className={filter === "all" ? "active" : ""}
                onClick={() => setFilter("all")}
              >
                All ({items.length})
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
                Series ({items.filter((i) => i.media_type === "tv" || i.type === "tv").length})
              </button>
            </div>

            <select
              className="explore-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort My List"
            >
              <option value="added">Sort: Saved order</option>
              <option value="rating">Sort: Highest rated</option>
              <option value="newest">Sort: Newest</option>
            </select>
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
                  onPreview={(it) => setPreviewItem(it)}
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
      {previewItem && (
        <QuickViewModal item={previewItem} onClose={() => setPreviewItem(null)} />
      )}
    </div>
  );
}