import { NextRequest, NextResponse } from 'next/server';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { isRateLimited } from '@/lib/serverRateLimit';
import { shieldGuard, reportShield, allowedCorsOrigin } from '@/lib/shield';
import { signProxyUrl, verifyProxyParam } from '@/lib/anime/proxySign';

// Signed HLS proxy for anime direct servers (Rayquaza/Dialga/Palkia).
// Upstream CDNs require specific Referer/Origin headers that browsers
// cannot set on <video>/HLS.js requests, so manifests, segments, keys
// and subtitle tracks are all fetched server-side with the signed
// target's headers and rewritten back through this endpoint.

const DEFAULT_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const SIGN_TTL_SECONDS = 1800;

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

function rewritePlaylist(body: string, baseUrl: string, referer: string, origin: string, xorKey?: string): string {
  return body.split(/\r?\n/).map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return line;
    if (trimmed.startsWith('#')) {
      return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
        try { return `URI="${signProxyUrl(new URL(uri, baseUrl).toString(), referer, origin, SIGN_TTL_SECONDS, xorKey)}"`; }
        catch { return `URI="${uri}"`; }
      });
    }
    try { return signProxyUrl(new URL(trimmed, baseUrl).toString(), referer, origin, SIGN_TTL_SECONDS, xorKey); }
    catch { return line; }
  }).join('\n');
}

// Palkia playlists arrive as base64 of repeating-XOR(playlistKey) bytes.
// Decode when the signed target carries a key; return null when the body
// is not an obfuscated playlist so callers can fall back to raw bytes.
function decodeXorPlaylist(text: string, xorKeyB64: string): string | null {
  try {
    const key = Buffer.from(xorKeyB64, 'base64');
    if (!key.length) return null;
    const cipher = Buffer.from(text.trim(), 'base64');
    const plain = Buffer.alloc(cipher.length);
    for (let i = 0; i < cipher.length; i += 1) plain[i] = cipher[i] ^ key[i % key.length];
    const decoded = plain.toString('utf8');
    return decoded.startsWith('#EXTM3U') ? decoded : null;
  } catch {
    return null;
  }
}

function rewriteVtt(body: string, baseUrl: string, referer: string, origin: string): string {
  return body.split(/\r?\n/).map((line) => {
    const trimmed = line.trim();
    if (!/^https?:\/\//i.test(trimmed)) return line;
    try { return signProxyUrl(new URL(trimmed, baseUrl).toString(), referer, origin, SIGN_TTL_SECONDS); }
    catch { return line; }
  }).join('\n');
}

export async function GET(request: NextRequest) {
  const rawTarget = request.nextUrl.searchParams.get('d') || '';
  const signed = verifyProxyParam(rawTarget);
  const blocked = await shieldGuard(request, 'stream-proxy');
  if (blocked) return blocked;
  if (isRateLimited(request, 'stream-proxy', 3000, 60_000)) {
    void reportShield(request, 'stream-proxy', { rateLimited: true });
    return new NextResponse('Too many stream requests. Try again shortly.', { status: 429 });
  }
  if (!signed) {
    return new NextResponse('Invalid signed stream URL', { status: 400 });
  }
  const target = await isSafePublicUrl(signed.url);
  if (!target) {
    void reportShield(request, 'stream-proxy', { probe: 'rejected-target' });
    return new NextResponse('Invalid upstream URL', { status: 400 });
  }
  try {
    const upstream = await fetchPublicTarget(target, {
      headers: {
        'User-Agent': DEFAULT_UA,
        ...(signed.referer ? { Referer: signed.referer } : {}),
        ...(signed.origin ? { Origin: signed.origin } : {}),
        Accept: '*/*',
        ...(request.headers.get('range') ? { Range: request.headers.get('range')! } : {}),
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });
    const contentType = upstream.headers.get('content-type') || '';
    const looksLikePlaylist = /mpegurl/i.test(contentType) || /\.m3u8(?:$|\?)/i.test(target.pathname);
    const looksLikeVtt = /vtt/i.test(contentType) || /\.vtt(?:$|\?)/i.test(target.pathname);
    const corsOrigin = allowedCorsOrigin(request);
    const headers = new Headers({
      ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin, Vary: 'Origin' } : { Vary: 'Origin' }),
      'Cache-Control': looksLikePlaylist || looksLikeVtt ? 'no-store' : 'private, max-age=300',
      'Content-Type': contentType || (looksLikePlaylist ? 'application/vnd.apple.mpegurl' : looksLikeVtt ? 'text/vtt; charset=utf-8' : 'application/octet-stream'),
    });
    for (const name of ['accept-ranges', 'content-range', 'content-length']) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    if (upstream.ok && looksLikePlaylist) {
      const rawBody = await upstream.text();
      let playlistBody = rawBody;
      if (signed.xorKey && !rawBody.trimStart().startsWith('#EXTM3U')) {
        playlistBody = decodeXorPlaylist(rawBody, signed.xorKey) ?? rawBody;
      }
      if (playlistBody.trimStart().startsWith('#EXTM3U')) {
        const body = rewritePlaylist(playlistBody, target.toString(), signed.referer, signed.origin, signed.xorKey || undefined);
        // Rewritten body has a new length — drop range headers/status of
        // the upstream partial response or browsers log
        // ERR_CONTENT_LENGTH_MISMATCH on 206 responses.
        headers.delete('content-length');
        headers.delete('content-range');
        headers.delete('accept-ranges');
        headers.set('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        return new NextResponse(body, { status: 200, headers });
      }
      headers.delete('content-length');
      headers.delete('content-range');
      headers.delete('accept-ranges');
      return new NextResponse(playlistBody, { status: 200, headers });
    }
    if (upstream.ok && looksLikeVtt) {
      const body = rewriteVtt(await upstream.text(), target.toString(), signed.referer, signed.origin);
      headers.delete('content-length');
      headers.delete('content-range');
      headers.delete('accept-ranges');
      headers.set('Content-Type', 'text/vtt; charset=utf-8');
      return new NextResponse(body, { status: 200, headers });
    }
    if (upstream.status === 429 || upstream.status === 503) {
      headers.set('Retry-After', upstream.headers.get('retry-after') || '10');
    }
    return new NextResponse(upstream.body, { status: upstream.status, headers });
  } catch {
    const corsOrigin = allowedCorsOrigin(request);
    return new NextResponse('Upstream stream unavailable', { status: 502, headers: { ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin } : {}), Vary: 'Origin', 'Retry-After': '5' } });
  }
}

export function OPTIONS(request: NextRequest) {
  const corsOrigin = allowedCorsOrigin(request);
  return new NextResponse(null, {
    status: 204,
    headers: {
      ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin } : {}),
      Vary: 'Origin',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Range, Content-Type',
    },
  });
}
