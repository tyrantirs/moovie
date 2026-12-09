import tmdbClient from './tmdb';
import type { Genre, MediaType } from '@/types/tmdb';

const STORE_KEY = (t: MediaType) => `genres-cache-${t}`;
const map = new Map<MediaType, Genre[]>();
let primePromise: Promise<void> | null = null;

const readCache = (t: MediaType): Genre[] | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORE_KEY(t));
    return raw ? (JSON.parse(raw) as Genre[]) : null;
  } catch {
    return null;
  }
};

const writeCache = (t: MediaType, data: Genre[]): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORE_KEY(t), JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
};

const fetchType = async (t: MediaType): Promise<Genre[]> => {
  const cached = readCache(t);
  if (cached && cached.length) {
    map.set(t, cached);
    return cached;
  }
  const res = await tmdbClient.get(`3/genre/${t}/list`);
  const genres: Genre[] = res.data?.genres || [];
  writeCache(t, genres);
  map.set(t, genres);
  return genres;
};

export const primeGenres = (): Promise<void> => {
  if (primePromise) return primePromise;
  primePromise = (async () => {
    await Promise.all([fetchType('movie'), fetchType('tv')]);
  })();
  return primePromise;
};

export const getGenres = (type: MediaType): Promise<Genre[]> => {
  const dict = map.get(type);
  if (dict?.length) return Promise.resolve(dict);
  return fetchType(type);
};

export const genreNames = (
  ids: number[],
  type: MediaType = 'movie',
  max = 3
): string[] => {
  const dict = map.get(type);
  if (!dict || !ids?.length) return [];
  const names: string[] = [];
  for (const g of dict) {
    if (ids.includes(g.id)) {
      names.push(g.name);
      if (names.length >= max) break;
    }
  }
  return names;
};

export const genreName = (
  id: number,
  type: MediaType = 'movie'
): string | null => {
  const dict = map.get(type);
  return dict?.find((g) => g.id === id)?.name ?? null;
};
