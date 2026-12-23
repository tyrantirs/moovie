'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/primitives';
import { TrailerControls } from '@/components/hero/TrailerControls';
import { TrailerIframe } from '@/components/hero/TrailerIframe';
import { useSettings } from '@/context/SettingsContext';
import { useAmbientColor } from '@/hooks/useAmbientColor';
import { prefetchPartnerStream } from '@/lib/stream';
import { buildTrailerEmbed, fetchTrailerKey } from '@/lib/trailer';

interface TitleMastheadProps {
  id: number | string;
  type?: 'movie' | 'tv';
  title: string;
  tagline?: string;
  backdropPath?: string | null;
  posterPath?: string | null;
  eyebrow?: string;
  year?: string | number | null;
  rating?: number;
  genres?: string[];
  adult?: boolean;
  playRoute: string;
  playLabel?: string;
  showTrailer?: boolean;
  inWatchlist?: boolean;
  onTrailer?: () => void;
  onToggleWatchlist?: () => void;
}

const IMAGE_BASE = process.env.NEXT_PUBLIC_IMAGE_BASE_URL || 'https://image.tmdb.org/t/p/';

export function TitleMasthead({
  id,
  type = 'movie',
  title,
  tagline = '',
  backdropPath = null,
  posterPath = null,
  eyebrow = 'Feature',
  year,
  rating = 0,
  genres = [],
  adult = false,
  playRoute,
  playLabel = 'Watch now',
  showTrailer = true,
  inWatchlist = false,
  onTrailer,
  onToggleWatchlist,
}: TitleMastheadProps) {
  const rootRef = useRef<HTMLElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trailerRequest = useRef(0);
  const trailerIframeRef = useRef<HTMLIFrameElement>(null);
  const [hoverTrailerUrl, setHoverTrailerUrl] = useState('');
  const [hoverTrailerLive, setHoverTrailerLive] = useState(false);
  const [trailerPaused, setTrailerPaused] = useState(false);
  const [trailerMuted, setTrailerMuted] = useState(true);
  const { settings } = useSettings();
  const hoverPreviewsEnabled = settings.playback.hoverPreviews && !settings.playback.lowDataMode;
  useAmbientColor(backdropPath || posterPath, rootRef);

  const sendTrailerCommand = (func: string) => {
    trailerIframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func, args: '' }),
      '*'
    );
  };

  const toggleTrailerPause = () => {
    setTrailerPaused((prev) => {
      const next = !prev;
      sendTrailerCommand(next ? 'pauseVideo' : 'playVideo');
      return next;
    });
  };

  const toggleTrailerMute = () => {
    setTrailerMuted((prev) => {
      const next = !prev;
      sendTrailerCommand(next ? 'mute' : 'unMute');
      return next;
    });
  };

  const clearHoverTrailer = () => {
    trailerRequest.current += 1;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
    setHoverTrailerUrl('');
    setHoverTrailerLive(false);
    setTrailerPaused(false);
    setTrailerMuted(true);
  };

  const scheduleHoverTrailer = () => {
    if (!hoverPreviewsEnabled) return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    const request = ++trailerRequest.current;
    hoverTimer.current = setTimeout(async () => {
      const key = await fetchTrailerKey(id, type);
      if (request !== trailerRequest.current || !key) return;
      setTrailerPaused(false);
      setTrailerMuted(true);
      setHoverTrailerUrl(buildTrailerEmbed(key, {
        muted: true,
        autoplay: true,
        controls: false,
        loop: true,
        jsApi: true,
        origin: window.location.origin,
      }));
    }, 250);
  };

  useEffect(() => {
    if (!hoverPreviewsEnabled) clearHoverTrailer();
    return () => {
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
    };
  }, [hoverPreviewsEnabled, id, type]);

  const backdropUrl = backdropPath ? `${IMAGE_BASE}w1280${backdropPath}` : '';
  const backdropSrcset = backdropPath
    ? `${IMAGE_BASE}w780${backdropPath} 780w, ${IMAGE_BASE}w1280${backdropPath} 1280w, ${IMAGE_BASE}original${backdropPath} 1920w`
    : undefined;
  const ratingLabel = rating > 0 ? rating.toFixed(1) : null;

  return (
    <header
      ref={rootRef}
      className={`masthead ${hoverTrailerLive ? 'trailer-playing' : ''}`}
      aria-label={`${title} — masthead`}
      onMouseEnter={scheduleHoverTrailer}
      onMouseLeave={clearHoverTrailer}
    >
      <div className="masthead__stage">
        {backdropUrl ? (
          <img
            className="masthead__art"
            src={backdropUrl}
            srcSet={backdropSrcset}
            sizes="max(100vw, 142vh)"
            alt={title}
            fetchPriority="high"
            decoding="async"
          />
        ) : (
          <div className="masthead__art masthead__art--placeholder" aria-hidden="true" />
        )}

        <TrailerIframe
          iframeRef={trailerIframeRef}
          src={hoverTrailerUrl}
          visible={Boolean(hoverTrailerUrl)}
          live={hoverTrailerLive}
          onLoad={() => setHoverTrailerLive(true)}
        />

        <div className="masthead__scrim" aria-hidden="true" />
        <div className="masthead__bloom" aria-hidden="true" />
        <div className="masthead__grain grain" aria-hidden="true" />
      </div>

      <TrailerControls
        visible={hoverTrailerLive}
        paused={trailerPaused}
        muted={trailerMuted}
        onTogglePause={toggleTrailerPause}
        onToggleMute={toggleTrailerMute}
      />

      <div className="container-lm masthead__inner">
        <Link href="/" className="masthead__crumb eyebrow">
          <span aria-hidden="true">←</span>
          Back to issue
        </Link>

        <div className="masthead__content">
          <span className="eyebrow masthead__eyebrow">
            {eyebrow}
            {year && <span className="masthead__year">· {year}</span>}
          </span>

          <h1 className="masthead__title display" data-reveal="">
            {title}
          </h1>

          {tagline && (
            <p className="masthead__tagline">
              <span className="masthead__quote" aria-hidden="true">“</span>
              {tagline}
              <span className="masthead__quote" aria-hidden="true">”</span>
            </p>
          )}

          {(genres.length > 0 || ratingLabel) && (
            <ul className="masthead__chips">
              {ratingLabel && (
                <li className="masthead__rating">
                  <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M12 2l2.9 6.88L22 9.82l-5.34 4.94L18.18 22 12 18.27 5.82 22l1.52-7.24L2 9.82l7.1-.94z"
                    />
                  </svg>
                  {ratingLabel}
                </li>
              )}
              {genres.slice(0, 4).map((g) => (
                <li key={g} className="masthead__chip">
                  {g}
                </li>
              ))}
              {adult && <li className="masthead__cert">18+</li>}
            </ul>
          )}

          <div
            className="masthead__actions"
            onMouseEnter={() => {
              if (type === 'movie') prefetchPartnerStream(id, 'movie');
            }}
            onPointerDown={() => {
              if (type === 'movie') prefetchPartnerStream(id, 'movie');
            }}
          >
            <Button
              variant="primary"
              size="lg"
              to={playRoute}
              aria-label={playLabel}
              leading={
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path fill="currentColor" d="M8 5v14l11-7z" />
                </svg>
              }
            >
              {playLabel}
            </Button>

            {showTrailer && onTrailer && (
              <Button variant="outline" size="lg" onClick={onTrailer}>
                Trailer
              </Button>
            )}

            <Link
              href={`/watch-together?type=${type}&id=${id}`}
              className="lm-btn lm-btn--outline lm-btn--lg lm-btn--icon-only masthead__watch-together"
              aria-label="Start a Watch Together room"
              title="Watch Together"
            >
              <span className="lm-btn__content">
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </span>
            </Link>

            {onToggleWatchlist && (
              <Button
                variant="ghost"
                size="lg"
                aria-pressed={inWatchlist}
                onClick={onToggleWatchlist}
              >
                {inWatchlist ? 'On your list' : '+ Watchlist'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
