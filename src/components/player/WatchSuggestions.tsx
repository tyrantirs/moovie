'use client';

import React, { useCallback } from 'react';
import Link from 'next/link';
import { getWebImage } from '@/lib/image';

export interface WatchSuggestionItem {
  id: number;
  title: string;
  posterPath?: string | null;
  year?: string;
  href: string;
}

export function WatchSuggestions({ items, hasMore = false, loadingMore = false, onLoadMore }: {
  items: WatchSuggestionItem[];
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}) {
  const onScroll = useCallback((event: React.UIEvent<HTMLElement>) => {
    const target = event.currentTarget;
    if (hasMore && !loadingMore && target.scrollHeight - target.scrollTop - target.clientHeight < 140) onLoadMore?.();
  }, [hasMore, loadingMore, onLoadMore]);

  return (
    <aside className="watch-suggestions" aria-label="Suggestions to watch" onScroll={onScroll}>
      <div className="watch-suggestions__heading">
        <h2>Suggestions</h2>
      </div>
      {items.length ? (
        <div className="watch-suggestions__list">
          {items.map((item) => (
            <Link key={item.id} href={item.href} className="watch-suggestions__item">
              <span className="watch-suggestions__poster">
                {item.posterPath ? <img src={getWebImage(item.posterPath, 'small')} alt="" loading="lazy" /> : <span aria-hidden="true">M</span>}
              </span>
              <span className="watch-suggestions__copy">
                <strong>{item.title}</strong>
                {item.year && <span>{item.year}</span>}
              </span>
            </Link>
          ))}
        </div>
      ) : <p className="watch-suggestions__empty">{loadingMore ? 'Loading suggestions…' : 'No suggestions available right now.'}</p>}
      {loadingMore && items.length > 0 && <p className="watch-suggestions__status" role="status">Loading more…</p>}
    </aside>
  );
}
