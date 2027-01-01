import { NextRequest, NextResponse } from 'next/server';
import { isRateLimited } from '@/lib/serverRateLimit';
import { shieldGuard, reportShield, allowedCorsOrigin } from '@/lib/shield';

const RESOLVER = 'https://scrapper.rivestream.app/api/provider';
const REQUEST_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  Referer: 'https://www.rivestream.app/',
  Origin: 'https://www.rivestream.app',
  Accept: 'application/json, text/plain, */*',
};

function getWrappedSource(raw: string): { url: string; referer: string; origin: string } {
  let url = raw;
  let referer = REQUEST_HEADERS.Referer;
  let origin = REQUEST_HEADERS.Origin;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let parsed: URL;
    try { parsed = new URL(url); } catch { break; }
    if (!/\/m3u8$/i.test(parsed.pathname) || !parsed.searchParams.has('url')) break;
    const nested = parsed.searchParams.get('url');
    const headersValue = parsed.searchParams.get('headers');
    if (headersValue) {
      try {
        const headers = JSON.parse(headersValue) as Record<string, unknown>;
        const getHeader = (name: string) => Object.entries(headers).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
        if (typeof getHeader('Referer') === 'string') referer = getHeader('Referer') as string;
        if (typeof getHeader('Origin') === 'string') origin = getHeader('Origin') as string;
      } catch { /* Keep the provider defaults for malformed header metadata. */ }
    }
    if (!nested) break;
    url = nested;
  }
  return { url, referer, origin };
}

function proxiedUrl(url: string, referer: string, origin: string, publicOrigin: string): string {
  const proxy = new URL('/proxy', publicOrigin);
  proxy.searchParams.set('url', url);
  proxy.searchParams.set('referer', referer);
  proxy.searchParams.set('origin', origin);
  proxy.searchParams.set('hls', '1');
  return proxy.toString();
}

function corsHeaders(request: NextRequest): Record<string, string> {
  const origin = allowedCorsOrigin(request);
  return origin
    ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' }
    : { Vary: 'Origin' };
}

function json(request: NextRequest, data: unknown, status = 200, headers?: HeadersInit) {
  return NextResponse.json(data, {
    status,
    headers: { ...corsHeaders(request), 'Cache-Control': 'no-store', ...Object.fromEntries(new Headers(headers).entries()) },
  });
}

export function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: { ...corsHeaders(request), 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Accept, Content-Type' },
  });
}

export async function GET(request: NextRequest) {
  const publicOrigin = (request.headers.get('host') || '').includes('.sbs')
    ? 'https://lightspeed.moovie.sbs'
    : 'https://lightspeed.moovie.fun';
  const params = request.nextUrl.searchParams;
  const id = params.get('id')?.trim() || '';
  const type = params.get('type') === 'tv' ? 'tv' : 'movie';
  const season = params.get('season') || '1';
  const episode = params.get('episode') || '1';
  const blocked = await shieldGuard(request, 'luffy-resolve', { tmdbId: /^\d+$/.test(id) ? id : undefined, type });
  if (blocked) return blocked;
  if (isRateLimited(request, 'luffy', 12, 60_000)) {
    void reportShield(request, 'luffy-resolve', { tmdbId: /^\d+$/.test(id) ? id : undefined, type, rateLimited: true });
    return json(request, { success: false, error: 'Too many resolver requests. Try again shortly.' }, 429);
  }
  if (!/^\d+$/.test(id) || (type === 'tv' && (!/^\d+$/.test(season) || !/^\d+$/.test(episode)))) {
    return json(request, { success: false, error: 'Invalid title or episode.' }, 400);
  }
  // Provider failover: citadel (primary) intermittently returns
  // {data:null} for every title; cinejoy on the same upstream works.
  // Try citadel first, fall back to cinejoy on empty/error.
  const fetchProvider = async (provider: string) => {
    const upstream = new URL(RESOLVER);
    upstream.searchParams.set('provider', provider);
    upstream.searchParams.set('id', id);
    if (type === 'tv') {
      upstream.searchParams.set('season', season);
      upstream.searchParams.set('episode', episode);
    }
    upstream.searchParams.set('cb', String(Date.now()));
    const response = await fetch(upstream, { headers: REQUEST_HEADERS, cache: 'no-store', signal: AbortSignal.timeout(4500) });
    if (!response.ok) return null;
    const payload = await response.json().catch(() => null);
    return (payload?.data?.data ?? payload?.data ?? null) as { sources?: unknown; captions?: unknown } | null;
  };
  try {
    let resolverData = await fetchProvider('citadel').catch(() => null);
    let sources = resolverData?.sources;
    if (!Array.isArray(sources) || sources.length === 0) {
      resolverData = await fetchProvider('cinejoy').catch(() => null);
      sources = resolverData?.sources;
    }
    if (!Array.isArray(sources) || sources.length === 0) return json(request, { success: false });
    const selected = sources[0];
    if (typeof selected?.url !== 'string') return json(request, { success: false });
    const context = getWrappedSource(selected.url);
    const captions = Array.isArray(resolverData?.captions) ? resolverData.captions : [];
    const subtitles = captions.filter((caption: any) => typeof caption?.file === 'string').map((caption: any, index: number) => ({
      label: String(caption.label || caption.language || 'English'),
      lang: String(caption.language || 'en').toLowerCase().slice(0, 2),
      url: proxiedUrl(caption.file, context.referer, context.origin, publicOrigin),
      default: index === 0,
    }));
    return json(request, {
      success: true,
      mode: 'hls',
      streamUrl: proxiedUrl(context.url, context.referer, context.origin, publicOrigin),
      quality: selected.quality || 'auto',
      subtitles,
    });
  } catch {
    return json(request, { success: false, error: 'Citadel resolver timed out or is unavailable.' }, 502);
  }
}
