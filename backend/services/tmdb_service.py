import math
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests
from fastapi import APIRouter, HTTPException, Query


BASE_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BASE_DIR / ".env"
TMDB_BASE_URL = "https://api.themoviedb.org/3"


def _get_tmdb_api_key() -> str:
    api_key = os.getenv("TMDB_API_KEY")

    if api_key:
        return api_key.strip()

    if ENV_FILE.exists():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            stripped = line.strip()

            if stripped.startswith("TMDB_API_KEY="):
                raw_value = stripped.split("=", 1)[1].strip().strip('"').strip("'")

                if raw_value:
                    return raw_value

    raise RuntimeError("TMDB_API_KEY is not configured.")


TMDB_API_KEY = _get_tmdb_api_key()


MOVIE_GENRE_MAP = {
    28: "Action",
    12: "Adventure",
    16: "Animation",
    35: "Comedy",
    80: "Crime",
    99: "Documentary",
    18: "Drama",
    10751: "Family",
    14: "Fantasy",
    36: "History",
    27: "Horror",
    10402: "Music",
    9648: "Mystery",
    10749: "Romance",
    878: "Science Fiction",
    10770: "TV Movie",
    53: "Thriller",
    10752: "War",
    37: "Western",
}

MOVIE_NAME_TO_GENRE_ID = {
    "Action": 28,
    "Adventure": 12,
    "Animation": 16,
    "Comedy": 35,
    "Crime": 80,
    "Documentary": 99,
    "Drama": 18,
    "Family": 10751,
    "Fantasy": 14,
    "History": 36,
    "Horror": 27,
    "Music": 10402,
    "Mystery": 9648,
    "Romance": 10749,
    "Science Fiction": 878,
    "Sci-Fi": 878,
    "TV Movie": 10770,
    "Thriller": 53,
    "War": 10752,
    "Western": 37,
}

TV_GENRE_MAP = {
    10759: "Action & Adventure",
    16: "Animation",
    35: "Comedy",
    80: "Crime",
    99: "Documentary",
    18: "Drama",
    10751: "Family",
    10762: "Kids",
    9648: "Mystery",
    10763: "News",
    10764: "Reality",
    10765: "Sci-Fi & Fantasy",
    10766: "Soap",
    10767: "Talk",
    10768: "War & Politics",
    37: "Western",
}

TV_NAME_TO_GENRE_ID = {
    "Action & Adventure": 10759,
    "Action": 10759,
    "Adventure": 10759,
    "Animation": 16,
    "Comedy": 35,
    "Crime": 80,
    "Documentary": 99,
    "Drama": 18,
    "Family": 10751,
    "Kids": 10762,
    "Mystery": 9648,
    "News": 10763,
    "Reality": 10764,
    "Sci-Fi & Fantasy": 10765,
    "Sci-Fi": 10765,
    "Fantasy": 10765,
    "Soap": 10766,
    "Talk": 10767,
    "War & Politics": 10768,
    "War": 10768,
    "Western": 37,
}


def _map_movie_genre_names(genre_ids):
    if not genre_ids or not isinstance(genre_ids, list):
        return []
    return [MOVIE_GENRE_MAP[g_id] for g_id in genre_ids if g_id in MOVIE_GENRE_MAP]


def _map_tv_genre_names(genre_ids):
    if not genre_ids or not isinstance(genre_ids, list):
        return []
    return [TV_GENRE_MAP[g_id] for g_id in genre_ids if g_id in TV_GENRE_MAP]


def _normalize_tmdb_movie(movie: dict | None):
    if not movie or not isinstance(movie, dict):
        return movie

    normalized = dict(movie)
    normalized["media_type"] = "movie"

    poster_path = movie.get("poster_path")
    if poster_path and not movie.get("poster"):
        normalized["poster"] = f"https://image.tmdb.org/t/p/w500{poster_path}"

    backdrop_path = movie.get("backdrop_path")
    if backdrop_path and not movie.get("backdrop"):
        normalized["backdrop"] = f"https://image.tmdb.org/t/p/original{backdrop_path}"

    if "genres" in movie and isinstance(movie.get("genres"), list):
        normalized["genres"] = [
            item["name"] if isinstance(item, dict) and item.get("name") else str(item)
            for item in movie["genres"]
        ]

    if "genre" not in normalized:
        if isinstance(movie.get("genres"), list):
            normalized["genre"] = normalized["genres"]
        elif isinstance(movie.get("genre_ids"), list):
            normalized["genre"] = _map_movie_genre_names(movie["genre_ids"])

    if "rating" not in normalized and "vote_average" in normalized:
        normalized["rating"] = normalized["vote_average"]

    if "year" not in normalized and movie.get("release_date"):
        date_value = str(movie["release_date"]).strip()
        if len(date_value) >= 4:
            normalized["year"] = int(date_value[:4])

    return normalized


