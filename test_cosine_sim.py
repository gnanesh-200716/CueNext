import os
from pathlib import Path
import requests
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Genre maps
TV_GENRES = {
    10759: "Action & Adventure",
    16: "Animation",
    35: "Comedy",
    80: "Crime",
    99: "Documentary",
    18: "Drama",
    10751: "Family",
    10762: "Kids",
    9648: "Mystery",
    10763: "News",
    10764: "Reality",
    10765: "Sci-Fi & Fantasy",
    10766: "Soap",
    10767: "Talk",
    10768: "War & Politics",
    37: "Western",
}

MOVIE_GENRES = {
    28: "Action",
    12: "Adventure",
    16: "Animation",
    35: "Comedy",
    80: "Crime",
    99: "Documentary",
    18: "Drama",
    10751: "Family",
    14: "Fantasy",
    36: "History",
    27: "Horror",
    10402: "Music",
    9648: "Mystery",
    10749: "Romance",
    878: "Science Fiction",
    10770: "TV Movie",
    53: "Thriller",
    10752: "War",
    37: "Western",
}

env_lines = Path("backend/.env").read_text().splitlines()
tmdb_key = ""
for line in env_lines:
    if line.startswith("TMDB_API_KEY"):
        tmdb_key = line.split("=", 1)[1].strip(" \"'")
        break

def extract_genre_names(item, is_tv=True):
    genre_map = TV_GENRES if is_tv else MOVIE_GENRES
    if "genres" in item and isinstance(item["genres"], list):
        return [g["name"] if isinstance(g, dict) and "name" in g else str(g) for g in item["genres"]]
    if "genre_ids" in item and isinstance(item["genre_ids"], list):
        return [genre_map.get(gid, "") for gid in item["genre_ids"] if gid in genre_map]
    return []

def build_features(item, is_tv=True):
    genre_list = extract_genre_names(item, is_tv=is_tv)
    genre_str = " ".join(genre_list)
    overview = item.get("overview") or ""
    tagline = item.get("tagline") or ""
    return (genre_str + " ") * 4 + (tagline + " ") * 2 + overview

# Fetch Breaking Bad
tv_res = requests.get(f"https://api.themoviedb.org/3/tv/1396?api_key={tmdb_key}").json()
recs_res = requests.get(f"https://api.themoviedb.org/3/tv/1396/recommendations?api_key={tmdb_key}").json()
candidates = recs_res.get("results", [])

# Also get popular/similar TV shows to enrich candidate pool
sim_res = requests.get(f"https://api.themoviedb.org/3/tv/1396/similar?api_key={tmdb_key}").json()
candidates += [c for c in sim_res.get("results", []) if c.get("id") not in {x.get("id") for x in candidates}]

source_feature = build_features(tv_res, is_tv=True)
cand_features = [build_features(c, is_tv=True) for c in candidates]

vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
tfidf_matrix = vectorizer.fit_transform([source_feature] + cand_features)

similarities = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()

ranked = []
for c, sim in zip(candidates, similarities):
    sim_float = float(sim)
    if c.get("id") == tv_res.get("id"):
        continue
    # Scaled realistic match percentage directly derived from cosine similarity
    # With 0.6+ similarity => ~90-95% match, 0.3 similarity => ~80% match
    match_pct = int(min(98, max(52, round(50 + (sim_float ** 0.6) * 50))))
    ranked.append({
        "id": c.get("id"),
        "title": c.get("name") or c.get("title"),
        "similarity": round(sim_float, 3),
        "match_percentage": match_pct,
        "first_air_date": (c.get("first_air_date") or "")[:4],
        "genres": extract_genre_names(c, is_tv=True)
    })

ranked.sort(key=lambda x: x["similarity"], reverse=True)

print(f"\n--- CineMatch Cosine Similarity for TV: {tv_res.get('name')} ---")
for r in ranked[:10]:
    print(f"{r['title']:30} | Cosine Sim: {r['similarity']:.3f} | {r['match_percentage']}% Match | {', '.join(r['genres'][:2])}")
