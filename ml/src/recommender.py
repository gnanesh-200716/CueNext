import pandas as pd

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


from pathlib import Path


DATA_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "movies.csv"
)


# =========================
# LOAD DATA
# =========================

df = pd.read_csv(DATA_PATH)


# =========================
# CREATE FEATURES
# =========================

df["features"] = (
    (df["genres"] + " ") * 3
    + (df["keywords"] + " ") * 2
    + df["overview"]
)


# =========================
# TF-IDF
# =========================

vectorizer = TfidfVectorizer(
    stop_words="english"
)

tfidf_matrix = vectorizer.fit_transform(
    df["features"]
)


# =========================
# COSINE SIMILARITY
# =========================

similarity_matrix = cosine_similarity(
    tfidf_matrix
)


# =========================
# RECOMMENDATION FUNCTION
# =========================

def recommend_movies(
    movie_title,
    number_of_recommendations=5
):

    # Find movie
    matches = df[
        df["title"].str.lower()
        == movie_title.lower()
    ]

    if matches.empty:

        return []


    movie_index = matches.index[0]


    # Get similarity scores
    similarity_scores = list(
        enumerate(
            similarity_matrix[movie_index]
        )
    )


    # Sort from highest similarity
    similarity_scores = sorted(
        similarity_scores,
        key=lambda x: x[1],
        reverse=True
    )


    # Remove the movie itself
    similarity_scores = similarity_scores[1:]


    # Get top recommendations
    top_movies = similarity_scores[
        :number_of_recommendations
    ]


    recommendations = []

    for index, score in top_movies:

        recommendations.append({
            "title": df.iloc[index]["title"],
            "similarity": round(
                float(score),
                3
            )
        })


    return recommendations


# =========================
# TEST
# =========================

if __name__ == "__main__":

    movie = "The Dark Knight"

    recommendations = recommend_movies(
        movie,
        5
    )


    print(
        f"\nRecommendations for: {movie}\n"
    )


    for movie in recommendations:

        print(
            f"{movie['title']} "
            f"→ similarity: "
            f"{movie['similarity']}"
        )