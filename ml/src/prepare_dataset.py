import pandas as pd
import ast
from pathlib import Path


# =========================================
# PATHS
# =========================================

DATA_DIR = (
    Path(__file__).resolve().parent.parent
    / "data"
)

INPUT_FILE = DATA_DIR / "tmdb_5000_movies.csv"

OUTPUT_FILE = DATA_DIR / "movies_large.csv"


# =========================================
# LOAD DATA
# =========================================

df = pd.read_csv(INPUT_FILE)


print("\nOriginal shape:")
print(df.shape)


# =========================================
# EXTRACT NAMES FROM JSON-LIKE COLUMNS
# =========================================

def extract_names(value):

    if pd.isna(value):
        return ""

    try:

        items = ast.literal_eval(value)

        return " ".join(
            item["name"]
            for item in items
            if "name" in item
        )

    except (ValueError, SyntaxError, TypeError):

        return ""


df["genres"] = df["genres"].apply(
    extract_names
)

df["keywords"] = df["keywords"].apply(
    extract_names
)


# =========================================
# HANDLE MISSING OVERVIEWS
# =========================================

df["overview"] = df["overview"].fillna("")


# =========================================
# REMOVE DUPLICATE TITLES
# =========================================

df = df.drop_duplicates(
    subset=["title"],
    keep="first"
)


# =========================================
# KEEP ONLY WHAT OUR ML NEEDS
# =========================================

df = df[
    [
        "id",
        "title",
        "genres",
        "keywords",
        "overview"
    ]
]


# =========================================
# REMOVE INVALID TITLES
# =========================================

df["title"] = df["title"].fillna("").str.strip()

df = df[
    df["title"] != ""
]


# =========================================
# SAVE CLEAN DATASET
# =========================================

df.to_csv(
    OUTPUT_FILE,
    index=False
)


# =========================================
# REPORT
# =========================================

print("\nCleaned shape:")
print(df.shape)


print("\nColumns:")
print(df.columns.tolist())


print("\nMissing values:")
print(df.isnull().sum())


print("\nFirst 5 cleaned movies:")

print(
    df.head().to_string(
        index=False
    )
)


print(
    f"\nSaved cleaned dataset to:\n"
    f"{OUTPUT_FILE}"
)