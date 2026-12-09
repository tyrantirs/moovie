import React from 'react';
import Link from 'next/link';
import { getWebImage } from '@/lib/image';

interface EpisodeCardProps {
  showId: number | string;
  seasonNumber: number;
  episodeNumber: number;
  name: string;
  overview?: string;
  stillPath?: string | null;
  airDate?: string;
  runtime?: number;
  progress?: number;
  playable?: boolean;
}

export function EpisodeCard({
  showId,
  seasonNumber,
  episodeNumber,
  name,
  overview = '',
  stillPath = null,
  airDate = '',
  runtime = 0,
  progress = 0,
  playable = true,
}: EpisodeCardProps) {
  const imageUrl = stillPath ? getWebImage(stillPath, 'medium') : '';
  const aired = !airDate || new Date(airDate).getTime() <= Date.now();
  const airDateLabel = airDate
    ? new Date(airDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';
  const routeTo = `/stream/tv-show/${showId}/season/${seasonNumber}/episode/${episodeNumber}`;

  const inner = (
    <>
      <div className="episode-card__still">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={`Episode ${episodeNumber}: ${name}`}
            loading="lazy"
            decoding="async"
            className="episode-card__img"
          />
        ) : (
          <div className="episode-card__placeholder">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <rect x="3" y="6" width="18" height="12" rx="2" />
              <path d="m8 3 4 3 4-3" />
            </svg>
          </div>
        )}
        <div className="episode-card__scrim" aria-hidden="true" />
        {playable && (
          <div className="episode-card__play" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        )}
        {runtime > 0 && <span className="episode-card__runtime meta">{runtime}m</span>}
        {progress > 0 && progress < 1 && (
          <div
            className="episode-card__progress"
            style={{ width: `${Math.round(progress * 100)}%` }}
            aria-hidden="true"
          />
        )}
      </div>

      <div className="episode-card__body">
        <div className="episode-card__number meta">
          <span>EP {String(episodeNumber).padStart(2, '0')}</span>
          {airDate && <span className="episode-card__air">{airDateLabel}</span>}
        </div>
        <h4 className="episode-card__title">{name}</h4>
        {overview && <p className="episode-card__overview">{overview}</p>}
      </div>
    </>
  );

  return (
    <article className={`episode-card ${aired ? 'is-aired' : 'is-unaired'}`}>
      {playable ? (
        <Link href={routeTo} className="episode-card__link" aria-label={`Episode ${episodeNumber}: ${name}`}>
          {inner}
        </Link>
      ) : (
        <div className="episode-card__link" aria-label={`Episode ${episodeNumber}: ${name}`}>
          {inner}
        </div>
      )}
    </article>
  );
}
