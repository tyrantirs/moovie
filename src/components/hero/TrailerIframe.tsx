'use client';

import React from 'react';

interface TrailerIframeProps {
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
  src: string;
  visible: boolean;
  live: boolean;
  onLoad: () => void;
}

export function TrailerIframe({
  iframeRef,
  src,
  visible,
  live,
  onLoad,
}: TrailerIframeProps) {
  if (!visible || !src) return null;

  return (
    <iframe
      ref={iframeRef}
      className={`trailer-iframe ${live ? 'is-live' : ''}`}
      src={src}
      title="Trailer"
      frameBorder="0"
      allow="autoplay; encrypted-media; picture-in-picture"
      allowFullScreen
      aria-hidden="true"
      onLoad={onLoad}
    />
  );
}
