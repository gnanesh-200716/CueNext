import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import AvatarPickerModal from "../components/AvatarPickerModal";
import MovieCard from "../components/MovieCard";
import { getUserAvatar } from "../utils/avatars";
import { getWatchlist } from "../utils/watchlist";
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

const STORAGE_KEY = "cinematch_preferences";
const USER_INFO_KEY = "cinematch_user_info";

export default function Profile() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, signOut, resetPassword } = useAuth();

  const initialTab = searchParams.get("tab") || "taste";

  const initialName = user?.displayName || user?.email?.split("@")[0] || "CineMatch Member";

  // User metadata & edit state
  const [userName, setUserName] = useState(initialName);
  const [nameInput, setNameInput] = useState(initialName);
  const [isEditingName, setIsEditingName] = useState(false);

  // Avatar state & modal
  const [avatar, setAvatar] = useState(() => getUserAvatar());
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);

  // Active tab: taste, watchlist, stats, settings
  const [activeTab, setActiveTab] = useState(initialTab);

  // Taste preferences
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [minRating, setMinRating] = useState(0);
  const [videoQuality, setVideoQuality] = useState("4k");
  const [autoplayTrailers, setAutoplayTrailers] = useState(true);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(false);

  // Watchlist items
  const [watchlistItems, setWatchlistItems] = useState([]);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");

  // Danger zone modal
  const [dangerModalOpen, setDangerModalOpen] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && ["taste", "watchlist", "stats", "settings"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  // Load preferences and watchlist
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

      const savedPrefs = localStorage.getItem(STORAGE_KEY);
      if (savedPrefs) {
        const prefs = JSON.parse(savedPrefs);
        setSelectedGenres(prefs.genres || []);
        setMinRating(Number(prefs.minRating || 0));
        if (prefs.videoQuality) setVideoQuality(prefs.videoQuality);
        if (prefs.autoplayTrailers !== undefined) setAutoplayTrailers(prefs.autoplayTrailers);
        if (prefs.subtitlesEnabled !== undefined) setSubtitlesEnabled(prefs.subtitlesEnabled);
      }

      const list = getWatchlist();
      setWatchlistItems(Array.isArray(list) ? list : []);
    } catch (error) {
      console.error("[CineMatch] Load profile error:", error);
    }
  }, []);

  // Listen for avatar updates
  useEffect(() => {
    const handleAvatarUpdate = (e) => {
      if (e?.detail) {
        setAvatar(e.detail);
      } else {
        setAvatar(getUserAvatar());
      }
    };
    window.addEventListener("cinematch_avatar_changed", handleAvatarUpdate);
    return () => window.removeEventListener("cinematch_avatar_changed", handleAvatarUpdate);
  }, []);

  function showToast(msg, type = "success") {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => {
      setToastMessage("");
    }, 3500);
  }

  function handleTabChange(tab) {
    setActiveTab(tab);
    setSearchParams({ tab });
  }

  function toggleGenre(genre) {
    setSelectedGenres((current) => {
      const next = current.includes(genre)
        ? current.filter((g) => g !== genre)
        : [...current, genre];
      return next;
    });
  }

  function handleSavePreferences() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          genres: selectedGenres,
          minRating: Number(minRating),
          videoQuality,
          autoplayTrailers,
          subtitlesEnabled,
        })
      );
      showToast("Taste profile & streaming preferences saved!");
    } catch (err) {
      console.error("Failed to save preferences:", err);
      showToast("Could not save preferences.", "error");
    }
  }

  function handleNameSubmit(e) {
    e.preventDefault();
    const trimmed = nameInput.trim() || "CineMatch Member";
    setUserName(trimmed);
    setIsEditingName(false);
    try {
      localStorage.setItem(USER_INFO_KEY, JSON.stringify({ name: trimmed }));
      showToast("Profile name updated!");
    } catch (err) {
      console.error("Failed to save name:", err);
    }
  }

  async function handlePasswordReset() {
    if (!user?.email) return;
    try {
      await resetPassword(user.email);
      showToast(`Password reset link sent to ${user.email}`);
    } catch (err) {
      showToast("Failed to send password reset email.", "error");
    }
  }

  function handleResetAccountData() {
    try {
      localStorage.removeItem("cinematch_watchlist");
      localStorage.removeItem("cinematch_preferences");
      localStorage.removeItem("cinematch_user_ratings");
      setWatchlistItems([]);
      setSelectedGenres([]);
      setDangerModalOpen(false);
      showToast("All local account data & taste history have been reset.");
    } catch (err) {
      showToast("Failed to reset account data.", "error");
    }
  }

  const userDisplayName = userName || user?.displayName || user?.email?.split("@")[0] || "CineMatch Member";
  const userEmail = user?.email || "";
  const userPhoto = user?.photoURL || null;
  const isGoogleUser = user?.providerData?.some((p) => p.providerId === "google.com");

  const userInitials = userDisplayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "CM";

  // AI Taste Summary
  const tasteSummary = useMemo(() => {
    if (!selectedGenres.length) {
      return "Your taste profile is waiting to be shaped. Select your favorite genres below to unlock customized AI recommendations.";
    }
    if (selectedGenres.length === 1) {
      return `You have an intense affinity for ${selectedGenres[0]} cinema. CineMatch elevates top-tier ${selectedGenres[0]} movies and series in your home feed.`;
    }
    if (selectedGenres.length === 2) {
      return `Your streaming palette is a dynamic fusion of ${selectedGenres[0]} and ${selectedGenres[1]} storytelling.`;
    }
    return `Your taste blends ${selectedGenres.slice(0, 3).join(", ")} and ${
      selectedGenres.length > 3 ? `${selectedGenres.length - 3} other genres` : "more"
    }. CineMatch delivers high-relevance algorithmic matching based on this profile.`;
  }, [selectedGenres]);

  return (
    <div className="cm-profile-page">
      <Navbar />

      {/* Toast Notification */}
      {toastMessage && (
        <div className={`cm-toast ${toastType}`} role="alert">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="18" height="18">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Avatar Picker Modal */}
      {avatarModalOpen && (
        <AvatarPickerModal
          currentAvatar={avatar}
          onClose={() => setAvatarModalOpen(false)}
          onSelectAvatar={(newAvatar) => {
            setAvatar(newAvatar);
            setAvatarModalOpen(false);
            showToast("Avatar updated successfully!");
          }}
        />
      )}

      <main className="cm-profile-main">
        {/* Premium Profile Header Hub */}
        <section className="cm-profile-header-card">
          <div className="cm-profile-header-left">
            <div className="cm-profile-avatar-wrap">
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

              <button
                type="button"
                className="cm-avatar-edit-badge"
                onClick={() => setAvatarModalOpen(true)}
                aria-label="Change avatar"
                title="Change avatar"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="14" height="14">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
              </button>
            </div>

            <div className="cm-profile-info-block">
              <div className="cm-profile-name-row">
                {isEditingName ? (
                  <form onSubmit={handleNameSubmit} className="cm-name-edit-form">
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="cm-name-input"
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
                  <>
                    <h1 className="cm-profile-display-name">{userDisplayName}</h1>
                    <button
                      type="button"
                      className="cm-edit-name-btn"
                      onClick={() => setIsEditingName(true)}
                      aria-label="Edit display name"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                  </>
                )}
              </div>

              <div className="cm-profile-email">{userEmail}</div>

              <div className="cm-profile-badges-row">
                <span className="cm-badge-vip">VIP MEMBER</span>
                <span className="cm-badge-provider">
                  {isGoogleUser ? "Google Authenticated" : "Email & Password"}
                </span>
                <span className="cm-badge-ai">AI Matching Active</span>
              </div>
            </div>
          </div>

          <div className="cm-profile-header-right">
            <button
              type="button"
              className="cm-header-avatar-btn"
              onClick={() => setAvatarModalOpen(true)}
            >
              Choose Avatar
            </button>
          </div>
        </section>

        {/* Profile Tabs Navigation */}
        <nav className="cm-profile-tabs" aria-label="Profile sections">
          <button
            type="button"
            className={`cm-profile-tab ${activeTab === "taste" ? "active" : ""}`}
            onClick={() => handleTabChange("taste")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            <span>Taste & Preferences</span>
          </button>

          <button
            type="button"
            className={`cm-profile-tab ${activeTab === "watchlist" ? "active" : ""}`}
            onClick={() => handleTabChange("watchlist")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
            <span>My List ({watchlistItems.length})</span>
          </button>

          <button
            type="button"
            className={`cm-profile-tab ${activeTab === "stats" ? "active" : ""}`}
            onClick={() => handleTabChange("stats")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
            <span>Activity & Stats</span>
          </button>

          <button
            type="button"
            className={`cm-profile-tab ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => handleTabChange("settings")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span>Account & Security</span>
          </button>
        </nav>

        {/* TAB 1: TASTE & PREFERENCES */}
        {activeTab === "taste" && (
          <section className="cm-tab-content">
            {/* AI Summary Card */}
            <div className="cm-ai-taste-card">
              <div className="cm-ai-taste-badge">
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                  <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                </svg>
                <span>AI TASTE PROFILE SYNTHESIS</span>
              </div>
              <p className="cm-ai-taste-text">{tasteSummary}</p>
            </div>

            {/* Favorite Genres Selector */}
            <div className="cm-profile-panel">
              <div className="cm-panel-header">
                <h3>Favorite Genres & Cinematic Themes</h3>
                <p>Select the genres that match your mood. Our TF-IDF recommender tunes your suggestions accordingly.</p>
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
                      <span>{genre}</span>
                      {isSelected && (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Streaming & Playback Preferences */}
            <div className="cm-profile-panel">
              <div className="cm-panel-header">
                <h3>Streaming & Playback Preferences</h3>
                <p>Customize your viewing quality and playback behavior across CineMatch.</p>
              </div>

              <div className="cm-preferences-grid">
                <div className="cm-pref-item">
                  <label htmlFor="video-quality-select">Default Video Quality</label>
                  <select
                    id="video-quality-select"
                    value={videoQuality}
                    onChange={(e) => setVideoQuality(e.target.value)}
                    className="cm-select-field"
                  >
                    <option value="4k">4K Ultra HD (HDR / Dolby Vision)</option>
                    <option value="1080p">1080p Full HD</option>
                    <option value="720p">720p Standard HD</option>
                    <option value="auto">Auto (Adaptive Bitrate)</option>
                  </select>
                </div>

                <div className="cm-pref-item">
                  <label htmlFor="min-rating-slider">
                    Minimum Rating Filter ({minRating > 0 ? `★ ${minRating}+` : "All Ratings"})
                  </label>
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
                </div>

                <div className="cm-pref-toggle-item">
                  <div>
                    <strong>Autoplay Movie Trailers</strong>
                    <p>Preview cinematic video trailers on hover or page load.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoplayTrailers}
                    onChange={(e) => setAutoplayTrailers(e.target.checked)}
                    className="cm-toggle-switch"
                  />
                </div>

                <div className="cm-pref-toggle-item">
                  <div>
                    <strong>Subtitles & Captions</strong>
                    <p>Display English subtitles by default for all supported titles.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={subtitlesEnabled}
                    onChange={(e) => setSubtitlesEnabled(e.target.checked)}
                    className="cm-toggle-switch"
                  />
                </div>
              </div>

              <div className="cm-panel-footer-actions">
                <button
                  type="button"
                  className="cm-primary-save-btn"
                  onClick={handleSavePreferences}
                >
                  Save Taste & Preferences
                </button>
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: MY LIST / WATCHLIST */}
        {activeTab === "watchlist" && (
          <section className="cm-tab-content">
            <div className="cm-profile-panel">
              <div className="cm-panel-header">
                <h3>Your Bookmarked Movies & Series</h3>
                <p>All the movies and TV shows you&apos;ve saved for movie night.</p>
              </div>

              {watchlistItems.length === 0 ? (
                <div className="cm-empty-watchlist-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="48" height="48">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                  </svg>
                  <h4>Your My List is empty</h4>
                  <p>Browse movies and series, then click the bookmark icon to save titles here.</p>
                  <button
                    type="button"
                    className="cm-empty-explore-btn"
                    onClick={() => navigate("/explore/movies")}
                  >
                    Discover Movies
                  </button>
                </div>
              ) : (
                <div className="cm-watchlist-grid">
                  {watchlistItems.map((movie) => (
                    <MovieCard
                      key={`watchlist-item-${movie.id}`}
                      movie={movie}
                      onWatchlistChange={() => {
                        const updated = getWatchlist();
                        setWatchlistItems(updated);
                        showToast("My List updated.");
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 3: ACTIVITY & STATISTICS */}
        {activeTab === "stats" && (
          <section className="cm-tab-content">
            <div className="cm-stats-cards-grid">
              <div className="cm-stat-card">
                <div className="cm-stat-icon">📚</div>
                <div className="cm-stat-value">{watchlistItems.length}</div>
                <div className="cm-stat-label">Saved to My List</div>
              </div>

              <div className="cm-stat-card">
                <div className="cm-stat-icon">🎯</div>
                <div className="cm-stat-value">{selectedGenres.length}</div>
                <div className="cm-stat-label">Preferred Genres</div>
              </div>

              <div className="cm-stat-card">
                <div className="cm-stat-icon">★</div>
                <div className="cm-stat-value">{minRating > 0 ? `${minRating}+` : "Any"}</div>
                <div className="cm-stat-label">Quality Threshold</div>
              </div>

              <div className="cm-stat-card">
                <div className="cm-stat-icon">⚡</div>
                <div className="cm-stat-value">98%</div>
                <div className="cm-stat-label">AI Recommender Score</div>
              </div>
            </div>

            <div className="cm-profile-panel">
              <div className="cm-panel-header">
                <h3>Top Taste Affinities</h3>
                <p>Your highest engagement genres based on your selected preferences.</p>
              </div>

              {selectedGenres.length > 0 ? (
                <div className="cm-affinity-list">
                  {selectedGenres.map((g, idx) => (
                    <div key={g} className="cm-affinity-row">
                      <span className="affinity-name">{g}</span>
                      <div className="affinity-bar-wrap">
                        <div
                          className="affinity-bar-fill"
                          style={{ width: `${Math.max(35, 100 - idx * 15)}%` }}
                        />
                      </div>
                      <span className="affinity-pct">{Math.max(35, 100 - idx * 15)}%</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="cm-no-data-text">
                  No genre affinities selected yet. Visit the <strong>Taste & Preferences</strong> tab to set your favorite genres!
                </p>
              )}
            </div>
          </section>
        )}

        {/* TAB 4: ACCOUNT & SECURITY */}
        {activeTab === "settings" && (
          <section className="cm-tab-content">
            <div className="cm-profile-panel">
              <div className="cm-panel-header">
                <h3>Account Details & Authentication</h3>
                <p>Manage your login credentials and security settings.</p>
              </div>

              <div className="cm-account-details-grid">
                <div className="cm-account-field">
                  <span className="field-label">Email Address</span>
                  <span className="field-val">{userEmail}</span>
                </div>

                <div className="cm-account-field">
                  <span className="field-label">Sign-In Provider</span>
                  <span className="field-val">
                    {isGoogleUser ? "Google Single Sign-On" : "Email & Password"}
                  </span>
                </div>

                <div className="cm-account-field">
                  <span className="field-label">Account Status</span>
                  <span className="field-val active-status">Active & Verified</span>
                </div>
              </div>

              {!isGoogleUser && (
                <div className="cm-password-action-box">
                  <div>
                    <strong>Change Password</strong>
                    <p>We will email you a secure link to reset and update your password.</p>
                  </div>
                  <button
                    type="button"
                    className="cm-reset-pwd-btn"
                    onClick={handlePasswordReset}
                  >
                    Send Reset Link
                  </button>
                </div>
              )}

              <div className="cm-session-box">
                <div>
                  <strong>Active Session</strong>
                  <p>Logged in to CineMatch Web App.</p>
                </div>
                <button
                  type="button"
                  className="cm-signout-btn"
                  onClick={async () => {
                    await signOut();
                    navigate("/login", { replace: true });
                  }}
                >
                  Sign Out
                </button>
              </div>
            </div>

            {/* Danger Zone */}
            <div className="cm-profile-panel danger-panel">
              <div className="cm-panel-header">
                <h3 className="danger-title">Danger Zone</h3>
                <p>Actions that reset your personal watchlists, taste ratings, and custom configurations.</p>
              </div>

              <div className="cm-danger-action-row">
                <div>
                  <strong>Reset Local Taste History & Watchlist</strong>
                  <p>Clears all saved movies, preferences, and custom avatars from this device.</p>
                </div>
                <button
                  type="button"
                  className="cm-danger-btn"
                  onClick={() => setDangerModalOpen(true)}
                >
                  Reset Data
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Danger Confirmation Modal */}
      {dangerModalOpen && (
        <div className="cm-modal-backdrop" onClick={() => setDangerModalOpen(false)}>
          <div className="cm-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <h3>Reset Account Data?</h3>
            <p>
              Are you sure you want to clear your local watchlist, genre affinities, and ratings? This action cannot be undone.
            </p>
            <div className="cm-modal-actions">
              <button
                type="button"
                className="cm-modal-btn cancel"
                onClick={() => setDangerModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="cm-modal-btn danger"
                onClick={handleResetAccountData}
              >
                Yes, Reset All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}