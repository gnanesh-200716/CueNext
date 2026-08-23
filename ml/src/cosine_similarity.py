import pandas as pd

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


DATA_PATH = "data/movies.csv"


# Load dataset
df = pd.read_csv(DATA_PATH)


# Combine movie information
df["features"] = (
    df["genres"]
    + " "
    + df["keywords"]
    + " "
    + df["overview"]
)


# Convert text into TF-IDF vectors
vectorizer = TfidfVectorizer(
    stop_words="english"
)

tfidf_matrix = vectorizer.fit_transform(
    df["features"]
)


# Calculate similarity between every movie
similarity_matrix = cosine_similarity(
    tfidf_matrix
)


print("\nSimilarity Matrix Shape:")
print(similarity_matrix.shape)


print("\nSimilarity Matrix:")
print(similarity_matrix)


# Find Dune
dune_index = df[
    df["title"] == "Dune: Part Two"
].index[0]


print("\nSimilarity with Dune: Part Two:\n")


for index, score in enumerate(
    similarity_matrix[dune_index]
):

    print(
        f"{df.iloc[index]['title']}: "
        f"{score:.3f}"
    )