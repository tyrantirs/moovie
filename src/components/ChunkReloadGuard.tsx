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

const VERSION_POLL_MS = 30_000;

function hardReloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < GUARD_MS) return;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return;
  }
  const url = new URL(window.location.href);
  url.searchParams.set('__v', String(Date.now()));
  window.location.replace(url.toString());
}

function currentBuildId(): string | null {
  // Next embeds the build id in the RSC payload as "b":"<buildId>".
  // (Chunk filenames are unrelated hashes and change independently.)
  const scripts = Array.from(document.querySelectorAll('script'));
  for (const script of scripts) {
    const text = script.textContent || '';
    const match = text.match(/"b":"([A-Za-z0-9_-]{16,})"/);
    if (match) return match[1];
  }
  return null;
}

async function checkVersion() {
  try {
    const runBuild = currentBuildId();
    if (!runBuild) return;
    const res = await fetch(`/api/version?ts=${Date.now()}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return;
    const data = (await res.json().catch(() => null)) as { buildId?: string | null } | null;
    const serverBuild = data?.buildId || null;
    if (serverBuild && serverBuild !== runBuild) {
      // Page is running a previous deploy — reload into the current
      // build without relying on cached HTML.
      hardReloadOnce();
    }
  } catch {
    // Offline or transient failure — try again on the next tick.
  }
}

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
    void checkVersion();
    const pollTimer = window.setInterval(() => {
      if (!document.hidden) void checkVersion();
    }, VERSION_POLL_MS);
    return () => {
      window.removeEventListener('error', onError, true);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      window.removeEventListener('pageshow', onPageShow);
      window.clearInterval(pollTimer);
    };
  }, []);
  return null;
}
