import { NextRequest, NextResponse } from 'next/server';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { isRateLimited } from '@/lib/serverRateLimit';
import { shieldGuard, reportShield, allowedCorsOrigin, classifyProxyTarget } from '@/lib/shield';

const DEFAULT_REFERER = 'https://www.rivestream.app/';
const DEFAULT_ORIGIN = 'https://www.rivestream.app';

function makeProxyUrl(url: string, referer: string, origin: string, publicOrigin: string): string {
  const proxy = new URL('/proxy', publicOrigin);
  proxy.searchParams.set('url', url);
  proxy.searchParams.set('referer', referer);
  proxy.searchParams.set('origin', origin);
  return proxy.toString();
}

function rewritePlaylist(body: string, baseUrl: string, referer: string, origin: string, publicOrigin: string): string {
  return body.split(/\r?\n/).map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return line;
    if (trimmed.startsWith('#')) {
      return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
        try { return `URI="${makeProxyUrl(new URL(uri, baseUrl).toString(), referer, origin, publicOrigin)}"`; }
        catch { return `URI="${uri}"`; }
      });
    }
    try { return makeProxyUrl(new URL(trimmed, baseUrl).toString(), referer, origin, publicOrigin); }
    catch { return line; }
  }).join('\n');
}

function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) {
    const octets = address.split('.').map(Number);
    const [a, b] = octets;
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 0 || b === 168)) ||
      (a === 198 && (b === 18 || b === 19)));
  }
  // Only globally routed IPv6 unicast space is accepted; mapped and local ranges are rejected.
  return family === 6 && /^[23]/i.test(address);
}

async function isSafePublicUrl(value: string): Promise<URL | null> {
  try {
    const url = new URL(value);
    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || (url.port && url.port !== '80' && url.port !== '443')) return null;
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return null;
    const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true });
    if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) return null;
    return url;
  } catch { return null; }
}

async function fetchPublicTarget(url: URL, init: RequestInit): Promise<Response> {
  let current = url;
  for (let redirects = 0; redirects <= 3; redirects += 1) {
    const response = await fetch(current, { ...init, redirect: 'manual' });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get('location');
    if (!location || redirects === 3) return response;
    const next = await isSafePublicUrl(new URL(location, current).toString());
    if (!next) return new Response('Unsafe upstream redirect', { status: 502 });
    current = next;
  }
  return new Response('Too many upstream redirects', { status: 502 });
}

export async function GET(request: NextRequest) {
  const rawTarget = request.nextUrl.searchParams.get('url') || '';
  const probe = classifyProxyTarget(rawTarget);
  const blocked = await shieldGuard(request, 'luffy-proxy', { probe: probe === 'private-target' ? 'private-target' : undefined });
  if (blocked) return blocked;
  if (isRateLimited(request, 'luffy-proxy', 600, 60_000)) {
    void reportShield(request, 'luffy-proxy', { rateLimited: true });
    return new NextResponse('Too many stream requests. Try again shortly.', { status: 429 });
  }
  const params = request.nextUrl.searchParams;
  const target = await isSafePublicUrl(rawTarget);
  if (!target) {
    if (probe === 'private-target') {
      void reportShield(request, 'luffy-proxy', { probe: 'private-target' });
    } else if (rawTarget) {
      void reportShield(request, 'luffy-proxy', { probe: 'rejected-target' });
    }
    return new NextResponse('Invalid upstream URL', { status: 400 });
  }
  const referer = params.get('referer') || DEFAULT_REFERER;
  const origin = params.get('origin') || DEFAULT_ORIGIN;
  try {
    const upstream = await fetchPublicTarget(target, {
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
    const looksLikePlaylist = /mpegurl/i.test(contentType)
      || /\.m3u8(?:$|\?)/i.test(target.pathname)
      // Some CDNs (cinejoy/nebula) serve variant playlists as
      // playlist.jpg with an image/* content type; segment lines are
      // relative, so they must still be rewritten through the proxy.
      || /(?:^|\/)playlist\.(?:jpe?g|png|webp|txt)(?:$|\?)/i.test(target.pathname);
    const corsOrigin = allowedCorsOrigin(request);
    const headers = new Headers({
      ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin, Vary: 'Origin' } : { Vary: 'Origin' }),
      'Cache-Control': 'no-store',
      'Content-Type': contentType || (looksLikePlaylist ? 'application/vnd.apple.mpegurl' : 'application/octet-stream'),
    });
    for (const name of ['accept-ranges', 'content-range', 'content-length']) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    if (looksLikePlaylist && upstream.ok) {
      const publicOrigin = (request.headers.get('host') || '').includes('.sbs')
        ? 'https://lightspeed.moovie.sbs'
        : 'https://lightspeed.moovie.fun';
      const rawBody = await upstream.text();
      if (rawBody.trimStart().startsWith('#EXTM3U')) {
        const body = rewritePlaylist(rawBody, target.toString(), referer, origin, publicOrigin);
        headers.delete('content-length');
        headers.delete('content-range');
        headers.delete('accept-ranges');
        headers.set('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        return new NextResponse(body, { status: 200, headers });
      }
      // Not actually a playlist (e.g. a real image): stream as-is.
      return new NextResponse(rawBody, { status: upstream.status, headers });
    }
    return new NextResponse(upstream.body, { status: upstream.status, headers });
  } catch {
    const corsOrigin = allowedCorsOrigin(request);
    return new NextResponse('Upstream stream unavailable', { status: 502, headers: corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin, Vary: 'Origin' } : { Vary: 'Origin' } });
  }
}

export function OPTIONS(request: NextRequest) {
  const corsOrigin = allowedCorsOrigin(request);
  return new NextResponse(null, { status: 204, headers: { ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin } : {}), Vary: 'Origin', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Range, Content-Type' } });
}
