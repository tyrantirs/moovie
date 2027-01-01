import { NextRequest, NextResponse } from 'next/server';
import { isRateLimited } from '@/lib/serverRateLimit';
import { shieldGuard, reportShield } from '@/lib/shield';
import { resolveAnimeMapping, type AnimeMapping } from '@/lib/anime/mapping';
import type { AnimeResolveInput, AnimeResolver } from '@/lib/anime/servers/types';
import { resolveMegaPlay } from '@/lib/anime/servers/megaplay';
import { resolveKaa } from '@/lib/anime/servers/kaa';
import { resolveReAnime } from '@/lib/anime/servers/reanime';
import { resolveNetMirror } from '@/lib/anime/servers/netmirror';
import { resolveWhereWatch } from '@/lib/anime/servers/wherewatch';
import { resolveDramaHq } from '@/lib/anime/servers/dramahq';
import { signProxyUrl } from '@/lib/anime/proxySign';

// Direct servers (Pokemon-god names):
//   rayquaza = MegaPlay (MAL page -> AES-decrypted sources)
//   dialga   = KickAssAnime (krussdomi dual-audio master)
//   palkia   = ReAnime/FlixCloud (WASM-unwrapped, XOR-obfuscated playlists)
// All return a master playlist proxied through /api/stream/proxy with
// the provider's Referer/Origin attached server-side.

export const dynamic = 'force-dynamic';

const SERVERS: Record<string, { label: string; resolve: AnimeResolver; needsMapping: boolean; direct?: boolean }> = {
  rayquaza: { label: 'Rayquaza', resolve: (input, mapping, signal) => resolveMegaPlay(input, mapping, signal), needsMapping: true },
  dialga: { label: 'Dialga', resolve: (input, mapping, signal) => resolveKaa(input, mapping, signal), needsMapping: false },
  palkia: { label: 'Palkia', resolve: (input, mapping, signal) => resolveReAnime(input, mapping, signal), needsMapping: true },
  // Zekrom (NetMirror): browser-direct — the signed CDN MP4 is handed
  // to the player as-is instead of proxied through our VPS, because
  // NetMirror's media CDN throttles our server IP (aggregate proxy
  // traffic) while viewers' own IPs are unaffected.
  zekrom: { label: 'Zekrom', resolve: (input, mapping, signal) => resolveNetMirror(input, mapping, signal), needsMapping: false, direct: true },
  reshiram: { label: 'Reshiram', resolve: (input, mapping, signal) => resolveWhereWatch(input, mapping, signal), needsMapping: false },
  kyurem: { label: 'Kyurem', resolve: (input, mapping, signal) => resolveDramaHq(input, mapping, signal), needsMapping: false },
};

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tmdbId = params.get('tmdbId')?.trim() || '';
  const title = params.get('title')?.trim() || '';
  const type = params.get('type') === 'movie' ? 'movie' : 'tv';
  const season = Math.max(1, Number(params.get('season') || 1) || 1);
  const episode = Math.max(1, Number(params.get('episode') || 1) || 1);
  const absolute = Math.max(episode, Number(params.get('absolute') || episode) || episode);
  const audio = params.get('audio') === 'dub' ? 'dub' : 'sub';
  const variant = params.get('variant')?.trim() || undefined;
  const serverKey = (params.get('server') || 'rayquaza').toLowerCase();
  const server = SERVERS[serverKey];

  const blocked = await shieldGuard(request, 'anime-resolve', {
    tmdbId: /^\d+$/.test(tmdbId) ? tmdbId : undefined,
    type,
  });
  if (blocked) return blocked;
  if (isRateLimited(request, 'anime-resolve', 30, 60_000)) {
    void reportShield(request, 'anime-resolve', { tmdbId: /^\d+$/.test(tmdbId) ? tmdbId : undefined, type, rateLimited: true });
    return NextResponse.json({ success: false, error: 'Too many resolver requests. Try again shortly.' }, { status: 429 });
  }
  if (!server) {
    return NextResponse.json({ success: false, error: 'Unknown anime server.' }, { status: 400 });
  }
  if (!/^\d+$/.test(tmdbId) && !title) {
    return NextResponse.json({ success: false, error: 'Missing tmdbId or title.' }, { status: 400 });
  }

  const deadline = new AbortController();
  const deadlineTimer = setTimeout(() => deadline.abort(), 20_000);
  try {
    let mapping: AnimeMapping | null = null;
    try {
      mapping = await resolveAnimeMapping({ tmdbId, title, type, season, episode });
    } catch {
      mapping = null;
    }
    if (server.needsMapping) {
      if (!mapping) {
        return NextResponse.json(
          { success: false, error: `${server.label} could not map this title on AniList. Try another server.` },
          { status: 502 },
        );
      }
    }

    const input: AnimeResolveInput = {
      tmdbId,
      title,
      type,
      season,
      episode,
      absoluteEpisode: absolute,
      audio,
      ...(variant ? { variantId: variant } : {}),
    };
    const result = await server.resolve(input, mapping as AnimeMapping, deadline.signal);
    const streamUrl = server.direct
      ? result.masterUrl
      : signProxyUrl(result.masterUrl, result.referer, result.origin, 1800, result.xorPlaylistKey);
    return NextResponse.json({
      success: true,
      mode: server.direct ? 'direct' : 'hls',
      server: serverKey,
      serverLabel: server.label,
      streamUrl,
      quality: result.quality,
      subtitles: result.subtitles.map((track) => ({
        ...track,
        url: server.direct ? track.url : signProxyUrl(track.url, result.referer, result.origin),
      })),
      hasDub: result.hasDub,
      audioType: result.audioType,
      audioOptions: result.audioOptions,
      audioVariantId: result.audioVariantId,
      audioLanguage: result.audioLanguage,
      intro: result.intro ?? null,
      outro: result.outro ?? null,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Anime resolver failed.';
    return NextResponse.json({ success: false, error: message }, { status: 502 });
  } finally {
    clearTimeout(deadlineTimer);
  }
}
