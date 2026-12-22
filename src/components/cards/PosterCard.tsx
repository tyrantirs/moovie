'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { getWebImage } from '@/lib/image';
import { prefetchMovie } from '@/lib/api/movies';
import { prefetchTvShow } from '@/lib/api/tv';
import { useSettings } from '@/context/SettingsContext';
import { buildTrailerEmbed, fetchTrailerKey } from '@/lib/trailer';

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
  const trailerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trailerRequest = useRef(0);
  const [trailerUrl, setTrailerUrl] = useState<string | null>(null);
  const { settings } = useSettings();
  const hoverPreviewsEnabled = settings.playback.hoverPreviews && !settings.playback.lowDataMode;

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

  const scheduleHoverPreview = (event: React.PointerEvent<HTMLAnchorElement>) => {
    scheduleDetailPrefetch();
    if (event.pointerType !== 'mouse' || !hoverPreviewsEnabled) return;
    const request = ++trailerRequest.current;
    trailerTimer.current = setTimeout(async () => {
      const key = await fetchTrailerKey(id, type);
      if (request !== trailerRequest.current || !key) return;
      setTrailerUrl(buildTrailerEmbed(key, {
        muted: true,
        autoplay: true,
        controls: false,
        loop: true,
        origin: window.location.origin,
      }));
    }, 650);
  };

  const clearHoverPreview = () => {
    trailerRequest.current += 1;
    if (trailerTimer.current) clearTimeout(trailerTimer.current);
    trailerTimer.current = null;
    setTrailerUrl(null);
    cancelDetailPrefetch();
  };

  useEffect(() => {
    if (hoverPreviewsEnabled) return;
    trailerRequest.current += 1;
    if (trailerTimer.current) clearTimeout(trailerTimer.current);
    trailerTimer.current = null;
    setTrailerUrl(null);
  }, [hoverPreviewsEnabled]);

  useEffect(() => () => {
    if (trailerTimer.current) clearTimeout(trailerTimer.current);
  }, []);

  return (
    <article className={`poster-card poster-card--${size}`}>
      <Link
        href={routeTo}
        className="poster-card__link"
        aria-label={title}
        onPointerEnter={scheduleHoverPreview}
        onPointerLeave={clearHoverPreview}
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

          {trailerUrl && (
            <iframe
              key={`${type}-${id}-hover-trailer`}
              className="poster-card__trailer"
              src={trailerUrl}
              title={`${title} trailer preview`}
              aria-hidden="true"
              tabIndex={-1}
              loading="eager"
              allow="autoplay; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
            />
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
