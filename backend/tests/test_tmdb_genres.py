from services.tmdb_service import (
    get_movie_genre_id,
    get_tv_genre_id,
    MOVIE_GENRE_IDS,
    TV_GENRE_IDS,
)


def test_movie_genre_mapping_uses_tmdb_ids():
    assert get_movie_genre_id("History") == 36
    assert get_movie_genre_id("Sci-Fi") == 878
    assert get_movie_genre_id("Science Fiction") == 878
    assert MOVIE_GENRE_IDS["History"] == 36


def test_tv_genre_mapping_uses_tmdb_ids():
    assert get_tv_genre_id("Action & Adventure") == 10759
    assert get_tv_genre_id("Sci-Fi & Fantasy") == 10765
    assert get_tv_genre_id("Kids") == 10762
    assert TV_GENRE_IDS["Action & Adventure"] == 10759
