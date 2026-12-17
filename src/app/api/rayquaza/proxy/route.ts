import { NextRequest, NextResponse } from 'next/server';

const DEFAULT_REFERER = 'https://www.rivestream.app/';
const DEFAULT_ORIGIN = 'https://www.rivestream.app';

function makeProxyUrl(url: string, referer: string, origin: string): string {
  const proxy = new URL('/api/rayquaza/proxy', 'http://local');
  proxy.searchParams.set('url', url);
  proxy.searchParams.set('referer', referer);
  proxy.searchParams.set('origin', origin);
  return `${proxy.pathname}${proxy.search}`;
}

function rewritePlaylist(body: string, baseUrl: string, referer: string, origin: string): string {
  return body.split(/\r?\n/).map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return line;
    if (trimmed.startsWith('#')) {
      return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
        try { return `URI="${makeProxyUrl(new URL(uri, baseUrl).toString(), referer, origin)}"`; }
        catch { return `URI="${uri}"`; }
      });
    }
    try { return makeProxyUrl(new URL(trimmed, baseUrl).toString(), referer, origin); }
    catch { return line; }
  }).join('\n');
}

function isSafePublicUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.toLowerCase();
    if (host === 'localhost' || host === '::1' || host.endsWith('.localhost') || host.endsWith('.local') ||
      /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || host === '0.0.0.0') return null;
    return url;
  } catch { return null; }
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const target = isSafePublicUrl(params.get('url') || '');
  if (!target) return new NextResponse('Invalid upstream URL', { status: 400 });
  const referer = params.get('referer') || DEFAULT_REFERER;
  const origin = params.get('origin') || DEFAULT_ORIGIN;
  try {
    const upstream = await fetch(target, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
        Referer: referer,
        Origin: origin,
        Accept: '*/*',
        ...(request.headers.get('range') ? { Range: request.headers.get('range')! } : {}),
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });
    const contentType = upstream.headers.get('content-type') || '';
    const looksLikePlaylist = /mpegurl/i.test(contentType) || /\.m3u8(?:$|\?)/i.test(target.pathname);
    const headers = new Headers({
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
      'Content-Type': contentType || (looksLikePlaylist ? 'application/vnd.apple.mpegurl' : 'application/octet-stream'),
    });
    for (const name of ['accept-ranges', 'content-range', 'content-length']) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    if (looksLikePlaylist && upstream.ok) {
      const body = rewritePlaylist(await upstream.text(), target.toString(), referer, origin);
      headers.delete('content-length');
      headers.set('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
      return new NextResponse(body, { status: upstream.status, headers });
    }
    return new NextResponse(upstream.body, { status: upstream.status, headers });
  } catch {
    return new NextResponse('Upstream stream unavailable', { status: 502, headers: { 'Access-Control-Allow-Origin': '*' } });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Range, Content-Type' } });
}
