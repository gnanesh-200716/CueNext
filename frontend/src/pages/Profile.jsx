import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import Navbar from "../components/Navbar";
import AvatarPickerModal from "../components/AvatarPickerModal";
import MovieCard from "../components/MovieCard";
import { getUserAvatar } from "../utils/avatars";
import { getWatchlist } from "../utils/watchlist";
import { getRatings } from "../utils/ratings";
import "./Profile.css";

const GENRES = [
  "Action",
  "Adventure",
  "Animation",
  "Comedy",
  "Crime",
  "Documentary",
  "Drama",
  "Family",
  "Fantasy",
  "History",
  "Horror",
  "Music",
  "Mystery",
  "Romance",
  "Sci-Fi",
  "Thriller",
  "War",
  "Western",
];

const PREFS_KEY = "cuenext_preferences";
const USER_INFO_KEY = "cuenext_user_info";
const WATCHLIST_KEY = "cuenext_watchlist";
const RATINGS_KEY = "cuenext_ratings";

function readSavedPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { genres: [], minRating: 0 };
    const parsed = JSON.parse(raw);
    return {
      genres: Array.isArray(parsed?.genres) ? parsed.genres : [],
      minRating: Number(parsed?.minRating || 0),
    };
  } catch {
    return { genres: [], minRating: 0 };
  }
}

