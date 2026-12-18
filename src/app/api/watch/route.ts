import { NextRequest, NextResponse } from 'next/server';

const STREAMLY_API_BASE = 'https://streamlyfun.nl/api/partner/stream';
const ALLOWED_TYPES = new Set(['movie', 'tv', 'anime']);
const MAX_CACHE_SECONDS = 3600; // 1 hour max (never longer than expiresIn)

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const CDN_HOSTS = new Set(['streamly-vault.b-cdn.net', 'streamly-titan.b-cdn.net']);
const streamCache = new Map<string, CacheEntry>();

function toProxyUrl(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') return value;
    if (!CDN_HOSTS.has(parsed.hostname.toLowerCase())) return value;
    return `/api/arceus/proxy?url=${encodeURIComponent(value)}`;
  } catch {
    return value;
  }
}

function toClientPayload(payload: any): any {
  if (!payload || typeof payload !== 'object') return payload;
  const next = { ...payload };
  if (typeof next.streamUrl === 'string') next.streamUrl = toProxyUrl(next.streamUrl);
  if (typeof next.thumbnail === 'string') next.thumbnail = toProxyUrl(next.thumbnail);
  if (Array.isArray(next.qualitySources)) {
    next.qualitySources = next.qualitySources.map((source: any) =>
      source && typeof source.streamUrl === 'string'
        ? { ...source, streamUrl: toProxyUrl(source.streamUrl) }
        : source
    );
  }
  if (Array.isArray(next.subtitles)) {
    next.subtitles = next.subtitles.map((subtitle: any) =>
      subtitle && typeof subtitle.url === 'string'
        ? { ...subtitle, url: toProxyUrl(subtitle.url) }
        : subtitle
    );
  }
  return next;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tmdbId = searchParams.get('tmdbId')?.trim() || '';
  const rawType = (searchParams.get('type') || 'movie').toLowerCase();
  const type = ALLOWED_TYPES.has(rawType) ? rawType : 'movie';
  const season = searchParams.get('season')?.trim() || '1';
  const episode = searchParams.get('episode')?.trim() || '1';

  if (!/^\d+$/.test(tmdbId)) {
    return NextResponse.json(
      { success: false, error: 'Invalid or missing numeric tmdbId.' },
      { status: 400 }
    );
  }

  const partnerKey = process.env.STREAMLY_PARTNER_KEY;
  if (!partnerKey) {
    return NextResponse.json(
      { success: false, error: 'Stream partner key is not configured on the server.' },
      { status: 500 }
    );
  }

  const cacheKey = `${type}:${tmdbId}:${type === 'movie' ? '0:0' : `${season}:${episode}`}`;
  const cached = streamCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return NextResponse.json(toClientPayload(cached.data), { status: 200 });
  }
  if (cached) {
    streamCache.delete(cacheKey);
  }

  const upstreamUrl = new URL(STREAMLY_API_BASE);
  upstreamUrl.searchParams.set('tmdbId', tmdbId);
  upstreamUrl.searchParams.set('type', type);
  if (type === 'tv' || type === 'anime') {
    upstreamUrl.searchParams.set('season', /^\d+$/.test(season) ? season : '1');
    upstreamUrl.searchParams.set('episode', /^\d+$/.test(episode) ? episode : '1');
  }

  try {
    const upstreamRes = await fetch(upstreamUrl.toString(), {
      method: 'GET',
      headers: {
        'x-partner-key': partnerKey,
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (upstreamRes.status === 404) {
      return NextResponse.json(
        { success: false, error: 'Title not found in vault.' },
        { status: 404 }
      );
    }

    if (upstreamRes.status === 429) {
      return NextResponse.json(
        { success: false, error: 'Stream rate limit exceeded. Please try again shortly.' },
        { status: 429 }
      );
    }

    if (upstreamRes.status === 401 || upstreamRes.status === 403) {
      return NextResponse.json(
        { success: false, error: 'Stream partner authentication failed.' },
        { status: upstreamRes.status }
      );
    }

    if (!upstreamRes.ok) {
      return NextResponse.json(
        { success: false, error: `Upstream stream error (${upstreamRes.status}).` },
        { status: 502 }
      );
    }

    const payload = await upstreamRes.json();
    const clientPayload = toClientPayload(payload);
    const expiresIn =
      typeof payload?.expiresIn === 'number' && payload.expiresIn > 0
        ? payload.expiresIn
        : MAX_CACHE_SECONDS;
    const ttlSeconds = Math.min(Math.max(0, expiresIn - 60), MAX_CACHE_SECONDS);

    if (payload?.success && payload?.streamUrl && ttlSeconds > 0) {
      streamCache.set(cacheKey, {
        data: payload,
        expiresAt: Date.now() + ttlSeconds * 1000,
      });
    }

    return NextResponse.json(clientPayload, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Unable to reach stream vault.' },
      { status: 502 }
    );
  }
}
