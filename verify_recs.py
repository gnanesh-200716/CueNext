import urllib.request
import json

def test_url(url, label):
    try:
        data = json.loads(urllib.request.urlopen(url).read())
        recs = data.get('recommendations', [])
        print(f"\n=== {label} (Total: {len(recs)}) ===")
        for r in recs[:5]:
            title = r.get("title") or r.get("name") or "Untitled"
            sim = r.get("similarity")
            match_pct = r.get("match_percentage")
            year = r.get("year")
            media_type = r.get("media_type")
            print(f" - {title:32} | Sim: {sim} | Match: {match_pct}% | Year: {year} | Type: {media_type}")
    except Exception as e:
        print(f"Error testing {label}: {e}")

test_url("http://127.0.0.1:8000/api/recommendations/movie/157336?limit=5", "Movie Recs: Interstellar (157336)")
test_url("http://127.0.0.1:8000/api/recommendations/movie/286217?limit=5", "Movie Recs: The Martian (286217)")
test_url("http://127.0.0.1:8000/api/recommendations/tv/1396?limit=5", "TV Recs: Breaking Bad (1396)")
test_url("http://127.0.0.1:8000/api/recommendations/tv/66732?limit=5", "TV Recs: Stranger Things (66732)")
test_url("http://127.0.0.1:8000/api/recommendations/Inception?limit=5", "Title Recs: Inception")
