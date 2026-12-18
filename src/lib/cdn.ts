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

/** Fetch a storyboard VTT from Cloudflare first, falling back to its signed Bunny URL. */
export async function fetchStoryboardVtt(
  bunnyUrl: string,
  signal?: AbortSignal
): Promise<{ text: string; baseUrl: string }> {
  const cloudflareUrl = toCloudflareImageUrl(bunnyUrl);
  if (cloudflareUrl) {
    try {
      const response = await fetch(cloudflareUrl, { signal });
      if (response.ok) return { text: await response.text(), baseUrl: bunnyUrl };
    } catch {
      // Try the signed Bunny URL below.
    }
  }

  const response = await fetch(bunnyUrl, { signal });
  if (!response.ok) throw new Error(`Storyboard VTT request failed (${response.status}).`);
  return { text: await response.text(), baseUrl: bunnyUrl };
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
