const STORAGE_KEY = "cinematch_ratings";


export function getRatings() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return [];
    }

    return JSON.parse(saved);

  } catch (error) {

    console.error(
      "Unable to load ratings:",
      error
    );

    return [];
  }
}


export function getMovieRating(movieId) {

  const ratings = getRatings();

  const rating = ratings.find(
    (item) => item.movieId === movieId
  );

  return rating ? rating.rating : null;
}


export function saveRating(movieId, rating) {

  const ratings = getRatings();

  const existingIndex = ratings.findIndex(
    (item) => item.movieId === movieId
  );


  const ratingData = {
    movieId: movieId,
    rating: rating,
    ratedAt: new Date().toISOString(),
  };


  if (existingIndex !== -1) {

    ratings[existingIndex] = ratingData;

  } else {

    ratings.push(ratingData);

  }


  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(ratings)
  );


  return ratings;
}


export function removeRating(movieId) {

  const ratings = getRatings();

  const updatedRatings = ratings.filter(
    (item) => item.movieId !== movieId
  );


  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedRatings)
  );


  return updatedRatings;
}