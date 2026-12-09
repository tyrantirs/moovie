import { readStorage, writeStorage } from './storage';

export interface WatchlistItem {
  id: number | string;
  title: string;
  image: string | null;
  rating: number;
  categories: number[];
  adult: boolean;
  type: 'movie' | 'tv';
  addedAt?: number;
  watched?: boolean;
  watchedAt?: number;
}

const WATCHLIST_KEY = 'watchlist';

export function getWatchlist(): WatchlistItem[] {
  return readStorage<WatchlistItem[]>(WATCHLIST_KEY, []);
}

export function isInWatchlist(id: number | string, type: 'movie' | 'tv'): boolean {
  return getWatchlist().some((item) => item.id === id && item.type === type);
}

export function addToWatchlist(item: WatchlistItem): WatchlistItem[] {
  const list = getWatchlist();
  if (list.some((i) => i.id === item.id && i.type === item.type)) return list;
  const next = [{ ...item, addedAt: item.addedAt ?? Date.now() }, ...list];
  writeStorage(WATCHLIST_KEY, next);
  return next;
}

export function removeFromWatchlist(id: number | string, type: 'movie' | 'tv'): WatchlistItem[] {
  const next = getWatchlist().filter((item) => !(item.id === id && item.type === type));
  writeStorage(WATCHLIST_KEY, next);
  return next;
}

export function setWatched(id: number | string, type: 'movie' | 'tv', watched: boolean): WatchlistItem[] {
  const list = getWatchlist();
  const idx = list.findIndex((i) => i.id === id && i.type === type);
  if (idx === -1) return list;
  const next = [...list];
  next[idx] = { ...next[idx], watched, watchedAt: watched ? Date.now() : undefined };
  writeStorage(WATCHLIST_KEY, next);
  return next;
}

export function isWatched(id: number | string, type: 'movie' | 'tv'): boolean {
  return getWatchlist().some((i) => i.id === id && i.type === type && i.watched === true);
}
