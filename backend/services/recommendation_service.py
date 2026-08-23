import os
import re
from functools import lru_cache
from pathlib import Path
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from services.tmdb_service import (
    _tmdb_request,
    _normalize_tmdb_movie,
    _normalize_tmdb_tv,
    _map_movie_genre_names,
    _map_tv_genre_names,
    MOVIE_GENRE_MAP,
    TV_GENRE_MAP,
)

# =========================================================
# FEATURE EXTRACTION
# =========================================================

def _extract_genres_str(item: dict, is_tv: bool = False) -> str:
    genre_list = []
    if "genres" in item and isinstance(item["genres"], list):
        for g in item["genres"]:
            if isinstance(g, dict) and g.get("name"):
                genre_list.append(g["name"])
            elif isinstance(g, str):
                genre_list.append(g)
    elif "genre_ids" in item and isinstance(item["genre_ids"], list):
        if is_tv:
            genre_list = _map_tv_genre_names(item["genre_ids"])
        else:
            genre_list = _map_movie_genre_names(item["genre_ids"])
    elif "genre" in item:
        if isinstance(item["genre"], list):
            genre_list = [str(x) for x in item["genre"]]
        elif isinstance(item["genre"], str):
            genre_list = [item["genre"]]

    return " ".join(genre_list)


def _build_content_feature(item: dict, is_tv: bool = False) -> str:
    genres_str = _extract_genres_str(item, is_tv=is_tv)
    overview = str(item.get("overview") or "")
    tagline = str(item.get("tagline") or "")
    keywords = item.get("keywords") or ""
    if isinstance(keywords, list):
        keywords_str = " ".join(k.get("name", str(k)) if isinstance(k, dict) else str(k) for k in keywords)
    else:
        keywords_str = str(keywords)

    # Weighted feature representation: genres (weight 4) + tagline & keywords (weight 2) + overview (weight 1)
    return (genres_str + " ") * 4 + (tagline + " " + keywords_str + " ") * 2 + overview


def _calculate_match_percentage(cosine_score: float) -> int:
    """
    Computes a realistic, intuitive streaming-platform match percentage directly
    from the Cosine Similarity score.
    Strictly preserves monotonic similarity ordering (higher cosine sim = higher %).
    """
    s = float(cosine_score)
    if s <= 0.0:
        return 50
    # In sparse TF-IDF feature space, cosine similarities range typically from 0.05 to 0.50+.
    # We apply a smooth monotonic power scaling to calibrate into 55% - 98% range.
    scaled = 50.0 + (s ** 0.55) * 52.0
    return int(min(98, max(52, round(scaled))))


# =========================================================
# MOVIE COSINE SIMILARITY RECOMMENDATIONS
# =========================================================

def get_movie_recommendations_ml(movie_id_or_title: str | int, preferred_genres: list = None, min_rating: float = 0, limit: int = 12):
    preferred_genres = preferred_genres or []
    target_movie = None
    target_id = None

    # Try resolving movie by ID or Title
    try:
        target_id = int(movie_id_or_title)
        target_movie = _tmdb_request(f"/movie/{target_id}")
    except (ValueError, TypeError):
        # By title
        search_res = _tmdb_request("/search/movie", {"query": str(movie_id_or_title)})
        results = search_res.get("results", []) if isinstance(search_res, dict) else []
        if results:
            target_movie = results[0]
            target_id = target_movie.get("id")

    if not target_movie or not target_id:
        return {"recommendations": [], "movie": str(movie_id_or_title)}

    # Gather candidate pool
    candidates = []
    seen_ids = {target_id}

    # TMDB recommendation candidate pool
    recs_data = _tmdb_request(f"/movie/{target_id}/recommendations")
    if isinstance(recs_data, dict):
        for c in recs_data.get("results", []):
            if c.get("id") and c.get("id") not in seen_ids:
                candidates.append(c)
                seen_ids.add(c.get("id"))

    # TMDB similar candidate pool
    sim_data = _tmdb_request(f"/movie/{target_id}/similar")
    if isinstance(sim_data, dict):
        for c in sim_data.get("results", []):
            if c.get("id") and c.get("id") not in seen_ids:
                candidates.append(c)
                seen_ids.add(c.get("id"))

    # Top rated / popular fallback to ensure robust candidate matrix
    if len(candidates) < 20:
        pop_data = _tmdb_request("/movie/top_rated", {"page": 1})
        if isinstance(pop_data, dict):
            for c in pop_data.get("results", []):
                if c.get("id") and c.get("id") not in seen_ids:
                    candidates.append(c)
                    seen_ids.add(c.get("id"))

    if not candidates:
        return {"recommendations": [], "movie": target_movie.get("title", str(movie_id_or_title))}

    # Build TF-IDF feature vectors
    target_feature = _build_content_feature(target_movie, is_tv=False)
    cand_features = [_build_content_feature(c, is_tv=False) for c in candidates]

    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), min_df=1)
    tfidf_matrix = vectorizer.fit_transform([target_feature] + cand_features)

    # Compute Cosine Similarity between target movie and all candidate movies
    similarities = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()

    ranked_list = []
    for candidate, sim_score in zip(candidates, similarities):
        sim_float = float(sim_score)
        norm_item = _normalize_tmdb_movie(candidate)

        # Rating filter if requested
        cand_rating = norm_item.get("rating") or norm_item.get("vote_average") or 0
        if min_rating > 0 and cand_rating < min_rating:
            continue

        match_pct = _calculate_match_percentage(sim_float)

        ranked_list.append({
            "id": norm_item.get("id"),
            "tmdb_id": norm_item.get("id"),
            "title": norm_item.get("title") or norm_item.get("name") or "Untitled",
            "poster": norm_item.get("poster"),
            "backdrop": norm_item.get("backdrop"),
            "image": norm_item.get("poster"),
            "rating": cand_rating,
            "year": norm_item.get("year"),
            "genre": norm_item.get("genre", []),
            "genres": norm_item.get("genres", []),
            "overview": norm_item.get("overview", ""),
            "similarity": round(sim_float, 3),
            "match_percentage": match_pct,
            "reason": f"Content & genre cosine similarity ({match_pct}% match)",
            "media_type": "movie",
            "type": "movie"
        })

    # Sort strictly by Cosine Similarity in descending order
    ranked_list.sort(key=lambda x: x["similarity"], reverse=True)

    return {
        "movie": target_movie.get("title", str(movie_id_or_title)),
        "source_id": target_id,
        "recommendations": ranked_list[:limit]
    }


