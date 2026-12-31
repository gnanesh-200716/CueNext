# CueNext

A movie and TV series discovery web application built with React, Vite, FastAPI, TMDB, and a TF-IDF content-based recommendation engine.

## Features

- Browse trending, popular, top-rated, and in-theaters movies and series
- Search movies and TV shows with multi-search filtering
- Interactive Quick-View preview modal with inline YouTube trailers
- Content-based recommendations (TF-IDF + cosine similarity)
- Watchlist ("My List") with local sorting, ratings, and JSON export/import
- TV show season and episode browser
- Firebase Authentication and user profile preferences
- Keyboard shortcuts (`/` to search, `←`/`→` on hero slides, `Esc` to close modals)
- Dockerized frontend and backend

## Architecture

```text
CueNext
├── frontend/   React + Vite web client
├── backend/    FastAPI REST API + TMDB integration
└── ml/         TF-IDF & cosine similarity recommendation engine
```

## Tech Stack

- **Frontend:** React 19, Vite, React Router, Firebase Auth, CSS
- **Backend:** Python, FastAPI, Uvicorn, Requests
- **ML:** Pandas, Scikit-learn (TF-IDF, cosine similarity)
- **External API:** TMDB API
- **DevOps:** Docker, Docker Compose

## Environment Variables

Copy the example files and fill in your own credentials (never commit `.env` files):

1. **Backend (`backend/.env`):** copy `backend/.env.example` and set `TMDB_API_KEY`.
2. **Frontend (`frontend/.env`):** copy `frontend/.env.example` and set your Firebase credentials (and optional `VITE_API_URL`, e.g. `http://localhost:8000` for local backend development).

## Running the Project

### Option 1: Docker Compose

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- Swagger Docs: http://localhost:8000/docs

### Option 2: Run Locally

**Backend:**

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt pandas scikit-learn
uvicorn main:app --reload --port 8000
```

> Note: `ml/requirements.txt` pins Python 3.12+ versions (e.g. `numpy==2.5.2`). Installing `pandas scikit-learn` directly works cleanly on Python 3.11+ as well.

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

## Project Structure

```text
CueNext/
├── backend/
│   ├── data/
│   ├── services/
│   ├── tests/
│   ├── .env.example
│   ├── Dockerfile
│   ├── main.py
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   ├── .env.example
│   ├── Dockerfile
│   ├── package.json
│   └── vite.config.js
├── ml/
│   ├── data/
│   │   └── movies_final.csv
│   ├── src/
│   └── requirements.txt
├── compose.yaml
├── .gitignore
└── README.md
```

## Author

**Harishwaran** — [github.com/Harishwaran018](https://github.com/Harishwaran018)
