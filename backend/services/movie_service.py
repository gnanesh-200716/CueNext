import json
from pathlib import Path


DATA_FILE = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "movies.json"
)


def get_movies():
    with open(DATA_FILE, "r", encoding="utf-8") as file:
        return json.load(file)


def search_movies(query: str):
    movies = get_movies()

    query = query.strip().lower()

    if not query:
        return movies

    results = []

    for movie in movies:

        title_match = query in movie["title"].lower()

        genre_match = any(
            query in genre.lower()
            for genre in movie["genre"]
        )

        keyword_match = any(
            query in keyword.lower()
            for keyword in movie.get("keywords", [])
        )

        overview_match = query in movie.get(
            "overview", ""
        ).lower()

        if (
            title_match
            or genre_match
            or keyword_match
            or overview_match
        ):
            results.append(movie)

    return results


def get_movie(movie_id: int):
    movies = get_movies()

    for movie in movies:
        if movie["id"] == movie_id:
            return movie

    return None