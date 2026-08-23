import pandas as pd
import json

from pathlib import Path


# =========================================
# PATHS
# =========================================

PROJECT_ROOT = (
    Path(__file__).resolve().parent.parent
)

LARGE_DATASET = (
    PROJECT_ROOT
    / "data"
    / "movies_large.csv"
)

ORIGINAL_DATASET = (
    PROJECT_ROOT.parent
    / "backend"
    / "data"
    / "movies.json"
)

OUTPUT_DATASET = (
    PROJECT_ROOT
    / "data"
    / "movies_final.csv"
)


# =========================================
# LOAD LARGE DATASET
# =========================================

large_df = pd.read_csv(
    LARGE_DATASET
)

print(
    f"Large dataset: "
    f"{len(large_df)} movies"
)


# =========================================
# LOAD ORIGINAL MOVIES
# =========================================

with open(
    ORIGINAL_DATASET,
    "r",
    encoding="utf-8"
) as file:

    original_movies = json.load(file)


original_df = pd.DataFrame(
    original_movies
)


print(
    f"Original dataset: "
    f"{len(original_df)} movies"
)


# =========================================
# PREPARE ORIGINAL DATA
# =========================================

original_df["genres"] = (
    original_df["genre"]
    .apply(
        lambda genres:
        " ".join(genres)
        if isinstance(genres, list)
        else str(genres)
    )
)


original_df["keywords"] = (
    original_df["keywords"]
    .apply(
        lambda keywords:
        " ".join(keywords)
        if isinstance(keywords, list)
        else str(keywords)
    )
)


original_df = original_df[
    [
        "id",
        "title",
        "genres",
        "keywords",
        "overview"
    ]
]


# =========================================
# FIND MISSING MOVIES
# =========================================

large_titles = set(
    large_df["title"]
    .str.lower()
)


missing_movies = (
    original_df[
        ~original_df["title"]
        .str.lower()
        .isin(large_titles)
    ]
)


print(
    "\nMovies being added:"
)

for title in missing_movies["title"]:

    print(
        f"  + {title}"
    )


# =========================================
# MERGE
# =========================================

final_df = pd.concat(
    [
        large_df[
            [
                "id",
                "title",
                "genres",
                "keywords",
                "overview"
            ]
        ],
        missing_movies
    ],
    ignore_index=True
)


# =========================================
# REMOVE DUPLICATES
# =========================================

final_df = (
    final_df
    .drop_duplicates(
        subset=["title"],
        keep="first"
    )
)


# =========================================
# SAVE
# =========================================

final_df.to_csv(
    OUTPUT_DATASET,
    index=False
)


print(
    f"\nFinal dataset: "
    f"{len(final_df)} movies"
)

print(
    f"\nSaved to:\n"
    f"{OUTPUT_DATASET}"
)