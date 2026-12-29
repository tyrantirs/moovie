import type { AnimeMapping } from '@/lib/anime/mapping';

export interface AnimeResolveInput {
  tmdbId: string;
  title: string;
  type: 'tv' | 'movie';
  season: number;
  episode: number;
  absoluteEpisode: number;
  audio: 'sub' | 'dub';
  /** Explicit catalogue variant id (NetMirror language editions). */
  variantId?: string;
}

export interface AnimeSubtitleTrack {
  label: string;
  lang: string;
  url: string;
  format?: string;
  default?: boolean;
}

export interface AnimeResolveResult {
  /** Upstream master playlist URL (unproxied; the route signs/proxies it). */
  masterUrl: string;
  referer: string;
  origin: string;
  quality: string;
  subtitles: AnimeSubtitleTrack[];
  hasDub: boolean;
  audioType: 'sub' | 'dub';
  /** Base64 32-byte repeating XOR key for obfuscated playlists (Palkia). */
  xorPlaylistKey?: string;
  /** Selectable audio-language variants (NetMirror multi-audio catalogue). */
  audioOptions?: Array<{ label: string; variantId: string }>;
  audioVariantId?: string;
  audioLanguage?: string;
  intro?: { start: number; end: number } | null;
  outro?: { start: number; end: number } | null;
}

export type AnimeResolver = (input: AnimeResolveInput, mapping: AnimeMapping, signal: AbortSignal) => Promise<AnimeResolveResult>;

export const ANIME_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

export function uniqueNumbers(values: number[]): number[] {
  return [...new Set(values.filter((n) => Number.isFinite(n) && n > 0))];
}
