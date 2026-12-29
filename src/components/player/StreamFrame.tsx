'use client';

import React, { useEffect, useRef, useState } from 'react';
import { getWebImage } from '@/lib/image';
import { startProgressTracking } from '@/lib/progress';
import { useAmbientColor } from '@/hooks/useAmbientColor';
import { isMoovieServerUrl } from '@/lib/stream';
import { MooviePlayer } from './MooviePlayer';
import type { Episode, TVShowDetails } from '@/types/tmdb';
import type { DirectPlayerServer } from './PlayerSourceControls';

interface StreamFrameProps {
  embedUrl: string;
  title?: string;
  backdropPath?: string;
  posterPath?: string;
  mediaId: string | number;
  imdbId?: string;
  mediaType?: 'movie' | 'tv';
  preferredServer?: 'arceus' | 'giratina' | 'rayquaza' | 'dialga' | 'palkia' | 'zekrom' | 'reshiram' | 'kyurem';
  isAnime?: boolean;
  season?: number;
  episode?: number;
  releaseYear?: string;
  backHref?: string;
  canNextEpisode?: boolean;
  onNextEpisode?: () => void;
  seasons?: TVShowDetails['seasons'];
  episodes?: Episode[];
  episodesLoading?: boolean;
  onSeasonChange?: (season: number) => void;
  onSelectEpisode?: (episode: number) => void;
  explicitServer?: boolean;
  onUnavailable?: () => void;
  onActiveServerChange?: (server: DirectPlayerServer) => void;
}

function normalizeEmbedUrl(value: string): string {
  try {
    const url = new URL(value, 'http://local');
    url.searchParams.delete('t');
    url.searchParams.delete('startAt');
    url.searchParams.delete('start');
    url.searchParams.delete('time');
    return url.toString();
  } catch {
    return value;
  }
}

const LOADING_MESSAGES = [
  'Threading the reel…',
  'Cueing the projector…',
  'Striking the print…',
  'Rolling film…',
];

export function StreamFrame({
  embedUrl,
  title = 'Stream',
  backdropPath = '',
  posterPath = '',
  mediaId,
  imdbId,
  mediaType = 'movie',
  preferredServer = 'arceus',
  isAnime = false,
  explicitServer = false,
  season = 0,
  episode = 0,
  releaseYear,
  backHref,
  canNextEpisode = false,
  onNextEpisode,
  seasons,
  episodes,
  episodesLoading,
  onSeasonChange,
  onSelectEpisode,
  onUnavailable,
  onActiveServerChange,
}: StreamFrameProps) {
  const useMooviePlayer = isMoovieServerUrl(embedUrl);
  const rootRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [msgIdx, setMsgIdx] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  useAmbientColor(backdropPath || posterPath || null, rootRef);

  // Warm the CDN connections while the stream API resolves. Without this the
  // first master.m3u8 request pays for DNS + TLS right when playback starts.
  useEffect(() => {
    const hosts = [
      'https://s1.itachi-edge.nl',
      'https://s2.itachi-edge.nl',
      'https://lightspeed.moovie.fun',
    ];
    const links = hosts.map((href) => {
      const link = document.createElement('link');
      link.rel = 'preconnect';
      link.href = href;
      link.crossOrigin = 'anonymous';
      document.head.appendChild(link);
      return link;
    });
    return () => {
      for (const link of links) link.remove();
    };
  }, []);

  const ambientImage = backdropPath
    ? getWebImage(backdropPath, 'medium')
    : posterPath
    ? getWebImage(posterPath, 'medium')
    : '';

  const lastEmbedKeyRef = useRef('');
  useEffect(() => {
    // Resume timestamps ride along in embedUrl and change as playback
    // progress saves — those alone must not resurrect the loading
    // overlay (nothing would ever clear it again).
    const normalized = normalizeEmbedUrl(embedUrl);
    if (normalized === lastEmbedKeyRef.current) return;
    lastEmbedKeyRef.current = normalized;
    setIsLoading(true);
    setHasError(false);
  }, [embedUrl]);

  useEffect(() => {
    if (!isLoading) return;
    const id = window.setInterval(() => {
      setMsgIdx((i) => (i + 1) % LOADING_MESSAGES.length);
    }, 1800);
    return () => window.clearInterval(id);
  }, [isLoading]);

  useEffect(() => {
    if (!mediaId) return;
    return startProgressTracking(mediaId, mediaType, season || undefined, episode || undefined);
  }, [mediaId, mediaType, season, episode]);

  return (
    <div
      ref={rootRef}
      className={`stream-frame ${isLoading ? 'is-loading' : ''} ${hasError ? 'has-error' : ''}`}
    >
      {ambientImage && (
        <div
          className="stream-frame__bloom"
          style={{ backgroundImage: `url(${ambientImage})` }}
          aria-hidden="true"
        />
      )}

      <div className="stream-frame__stage">
        <div className="stream-frame__player">
          {useMooviePlayer ? (
            <MooviePlayer
              title={title}
              backdropPath={backdropPath}
              posterPath={posterPath}
              mediaId={mediaId}
              imdbId={imdbId}
              mediaType={mediaType}
              preferredServer={preferredServer}
              isAnime={isAnime}
              explicitServer={explicitServer}
              season={season || 1}
              episode={episode || 1}
              releaseYear={releaseYear}
              backHref={backHref}
              canNextEpisode={canNextEpisode}
              onNextEpisode={onNextEpisode}
              seasons={seasons}
              episodes={episodes}
              episodesLoading={episodesLoading}
              onSeasonChange={onSeasonChange}
              onSelectEpisode={onSelectEpisode}
              onReady={() => setIsLoading(false)}
              onUnavailable={onUnavailable}
              onActiveServerChange={onActiveServerChange}
            />
          ) : (
            embedUrl &&
            !hasError && (
              <iframe
                key={`${embedUrl}-${reloadKey}`}
                src={embedUrl}
                title={title}
                className="stream-frame__iframe"
                allow="autoplay *; fullscreen *; encrypted-media *; picture-in-picture *"
                allowFullScreen
                frameBorder="0"
                onLoad={() => setIsLoading(false)}
                onError={() => {
                  setIsLoading(false);
                  setHasError(true);
                }}
              />
            )
          )}

          {isLoading && !hasError && (
            <div className="stream-frame__loading" role="status" aria-live="polite">
              <div className="stream-frame__loader">
                <div className="stream-frame__spinner" aria-hidden="true" />
                <p className="meta">{LOADING_MESSAGES[msgIdx]}</p>
              </div>
            </div>
          )}

          {hasError && (
            <div className="stream-frame__error" role="alert">
              <p className="eyebrow">Reel jam</p>
              <h3>The frame didn&apos;t catch.</h3>
              <p className="stream-frame__error-message">
                Try a different server below, or reload this projector.
              </p>
              <button
                type="button"
                className="stream-frame__retry"
                onClick={() => {
                  setHasError(false);
                  setIsLoading(true);
                  setReloadKey((k) => k + 1);
                }}
              >
                Reload
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
