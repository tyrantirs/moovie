import tmdbClient from '@/lib/tmdb';
import type { SearchMovie, SearchPerson, SearchShow } from '@/types/tmdb';

export interface MultiSearchResult {
  page: number;
  total_pages: number;
  movies: SearchMovie[];
  tv: SearchShow[];
  people: SearchPerson[];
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
  return {
    page: res.data.page,
    total_pages: res.data.total_pages,
    movies: results.filter((r) => r.media_type === 'movie') as unknown as SearchMovie[],
    tv: results.filter((r) => r.media_type === 'tv') as unknown as SearchShow[],
    people: results.filter((r) => r.media_type === 'person') as unknown as SearchPerson[],
  };
}
