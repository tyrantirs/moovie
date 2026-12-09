'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Tabs, type TabDef } from '@/components/primitives';
import { fetchTvShowBySeason } from '@/lib/api/tv';
import { getWebImage } from '@/lib/image';
import type { Episode, TVShowDetails } from '@/types/tmdb';

interface SeasonTabsProps {
  showId: number | string;
  seasons: TVShowDetails['seasons'];
  title?: string;
  eyebrow?: string;
  description?: string;
  ariaLabel?: string;
}

export function SeasonTabs({
  showId,
  seasons = [],
  title = 'Seasons & Episodes',
  eyebrow = 'The Catalogue',
  description = '',
  ariaLabel = 'Seasons',
}: SeasonTabsProps) {
  const validSeasons = useMemo(
    () =>
      seasons
        .filter((s) => s.season_number > 0)
        .sort((a, b) => a.season_number - b.season_number),
    [seasons]
  );

  const [activeSeason, setActiveSeason] = useState<string>(
    validSeasons[0] ? String(validSeasons[0].season_number) : '1'
  );
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    if (validSeasons.length && !validSeasons.some((s) => String(s.season_number) === activeSeason)) {
      setActiveSeason(String(validSeasons[0].season_number));
    }
  }, [validSeasons, activeSeason]);

  useEffect(() => {
    if (!showId || !activeSeason) return;
    let active = true;
    setLoading(true);
    fetchTvShowBySeason(String(showId), Number(activeSeason))
      .then((res) => {
        if (!active) return;
        setEpisodes(res.episodes ?? []);
        setHasLoaded(true);
      })
      .catch(() => {
        if (active) setEpisodes([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showId, activeSeason]);

  const tabs: TabDef[] = validSeasons.map((s) => ({
    label: s.name || `Season ${s.season_number}`,
    value: String(s.season_number),
    count: s.episode_count,
  }));

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <section className="season-tabs" aria-label={ariaLabel}>
      <header className="season-tabs__head">
        {eyebrow && <p className="eyebrow season-tabs__eyebrow">{eyebrow}</p>}
        <h2 className="season-tabs__title display">{title}</h2>
        {description && <p className="season-tabs__desc">{description}</p>}
      </header>

      {tabs.length > 0 && (
        <div className="season-tabs__rail">
          <Tabs
            tabs={tabs}
            value={activeSeason}
            onChange={setActiveSeason}
            variant="pill"
            ariaLabel={`${title} — season selector`}
          />
        </div>
      )}

      {loading ? (
        <div className="season-tabs__loading meta">Loading season…</div>
      ) : episodes.length > 0 ? (
        <div className="season-tabs__episodes" role="list">
          {episodes.map((ep) => (
            <article key={ep.id} className="season-tabs__ep" role="listitem">
              <Link
                href={`/stream/tv-show/${showId}/season/${activeSeason}/episode/${ep.episode_number}`}
                className="season-tabs__link"
                aria-label={`Play S${activeSeason} · E${ep.episode_number} — ${ep.name}`}
              >
                <div className="season-tabs__still">
                  {ep.still_path ? (
                    <img
                      src={getWebImage(ep.still_path, 'medium')}
                      alt={ep.name}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div
                      className="season-tabs__still season-tabs__still--placeholder"
                      aria-hidden="true"
                    />
                  )}
                  <span className="season-tabs__play" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="20" height="20">
                      <path fill="currentColor" d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                </div>

                <div className="season-tabs__body">
                  <p className="season-tabs__num">
                    <span className="season-tabs__num-label">Episode</span>
                    <span className="season-tabs__num-val">
                      {String(ep.episode_number).padStart(2, '0')}
                    </span>
                    {ep.air_date && (
                      <span className="season-tabs__air">· {formatDate(ep.air_date)}</span>
                    )}
                  </p>
                  <h3 className="season-tabs__ep-title">
                    {ep.name || `Episode ${ep.episode_number}`}
                  </h3>
                  {ep.overview && (
                    <p className="season-tabs__ep-overview">
                      {ep.overview.length > 180
                        ? `${ep.overview.slice(0, 177).trim()}…`
                        : ep.overview}
                    </p>
                  )}
                </div>
              </Link>
            </article>
          ))}
        </div>
      ) : hasLoaded ? (
        <div className="season-tabs__empty meta">No episodes filed for this season.</div>
      ) : null}
    </section>
  );
}
