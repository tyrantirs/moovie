import type { StreamSubtitleTrack } from './stream';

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

async function subtitleExists(
  assetBaseUrl: string,
  code: string,
  signal?: AbortSignal
): Promise<boolean> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  const abortProbe = () => controller.abort();
  signal?.addEventListener('abort', abortProbe, { once: true });
  try {
    const response = await fetch(`${assetBaseUrl}/subs/${code}.vtt`, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', abortProbe);
  }
}

export interface DiscoverSubtitlesOptions {
  signal?: AbortSignal;
  /** Called as languages are discovered, with the current sorted list. */
  onProgress?: (tracks: StreamSubtitleTrack[]) => void;
}

/**
 * Streamly returns an empty subtitles array even when the CDN hosts subtitle
 * VTT files. Probe the sibling subs/ directory and report tracks as they load.
 */
export async function discoverSubtitleTracks(
  assetBaseUrl: string,
  options: DiscoverSubtitlesOptions = {}
): Promise<StreamSubtitleTrack[]> {
  const { signal, onProgress } = options;
  if (!assetBaseUrl || signal?.aborted) return [];

  const cacheKey = getCacheKey(assetBaseUrl);
  const cached = subtitleLanguageCache.get(cacheKey);
  if (cached) {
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

  const rest = SUBTITLE_LANGUAGES.filter((entry) => entry.code !== 'en');
  let nextIndex = 0;
  const workers = Array.from({ length: 8 }, async () => {
    while (!signal?.aborted) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= rest.length) return;
      await emitIfFound(rest[index]);
    }
  });
  await Promise.all(workers);

  if (signal?.aborted) return [];
  const tracks = SUBTITLE_LANGUAGES
    .filter((entry) => available.has(entry.code))
    .map((entry) => makeSubtitleTrack(assetBaseUrl, entry));
  if (tracks.length > 0) {
    subtitleLanguageCache.set(cacheKey, tracks.map((track) => track.lang));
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
