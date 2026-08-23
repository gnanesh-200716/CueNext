import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer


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


# Create TF-IDF vectorizer
vectorizer = TfidfVectorizer(
    stop_words="english"
)


# Convert text into numerical vectors
tfidf_matrix = vectorizer.fit_transform(
    df["features"]
)


print("\nTF-IDF Matrix Shape:")
print(tfidf_matrix.shape)


print("\nNumber of features:")
print(len(vectorizer.get_feature_names_out()))


print("\nFirst 20 features:")
print(
    vectorizer
    .get_feature_names_out()[:20]
)


print("\nDune vector:")
print(
    tfidf_matrix[0].toarray()
)