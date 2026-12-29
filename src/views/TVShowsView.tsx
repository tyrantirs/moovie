'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { PosterCard } from '@/components/cards/PosterCard';
import { FilterPanel, type DiscoverFilters } from '@/components/discover/FilterPanel';
import { Button, Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchDiscoverShows } from '@/lib/api/tv';
import { useSettings } from '@/context/SettingsContext';
import { getGenres, primeGenres } from '@/lib/genres';
import type { Genre, TVShowType } from '@/types/tmdb';

const YEAR_BOUNDS: [number, number] = [1960, new Date().getFullYear() + 2];
const INITIAL_FILTERS: DiscoverFilters = { genres: [], yearRange: YEAR_BOUNDS, minRating: 0, runtimeBand: 'any', language: '', sortBy: 'popularity.desc' };

export function TVShowsView() {
  const { settings } = useSettings();
  const region = settings.region;
  const [listMode, setListMode] = useState<'catalogue' | 'trending' | 'airing-week'>('catalogue');
  const [routeReady, setRouteReady] = useState(false);
  const [filters, setFilters] = useState<DiscoverFilters>(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [shows, setShows] = useState<TVShowType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [genres, setGenres] = useState<Genre[]>([]);

  useEffect(() => { primeGenres(); getGenres('tv').then(setGenres).catch(() => {}); }, []);

  useEffect(() => {
    const requestedList = new URLSearchParams(window.location.search).get('list');
    if (requestedList === 'trending' || requestedList === 'airing-week') setListMode(requestedList);
    setRouteReady(true);
  }, []);

  const load = useCallback(async () => {
    if (!routeReady) return;
    setLoading(true);
    setError(false);
    try {
      if (listMode !== 'catalogue') {
        const endpoint = listMode === 'trending'
          ? `https://api.themoviedb.org/3/trending/tv/week?page=${page}`
          : `https://api.themoviedb.org/3/tv/on_the_air?language=en-US&page=${page}`;
        const result = await fetchDiscoverShows(endpoint);
        setShows(result.results ?? []);
        setTotalPages(Math.min(result.total_pages ?? 1, 500));
        return;
      }
      const params = new URLSearchParams({
        page: String(page),
        sort_by: region && filters.sortBy === 'popularity.desc' ? 'vote_count.desc' : filters.sortBy,
      });
      if (!region) params.set('vote_count.gte', '30');
      if (filters.genres.length) params.set('with_genres', filters.genres.join(','));
      if (filters.minRating > 0) params.set('vote_average.gte', String(filters.minRating));
      if (filters.language) params.set('with_original_language', filters.language);
      if (region) params.set('with_origin_country', region);
      params.set('first_air_date.gte', `${filters.yearRange[0]}-01-01`);
      params.set('first_air_date.lte', `${filters.yearRange[1]}-12-31`);
      if (filters.runtimeBand === 'short') params.set('with_runtime.lte', '29');
      if (filters.runtimeBand === 'standard') { params.set('with_runtime.gte', '30'); params.set('with_runtime.lte', '59'); }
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
  }, [filters, listMode, page, region, routeReady]);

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
            <h1 className="catalog__title display">{listMode === 'trending' ? 'Trending Series' : listMode === 'airing-week' ? 'Airing This Week' : 'TV Shows'}</h1>
            <p className="catalog__sub">
              {listMode === 'trending' ? 'The series people are watching right now.' : listMode === 'airing-week' ? 'Series currently airing this week.' : 'Explore series, limited runs, and documentaries from every era.'}
            </p>
          </div>
        </header>

        <div className="catalog__layout">
          {listMode === 'catalogue' && <FilterPanel kind="tv" genres={genres} filters={filters} yearBounds={YEAR_BOUNDS} onChange={(next) => { setFilters(next); setPage(1); }} onReset={() => { setFilters(INITIAL_FILTERS); setPage(1); }} />}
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
