import pandas as pd
import json
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parent.parent


# =========================================
# LOAD ORIGINAL MOVIES
# =========================================

with open(
    PROJECT_ROOT.parent
    / "backend"
    / "data"
    / "movies.json",
    "r",
    encoding="utf-8"
) as file:

    original_movies = json.load(file)


# =========================================
# LOAD LARGE DATASET
# =========================================

large_data = pd.read_csv(
    PROJECT_ROOT
    / "data"
    / "movies_large.csv"
)


large_titles = set(
    large_data["title"]
    .str.lower()
)


# =========================================
# COMPARE
# =========================================

print("\nOriginal movies missing from large dataset:\n")

for movie in original_movies:

    title = movie["title"]

    if title.lower() not in large_titles:

        print(f"❌ {title}")

print("\nOriginal movies available in large dataset:\n")

for movie in original_movies:

    title = movie["title"]

    if title.lower() in large_titles:

        print(f"✅ {title}")