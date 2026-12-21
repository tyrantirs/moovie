type Recommendation = {
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
};

/** Drop loose TMDB matches that share only a broad genre with the current movie. */
export function filterRelatedMovies<T extends { genre_ids?: number[] }>(items: T[], sourceGenreIds: number[]): T[] {
  if (sourceGenreIds.length < 2) return items;
  const sourceGenres = new Set(sourceGenreIds);
  return items.filter((item) =>
    (item.genre_ids || []).filter((genreId) => sourceGenres.has(genreId)).length >= 2
  );
}

/** Favor recent, well-reviewed titles while retaining TMDB's similarity pool. */
export function rankRecentRecommendations<T extends Recommendation>(items: T[]): T[] {
  const dated = items.filter((item) => item.release_date || item.first_air_date);
  const fresh = dated.filter((item) => {
    const year = Number((item.release_date || item.first_air_date || '').slice(0, 4));
    return year >= new Date().getFullYear() - 10 && (item.vote_count || 0) >= 20;
  });
  const candidates = fresh.length >= 6 ? fresh : dated;
  return [...candidates].sort((a, b) => {
    const yearA = Number((a.release_date || a.first_air_date || '').slice(0, 4)) || 0;
    const yearB = Number((b.release_date || b.first_air_date || '').slice(0, 4)) || 0;
    const score = (item: T, year: number) =>
      (item.vote_average || 0) * 1.7 + Math.log10((item.vote_count || 0) + 1) * 0.65 +
      Math.log10((item.popularity || 0) + 1) * 0.45 + (year - 2000) * 0.16;
    return score(b, yearB) - score(a, yearA);
  });
}
