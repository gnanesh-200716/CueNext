const STORAGE_KEY = "cinematch_watchlist";

export function getWatchlist() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return [];
    }

    return JSON.parse(saved);
  } catch (error) {
    console.error("Unable to load watchlist:", error);
    return [];
  }
}


export function isInWatchlist(movieId) {
  const watchlist = getWatchlist();

  return watchlist.some(
    (movie) => movie.id === movieId
  );
}


export function addToWatchlist(movie) {
  const watchlist = getWatchlist();

  const alreadyExists = watchlist.some(
    (item) => item.id === movie.id
  );

  if (alreadyExists) {
    return watchlist;
  }

  const updatedWatchlist = [
    ...watchlist,
    movie
  ];

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedWatchlist)
  );

  return updatedWatchlist;
}


export function removeFromWatchlist(movieId) {
  const watchlist = getWatchlist();

  const updatedWatchlist = watchlist.filter(
    (movie) => movie.id !== movieId
  );

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedWatchlist)
  );

  return updatedWatchlist;
}