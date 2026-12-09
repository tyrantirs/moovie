'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  addToWatchlist as storeAdd,
  getWatchlist,
  removeFromWatchlist as storeRemove,
  setWatched as storeSetWatched,
  type WatchlistItem,
} from '@/lib/watchlist';
import { writeStorage } from '@/lib/storage';

interface WatchlistContextValue {
  watchlist: WatchlistItem[];
  isInWatchlist: (id: number | string, type: 'movie' | 'tv') => boolean;
  isWatched: (id: number | string, type: 'movie' | 'tv') => boolean;
  addToWatchlist: (item: WatchlistItem) => void;
  removeFromWatchlist: (id: number | string, type: 'movie' | 'tv') => void;
  toggleWatchlistItem: (item: WatchlistItem) => void;
  setWatched: (id: number | string, type: 'movie' | 'tv', watched: boolean) => void;
  clearWatchlist: () => void;
}

const WatchlistContext = createContext<WatchlistContextValue | null>(null);

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);

  useEffect(() => {
    setWatchlist(getWatchlist());
  }, []);

  const isInWatchlist = useCallback(
    (id: number | string, type: 'movie' | 'tv') =>
      watchlist.some((item) => item.id === id && item.type === type),
    [watchlist]
  );

  const isWatched = useCallback(
    (id: number | string, type: 'movie' | 'tv') =>
      watchlist.some((item) => item.id === id && item.type === type && item.watched === true),
    [watchlist]
  );

  const addToWatchlist = useCallback((item: WatchlistItem) => {
    setWatchlist(storeAdd(item));
  }, []);

  const removeFromWatchlist = useCallback((id: number | string, type: 'movie' | 'tv') => {
    setWatchlist(storeRemove(id, type));
  }, []);

  const toggleWatchlistItem = useCallback(
    (item: WatchlistItem) => {
      if (isInWatchlist(item.id, item.type)) {
        removeFromWatchlist(item.id, item.type);
      } else {
        addToWatchlist(item);
      }
    },
    [isInWatchlist, addToWatchlist, removeFromWatchlist]
  );

  const setWatched = useCallback((id: number | string, type: 'movie' | 'tv', watched: boolean) => {
    setWatchlist(storeSetWatched(id, type, watched));
  }, []);

  const clearWatchlist = useCallback(() => {
    writeStorage('watchlist', []);
    setWatchlist([]);
  }, []);

  return (
    <WatchlistContext.Provider
      value={{
        watchlist,
        isInWatchlist,
        isWatched,
        addToWatchlist,
        removeFromWatchlist,
        toggleWatchlistItem,
        setWatched,
        clearWatchlist,
      }}
    >
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  const ctx = useContext(WatchlistContext);
  if (!ctx) throw new Error('useWatchlist must be used within WatchlistProvider');
  return ctx;
}
