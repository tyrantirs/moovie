'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { getWebImage } from '@/lib/image';
import { prefetchMovie } from '@/lib/api/movies';
import { prefetchTvShow } from '@/lib/api/tv';
import { useSettings } from '@/context/SettingsContext';

interface PosterCardProps {
  id: number | string;
  type?: 'movie' | 'tv';
  title: string;
  posterPath?: string | null;
  rating?: number;
  releaseDate?: string;
  genreIds?: number[];
  adult?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function PosterCard({
  id,
  type = 'movie',
  title,
  posterPath = null,
  rating = 0,
  adult = false,
  size = 'md',
}: PosterCardProps) {
  const prefetchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { settings } = useSettings();

  const imageUrl = posterPath ? getWebImage(posterPath, 'medium') : '';
  const initial = title?.[0]?.toUpperCase() ?? '·';
  const ratingLabel = rating > 0 ? rating.toFixed(1) : '';
  const routeTo = type === 'tv' ? `/tv-show/${id}` : `/movie/${id}`;

  const scheduleDetailPrefetch = () => {
    if (prefetchTimer.current) clearTimeout(prefetchTimer.current);
    prefetchTimer.current = setTimeout(() => {
      if (type === 'tv') prefetchTvShow(id);
      else prefetchMovie(id);
    }, 140);
  };
  const cancelDetailPrefetch = () => {
    if (prefetchTimer.current) clearTimeout(prefetchTimer.current);
    prefetchTimer.current = null;
  };

  const scheduleHoverPreview = () => {
    scheduleDetailPrefetch();
  };

  const clearHoverPreview = () => {
    cancelDetailPrefetch();
  };

  return (
    <article className={`poster-card poster-card--${size}`}>
      <Link
        href={routeTo}
        className="poster-card__link"
        aria-label={title}
        onMouseEnter={scheduleHoverPreview}
        onMouseLeave={clearHoverPreview}
        onFocus={scheduleDetailPrefetch}
        onBlur={cancelDetailPrefetch}
      >
        <div className="poster-card__poster">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              loading="lazy"
              decoding="async"
              className="poster-card__img"
            />
          ) : (
            <div className="poster-card__img poster-card__img--empty">
              <span className="display display--italic">{initial}</span>
            </div>
          )}

          <div className="poster-card__badges">
            {rating > 0 && (
              <span className="poster-card__rating" aria-label="Rating">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="m12 2 3 7 7 .6-5.3 4.7 1.6 7L12 17.7 5.7 21.3l1.6-7L2 9.6 9 9z" />
                </svg>
                {ratingLabel}
              </span>
            )}
            {adult && <span className="poster-card__adult">18+</span>}
          </div>

          <div className="poster-card__scrim" aria-hidden="true" />
        </div>

        <div className="poster-card__caption">
          <h4 className="poster-card__title">{title}</h4>
        </div>
      </Link>

    </article>
  );
}
