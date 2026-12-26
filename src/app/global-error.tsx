'use client';

import React, { useEffect } from 'react';
import { isChunkLoadError, tryChunkRecovery } from '@/lib/chunkRecovery';

// Root-layout failure boundary. Must define its own <html>/<body> because
// the root layout itself failed. Chunk-load errors (stale cache after a
// deploy) auto-reload once with a cache-buster instead of dead-ending.
export default function GlobalError({ error }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    if (isChunkLoadError(error)) tryChunkRecovery();
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#12100e', color: '#f5efe6', fontFamily: 'system-ui, sans-serif' }}>
        <main
          style={{
            minHeight: '100dvh',
            display: 'grid',
            placeItems: 'center',
            padding: '2rem',
            textAlign: 'center',
          }}
        >
          <div style={{ maxWidth: '26rem' }}>
            <p style={{ color: '#ff7441', fontSize: '0.7rem', letterSpacing: '0.14em', textTransform: 'uppercase', fontWeight: 700 }}>
              Moovie
            </p>
            <h1 style={{ fontSize: '1.5rem', margin: '0.5rem 0' }}>Something went stale</h1>
            <p style={{ color: '#cbbfa9', lineHeight: 1.5 }}>
              The page was loaded from an older version. Reloading with a fresh copy usually fixes it.
            </p>
            <button
              type="button"
              onClick={() => {
                if (!tryChunkRecovery()) window.location.reload();
              }}
              style={{
                marginTop: '1rem',
                padding: '0.85rem 1.5rem',
                border: 0,
                borderRadius: '10px',
                background: '#ff5a1f',
                color: '#180d08',
                fontWeight: 700,
                fontSize: '1rem',
                cursor: 'pointer',
              }}
            >
              Reload Moovie
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
