import type { AnimeResolveInput, AnimeResolveResult } from './types';
import { ANIME_UA } from './types';
import type { AnimeMapping } from '@/lib/anime/mapping';

// Reshiram (WhereWatch / Collaps embed): the wherewatch.cc hub lists
// Russian/universal embed players per title; its COLLAPS entry is a
// plain ortified.ws embed page keyed by IMDb id which embeds signed
// CDN HLS/MP4 stream URLs directly in the HTML. We resolve the IMDb
// id from TMDB, fetch the embed page, extract the stream URL, and
// hand it to the standard signed proxy like other direct servers.

const ORTIFIED_EMBED = 'https://api.ortified.ws/embed/imdb';

function timeoutSignal(signal: AbortSignal, ms: number): AbortSignal {
  return AbortSignal.any([signal, AbortSignal.timeout(ms)]);
}

async function fetchImdbId(
  type: 'movie' | 'tv',
  tmdbId: string,
  signal: AbortSignal,
): Promise<string> {
  if (!/^\d+$/.test(tmdbId)) return '';
  const apiKey = process.env.NEXT_PUBLIC_API_KEY || 'dfa4c2c7c1de1005adee824dc5593672';
  try {
    const res = await fetch(
      `https://api.themoviedb.org/3/${type}/${tmdbId}/external_ids?api_key=${apiKey}`,
      { headers: { 'User-Agent': ANIME_UA, Accept: 'application/json' }, signal: timeoutSignal(signal, 8000) },
    );
    if (!res.ok) return '';
    const data = await res.json().catch(() => null) as { imdb_id?: string } | null;
    return typeof data?.imdb_id === 'string' ? data.imdb_id : '';
  } catch {
    return '';
  }
}

function extractStreams(html: string): string[] {
  const found = [...html.matchAll(/https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4|webm|mov)(?:\?[^\s"'<>]*)?/gi)].map((m) => m[0]);
  const seen = new Set<string>();
  const streams: string[] = [];
  for (const candidate of found) {
    try {
      const url = new URL(candidate);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') continue;
      if (!/\.(m3u8|mp4|webm|mov)$/i.test(url.pathname)) continue;
      if (seen.has(candidate)) continue;
      seen.add(candidate);
      streams.push(candidate);
    } catch {
      // skip malformed candidate
    }
  }
  // Masters (.m3u8) first so the player gets adaptive quality.
  return streams.sort((a, b) => {
    const aHls = /\.m3u8(?:\?|$)/i.test(a) ? 0 : 1;
    const bHls = /\.m3u8(?:\?|$)/i.test(b) ? 0 : 1;
    return aHls - bHls;
  });
}

export async function resolveWhereWatch(
  input: AnimeResolveInput,
  _mapping: AnimeMapping | null,
  signal: AbortSignal,
): Promise<AnimeResolveResult> {
  void _mapping;
  const type = input.type === 'tv' ? 'tv' : 'movie';
  const imdbId = await fetchImdbId(type, input.tmdbId, signal);
  if (!imdbId) throw new Error('No stream found for this title on this server.');

  const season = Math.max(1, input.season || 1);
  const episode = Math.max(1, input.episode || 1);
  const embedUrl = type === 'tv'
    ? `${ORTIFIED_EMBED}/${encodeURIComponent(imdbId)}?season=${season}&episode=${episode}`
    : `${ORTIFIED_EMBED}/${encodeURIComponent(imdbId)}`;

  const res = await fetch(embedUrl, {
    headers: {
      'User-Agent': ANIME_UA,
      Referer: `https://wherewatch.cc/watch/${type}/${input.tmdbId}`,
      Accept: 'text/html,*/*',
    },
    signal: timeoutSignal(signal, 15000),
  }).catch(() => null);
  if (!res || !res.ok) throw new Error('No stream found for this title on this server.');
  const html = await res.text().catch(() => '');
  const streams = extractStreams(html);
  const streamUrl = streams[0];
  if (!streamUrl) throw new Error('No stream found for this title on this server.');

  return {
    masterUrl: streamUrl,
    // Signed CDN links play without any referer (a spoofed one gets
    // rate-limited by the CDN).
    referer: '',
    origin: '',
    quality: 'Auto',
    subtitles: [],
    hasDub: false,
    audioType: input.audio,
  };
}
