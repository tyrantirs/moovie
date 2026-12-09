'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { PosterCard } from '@/components/cards/PosterCard';
import { FilterPanel, type DiscoverFilters } from '@/components/discover/FilterPanel';
import { Button, Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchDiscoverShows } from '@/lib/api/tv';
import { getGenres, primeGenres } from '@/lib/genres';
import type { Genre, TVShowType } from '@/types/tmdb';

const YEAR_BOUNDS: [number, number] = [1960, new Date().getFullYear() + 2];

const INITIAL_FILTERS: DiscoverFilters = {
  genres: [],
  yearRange: YEAR_BOUNDS,
  minRating: 0,
  runtimeBand: 'any',
  language: '',
  sortBy: 'popularity.desc',
};

export function TVShowsView() {
  const [filters, setFilters] = useState<DiscoverFilters>(INITIAL_FILTERS);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [shows, setShows] = useState<TVShowType[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    primeGenres();
    getGenres('tv').then(setGenres).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams({
        page: String(page),
        sort_by: filters.sortBy,
        'vote_count.gte': '30',
      });

      if (query.trim()) {
        params.set('query', query.trim());
        const res = await fetchDiscoverShows(
          `https://api.themoviedb.org/3/search/tv?${params.toString()}`
        );
        setShows(res.results ?? []);
        setTotalPages(Math.min(res.total_pages ?? 1, 500));
        return;
      }

      if (filters.genres.length) params.set('with_genres', filters.genres.join(','));
      if (filters.minRating > 0) params.set('vote_average.gte', String(filters.minRating));
      if (filters.language) params.set('with_original_language', filters.language);
      params.set('first_air_date.gte', `${filters.yearRange[0]}-01-01`);
      params.set('first_air_date.lte', `${filters.yearRange[1]}-12-31`);

      if (filters.runtimeBand === 'short') params.set('with_runtime.lte', '29');
      if (filters.runtimeBand === 'standard') {
        params.set('with_runtime.gte', '30');
        params.set('with_runtime.lte', '59');
      }
      if (filters.runtimeBand === 'long') params.set('with_runtime.gte', '60');

      const res = await fetchDiscoverShows(
        `https://api.themoviedb.org/3/discover/tv?${params.toString()}`
      );
      setShows(res.results ?? []);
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
            <p className="eyebrow catalog__eyebrow">Small Screen</p>
            <h1 className="catalog__title display">TV Shows</h1>
            <p className="catalog__sub">
              Explore series, limited runs, and documentaries from every era.
            </p>
          </div>
          <label className="catalog__search" aria-label="Search TV shows">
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
              placeholder="Search TV shows…"
            />
          </label>
        </header>

        <div className="catalog__layout">
          <FilterPanel
            kind="tv"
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
            ) : shows.length === 0 ? (
              <div className="catalog__empty meta">No series matched those filters.</div>
            ) : (
              <>
                <div className="catalog__grid">
                  {shows.map((s) => (
                    <PosterCard
                      key={s.id}
                      id={s.id}
                      type="tv"
                      title={s.name}
                      posterPath={s.poster_path}
                      rating={s.vote_average}
                      releaseDate={s.first_air_date || s.release_date}
                      genreIds={s.genre_ids}
                      adult={s.adult}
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
