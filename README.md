# CueNext

CueNext is a full-stack movie and TV series discovery web application combining a dark, artwork-first streaming interface with live TMDB metadata, inline YouTube trailers, personal watchlists, and a content-based machine learning recommendation engine.

## Screenshots

### Home Spotlight
Full-bleed crossfading hero banner with trailer playback, quick watchlist actions, slide progress indicators, and genre filters.

![CueNext Home Spotlight](docs/screenshots/home-hero.jpg)

### Recommendations (For You)
Pick any film to surface similar titles scored with percentage match indicators using TF-IDF vectorization and cosine similarity.

![CueNext Recommendations Page](docs/screenshots/recommendations.jpg)

---

## Features

- **Home Discovery Feed:** Rotating hero spotlight (pauses on hover, keyboard `←`/`→` support), quick genre jump pills, alternating `2:3` poster and `16:9` widescreen rails (*Recommended for you*, *In theaters*, *Top 10 today*, *Trending now*, *Popular series*, *Top rated*), and an interactive *Coming soon* showcase deck.
- **Quick-View Preview & Inline Trailers:** Open a floating preview modal directly from the hero or any card to read the synopsis, view metadata, play the YouTube trailer inline, toggle *My List*, or jump to the full title page.
- **Explore Movies & Series:** Paginated TMDB catalog browsing with genre filtering, in-page search, and client-side sorting (*Featured*, *Highest rated*, *Newest*).
- **Unified Multi-Search:** Search across both movies and TV shows with media-type filters (`All`, `Movies`, `Series`) and debounced live updates. Press `/` anywhere to jump to search.
- **Title Details & TV Episode Guide:** Cast list, ratings, trailer modal, local star ratings, similar recommendations, and a season dropdown with full episode lists, stills, air dates, and runtimes for TV series.
- **Personalized Recommendations:** Search for any movie (or pick a quick seed title) to get TF-IDF + cosine similarity recommendations enriched with match percentages and your saved genre preferences.
- **My List & Local Library Backup:** Save movies and series to *My List*, filter by media type, sort by saved order/rating/year, view real saved/rated stats in **Profile**, and export or import your entire library (`cuenext-library.json`).
- **Authentication & Profile:** Firebase Auth (email/password, Google sign-in, password reset, protected routes), editable display name, preset/custom avatar picker, and preference controls that actively tune recommendation queries.
- **Keyboard Shortcuts & Accessibility:** `/` to open search, `←`/`→` to cycle hero slides, `Esc` to close modals/menus, visible focus rings, `tabular-nums` alignment, and `prefers-reduced-motion` support.
- **Dockerized Setup:** Ready-to-run `compose.yaml` with separate frontend and backend containers.

---

## Architecture

```text
┌──────────────────────────────────────────────────────────┐
│                 React + Vite Frontend                    │
│   Home · Movies · Series · For You · My List · Profile   │
│         Firebase Auth · LocalStorage (Library)           │
└────────────────────────────┬─────────────────────────────┘
                             │ REST API (VITE_API_URL)
                             ▼
┌──────────────────────────────────────────────────────────┐
│                  FastAPI Backend API                     │
│  /api/tmdb/* (TMDB proxy) · /api/recommendations/*       │
│  /api/movies/* · /api/large-movie/*                      │
└──────────────┬───────────────────────────┬───────────────┘
               │                           │
               ▼                           ▼
┌──────────────────────────┐  ┌────────────────────────────┐
│        TMDB API          │  │    ML Recommendation Engine │
│  Trending · Search ·     │  │  4,804 movies dataset      │
│  Details · Credits ·     │  │  TF-IDF (22,995 features)  │
│  Videos · TV Seasons     │  │  Cosine Similarity         │
└──────────────────────────┘  └────────────────────────────┘
```

---

## How the Recommendation Engine Works

The recommender in `ml/src/large_recommender.py` is a **content-based filtering pipeline**:

1. **Dataset:** Loads `ml/data/movies_final.csv` (`4,804` movies with title, genres, keywords, and overview text).
2. **Feature Engineering:** Cleans missing values, normalizes titles, and builds a combined text representation per movie.
3. **Vectorization:** Converts movie metadata into a sparse TF-IDF matrix of shape `(4804, 22995)` using `scikit-learn`.
4. **Similarity Scoring:** Computes **cosine similarity** against the selected seed title to rank the closest matches and converts scores into percentage matches.
5. **Personalization & Enrichment:** Applies optional user-preferred genres from `Profile → Preferences` and pairs results with TMDB metadata and posters for display in the UI.

