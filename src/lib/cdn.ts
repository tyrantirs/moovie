const CLOUDFLARE_ASSET_HOSTS: Record<string, string> = {
  'streamly-vault.b-cdn.net': 'cdn.hahaevilcraft.site',
  'streamly-titan.b-cdn.net': 'titan.hahaevilcraft.site',
};

const CACHEABLE_ASSET_PATTERN = /\.(?:jpe?g|png|webp|vtt)$/i;

/** Return the cacheable Cloudflare mirror URL for supported Bunny assets. */
export function toCloudflareImageUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const cloudflareHost = CLOUDFLARE_ASSET_HOSTS[url.hostname.toLowerCase()];
    if (url.protocol !== 'https:' || !cloudflareHost || !CACHEABLE_ASSET_PATTERN.test(url.pathname)) return null;

    url.hostname = cloudflareHost;
    url.pathname = url.pathname.replace(/^\/bcdn_token=[^/]*(?=\/)/i, '');
    url.search = '';
    url.hash = '';
    return url.toString();
  } catch {
    return null;
  }
}

const VTT_SIGNATURE = /^\uFEFF?\s*WEBVTT/i;

function isVttText(text: string): boolean {
  return VTT_SIGNATURE.test(text);
}

/**
 * Fetch a storyboard VTT from Cloudflare first, falling back to its signed
 * Bunny URL only when Cloudflare is unavailable or returns a non-404 error.
 * Returns null when the VTT does not exist at this URL.
 */
export async function fetchStoryboardVtt(
  bunnyUrl: string,
  signal?: AbortSignal
): Promise<{ text: string; baseUrl: string } | null> {
  const cloudflareUrl = toCloudflareImageUrl(bunnyUrl);
  if (cloudflareUrl) {
    try {
      const response = await fetch(cloudflareUrl, { signal });
      if (response.status === 404) return null;
      if (response.ok) {
        const text = await response.text();
        if (isVttText(text)) return { text, baseUrl: bunnyUrl };
      }
    } catch {
      if (signal?.aborted) return null;
      // Fall through to the signed Bunny URL.
    }
  }

  try {
    const response = await fetch(bunnyUrl, { signal });
    if (!response.ok) return null;
    const text = await response.text();
    if (!isVttText(text)) return null;
    return { text, baseUrl: bunnyUrl };
  } catch {
    return null;
  }
}

/** Set a storyboard sprite image to Cloudflare first, using Bunny once on image error. */
export function loadStoryboardSprite(image: HTMLImageElement, bunnyUrl: string): void {
  const cloudflareUrl = toCloudflareImageUrl(bunnyUrl);
  if (!cloudflareUrl) {
    image.src = bunnyUrl;
    return;
  }

  image.dataset.bunnyFallbackUrl = bunnyUrl;
  image.onerror = () => {
    const fallbackUrl = image.dataset.bunnyFallbackUrl;
    if (!fallbackUrl) return;
    delete image.dataset.bunnyFallbackUrl;
    image.onerror = null;
    image.src = fallbackUrl;
  };
  image.src = cloudflareUrl;
}
