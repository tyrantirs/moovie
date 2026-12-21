import tmdbClient from '@/lib/tmdb';
import type {
  MovieCredit,
  MovieDetails,
  MovieImages,
  Movie,
  MovieResponse,
  MovieVideo,
} from '@/types/tmdb';

const movieDetailCache = new Map<string, { expiresAt: number; promise: Promise<MovieDetails> }>();

export async function fetchDiscoverMovies(
  url = 'https://api.themoviedb.org/3/discover/movie'
): Promise<MovieResponse> {
  const res = await tmdbClient.get<MovieResponse>(url);
  return res.data;
}

export async function fetchMovie(id: string): Promise<MovieDetails> {
  const cached = movieDetailCache.get(id);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;
  const promise = tmdbClient.get<MovieDetails>(`3/movie/${id}`).then((res) => res.data);
  const entry = { expiresAt: Date.now() + 120_000, promise };
  movieDetailCache.set(id, entry);
  void promise.catch(() => {
    if (movieDetailCache.get(id) === entry) movieDetailCache.delete(id);
  });
  return promise;
}

export function prefetchMovie(id: string | number): void {
  void fetchMovie(String(id)).catch(() => undefined);
}

export async function fetchMovieCredits(id: string): Promise<MovieCredit> {
  const res = await tmdbClient.get<MovieCredit>(`3/movie/${id}/credits`);
  return res.data;
}

export async function fetchMovieImages(id: string): Promise<MovieImages> {
  const res = await tmdbClient.get<MovieImages>(
    `3/movie/${id}/images?include_image_language=en`
  );
  return res.data;
}

export async function fetchSimilarMovies(id: string, page = 1): Promise<MovieResponse> {
  const res = await tmdbClient.get<MovieResponse>(
    `3/movie/${id}/similar?language=en-US&page=${page}`
  );
  return res.data;
}

export async function fetchRecommendedMovies(id: string, page = 1): Promise<MovieResponse> {
  const res = await tmdbClient.get<MovieResponse>(`3/movie/${id}/recommendations?language=en-US&page=${page}`);
  return res.data;
}

export async function fetchMovieKeywords(id: string): Promise<{ keywords: Array<{ id: number; name: string }> }> {
  const res = await tmdbClient.get<{ keywords: Array<{ id: number; name: string }> }>(`3/movie/${id}/keywords`);
  return res.data;
}

export async function fetchMoviesByKeywords(keywordIds: number[]): Promise<Movie[]> {
  if (!keywordIds.length) return [];
  const res = await tmdbClient.get<MovieResponse>(`3/discover/movie?with_keywords=${keywordIds.join('|')}&sort_by=popularity.desc&include_adult=false&language=en-US&page=1`);
  return res.data.results ?? [];
}

export async function fetchPersonMovieCredits(id: number): Promise<{ cast: Movie[]; crew: Array<Movie & { job?: string }> }> {
  const res = await tmdbClient.get<{ cast: Movie[]; crew: Array<Movie & { job?: string }> }>(`3/person/${id}/movie_credits?language=en-US`);
  return res.data;
}

export async function fetchMovieCollection(id: number): Promise<{ parts: Movie[] }> {
  const res = await tmdbClient.get<{ parts: Movie[] }>(`3/collection/${id}?language=en-US`);
  return res.data;
}

export async function fetchMovieVideos(
  id: string
): Promise<{ id: string; results: MovieVideo[] }> {
  const res = await tmdbClient.get<{ id: string; results: MovieVideo[] }>(
    `3/movie/${id}/videos?language=en-US`
  );
  return res.data;
}

export async function fetchMovieReviews(id: string) {
  const res = await tmdbClient.get<{
    results: Array<{
      id: string;
      author: string;
      content: string;
      created_at?: string;
      author_details?: { rating?: number | null };
    }>;
  }>(`3/movie/${id}/reviews?language=en-US&page=1`);
  return res.data.results ?? [];
}