### Sample Evaluation Results (`ml/data/evaluation_large.json`)

| Seed Movie | Top Similar Results |
| --- | --- |
| **Dune** | Avatar, Planet of the Apes, Silent Running |
| **The Dark Knight** | The Dark Knight Rises, Batman Begins, Batman Returns, Batman |
| **Interstellar** | Silent Running, 2001: A Space Odyssey, Mission to Mars, Armageddon |
| **Inception** | The Matrix, The Prestige |
| **The Matrix** | The Matrix Revolutions, The Matrix Reloaded, eXistenZ, The Thirteenth Floor |

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router 7, Firebase Auth 12, Custom CSS Design System (`Plus Jakarta Sans` + `Inter`), `oxlint` |
| **Backend** | Python, FastAPI, Uvicorn, Pydantic, Requests, python-dotenv |
| **Machine Learning** | Pandas, NumPy, SciPy, scikit-learn (TF-IDF, cosine similarity) |
| **External APIs** | The Movie Database (TMDB) REST API, YouTube Embed API |
| **Containers** | Docker, Docker Compose |

---

## API Reference

Interactive Swagger docs are available at `http://localhost:8000/docs` when the backend is running.

### Core & Recommendation Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Health check returning API status |
| `GET` | `/api/movies` | Local starter movie catalog |
| `GET` | `/api/movies/search` | Search local starter catalog |
| `GET` | `/api/movies/{movie_id}` | Single movie from starter catalog |
| `GET` | `/api/movies/large` | Paginated ML dataset catalog |
| `GET` | `/api/movies/large/search` | Search ML dataset catalog |
| `GET` | `/api/large-movie/{movie_title}` | Lookup movie metadata by title |
| `GET` | `/api/recommendations/movie/{movie_id}` | Content-based movie recommendations by TMDB ID |
| `GET` | `/api/recommendations/tv/{tv_id}` | Content-based TV recommendations by TMDB ID |
| `GET` | `/api/recommendations/{movie_title}` | Content-based recommendations by movie title |

### TMDB Proxy Endpoints (`/api/tmdb`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/tmdb/genres/movies` | Official TMDB movie genres |
| `GET` | `/api/tmdb/genres/tv` | Official TMDB TV genres |
| `GET` | `/api/tmdb/popular` | Popular movies |
| `GET` | `/api/tmdb/top-rated` | Top-rated movies |
| `GET` | `/api/tmdb/trending` | Trending movies |
| `GET` | `/api/tmdb/now-playing` | Movies currently in theaters |
| `GET` | `/api/tmdb/upcoming` | Upcoming movie releases |
| `GET` | `/api/tmdb/search` | Search movies |
| `GET` | `/api/tmdb/multi-search` (`/search/multi`) | Unified movie & TV search |
| `GET` | `/api/tmdb/discover` | Discover movies by genre |
| `GET` | `/api/tmdb/movie/{movie_id}` | Full movie details |
| `GET` | `/api/tmdb/movie/{movie_id}/credits` | Movie cast & crew |
| `GET` | `/api/tmdb/movie/{movie_id}/videos` | Movie trailers & videos |
| `GET` | `/api/tmdb/movie/{movie_id}/recommendations` | TMDB movie recommendations |
| `GET` | `/api/tmdb/tv/popular` | Popular TV series |
| `GET` | `/api/tmdb/tv/trending` | Trending TV series |
| `GET` | `/api/tmdb/tv/top-rated` | Top-rated TV series |
| `GET` | `/api/tmdb/tv/search` | Search TV series |
| `GET` | `/api/tmdb/tv/discover` | Discover TV series by genre |
| `GET` | `/api/tmdb/tv/{tv_id}` | Full TV series details |
| `GET` | `/api/tmdb/tv/{tv_id}/season/{season_number}` | Season details & episode list |
| `GET` | `/api/tmdb/tv/{tv_id}/credits` | TV cast & crew |
| `GET` | `/api/tmdb/tv/{tv_id}/videos` | TV trailers & videos |
| `GET` | `/api/tmdb/tv/{tv_id}/recommendations` | TMDB TV recommendations |

---

## Project Structure

