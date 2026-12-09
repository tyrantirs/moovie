import { readStorage, writeStorage } from './storage';

export interface ViewedItem {
  id: number | string;
  title: string;
  image: string | null;
  rating: number;
  categories: number[];
  adult: boolean;
  type: 'movie' | 'tv';
}

const MAX_HISTORY_LENGTH = 20;
const SEARCH_KEY = 'searchHistory';
const VIEW_KEY = 'viewHistory';

export function getSearchHistory(): string[] {
  return readStorage<string[]>(SEARCH_KEY, []);
}

export function addSearchTerm(term: string): string[] {
  const value = term.trim();
  if (!value) return getSearchHistory();
  const next = getSearchHistory().filter((t) => t !== value);
  next.unshift(value);
  const sliced = next.slice(0, MAX_HISTORY_LENGTH);
  writeStorage(SEARCH_KEY, sliced);
  return sliced;
}

export function getViewHistory(): ViewedItem[] {
  return readStorage<ViewedItem[]>(VIEW_KEY, []);
}

export function addViewedItem(item: ViewedItem): ViewedItem[] {
  const next = getViewHistory().filter((i) => !(i.id === item.id && i.type === item.type));
  next.unshift(item);
  const sliced = next.slice(0, MAX_HISTORY_LENGTH);
  writeStorage(VIEW_KEY, sliced);
  return sliced;
}
