import type { Movie, MovieDetails, TVShowDetails } from '@/types/tmdb';

const IMAGE_BASE_URL = process.env.NEXT_PUBLIC_IMAGE_BASE_URL || 'https://image.tmdb.org/t/p/';
export const EMPTY_MOVIE_IMAGE = '/images/empty-movie-state.png';
export const EMPTY_ACTOR_IMAGE = '/images/empty-actor-state.png';

const selectSize = (size: 'medium' | 'large' | 'small') => {
  const sizeOptions = {
    small: 'w300',
    medium: 'w500',
    large: 'w780',
  };
  return sizeOptions[size] || sizeOptions.medium;
};

export const getWebImage = (
  url: string,
  size: 'medium' | 'large' | 'small' = 'medium'
): string => {
  const imgSize = selectSize(size);
  return `${IMAGE_BASE_URL}${imgSize}/${url}`;
};

export const getMovieImageUrl = (data: Movie | MovieDetails | TVShowDetails) => {
  const backdrop =
    data.backdrop_path === null
      ? EMPTY_MOVIE_IMAGE
      : `${IMAGE_BASE_URL}w1280${data.backdrop_path}`;
  const poster =
    data.poster_path === null
      ? EMPTY_MOVIE_IMAGE
      : `${IMAGE_BASE_URL}w780${data.poster_path}`;
  return {
    backdrop,
    poster,
  } as const;
};
