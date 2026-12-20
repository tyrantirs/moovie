import type { Movie, MovieDetails, TVShowDetails } from '@/types/tmdb';
import { isLowDataModeEnabled } from './settings';

const IMAGE_BASE_URL = process.env.NEXT_PUBLIC_IMAGE_BASE_URL || 'https://fastcdn.hahaevilcraft.site/t/p/';
export const EMPTY_MOVIE_IMAGE = '/images/empty-movie-state.png';
export const EMPTY_ACTOR_IMAGE = '/images/empty-actor-state.png';

const selectSize = (size: 'medium' | 'large' | 'small') => {
  if (isLowDataModeEnabled()) {
    return 'w92';
  }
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
  return `${IMAGE_BASE_URL}${imgSize}/${url}?v=1`;
};

export const getMovieImageUrl = (data: Movie | MovieDetails | TVShowDetails) => {
  const lowData = isLowDataModeEnabled();
  const backdrop =
    data.backdrop_path === null
      ? EMPTY_MOVIE_IMAGE
      : `${IMAGE_BASE_URL}${lowData ? 'w300' : 'w1280'}${data.backdrop_path}?v=1`;
  const poster =
    data.poster_path === null
      ? EMPTY_MOVIE_IMAGE
      : `${IMAGE_BASE_URL}${lowData ? 'w92' : 'w780'}${data.poster_path}?v=1`;
  return {
    backdrop,
    poster,
  } as const;
};
