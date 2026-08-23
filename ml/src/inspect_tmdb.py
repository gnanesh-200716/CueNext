import pandas as pd
from pathlib import Path


DATA_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "tmdb_5000_movies.csv"
)


# =========================
# LOAD DATASET
# =========================

df = pd.read_csv(DATA_PATH)


# =========================
# BASIC INFORMATION
# =========================

print("\nDataset Shape:")
print(df.shape)


print("\nColumns:")
print(df.columns.tolist())


print("\nFirst 5 Movies:")
print(
    df[
        ["id", "title", "genres", "keywords", "overview"]
    ].head()
)


# =========================
# MISSING VALUES
# =========================

print("\nMissing Values:")

print(
    df[
        ["id", "title", "genres", "keywords", "overview"]
    ].isnull().sum()
)


# =========================
# DUPLICATES
# =========================

print("\nDuplicate Titles:")

print(
    df["title"].duplicated().sum()
)


# =========================
# DATA TYPES
# =========================

print("\nData Types:")

print(
    df[
        ["id", "title", "genres", "keywords", "overview"]
    ].dtypes
)