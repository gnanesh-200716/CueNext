import pandas as pd


DATA_PATH = "data/movies.csv"


df = pd.read_csv(DATA_PATH)


# Combine the movie information
df["features"] = (
    df["genres"]
    + " "
    + df["keywords"]
    + " "
    + df["overview"]
)


print("\nMovie Features:\n")

for index, movie in df.iterrows():

    print(f"Movie: {movie['title']}")

    print(f"Features: {movie['features']}")

    print("-" * 80)