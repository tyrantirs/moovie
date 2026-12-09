'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { PersonCard } from '@/components/cards/PersonCard';
import { Button, Chip, Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchTopActors } from '@/lib/api/actors';
import type { Actor } from '@/types/tmdb';

export function ActorsView() {
  const [mode, setMode] = useState<'trending' | 'popular'>('trending');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actors, setActors] = useState<Actor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const url = query.trim()
        ? `https://api.themoviedb.org/3/search/person?query=${encodeURIComponent(
            query.trim()
          )}&language=en-US&page=${page}`
        : mode === 'trending'
        ? `https://api.themoviedb.org/3/trending/person/day?language=en-US&page=${page}`
        : `https://api.themoviedb.org/3/person/popular?language=en-US&page=${page}`;
      const res = await fetchTopActors(url);
      setActors(res.results ?? []);
      setTotalPages(Math.min(res.total_pages ?? 1, 500));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [mode, query, page]);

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
                  setPage(1);
                }}
              >
                Trending today
              </Chip>
              <Chip
                active={mode === 'popular'}
                onToggle={() => {
                  setMode('popular');
                  setPage(1);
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
                setPage(1);
              }}
              placeholder="Search people…"
            />
          </label>
        </header>

        {loading ? (
          <div className="catalog__grid">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} shape="circle" height={170} />
            ))}
          </div>
        ) : error ? (
          <ErrorState onRetry={load} />
        ) : actors.length === 0 ? (
          <div className="catalog__empty meta">No people found.</div>
        ) : (
          <>
            <div className="catalog__grid">
              {actors.map((a) => (
                <PersonCard
                  key={a.id}
                  id={a.id}
                  name={a.name}
                  profilePath={a.profile_path}
                  department={a.known_for_department}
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
      </main>
      <SiteFooter />
    </>
  );
}
