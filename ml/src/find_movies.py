import pandas as pd
from pathlib import Path


DATA_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "movies_large.csv"
)


df = pd.read_csv(DATA_PATH)


search_terms = [
    "dune",
    "helix",
    "inception",
    "dark knight",
    "matrix",
]


for term in search_terms:

    print("\n" + "=" * 60)

    print(f"Searching for: {term}")

    print("=" * 60)


    matches = df[
        df["title"]
        .str.contains(
            term,
            case=False,
            na=False
        )
    ]


    if matches.empty:

        print("No matches found.")

    else:

        for title in matches["title"]:

            print(title)