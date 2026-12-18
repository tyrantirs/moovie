import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_HOSTS = new Set(['streamly-vault.b-cdn.net', 'streamly-titan.b-cdn.net']);
const CDN_ORIGIN = 'https://streamlyfun.nl';
const CDN_REFERER = 'https://streamlyfun.nl/';

function makeProxyUrl(url: string): string {
  return `/api/arceus/proxy?url=${encodeURIComponent(url)}`;
}

function getAllowedTarget(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed;
  } catch {
    return null;
  }
}

function rewritePlaylist(body: string, baseUrl: string): string {
  return body
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
          try {
            return `URI="${makeProxyUrl(new URL(uri, baseUrl).toString())}"`;
          } catch {
            return `URI="${uri}"`;
          }
        });
      }
      try {
        return makeProxyUrl(new URL(trimmed, baseUrl).toString());
      } catch {
        return line;
      }
    })
    .join('\n');
}

function corsHeaders(): HeadersInit {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Range, Content-Type',
    'Access-Control-Expose-Headers': 'Accept-Ranges, Content-Length, Content-Range, Content-Type',
  };
}

export async function GET(request: NextRequest) {
  const target = getAllowedTarget(request.nextUrl.searchParams.get('url') || '');
  if (!target) {
    return NextResponse.json(
      { success: false, error: 'Invalid or disallowed stream URL.' },
      { status: 400, headers: corsHeaders() }
    );
  }

  const headers: Record<string, string> = {
    Origin: CDN_ORIGIN,
    Referer: CDN_REFERER,
    'User-Agent': request.headers.get('user-agent') || 'Mozilla/5.0',
    Accept: '*/*',
  };
  const range = request.headers.get('range');
  if (range) headers.Range = range;

  try {
    const upstream = await fetch(target, {
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(30000),
    });

    if (!upstream.ok && upstream.status !== 206) {
      return new NextResponse('Upstream stream unavailable', {
        status: upstream.status,
        headers: corsHeaders(),
      });
    }

    const contentType = upstream.headers.get('content-type') || '';
    const isPlaylist =
      /mpegurl/i.test(contentType) || /\.m3u8$/i.test(target.pathname);

    const outHeaders = new Headers({
      ...corsHeaders(),
      'Content-Type': contentType || (isPlaylist ? 'application/vnd.apple.mpegurl' : 'application/octet-stream'),
      'Cache-Control': isPlaylist ? 'no-store' : 'public, max-age=3600',
    });

    if (isPlaylist) {
      const rewritten = rewritePlaylist(await upstream.text(), target.toString());
      outHeaders.set('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
      return new NextResponse(rewritten, { status: 200, headers: outHeaders });
    }

    for (const name of ['accept-ranges', 'content-range', 'content-length']) {
      const value = upstream.headers.get(name);
      if (value) outHeaders.set(name, value);
    }
    return new NextResponse(upstream.body, { status: upstream.status, headers: outHeaders });
  } catch {
    return new NextResponse('Upstream stream unavailable', {
      status: 502,
      headers: corsHeaders(),
    });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}
