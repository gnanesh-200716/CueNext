import json

from large_recommender import recommend_movies


# =========================================
# LOAD GROUND TRUTH
# =========================================

with open(
    "data/evaluation_large.json",
    "r",
    encoding="utf-8"
) as file:

    ground_truth = json.load(file)


# =========================================
# PRECISION @ K
# =========================================

def precision_at_k(
    recommended_movies,
    relevant_movies,
    k
):

    recommended_movies = recommended_movies[:k]

    relevant_count = sum(
        movie in relevant_movies
        for movie in recommended_movies
    )

    if k == 0:
        return 0

    return relevant_count / k


# =========================================
# EVALUATE
# =========================================

K = 5

scores = []


for movie, relevant_movies in ground_truth.items():

    recommendations = recommend_movies(
        movie,
        K
    )

    recommended_titles = [
        recommendation["title"]
        for recommendation in recommendations
    ]


    score = precision_at_k(
        recommended_titles,
        relevant_movies,
        K
    )


    scores.append(score)


    print("\n" + "=" * 60)

    print(
        f"Movie: {movie}"
    )

    print(
        f"Precision@{K}: {score:.2f}"
    )

    print(
        "Recommended:"
    )


    for title in recommended_titles:

        print(
            f"  - {title}"
        )


# =========================================
# AVERAGE
# =========================================

average_precision = (
    sum(scores) / len(scores)
)


print("\n" + "=" * 60)

print(
    f"Average Precision@{K}: "
    f"{average_precision:.2f}"
)