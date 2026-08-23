import pandas as pd
import ast
import re

from pathlib import Path

from recommender import recommend_movies


# =========================================
# LOAD DATA
# =========================================

DATA_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "movies_final.csv"
)

df = pd.read_csv(DATA_PATH)


# =========================================
# PARSE GENRES
# =========================================

def parse_genres(value):

    if pd.isna(value):
        return set()

    value = str(value)

    # TMDB JSON-like format
    try:

        data = ast.literal_eval(value)

        if isinstance(data, list):

            genres = set()

            for item in data:

                if isinstance(item, dict):

                    if "name" in item:
                        genres.add(
                            item["name"].lower()
                        )

            if genres:
                return genres

    except (
        ValueError,
        SyntaxError,
        TypeError
    ):
        pass


    # Simple format:
    # Action Adventure Sci-Fi

    words = re.split(
        r"[\s,]+",
        value.lower()
    )

    return {
        word.strip()
        for word in words
        if word.strip()
    }


# =========================================
# BUILD GENRE MAP
# =========================================

genre_map = {}

for _, row in df.iterrows():

    title = str(
        row["title"]
    ).lower()

    genre_map[title] = parse_genres(
        row["genres"]
    )


# =========================================
# TEST MOVIES
# =========================================

test_movies = [
    "Dune: Part Two",
    "The Dark Knight",
    "Interstellar",
    "Inception",
    "The Matrix",
]


# =========================================
# EVALUATION
# =========================================

total_precision = 0

total_genre_relevance = 0


for movie in test_movies:

    recommendations = recommend_movies(
        movie,
        5
    )


    movie_genres = genre_map.get(
        movie.lower(),
        set()
    )


    relevant_count = 0


    print(
        "\n"
        + "=" * 60
    )

    print(
        f"Movie: {movie}"
    )


    print(
        f"Original genres: "
        f"{', '.join(movie_genres)}"
    )


    print(
        "Recommendations:"
    )


    for recommendation in recommendations:

        title = recommendation["title"]

        recommended_genres = genre_map.get(
            title.lower(),
            set()
        )


        shared_genres = (
            movie_genres
            & recommended_genres
        )


        # A recommendation is considered
        # genre-relevant if it shares at
        # least TWO genres.

        if len(shared_genres) >= 2:

            relevant_count += 1


        print(
            f"  - {title}"
        )

        print(
            f"    Similarity: "
            f"{recommendation['similarity']}"
        )

        print(
            f"    Shared genres: "
            f"{', '.join(shared_genres) if shared_genres else 'None'}"
        )

      


    # =====================================
    # PRECISION @ 5
    # =====================================

    precision = (
        relevant_count / 5
    )


    total_precision += precision


    print(
        f"\nGenre-relevant: "
        f"{relevant_count}/5"
    )


    print(
        f"Genre Precision@5: "
        f"{precision:.2f}"
    )


# =========================================
# AVERAGE
# =========================================

average_precision = (
    total_precision
    / len(test_movies)
)


print(
    "\n"
    + "=" * 60
)

print(
    f"Average Genre Precision@5: "
    f"{average_precision:.2f}"
)

print(
    "=" * 60
)