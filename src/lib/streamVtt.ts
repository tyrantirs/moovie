import type { StreamSubtitleTrack } from './stream';
import { fetchStoryboardVtt, toCloudflareImageUrl } from './cdn';

/** Languages in display/probe priority order. */
const SUBTITLE_LANGUAGES: Array<{ code: string; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'it', label: 'Italian' },
  { code: 'ru', label: 'Russian' },
  { code: 'ko', label: 'Korean' },
  { code: 'tr', label: 'Turkish' },
  { code: 'th', label: 'Thai' },
  { code: 'id', label: 'Indonesian' },
  { code: 'ms', label: 'Malay' },
  { code: 'ar', label: 'Arabic' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ja', label: 'Japanese' },
  { code: 'zh', label: 'Chinese' },
  { code: 'pl', label: 'Polish' },
  { code: 'nl', label: 'Dutch' },
  { code: 'vi', label: 'Vietnamese' },
  { code: 'uk', label: 'Ukrainian' },
  { code: 'sv', label: 'Swedish' },
  { code: 'no', label: 'Norwegian' },
  { code: 'da', label: 'Danish' },
  { code: 'fi', label: 'Finnish' },
  { code: 'cs', label: 'Czech' },
  { code: 'hu', label: 'Hungarian' },
  { code: 'ro', label: 'Romanian' },
  { code: 'el', label: 'Greek' },
  { code: 'he', label: 'Hebrew' },
  { code: 'bg', label: 'Bulgarian' },
  { code: 'hr', label: 'Croatian' },
  { code: 'sr', label: 'Serbian' },
  { code: 'sk', label: 'Slovak' },
  { code: 'sl', label: 'Slovenian' },
  { code: 'lt', label: 'Lithuanian' },
  { code: 'lv', label: 'Latvian' },
  { code: 'et', label: 'Estonian' },
  { code: 'ca', label: 'Catalan' },
  { code: 'fa', label: 'Persian' },
  { code: 'ur', label: 'Urdu' },
  { code: 'bn', label: 'Bengali' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'kn', label: 'Kannada' },
  { code: 'mr', label: 'Marathi' },
  { code: 'gu', label: 'Gujarati' },
  { code: 'pa', label: 'Punjabi' },
  { code: 'sw', label: 'Swahili' },
  { code: 'tl', label: 'Filipino' },
];

const subtitleLanguageCache = new Map<string, string[]>();
const SUBTITLE_CACHE_PREFIX = 'moovie:subtitles:v1:';