def _normalize_tmdb_tv(show: dict | None):
    if not show or not isinstance(show, dict):
        return show

    normalized = dict(show)
    normalized["media_type"] = "tv"
    normalized["type"] = "tv"

    if "title" not in normalized:
        normalized["title"] = show.get("name") or show.get("original_name") or "Untitled"
    if "name" not in normalized:
        normalized["name"] = show.get("name") or show.get("title") or "Untitled"

    poster_path = show.get("poster_path")
    if poster_path and not show.get("poster"):
        normalized["poster"] = f"https://image.tmdb.org/t/p/w500{poster_path}"

    backdrop_path = show.get("backdrop_path")
    if backdrop_path and not show.get("backdrop"):
        normalized["backdrop"] = f"https://image.tmdb.org/t/p/original{backdrop_path}"

    if "genres" in show and isinstance(show.get("genres"), list):
        normalized["genres"] = [
            item["name"] if isinstance(item, dict) and item.get("name") else str(item)
            for item in show["genres"]
        ]

    if "genre" not in normalized:
        if isinstance(show.get("genres"), list):
            normalized["genre"] = normalized["genres"]
        elif isinstance(show.get("genre_ids"), list):
            normalized["genre"] = _map_tv_genre_names(show["genre_ids"])

    if "rating" not in normalized and "vote_average" in normalized:
        normalized["rating"] = normalized["vote_average"]

    release_date = show.get("first_air_date") or show.get("release_date")
    if "year" not in normalized and release_date:
        date_value = str(release_date).strip()
        if len(date_value) >= 4:
            normalized["year"] = int(date_value[:4])

    if "seasons" in show and isinstance(show.get("seasons"), list):
        normalized_seasons = []
        for s in show["seasons"]:
            if isinstance(s, dict):
                s_copy = dict(s)
                p_path = s.get("poster_path")
                if p_path and not s_copy.get("poster"):
                    s_copy["poster"] = f"https://image.tmdb.org/t/p/w500{p_path}"
                normalized_seasons.append(s_copy)
            else:
                normalized_seasons.append(s)
        normalized["seasons"] = normalized_seasons

    return normalized


def _normalize_tmdb_season(season_data: dict | None):
    if not season_data or not isinstance(season_data, dict):
        return season_data

    normalized = dict(season_data)
    poster_path = season_data.get("poster_path")
    if poster_path and not normalized.get("poster"):
        normalized["poster"] = f"https://image.tmdb.org/t/p/w500{poster_path}"

    raw_episodes = season_data.get("episodes") or []
    normalized_episodes = []
    for ep in raw_episodes:
        if not isinstance(ep, dict):
            continue
        ep_norm = dict(ep)
        still_path = ep.get("still_path")
        if still_path and not ep_norm.get("still"):
            ep_norm["still"] = f"https://image.tmdb.org/t/p/w500{still_path}"
            ep_norm["still_original"] = f"https://image.tmdb.org/t/p/original{still_path}"
        if "rating" not in ep_norm and "vote_average" in ep_norm:
            ep_norm["rating"] = ep_norm["vote_average"]
        normalized_episodes.append(ep_norm)

    normalized["episodes"] = normalized_episodes
    return normalized


def _tmdb_request(endpoint: str, params=None):
    request_params = {"language": "en-US", "api_key": TMDB_API_KEY}

    if params:
        request_params.update(params)

    response = requests.get(
        f"{TMDB_BASE_URL}{endpoint}",
        params=request_params,
        headers={"Accept": "application/json"},
        timeout=20,
    )

    response.raise_for_status()
    return response.json()


