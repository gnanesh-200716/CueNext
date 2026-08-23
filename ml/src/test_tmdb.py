import requests


API_KEY = "fabb966123d50685216dddd5c3852919"

url = "https://api.themoviedb.org/3/search/movie"

params = {
    "api_key": API_KEY,
    "query": "Dune",
    "language": "en-US",
    "include_adult": False,
}


try:

    response = requests.get(
        url,
        params=params,
        timeout=15
    )

    print("Status code:", response.status_code)

    print("Response:")

    print(
        response.json()
    )


except requests.exceptions.Timeout:

    print(
        "TMDB connection timed out."
    )


except requests.exceptions.RequestException as error:

    print(
        "TMDB connection failed:"
    )

    print(error)