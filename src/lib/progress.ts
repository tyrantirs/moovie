import { readStorage, writeStorage } from './storage';
import { isInWatchlist, setWatched } from './watchlist';

export interface ProgressEntry {
  watched: number;
  duration: number;
  lastUpdated: number;
  type: 'movie' | 'tv';
  season?: number;
  episode?: number;
  completed?: boolean;
}

export type ProgressMap = Record<string, ProgressEntry>;
export type TitleProgress = ProgressEntry & { mediaId: string };

const PROGRESS_KEY = 'watchProgress';

const TRACKED_ORIGINS: Record<string, string> = {
  'vidlink.pro': 'vidlink',
  'www.vidy.st': 'vidy',
  'cinesrc.st': 'cinesrc',
  'embed.vidrift.net': 'vidrift',
  'player.videasy.net': 'videasy',
  'vidfast.pro': 'vidfast',
  'player.vidlove.cc': 'vidlove',
  'vidcore.io': 'vidcore',
  'vsembed.ru': 'vidsrc',
  'anyembed.xyz': 'anyembed',
};

const RESUME_MESSAGES: Record<string, (seconds: number) => unknown> = {
  vidlove: (seconds) => ({ type: 'seek', time: seconds }),
  vidrift: (seconds) => ({ type: 'vidrift:resume', currentTime: seconds }),
};

function parseMessage(raw: unknown): Record<string, unknown> | null {
  if (typeof raw === 'object' && raw !== null) return raw as Record<string, unknown>;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return null;
}

function normalizeProgress(origin: string, data: Record<string, unknown>): { watched: number; duration: number } | null {
  const source = TRACKED_ORIGINS[origin];
  if (!source) return null;

  switch (source) {
    case 'vidlink':
    case 'videasy':
    case 'vidfast': {
      if (data.type === 'MEDIA_DATA') {
        const d = data.data as Record<string, unknown> | undefined;
        const progress = d?.progress as Record<string, number> | undefined;
        if (progress && progress.watched !== undefined && progress.duration !== undefined) {
          return { watched: progress.watched, duration: progress.duration };
        }
      }
      if (source === 'vidlink' && data.type === 'PLAYER_EVENT') {
        const d = data.data as Record<string, unknown> | undefined;
        if (d && d.currentTime !== undefined && d.duration !== undefined) {
          return { watched: d.currentTime as number, duration: d.duration as number };
        }
      }
      break;
    }
    case 'vidy': {
      if (data.type === 'PLAYER_EVENT') {
        const d = data.data as Record<string, unknown> | undefined;
        if (d && d.timestamp !== undefined && d.duration !== undefined) {
          return { watched: d.timestamp as number, duration: d.duration as number };
        }
      }
      break;
    }
    case 'vidrift': {
      if (data.type === 'vidrift:progress' && data.currentTime !== undefined && data.duration !== undefined) {
        return { watched: data.currentTime as number, duration: data.duration as number };
      }
      break;
    }
    case 'cinesrc': {
      if (data.type === 'cinesrc:timeupdate' && data.currentTime !== undefined && data.duration !== undefined) {
        return { watched: data.currentTime as number, duration: data.duration as number };
      }
      break;
    }
    case 'vidlove':
    case 'vidcore':
    case 'anyembed': {
      if (data.type === 'PLAYER_EVENT') {
        const d = data.data as Record<string, unknown> | undefined;
        if (d && d.event === 'timeupdate' && d.currentTime !== undefined && d.duration !== undefined) {
          return { watched: d.currentTime as number, duration: d.duration as number };
        }
      }
      break;
    }
    case 'vidsrc': {
      if (data.event === 'time') {
        const time = data.data as number | undefined;
        const duration = data.duration as number | undefined;
        if (time !== undefined && duration !== undefined && duration > 0) {
          return { watched: time, duration };
        }
      }
      break;
    }
  }
  return null;
}

function buildKey(mediaId: string | number, type: 'movie' | 'tv', season?: number, episode?: number): string {
  if (type === 'tv' && season && episode) {
    return `${mediaId}:tv:s${season}e${episode}`;
  }
  return `${mediaId}:${type}`;
}

export function getAllProgress(): ProgressMap {
  return readStorage<ProgressMap>(PROGRESS_KEY, {});
}

export function saveProgress(
  mediaId: string | number,
  type: 'movie' | 'tv',
  watched: number,
  duration: number,
  season?: number,
  episode?: number
): void {
  if (duration <= 0 || watched < 0) return;
  const key = buildKey(mediaId, type, season, episode);
  const completed = (watched / duration) * 100 >= 95;
  if (completed && isInWatchlist(mediaId, type)) {
    setWatched(mediaId, type, true);
  }
  const map = getAllProgress();
  map[key] = { watched, duration, lastUpdated: Date.now(), type, season, episode, completed };
  writeStorage(PROGRESS_KEY, map);
}

export function getProgress(
  mediaId: string | number,
  type: 'movie' | 'tv',
  season?: number,
  episode?: number
): ProgressEntry | null {
  return getAllProgress()[buildKey(mediaId, type, season, episode)] || null;
}

export function getProgressPercent(
  mediaId: string | number,
  type: 'movie' | 'tv',
  season?: number,
  episode?: number
): number {
  const entry = getProgress(mediaId, type, season, episode);
  if (!entry || entry.duration <= 0) return 0;
  return Math.min(Math.round((entry.watched / entry.duration) * 100), 100);
}

export function getResumeTimestamp(
  mediaId: string | number,
  type: 'movie' | 'tv',
  season?: number,
  episode?: number
): number {
  const entry = getProgress(mediaId, type, season, episode);
  if (!entry || entry.duration <= 0) return 0;
  const percent = (entry.watched / entry.duration) * 100;
  if (percent >= 95) return 0;
  return Math.floor(entry.watched);
}

export function listProgress(): TitleProgress[] {
  return Object.entries(getAllProgress()).map(([key, entry]) => ({
    ...entry,
    mediaId: key.split(':')[0],
  }));
}

export function removeProgressEntry(
  mediaId: string | number,
  type: 'movie' | 'tv',
  season?: number,
  episode?: number,
): void {
  const map = getAllProgress();
  delete map[buildKey(mediaId, type, season, episode)];
  writeStorage(PROGRESS_KEY, map);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('moovie:progress-updated'));
  }
}

export function clearAllProgress(): void {
  writeStorage(PROGRESS_KEY, {});
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('moovie:progress-updated'));
    window.dispatchEvent(new Event('moovie:continue-cleared'));
  }
}

export function startProgressTracking(
  mediaId: string | number,
  type: 'movie' | 'tv',
  season?: number,
  episode?: number
): () => void {
  if (typeof window === 'undefined') return () => {};
  const resumeAt = getResumeTimestamp(mediaId, type, season, episode);
  let resumePending = resumeAt > 0;

  const handler = (event: MessageEvent) => {
    const origin = event.origin?.replace(/^https?:\/\//, '') || '';
    if (!TRACKED_ORIGINS[origin]) return;
    const data = parseMessage(event.data);
    if (!data) return;
    const progress = normalizeProgress(origin, data);
    if (!progress) return;

    const resumeMessage = RESUME_MESSAGES[TRACKED_ORIGINS[origin]];
    if (resumePending && resumeMessage) {
      resumePending = false;
      (event.source as Window | null)?.postMessage(resumeMessage(resumeAt), event.origin);
      return;
    }

    saveProgress(mediaId, type, progress.watched, progress.duration, season, episode);
    window.dispatchEvent(new Event('moovie:progress-updated'));
  };

  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}
