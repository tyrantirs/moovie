'use client';

import React from 'react';
import Link from 'next/link';

interface AnimeCardProps {
  title: string;
  imageUrl?: string | null;
  rating?: number | null;
  year?: number | null;
  formatLabel?: string | null;
  href: string;
}

export function AnimeCard({ title, imageUrl, rating, year, formatLabel, href }: AnimeCardProps) {
  const initial = title?.[0]?.toUpperCase() ?? '·';
  const ratingLabel = rating && rating > 0 ? (rating / 10).toFixed(1) : '';
  return (
    <article className="poster-card poster-card--md">
      <Link href={href} className="poster-card__link" aria-label={title}>
        <div className="poster-card__poster">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              loading="lazy"
              decoding="async"
              className="poster-card__img"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="poster-card__img poster-card__img--empty">
              <span className="display display--italic">{initial}</span>
            </div>
          )}
          <div className="poster-card__badges">
            {ratingLabel && (
              <span className="poster-card__rating" aria-label="Rating">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="m12 2 3 7 7 .6-5.3 4.7 1.6 7L12 17.7 5.7 21.3l1.6-7L2 9.6 9 9z" />
                </svg>
                {ratingLabel}
              </span>
            )}
            {formatLabel && <span className="poster-card__adult">{formatLabel}</span>}
          </div>
          <div className="poster-card__scrim" aria-hidden="true" />
        </div>
        <div className="poster-card__caption">
          <h4 className="poster-card__title">{title}</h4>
          {year ? <p className="meta">{year}</p> : null}
        </div>
      </Link>
    </article>
  );
}
