import { readStorage, writeStorage } from './storage';
import { getEffectiveStreamQuality, isLowDataModeEnabled, type StreamQuality } from './settings';

export interface MovieServer {
  serverIndex: number;
  type: 'movie' | 'tv';
  season: number;
  episode: number;
}

export interface StreamData {
  movieServerMap: Record<string, MovieServer>;
}

export interface Server {
  name: string;
  urlTemplate: string;
}

const STREAM_DATA_KEY = 'streamData';
const defaultStreamData: StreamData = { movieServerMap: {} };

export const movieServers: Server[] = [
  { name: 'Moovie Server', urlTemplate: 'moovie://movie/{tmdbId}' },
];

export const tvServers: Server[] = [
  { name: 'Moovie Server', urlTemplate: 'moovie://tv/{externalId}/{season}/{episode}' },
];

export const MOOVIE_SERVER_NAME = 'Moovie Server';

export function isMoovieServerUrl(url: string | undefined | null): boolean {
  return Boolean(url && url.startsWith('moovie://'));
}

export function getServers(type: 'movie' | 'tv' = 'movie'): Server[] {
  return type === 'movie' ? movieServers : tvServers;
}

export function getPreferredStreamData(
  mediaId: number | string,
  _type: 'movie' | 'tv' = 'movie'
): MovieServer | null {
  const id = String(mediaId);
  if (!id) return null;
  const data = readStorage<StreamData>(STREAM_DATA_KEY, defaultStreamData);
  return data.movieServerMap[id] || null;
}

export function savePreferredServer(
  mediaId: string | number,
  serverIndex: number,
  type: 'movie' | 'tv' = 'movie'
): void {
  const servers = getServers(type);
  if (serverIndex < 0 || serverIndex >= servers.length) return;
  const id = String(mediaId);
  const data = readStorage<StreamData>(STREAM_DATA_KEY, defaultStreamData);
  data.movieServerMap[id] = {
    serverIndex,
    type,
    season: type === 'tv' ? data.movieServerMap[id]?.season || 1 : 0,
    episode: type === 'tv' ? data.movieServerMap[id]?.episode || 1 : 0,
  };
  writeStorage(STREAM_DATA_KEY, data);
}

export function saveLastWatchedMetaData(
  mediaId: string | number,
  type: 'movie' | 'tv',
  meta: { season: number; episode: number }
): void {
  if (type === 'tv' && (meta.season < 1 || meta.episode < 1)) return;
  const id = String(mediaId);
  const data = readStorage<StreamData>(STREAM_DATA_KEY, defaultStreamData);
  data.movieServerMap[id] = {
    serverIndex: data.movieServerMap[id]?.serverIndex || 0,
    type,
    season: meta.season,
    episode: meta.episode,
  };
  writeStorage(STREAM_DATA_KEY, data);
}

export function getLastWatchedMetaData(mediaId: string | number): MovieServer | null {
  const id = String(mediaId);
  const data = readStorage<StreamData>(STREAM_DATA_KEY, defaultStreamData);
  return data.movieServerMap[id] || null;
}

export interface DedicatedStreamTrack {
  quality: Exclude<StreamQuality, 'auto'>;
  url: string;
}

export interface DedicatedStreamRequest {
  mediaId: string;
  type: 'movie' | 'tv';
  season: number;
  episode: number;
  quality: StreamQuality;
  lowDataMode: boolean;
  title?: string;
  year?: string;
}

export type DedicatedStreamResolver = (
  req: DedicatedStreamRequest
) => Promise<DedicatedStreamTrack[] | null>;

let dedicatedResolver: DedicatedStreamResolver | null = null;

/**
 * Plug-and-play hook for dedicated VPS streams.
 * Register a resolver that returns quality-labeled stream URLs (e.g. HLS/MP4);
 * when Low Data Mode is active, the lowest-quality track is picked automatically.
 */
