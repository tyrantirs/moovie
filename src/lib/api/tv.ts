import tmdbClient from '@/lib/tmdb';
import type {
  MovieCredit,
  MovieImages,
  MovieVideo,
  TVShowDetails,
  TVShowResponse,
  TVShowSeasonDetails,
  TVShowType,
} from '@/types/tmdb';

const tvDetailCache = new Map<string, { expiresAt: number; promise: Promise<TVShowDetails> }>();

export async function fetchNewShows(): Promise<TVShowType[]> {
  const res = await tmdbClient.get<TVShowResponse>('3/trending/tv/day');
  return res.data.results ?? [];
}

export async function fetchOnTheAirShows(): Promise<TVShowType[]> {
  const res = await tmdbClient.get<TVShowResponse>('3/tv/on_the_air?language=en-US&page=1');
  return res.data.results ?? [];
}

export async function fetchDiscoverShows(
  url = 'https://api.themoviedb.org/3/discover/tv'
): Promise<TVShowResponse> {
  const res = await tmdbClient.get<TVShowResponse>(url);
  return res.data;
}

export async function fetchTvShow(id: string): Promise<TVShowDetails> {
  const cached = tvDetailCache.get(id);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;
  const promise = tmdbClient.get<TVShowDetails>(`3/tv/${id}?append_to_response=external_ids`).then((res) => res.data);
  const entry = { expiresAt: Date.now() + 120_000, promise };
  tvDetailCache.set(id, entry);
  void promise.catch(() => {
    if (tvDetailCache.get(id) === entry) tvDetailCache.delete(id);
  });
  return promise;
}

export function prefetchTvShow(id: string | number): void {
  void fetchTvShow(String(id)).catch(() => undefined);
}

export async function fetchTvShowCredits(id: string): Promise<MovieCredit> {
  const res = await tmdbClient.get<MovieCredit>(`3/tv/${id}/credits`);
  return res.data;
}

export async function fetchTvShowImages(id: string): Promise<MovieImages> {
  const res = await tmdbClient.get<MovieImages>(
    `3/tv/${id}/images?include_image_language=en`
  );
  return res.data;
}

export async function fetchSimilarTvShows(id: string, page = 1): Promise<TVShowResponse> {
  const res = await tmdbClient.get<TVShowResponse>(
    `3/tv/${id}/similar?language=en-US&page=${page}`
  );
  return res.data;
}

export async function fetchTvShowBySeason(
  id: string,
  season: number
): Promise<TVShowSeasonDetails> {
  const res = await tmdbClient.get<TVShowSeasonDetails>(`3/tv/${id}/season/${season}`);
  return res.data;
}

export async function fetchTvShowVideos(
  id: string
): Promise<{ id: string; results: MovieVideo[] }> {
  const res = await tmdbClient.get<{ id: string; results: MovieVideo[] }>(
    `3/tv/${id}/videos?language=en-US`
  );
  return res.data;
}

export async function fetchTvShowReviews(id: string) {
  const res = await tmdbClient.get<{
    results: Array<{
      id: string;
      author: string;
      content: string;
      created_at?: string;
      author_details?: { rating?: number | null };
    }>;
  }>(`3/tv/${id}/reviews?language=en-US&page=1`);
  return res.data.results ?? [];
}
