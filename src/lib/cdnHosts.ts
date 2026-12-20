export const VAULT_CDN_HOST = 'zekrom.hahaevilcraft.site';
export const TITAN_CDN_HOST = 'rayquaza.hahaevilcraft.site';
export const VAULT_CLOUDFLARE_HOST = 'cdn.hahaevilcraft.site';
export const TITAN_CLOUDFLARE_HOST = 'arceus.hahaevilcraft.site';

export const CLOUDFLARE_ASSET_HOSTS: Record<string, string> = {
  [VAULT_CDN_HOST]: VAULT_CLOUDFLARE_HOST,
  [TITAN_CDN_HOST]: TITAN_CLOUDFLARE_HOST,
};

/**
 * Rewrite legacy Bunny CDN origins returned by the upstream partner API to
 * our branded vault origins while preserving the signed token path and query.
 */
export function normalizeUpstreamCdnUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return rawUrl;
    const hostname = url.hostname.toLowerCase();
    if (!hostname.endsWith('.b-cdn.net')) return rawUrl;

    const label = hostname.slice(0, -'.b-cdn.net'.length);
    if (/(?:^|[-.])titan$/.test(label)) {
      url.protocol = 'https:';
      url.hostname = TITAN_CDN_HOST;
    } else if (/(?:^|[-.])vault$/.test(label)) {
      url.protocol = 'https:';
      url.hostname = VAULT_CDN_HOST;
    } else {
      return rawUrl;
    }
    return url.toString();
  } catch {
    return rawUrl;
  }
}

/** Rewrite CDN origins in every string nested inside a JSON payload. */
export function normalizeUpstreamCdnUrls<T>(value: T): T {
  if (typeof value === 'string') return normalizeUpstreamCdnUrl(value) as T;
  if (Array.isArray(value)) return value.map((entry) => normalizeUpstreamCdnUrls(entry)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
        key,
        normalizeUpstreamCdnUrls(entry),
      ])
    ) as T;
  }
  return value;
}
