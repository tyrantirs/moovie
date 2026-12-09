'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { getWebImage } from '@/lib/image';
import type { Episode } from '@/types/tmdb';

interface UpNextDrawerProps {
  episodes: Episode[];
  currentSeason: number;
  currentEpisode: number;
  onSelectEpisode: (episodeNumber: number) => void;
}

export function UpNextDrawer({
  episodes,
  currentSeason,
  currentEpisode,
  onSelectEpisode,
}: UpNextDrawerProps) {
  const [open, setOpen] = useState(false);

  const upcoming = episodes
    .filter((ep) => ep.episode_number > currentEpisode)
    .slice(0, 5);

  if (typeof document === 'undefined' || upcoming.length === 0) return null;

  return createPortal(
    <div className={`up-next ${open ? 'is-open' : ''}`}>
      {!open ? (
        <button
          type="button"
          className="up-next__handle"
          aria-label="Open up-next drawer"
          onClick={() => setOpen(true)}
        >
          <span className="meta">Up next</span>
          <span className="up-next__handle-title">
            E{String(upcoming[0].episode_number).padStart(2, '0')} · {upcoming[0].name}
          </span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      ) : (
        <aside className="up-next__panel" role="dialog" aria-label="Up next episodes">
          <header className="up-next__head">
            <div>
              <p className="eyebrow">Up next</p>
              <h3 className="up-next__title">Coming up</h3>
            </div>
            <button
              type="button"
              className="up-next__close"
              aria-label="Close drawer"
              onClick={() => setOpen(false)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M6 6l12 12M6 18L18 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </header>

          <ul className="up-next__list">
            {upcoming.map((ep) => (
              <li key={ep.id} className="up-next__item">
                <button
                  type="button"
                  className="up-next__row"
                  onClick={() => {
                    onSelectEpisode(ep.episode_number);
                    setOpen(false);
                  }}
                >
                  <div className="up-next__still">
                    {ep.still_path ? (
                      <img
                        src={getWebImage(ep.still_path, 'small')}
                        alt={ep.name}
                        loading="lazy"
                      />
                    ) : (
                      <div className="up-next__placeholder" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                          <rect x="3" y="6" width="18" height="12" rx="2" />
                          <path d="m8 3 4 3 4-3" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="up-next__body">
                    <span className="meta up-next__meta">
                      S{currentSeason} · E{String(ep.episode_number).padStart(2, '0')}
                    </span>
                    <h4 className="up-next__name">{ep.name}</h4>
                    {ep.overview && (
                      <p className="up-next__overview">
                        {ep.overview.length > 90
                          ? `${ep.overview.slice(0, 87).trim()}…`
                          : ep.overview}
                      </p>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>,
    document.body
  );
}
