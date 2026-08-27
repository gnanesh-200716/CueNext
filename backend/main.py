import sys
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware


# =========================================================
# PROJECT PATHS
# =========================================================

PROJECT_ROOT = Path(__file__).resolve().parent.parent

ML_PATH = PROJECT_ROOT / "ml"

sys.path.append(str(ML_PATH))


# =========================================================
# TMDB SERVICE
# =========================================================

from services.tmdb_service import (
    router as tmdb_router,
    search_tmdb_movies,
)


# =========================================================
# ORIGINAL MOVIE SERVICE
# =========================================================

from services.movie_service import (
    get_movies,
    search_movies,
    get_movie,
)


# =========================================================
# LARGE MOVIE SERVICE
# =========================================================

from services.large_movie_service import (
    get_large_movie_by_title,
    get_large_movies,
    search_large_movies,
    get_large_movie_by_id,
    get_large_movies_paginated,
    search_large_movies_paginated,
)


# =========================================================
# ML RECOMMENDER
# =========================================================

from src.large_recommender import (
    recommend_movies,
)
from services.recommendation_service import (
    get_movie_recommendations_ml,
    get_tv_recommendations_ml,
    _calculate_match_percentage,
)


@lru_cache(maxsize=512)
def cached_tmdb_search(title: str):
    return search_tmdb_movies(title)


# =========================================================
# FASTAPI
# =========================================================

app = FastAPI(
    title="CineMatch API",
    description="Backend API for CineMatch",
    version="1.0.0",
)


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
        "http://localhost:5176",
        "http://127.0.0.1:5176",
        "https://cinematch-frontend-ae50.onrender.com",
    ],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"],
)


# =========================================================
# ROOT
# =========================================================

@app.get("/")
def root():

    return {
        "message": "CineMatch API is running",
        "status": "online",
    }


app.include_router(tmdb_router)


# =========================================================
# ORIGINAL MOVIES
# =========================================================

@app.get("/api/movies")
def movies():

    return {
        "results": get_movies()
    }


# =========================================================
# ORIGINAL MOVIE SEARCH
# =========================================================

@app.get("/api/movies/search")
def movie_search(
    query: str = "",
):

    return {
        "results": search_movies(query)
    }


# =========================================================
# LARGE MOVIES
#
# IMPORTANT:
# Keep this BEFORE /api/movies/{movie_id}
# =========================================================

@app.get("/api/movies/large")
def large_movies(
    page: int = 1,
    limit: int = 24,
    genre: str = None,
):

    if page < 1:

        page = 1


    if limit < 1:

        limit = 24


    if limit > 100:

        limit = 100


    return get_large_movies_paginated(
        page=page,
        limit=limit,
        genre=genre,
    )


# =========================================================
# LARGE MOVIE SEARCH
# =========================================================

@app.get("/api/movies/large/search")
def large_movie_search(
    query: str = "",
    page: int = 1,
    limit: int = 24,
):

    if page < 1:

        page = 1


    if limit < 1:

        limit = 24


    if limit > 100:

        limit = 100


    return search_large_movies_paginated(
        query=query,
        page=page,
        limit=limit,
    )


# =========================================================
# MOVIE BY ID
#
# KEEP THIS AFTER /large ROUTES
# =========================================================

@app.get("/api/movies/{movie_id}")
def movie_details(
    movie_id: int,
):

    # -----------------------------------------------------
    # Check original dataset
    # -----------------------------------------------------

    movie = get_movie(
        movie_id
    )


    if movie is not None:

        return movie


    # -----------------------------------------------------
    # Check large dataset
    # -----------------------------------------------------

    movie = get_large_movie_by_id(
        movie_id
    )


    if movie is None:

        raise HTTPException(
            status_code=404,
            detail="Movie not found",
        )


    return movie


# =========================================================
# LARGE MOVIE BY TITLE
# =========================================================

@app.get("/api/large-movie/{movie_title}")
def large_movie_details(
    movie_title: str,
):

    movie = get_large_movie_by_title(
        movie_title
    )


    if movie is None:

        raise HTTPException(
            status_code=404,
            detail="Movie not found",
        )


    return movie


# =========================================================
# ML RECOMMENDATIONS
# =========================================================

# =========================================================
# CINE MATCH - ML RECOMMENDATIONS (MOVIE & TV)
# =========================================================

@app.get("/api/recommendations/movie/{movie_id}")
def movie_recommendations_endpoint(
    movie_id: int,
    preferred_genres: str = "",
    min_rating: float = 0,
    limit: int = 12,
):
    try:
        genres = [g.strip() for g in preferred_genres.split(",") if g.strip()] if preferred_genres else []
        return get_movie_recommendations_ml(
            movie_id_or_title=movie_id,
            preferred_genres=genres,
            min_rating=min_rating,
            limit=limit,
        )
    except Exception as error:
        print(f"Movie recommendation error for {movie_id}:", error)
        raise HTTPException(status_code=500, detail=str(error))


@app.get("/api/recommendations/tv/{tv_id}")
def tv_recommendations_endpoint(
    tv_id: int,
    preferred_genres: str = "",
    min_rating: float = 0,
    limit: int = 12,
):
    try:
        genres = [g.strip() for g in preferred_genres.split(",") if g.strip()] if preferred_genres else []
        return get_tv_recommendations_ml(
            tv_id_or_title=tv_id,
            preferred_genres=genres,
            min_rating=min_rating,
            limit=limit,
        )
    except Exception as error:
        print(f"TV recommendation error for {tv_id}:", error)
        raise HTTPException(status_code=500, detail=str(error))


