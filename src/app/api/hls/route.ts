import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_HOST_SUFFIXES = ['.b-cdn.net', 'streamlyfun.nl'];
const CDN_ORIGIN = 'https://hahaevilcraft.site';
const CDN_REFERER = 'https://hahaevilcraft.site/';

function isAllowedUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    const ok = ALLOWED_HOST_SUFFIXES.some(
      (suffix) => host === suffix.replace(/^\./, '') || host.endsWith(suffix)
    );
    return ok ? parsed : null;
  } catch {
    return null;
  }
}

function wrapProxyUrl(resolvedUrl: string): string {
  return `/api/hls?url=${encodeURIComponent(resolvedUrl)}`;
}

function rewritePlaylist(text: string, baseUrl: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      if (trimmed.startsWith('#')) {
        // Rewrite URI="..." attributes inside HLS tags (#EXT-X-MEDIA, #EXT-X-KEY, #EXT-X-MAP, etc.)
        return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
          try {
            const abs = new URL(uri, baseUrl).toString();
            return `URI="${wrapProxyUrl(abs)}"`;
          } catch {
            return `URI="${uri}"`;
          }
        });
      }

      try {
        const abs = new URL(trimmed, baseUrl).toString();
        return wrapProxyUrl(abs);
      } catch {
        return line;
      }
    })
    .join('\n');
}

export async function GET(request: NextRequest) {
  const targetRaw = request.nextUrl.searchParams.get('url') || '';
  const targetUrl = isAllowedUrl(targetRaw);

  if (!targetUrl) {
    return NextResponse.json(
      { success: false, error: 'Invalid or disallowed stream URL.' },
      { status: 400 }
    );
  }

  const headers: Record<string, string> = {
    Origin: CDN_ORIGIN,
    Referer: CDN_REFERER,
    'User-Agent': 'Mozilla/5.0',
  };

  const range = request.headers.get('range');
  if (range) {
    headers['Range'] = range;
  }

  try {
    const upstream = await fetch(targetUrl.toString(), {
      method: 'GET',
      headers,
      cache: 'no-store',
    });

    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { success: false, error: `Upstream CDN returned ${upstream.status}` },
        { status: upstream.status }
      );
    }

    const contentType = upstream.headers.get('content-type') || '';
    const isPlaylist =
      /mpegurl/i.test(contentType) || /\.m3u8(\?|$)/i.test(targetUrl.pathname);

    if (isPlaylist) {
      const text = await upstream.text();
      const rewritten = rewritePlaylist(text, targetUrl.toString());
      return new NextResponse(rewritten, {
        status: 200,
        headers: {
          'Content-Type': 'application/vnd.apple.mpegurl',
          'Cache-Control': 'no-store',
        },
      });
    }

    const outHeaders = new Headers();
    outHeaders.set('Content-Type', contentType || 'application/octet-stream');
    const contentLength = upstream.headers.get('content-length');
    if (contentLength) outHeaders.set('Content-Length', contentLength);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) outHeaders.set('Content-Range', contentRange);
    const acceptRanges = upstream.headers.get('accept-ranges');
    if (acceptRanges) outHeaders.set('Accept-Ranges', acceptRanges);
    outHeaders.set('Cache-Control', 'public, max-age=3600');

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: outHeaders,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Failed to fetch stream segment.' },
      { status: 502 }
    );
  }
}
