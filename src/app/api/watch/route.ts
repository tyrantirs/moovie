import { NextRequest, NextResponse } from 'next/server';
import { normalizeUpstreamCdnUrls } from '@/lib/cdnHosts';
import { isRateLimited } from '@/lib/serverRateLimit';
import { shieldGuard, reportShield } from '@/lib/shield';

const STREAMLY_API_BASE = 'https://streamlyfun.nl/api/partner/stream';
const ALLOWED_TYPES = new Set(['movie', 'tv', 'anime']);
const MAX_CACHE_SECONDS = 3600; // 1 hour max (never longer than expiresIn)

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const streamCache = new Map<string, CacheEntry>();

function proxySubtitleTracks(payload: any) {
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.subtitles)) return payload;
  return {
    ...payload,
    subtitles: payload.subtitles.map((track: any) => {
      if (!track || typeof track !== 'object' || typeof track.url !== 'string') return track;
      const proxy = new URL('/api/watch/subtitle', 'http://local');
      proxy.searchParams.set('url', track.url);
      return { ...track, url: `${proxy.pathname}${proxy.search}` };
    }),
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tmdbId = searchParams.get('tmdbId')?.trim() || '';
  const rawType = (searchParams.get('type') || 'movie').toLowerCase();
  const type = ALLOWED_TYPES.has(rawType) ? rawType : 'movie';
  const blocked = await shieldGuard(request, 'watch', { tmdbId: /^\d+$/.test(tmdbId) ? tmdbId : undefined, type });
  if (blocked) return blocked;
  if (isRateLimited(request, 'watch', 30, 60_000)) {
    void reportShield(request, 'watch', { tmdbId: /^\d+$/.test(tmdbId) ? tmdbId : undefined, type, rateLimited: true });
    return NextResponse.json({ success: false, error: 'Too many stream requests. Try again shortly.' }, { status: 429 });
  }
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
    return NextResponse.json(cached.data, { status: 200 });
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

    const payload = proxySubtitleTracks(normalizeUpstreamCdnUrls(await upstreamRes.json()));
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

    return NextResponse.json(payload, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Unable to reach stream vault.' },
      { status: 502 }
    );
  }
}
