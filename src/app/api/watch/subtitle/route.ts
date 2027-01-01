import { NextRequest, NextResponse } from 'next/server';
import { isRateLimited } from '@/lib/serverRateLimit';
import { shieldGuard, reportShield } from '@/lib/shield';
import {
  TITAN_CDN_HOST,
  TITAN_CLOUDFLARE_HOST,
  VAULT_CDN_HOST,
  VAULT_CLOUDFLARE_HOST,
} from '@/lib/cdnHosts';

const MAX_SUBTITLE_BYTES = 2_000_000;
const ALLOWED_HOSTS = new Set([
  TITAN_CDN_HOST,
  TITAN_CLOUDFLARE_HOST,
  VAULT_CDN_HOST,
  VAULT_CLOUDFLARE_HOST,
]);

function isAllowedSubtitleUrl(rawUrl: string): URL | null {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    const hostname = url.hostname.toLowerCase();
    const allowedBunnyHost = hostname.endsWith('.b-cdn.net') && /(?:^|[-.])(titan|vault)$/.test(hostname.slice(0, -'.b-cdn.net'.length));
    if (!ALLOWED_HOSTS.has(hostname) && !allowedBunnyHost) return null;
    if (!/(?:^|\/)subs\/[a-z]{2,3}\.vtt$/i.test(url.pathname)) return null;
    return url;
  } catch {
    return null;
  }
}

async function handleSubtitle(request: NextRequest, method: 'GET' | 'HEAD') {
  const blocked = await shieldGuard(request, 'watch-subtitle');
  if (blocked) return blocked;
  if (isRateLimited(request, 'watch-subtitle-proxy', 120, 60_000)) {
    void reportShield(request, 'watch-subtitle', { rateLimited: true });
    return NextResponse.json({ error: 'Too many subtitle requests.' }, { status: 429 });
  }
  const rawUrl = request.nextUrl.searchParams.get('url') || '';
  const url = isAllowedSubtitleUrl(rawUrl);
  if (!url) return NextResponse.json({ error: 'Invalid subtitle URL.' }, { status: 400 });

  try {
    let currentUrl = url;
    let upstream: Response | null = null;
    for (let redirects = 0; redirects <= 3; redirects += 1) {
      upstream = await fetch(currentUrl, {
        method,
        headers: {
          Accept: 'text/vtt, */*',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
          // Arceus edge allowlists Origin moovie.fun only; streamlyfun
          // headers now 403. Keep .fun (works regardless of page host).
          Referer: 'https://moovie.fun/',
          Origin: 'https://moovie.fun',
        },
        cache: 'no-store',
        redirect: 'manual',
        signal: AbortSignal.timeout(10_000),
      });
      if (upstream.status < 300 || upstream.status >= 400) break;
      const location = upstream.headers.get('location');
      await upstream.body?.cancel();
      const nextUrl = location ? isAllowedSubtitleUrl(new URL(location, currentUrl).toString()) : null;
      if (!nextUrl || redirects === 3) {
        return NextResponse.json({ error: 'Subtitle redirect was rejected.' }, { status: 502 });
      }
      currentUrl = nextUrl;
    }
    if (!upstream) return NextResponse.json({ error: 'Subtitle server did not respond.' }, { status: 502 });
    if (!upstream.ok) {
      await upstream.body?.cancel();
      return new NextResponse(null, { status: upstream.status, headers: { 'Cache-Control': 'no-store' } });
    }

    if (method === 'HEAD') {
      await upstream.body?.cancel();
      return new NextResponse(null, {
        status: upstream.status,
        headers: { 'Content-Type': 'text/vtt; charset=utf-8', 'Cache-Control': 'private, max-age=300' },
      });
    }

    const declaredLength = Number(upstream.headers.get('content-length') || 0);
    if (declaredLength > MAX_SUBTITLE_BYTES) {
      await upstream.body?.cancel();
      return NextResponse.json({ error: 'Subtitle file is too large.' }, { status: 502 });
    }
    const text = await upstream.text();
    if (!text || Buffer.byteLength(text, 'utf8') > MAX_SUBTITLE_BYTES || !/^\uFEFF?\s*WEBVTT\b/i.test(text)) {
      return NextResponse.json({ error: 'Invalid or oversized subtitle file.' }, { status: 502 });
    }
    return new NextResponse(text, {
      status: 200,
      headers: {
        'Content-Type': 'text/vtt; charset=utf-8',
        'Cache-Control': 'private, max-age=300',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Unable to reach the subtitle server.' }, { status: 502 });
  }
}

export function GET(request: NextRequest) {
  return handleSubtitle(request, 'GET');
}

export function HEAD(request: NextRequest) {
  return handleSubtitle(request, 'HEAD');
}
