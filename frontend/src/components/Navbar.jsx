import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getUserAvatar } from "../utils/avatars";
import "./Navbar.css";

const navItems = [
  { label: "Home", path: "/home" },
  { label: "Movies", path: "/explore/movies" },
  { label: "Series", path: "/explore/tv-shows" },
  { label: "For You", path: "/recommendations" },
  { label: "My List", path: "/my-list" },
];

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut, isAuthenticated } = useAuth();
  const profileMenuRef = useRef(null);
  const searchInputRef = useRef(null);

  const [search, setSearch] = useState("");
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [avatar, setAvatar] = useState(() => getUserAvatar());

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleAvatarUpdate = (e) => {
      if (e?.detail) {
        setAvatar(e.detail);
      } else {
        setAvatar(getUserAvatar());
      }
    };
    window.addEventListener("cuenext_avatar_changed", handleAvatarUpdate);
    return () => window.removeEventListener("cuenext_avatar_changed", handleAvatarUpdate);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
        setSearchExpanded(false);
      } else if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)
      ) {
        event.preventDefault();
        setSearchExpanded(true);
        setTimeout(() => searchInputRef.current?.focus(), 60);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSignOut = async () => {
    try {
      setProfileOpen(false);
      await signOut();
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("[CueNext] Sign out error:", err);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = search.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    setSearchExpanded(false);
  };

  const isActive = (path) => {
    if (path === "/home" || path === "/") {
      return location.pathname === "/" || location.pathname === "/home";
    }
    return location.pathname === path || location.pathname.startsWith(path);
  };

  const userDisplayName = user?.displayName || user?.email?.split("@")[0] || "Member";
  const userEmail = user?.email || "";
  const userInitials =
    userDisplayName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "CM";

  const userPhoto = user?.photoURL || null;

  return (
    <>
      <header className={`cm-navbar ${isScrolled ? "scrolled" : ""}`}>
        <div className="cm-navbar-inner">
          <div className="cm-brand">
            <Link to="/home" className="cm-logo" aria-label="CueNext Home">
              <svg
                className="cm-logo-mark"
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M5 4.2c0-.9.98-1.46 1.76-.99l13.2 7.8c.76.45.76 1.53 0 1.98l-13.2 7.8C5.98 21.26 5 20.7 5 19.8V4.2z" />
              </svg>
              <span className="cm-logo-text">
                <span className="logo-cue">Cue</span>
                <span className="logo-next">Next</span>
              </span>
            </Link>

            <nav className="cm-desktop-nav" aria-label="Main navigation">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`cm-nav-link ${isActive(item.path) ? "active" : ""}`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="cm-nav-actions">
            <form
              onSubmit={handleSearchSubmit}
              className={`cm-nav-search-form ${searchExpanded ? "expanded" : ""}`}
            >
              <button
                type="button"
                className="cm-nav-search-btn"
                onClick={() => {
                  const next = !searchExpanded;
                  setSearchExpanded(next);
                  if (next) {
                    setTimeout(() => searchInputRef.current?.focus(), 80);
                  }
                }}
                aria-label="Search movies and series"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18">
                  <circle cx="11" cy="11" r="7.5" />
                  <line x1="20" y1="20" x2="16.4" y2="16.4" />
                </svg>
              </button>

              <input
                ref={searchInputRef}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search titles, genres"
                className="cm-nav-search-input"
                aria-label="Search CueNext"
              />

              {search && (
                <button
                  type="button"
                  className="cm-nav-search-clear"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" width="14" height="14">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </form>

            {isAuthenticated ? (
              <div className="cm-profile-menu-wrap" ref={profileMenuRef}>
                <button
                  type="button"
                  className={`cm-avatar-btn ${profileOpen ? "open" : ""}`}
                  onClick={() => setProfileOpen((prev) => !prev)}
                  aria-expanded={profileOpen}
                  aria-haspopup="true"
                  aria-label="User profile menu"
                >
                  {userPhoto ? (
                    <img src={userPhoto} alt={userDisplayName} className="cm-avatar-img" />
                  ) : avatar?.type === "preset" && avatar?.svg ? (
                    <div
                      className="cm-avatar-preset"
                      dangerouslySetInnerHTML={{ __html: avatar.svg }}
                    />
                  ) : (
                    <div className="cm-avatar-initials">{userInitials}</div>
                  )}
                  <svg
                    className={`cm-avatar-arrow ${profileOpen ? "rotate" : ""}`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    width="14"
                    height="14"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {profileOpen && (
                  <div className="cm-profile-dropdown" role="menu">
                    <div className="cm-dropdown-user-header">
                      <div className="cm-dropdown-avatar">
                        {userPhoto ? (
                          <img src={userPhoto} alt="" />
                        ) : (
                          <div className="cm-avatar-initials-lg">{userInitials}</div>
                        )}
                      </div>
                      <div className="cm-dropdown-user-details">
                        <div className="cm-dropdown-name">{userDisplayName}</div>
                        <div className="cm-dropdown-email">{userEmail}</div>
                      </div>
                    </div>

                    <div className="cm-dropdown-divider" />

                    <Link
                      to="/profile"
                      className="cm-dropdown-item"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="16" height="16">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      <span>Profile & Taste</span>
                    </Link>

                    <Link
                      to="/my-list"
                      className="cm-dropdown-item"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="16" height="16">
                        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                      </svg>
                      <span>My List</span>
                    </Link>

                    <Link
                      to="/recommendations"
                      className="cm-dropdown-item"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="16" height="16">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                      <span>Recommendations</span>
                    </Link>

                    <Link
                      to="/profile?tab=settings"
                      className="cm-dropdown-item"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="16" height="16">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                      </svg>
                      <span>Account Settings</span>
                    </Link>

                    <div className="cm-dropdown-divider" />

                    <button
                      type="button"
                      className="cm-dropdown-item signout"
                      onClick={handleSignOut}
                      role="menuitem"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="16" height="16">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="cm-nav-signin-btn">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <nav className="cm-mobile-nav" aria-label="Mobile bottom navigation">
        <Link to="/home" className={`cm-mobile-nav-item ${isActive("/home") ? "active" : ""}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" width="20" height="20">
            <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1V9.5z" />
          </svg>
          <span>Home</span>
        </Link>

        <Link to="/explore/movies" className={`cm-mobile-nav-item ${isActive("/explore/movies") ? "active" : ""}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" width="20" height="20">
            <rect x="2" y="3" width="20" height="18" rx="2" />
            <line x1="7" y1="3" x2="7" y2="21" />
            <line x1="17" y1="3" x2="17" y2="21" />
            <line x1="2" y1="12" x2="22" y2="12" />
          </svg>
          <span>Movies</span>
        </Link>

        <Link to="/explore/tv-shows" className={`cm-mobile-nav-item ${isActive("/explore/tv-shows") ? "active" : ""}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" width="20" height="20">
            <rect x="2" y="7" width="20" height="14" rx="2" />
            <polyline points="17 2 12 7 7 2" />
          </svg>
          <span>Series</span>
        </Link>

        <Link to="/my-list" className={`cm-mobile-nav-item ${isActive("/my-list") ? "active" : ""}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" width="20" height="20">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          <span>My List</span>
        </Link>

        <Link to="/profile" className={`cm-mobile-nav-item ${isActive("/profile") ? "active" : ""}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" width="20" height="20">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span>Profile</span>
        </Link>
      </nav>
    </>
  );
}
