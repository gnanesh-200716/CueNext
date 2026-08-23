import json
import ast
import re

import pandas as pd

from pathlib import Path


# =========================================
# PATHS
# =========================================

PROJECT_ROOT = (
    Path(__file__).resolve().parent.parent.parent
)


DATA_FILE = (
    PROJECT_ROOT
    / "ml"
    / "data"
    / "movies_final.csv"
)


ORIGINAL_MOVIES_FILE = (
    PROJECT_ROOT
    / "backend"
    / "data"
    / "movies.json"
)


POSTER_FILE = (
    PROJECT_ROOT
    / "backend"
    / "data"
    / "poster_map.json"
)


# =========================================
# LOAD LARGE DATASET
# =========================================

df = pd.read_csv(
    DATA_FILE
)


# =========================================
# HANDLE MISSING VALUES
# =========================================

df["genres"] = (
    df["genres"]
    .fillna("")
)


df["overview"] = (
    df["overview"]
    .fillna("")
)


df["title"] = (
    df["title"]
    .fillna("")
)


if "keywords" in df.columns:

    df["keywords"] = (
        df["keywords"]
        .fillna("")
    )


# =========================================
# LOAD ORIGINAL MOVIES
# =========================================

with open(
    ORIGINAL_MOVIES_FILE,
    "r",
    encoding="utf-8"
) as file:

    original_movies = json.load(
        file
    )


# =========================================
# NORMALIZE TITLE
# =========================================

def normalize_title(
    title: str
):

    if not title:
        return ""

    title = str(
        title
    ).strip().lower()

    title = re.sub(
        r"\s+",
        " ",
        title
    )

    return title


TITLE_LOOKUP_CACHE = {
    normalize_title(title): index
    for index, title in enumerate(df["title"].astype(str).tolist())
    if title and normalize_title(title)
}


# =========================================
# ORIGINAL MOVIE LOOKUP
# =========================================

original_movie_map = {

    normalize_title(
        movie.get("title", "")
    ): movie

    for movie in original_movies

    if movie.get("title")
}


# =========================================
# LOAD POSTER MAP
# =========================================

with open(
    POSTER_FILE,
    "r",
    encoding="utf-8"
) as file:

    poster_map = json.load(
        file
    )


# =========================================
# EXTRACT GENRES
# =========================================

def extract_genres(
    value
):

    if pd.isna(value):
        return []


    # -------------------------------------
    # Already a list
    # -------------------------------------

    if isinstance(
        value,
        list
    ):

        return [

            str(item.get("name"))

            for item in value

            if isinstance(
                item,
                dict
            )
            and "name" in item

        ]


    # -------------------------------------
    # Convert string
    # -------------------------------------

    try:

        items = ast.literal_eval(
            str(value)
        )


        if isinstance(
            items,
            list
        ):

            return [

                str(item["name"])

                for item in items

                if isinstance(
                    item,
                    dict
                )
                and "name" in item

            ]

    except (
        ValueError,
        SyntaxError,
        TypeError
    ):

        pass


    return []


# =========================================
# GET LARGE MOVIE BY TITLE
# =========================================

def get_large_movie_by_title(
    title: str
):

    if not title:
        return None

    normalized_title = normalize_title(title)
    if not normalized_title:
        return None

    cached_index = TITLE_LOOKUP_CACHE.get(normalized_title)
    if cached_index is not None:
        movie = df.iloc[cached_index]
    else:
        matches = df[
            df["title"]
            .astype(str)
            .str.strip()
            .str.lower()
            == normalized_title
        ]

        if matches.empty:
            return None

        movie = matches.iloc[0]


    movie_id = int(
        movie["id"]
    )


    movie_title = str(
        movie["title"]
    ).strip()


    # -------------------------------------
    # Original movie fallback
    # -------------------------------------

    original_movie = (
        original_movie_map.get(
            normalize_title(
                movie_title
            )
        )
    )


    # =====================================
    # GENRE
    # =====================================

    genre = extract_genres(
        movie["genres"]
    )


    if (
        not genre
        and original_movie
    ):

        genre = original_movie.get(
            "genre",
            []
        )


    # =====================================
    # OVERVIEW
    # =====================================

    overview = str(
        movie["overview"]
    )


    # =====================================
    # YEAR
    # =====================================

    year = None


    if "release_date" in df.columns:

        release_date = (
            movie["release_date"]
        )


        if pd.notna(
            release_date
        ):

            release_date = str(
                release_date
            ).strip()


            if release_date:

                year = (
                    release_date[:4]
                )


    if (
        year is None
        and original_movie
    ):

        year = original_movie.get(
            "year"
        )


    # =====================================
    # RATING
    # =====================================

    rating = None


    if (
        "vote_average"
        in df.columns
    ):

        value = (
            movie["vote_average"]
        )


        if pd.notna(value):

            rating = float(
                value
            )


    if (
        rating is None
        and original_movie
    ):

        rating = original_movie.get(
            "rating"
        )


    # =====================================
    # POSTER
    # =====================================

    poster = poster_map.get(
        str(movie_id)
    )


    if (
        poster is None
        and original_movie
    ):

        poster = original_movie.get(
            "poster"
        )


    # =====================================
    # RETURN
    # =====================================

    return {

        "id": movie_id,

        "title": movie_title,

        "genre": genre,

        "overview": overview,

        "rating": rating,

        "year": year,

        "poster": poster,

    }