# =========================================================
# TV SHOW COSINE SIMILARITY RECOMMENDATIONS
# =========================================================

def get_tv_recommendations_ml(tv_id_or_title: str | int, preferred_genres: list = None, min_rating: float = 0, limit: int = 12):
    preferred_genres = preferred_genres or []
    target_tv = None
    target_id = None

    # Try resolving TV show by ID or Title
    try:
        target_id = int(tv_id_or_title)
        target_tv = _tmdb_request(f"/tv/{target_id}")
    except (ValueError, TypeError):
        # By title
        search_res = _tmdb_request("/search/tv", {"query": str(tv_id_or_title)})
        results = search_res.get("results", []) if isinstance(search_res, dict) else []
        if results:
            target_tv = results[0]
            target_id = target_tv.get("id")

    if not target_tv or not target_id:
        return {"recommendations": [], "tv": str(tv_id_or_title)}

    # Gather candidate pool
    candidates = []
    seen_ids = {target_id}

    # TMDB recommendation candidate pool
    recs_data = _tmdb_request(f"/tv/{target_id}/recommendations")
    if isinstance(recs_data, dict):
        for c in recs_data.get("results", []):
            if c.get("id") and c.get("id") not in seen_ids:
                candidates.append(c)
                seen_ids.add(c.get("id"))

    # TMDB similar candidate pool
    sim_data = _tmdb_request(f"/tv/{target_id}/similar")
    if isinstance(sim_data, dict):
        for c in sim_data.get("results", []):
            if c.get("id") and c.get("id") not in seen_ids:
                candidates.append(c)
                seen_ids.add(c.get("id"))

    # Fallback to popular/top rated TV shows
    if len(candidates) < 20:
        pop_data = _tmdb_request("/tv/top_rated", {"page": 1})
        if isinstance(pop_data, dict):
            for c in pop_data.get("results", []):
                if c.get("id") and c.get("id") not in seen_ids:
                    candidates.append(c)
                    seen_ids.add(c.get("id"))

    if not candidates:
        return {"recommendations": [], "tv": target_tv.get("name", str(tv_id_or_title))}

    # Build TF-IDF feature vectors
    target_feature = _build_content_feature(target_tv, is_tv=True)
    cand_features = [_build_content_feature(c, is_tv=True) for c in candidates]

    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), min_df=1)
    tfidf_matrix = vectorizer.fit_transform([target_feature] + cand_features)

    # Compute Cosine Similarity between target TV show and all candidate TV shows
    similarities = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()

    ranked_list = []
    for candidate, sim_score in zip(candidates, similarities):
        sim_float = float(sim_score)
        norm_item = _normalize_tmdb_tv(candidate)

        cand_rating = norm_item.get("rating") or norm_item.get("vote_average") or 0
        if min_rating > 0 and cand_rating < min_rating:
            continue

        match_pct = _calculate_match_percentage(sim_float)

        ranked_list.append({
            "id": norm_item.get("id"),
            "tmdb_id": norm_item.get("id"),
            "title": norm_item.get("name") or norm_item.get("title") or "Untitled",
            "name": norm_item.get("name") or norm_item.get("title") or "Untitled",
            "poster": norm_item.get("poster"),
            "backdrop": norm_item.get("backdrop"),
            "image": norm_item.get("poster"),
            "rating": cand_rating,
            "year": norm_item.get("year"),
            "genre": norm_item.get("genre", []),
            "genres": norm_item.get("genres", []),
            "overview": norm_item.get("overview", ""),
            "similarity": round(sim_float, 3),
            "match_percentage": match_pct,
            "reason": f"Content & genre cosine similarity ({match_pct}% match)",
            "media_type": "tv",
            "type": "tv"
        })

    # Sort strictly by Cosine Similarity in descending order
    ranked_list.sort(key=lambda x: x["similarity"], reverse=True)

    return {
        "tv": target_tv.get("name", str(tv_id_or_title)),
        "source_id": target_id,
        "recommendations": ranked_list[:limit]
    }