def _fetch_paginated_tmdb(endpoint: str, base_params: dict, page: int = 1, limit: int = 20, is_tv: bool = False):
    """
    Handles TMDB pagination with support for limit=40 (or other sizes).
    TMDB returns 20 items per page natively.
    When limit=40, CineMatch page P maps to TMDB pages (2P - 1) and (2P).
    """
    normalizer = _normalize_tmdb_tv if is_tv else _normalize_tmdb_movie

    if limit > 20:
        tmdb_page_1 = (page - 1) * 2 + 1
        tmdb_page_2 = (page - 1) * 2 + 2

        params_1 = dict(base_params or {})
        params_1["page"] = tmdb_page_1

        params_2 = dict(base_params or {})
        params_2["page"] = tmdb_page_2

        with ThreadPoolExecutor(max_workers=2) as executor:
            fut_1 = executor.submit(_tmdb_request, endpoint, params_1)
            fut_2 = executor.submit(_tmdb_request, endpoint, params_2)
            res_1 = fut_1.result()
            res_2 = fut_2.result()

        total_results = int(res_1.get("total_results", 0) or 0)
        results_1 = res_1.get("results", []) or []
        results_2 = res_2.get("results", []) or []

        combined = results_1 + results_2
        seen_ids = set()
        unique_results = []
        for item in combined:
            item_id = item.get("id")
            if item_id and item_id not in seen_ids:
                seen_ids.add(item_id)
                unique_results.append(normalizer(item))

        total_pages = max(1, math.ceil(total_results / limit)) if total_results > 0 else 1

        return {
            "page": page,
            "total_pages": total_pages,
            "total_results": total_results,
            "results": unique_results[:limit],
        }
    else:
        params = dict(base_params or {})
        params["page"] = page
        payload = _tmdb_request(endpoint, params)

        results = payload.get("results", []) or []
        normalized_results = [normalizer(m) for m in results]
        total_results = int(payload.get("total_results", len(normalized_results)) or len(normalized_results))
        total_pages = int(payload.get("total_pages", 1) or 1)

        return {
            "page": int(payload.get("page", page) or page),
            "total_pages": total_pages,
            "total_results": total_results,
            "results": normalized_results[:limit],
        }


# =========================================================
# MOVIE SERVICES
# =========================================================

