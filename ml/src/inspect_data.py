import pandas as pd


DATA_PATH = "data/movies.csv"


df = pd.read_csv(DATA_PATH)


print("\nDataset:")
print(df)


print("\nColumns:")
print(df.columns.tolist())


print("\nNumber of movies:")
print(len(df))


print("\nMissing values:")
print(df.isnull().sum())