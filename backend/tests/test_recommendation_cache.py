from src.large_recommender import get_similarity_matrix, recommend_movies


def test_similarity_matrix_is_precomputed_and_reusable():
    matrix = get_similarity_matrix()

    assert matrix is not None
    assert matrix.shape[0] > 100
    assert matrix.shape[0] == matrix.shape[1]

    recommendations = recommend_movies("Dune: Part Two", number_of_recommendations=3)

    assert isinstance(recommendations, list)
    assert len(recommendations) <= 3
    assert recommendations[0]["title"] != "Dune: Part Two"
