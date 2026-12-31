import { useEffect, useState, useRef } from "react";
import { API_URL } from "../config/api";
import "./TvSeasonsSection.css";

const FALLBACK_STILL = "https://via.placeholder.com/640x360?text=CueNext+Episode";

export default function TvSeasonsSection({ tvId, seasons = [], numberOfSeasons, numberOfEpisodes }) {
  // Filter and prepare valid seasons list
  const validSeasons = Array.isArray(seasons) && seasons.length > 0 ? seasons : [];

  // Determine initial season number: prefer Season 1, otherwise first season in list
  const getInitialSeasonNumber = () => {
    if (!validSeasons.length) return 1;
    const season1 = validSeasons.find((s) => s.season_number === 1);
    if (season1) return 1;
    return validSeasons[0].season_number ?? 1;
  };

  const [selectedSeasonNumber, setSelectedSeasonNumber] = useState(getInitialSeasonNumber);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Episodes state & per-season cache
  const [seasonCache, setSeasonCache] = useState({});
  const [currentSeasonData, setCurrentSeasonData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Update initial season if TV ID changes
  useEffect(() => {
    const initialNum = getInitialSeasonNumber();
    setSelectedSeasonNumber(initialNum);
    setSeasonCache({});
  }, [tvId]);

  // Fetch episodes whenever tvId or selectedSeasonNumber changes
  useEffect(() => {
    if (!tvId) return;

    // Check if season is already in cache
    if (seasonCache[selectedSeasonNumber]) {
      setCurrentSeasonData(seasonCache[selectedSeasonNumber]);
      setLoading(false);
      setError("");
      return;
    }

    fetchSeasonEpisodes(selectedSeasonNumber);
  }, [tvId, selectedSeasonNumber]);

  async function fetchSeasonEpisodes(seasonNum) {
    try {
      setLoading(true);
      setError("");

      const res = await fetch(`${API_URL}/api/tmdb/tv/${tvId}/season/${seasonNum}`);
      if (!res.ok) {
        throw new Error(`Failed to load Season ${seasonNum} episodes.`);
      }

      const data = await res.json();
      setCurrentSeasonData(data);
      // Cache the result
      setSeasonCache((prev) => ({
        ...prev,
        [seasonNum]: data,
      }));
    } catch (err) {
      console.error("Season fetch error:", err);
      setError("Unable to load episodes. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Find meta for current selected season
  const selectedSeasonMeta =
    validSeasons.find((s) => s.season_number === selectedSeasonNumber) ||
    currentSeasonData || {
      name: `Season ${selectedSeasonNumber}`,
      episode_count: currentSeasonData?.episodes?.length || 0,
      season_number: selectedSeasonNumber,
    };

  const episodes = currentSeasonData?.episodes || [];
  const seasonPoster = selectedSeasonMeta.poster || (selectedSeasonMeta.poster_path ? `https://image.tmdb.org/t/p/w500${selectedSeasonMeta.poster_path}` : null);
  const seasonAirYear = selectedSeasonMeta.air_date ? selectedSeasonMeta.air_date.slice(0, 4) : "";

  function formatAirDate(dateStr) {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  }

  function formatEpisodeNumber(num) {
    if (num === undefined || num === null) return "";
    return num < 10 ? `0${num}` : `${num}`;
  }

  return (
    <section className="tv-seasons-section">
      {/* Section Header & Season Dropdown */}
      <div className="tv-seasons-header">
        <div className="tv-seasons-title-wrap">
          <span className="tv-seasons-kicker">EPISODES GUIDE</span>
          <h2 className="tv-seasons-heading">Seasons & Episodes</h2>
          <span className="tv-seasons-series-summary">
            {numberOfSeasons ? `${numberOfSeasons} Season${numberOfSeasons > 1 ? "s" : ""}` : ""}
            {numberOfSeasons && numberOfEpisodes ? " • " : ""}
            {numberOfEpisodes ? `${numberOfEpisodes} Total Episodes` : ""}
          </span>
        </div>

        {/* Season Selector Dropdown */}
        {validSeasons.length > 1 && (
          <div className="season-selector-wrapper" ref={dropdownRef}>
            <button
              type="button"
              className={`season-selector-button ${dropdownOpen ? "open" : ""}`}
              onClick={() => setDropdownOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={dropdownOpen}
            >
              <span className="season-btn-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
                  <polyline points="17 2 12 7 7 2" />
                </svg>
              </span>
              <span className="season-btn-text">
                {selectedSeasonMeta.name || `Season ${selectedSeasonNumber}`}
              </span>
              <svg
                className={`season-arrow-icon ${dropdownOpen ? "rotate" : ""}`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                width="16"
                height="16"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {dropdownOpen && (
              <ul className="season-dropdown-menu" role="listbox">
                {validSeasons.map((s) => {
                  const sNum = s.season_number ?? 0;
                  const isSelected = sNum === selectedSeasonNumber;
                  const sName = s.name || (sNum === 0 ? "Specials" : `Season ${sNum}`);
                  const sYear = s.air_date ? s.air_date.slice(0, 4) : "";

                  return (
                    <li
                      key={`season-opt-${s.id || sNum}`}
                      className={`season-dropdown-item ${isSelected ? "selected" : ""}`}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        setSelectedSeasonNumber(sNum);
                        setDropdownOpen(false);
                      }}
                    >
                      <div className="season-item-left">
                        <span className="season-item-name">{sName}</span>
                        <div className="season-item-sub">
                          {s.episode_count ? `${s.episode_count} Episodes` : "Episodes"}
                          {sYear ? ` • ${sYear}` : ""}
                        </div>
                      </div>
                      {isSelected && <span className="season-item-check">✓</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Season Overview & Banner (if available) */}
      {(selectedSeasonMeta.overview || seasonPoster) && (
        <div className="season-overview-banner">
          {seasonPoster && (
            <div className="season-poster-thumb">
              <img src={seasonPoster} alt={selectedSeasonMeta.name || "Season"} loading="lazy" />
            </div>
          )}
          <div className="season-overview-text">
            <div className="season-banner-meta">
              <span className="season-banner-title">{selectedSeasonMeta.name || `Season ${selectedSeasonNumber}`}</span>
              {selectedSeasonMeta.episode_count ? (
                <span className="season-banner-pill">{selectedSeasonMeta.episode_count} Episodes</span>
              ) : null}
              {seasonAirYear && <span className="season-banner-year">{seasonAirYear}</span>}
              {selectedSeasonMeta.vote_average ? (
                <span className="season-banner-rating">★ {Number(selectedSeasonMeta.vote_average).toFixed(1)}</span>
              ) : null}
            </div>
            {selectedSeasonMeta.overview ? (
              <p className="season-banner-desc">{selectedSeasonMeta.overview}</p>
            ) : null}
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="episodes-loading-container">
          <div className="episodes-skeleton-list">
            {[1, 2, 3, 4].map((n) => (
              <div key={`skel-${n}`} className="episode-skeleton-card">
                <div className="skeleton-thumb" />
                <div className="skeleton-content">
                  <div className="skeleton-line title" />
                  <div className="skeleton-line meta" />
                  <div className="skeleton-line text" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="episodes-error-box">
          <div className="episodes-error-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="34" height="34">
              <circle cx="12" cy="12" r="9" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <h4>{error}</h4>
          <p>There was an issue fetching episode details from TMDB.</p>
          <button
            type="button"
            className="retry-season-btn"
            onClick={() => fetchSeasonEpisodes(selectedSeasonNumber)}
          >
            Retry Season {selectedSeasonNumber}
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && episodes.length === 0 && (
        <div className="episodes-empty-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="44" height="44">
            <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
            <polyline points="17 2 12 7 7 2" />
          </svg>
          <h4>No episodes listed for this season</h4>
          <p>Episode metadata has not been published yet on TMDB.</p>
        </div>
      )}

      {/* Episodes List */}
      {!loading && !error && episodes.length > 0 && (
        <div className="episodes-list">
          {episodes.map((ep) => {
            const epNumberStr = formatEpisodeNumber(ep.episode_number);
            const epStill = ep.still || (ep.still_path ? `https://image.tmdb.org/t/p/w500${ep.still_path}` : FALLBACK_STILL);
            const airDateFormatted = formatAirDate(ep.air_date);
            const epRating = ep.rating ?? ep.vote_average;

            return (
              <article key={`ep-${ep.id || ep.episode_number}`} className="episode-card">
                {/* Episode Image Thumbnail */}
                <div className="episode-thumbnail-box">
                  <img
                    src={epStill}
                    alt={ep.name || `Episode ${ep.episode_number}`}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_STILL;
                    }}
                  />
                  <div className="episode-play-overlay">
                    <div className="episode-play-icon">
                      <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </svg>
                    </div>
                  </div>

                  {ep.runtime ? (
                    <span className="episode-duration-pill">{ep.runtime} min</span>
                  ) : null}
                </div>

                {/* Episode Information */}
                <div className="episode-content-box">
                  <div className="episode-header-row">
                    <div className="episode-num-title-wrap">
                      <span className="episode-number-badge">{epNumberStr}</span>
                      <h3 className="episode-title">{ep.name || `Episode ${ep.episode_number}`}</h3>
                    </div>

                    <div className="episode-meta-badges">
                      {epRating ? (
                        <span className="episode-rating-badge">★ {Number(epRating).toFixed(1)}</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="episode-meta-row">
                    {airDateFormatted && (
                      <span className="episode-meta-tag">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                        {airDateFormatted}
                      </span>
                    )}

                    {ep.runtime ? (
                      <span className="episode-meta-tag">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 16 14" />
                        </svg>
                        {ep.runtime} min
                      </span>
                    ) : null}
                  </div>

                  <p className="episode-overview">
                    {ep.overview || "No detailed episode summary provided for this broadcast."}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

