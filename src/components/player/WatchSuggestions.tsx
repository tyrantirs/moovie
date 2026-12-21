'use client';

import React from 'react';
import Link from 'next/link';
import { getWebImage } from '@/lib/image';

export interface WatchSuggestionItem {
  id: number;
  title: string;
  posterPath?: string | null;
  year?: string;
  href: string;
}

export function WatchSuggestions({ items }: { items: WatchSuggestionItem[] }) {
  return (
    <aside className="watch-suggestions" aria-label="Suggestions to watch">
      <div className="watch-suggestions__heading">
        <span className="eyebrow">Up next</span>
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
              <span className="watch-suggestions__arrow" aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      ) : <p className="watch-suggestions__empty">No suggestions available right now.</p>}
    </aside>
  );
}
