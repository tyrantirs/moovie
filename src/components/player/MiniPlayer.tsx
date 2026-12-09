'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { useMiniPlayer } from '@/context/MiniPlayerContext';

export function MiniPlayer() {
  const pathname = usePathname() || '';
  const router = useRouter();
  const { state, isActive, show, hide, clear } = useMiniPlayer();

  const isWatchRoute =
    pathname.startsWith('/stream/') || pathname.startsWith('/watch/');

  useEffect(() => {
    if (!state) {
      hide();
      return;
    }
    if (isWatchRoute) hide();
    else show();
  }, [isWatchRoute, state, show, hide]);

  if (!isActive || !state || typeof document === 'undefined') return null;

  const subtitle =
    state.mediaType === 'tv' && state.season && state.episode
      ? `S${state.season} · E${String(state.episode).padStart(2, '0')}`
      : 'Film';

  return createPortal(
    <aside className="mini-player" role="complementary" aria-label="Mini player">
      <div className="mini-player__frame">
        <iframe
          src={state.embedUrl}
          title={state.title}
          className="mini-player__iframe"
          allow="autoplay *; fullscreen *; encrypted-media *; picture-in-picture *"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          frameBorder="0"
        />
      </div>

      <div className="mini-player__chrome">
        <div className="mini-player__meta">
          <p className="eyebrow">Now playing</p>
          <h4 className="mini-player__title" title={state.title}>
            {state.title}
          </h4>
          <p className="meta mini-player__sub">{subtitle}</p>
        </div>

        <div className="mini-player__actions">
          <button
            type="button"
            className="mini-player__btn"
            aria-label="Return to full player"
            onClick={() => router.push(state.returnHref)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path
                d="M4 4h6M4 4v6M4 4l7 7M20 20h-6M20 20v-6M20 20l-7-7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            className="mini-player__btn mini-player__btn--close"
            aria-label="Close mini player"
            onClick={clear}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M6 6l12 12M6 18L18 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </aside>,
    document.body
  );
}