export function registerDedicatedStreamResolver(resolver: DedicatedStreamResolver | null): void {
  dedicatedResolver = resolver;
}

async function resolveVumetoStreamUrl(
  mediaId: string | number,
  type: 'movie' | 'tv',
  season: number,
  episode: number
): Promise<string | null> {
  try {
    const params = new URLSearchParams({ tmdbId: String(mediaId), type, season: String(season), episode: String(episode) });
    const res = await fetch(`/api/vumeto?${params}`, { cache: 'no-store' });
    const data = await res.json().catch(() => null);
    return res.ok && data?.success && typeof data.streamUrl === 'string' ? data.streamUrl : null;
  } catch {
    return null;
  }
}

export async function resolveDedicatedStreamUrl(
  mediaId: string | number,
  type: 'movie' | 'tv' = 'movie',
  season = 1,
  episode = 1,
  title?: string,
  year?: string
): Promise<string | null> {
  if (!dedicatedResolver) {
    return resolveVumetoStreamUrl(mediaId, type, season, episode);
  }
  const lowDataMode = isLowDataModeEnabled();
  const quality = getEffectiveStreamQuality();
  const tracks = await dedicatedResolver({
    mediaId: String(mediaId),
    type,
    season,
    episode,
    quality,
    lowDataMode,
    title,
    year,
  });
  if (!tracks?.length) return null;

  const order: Array<Exclude<StreamQuality, 'auto'>> = ['360p', '480p', '720p', '1080p'];
  const sorted = [...tracks].sort(
    (a, b) => order.indexOf(a.quality) - order.indexOf(b.quality)
  );
  if (lowDataMode) return sorted[0].url;
  const exact = sorted.find((t) => t.quality === quality);
  return exact ? exact.url : sorted[sorted.length - 1].url;
}

export interface StreamSubtitleTrack {
  label: string;
  lang: string;
  url: string;
  default?: boolean;
}

export interface StreamQualitySource {
  height: number;
  label: string;
  streamUrl: string;
  quality: string;
}

export interface PartnerStreamResponse {
  success: boolean;
  mode?: 'hls' | string;
  expiresIn?: number;
  streamUrl?: string;
  quality?: string;
  qualitySources?: StreamQualitySource[];
  audioLanguage?: string;
  hasDub?: boolean;
  audioType?: string;
  audioOptions?: Array<{ label: string; variantId: string }>;
  audioVariantId?: string;
  intro?: { start: number; end: number } | null;
  outro?: { start: number; end: number } | null;
  subtitles?: StreamSubtitleTrack[];
  thumbnail?: string;
  error?: string;
}

type PartnerStreamResult = { data: PartnerStreamResponse | null; status: number };

interface PartnerStreamCacheEntry {
  expiresAt: number;
  promise: Promise<PartnerStreamResult>;
}

const PARTNER_STREAM_CACHE_MS = 30_000;
const partnerStreamCache = new Map<string, PartnerStreamCacheEntry>();
const prefetchedMasterUrls = new Set<string>();

function partnerStreamCacheKey(
  mediaId: string | number,
  type: 'movie' | 'tv' | 'anime',
  season: number,
  episode: number
): string {
  const suffix = type === 'movie' ? '0:0' : `${Math.max(1, season)}:${Math.max(1, episode)}`;
  return `${type}:${mediaId}:${suffix}`;
}

/**
 * Warm the stream API while the user is still on a detail page. The player
 * reuses the same in-flight/completed request, hiding the partner lookup.
 */
export function prefetchPartnerStream(
  mediaId: string | number,
  type: 'movie' | 'tv' | 'anime' = 'movie',
  season = 1,
  episode = 1
): void {
  void fetchPartnerStream(mediaId, type, season, episode)
    .then((result) => {
      const streamUrl = result.data?.streamUrl;
      if (!streamUrl || typeof window === 'undefined') return;
      if (prefetchedMasterUrls.has(streamUrl)) return;
      prefetchedMasterUrls.add(streamUrl);
      // Warm the browser/CDN cache for the master playlist too, so hls.js can
      // start from cache the moment the player mounts.
      void fetch(streamUrl, {
        headers: { Accept: 'application/vnd.apple.mpegurl' },
      }).catch(() => undefined);
    })
    .catch(() => undefined);
}

