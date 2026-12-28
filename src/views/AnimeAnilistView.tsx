'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { AnimeCard } from '@/components/cards/AnimeCard';
import { AnimeFilterPanel, ANIME_YEAR_RANGES, type AnimeFilters } from '@/components/discover/AnimeFilterPanel';
import { Button, Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';

type AnimeList = 'trending' | 'popular' | 'top' | 'movies';

const INITIAL_FILTERS: AnimeFilters = { tags: [], format: 'all', sort: 'default', year: 'all' };

interface AnimeItem {
  anilistId: number;
  title: string;
  romaji: string | null;
  english: string | null;
  native: string | null;
  format: string | null;
  year: number | null;
  averageScore: number | null;
  popularity: number | null;
  episodes: number | null;
  duration: number | null;
  coverImage: string | null;
  bannerImage: string | null;
  genres: string[];
  tmdbId: number | null;
  tmdbType: 'movie' | 'tv';
}

const TABS: Array<{ label: string; value: AnimeList }> = [
  { label: 'Trending', value: 'trending' },
  { label: 'Popular', value: 'popular' },
  { label: 'Top Rated', value: 'top' },
  { label: 'Movies', value: 'movies' },
];

export function AnimeAnilistView() {
  const [list, setList] = useState<AnimeList>('popular');
  const [filters, setFilters] = useState<AnimeFilters>(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [items, setItems] = useState<AnimeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams({ list, page: String(page) });
      if (filters.tags.length) params.set('tags', filters.tags.join(','));
      if (list !== 'movies' && filters.format !== 'all') params.set('format', filters.format);
      if (filters.sort !== 'default') params.set('sort', filters.sort);
      const yearRange = ANIME_YEAR_RANGES[filters.year];
      if (yearRange?.min) params.set('yearMin', String(yearRange.min));
      if (yearRange?.max) params.set('yearMax', String(yearRange.max));
      // Public AniList JSON is cached at the fastcdn (Cloudflare) edge;
      // fall back to the same-origin route if the edge is unreachable.
      const targets = [
        `https://fastcdn.hahaevilcraft.site/api/anilist?${params.toString()}`,
        `/api/anilist?${params.toString()}`,
      ];
      let data: { items?: AnimeItem[]; lastPage?: number; hasNextPage?: boolean; success?: boolean } | null = null;
      for (const url of targets) {
        try {
          const res = await fetch(url, { headers: { Accept: 'application/json' } });
          const json = await res.json().catch(() => null);
          if (res.ok && json?.success) { data = json; break; }
        } catch {
          // try next target
        }
      }
      if (!data) throw new Error('AniList request failed');
      setItems(Array.isArray(data.items) ? data.items : []);
      setLastPage(typeof data.lastPage === 'number' ? data.lastPage : page);
      setHasNextPage(!!data.hasNextPage);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [filters, list, page]);

  useEffect(() => {
    const t = window.setTimeout(load, 150);
    return () => window.clearTimeout(t);
  }, [load]);

  const switchList = (next: AnimeList) => {
    if (next === list) return;
    setList(next);
    setPage(1);
  };

  return (
    <>
      <SiteHeader />
      <main id="main" className="container-lm catalog">
        <header className="catalog__head">
          <div>
            <h1 className="catalog__title display">Anime</h1>
            <p className="catalog__sub">
              Japanese animation, catalogued by AniList — trending, popular, and all-time top rated.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 'var(--s-2)', flexWrap: 'wrap' }} role="tablist" aria-label="Anime list">
            {TABS.map((tab) => (
              <Button
                key={tab.value}
                variant={list === tab.value ? 'primary' : 'outline'}
                size="sm"
                onClick={() => switchList(tab.value)}
              >
                {tab.label}
              </Button>
            ))}
          </div>
        </header>

        <div className="catalog__layout">
          <AnimeFilterPanel
            filters={filters}
            formatLocked={list === 'movies'}
            onChange={(next) => { setFilters(next); setPage(1); }}
            onReset={() => { setFilters(INITIAL_FILTERS); setPage(1); }}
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
            ) : items.length === 0 ? (
              <div className="catalog__empty meta">No anime matched those filters.</div>
            ) : (
              <>
                <div className="catalog__grid">
                  {items.map((item) => (
                    <AnimeCard
                      key={item.anilistId}
                      title={item.title}
                      imageUrl={item.coverImage}
                      rating={item.averageScore}
                      year={item.year}
                      formatLabel={item.format === 'MOVIE' ? 'Movie' : null}
                      href={item.tmdbId
                        ? (item.tmdbType === 'movie' ? `/movie/${item.tmdbId}` : `/tv-show/${item.tmdbId}`)
                        : `/search?q=${encodeURIComponent(item.english || item.romaji || item.title)}&tab=anime`}
                    />
                  ))}
                </div>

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
                    Page {page} / {lastPage}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!hasNextPage}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
