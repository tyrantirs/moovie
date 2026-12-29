'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { PosterCard } from '@/components/cards/PosterCard';
import { FilterPanel, type DiscoverFilters } from '@/components/discover/FilterPanel';
import { Button, Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchDiscoverMovies } from '@/lib/api/movies';
import { useSettings } from '@/context/SettingsContext';
import { fetchDiscoverShows } from '@/lib/api/tv';
import { getGenres, primeGenres } from '@/lib/genres';
import type { Genre, Movie, TVShowType } from '@/types/tmdb';

const ANIMATION_GENRE_ID = 16;
const YEAR_BOUNDS: [number, number] = [1950, new Date().getFullYear() + 2];
const INITIAL_FILTERS: DiscoverFilters = { genres: [], yearRange: YEAR_BOUNDS, minRating: 0, runtimeBand: 'any', language: 'ja', sortBy: 'vote_average.desc' };

// Filter chips curated for anime: no Action/Adventure, no Kids/Family,
// no documentary/reality/talk blocks. (Results are additionally
// query-filtered with without_genres=10762 Kids below.)
const EXCLUDED_GENRE_IDS: Record<'tv' | 'movie', number[]> = {
  tv: [16, 10759, 10751, 10762, 99, 10763, 10767, 10768, 37],
  movie: [16, 28, 12, 10751, 10762, 99],
};

type AnimeTab = 'series' | 'movies';
type AnimeItem = TVShowType | Movie;

export function AnimeTmdbView() {
  const { settings } = useSettings();
  const region = settings.region;
  const [tab, setTab] = useState<AnimeTab>('series');
  const [filters, setFilters] = useState<DiscoverFilters>(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [items, setItems] = useState<AnimeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [genres, setGenres] = useState<Genre[]>([]);

  const kind = tab === 'series' ? 'tv' : 'movie';

  useEffect(() => { primeGenres(); }, []);
  useEffect(() => {
    let cancelled = false;
    getGenres(kind).then((g) => {
      if (!cancelled) setGenres(g.filter((genre) => !EXCLUDED_GENRE_IDS[kind].includes(genre.id)));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [kind]);

  const switchTab = (next: AnimeTab) => {
    if (next === tab) return;
    setTab(next);
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      // Anime = Animation (genre 16) + Japanese original language, forced
      // on top of whatever extra genres the user picks in the filters.
      const forcedGenres = [ANIMATION_GENRE_ID, ...filters.genres.filter((g) => g !== ANIMATION_GENRE_ID)];
      const base = new URLSearchParams({
        page: String(page),
        sort_by: filters.sortBy,
        with_genres: forcedGenres.join(','),
        without_genres: '10762',
      });
      // Region takes precedence over the Japanese default in TMDB mode.
      if (region && region !== 'JP') {
        base.set('with_origin_country', region);
        if (filters.language && filters.language !== 'ja') base.set('with_original_language', filters.language);
      } else {
        base.set('with_original_language', filters.language || 'ja');
        if (region) base.set('with_origin_country', region);
      }
      if (filters.minRating > 0) base.set('vote_average.gte', String(filters.minRating));

      if (tab === 'series') {
        if (!region) base.set('vote_count.gte', '300');
        base.set('first_air_date.gte', `${filters.yearRange[0]}-01-01`);
        base.set('first_air_date.lte', `${filters.yearRange[1]}-12-31`);
        if (filters.runtimeBand === 'short') base.set('with_runtime.lte', '29');
        if (filters.runtimeBand === 'standard') { base.set('with_runtime.gte', '30'); base.set('with_runtime.lte', '59'); }
        if (filters.runtimeBand === 'long') base.set('with_runtime.gte', '60');
        const res = await fetchDiscoverShows(`https://api.themoviedb.org/3/discover/tv?${base.toString()}`);
        setItems(res.results ?? []);
        setTotalPages(Math.min(res.total_pages ?? 1, 500));
      } else {
        if (!region) base.set('vote_count.gte', '300');
        base.set('primary_release_date.gte', `${filters.yearRange[0]}-01-01`);
        base.set('primary_release_date.lte', `${filters.yearRange[1]}-12-31`);
        if (filters.runtimeBand === 'short') base.set('with_runtime.lte', '89');
        if (filters.runtimeBand === 'standard') { base.set('with_runtime.gte', '90'); base.set('with_runtime.lte', '119'); }
        if (filters.runtimeBand === 'feature') { base.set('with_runtime.gte', '120'); base.set('with_runtime.lte', '149'); }
        if (filters.runtimeBand === 'epic') base.set('with_runtime.gte', '150');
        const res = await fetchDiscoverMovies(`https://api.themoviedb.org/3/discover/movie?${base.toString()}`);
        setItems(res.results ?? []);
        setTotalPages(Math.min(res.total_pages ?? 1, 500));
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [filters, page, region, tab]);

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
            <h1 className="catalog__title display">Anime</h1>
            <p className="catalog__sub">
              Japanese animation — series and films, from classics to this season’s simulcasts.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 'var(--s-2)' }} role="tablist" aria-label="Anime type">
            <Button variant={tab === 'series' ? 'primary' : 'outline'} size="sm" onClick={() => switchTab('series')}>Series</Button>
            <Button variant={tab === 'movies' ? 'primary' : 'outline'} size="sm" onClick={() => switchTab('movies')}>Movies</Button>
          </div>
        </header>

        <div className="catalog__layout">
          <FilterPanel kind={kind} genres={genres} filters={filters} yearBounds={YEAR_BOUNDS} onChange={(next) => { setFilters(next); setPage(1); }} onReset={() => { setFilters(INITIAL_FILTERS); setPage(1); }} />
          <div>
            {loading ? (
              <div className="catalog__grid">
                {Array.from({ length: 12 }).map((_, i) => (
                  <Skeleton key={i} shape="poster" />
                ))}
              </div>
            ) : error ? (
              <ErrorState onRetry={load} />
            ) : items.length === 0 ? (
              <div className="catalog__empty meta">No anime matched those filters.</div>
            ) : (
              <>
                <div className="catalog__grid">
                  {items.map((item) => (
                    <PosterCard
                      key={`${kind}-${item.id}`}
                      id={item.id}
                      type={kind}
                      title={tab === 'series' ? (item as TVShowType).name : (item as Movie).title}
                      posterPath={item.poster_path}
                      rating={item.vote_average}
                      releaseDate={tab === 'series' ? (item as TVShowType).first_air_date : (item as Movie).release_date}
                      genreIds={item.genre_ids}
                      adult={item.adult}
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
