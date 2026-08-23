from recommender import recommend_movies


test_movies = [
    "Dune: Part Two",
    "The Dark Knight",
    "Interstellar",
    "Inception",
    "The Matrix",
]


for movie in test_movies:

    print("\n" + "=" * 60)

    print(
        f"Recommendations for: {movie}"
    )

    print("=" * 60)


    recommendations = recommend_movies(
        movie,
        5
    )


    for index, recommendation in enumerate(
        recommendations,
        start=1
    ):

        print(
            f"{index}. "
            f"{recommendation['title']} "
            f"→ "
            f"{recommendation['similarity']}"
        )