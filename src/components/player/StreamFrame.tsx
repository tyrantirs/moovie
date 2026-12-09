'use client';

import React, { useEffect, useRef, useState } from 'react';
import { getWebImage } from '@/lib/image';
import { startProgressTracking } from '@/lib/progress';
import { useAmbientColor } from '@/hooks/useAmbientColor';

interface StreamFrameProps {
  embedUrl: string;
  title?: string;
  backdropPath?: string;
  posterPath?: string;
  mediaId: string | number;
  mediaType?: 'movie' | 'tv';
  season?: number;
  episode?: number;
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
  mediaType = 'movie',
  season = 0,
  episode = 0,
}: StreamFrameProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [msgIdx, setMsgIdx] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  useAmbientColor(backdropPath || posterPath || null, rootRef);

  const ambientImage = backdropPath
    ? getWebImage(backdropPath, 'medium')
    : posterPath
    ? getWebImage(posterPath, 'medium')
    : '';

  useEffect(() => {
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
          {embedUrl && !hasError && (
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