export async function fetchPartnerStream(
  mediaId: string | number,
  type: 'movie' | 'tv' | 'anime' = 'movie',
  season = 1,
  episode = 1
): Promise<PartnerStreamResult> {
  const cacheKey = partnerStreamCacheKey(mediaId, type, season, episode);
  const cached = partnerStreamCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;

  const params = new URLSearchParams({
    tmdbId: String(mediaId),
    type,
  });
  if (type === 'tv' || type === 'anime') {
    params.set('season', String(Math.max(1, season)));
    params.set('episode', String(Math.max(1, episode)));
  }

  const promise = (async (): Promise<PartnerStreamResult> => {
    try {
      const res = await fetch(`/api/watch?${params.toString()}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      const json = (await res.json().catch(() => null)) as PartnerStreamResponse | null;
      return { data: json, status: res.status };
    } catch {
      return { data: null, status: 0 };
    }
  })();

  const entry = { expiresAt: Date.now() + PARTNER_STREAM_CACHE_MS, promise };
  partnerStreamCache.set(cacheKey, entry);
  void promise.then((result) => {
    // Let retries hit the API again after a failure or a missing title.
    if (!result.data?.success && partnerStreamCache.get(cacheKey) === entry) {
      partnerStreamCache.delete(cacheKey);
    }
  });

  return promise;
}

export async function fetchRayquazaStream(
  mediaId: string | number,
  type: 'movie' | 'tv' = 'movie',
  season = 1,
  episode = 1
): Promise<{ data: PartnerStreamResponse | null; status: number }> {
  const params = new URLSearchParams({ id: String(mediaId), type });
  if (type === 'tv') {
    params.set('season', String(Math.max(1, season)));
    params.set('episode', String(Math.max(1, episode)));
  }
  try {
    const lightspeedOrigin = typeof window !== 'undefined' && window.location.hostname.endsWith('.sbs')
      ? 'https://lightspeed.moovie.sbs'
      : 'https://lightspeed.moovie.fun';
    const response = await fetch(`${lightspeedOrigin}/resolve?${params}`, { cache: 'no-store', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12_000) });
    const data = await response.json().catch(() => null) as PartnerStreamResponse | null;
    return { data, status: response.status };
  } catch {
    return { data: null, status: 0 };
  }
}

export type AnimeServerId = 'rayquaza' | 'dialga' | 'palkia' | 'zekrom' | 'reshiram' | 'kyurem';

/**
 * Direct servers (Rayquaza=MegaPlay, Dialga=KAA, Palkia=ReAnime, Zekrom=NetMirror, Reshiram=WhereWatch/Collaps, Kyurem=DramaHQ).
 * Resolved server-side via /api/anime/resolve; the returned streamUrl is
 * already proxied through /api/stream/proxy with provider headers attached.
 */
const ANIME_STREAM_CACHE_MS = 30_000;
const animeStreamCache = new Map<string, { expiresAt: number; promise: Promise<{ data: PartnerStreamResponse | null; status: number }> }>();

export function fetchAnimeStream(
  server: AnimeServerId,
  params: {
    tmdbId: string | number;
    title: string;
    type: 'movie' | 'tv';
    season: number;
    episode: number;
    absoluteEpisode?: number;
    audio: 'sub' | 'dub';
    variantId?: string;
  },
): Promise<{ data: PartnerStreamResponse | null; status: number }> {
  const cleanTitle = params.title.replace(/\s+S\d+E\d+$/i, '').trim();
  const cacheKey = [server, params.tmdbId, cleanTitle, params.type, params.season, params.episode, params.absoluteEpisode ?? params.episode, params.audio, params.variantId || ''].join('|');
  const cached = animeStreamCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;
  const promise = (async (): Promise<{ data: PartnerStreamResponse | null; status: number }> => {
  try {
    const qs = new URLSearchParams({
      server,
      tmdbId: String(params.tmdbId),
      title: cleanTitle,
      type: params.type,
      season: String(params.season),
      episode: String(params.episode),
      absolute: String(params.absoluteEpisode ?? params.episode),
      audio: params.audio,
      ...(params.variantId ? { variant: params.variantId } : {}),
    });
    const response = await fetch(`/api/anime/resolve?${qs.toString()}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(30_000),
    });
    const data = await response.json().catch(() => null) as PartnerStreamResponse | null;
    return { data, status: response.status };
  } catch {
    return { data: null, status: 0 };
  }
  })();
  if (animeStreamCache.size > 100) animeStreamCache.clear();
  const entry = { expiresAt: Date.now() + ANIME_STREAM_CACHE_MS, promise };
  animeStreamCache.set(cacheKey, entry);
  void promise.then((result) => {
    if (!result.data?.success && animeStreamCache.get(cacheKey) === entry) animeStreamCache.delete(cacheKey);
  });
  return promise;
}

