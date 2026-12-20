import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/primitives';

interface SpotlightModuleProps {
  id: number | string;
  type?: 'movie' | 'tv';
  title: string;
  titleLead?: string;
  titleAccent?: string;
  eyebrow?: string;
  overview?: string;
  pullQuote?: string;
  attribution?: string;
  backdropPath?: string | null;
  posterPath?: string | null;
  rating?: number;
  releaseDate?: string;
  runtime?: string;
}

const IMAGE_BASE = process.env.NEXT_PUBLIC_IMAGE_BASE_URL || 'https://fastcdn.hahaevilcraft.site/t/p/';

export function SpotlightModule({
  id,
  type = 'movie',
  title,
  titleLead = '',
  titleAccent = '',
  eyebrow = 'The Feature',
  overview = '',
  pullQuote = '',
  attribution = '',
  backdropPath = null,
  posterPath = null,
  rating = 0,
  releaseDate = '',
  runtime = '',
}: SpotlightModuleProps) {
  const path = backdropPath || posterPath;
  const artUrl = path ? `${IMAGE_BASE}${backdropPath ? 'w1280' : 'w780'}${path}?v=1` : '';
  const year = releaseDate ? new Date(releaseDate).getFullYear() : null;
  const ratingLabel = rating > 0 ? rating.toFixed(1) : null;
  const truncatedOverview =
    overview.length > 260 ? `${overview.slice(0, 257).trim()}…` : overview;
  const detailRoute = type === 'tv' ? `/tv-show/${id}` : `/movie/${id}`;
  const playRoute =
    type === 'tv' ? `/stream/tv-show/${id}/season/1/episode/1` : `/stream/movie/${id}`;

  return (
    <section className="spotlight" aria-label={`Spotlight: ${title}`}>
      <div className="spotlight__bloom" aria-hidden="true" />
      <hr className="spotlight__rule spotlight__rule--top" aria-hidden="true" />

      <div className="container-lm spotlight__grid">
        <Link href={detailRoute} className="spotlight__art" aria-label={`Open ${title}`}>
          {artUrl ? (
            <img src={artUrl} alt={title} loading="lazy" decoding="async" />
          ) : (
            <div className="spotlight__art-placeholder" aria-hidden="true">
              <span>{(title?.[0] || '·').toUpperCase()}</span>
            </div>
          )}
          <div className="spotlight__art-scrim" aria-hidden="true" />
          <span className="spotlight__art-frame" aria-hidden="true" />
        </Link>

        <div className="spotlight__body">
          <span className="eyebrow spotlight__eyebrow">{eyebrow}</span>
          <h2 className="spotlight__title display">
            {titleLead && <span>{titleLead} </span>}
            {titleAccent ? <em>{titleAccent}</em> : !titleLead ? <span>{title}</span> : null}
          </h2>

          {pullQuote ? (
            <blockquote className="spotlight__quote pull-quote">
              <p>
                <span className="spotlight__quote-mark" aria-hidden="true">“</span>
                {pullQuote}
                <span className="spotlight__quote-mark" aria-hidden="true">”</span>
              </p>
              {attribution && <footer className="meta">{attribution}</footer>}
            </blockquote>
          ) : overview ? (
            <p className="spotlight__overview">{truncatedOverview}</p>
          ) : null}

          <ul className="spotlight__meta meta">
            {year && <li>{year}</li>}
            {runtime && <li>{runtime}</li>}
            {ratingLabel && (
              <li className="spotlight__rating">
                <svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M12 2l2.9 6.88L22 9.82l-5.34 4.94L18.18 22 12 18.27 5.82 22l1.52-7.24L2 9.82l7.1-.94z"
                  />
                </svg>
                {ratingLabel}
              </li>
            )}
          </ul>

          <div className="spotlight__actions">
            <Button
              variant="primary"
              to={playRoute}
              aria-label="Play"
              leading={
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path fill="currentColor" d="M8 5v14l11-7z" />
                </svg>
              }
            >
              Play
            </Button>
            <Button variant="ghost" to={detailRoute}>
              Read the feature
            </Button>
          </div>
        </div>
      </div>

      <hr className="spotlight__rule spotlight__rule--bottom" aria-hidden="true" />
    </section>
  );
}
