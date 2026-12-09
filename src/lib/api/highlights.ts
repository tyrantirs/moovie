import tmdbClient from '@/lib/tmdb';
import type { Movie, MovieResponse } from '@/types/tmdb';

export type HighlightType = 'featured' | 'popular' | 'new';

export const HIGHLIGHT_ENDPOINTS: Record<
  HighlightType,
  { title: string; url: string }
> = {
  featured: { title: 'Featured', url: '3/trending/movie/day' },
  popular: { title: 'Popular', url: '3/movie/popular' },
  new: { title: 'New', url: '3/movie/now_playing' },
};

export async function fetchHighlightMovies(type: HighlightType): Promise<Movie[]> {
  const res = await tmdbClient.get<MovieResponse>(HIGHLIGHT_ENDPOINTS[type].url);
  return res.data.results ?? [];
}