def get_popular_movies(page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb("/movie/popular", {}, page=page, limit=limit, is_tv=False)


def get_top_rated_movies(page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb("/movie/top_rated", {}, page=page, limit=limit, is_tv=False)


def get_trending_movies(page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb("/trending/movie/week", {}, page=page, limit=limit, is_tv=False)


def get_now_playing_movies(page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb("/movie/now_playing", {}, page=page, limit=limit, is_tv=False)


def get_upcoming_movies(page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb("/movie/upcoming", {}, page=page, limit=limit, is_tv=False)


def get_movie_details(movie_id: int):
    details = _tmdb_request(f"/movie/{movie_id}")
    return _normalize_tmdb_movie(details)


def get_movie_credits(movie_id: int):
    return _tmdb_request(f"/movie/{movie_id}/credits")


def get_movie_videos(movie_id: int):
    return _tmdb_request(f"/movie/{movie_id}/videos")


def get_movie_recommendations(movie_id: int, page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb(f"/movie/{movie_id}/recommendations", {}, page=page, limit=limit, is_tv=False)


def search_tmdb_movies(query: str, page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb("/search/movie", {"query": query}, page=page, limit=limit, is_tv=False)


def discover_movies(genre: str | None = None, genre_id: int | None = None, page: int = 1, limit: int = 20):
    if genre_id is None and genre:
        genre_id = MOVIE_NAME_TO_GENRE_ID.get(genre.strip())

    params = {}
    if genre_id is not None:
        params["with_genres"] = genre_id

    return _fetch_paginated_tmdb("/discover/movie", params, page=page, limit=limit, is_tv=False)


# =========================================================
# TV SERVICES
# =========================================================

def get_popular_tv(page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb("/tv/popular", {}, page=page, limit=limit, is_tv=True)


def get_top_rated_tv(page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb("/tv/top_rated", {}, page=page, limit=limit, is_tv=True)


def get_trending_tv(page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb("/trending/tv/week", {}, page=page, limit=limit, is_tv=True)


def get_tv_details(tv_id: int):
    details = _tmdb_request(f"/tv/{tv_id}")
    return _normalize_tmdb_tv(details)


def get_tv_season_details(tv_id: int, season_number: int):
    details = _tmdb_request(f"/tv/{tv_id}/season/{season_number}")
    return _normalize_tmdb_season(details)


def get_tv_credits(tv_id: int):
    return _tmdb_request(f"/tv/{tv_id}/credits")


def get_tv_videos(tv_id: int):
    return _tmdb_request(f"/tv/{tv_id}/videos")


def get_tv_recommendations(tv_id: int, page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb(f"/tv/{tv_id}/recommendations", {}, page=page, limit=limit, is_tv=True)


def search_tmdb_tv(query: str, page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb("/search/tv", {"query": query}, page=page, limit=limit, is_tv=True)


def _fetch_paginated_tmdb_multi(query: str, page: int = 1, limit: int = 20):
    def normalize_multi_item(item):
        if not item or not isinstance(item, dict):
            return None
        m_type = item.get("media_type")
        if m_type == "person" or "known_for_department" in item:
            return None

        if m_type == "tv":
            return _normalize_tmdb_tv(item)
        elif m_type == "movie":
            return _normalize_tmdb_movie(item)
        elif "first_air_date" in item or ("name" in item and "title" not in item):
            return _normalize_tmdb_tv(item)
        elif "release_date" in item or "title" in item:
            return _normalize_tmdb_movie(item)
        return None

    endpoint = "/search/multi"
    base_params = {"query": query}

    if limit > 20:
        tmdb_page_1 = (page - 1) * 2 + 1
        tmdb_page_2 = (page - 1) * 2 + 2

        params_1 = dict(base_params)
        params_1["page"] = tmdb_page_1

        params_2 = dict(base_params)
        params_2["page"] = tmdb_page_2

        with ThreadPoolExecutor(max_workers=2) as executor:
            fut_1 = executor.submit(_tmdb_request, endpoint, params_1)
            fut_2 = executor.submit(_tmdb_request, endpoint, params_2)
            res_1 = fut_1.result()
            res_2 = fut_2.result()

        total_results = int(res_1.get("total_results", 0) or 0)
        results_1 = res_1.get("results", []) or []
        results_2 = res_2.get("results", []) or []

        combined = results_1 + results_2
        seen_keys = set()
        unique_results = []
        for raw in combined:
            norm = normalize_multi_item(raw)
            if norm and norm.get("id"):
                key = f"{norm.get('media_type', 'movie')}_{norm.get('id')}"
                if key not in seen_keys:
                    seen_keys.add(key)
                    unique_results.append(norm)

        total_pages = max(1, math.ceil(total_results / limit)) if total_results > 0 else 1

        return {
            "page": page,
            "total_pages": total_pages,
            "total_results": total_results,
            "results": unique_results[:limit],
        }
    else:
        params = dict(base_params)
        params["page"] = page
        payload = _tmdb_request(endpoint, params)

        results = payload.get("results", []) or []
        normalized_results = []
        for raw in results:
            norm = normalize_multi_item(raw)
            if norm and norm.get("id"):
                normalized_results.append(norm)

        total_results = int(payload.get("total_results", len(normalized_results)) or len(normalized_results))
        total_pages = int(payload.get("total_pages", 1) or 1)

        return {
            "page": int(payload.get("page", page) or page),
            "total_pages": total_pages,
            "total_results": total_results,
            "results": normalized_results[:limit],
        }


def search_tmdb_multi(query: str, page: int = 1, limit: int = 20):
    return _fetch_paginated_tmdb_multi(query=query, page=page, limit=limit)


def discover_tv(genre: str | None = None, genre_id: int | None = None, page: int = 1, limit: int = 20):
    if genre_id is None and genre:
        genre_id = TV_NAME_TO_GENRE_ID.get(genre.strip())

    params = {}
    if genre_id is not None:
        params["with_genres"] = genre_id

    return _fetch_paginated_tmdb("/discover/tv", params, page=page, limit=limit, is_tv=True)


# =========================================================
# ROUTER
# =========================================================

router = APIRouter(prefix="/api/tmdb", tags=["TMDB"])


@router.get("/genres/movies")
def list_movie_genres():
    return [{"id": k, "name": v} for k, v in MOVIE_GENRE_MAP.items()]


@router.get("/genres/tv")
def list_tv_genres():
    return [{"id": k, "name": v} for k, v in TV_GENRE_MAP.items()]


# --- Movie Endpoints ---

@router.get("/popular")
def popular_movies(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return get_popular_movies(page=page, limit=limit)
    except Exception as error:
        print("TMDB popular error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/top-rated")
def top_rated_movies(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return get_top_rated_movies(page=page, limit=limit)
    except Exception as error:
        print("TMDB top-rated error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/trending")
def trending_movies(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return get_trending_movies(page=page, limit=limit)
    except Exception as error:
        print("TMDB trending error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/now-playing")
def now_playing_movies(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return get_now_playing_movies(page=page, limit=limit)
    except Exception as error:
        print("TMDB now-playing error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/upcoming")
def upcoming_movies(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return get_upcoming_movies(page=page, limit=limit)
    except Exception as error:
        print("TMDB upcoming error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/movie/{movie_id}")
def movie_details(movie_id: int):
    try:
        return get_movie_details(movie_id)
    except Exception as error:
        print("TMDB movie details error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/movie/{movie_id}/recommendations")
def movie_recommendations(
    movie_id: int,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return get_movie_recommendations(movie_id, page=page, limit=limit)
    except Exception as error:
        print("TMDB movie recommendations error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/movie/{movie_id}/credits")
def movie_credits(movie_id: int):
    try:
        return get_movie_credits(movie_id)
    except Exception as error:
        print("TMDB credits error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/movie/{movie_id}/videos")
def movie_videos(movie_id: int):
    try:
        return get_movie_videos(movie_id)
    except Exception as error:
        print("TMDB videos error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/search")
def search_movies(
    query: str = Query(..., min_length=1),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return search_tmdb_movies(query=query, page=page, limit=limit)
    except Exception as error:
        print("TMDB search error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/multi-search")
@router.get("/search/multi")
def multi_search(
    query: str = Query(..., min_length=1),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return search_tmdb_multi(query=query, page=page, limit=limit)
    except Exception as error:
        print("TMDB multi search error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/discover")
def discover(
    genre: str = Query(..., min_length=1),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return discover_movies(genre=genre, page=page, limit=limit)
    except Exception as error:
        print("TMDB discover error:", error)
        raise HTTPException(status_code=500, detail=str(error))


# --- TV Endpoints ---

@router.get("/tv/popular")
def popular_tv(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return get_popular_tv(page=page, limit=limit)
    except Exception as error:
        print("TMDB tv popular error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/tv/trending")
def trending_tv(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return get_trending_tv(page=page, limit=limit)
    except Exception as error:
        print("TMDB tv trending error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/tv/top-rated")
def top_rated_tv(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return get_top_rated_tv(page=page, limit=limit)
    except Exception as error:
        print("TMDB tv top-rated error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/tv/search")
def search_tv(
    query: str = Query(..., min_length=1),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return search_tmdb_tv(query=query, page=page, limit=limit)
    except Exception as error:
        print("TMDB tv search error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/tv/discover")
def discover_tv_endpoint(
    genre: str = Query(..., min_length=1),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return discover_tv(genre=genre, page=page, limit=limit)
    except Exception as error:
        print("TMDB tv discover error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/tv/{tv_id}")
def tv_details(tv_id: int):
    try:
        return get_tv_details(tv_id)
    except Exception as error:
        print("TMDB tv details error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/tv/{tv_id}/season/{season_number}")
def tv_season_details(tv_id: int, season_number: int):
    try:
        return get_tv_season_details(tv_id=tv_id, season_number=season_number)
    except Exception as error:
        print(f"TMDB tv season {season_number} error for tv_id {tv_id}:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/tv/{tv_id}/credits")
def tv_credits(tv_id: int):
    try:
        return get_tv_credits(tv_id)
    except Exception as error:
        print("TMDB tv credits error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/tv/{tv_id}/videos")
def tv_videos(tv_id: int):
    try:
        return get_tv_videos(tv_id)
    except Exception as error:
        print("TMDB tv videos error:", error)
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/tv/{tv_id}/recommendations")
def tv_recommendations(
    tv_id: int,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    try:
        return get_tv_recommendations(tv_id, page=page, limit=limit)
    except Exception as error:
        print("TMDB tv recommendations error:", error)
        raise HTTPException(status_code=500, detail=str(error))