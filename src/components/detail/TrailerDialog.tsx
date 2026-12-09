'use client';

import React, { useEffect, useState } from 'react';
import { Dialog } from '@/components/primitives';
import { buildTrailerEmbed, fetchTrailerVideos } from '@/lib/trailer';
import type { TrailerVideo } from '@/types/tmdb';

interface TrailerDialogProps {
  open: boolean;
  onClose: () => void;
  id: number | string;
  type?: 'movie' | 'tv';
  title: string;
}

export function TrailerDialog({
  open,
  onClose,
  id,
  type = 'movie',
  title,
}: TrailerDialogProps) {
  const [videos, setVideos] = useState<TrailerVideo[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open || !id) return;
    let active = true;
    setActiveIndex(0);
    fetchTrailerVideos(id, type).then((list) => {
      if (active) setVideos(list);
    });
    return () => {
      active = false;
    };
  }, [open, id, type]);

  const activeVideo = videos[activeIndex] ?? null;
  const activeEmbed = activeVideo
    ? buildTrailerEmbed(activeVideo.key, {
        muted: false,
        autoplay: true,
        controls: true,
        loop: false,
      })
    : '';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      header={
        <div className="trailer-shell__heading">
          <span className="eyebrow" style={{ color: 'var(--ember)', display: 'block' }}>
            Screening Room
          </span>
          <h3 className="lm-dialog__title">{title}</h3>
        </div>
      }
    >
      <div className={`trailer-dialog ${videos.length <= 1 ? 'is-solo' : ''}`}>
        <div className="trailer-dialog__stage">
          {activeEmbed ? (
            <div className="trailer-dialog__frame">
              <iframe
                key={activeVideo?.key}
                src={activeEmbed}
                title="Trailer"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="trailer-dialog__empty">
              <span className="meta">No trailer filed for this title.</span>
            </div>
          )}
        </div>

        {activeVideo && (
          <div className="trailer-dialog__caption">
            <span className={`trailer-dialog__badge ${activeVideo.official ? 'is-official' : ''}`}>
              {activeVideo.official ? 'Official · ' : ''}
              {activeVideo.type}
            </span>
            <span className="trailer-dialog__name">{activeVideo.name}</span>
            {videos.length > 1 && (
              <span className="trailer-dialog__counter">
                <span className="trailer-dialog__counter-now">
                  {String(activeIndex + 1).padStart(2, '0')}
                </span>
                <span className="trailer-dialog__counter-sep">/</span>
                <span>{String(videos.length).padStart(2, '0')}</span>
              </span>
            )}
          </div>
        )}

        {videos.length > 1 && (
          <section className="trailer-dialog__reel">
            <div className="trailer-dialog__reel-head">
              <span className="trailer-dialog__reel-eyebrow">The Reel</span>
              <div className="trailer-dialog__reel-nav">
                <button
                  type="button"
                  className="trailer-dialog__nav"
                  aria-label="Previous trailer"
                  disabled={activeIndex === 0}
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="trailer-dialog__nav"
                  aria-label="Next trailer"
                  disabled={activeIndex >= videos.length - 1}
                  onClick={() => setActiveIndex((i) => Math.min(videos.length - 1, i + 1))}
                >
                  ›
                </button>
              </div>
            </div>
            <div className="trailer-dialog__thumbs no-scrollbar">
              {videos.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  className={`trailer-dialog__thumb ${idx === activeIndex ? 'is-active' : ''}`}
                  onClick={() => setActiveIndex(idx)}
                >
                  {v.name}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </Dialog>
  );
}
