'use client';

import React from 'react';

interface TrailerControlsProps {
  visible: boolean;
  paused: boolean;
  muted: boolean;
  onTogglePause: () => void;
  onToggleMute: () => void;
}

export function TrailerControls({
  visible,
  paused,
  muted,
  onTogglePause,
  onToggleMute,
}: TrailerControlsProps) {
  if (!visible) return null;

  return (
    <div className="trailer-ctrl" aria-label="Trailer controls">
      <button
        type="button"
        className="trailer-ctrl__btn"
        aria-label={paused ? 'Play trailer' : 'Pause trailer'}
        aria-pressed={paused}
        onClick={onTogglePause}
      >
        {paused ? (
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path fill="currentColor" d="M8 5v14l11-7z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path fill="currentColor" d="M6 5h4v14H6zM14 5h4v14h-4z" />
          </svg>
        )}
      </button>

      <button
        type="button"
        className="trailer-ctrl__btn"
        aria-label={muted ? 'Unmute trailer' : 'Mute trailer'}
        aria-pressed={!muted}
        onClick={onToggleMute}
      >
        {muted ? (
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M11 5L6 9H2v6h4l5 4z" fill="currentColor" stroke="none" />
            <path d="m22 9-6 6M16 9l6 6" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M11 5L6 9H2v6h4l5 4z" fill="currentColor" stroke="none" />
            <path d="M15.54 8.46a5 5 0 010 7.07" />
            <path d="M19.07 4.93a10 10 0 010 14.14" />
          </svg>
        )}
      </button>
    </div>
  );
}
