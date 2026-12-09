import React from 'react';
import Link from 'next/link';
import { getWebImage } from '@/lib/image';

interface KeyartTileProps {
  id: number | string;
  type?: 'movie' | 'tv';
  title: string;
  backdropPath?: string | null;
  posterPath?: string | null;
  rating?: number;
  releaseDate?: string;
  eyebrow?: string;
  showMeta?: boolean;
  size?: 'md' | 'lg';
}

export function KeyartTile({
  id,
  type = 'movie',
  title,
  backdropPath = null,
  posterPath = null,
  rating = 0,
  releaseDate = '',
  eyebrow = '',
  showMeta = true,
  size = 'md',
}: KeyartTileProps) {
  const path = backdropPath || posterPath;
  const imageUrl = path ? getWebImage(path, size === 'lg' ? 'large' : 'medium') : '';
  const initial = title?.[0]?.toUpperCase() ?? '·';
  const year = releaseDate ? String(new Date(releaseDate).getFullYear()) : '';
  const routeTo = type === 'tv' ? `/tv-show/${id}` : `/movie/${id}`;

  return (
    <article className={`keyart-tile ${size === 'lg' ? 'is-large' : ''}`}>
      <Link href={routeTo} className="keyart-tile__link" aria-label={title}>
        <div className="keyart-tile__frame">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              loading="lazy"
              decoding="async"
              className="keyart-tile__img"
            />
          ) : (
            <div className="keyart-tile__placeholder">
              <span className="display">{initial}</span>
            </div>
          )}
          <div className="keyart-tile__scrim" aria-hidden="true" />
          <div className="keyart-tile__overlay">
            <div className="keyart-tile__meta">
              {eyebrow && <span className="eyebrow keyart-tile__eyebrow">{eyebrow}</span>}
              <h3 className="keyart-tile__title">{title}</h3>
              {showMeta && (
                <div className="keyart-tile__row meta">
                  {year && <span>{year}</span>}
                  {rating > 0 && (
                    <span className="keyart-tile__rating">
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="m12 2 3 7 7 .6-5.3 4.7 1.6 7L12 17.7 5.7 21.3l1.6-7L2 9.6 9 9z" />
                      </svg>
                      {rating.toFixed(1)}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
