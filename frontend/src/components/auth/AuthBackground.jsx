import { useEffect, useMemo, useState } from "react";
import "./AuthBackground.css";

const API_BASE_URL = "https://cinematch-backend-4e25.onrender.com";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w342";

// Session memory cache to prevent duplicate fetches across route changes
let cachedPosters = null;

// High-quality fallback curated poster paths in case backend/network is offline
const FALLBACK_POSTERS = [
  "/qJ2tW6WMUDux911r6m7haRef0WH.jpg", // The Dark Knight
  "/gKkl37BQuKTanygYQG1pyYgLVgf.jpg", // Interstellar
  "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg", // Oppenheimer
  "/d5NXSklXo0qyIYkgV94XAgMIckC.jpg", // Dune
  "/6KErczPBROQty7QoIsxGMJR0CQj.jpg", // Blade Runner 2049
  "/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg", // Fight Club
  "/saHP97rTPS5eLmrLQEcANmKrsFl.jpg", // The Godfather
  "/3bhkrj58Vtu7enYsRolD1fZdja1.jpg", // The Godfather Part II
  "/bX2v04gv7gKqY2q5o1955n3p3i9.jpg", // Inception
  "/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg", // Forrest Gump
  "/velWPhVMQeQKcxggNEU8YmIo52R.jpg", // Gladiator
  "/rCzpDGLbOoPwLjy3OAm5NUPOTrC.jpg", // The Matrix
  "/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg", // The Shawshank Redemption
  "/9cqNxx0GxF0bflZmeSMuL5tnGzr.jpg", // Pulp Fiction
  "/7WsyChvgzg9UFhwUhZwRvd9IPEV.jpg", // Spider-Man: Into the Spider-Verse
  "/8UlWqwvgUTMrJEBg26ty7LAx0H9.jpg", // Parasite
  "/kDp1vUBnMpe8ak4rjgl3cLELqjU.jpg", // Avengers: Endgame
  "/or06FN3Dka5tukK1e9sl16pB3iy.jpg", // Avengers: Infinity War
  "/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg", // Spider-Man: Across the Spider-Verse
  "/9n5e1vToDVnqz3hW10Jdlvmzpo0.jpg", // Top Gun: Maverick
  "/vQWb51YQG6FegZf4olkfLDUj9wo.jpg", // Spider-Man: No Way Home
  "/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg", // Spider-Man: Far From Home
  "/h8gvdqh8v5w5bX4qgR8QyL1dCg.jpg", // Spirited Away
  "/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg", // Whiplash
];

function extractResults(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.results)) return data.results;
  return [];
}

export default function AuthBackground() {
  const [posters, setPosters] = useState(() => cachedPosters || []);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (cachedPosters && cachedPosters.length >= 30) {
      setPosters(cachedPosters);
      return;
    }

    let isMounted = true;
    const controller = new AbortController();

    async function loadPosters() {
      try {
        const endpoints = [
          `${API_BASE_URL}/api/tmdb/trending?page=1&limit=20`,
          `${API_BASE_URL}/api/tmdb/popular?page=1&limit=20`,
          `${API_BASE_URL}/api/tmdb/top-rated?page=1&limit=20`,
          `${API_BASE_URL}/api/tmdb/now-playing?page=1&limit=20`,
          `${API_BASE_URL}/api/tmdb/upcoming?page=1&limit=20`,
          `${API_BASE_URL}/api/tmdb/discover?genre=Action&page=1&limit=20`,
          `${API_BASE_URL}/api/tmdb/discover?genre=Sci-Fi&page=1&limit=20`,
        ];

        const requests = endpoints.map((url) =>
          fetch(url, { signal: controller.signal })
            .then((res) => (res.ok ? res.json() : null))
            .catch(() => null)
        );

        const responses = await Promise.all(requests);

        const seenIds = new Set();
        const seenPaths = new Set();
        const uniquePosters = [];

        for (const data of responses) {
          if (!data) continue;
          const items = extractResults(data);
          for (const item of items) {
            const posterPath = item?.poster_path || (item?.poster?.startsWith("http") ? null : item?.poster);
            const fullUrl = item?.poster?.startsWith("http")
              ? item.poster
              : posterPath
              ? `${TMDB_IMAGE_BASE}${posterPath}`
              : null;

            if (!fullUrl) continue;
            if (item?.id && seenIds.has(item.id)) continue;
            if (posterPath && seenPaths.has(posterPath)) continue;

            if (item?.id) seenIds.add(item.id);
            if (posterPath) seenPaths.add(posterPath);

            uniquePosters.push({
              id: item?.id || posterPath || fullUrl,
              title: item?.title || item?.name || "Movie Poster",
              url: fullUrl,
            });
          }
        }

        // If we fetched enough unique posters
        if (uniquePosters.length >= 24) {
          cachedPosters = uniquePosters;
          if (isMounted) {
            setPosters(uniquePosters);
          }
        } else {
          // Use fallback set
          const fallbackSet = FALLBACK_POSTERS.map((p, idx) => ({
            id: `fallback-${idx}`,
            title: "CineMatch Feature",
            url: `${TMDB_IMAGE_BASE}${p}`,
          }));
          cachedPosters = fallbackSet;
          if (isMounted) setPosters(fallbackSet);
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          console.warn("[CineMatch] Could not load TMDB poster wall, using ambient fallback:", err);
          if (isMounted) setHasError(true);
        }
      }
    }

    loadPosters();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  // Partition posters into 6 columns for desktop, 4 for tablet, 3 for mobile
  const columns = useMemo(() => {
    const activeList = posters.length > 0
      ? posters
      : FALLBACK_POSTERS.map((p, idx) => ({
          id: `fb-${idx}`,
          title: "Feature",
          url: `${TMDB_IMAGE_BASE}${p}`,
        }));

    const numCols = 6;
    const cols = Array.from({ length: numCols }, () => []);

    activeList.forEach((poster, idx) => {
      cols[idx % numCols].push(poster);
    });

    // Duplicate each column array once for seamless continuous loop
    return cols.map((col, cIdx) => {
      // Ensure each column has at least 8 posters
      let expanded = [...col];
      while (expanded.length < 8) {
        expanded = [...expanded, ...col];
      }
      return {
        id: `col-${cIdx}`,
        direction: cIdx % 2 === 0 ? "up" : "down",
        // Stagger durations: 42s, 54s, 48s, 58s, 44s, 52s
        duration: `${42 + (cIdx * 3.5) % 18}s`,
        items: [...expanded, ...expanded],
      };
    });
  }, [posters]);

  return (
    <div className="cm-auth-bg-root" aria-hidden="true">
      {/* Dark Base Atmosphere */}
      <div className="cm-auth-bg-base" />

      {/* Diagonal Poster Wall Grid */}
      {!hasError && (
        <div className="cm-poster-wall-viewport">
          <div className="cm-poster-wall-tilted">
            {columns.map((column) => (
              <div
                key={column.id}
                className={`cm-poster-column ${column.direction}`}
                style={{ "--anim-duration": column.duration }}
              >
                {column.items.map((item, index) => (
                  <div key={`${column.id}-${item.id}-${index}`} className="cm-poster-item">
                    <img
                      src={item.url}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cinematic Multi-Tiered Overlays */}
      <div className="cm-overlay-ambient" />
      <div className="cm-overlay-radial" />
      <div className="cm-overlay-vignette" />
      <div className="cm-overlay-card-focus" />
    </div>
  );
}

