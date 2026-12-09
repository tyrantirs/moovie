'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { PosterCard } from '@/components/cards/PosterCard';
import { FilterPanel, type DiscoverFilters } from '@/components/discover/FilterPanel';
import { Button, Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchDiscoverMovies } from '@/lib/api/movies';
import { getGenres, primeGenres } from '@/lib/genres';
import type { Genre, Movie } from '@/types/tmdb';

const YEAR_BOUNDS: [number, number] = [1950, new Date().getFullYear() + 2];

const INITIAL_FILTERS: DiscoverFilters = {
  genres: [],
  yearRange: YEAR_BOUNDS,
  minRating: 0,
  runtimeBand: 'any',
  language: '',
  sortBy: 'popularity.desc',
};

export function MoviesView() {
  const [filters, setFilters] = useState<DiscoverFilters>(INITIAL_FILTERS);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    primeGenres();
    getGenres('movie').then(setGenres).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams({
        page: String(page),
        sort_by: filters.sortBy,
        'vote_count.gte': '50',
      });

      if (query.trim()) {
        params.set('query', query.trim());
        const res = await fetchDiscoverMovies(
          `https://api.themoviedb.org/3/search/movie?${params.toString()}`
        );
        setMovies(res.results ?? []);
        setTotalPages(Math.min(res.total_pages ?? 1, 500));
        return;
      }

      if (filters.genres.length) params.set('with_genres', filters.genres.join(','));
      if (filters.minRating > 0) params.set('vote_average.gte', String(filters.minRating));
      if (filters.language) params.set('with_original_language', filters.language);
      params.set('primary_release_date.gte', `${filters.yearRange[0]}-01-01`);
      params.set('primary_release_date.lte', `${filters.yearRange[1]}-12-31`);

      if (filters.runtimeBand === 'short') params.set('with_runtime.lte', '89');
      if (filters.runtimeBand === 'standard') {
        params.set('with_runtime.gte', '90');
        params.set('with_runtime.lte', '119');
      }
      if (filters.runtimeBand === 'feature') {
        params.set('with_runtime.gte', '120');
        params.set('with_runtime.lte', '149');
      }
      if (filters.runtimeBand === 'epic') params.set('with_runtime.gte', '150');

      const res = await fetchDiscoverMovies(
        `https://api.themoviedb.org/3/discover/movie?${params.toString()}`
      );
      setMovies(res.results ?? []);
      setTotalPages(Math.min(res.total_pages ?? 1, 500));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [filters, query, page]);

  useEffect(() => {
    const t = window.setTimeout(load, 220);
    return () => window.clearTimeout(t);
  }, [load]);

  return (
    <>
      <SiteHeader />
      <main id="main" className="container-lm catalog">
        <header className="catalog__head">
          <div>
            <p className="eyebrow catalog__eyebrow">The Archive</p>
            <h1 className="catalog__title display">Movies</h1>
            <p className="catalog__sub">
              Browse feature films across decades, genres, and critical ratings.
            </p>
          </div>
          <label className="catalog__search" aria-label="Filter movies by title">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search movies…"
            />
          </label>
        </header>

        <div className="catalog__layout">
          <FilterPanel
            kind="movie"
            genres={genres}
            filters={filters}
            yearBounds={YEAR_BOUNDS}
            onChange={(next) => {
              setFilters(next);
              setPage(1);
            }}
            onReset={() => {
              setFilters(INITIAL_FILTERS);
              setPage(1);
            }}
          />

          <div>
            {loading ? (
              <div className="catalog__grid">
                {Array.from({ length: 12 }).map((_, i) => (
                  <Skeleton key={i} shape="poster" />
                ))}
              </div>
            ) : error ? (
              <ErrorState onRetry={load} />
            ) : movies.length === 0 ? (
              <div className="catalog__empty meta">No films matched those filters.</div>
            ) : (
              <>
                <div className="catalog__grid">
                  {movies.map((m) => (
                    <PosterCard
                      key={m.id}
                      id={m.id}
                      type="movie"
                      title={m.title}
                      posterPath={m.poster_path}
                      rating={m.vote_average}
                      releaseDate={m.release_date}
                      genreIds={m.genre_ids}
                      adult={m.adult}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="catalog__pagination">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <span className="meta">
                      Page {page} / {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
