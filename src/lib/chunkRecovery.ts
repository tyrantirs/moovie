// Self-healing for stale-cache chunk failures after a deploy.
//
// After a rebuild, chunk hashes change and old files are deleted. A browser
// holding cached HTML from the previous build asks for chunks that 404,
// which crashes hydration ("Application error: a client-side exception…").
// Clearing the cache fixes it manually; this module automates that: detect
// the chunk-load error, reload once with a cache-busting ?v= param, then
// clean the URL. Loop-guarded via sessionStorage (max once per 30s).

const RECOVERY_KEY = 'moovie:chunk-recovery-at';
const RECOVERY_COOLDOWN_MS = 30_000;

export function isChunkLoadError(error: unknown): boolean {
  const message = String(
    (error as { message?: unknown } | null)?.message ?? error ?? '',
  ).toLowerCase();
  return (
    message.includes('chunkloaderror') ||
    message.includes('loading chunk') ||
    message.includes('failed to fetch dynamically imported module') ||
    message.includes('dynamically imported module') ||
    // Webpack throws this when a deleted chunk returns the HTML fallback.
    (message.includes('unexpected token') && message.includes('<')) ||
    message.includes('cannot find module')
  );
}

export function tryChunkRecovery(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const last = Number(window.sessionStorage.getItem(RECOVERY_KEY) || 0);
    const now = Date.now();
    if (now - last < RECOVERY_COOLDOWN_MS) return false;
    window.sessionStorage.setItem(RECOVERY_KEY, String(now));
    const url = new URL(window.location.href);
    url.searchParams.set('v', String(now));
    window.location.replace(url.toString());
    return true;
  } catch {
    return false;
  }
}

/** Remove the ?v= cache-buster once the fresh page has loaded. */
export function cleanStaleVersionParam(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('v')) return;
    url.searchParams.delete('v');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // ignore
  }
}