```text
CueNext/
├── backend/
│   ├── data/
│   │   ├── movies.json
│   │   └── poster_map.json
│   ├── services/
│   │   ├── large_movie_service.py
│   │   ├── movie_service.py
│   │   ├── recommendation_service.py
│   │   └── tmdb_service.py
│   ├── tests/
│   ├── .env.example
│   ├── Dockerfile
│   ├── main.py
│   └── requirements.txt
├── docs/
│   └── screenshots/
│       ├── home-hero.jpg
│       └── recommendations.jpg
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   ├── motion/
│   │   │   ├── AvatarPickerModal.jsx
│   │   │   ├── MediaShowcase.jsx
│   │   │   ├── MovieCard.jsx
│   │   │   ├── MovieCardSkeleton.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── QuickViewModal.jsx
│   │   │   └── TvSeasonsSection.jsx
│   │   ├── config/
│   │   │   └── api.js
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ToastContext.jsx
│   │   ├── lib/
│   │   │   └── firebase.js
│   │   ├── pages/
│   │   │   ├── Explore.jsx
│   │   │   ├── ExploreTVShows.jsx
│   │   │   ├── ForgotPassword.jsx
│   │   │   ├── Home.jsx
│   │   │   ├── MovieDetails.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Recommendations.jsx
│   │   │   ├── Search.jsx
│   │   │   ├── SignIn.jsx
│   │   │   ├── SignUp.jsx
│   │   │   └── Watchlist.jsx
│   │   ├── services/
│   │   │   └── authService.js
│   │   └── utils/
│   │       ├── avatars.js
│   │       ├── ratings.js
│   │       └── watchlist.js
│   ├── .env.example
│   ├── Dockerfile
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── ml/
│   ├── data/
│   │   ├── evaluation.json
│   │   ├── evaluation_large.json
│   │   └── movies_final.csv
│   ├── src/
│   │   └── large_recommender.py
│   └── requirements.txt
├── compose.yaml
├── .gitignore
└── README.md
```

---

## Environment Variables

Real `.env` files are git-ignored. Copy the example templates before running the app:

### Backend (`backend/.env`)

```env
TMDB_API_KEY=your_tmdb_api_key_here
```

Get a free API key from [TMDB Settings → API](https://www.themoviedb.org/settings/api).

### Frontend (`frontend/.env`)

```env
# Optional: defaults to the deployed backend if omitted
VITE_API_URL=http://localhost:8000

# Firebase Web App Configuration (Firebase Console → Project Settings)
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

Make sure `localhost` is listed under **Firebase Console → Authentication → Settings → Authorized domains** for local sign-in.

---

## Running Locally

### Option 1: Docker Compose

```bash
docker compose up --build
```

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs

Press `Ctrl + C` to stop.

### Option 2: Manual Setup

**Terminal 1 — Backend**

```bash
cd backend
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt pandas scikit-learn
uvicorn main:app --reload --port 8000
```

> **Note for Python 3.11 users:** `ml/requirements.txt` pins `numpy==2.5.2`, which requires Python 3.12+. Installing `pandas` and `scikit-learn` alongside `backend/requirements.txt` (as shown above and in `backend/Dockerfile`) installs Python 3.11-compatible versions cleanly.

**Terminal 2 — Frontend**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

### Frontend Scripts

```bash
npm run dev      # Start Vite dev server
npm run build    # Create production build in dist/
npm run lint     # Run oxlint across src/
npm run preview  # Preview production build locally
```

---

## Local Data & Privacy

CueNext stores user-side library data locally in the browser using these keys:

- `cuenext_watchlist` — saved movies & series
- `cuenext_ratings` — your star ratings per title
- `cuenext_preferences` — preferred genres and minimum rating filter
- `cuenext_user_info` — custom display name
- `cuenext_user_avatar` — selected preset or uploaded avatar

You can export, import, or reset all local data anytime from **Profile → Account → Data & backup**.

---

## Verification Scripts

The repository includes standalone scripts for testing similarity calculations and recommendations:

- `test_cosine_sim.py` — TV show cosine similarity check
- `test_movie_cosine.py` — Movie cosine similarity check
- `verify_recs.py` — Recommendation output verification
- `ml/test.py` — ML environment sanity check

---

## Repository

[github.com/gnanesh-200716/CueNext](https://github.com/gnanesh-200716/CueNext)
