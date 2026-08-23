import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getUserAvatar } from "../utils/avatars";
import "./Navbar.css";

const navItems = [
  { label: "Home", path: "/home" },
  { label: "Discover", path: "/explore/movies" },
  { label: "TV Shows", path: "/explore/tv-shows" },
  { label: "Recommendations", path: "/recommendations" },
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

  // Scroll listener for dynamic glassmorphism / darkening
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Sync custom avatar updates across tabs / components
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

  // Close menus on click outside or Escape key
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
      console.error("[CineMatch] Sign out error:", err);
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

  // User display metadata
  const userDisplayName = user?.displayName || user?.email?.split("@")[0] || "CineMatch Member";
  const userEmail = user?.email || "";
  const userInitials = userDisplayName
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
          {/* Brand Logo */}
          <div className="cm-brand">
            <Link to="/home" className="cm-logo" aria-label="CineMatch Home">
              <div className="cm-logo-icon">
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              </div>
              <span className="cm-logo-text">
                <span className="logo-cine">CINE</span>
                <span className="logo-match">MATCH</span>
              </span>
            </Link>

            {/* Desktop Navigation Links */}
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

          {/* Right Section: Search + Profile */}
          <div className="cm-nav-actions">
            {/* Live Search Input */}
            <form onSubmit={handleSearchSubmit} className={`cm-nav-search-form ${searchExpanded ? "expanded" : ""}`}>
              <button
                type="button"
                className="cm-nav-search-btn"
                onClick={() => {
                  setSearchExpanded((prev) => !prev);
                  if (!searchExpanded) {
                    setTimeout(() => searchInputRef.current?.focus(), 100);
                  }
                }}
                aria-label="Search movies and series"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="18" height="18">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>

              <input
                ref={searchInputRef}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search titles, genres, actors..."
                className="cm-nav-search-input"
                aria-label="Search CineMatch"
              />

              {search && (
                <button
                  type="button"
                  className="cm-nav-search-clear"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="14" height="14">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </form>

            {/* Profile Avatar Trigger & Popover Dropdown */}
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
                    strokeWidth="2.5"
                    width="12"
                    height="12"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {/* Popover Dropdown */}
                {profileOpen && (
                  <div className="cm-profile-dropdown" role="menu">
                    {/* Header Info */}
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
                        <span className="cm-member-badge">VIP Member</span>
                      </div>
                    </div>

                    <div className="cm-dropdown-divider" />

                    {/* Navigation Actions */}
                    <Link
                      to="/profile"
                      className="cm-dropdown-item"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      <span>My Profile & Taste</span>
                    </Link>

                    <Link
                      to="/my-list"
                      className="cm-dropdown-item"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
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
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                      <span>AI Recommendations</span>
                    </Link>

                    <Link
                      to="/profile?tab=settings"
                      className="cm-dropdown-item"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                      </svg>
                      <span>Account Settings</span>
                    </Link>

                    <div className="cm-dropdown-divider" />

                    {/* Sign Out */}
                    <button
                      type="button"
                      className="cm-dropdown-item signout"
                      onClick={handleSignOut}
                      role="menuitem"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      <span>Sign Out of CineMatch</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="cm-nav-signin-btn">
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="cm-mobile-nav" aria-label="Mobile bottom navigation">
        <Link to="/home" className={`cm-mobile-nav-item ${isActive("/home") ? "active" : ""}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="20" height="20">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          <span>Home</span>
        </Link>

        <Link to="/explore/movies" className={`cm-mobile-nav-item ${isActive("/explore/movies") ? "active" : ""}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="20" height="20">
            <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
            <line x1="7" y1="2" x2="7" y2="22" />
            <line x1="17" y1="2" x2="17" y2="22" />
            <line x1="2" y1="12" x2="22" y2="12" />
          </svg>
          <span>Discover</span>
        </Link>

        <Link to="/explore/tv-shows" className={`cm-mobile-nav-item ${isActive("/explore/tv-shows") ? "active" : ""}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="20" height="20">
            <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
            <polyline points="17 2 12 7 7 2" />
          </svg>
          <span>TV Shows</span>
        </Link>

        <Link to="/my-list" className={`cm-mobile-nav-item ${isActive("/my-list") ? "active" : ""}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="20" height="20">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          <span>My List</span>
        </Link>

        <Link to="/profile" className={`cm-mobile-nav-item ${isActive("/profile") ? "active" : ""}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="20" height="20">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span>Profile</span>
        </Link>
      </nav>
    </>
  );
}