# =========================================
# GET LARGE MOVIE BY ID
# =========================================

def get_large_movie_by_id(
    movie_id: int
):

    matches = df[
        pd.to_numeric(
            df["id"],
            errors="coerce"
        )
        == movie_id
    ]


    if matches.empty:

        return None


    movie = matches.iloc[0]


    return get_large_movie_by_title(
        str(
            movie["title"]
        )
    )


# =========================================
# GET ALL LARGE MOVIES
# =========================================

def get_large_movies():

    movies = []


    for _, movie in df.iterrows():

        movie_id = int(
            movie["id"]
        )


        title = str(
            movie["title"]
        ).strip()


        # =================================
        # ORIGINAL MOVIE FALLBACK
        # =================================

        original_movie = (
            original_movie_map.get(
                normalize_title(title)
            )
        )


        # =================================
        # GENRE
        # =================================

        genre = extract_genres(
            movie["genres"]
        )


        if (
            not genre
            and original_movie
        ):

            genre = original_movie.get(
                "genre",
                []
            )


        # =================================
        # OVERVIEW
        # =================================

        overview = str(
            movie["overview"]
        )


        # =================================
        # RATING
        # =================================

        rating = None


        if (
            "vote_average"
            in df.columns
        ):

            value = (
                movie["vote_average"]
            )


            if pd.notna(value):

                rating = float(
                    value
                )


        if (
            rating is None
            and original_movie
        ):

            rating = original_movie.get(
                "rating"
            )


        # =================================
        # YEAR
        # =================================

        year = None


        if "release_date" in df.columns:

            release_date = (
                movie["release_date"]
            )


            if pd.notna(
                release_date
            ):

                release_date = str(
                    release_date
                ).strip()


                if release_date:

                    year = (
                        release_date[:4]
                    )


        if (
            year is None
            and original_movie
        ):

            year = original_movie.get(
                "year"
            )


        # =================================
        # POSTER
        # =================================

        poster = poster_map.get(
            str(movie_id)
        )


        if (
            poster is None
            and original_movie
        ):

            poster = original_movie.get(
                "poster"
            )


        # =================================
        # ADD MOVIE
        # =================================

        movies.append({

            "id": movie_id,

            "title": title,

            "genre": genre,

            "overview": overview,

            "rating": rating,

            "year": year,

            "poster": poster,

        })


    return movies


# =========================================
# SEARCH LARGE MOVIES
# =========================================

def search_large_movies(
    query: str = ""
):

    movies = get_large_movies()


    query = (
        query
        .strip()
        .lower()
    )


    if not query:

        return movies


    results = []


    for movie in movies:

        title_match = (
            query
            in movie["title"].lower()
        )


        genre_match = any(

            query
            in genre.lower()

            for genre
            in movie.get(
                "genre",
                []
            )

        )


        overview_match = (
            query
            in movie.get(
                "overview",
                ""
            ).lower()
        )


        if (
            title_match
            or genre_match
            or overview_match
        ):

            results.append(
                movie
            )


    return results


# =========================================
# PAGINATED LARGE MOVIES
# =========================================

def get_large_movies_paginated(
    page=1,
    limit=24,
    genre=None
):

    movies = get_large_movies()


    # =====================================
    # GENRE FILTER
    # =====================================

    if (
        genre
        and genre.lower() != "all"
    ):

        genre_lower = (
            genre.lower()
            .strip()
        )


        movies = [

            movie

            for movie in movies

            if any(

                genre_lower
                == g.lower().strip()

                for g
                in movie.get(
                    "genre",
                    []
                )

            )

        ]


    # =====================================
    # TOTAL
    # =====================================

    total = len(
        movies
    )


    # =====================================
    # PAGINATION
    # =====================================

    start = (
        page - 1
    ) * limit


    end = (
        start + limit
    )


    results = movies[
        start:end
    ]


    # =====================================
    # TOTAL PAGES
    # =====================================

    total_pages = (

        (
            total
            + limit
            - 1
        )
        // limit

    )


    return {

        "results": results,

        "page": page,

        "limit": limit,

        "total": total,

        "total_pages": total_pages,

    }


# =========================================
# PAGINATED SEARCH
# =========================================

def search_large_movies_paginated(
    query="",
    page=1,
    limit=24
):

    movies = search_large_movies(
        query
    )


    total = len(
        movies
    )


    # =====================================
    # PAGINATION
    # =====================================

    start = (
        page - 1
    ) * limit


    end = (
        start + limit
    )


    results = movies[
        start:end
    ]


    # =====================================
    # TOTAL PAGES
    # =====================================

    total_pages = (

        (
            total
            + limit
            - 1
        )
        // limit

    )


    return {

        "results": results,

        "page": page,

        "limit": limit,

        "total": total,

        "total_pages": total_pages,

    }