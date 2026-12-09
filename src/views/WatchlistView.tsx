'use client';

import React, { useMemo, useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { PosterCard } from '@/components/cards/PosterCard';
import { Button, Tabs } from '@/components/primitives';
import { useWatchlist } from '@/context/WatchlistContext';
import { useToast } from '@/context/ToastContext';

export function WatchlistView() {
  const { watchlist, clearWatchlist } = useWatchlist();
  const { addToast } = useToast();
  const [filter, setFilter] = useState('all');

  const items = useMemo(() => {
    if (filter === 'movie') return watchlist.filter((i) => i.type === 'movie');
    if (filter === 'tv') return watchlist.filter((i) => i.type === 'tv');
    if (filter === 'watched') return watchlist.filter((i) => i.watched);
    return watchlist;
  }, [watchlist, filter]);

  const exportList = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify(watchlist, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moovie-watchlist-${stamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Watchlist exported.', 'success');
  };

  return (
    <>
      <SiteHeader />
      <main id="main" className="container-lm catalog">
        <header className="catalog__head">
          <div>
            <p className="eyebrow catalog__eyebrow">Personal Queue</p>
            <h1 className="catalog__title display">Watchlist</h1>
            <p className="catalog__sub">
              {watchlist.length} {watchlist.length === 1 ? 'title' : 'titles'} saved locally in your browser.
            </p>
          </div>

          {watchlist.length > 0 && (
            <div style={{ display: 'flex', gap: 'var(--s-2)' }}>
              <Button variant="outline" size="sm" onClick={exportList}>
                Export JSON
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  clearWatchlist();
                  addToast('Watchlist cleared.', 'info');
                }}
              >
                Clear
              </Button>
            </div>
          )}
        </header>

        {watchlist.length > 0 && (
          <div style={{ marginBottom: 'var(--s-6)' }}>
            <Tabs
              value={filter}
              onChange={setFilter}
              tabs={[
                { label: 'All', value: 'all', count: watchlist.length },
                {
                  label: 'Movies',
                  value: 'movie',
                  count: watchlist.filter((i) => i.type === 'movie').length,
                },
                {
                  label: 'Shows',
                  value: 'tv',
                  count: watchlist.filter((i) => i.type === 'tv').length,
                },
                {
                  label: 'Watched',
                  value: 'watched',
                  count: watchlist.filter((i) => i.watched).length,
                },
              ]}
            />
          </div>
        )}

        {items.length === 0 ? (
          <div className="catalog__empty">
            <p className="meta" style={{ marginBottom: 'var(--s-4)' }}>
              Your watchlist is empty.
            </p>
            <Button variant="primary" to="/movies">
              Browse films
            </Button>
          </div>
        ) : (
          <div className="catalog__grid">
            {items.map((item) => (
              <PosterCard
                key={`${item.type}-${item.id}`}
                id={item.id}
                type={item.type}
                title={item.title}
                posterPath={item.image}
                rating={item.rating}
                genreIds={item.categories}
                adult={item.adult}
              />
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
