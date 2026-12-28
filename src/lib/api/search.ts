import tmdbClient from '@/lib/tmdb';
import type { SearchMovie, SearchPerson, SearchShow } from '@/types/tmdb';

export interface MultiSearchResult {
  page: number;
  total_pages: number;
  movies: SearchMovie[];
  tv: SearchShow[];
  people: SearchPerson[];
  anime: Array<{ type: 'movie' | 'tv'; item: SearchMovie | SearchShow }>;
}

const ANIMATION_GENRE_ID = 16;

/** Anime = Animation genre (16) with Japanese original language. */
export function isAnimeSearchResult(result: { genre_ids?: number[]; original_language?: string }): boolean {
  return result.original_language === 'ja' && !!result.genre_ids?.includes(ANIMATION_GENRE_ID);
}

export async function fetchMultiSearch(
  query: string,
  page = 1
): Promise<MultiSearchResult> {
  const res = await tmdbClient.get<{
    page: number;
    total_pages: number;
    results: Array<Record<string, unknown>>;
  }>('3/search/multi', {
    params: { query, page },
  });

  const results = res.data.results ?? [];
  const movies = results.filter((r) => r.media_type === 'movie') as unknown as SearchMovie[];
  const tv = results.filter((r) => r.media_type === 'tv') as unknown as SearchShow[];
  return {
    page: res.data.page,
    total_pages: res.data.total_pages,
    movies,
    tv,
    people: results.filter((r) => r.media_type === 'person') as unknown as SearchPerson[],
    anime: [
      ...movies.filter(isAnimeSearchResult).map((item) => ({ type: 'movie' as const, item })),
      ...tv.filter(isAnimeSearchResult).map((item) => ({ type: 'tv' as const, item })),
    ],
  };
}