function readSubtitleLanguageCache(key: string): string[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(`${SUBTITLE_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((entry): entry is string => typeof entry === 'string');
  } catch {
    return null;
  }
}

function writeSubtitleLanguageCache(key: string, languages: string[]): void {
  subtitleLanguageCache.set(key, languages);
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      `${SUBTITLE_CACHE_PREFIX}${key}`,
      JSON.stringify(languages)
    );
  } catch {
    // Ignore private-mode or quota errors; the in-memory cache still works.
  }
}

/** Directory URL that contains the HLS playlists and sibling subs/thumbs folders. */
export function getStreamAssetBaseUrl(streamUrl: string): string | null {
  try {
    const url = new URL(streamUrl);
    const lastSlash = url.pathname.lastIndexOf('/');
    if (lastSlash <= 0) return null;
    url.pathname = url.pathname.slice(0, lastSlash);
    url.hash = '';
    url.search = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

/**
 * Unique asset directories for the primary stream and its quality sources.
 * Mirrors (e.g. vault vs titan) can host the storyboard on only one of them.
 */
export function getStreamAssetBaseUrls(
  primaryStreamUrl: string,
  additionalStreamUrls: Array<string | undefined> = []
): string[] {
  const bases: string[] = [];
  const seen = new Set<string>();
  for (const streamUrl of [primaryStreamUrl, ...additionalStreamUrls]) {
    if (!streamUrl) continue;
    const base = getStreamAssetBaseUrl(streamUrl);
    if (!base) continue;
    const key = getCacheKey(base);
    if (seen.has(key)) continue;
    seen.add(key);
    bases.push(base);
  }
  return bases;
}

function getCacheKey(assetBaseUrl: string): string {
  try {
    const url = new URL(assetBaseUrl);
    const cleanPath = url.pathname.replace(/^\/bcdn_token=[^/]*/i, '');
    return `${url.hostname}${cleanPath}`;
  } catch {
    return assetBaseUrl;
  }
}

function makeSubtitleTrack(assetBaseUrl: string, language: { code: string; label: string }): StreamSubtitleTrack {
  return {
    lang: language.code,
    label: language.label,
    url: `${assetBaseUrl}/subs/${language.code}.vtt`,
    default: language.code === 'en',
  };
}

type HeadProbeResult = 'ok' | 'missing' | 'error';

async function headStatus(
  url: string,
  timeoutMs: number,
  signal?: AbortSignal
): Promise<HeadProbeResult> {
  if (signal?.aborted) return 'error';
  const controller = new AbortController();
  const abortProbe = () => controller.abort();
  signal?.addEventListener('abort', abortProbe, { once: true });
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'HEAD',
      cache: 'default',
      signal: controller.signal,
    });
    if (response.ok) return 'ok';
    if (response.status === 404) return 'missing';
    return 'error';
  } catch {
    return 'error';
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', abortProbe);
  }
}

async function subtitleExists(
  assetBaseUrl: string,
  code: string,
  signal?: AbortSignal
): Promise<boolean> {
  const bunnyUrl = `${assetBaseUrl}/subs/${code}.vtt`;
  const cloudflareUrl = toCloudflareImageUrl(bunnyUrl);
  // Probe the cached Cloudflare mirror first. Bunny answers missing files with
  // slow 502 HTML bodies, so only hit it when Cloudflare has an actual error.
  if (cloudflareUrl) {
    const cloudflareResult = await headStatus(cloudflareUrl, 3500, signal);
    if (cloudflareResult === 'ok') return true;
    if (cloudflareResult === 'missing' || signal?.aborted) return false;
  }
  const bunnyResult = await headStatus(bunnyUrl, 4000, signal);
  return bunnyResult === 'ok';
}

function waitForDelay(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0 || signal?.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener('abort', finish);
      resolve();
    };
    const timer = window.setTimeout(finish, ms);
    signal?.addEventListener('abort', finish, { once: true });
  });
}

export interface DiscoverSubtitlesOptions {
  signal?: AbortSignal;
  /** Called as languages are discovered, with the current sorted list. */
  onProgress?: (tracks: StreamSubtitleTrack[]) => void;
  /**
   * Delay before probing the long tail of languages. Keeps startup free of
   * dozens of simultaneous CDN requests while still discovering everything.
   */
  restDelayMs?: number;
}

/**
 * Streamly returns an empty subtitles array even when the CDN hosts subtitle
 * VTT files. Probe the sibling subs/ directory and report tracks as they load.
 */
export async function discoverSubtitleTracks(
  assetBaseUrl: string,
  options: DiscoverSubtitlesOptions = {}
): Promise<StreamSubtitleTrack[]> {
  const { signal, onProgress, restDelayMs = 0 } = options;
  if (!assetBaseUrl || signal?.aborted) return [];

  const cacheKey = getCacheKey(assetBaseUrl);
  const cached = subtitleLanguageCache.get(cacheKey) ?? readSubtitleLanguageCache(cacheKey);
  if (cached) {
    subtitleLanguageCache.set(cacheKey, cached);
    const tracks = cached
      .map((code) => SUBTITLE_LANGUAGES.find((entry) => entry.code === code))
      .filter((entry): entry is { code: string; label: string } => Boolean(entry))
      .map((entry) => makeSubtitleTrack(assetBaseUrl, entry));
    if (tracks.length > 0) onProgress?.(tracks);
    return tracks;
  }

  const available = new Set<string>();
  const emitProgress = () => {
    const tracks = SUBTITLE_LANGUAGES
      .filter((entry) => available.has(entry.code))
      .map((entry) => makeSubtitleTrack(assetBaseUrl, entry));
    if (tracks.length > 0) onProgress?.(tracks);
  };

  const emitIfFound = async (line: { code: string; label: string }) => {
    if (signal?.aborted || available.has(line.code)) return false;
    const found = await subtitleExists(assetBaseUrl, line.code, signal);
    if (found && !signal?.aborted && !available.has(line.code)) {
      available.add(line.code);
      emitProgress();
      return true;
    }
    return false;
  };

  // Probe English first so the default captions track appears quickly.
  const english = SUBTITLE_LANGUAGES.find((entry) => entry.code === 'en');
  if (english) await emitIfFound(english);
  if (signal?.aborted) return [];

  await waitForDelay(restDelayMs, signal);
  if (signal?.aborted) return [];

  const rest = SUBTITLE_LANGUAGES.filter((entry) => entry.code !== 'en');
  // Probe only one missing language at a time so subtitle discovery never
  // occupies the browser's per-origin connection pool needed for video and
  // seek-preview images. Cap the long tail so a slow CDN cannot keep probing
  // indefinitely in the background.
  const restDeadline = Date.now() + 12000;
  let completed = true;
  for (const entry of rest) {
    if (signal?.aborted) return [];
    if (Date.now() > restDeadline) {
      completed = false;
      break;
    }
    await emitIfFound(entry);
    if (!signal?.aborted) await waitForDelay(60, signal);
  }

  if (signal?.aborted) return [];
  const tracks = SUBTITLE_LANGUAGES
    .filter((entry) => available.has(entry.code))
    .map((entry) => makeSubtitleTrack(assetBaseUrl, entry));
  if (tracks.length > 0) {
    if (completed) {
      writeSubtitleLanguageCache(cacheKey, tracks.map((track) => track.lang));
    }
    onProgress?.(tracks);
  }
  return tracks;
}

export interface ThumbnailCue {
  start: number;
  end: number;
  image: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

function parseVttTimestamp(raw: string): number | null {
  const match = /^(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:\.(\d{1,3}))?$/.exec(raw.trim());
  if (!match) return null;
  const hours = match[1] ? Number.parseInt(match[1], 10) : 0;
  const minutes = Number.parseInt(match[2], 10);
  const seconds = Number.parseInt(match[3], 10);
  const millis = match[4] ? Number.parseInt(match[4].padEnd(3, '0'), 10) : 0;
  return hours * 3600 + minutes * 60 + seconds + millis / 1000;
}

export function parseThumbnailVtt(text: string, vttUrl: string): ThumbnailCue[] {
  const lines = text.split(/\r?\n/);
  const cues: ThumbnailCue[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    const timing = /^(.+?)\s+-->\s+(\S+)/.exec(line);
    if (!timing) continue;
    const start = parseVttTimestamp(timing[1]);
    const end = parseVttTimestamp(timing[2]);
    if (start === null || end === null) continue;

    for (let j = i + 1; j < lines.length; j += 1) {
      const payload = lines[j].trim();
      if (!payload) break;
      const imageMatch = /^(\S+?)#xywh=(\d+),(\d+),(\d+),(\d+)/i.exec(payload);
      if (!imageMatch) continue;
      let image = imageMatch[1];
      try {
        image = new URL(image, vttUrl).toString();
      } catch {
        // Keep the relative reference if URL resolution fails.
      }
      cues.push({
        start,
        end,
        image,
        x: Number.parseInt(imageMatch[2], 10),
        y: Number.parseInt(imageMatch[3], 10),
        width: Number.parseInt(imageMatch[4], 10),
        height: Number.parseInt(imageMatch[5], 10),
      });
      break;
    }
    i += 1;
  }

  return cues.sort((a, b) => a.start - b.start);
}

export function findThumbnailCue(cues: ThumbnailCue[], time: number): ThumbnailCue | null {
  if (cues.length === 0) return null;
  let low = 0;
  let high = cues.length - 1;
  let candidate = -1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (cues[mid].start <= time) {
      candidate = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  if (candidate < 0) return cues[0];
  return cues[candidate];
}

const STORYBOARD_VTT_NAMES = ['thumbs/thumbs.vtt', 'thumbs/thumbnails.vtt'];
const STORYBOARD_CELL_WIDTH = 160;
const STORYBOARD_CELL_HEIGHT = 90;

async function fetchStoryboardCandidate(
  bunnyUrl: string,
  signal?: AbortSignal
): Promise<{ text: string; baseUrl: string } | null> {
  if (signal?.aborted) return null;
  const controller = new AbortController();
  const abortRequest = () => controller.abort();
  signal?.addEventListener('abort', abortRequest, { once: true });
  const timer = window.setTimeout(() => controller.abort(), 6000);
  try {
    return await fetchStoryboardVtt(bunnyUrl, controller.signal);
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', abortRequest);
  }
}

function loadImageDimensions(
  bunnyUrl: string,
  signal?: AbortSignal
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve(null);
      return;
    }
    const cloudflareUrl = toCloudflareImageUrl(bunnyUrl);
    const image = new Image();
    let settled = false;
    let triedFallback = !cloudflareUrl;
    let timer = 0;

    const finish = (value: { width: number; height: number } | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      image.removeEventListener('load', handleLoad);
      image.removeEventListener('error', handleError);
      signal?.removeEventListener('abort', handleAbort);
      resolve(value);
    };
    const handleLoad = () => {
      finish({ width: image.naturalWidth, height: image.naturalHeight });
    };
    const handleError = () => {
      if (!triedFallback) {
        triedFallback = true;
        image.src = bunnyUrl;
        return;
      }
      finish(null);
    };
    const handleAbort = () => finish(null);

    image.addEventListener('load', handleLoad);
    image.addEventListener('error', handleError);
    signal?.addEventListener('abort', handleAbort, { once: true });
    timer = window.setTimeout(() => finish(null), 6000);
    image.src = cloudflareUrl || bunnyUrl;
  });
}

async function spriteExists(spriteUrl: string, signal?: AbortSignal): Promise<boolean> {
  const cloudflareUrl = toCloudflareImageUrl(spriteUrl);
  if (cloudflareUrl) {
    const cloudflareResult = await headStatus(cloudflareUrl, 3500, signal);
    if (cloudflareResult === 'ok') return true;
    if (cloudflareResult === 'missing' || signal?.aborted) return false;
  }
  const bunnyResult = await headStatus(spriteUrl, 4000, signal);
  return bunnyResult === 'ok';
}

/**
 * Some legacy titles have only a standard sprite sheet in thumbs/ without a
 * VTT index. Derive the regular grid (10s cells for 10x10 sheets, 60s cells for
 * 5x5 legacy sheets) so those titles still get seek previews.
 */
async function deriveStoryboardFromSprite(
  baseUrl: string,
  signal?: AbortSignal
): Promise<ThumbnailCue[]> {
  const spriteUrl = `${baseUrl}/thumbs/sprite-001.jpg`;
  if (!(await spriteExists(spriteUrl, signal)) || signal?.aborted) return [];
  const size = await loadImageDimensions(spriteUrl, signal);
  if (!size || signal?.aborted || size.width <= 0 || size.height <= 0) return [];

  const columns = Math.max(1, Math.round(size.width / STORYBOARD_CELL_WIDTH));
  const rows = Math.max(1, Math.round(size.height / STORYBOARD_CELL_HEIGHT));
  const cells = columns * rows;
  if (cells <= 0) return [];
  const interval = cells <= 25 ? 60 : 10;

  const cues: ThumbnailCue[] = [];
  for (let index = 0; index < cells; index += 1) {
    cues.push({
      start: index * interval,
      end: (index + 1) * interval,
      image: spriteUrl,
      x: (index % columns) * STORYBOARD_CELL_WIDTH,
      y: Math.floor(index / columns) * STORYBOARD_CELL_HEIGHT,
      width: STORYBOARD_CELL_WIDTH,
      height: STORYBOARD_CELL_HEIGHT,
    });
  }
  return cues;
}

export interface DiscoverStoryboardOptions {
  signal?: AbortSignal;
}

export async function discoverStoryboard(
  assetBaseUrls: string[],
  options: DiscoverStoryboardOptions = {}
): Promise<ThumbnailCue[]> {
  const { signal } = options;
  if (assetBaseUrls.length === 0 || signal?.aborted) return [];

  const candidates: string[] = [];
  for (const baseUrl of assetBaseUrls) {
    for (const name of STORYBOARD_VTT_NAMES) {
      candidates.push(`${baseUrl}/${name}`);
    }
  }

  // Probe candidates in parallel and use the first valid storyboard VTT so a
  // slow 404 on another mirror can never hold up previews.
  const controller = new AbortController();
  let abortListener: (() => void) | null = null;
  const cues = await new Promise<ThumbnailCue[] | null>((resolve) => {
    let pending = candidates.length;
    let settled = false;
    const finish = (result: ThumbnailCue[] | null) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    abortListener = () => finish(null);
    if (signal?.aborted) {
      finish(null);
      return;
    }
    signal?.addEventListener('abort', abortListener, { once: true });
    if (pending === 0) {
      finish(null);
      return;
    }

    for (const bunnyUrl of candidates) {
      fetchStoryboardCandidate(bunnyUrl, controller.signal)
        .then((result) => {
          if (settled) return;
          if (result) {
            const parsed = parseThumbnailVtt(result.text, result.baseUrl);
            if (parsed.length > 0) {
              finish(parsed);
              controller.abort();
              return;
            }
          }
          pending -= 1;
          if (pending === 0) finish(null);
        })
        .catch(() => {
          if (settled) return;
          pending -= 1;
          if (pending === 0) finish(null);
        });
    }
  });
  if (abortListener) signal?.removeEventListener('abort', abortListener);
  controller.abort();

  if (cues) return cues;
  if (signal?.aborted) return [];

  for (const baseUrl of assetBaseUrls) {
    if (signal?.aborted) break;
    const derived = await deriveStoryboardFromSprite(baseUrl, signal);
    if (derived.length > 0) return derived;
  }
  return [];
}