export default function Profile() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, signOut, resetPassword } = useAuth();
  const { showToast } = useToast();
  const importInputRef = useRef(null);

  const initialTab = ["preferences", "library", "account"].includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : searchParams.get("tab") === "settings"
    ? "account"
    : "preferences";

  const [activeTab, setActiveTab] = useState(initialTab);

  // User display name
  const fallbackName = user?.displayName || user?.email?.split("@")[0] || "Member";
  const [userName, setUserName] = useState(fallbackName);
  const [nameInput, setNameInput] = useState(fallbackName);
  const [isEditingName, setIsEditingName] = useState(false);

  // Avatar
  const [avatar, setAvatar] = useState(() => getUserAvatar());
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);

  // Real preferences (actually used by Home & Recommendations)
  const [savedPrefs, setSavedPrefs] = useState(() => readSavedPrefs());
  const [selectedGenres, setSelectedGenres] = useState(() => savedPrefs.genres);
  const [minRating, setMinRating] = useState(() => savedPrefs.minRating);

  // Real library & rating data
  const [watchlistItems, setWatchlistItems] = useState([]);
  const [ratings, setRatings] = useState([]);

  // Reset confirmation modal
  const [resetModalOpen, setResetModalOpen] = useState(false);

  useEffect(() => {
    const param = searchParams.get("tab");
    if (param === "settings") {
      setActiveTab("account");
    } else if (["preferences", "library", "account"].includes(param)) {
      setActiveTab(param);
    }
  }, [searchParams]);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem(USER_INFO_KEY);
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        if (parsed?.name) {
          setUserName(parsed.name);
          setNameInput(parsed.name);
        }
      }
      setWatchlistItems(getWatchlist());
      setRatings(getRatings());
    } catch (error) {
      console.error("[CueNext] Load profile error:", error);
    }
  }, []);

  useEffect(() => {
    const handleAvatarUpdate = (e) => {
      setAvatar(e?.detail || getUserAvatar());
    };
    window.addEventListener("cuenext_avatar_changed", handleAvatarUpdate);
    return () => window.removeEventListener("cuenext_avatar_changed", handleAvatarUpdate);
  }, []);

  const hasUnsavedPrefs = useMemo(() => {
    if (Number(minRating) !== Number(savedPrefs.minRating)) return true;
    if (selectedGenres.length !== savedPrefs.genres.length) return true;
    const savedSet = new Set(savedPrefs.genres);
    return selectedGenres.some((g) => !savedSet.has(g));
  }, [selectedGenres, minRating, savedPrefs]);

  // Real stats computed strictly from local data
  const libraryStats = useMemo(() => {
    const movies = watchlistItems.filter((i) => i.media_type !== "tv" && i.type !== "tv").length;
    const series = watchlistItems.length - movies;
    const ratedCount = ratings.length;
    const avgRating =
      ratedCount > 0
        ? (ratings.reduce((sum, r) => sum + Number(r.rating || 0), 0) / ratedCount).toFixed(1)
        : "—";
    return { total: watchlistItems.length, movies, series, ratedCount, avgRating };
  }, [watchlistItems, ratings]);

  const userDisplayName = userName || fallbackName;
  const userEmail = user?.email || "";
  const userPhoto = user?.photoURL || null;
  const isGoogleUser = user?.providerData?.some((p) => p.providerId === "google.com");
  const userInitials =
    userDisplayName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "CM";

  function handleTabChange(tab) {
    setActiveTab(tab);
    setSearchParams({ tab });
  }

  function toggleGenre(genre) {
    setSelectedGenres((current) =>
      current.includes(genre) ? current.filter((g) => g !== genre) : [...current, genre]
    );
  }

  function handleSavePreferences() {
    const next = { genres: selectedGenres, minRating: Number(minRating) };
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      setSavedPrefs(next);
      showToast("Preferences saved", { type: "success" });
    } catch {
      showToast("Could not save preferences", { type: "error" });
    }
  }

  function handleDiscardPreferences() {
    setSelectedGenres(savedPrefs.genres);
    setMinRating(savedPrefs.minRating);
  }

  function handleNameSubmit(e) {
    e.preventDefault();
    const trimmed = nameInput.trim() || fallbackName;
    setUserName(trimmed);
    setIsEditingName(false);
    try {
      localStorage.setItem(USER_INFO_KEY, JSON.stringify({ name: trimmed }));
      showToast("Display name updated", { type: "success" });
    } catch {
      showToast("Could not update name", { type: "error" });
    }
  }

  async function handlePasswordReset() {
    if (!user?.email) return;
    try {
      await resetPassword(user.email);
      showToast(`Reset link sent to ${user.email}`, { type: "success" });
    } catch {
      showToast("Failed to send reset link", { type: "error" });
    }
  }

  function handleExportData() {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        preferences: readSavedPrefs(),
        watchlist: getWatchlist(),
        ratings: getRatings(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cuenext-library.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Library exported to JSON", { type: "success" });
    } catch {
      showToast("Could not export data", { type: "error" });
    }
  }

  function handleImportData(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || "{}"));
        if (Array.isArray(data.watchlist)) {
          localStorage.setItem(WATCHLIST_KEY, JSON.stringify(data.watchlist));
          setWatchlistItems(data.watchlist);
        }
        if (Array.isArray(data.ratings)) {
          localStorage.setItem(RATINGS_KEY, JSON.stringify(data.ratings));
          setRatings(data.ratings);
        }
        if (data.preferences && typeof data.preferences === "object") {
          const prefs = {
            genres: Array.isArray(data.preferences.genres) ? data.preferences.genres : [],
            minRating: Number(data.preferences.minRating || 0),
          };
          localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
          setSavedPrefs(prefs);
          setSelectedGenres(prefs.genres);
          setMinRating(prefs.minRating);
        }
        showToast("Library imported", { type: "success" });
      } catch {
        showToast("Invalid backup file", { type: "error" });
      } finally {
        event.target.value = "";
      }
    };
    reader.readAsText(file);
  }

  function handleResetAccountData() {
    try {
      localStorage.removeItem(WATCHLIST_KEY);
      localStorage.removeItem(PREFS_KEY);
      localStorage.removeItem(RATINGS_KEY);
      setWatchlistItems([]);
      setRatings([]);
      setSavedPrefs({ genres: [], minRating: 0 });
      setSelectedGenres([]);
      setMinRating(0);
      setResetModalOpen(false);
      showToast("Local library and preferences cleared");
    } catch {
      showToast("Could not reset data", { type: "error" });
    }
  }

  return (
    <div className="cm-profile-page">
      <Navbar />

      {avatarModalOpen && (
        <AvatarPickerModal
          currentAvatar={avatar}
          onClose={() => setAvatarModalOpen(false)}
          onSelectAvatar={(newAvatar) => {
            setAvatar(newAvatar);
            setAvatarModalOpen(false);
            showToast("Avatar updated", { type: "success" });
          }}
        />
      )}

      <main className="cm-profile-main">
        {/* Clean Profile Header */}
        <header className="cm-profile-header">
          <div className="cm-profile-identity">
            <button
              type="button"
              className="cm-profile-avatar-btn"
              onClick={() => setAvatarModalOpen(true)}
              aria-label="Change avatar"
              title="Change avatar"
            >
              {userPhoto ? (
                <img src={userPhoto} alt={userDisplayName} className="cm-profile-avatar-img" />
              ) : avatar?.type === "preset" && avatar?.svg ? (
                <div
                  className="cm-profile-avatar-preset"
                  dangerouslySetInnerHTML={{ __html: avatar.svg }}
                />
              ) : (
                <div className="cm-profile-avatar-initials">{userInitials}</div>
              )}
              <span className="cm-avatar-edit-overlay" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="14" height="14">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
              </span>
            </button>

            <div className="cm-profile-info-block">
              {isEditingName ? (
                <form onSubmit={handleNameSubmit} className="cm-name-edit-form">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="cm-name-input"
                    aria-label="Display name"
                    autoFocus
                  />
                  <button type="submit" className="cm-name-save-btn">
                    Save
                  </button>
                  <button
                    type="button"
                    className="cm-name-cancel-btn"
                    onClick={() => {
                      setNameInput(userName);
                      setIsEditingName(false);
                    }}
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="cm-profile-name-row">
                  <h1 className="cm-profile-display-name">{userDisplayName}</h1>
                  <button
                    type="button"
                    className="cm-edit-name-btn"
                    onClick={() => setIsEditingName(true)}
                    aria-label="Edit display name"
                    title="Edit name"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" width="15" height="15">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                  </button>
                </div>
              )}

              <div className="cm-profile-email">{userEmail}</div>
            </div>
          </div>

          <div className="cm-profile-quick-stats tabular-nums">
            <div className="cm-quick-stat">
              <strong>{libraryStats.total}</strong>
              <span>Saved</span>
            </div>
            <div className="cm-quick-stat">
              <strong>{libraryStats.ratedCount}</strong>
              <span>Rated</span>
            </div>
            <div className="cm-quick-stat">
              <strong>{selectedGenres.length}</strong>
              <span>Genres</span>
            </div>
          </div>
        </header>

        {/* 3 Focused Tabs */}
        <nav className="cm-profile-tabs" aria-label="Profile sections">
          <button
            type="button"
            className={`cm-profile-tab ${activeTab === "preferences" ? "active" : ""}`}
            onClick={() => handleTabChange("preferences")}
          >
            Preferences
          </button>
          <button
            type="button"
            className={`cm-profile-tab ${activeTab === "library" ? "active" : ""}`}
            onClick={() => handleTabChange("library")}
          >
            Library & ratings
          </button>
          <button
            type="button"
            className={`cm-profile-tab ${activeTab === "account" ? "active" : ""}`}
            onClick={() => handleTabChange("account")}
          >
            Account
          </button>
        </nav>

        {/* TAB 1: PREFERENCES (only controls that actually work) */}
        {activeTab === "preferences" && (
          <section className="cm-tab-content">
            <div className="cm-profile-panel">
              <div className="cm-panel-header-row">
                <div>
                  <h2>Favorite genres</h2>
                  <p>Used to tailor recommendations on Home and For You.</p>
                </div>
                {selectedGenres.length > 0 && (
                  <button
                    type="button"
                    className="cm-text-link-btn"
                    onClick={() => setSelectedGenres([])}
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div className="cm-genre-chips-grid">
                {GENRES.map((genre) => {
                  const isSelected = selectedGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      className={`cm-genre-chip ${isSelected ? "selected" : ""}`}
                      onClick={() => toggleGenre(genre)}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>

              <div className="cm-pref-divider" />

              <div className="cm-pref-row">
                <div className="cm-pref-row-copy">
                  <label htmlFor="min-rating-slider">Minimum rating filter</label>
                  <p>Prefer higher-rated suggestions in recommendations.</p>
                </div>
                <div className="cm-slider-group">
                  <input
                    id="min-rating-slider"
                    type="range"
                    min="0"
                    max="9"
                    step="0.5"
                    value={minRating}
                    onChange={(e) => setMinRating(Number(e.target.value))}
                    className="cm-range-slider"
                  />
                  <span className="cm-slider-value tabular-nums">
                    {minRating > 0 ? `${minRating.toFixed(1)}+` : "Any"}
                  </span>
                </div>
              </div>

              <div className="cm-panel-footer-actions">
                <div className="cm-save-group">
                  <button
                    type="button"
                    className="cm-primary-save-btn"
                    onClick={handleSavePreferences}
                    disabled={!hasUnsavedPrefs}
                  >
                    Save preferences
                  </button>
                  {hasUnsavedPrefs && (
                    <button
                      type="button"
                      className="cm-secondary-btn"
                      onClick={handleDiscardPreferences}
                    >
                      Discard
                    </button>
                  )}
                </div>

                <Link to="/recommendations" className="cm-text-link-btn">
                  Open recommendations
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: LIBRARY & RATINGS (100% real local data) */}
        {activeTab === "library" && (
          <section className="cm-tab-content">
            <div className="cm-stats-cards-grid tabular-nums">
              <div className="cm-stat-card">
                <div className="cm-stat-value">{libraryStats.movies}</div>
                <div className="cm-stat-label">Saved movies</div>
              </div>
              <div className="cm-stat-card">
                <div className="cm-stat-value">{libraryStats.series}</div>
                <div className="cm-stat-label">Saved series</div>
              </div>
              <div className="cm-stat-card">
                <div className="cm-stat-value">{libraryStats.ratedCount}</div>
                <div className="cm-stat-label">Titles rated</div>
              </div>
              <div className="cm-stat-card">
                <div className="cm-stat-value">{libraryStats.avgRating}</div>
                <div className="cm-stat-label">Average rating</div>
              </div>
            </div>

            <div className="cm-profile-panel">
              <div className="cm-panel-header-row">
                <div>
                  <h2>Recently saved</h2>
                  <p>Quick access to titles in your watchlist.</p>
                </div>
                {watchlistItems.length > 0 && (
                  <Link to="/my-list" className="cm-text-link-btn">
                    Manage all ({watchlistItems.length})
                  </Link>
                )}
              </div>

              {watchlistItems.length === 0 ? (
                <div className="cm-empty-box">
                  <p>You haven&apos;t saved any titles yet.</p>
                  <button
                    type="button"
                    className="cm-primary-save-btn"
                    onClick={() => navigate("/explore/movies")}
                  >
                    Browse movies
                  </button>
                </div>
              ) : (
                <div className="cm-watchlist-grid">
                  {watchlistItems.slice(0, 6).map((movie) => (
                    <MovieCard
                      key={`profile-wl-${movie.id}`}
                      movie={movie}
                      onWatchlistChange={() => setWatchlistItems(getWatchlist())}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 3: ACCOUNT & DATA BACKUP */}
        {activeTab === "account" && (
          <section className="cm-tab-content">
            <div className="cm-profile-panel">
              <div className="cm-panel-header">
                <h2>Account</h2>
                <p>Manage your sign-in method and session.</p>
              </div>

              <div className="cm-settings-list">
                <div className="cm-settings-row">
                  <div>
                    <strong>Email</strong>
                    <p>{userEmail}</p>
                  </div>
                </div>

                <div className="cm-settings-row">
                  <div>
                    <strong>Sign-in method</strong>
                    <p>{isGoogleUser ? "Google" : "Email and password"}</p>
                  </div>
                </div>

                {!isGoogleUser && (
                  <div className="cm-settings-row">
                    <div>
                      <strong>Password</strong>
                      <p>Send a password reset link to your email.</p>
                    </div>
                    <button
                      type="button"
                      className="cm-secondary-btn"
                      onClick={handlePasswordReset}
                    >
                      Send reset link
                    </button>
                  </div>
                )}

                <div className="cm-settings-row">
                  <div>
                    <strong>Session</strong>
                    <p>Sign out of CueNext on this browser.</p>
                  </div>
                  <button
                    type="button"
                    className="cm-secondary-btn danger-text"
                    onClick={async () => {
                      await signOut();
                      navigate("/login", { replace: true });
                    }}
                  >
                    Sign out
                  </button>
                </div>
              </div>
            </div>

            <div className="cm-profile-panel">
              <div className="cm-panel-header">
                <h2>Data & backup</h2>
                <p>Your watchlist, ratings, and preferences are stored locally in this browser.</p>
              </div>

              <div className="cm-settings-list">
                <div className="cm-settings-row">
                  <div>
                    <strong>Export library</strong>
                    <p>Download your saved titles, ratings, and genre preferences as JSON.</p>
                  </div>
                  <button
                    type="button"
                    className="cm-secondary-btn"
                    onClick={handleExportData}
                  >
                    Export JSON
                  </button>
                </div>

                <div className="cm-settings-row">
                  <div>
                    <strong>Import library</strong>
                    <p>Restore a previously exported CueNext backup file.</p>
                  </div>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportData}
                    hidden
                  />
                  <button
                    type="button"
                    className="cm-secondary-btn"
                    onClick={() => importInputRef.current?.click()}
                  >
                    Import JSON
                  </button>
                </div>

                <div className="cm-settings-row">
                  <div>
                    <strong>Reset local data</strong>
                    <p>Clear your saved watchlist, ratings, and genre preferences from this device.</p>
                  </div>
                  <button
                    type="button"
                    className="cm-danger-btn"
                    onClick={() => setResetModalOpen(true)}
                  >
                    Reset data
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {resetModalOpen && (
        <div
          className="cm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Reset local data confirmation"
          onClick={() => setResetModalOpen(false)}
        >
          <div className="cm-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <h3>Reset local data?</h3>
            <p>
              This clears your saved watchlist, ratings, and genre preferences from this browser. This cannot be undone.
            </p>
            <div className="cm-modal-actions">
              <button
                type="button"
                className="cm-secondary-btn"
                onClick={() => setResetModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="cm-danger-btn solid"
                onClick={handleResetAccountData}
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
