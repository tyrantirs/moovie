import React from 'react';
import Link from 'next/link';
import { Rail } from './Rail';
import { getWebImage } from '@/lib/image';

export interface TopItem {
  id: number | string;
  title: string;
  posterPath: string | null;
  type?: 'movie' | 'tv';
}

interface TopTenRailProps {
  items: TopItem[];
  title?: string;
  eyebrow?: string;
  description?: string;
  moreTo?: string;
}

export function TopTenRail({
  items,
  title = 'Top 10 Today',
  eyebrow = 'The Marquee',
  description = '',
  moreTo,
}: TopTenRailProps) {
  const displayItems = items.slice(0, 10);

  return (
    <Rail
      title={title}
      eyebrow={eyebrow}
      description={description}
      moreTo={moreTo}
      density="free"
      peekRoom={false}
      columns={{ base: 1.4, sm: 2.2, md: 3.2, lg: 4.2, xl: 5.2 }}
    >
      {displayItems.map((item, idx) => {
        const poster = item.posterPath ? getWebImage(item.posterPath, 'medium') : '';
        const href = item.type === 'tv' ? `/tv-show/${item.id}` : `/movie/${item.id}`;
        return (
          <article key={`top-${item.id}`} className="topten">
            <span className="topten__numeral" aria-hidden="true">
              {idx + 1}
            </span>
            <Link
              href={href}
              className="topten__poster"
              aria-label={`${idx + 1}. ${item.title}`}
            >
              {poster ? (
                <img src={poster} alt={item.title} loading="lazy" decoding="async" />
              ) : (
                <div className="topten__placeholder" aria-hidden="true">
                  <span>{(item.title?.[0] || '·').toUpperCase()}</span>
                </div>
              )}
            </Link>
          </article>
        );
      })}
    </Rail>
  );
}
