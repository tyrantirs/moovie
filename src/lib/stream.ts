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
  { name: 'Vidora', urlTemplate: 'https://vidora.ac/movie/{tmdbId}' },
  { name: 'Vidy', urlTemplate: 'https://www.vidy.st/movie/{tmdbId}?color=ff5a1f&autoplay=true' },
  { name: 'VidEasy', urlTemplate: 'https://player.videasy.net/movie/{tmdbId}?color=#4eb5ff' },
  { name: 'Cinemaos', urlTemplate: 'https://cinemaos.tech/player/{tmdbId}' },
  { name: 'VidSrc RU', urlTemplate: 'https://vidsrc-embed.ru/embed/movie/{tmdbId}' },
  { name: 'VidSrc SU', urlTemplate: 'https://vidsrc-embed.su/embed/movie/{tmdbId}' },
  { name: 'VidSrcMe', urlTemplate: 'https://vidsrcme.su/embed/movie/{tmdbId}' },
  { name: 'MultiEmbed', urlTemplate: 'https://multiembed.mov/?video_id={tmdbId}&tmdb=1' },
  { name: 'Rive', urlTemplate: 'https://www.rivestream.app/embed?type=movie&id={tmdbId}' },
  { name: 'VidLink', urlTemplate: 'https://vidlink.pro/movie/{tmdbId}' },
  { name: 'Vidrift', urlTemplate: 'https://embed.vidrift.net/embed/movie/{tmdbId}' },
  { name: 'VidFast', urlTemplate: 'https://vidfast.pro/movie/{tmdbId}' },
  { name: '111Movies', urlTemplate: 'https://player.vidlove.cc/embed/movie/{tmdbId}' },
  { name: 'CineSrc', urlTemplate: 'https://cinesrc.st/embed/movie/{tmdbId}?color=%23ff5a1f' },
  { name: 'Vidcore', urlTemplate: 'https://vidcore.io/movie/{tmdbId}?autoPlay=true&theme=ff5a1f' },
  { name: 'Moovie Server', urlTemplate: 'moovie://movie/{tmdbId}' },
];

export const tvServers: Server[] = [
  { name: 'Vidora', urlTemplate: 'https://vidora.ac/tv/{externalId}/{season}/{episode}' },
  { name: 'Vidy', urlTemplate: 'https://www.vidy.st/tv/{externalId}/{season}/{episode}?color=ff5a1f&autoplay=true&nextEpisode=true&episodeSelector=true&autoplayNextEpisode=true' },
  { name: 'VidEasy', urlTemplate: 'https://player.videasy.net/tv/{externalId}/{season}/{episode}?color=#4eb5ff&nextEpisode=true&autoplayNextEpisode=true&episodeSelector=true' },
  { name: 'Cinemaos', urlTemplate: 'https://cinemaos.tech/player/{externalId}/{season}/{episode}' },
  { name: 'VidSrc RU', urlTemplate: 'https://vidsrc-embed.ru/embed/tv/{externalId}/{season}/{episode}' },
  { name: 'VidSrc SU', urlTemplate: 'https://vidsrc-embed.su/embed/tv/{externalId}/{season}/{episode}' },
  { name: 'VidSrcMe', urlTemplate: 'https://vidsrcme.su/embed/tv/{externalId}/{season}/{episode}' },
  { name: 'MultiEmbed', urlTemplate: 'https://multiembed.mov/?video_id={externalId}&tmdb=1&s={season}&e={episode}' },
  { name: 'Rive', urlTemplate: 'https://www.rivestream.app/embed?type=tv&id={externalId}&season={season}&episode={episode}' },
  { name: 'Vidlink', urlTemplate: 'https://vidlink.pro/tv/{externalId}/{season}/{episode}' },
  { name: 'Vidrift', urlTemplate: 'https://embed.vidrift.net/embed/tv/{externalId}/{season}/{episode}' },
  { name: 'VidFast', urlTemplate: 'https://vidfast.pro/tv/{externalId}/{season}/{episode}' },
  { name: '111Movies', urlTemplate: 'https://player.vidlove.cc/embed/tv/{externalId}/{season}/{episode}' },
  { name: 'CineSrc', urlTemplate: 'https://cinesrc.st/embed/tv/{externalId}?s={season}&e={episode}&color=%23ff5a1f' },
  { name: 'Vidcore', urlTemplate: 'https://vidcore.io/tv/{externalId}/{season}/{episode}?autoPlay=true&theme=ff5a1f&nextButton=true&autoNext=true' },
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

function buildVumetoSlug(title: string): string {
  return title
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function resolveVumetoStreamUrl(
  mediaId: string | number,
  type: 'movie' | 'tv',
  title?: string,
  year?: string
): Promise<string | null> {
  if (type !== 'movie' || !title || !year) return null;
  const slug = buildVumetoSlug(title);
  if (!slug) return null;
  const manifestUrl = `https://media.vumeto.live/movies/4s/tmdb-${mediaId}-${slug}-${year}/index.m3u8`;
  try {
    const res = await fetch(manifestUrl, { method: 'HEAD' });
    return res.ok ? manifestUrl : null;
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
    return resolveVumetoStreamUrl(mediaId, type, title, year);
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
  subtitles?: StreamSubtitleTrack[];
  thumbnail?: string;
  error?: string;
}

export async function fetchPartnerStream(
  mediaId: string | number,
  type: 'movie' | 'tv' | 'anime' = 'movie',
  season = 1,
  episode = 1
): Promise<{ data: PartnerStreamResponse | null; status: number }> {
  const params = new URLSearchParams({
    tmdbId: String(mediaId),
    type,
  });
  if (type === 'tv' || type === 'anime') {
    params.set('season', String(Math.max(1, season)));
    params.set('episode', String(Math.max(1, episode)));
  }

  try {
    const res = await fetch(`/api/watch?${params.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    const json = (await res.json().catch(() => null)) as PartnerStreamResponse | null;
    if (!res.ok || !json?.success || !json.streamUrl) {
      return { data: json, status: res.status };
    }
    return { data: json, status: res.status };
  } catch {
    return { data: null, status: 0 };
  }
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
    const serverName = server.name.toLowerCase();
    if (serverName === 'vidy') {
      const separator = url.includes('?') ? '&' : '?';
      url += `${separator}progress=${timestampSeconds}`;
    } else if (serverName === 'cinesrc') {
      url += `&t=${timestampSeconds}`;
    } else if (serverName === 'vidcore') {
      url += `&startAt=${timestampSeconds}`;
    } else if (serverName.includes('vidlink') || serverName.includes('vidfast')) {
      url += `?startAt=${timestampSeconds}`;
    }
  }

  return url;
}
