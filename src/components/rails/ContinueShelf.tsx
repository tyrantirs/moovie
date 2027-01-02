'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Rail } from './Rail';
import { getViewHistory, type ViewedItem } from '@/lib/history';
import { clearAllProgress, listProgress, type TitleProgress } from '@/lib/progress';
import { getWebImage } from '@/lib/image';
import { loadSettings } from '@/lib/settings';

interface Entry {
  id: number | string;
  type: 'movie' | 'tv';
  title: string;
  image: string;
  initial: string;
  eyebrow: string;
  subtitle: string;
  resumePath: string;
  progress: number;
  ariaLabel: string;
}

export function ContinueShelf({
  title = 'Continue watching',
  eyebrow = 'Pick up where you left off',
}: {
  title?: string;
  eyebrow?: string;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!confirmClear) return;
    const timer = window.setTimeout(() => setConfirmClear(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmClear]);

  useEffect(() => {
    const compute = () => {
      const titles = new Map(getViewHistory().map((item) => [`${item.type}:${item.id}`, item]));
      const latest = new Map<string, { progress: TitleProgress; item: ViewedItem }>();

      for (const progress of listProgress()) {
        const key = `${progress.type}:${progress.mediaId}`;
        const item = titles.get(key);
        const started = progress.completed || progress.watched >= progress.duration * 0.01;
        const current = latest.get(key);
        if (item && started && (!current || progress.lastUpdated > current.progress.lastUpdated)) {
          latest.set(key, { progress, item });
        }
      }

      const list: Entry[] = [...latest.values()]
        .filter(({ progress }) => !(progress.completed && progress.type === 'movie'))
        .sort((a, b) => b.progress.lastUpdated - a.progress.lastUpdated)
        .slice(0, 12)
        .map(({ progress, item }) => {
          const pct = Math.min(Math.round((progress.watched / progress.duration) * 100), 100);
          const isTv = item.type === 'tv' && progress.season && progress.episode;
          const showNextEpisode = isTv && progress.completed && loadSettings().playback.upNextEpisode;
          const resumePath = isTv
            ? `/stream/tv-show/${item.id}/season/${progress.season}/episode/${progress.episode! + (showNextEpisode ? 1 : 0)}`
            : `/stream/movie/${item.id}`;
          const subtitle = isTv ? `S${progress.season} · E${progress.episode! + (showNextEpisode ? 1 : 0)}${showNextEpisode ? ' · Up next' : ''}` : `${pct}% watched`;
          return {
            id: item.id,
            type: item.type,
            title: item.title,
            image: item.image ? getWebImage(item.image, 'medium') : '',
            initial: (item.title?.[0] || '·').toUpperCase(),
            eyebrow: item.type === 'tv' ? 'Series' : 'Film',
            subtitle,
            resumePath,
            progress: pct,
            ariaLabel: `Resume ${item.title}`,
          };
        });

      setEntries(list);
    };

    compute();
    window.addEventListener('moovie:progress-updated', compute);
    return () => window.removeEventListener('moovie:progress-updated', compute);
  }, []);

  if (entries.length === 0) return null;

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearAllProgress();
    setConfirmClear(false);
    setEntries([]);
  };

  return (
    <Rail title={title} eyebrow={eyebrow} density="keyart" peekRoom={false} headerAction={(
      <button
        type="button"
        className={`continue__clear ${confirmClear ? 'is-confirming' : ''}`}
        onClick={handleClear}
        aria-label={confirmClear ? 'Tap again to clear Continue Watching' : 'Clear Continue Watching'}
        aria-pressed={confirmClear}
      >
        {confirmClear ? 'Tap again to confirm' : 'Clear'}
      </button>
    )}>
      {entries.map((entry) => (
        <article key={`cw-${entry.type}-${entry.id}`} className="continue">
          <Link href={entry.resumePath} className="continue__link" aria-label={entry.ariaLabel}>
            <div className="continue__art">
              {entry.image ? (
                <img src={entry.image} alt={entry.title} loading="lazy" decoding="async" />
              ) : (
                <div className="continue__placeholder" aria-hidden="true">
                  <span>{entry.initial}</span>
                </div>
              )}
              <div className="continue__scrim" aria-hidden="true" />
              <div className="continue__play">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
              <div
                className="continue__progress"
                style={{ width: `${entry.progress}%` }}
                aria-valuenow={entry.progress}
                aria-valuemin={0}
                aria-valuemax={100}
                role="progressbar"
                aria-label={`${entry.progress}% watched`}
              />
            </div>

            <div className="continue__body">
              <span className="eyebrow continue__eyebrow">{entry.eyebrow}</span>
              <h4 className="continue__title">{entry.title}</h4>
              {entry.subtitle && <p className="meta continue__sub">{entry.subtitle}</p>}
            </div>
          </Link>
        </article>
      ))}
    </Rail>
  );
}
