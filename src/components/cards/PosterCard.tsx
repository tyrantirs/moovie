'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getWebImage } from '@/lib/image';
import { genreName } from '@/lib/genres';
import { useWatchlist } from '@/context/WatchlistContext';
import { WatchTogetherIcon } from '@/components/svg/Icons';
import { prefetchMovie } from '@/lib/api/movies';
import { prefetchTvShow } from '@/lib/api/tv';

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
  releaseDate = '',
  genreIds = [],
  adult = false,
  size = 'md',
}: PosterCardProps) {
  const router = useRouter();
  const prefetchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { isInWatchlist, toggleWatchlistItem } = useWatchlist();
  const inWatchlist = isInWatchlist(id, type);

  const imageUrl = posterPath ? getWebImage(posterPath, 'medium') : '';
  const initial = title?.[0]?.toUpperCase() ?? '·';
  const year = releaseDate ? String(new Date(releaseDate).getFullYear()) : '';
  const genreLabel = genreIds.length ? genreName(genreIds[0], type) : null;
  const ratingLabel = rating > 0 ? rating.toFixed(1) : '';
  const routeTo = type === 'tv' ? `/tv-show/${id}` : `/movie/${id}`;
  const streamTo =
    type === 'tv' ? `/stream/tv-show/${id}/season/1/episode/1` : `/stream/movie/${id}`;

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

  return (
    <article className={`poster-card poster-card--${size}`}>
      <Link
        href={routeTo}
        className="poster-card__link"
        aria-label={title}
        onMouseEnter={scheduleDetailPrefetch}
        onMouseLeave={cancelDetailPrefetch}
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
          <div className="poster-card__meta meta">
            {year && <span>{year}</span>}
            {year && genreLabel && <span className="poster-card__dot">·</span>}
            {genreLabel && <span>{genreLabel}</span>}
          </div>
        </div>
      </Link>

      <div className="poster-card__peek" aria-hidden="true">
        <div className="poster-card__peek-actions">
          <button
            type="button"
            className="poster-card__peek-btn poster-card__peek-btn--primary"
            aria-label={`Play ${title}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              router.push(streamTo);
            }}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
          <button
            type="button"
            className={`poster-card__peek-btn ${inWatchlist ? 'is-added' : ''}`}
            aria-label={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWatchlistItem({
                id,
                title,
                image: posterPath,
                rating,
                categories: genreIds,
                adult,
                type,
              });
            }}
          >
            {!inWatchlist ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="m5 13 4 4L19 7" />
              </svg>
            )}
          </button>
          <button
            type="button"
            className="poster-card__peek-btn"
            aria-label={`Watch ${title} together`}
            title="Watch Together"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              router.push(`/watch-together?type=${type}&id=${id}`);
            }}
          >
            <WatchTogetherIcon size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}
