import re
from functools import lru_cache
from pathlib import Path

import pandas as pd

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


# =========================================
# LOAD DATA
# =========================================

DATA_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "movies_final.csv"
)


df = pd.read_csv(DATA_PATH)


print(
    f"Loaded {len(df)} movies."
)


# =========================================
# HANDLE MISSING VALUES
# =========================================

df["genres"] = df["genres"].fillna("")
df["keywords"] = df["keywords"].fillna("")
df["overview"] = df["overview"].fillna("")
df["title"] = df["title"].fillna("")


# =========================================
# NORMALIZE TITLES
# =========================================

def normalize_title(title):

    if title is None:

        return ""


    title = str(title).lower().strip()


    # Remove punctuation

    title = re.sub(
        r"[^a-z0-9\s]",
        " ",
        title
    )


    # Remove extra spaces

    title = re.sub(
        r"\s+",
        " ",
        title
    ).strip()


    return title


df["normalized_title"] = (
    df["title"].apply(normalize_title)
)

TITLE_INDEX_MAP = {
    title: index
    for index, title in enumerate(df["normalized_title"].tolist())
    if title
}


# =========================================
# CREATE WEIGHTED FEATURES
# =========================================

df["features"] = (
    (df["genres"] + " ") * 3
    + (df["keywords"] + " ") * 2
    + df["overview"]
)


# =========================================
# TF-IDF
# =========================================

vectorizer = TfidfVectorizer(
    stop_words="english"
)


tfidf_matrix = vectorizer.fit_transform(
    df["features"]
)


print(
    f"TF-IDF matrix shape: "
    f"{tfidf_matrix.shape}"
)


# =========================================
# FIND MOVIE INDEX
# =========================================

@lru_cache(maxsize=1024)
def find_movie_index(movie_title):

    if not movie_title:

        return None


    normalized_query = normalize_title(
        movie_title
    )


    if not normalized_query:

        return None


    exact_index = TITLE_INDEX_MAP.get(normalized_query)
    if exact_index is not None:
        return exact_index


    contains_matches = df[
        df["normalized_title"].str.contains(
            normalized_query,
            regex=False,
            na=False,
        )
    ]


    if not contains_matches.empty:
        return int(contains_matches.index[0])


    reverse_matches = df[
        df["normalized_title"].apply(
            lambda title:
                title in normalized_query
                if title
                else False
        )
    ]


    if not reverse_matches.empty:
        return int(reverse_matches.index[0])


    from difflib import SequenceMatcher

    best_index = None
    best_score = 0

    for index, title in enumerate(df["normalized_title"]):
        if not title:
            continue

        score = SequenceMatcher(
            None,
            normalized_query,
            title,
        ).ratio()

        if score > best_score:
            best_score = score
            best_index = index

    if best_index is not None and best_score >= 0.65:
        print(
            "Fuzzy title match:",
            movie_title,
            "->",
            df.iloc[best_index]["title"],
            f"({best_score:.2f})",
        )
        return int(best_index)

    return None


@lru_cache(maxsize=8)
def get_similarity_matrix():
    return cosine_similarity(tfidf_matrix)


# =========================================
# RECOMMEND MOVIES
# =========================================