export function buildStreamUrl(
  mediaId: string | number,
  type: 'movie' | 'tv' = 'movie',
  serverIndex: number = 0,
  season: number = 1,
  episode: number = 1,
  timestamp?: number
): string {
  const id = String(mediaId);
  const servers = getServers(type);
  const idx = serverIndex < 0 || serverIndex >= servers.length ? 0 : serverIndex;
  const server = servers[idx] || servers[0];
  const lowDataMode = isLowDataModeEnabled();
  const quality = getEffectiveStreamQuality();

  let url =
    type === 'movie'
      ? server.urlTemplate.replace('{tmdbId}', id)
      : server.urlTemplate
          .replace('{externalId}', id)
          .replace('{season}', String(Math.max(1, season)))
          .replace('{episode}', String(Math.max(1, episode)));

  if (lowDataMode) {
    url = url.replace(/autoPlay=true/gi, 'autoPlay=false').replace(/autoplay=true/gi, 'autoplay=false');
  }

  if (quality !== 'auto') {
    const sep = url.includes('?') ? '&' : '?';
    url += `${sep}quality=${quality}`;
  }

  if (timestamp !== undefined && timestamp > 0) {
    const timestampSeconds = Math.floor(timestamp);
    const separator = url.includes('?') ? '&' : '?';
    url += `${separator}t=${timestampSeconds}`;
  }

  return url;
}

export function buildVidgoldEmbedUrl(
  mediaId: string | number,
  type: 'movie' | 'tv' = 'movie',
  season = 1,
  episode = 1
): string {
  const id = encodeURIComponent(String(mediaId));
  return type === 'movie'
    ? `https://player.vidgold.net/embed/movie/${id}`
    : `https://player.vidgold.net/embed/tv/${id}/${Math.max(1, season)}/${Math.max(1, episode)}`;
}

export function buildVidriftEmbedUrl(
  mediaId: string | number,
  type: 'movie' | 'tv' = 'movie',
  season = 1,
  episode = 1
): string {
  const id = encodeURIComponent(String(mediaId));
  return type === 'movie'
    ? `https://embed.vidrift.net/embed/movie/${id}`
    : `https://embed.vidrift.net/embed/tv/${id}/${Math.max(1, season)}/${Math.max(1, episode)}`;
}

export function buildVidmarioEmbedUrl(
  mediaId: string | number,
  type: 'movie' | 'tv' = 'movie',
  season = 1,
  episode = 1
): string {
  const id = encodeURIComponent(String(mediaId));
  return type === 'movie'
    ? `https://player.vidmario.net/embed/movie/${id}`
    : `https://player.vidmario.net/embed/tv/${id}/${Math.max(1, season)}/${Math.max(1, episode)}`;
}
