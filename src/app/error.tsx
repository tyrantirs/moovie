'use client';

import React, { useEffect } from 'react';
import { isChunkLoadError, tryChunkRecovery } from '@/lib/chunkRecovery';

// Route-level boundary: catches page-level client exceptions (including
// stale-chunk failures during client navigation) without losing the shell.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    if (isChunkLoadError(error)) tryChunkRecovery();
  }, [error]);

  return (
    <main
      id="main"
      className="container-lm"
      style={{
        paddingBlock: 'clamp(5rem, 12vh, 9rem)',
        textAlign: 'center',
        maxWidth: '640px',
      }}
    >
      <p className="eyebrow" style={{ color: 'var(--ember)' }}>
        Projection interrupted
      </p>
      <h1 className="display" style={{ marginTop: 'var(--s-3)', marginBottom: 'var(--s-4)' }}>
        That reel jammed.
      </h1>
      <p style={{ color: 'var(--bone-300)', margin: '0 auto var(--s-6)' }}>
        This can happen when the site was updated while the page was open. A fresh reload usually fixes it.
      </p>
      <div style={{ display: 'flex', gap: 'var(--s-3)', justifyContent: 'center' }}>
        <button
          type="button"
          className="lm-btn lm-btn--primary lm-btn--md"
          onClick={() => {
            if (!tryChunkRecovery()) reset();
          }}
        >
          Reload fresh copy
        </button>
      </div>
    </main>
  );
}
