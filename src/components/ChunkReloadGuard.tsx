'use client';

import { useEffect } from 'react';

// After a deploy, tabs still running the previous build request JS
// chunks that no longer exist (and bfcache-restored pages do the
// same), leaving the site broken until a manual refresh. Detect
// chunk-load failures (and bfcache restores) and reload once,
// guarded so a genuinely broken deploy cannot reload-loop.
const RELOAD_KEY = 'moovie:staleBuildReloadAt';
const GUARD_MS = 60_000;

function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < GUARD_MS) return;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return;
  }
  window.location.reload();
}

const CHUNK_ERROR_PATTERN = /loading (css )?chunk|chunk.*failed|failed to fetch dynamically imported module|importing a module script failed|error loading script/i;

export function ChunkReloadGuard() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      const message = event.message || '';
      const target = event.target as HTMLElement | null | undefined;
      const src = target instanceof HTMLScriptElement ? target.src : '';
      if (CHUNK_ERROR_PATTERN.test(message) || (src && /_next\/static\/chunks\//.test(src))) {
        reloadOnce();
      }
    };
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason as unknown;
      const message = reason instanceof Error ? reason.message : String(reason || '');
      if (CHUNK_ERROR_PATTERN.test(message)) reloadOnce();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      // Restored from back/forward cache with a previous build loaded.
      if (event.persisted) reloadOnce();
    };
    window.addEventListener('error', onError, true);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('error', onError, true);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);
  return null;
}
