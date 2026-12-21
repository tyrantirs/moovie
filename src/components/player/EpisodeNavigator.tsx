'use client';

import React from 'react';
import { SeasonPicker } from '@/components/player/SeasonPicker';
import type { Episode, TVShowDetails } from '@/types/tmdb';

interface EpisodeNavigatorProps {
  seasons: TVShowDetails['seasons'];
  currentSeason: number;
  currentEpisode: number;
  episodes: Episode[];
  loading?: boolean;
  onSeasonChange: (season: number) => void;
  onSelectEpisode: (episode: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  canGoPrevious: boolean;
  canGoNext: boolean;
}

export function EpisodeNavigator({
  seasons,
  currentSeason,
  currentEpisode,
  episodes,
  loading = false,
  onSeasonChange,
  onSelectEpisode,
  onPrevious,
  onNext,
  canGoPrevious,
  canGoNext,
}: EpisodeNavigatorProps) {
  return (
    <section className="episode-navigator">
      <header className="episode-navigator__head">
        <div className="episode-navigator__heading">
          <p className="eyebrow">Reel order</p>
          <h3 className="episode-navigator__title">
            Season {currentSeason}
            <span className="meta episode-navigator__count">
              · {episodes.length} episodes
            </span>
          </h3>
        </div>

        <div className="episode-navigator__controls" role="group" aria-label="Episode navigation">
          <button
            type="button"
            className="episode-navigator__nav"
            disabled={!canGoPrevious}
            aria-label="Previous episode"
            onClick={onPrevious}
          >
            ‹
          </button>
          <span className="episode-navigator__current" aria-live="polite">
            S{currentSeason} · E{String(currentEpisode).padStart(2, '0')}
          </span>
          <button
            type="button"
            className="episode-navigator__nav"
            disabled={!canGoNext}
            aria-label="Next episode"
            onClick={onNext}
          >
            ›
          </button>
        </div>
      </header>

      <div className="episode-navigator__season">
        <span className="meta episode-navigator__label">Season</span>
        <SeasonPicker seasons={seasons} currentSeason={currentSeason} onSeasonChange={onSeasonChange} />
      </div>

      {loading ? (
        <div className="episode-navigator__loading" role="status">
          <span className="episode-navigator__spinner" aria-hidden="true" />
          <span className="meta">Loading episodes…</span>
        </div>
      ) : (
        <ol className="episode-navigator__list" role="listbox" aria-label="Episodes">
          {episodes.map((ep) => {
            const isActive = ep.episode_number === currentEpisode;
            return (
              <li key={ep.id}>
                <button
                  type="button"
                  className={`ep-row ${isActive ? 'is-active' : ''}`}
                  role="option"
                  aria-selected={isActive}
                  onClick={() => onSelectEpisode(ep.episode_number)}
                >
                  <span className="ep-row__num">
                    E{String(ep.episode_number).padStart(2, '0')}
                  </span>
                  <span className="ep-row__title">
                    {ep.name || `Episode ${ep.episode_number}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
