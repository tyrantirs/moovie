'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/primitives';
import { WatchTogetherIcon } from '@/components/svg/Icons';
import { genreName, primeGenres } from '@/lib/genres';
import { useWatchlist } from '@/context/WatchlistContext';
import { useAmbientColor } from '@/hooks/useAmbientColor';

interface BillboardHeroProps {
  id: number | string;
  type?: 'movie' | 'tv';
  title: string;
  tagline?: string;
  overview?: string;
  backdropPath?: string | null;
  posterPath?: string | null;
  rating?: number;
  releaseDate?: string;
  genreIds?: number[];
  adult?: boolean;
  eyebrow?: string;
  playRoute?: string;
  detailRoute?: string;
}

const IMAGE_BASE = process.env.NEXT_PUBLIC_IMAGE_BASE_URL || 'https://fastcdn.hahaevilcraft.site/t/p/';

export function BillboardHero({
  id,
  type = 'movie',
  title,
  tagline = '',
  overview = '',
  backdropPath = null,
  posterPath = null,
  rating = 0,
  releaseDate = '',
  genreIds = [],
  adult = false,
  eyebrow = 'Now Screening',
  playRoute,
  detailRoute,
}: BillboardHeroProps) {
  const rootRef = useRef<HTMLElement>(null);
  const { isInWatchlist, toggleWatchlistItem } = useWatchlist();
  const [genresReady, setGenresReady] = useState(false);

  useAmbientColor(backdropPath || posterPath, rootRef);

  useEffect(() => {
    primeGenres().then(() => setGenresReady(true));
  }, []);

  const backdropUrl = backdropPath ? `${IMAGE_BASE}w1280${backdropPath}?v=1` : '';
  const backdropSrcset = backdropPath
    ? `${IMAGE_BASE}w780${backdropPath}?v=1 780w, ${IMAGE_BASE}w1280${backdropPath}?v=1 1280w, ${IMAGE_BASE}original${backdropPath}?v=1 1920w`
    : undefined;

  const year = releaseDate ? new Date(releaseDate).getFullYear() : null;
  const ratingLabel = rating > 0 ? rating.toFixed(1) : null;
  const resolvedGenres = genresReady
    ? genreIds
        .slice(0, 3)
        .map((gid) => genreName(gid, type))
        .filter((g): g is string => Boolean(g))
    : [];

  const truncatedOverview =
    overview.length > 220 ? `${overview.slice(0, 217).trim()}…` : overview;

  const resolvedPlayRoute =
    playRoute ||
    (type === 'tv' ? `/stream/tv-show/${id}/season/1/episode/1` : `/stream/movie/${id}`);
  const resolvedDetailRoute =
    detailRoute || (type === 'tv' ? `/tv-show/${id}` : `/movie/${id}`);

  const inList = isInWatchlist(id, type);

  return (
    <section
      ref={rootRef}
      className="billboard"
      aria-label="Featured title"
    >
      <div className="billboard__stage">
        {backdropUrl ? (
          <img
            className="billboard__backdrop"
            src={backdropUrl}
            srcSet={backdropSrcset}
            sizes="max(100vw, 142vh)"
            alt={title}
            fetchPriority="high"
            decoding="async"
          />
        ) : (
          <div className="billboard__backdrop billboard__backdrop--placeholder" aria-hidden="true" />
        )}

        <div className="billboard__scrim" aria-hidden="true" />
        <div className="billboard__bloom" aria-hidden="true" />
        <div className="billboard__grain grain" aria-hidden="true" />
      </div>

      <div className="container-lm billboard__content">
        <span className="eyebrow billboard__eyebrow">{eyebrow}</span>
        <h1 className="billboard__title display" data-reveal="">
          {title}
        </h1>
        {tagline && <p className="billboard__tagline">{tagline}</p>}

        <ul className="billboard__meta meta">
          {year && <li>{year}</li>}
          {ratingLabel && (
            <li className="billboard__rating">
              <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M12 2l2.9 6.88L22 9.82l-5.34 4.94L18.18 22 12 18.27 5.82 22l1.52-7.24L2 9.82l7.1-.94z"
                />
              </svg>
              {ratingLabel}
            </li>
          )}
          {resolvedGenres.map((g) => (
            <li key={g}>{g}</li>
          ))}
          {adult && <li className="billboard__cert">18+</li>}
        </ul>

        {overview && <p className="billboard__overview">{truncatedOverview}</p>}

        <div className="billboard__actions">
          <Button
            variant="primary"
            size="lg"
            to={resolvedPlayRoute}
            aria-label="Play"
            leading={
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path fill="currentColor" d="M8 5v14l11-7z" />
              </svg>
            }
          >
            Play
          </Button>

          <Button
            variant="outline"
            size="lg"
            aria-pressed={inList}
            onClick={() =>
              toggleWatchlistItem({
                id,
                title,
                image: posterPath,
                rating,
                categories: genreIds,
                adult,
                type,
              })
            }
            leading={
              inList ? (
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path fill="currentColor" d="M5 5h14v16l-7-4-7 4z" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 5h14v16l-7-4-7 4z" />
                </svg>
              )
            }
          >
            {inList ? 'On your list' : 'Watchlist'}
          </Button>

          <Button
            variant="outline"
            size="lg"
            iconOnly
            to={`/watch-together?type=${type}&id=${id}`}
            aria-label={`Watch ${title} together`}
            title="Watch Together"
          >
            <WatchTogetherIcon size={18} />
          </Button>

          <Button variant="ghost" size="lg" to={resolvedDetailRoute} aria-label="More info">
            More info
          </Button>
        </div>
      </div>
    </section>
  );
}
