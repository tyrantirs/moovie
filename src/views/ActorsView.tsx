'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { PersonCard } from '@/components/cards/PersonCard';
import { Chip, Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { InfiniteScrollLoader } from '@/components/catalog/InfiniteScrollLoader';
import { useInfiniteCatalog } from '@/hooks/useInfiniteCatalog';
import { fetchTopActors } from '@/lib/api/actors';
import type { Actor } from '@/types/tmdb';

export function ActorsView() {
  const [mode, setMode] = useState<'trending' | 'popular'>('trending');
  const [query, setQuery] = useState('');
  const [settledQuery, setSettledQuery] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setSettledQuery(query), 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  const fetchPage = useCallback(async (page: number) => {
      const url = settledQuery.trim()
        ? `https://api.themoviedb.org/3/search/person?query=${encodeURIComponent(
            settledQuery.trim()
          )}&language=en-US&page=${page}`
        : mode === 'trending'
        ? `https://api.themoviedb.org/3/trending/person/day?language=en-US&page=${page}`
        : `https://api.themoviedb.org/3/person/popular?language=en-US&page=${page}`;
      const res = await fetchTopActors(url);
      return { items: res.results ?? [], totalPages: Math.min(res.total_pages ?? 1, 500) };
  }, [mode, settledQuery]);

  const catalog = useInfiniteCatalog(fetchPage, (actor) => actor.id);

  return (
    <>
      <SiteHeader />
      <main id="main" className="container-lm catalog">
        <header className="catalog__head">
          <div>
            <p className="eyebrow catalog__eyebrow">The Players</p>
            <h1 className="catalog__title display">Actors</h1>
            <p className="catalog__sub">
              Explore performers, directors, and creators across cinema and television.
            </p>
            <div style={{ display: 'flex', gap: 'var(--s-2)', marginTop: 'var(--s-4)' }}>
              <Chip
                active={mode === 'trending'}
                onToggle={() => {
                  setMode('trending');
                }}
              >
                Trending today
              </Chip>
              <Chip
                active={mode === 'popular'}
                onToggle={() => {
                  setMode('popular');
                }}
              >
                Most popular
              </Chip>
            </div>
          </div>

          <label className="catalog__search" aria-label="Search actors">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
              }}
              placeholder="Search people…"
            />
          </label>
        </header>

        {catalog.loading ? (
          <div className="catalog__grid">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} shape="circle" height={170} />
            ))}
          </div>
        ) : catalog.error ? (
          <ErrorState onRetry={catalog.loadFirstPage} />
        ) : catalog.items.length === 0 ? (
          <div className="catalog__empty meta">No people found.</div>
        ) : (
          <>
            <div className="catalog__grid">
              {catalog.items.map((a) => (
                <PersonCard
                  key={a.id}
                  id={a.id}
                  name={a.name}
                  profilePath={a.profile_path}
                  department={a.known_for_department}
                />
              ))}
            </div>

            <InfiniteScrollLoader hasMore={catalog.hasMore} loading={catalog.loadingMore} error={catalog.moreError} onLoadMore={catalog.loadMore} onRetry={catalog.loadMore} />
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