@app.get("/api/recommendations/{movie_title}")
def recommendations(
    movie_title: str,
    preferred_genres: str = "",
    min_rating: float = 0,
    limit: int = 20,
):
    try:
        # -------------------------------------------------
        # SAFETY LIMIT
        # -------------------------------------------------
        limit = max(1, min(limit, 20))

        # -------------------------------------------------
        # CONVERT GENRES
        # -------------------------------------------------
        genres = []
        if preferred_genres:
            genres = [
                genre.strip()
                for genre in preferred_genres.split(",")
                if genre.strip()
            ]

        # -------------------------------------------------
        # 1. RUN PRIMARY DYNAMIC COSINE SIMILARITY RECOMMENDER
        # -------------------------------------------------
        primary_res = get_movie_recommendations_ml(
            movie_id_or_title=movie_title,
            preferred_genres=genres,
            min_rating=min_rating,
            limit=limit,
        )
        if primary_res.get("recommendations"):
            return {
                "movie": movie_title,
                "preferences": {
                    "genres": genres,
                    "min_rating": min_rating,
                },
                "recommendations": primary_res["recommendations"],
            }

        # -------------------------------------------------
        # 2. RUN LOCAL STATIC KNN/COSINE RECOMMENDER FALLBACK
        # -------------------------------------------------
        recommendations = recommend_movies(
            movie_title,
            number_of_recommendations=limit,
            preferred_genres=genres,
            min_rating=min_rating,
        )

        # -------------------------------------------------
        # ENRICH WITH MOVIE DATA + TMDB POSTER
        # -------------------------------------------------
        enriched_recommendations = []

        for recommendation in recommendations:
            title = recommendation.get("title")
            if not title:
                continue

            movie = get_large_movie_by_title(title)
            if movie is None:
                continue

            sim_val = recommendation.get("similarity", 0)

            result = {
                **movie,
                "similarity": sim_val,
                "score": recommendation.get("score", sim_val),
                "match_percentage": _calculate_match_percentage(sim_val),
                "reason": recommendation.get("reason", "Similar movie content"),
                "media_type": "movie",
                "type": "movie",
            }


            # =============================================
            # TMDB SEARCH
            # =============================================

            try:

                tmdb_response = cached_tmdb_search(
                        title
                    )


                # -----------------------------------------
                # Handle both possible response formats
                # -----------------------------------------

                if isinstance(
                    tmdb_response,
                    dict
                ):

                    tmdb_results = tmdb_response.get(
                            "results",
                            []
                        )

                elif isinstance(
                    tmdb_response,
                    list
                ):

                    tmdb_results = tmdb_response

                else:

                    tmdb_results = []


                # =========================================
                # USE FIRST TMDB RESULT
                # =========================================

                if tmdb_results:

                    tmdb_movie = None

                    exact_title = str(title).strip().lower()

                    for candidate in tmdb_results:
                        candidate_title = (
                            candidate.get("title")
                            or candidate.get("original_title")
                            or ""
                        )

                        if str(candidate_title).strip().lower() == exact_title:
                            tmdb_movie = candidate
                            break

                    if tmdb_movie is None:
                        tmdb_movie = tmdb_results[0]


                    # -------------------------------------
                    # POSTER / BACKDROP
                    # -------------------------------------

                    poster_path = tmdb_movie.get("poster_path")
                    backdrop_path = tmdb_movie.get("backdrop_path")

                    if poster_path:
                        result["poster"] = (
                            "https://image.tmdb.org/t/p/w500" + poster_path
                        )
                        result["image"] = result["poster"]

                    if backdrop_path and not result.get("backdrop"):
                        result["backdrop"] = (
                            "https://image.tmdb.org/t/p/original" + backdrop_path
                        )


                    # -------------------------------------
                    # RATING
                    # -------------------------------------

                    if (
                        result.get("rating") is None
                        and tmdb_movie.get("vote_average") is not None
                    ):
                        result["rating"] = tmdb_movie.get("vote_average")


                    # -------------------------------------
                    # YEAR
                    # -------------------------------------

                    if (
                        result.get("year") is None
                        and tmdb_movie.get("release_date")
                    ):
                        result["year"] = tmdb_movie.get("release_date")[:4]


                    # -------------------------------------
                    # TMDB ID
                    # -------------------------------------

                    if tmdb_movie.get("id"):
                        result["tmdb_id"] = tmdb_movie.get("id")

                    if result.get("poster") is None and result.get("backdrop"):
                        result["image"] = result["backdrop"]


            except Exception as tmdb_error:

                print(

                    f"TMDB enrichment failed "
                    f"for '{title}': "
                    f"{tmdb_error}"

                )


            # =============================================
            # KEEP RECOMMENDATION
            # =============================================

            enriched_recommendations.append(
                result
            )


            # =============================================
            # STOP AT LIMIT
            # =============================================

            if len(
                enriched_recommendations
            ) >= limit:

                break


        # -------------------------------------------------
        # RETURN RESPONSE
        # -------------------------------------------------

        return {

            "movie":
                movie_title,

            "preferences": {

                "genres":
                    genres,

                "min_rating":
                    min_rating,

            },

            "recommendations":
                enriched_recommendations,

        }


    except Exception as e:

        print(
            "Recommendation error:",
            e
        )


        raise HTTPException(

            status_code=500,

            detail=(
                "Failed to generate "
                f"recommendations: {str(e)}"
            ),

        )


# =========================================================
# STARTUP MESSAGE
# =========================================================



@app.on_event("startup")
def startup_event():

    print("")

    print("=" * 60)

    print("             CINEMATCH API")

    print("=" * 60)

    print("Movie source: TMDB")

    print("ML recommender: Cosine Similarity")

    print("API status:   ONLINE")

    print("=" * 60)

    print("")