def recommend_movies(

    movie_title,

    number_of_recommendations=5,

    preferred_genres=None,

    min_rating=0,

):

    # =====================================
    # VALIDATE INPUT
    # =====================================

    if not movie_title:

        return []


    if preferred_genres is None:

        preferred_genres = []


    preferred_genres = {

        str(genre)
        .strip()
        .lower()

        for genre in preferred_genres

        if str(genre).strip()

    }


    try:

        min_rating = float(
            min_rating or 0
        )

    except (
        TypeError,
        ValueError,
    ):

        min_rating = 0


    # =====================================
    # FIND MOVIE
    # =====================================

    movie_index = find_movie_index(
        movie_title
    )


    if movie_index is None:

        print(
            f"Movie not found: {movie_title}"
        )

        return []


    actual_title = str(
        df.iloc[movie_index]["title"]
    )


    print(
        f"Recommendation source movie: "
        f"{movie_title} -> {actual_title}"
    )


    # =====================================
    # CONTENT SIMILARITY
    # =====================================

    similarity_scores = get_similarity_matrix()[movie_index].flatten()


    # =====================================
    # ORIGINAL MOVIE GENRES
    # =====================================

    movie_genres = set(

        str(
            df.iloc[movie_index]["genres"]
        )
        .lower()
        .replace(",", " ")
        .split()

    )


    # =====================================
    # RANK MOVIES
    # =====================================

    ranked_movies = []


    for index in range(len(df)):

        if index == movie_index:

            continue


        similarity = float(
            similarity_scores[index]
        )


        # =================================
        # CANDIDATE GENRES
        # =================================

        candidate_genres = set(

            str(
                df.iloc[index]["genres"]
            )
            .lower()
            .replace(",", " ")
            .split()

        )


        # =================================
        # SHARED GENRES
        # =================================

        shared_genres = (

            movie_genres
            & candidate_genres

        )


        shared_genre_count = len(
            shared_genres
        )


        # =================================
        # ORIGINAL GENRE BONUS
        # =================================

        genre_bonus = (
            shared_genre_count * 0.02
        )


        # =================================
        # USER GENRE BONUS
        # =================================

        user_genre_matches = 0


        for preferred_genre in preferred_genres:

            preferred_words = set(
                preferred_genre
                .replace("-", " ")
                .split()
            )


            if (
                preferred_genre
                in candidate_genres
            ):

                user_genre_matches += 1

                continue


            if (
                preferred_words
                & candidate_genres
            ):

                user_genre_matches += 1


        user_genre_bonus = (

            user_genre_matches
            * 0.05

        )


        # =================================
        # RATING
        # =================================

        rating = 0


        if "vote_average" in df.columns:

            value = df.iloc[index][
                "vote_average"
            ]


            if pd.notna(value):

                try:

                    rating = float(
                        value
                    )

                except (
                    TypeError,
                    ValueError,
                ):

                    rating = 0


        # =================================
        # RATING BONUS
        # =================================

        rating_bonus = 0


        if min_rating > 0:

            if rating >= min_rating:

                rating_bonus = 0.04

            else:

                rating_bonus = -0.04


        # =================================
        # FINAL SCORE
        # =================================

        final_score = (

            similarity

            + genre_bonus

            + user_genre_bonus

            + rating_bonus

        )


        ranked_movies.append({

            "index": index,

            "similarity": similarity,

            "score": final_score,

            "shared_genres":
                shared_genres,

            "user_genre_matches":
                user_genre_matches,

            "rating":
                rating,

        })


    # =====================================
    # SORT
    # =====================================

    ranked_movies.sort(

        key=lambda item:
            item["score"],

        reverse=True,

    )


    # =====================================
    # BUILD RECOMMENDATIONS
    # =====================================

    recommendations = []


    for item in ranked_movies:

        index = item["index"]


        # =================================
        # CREATE REASON
        # =================================

        if (

            item[
                "user_genre_matches"
            ] > 0

            and len(
                item["shared_genres"]
            ) >= 2

        ):

            reason = (

                "Matches your preferences "
                "and has strong genre similarity"

            )


        elif (

            item[
                "user_genre_matches"
            ] > 0

        ):

            reason = (

                "Matches your preferred genres"

            )


        elif (

            len(
                item["shared_genres"]
            ) >= 2

        ):

            reason = (

                "Strong genre similarity"

            )


        elif (

            len(
                item["shared_genres"]
            ) >= 1

        ):

            reason = (

                "Shares similar genres"

            )


        else:

            reason = (

                "Similar movie content"

            )


        # =================================
        # MOVIE ID
        # =================================

        movie_id = df.iloc[index]["id"]


        try:

            movie_id = int(
                movie_id
            )

        except (
            TypeError,
            ValueError,
        ):

            movie_id = None


        # =================================
        # ADD RECOMMENDATION
        # =================================

        recommendations.append({

            "id": movie_id,

            "title": str(
                df.iloc[index]["title"]
            ),

            "similarity": round(

                item["similarity"],

                3,

            ),

            "score": round(

                item["score"],

                3,

            ),

            "reason": reason,

        })


        # =================================
        # STOP AT REQUESTED LIMIT
        # =================================

        if len(
            recommendations
        ) >= number_of_recommendations:

            break


    # =====================================
    # DEBUG
    # =====================================

    print(

        f"Generated "
        f"{len(recommendations)} "
        f"recommendations for "
        f"{actual_title}"

    )


    return recommendations


# =========================================
# TEST
# =========================================

if __name__ == "__main__":

    movie = "Dune: Part Two"


    print(
        f"\nRecommendations for: {movie}"
    )


    recommendations = recommend_movies(

        movie,

        5,

    )


    for recommendation in recommendations:

        print(

            f"{recommendation['title']} "

            f"→ similarity: "
            f"{recommendation['similarity']} "

            f"→ score: "
            f"{recommendation['score']} "

            f"→ "
            f"{recommendation['reason']}"

        )


    print(
        "\n"
        + "=" * 60
    )


    print(
        "\nPersonalized recommendations"
    )


    recommendations = recommend_movies(

        movie,

        5,

        preferred_genres=[

            "Sci-Fi",

            "Drama",

            "Mystery",

        ],

        min_rating=7.5,

    )


    for recommendation in recommendations:

        print(

            f"{recommendation['title']} "

            f"→ similarity: "
            f"{recommendation['similarity']} "

            f"→ score: "
            f"{recommendation['score']} "

            f"→ "
            f"{recommendation['reason']}"

        )