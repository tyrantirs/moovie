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
import { apiRequest, getAuthToken } from '@/lib/apiClient';
import { useAuth } from '@/context/AuthContext';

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
  const { user } = useAuth();
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);

  useEffect(() => {
    setWatchlist(getWatchlist());
  }, []);

  useEffect(() => {
    if (!user || !getAuthToken()) return;
    let cancelled = false;
    apiRequest<{ items: WatchlistItem[] }>('/api/watchlist')
      .then((res) => {
        if (cancelled || !Array.isArray(res.items)) return;
        setWatchlist(res.items);
        writeStorage('watchlist', res.items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  const syncWatchlist = useCallback((items: WatchlistItem[]) => {
    if (!getAuthToken()) return;
    apiRequest('/api/watchlist', {
      method: 'PUT',
      body: JSON.stringify({ items }),
    }).catch(() => {});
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

  const addToWatchlist = useCallback(
    (item: WatchlistItem) => {
      const next = storeAdd(item);
      setWatchlist(next);
      syncWatchlist(next);
    },
    [syncWatchlist]
  );

  const removeFromWatchlist = useCallback(
    (id: number | string, type: 'movie' | 'tv') => {
      const next = storeRemove(id, type);
      setWatchlist(next);
      syncWatchlist(next);
    },
    [syncWatchlist]
  );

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

  const setWatched = useCallback(
    (id: number | string, type: 'movie' | 'tv', watched: boolean) => {
      const next = storeSetWatched(id, type, watched);
      setWatchlist(next);
      syncWatchlist(next);
    },
    [syncWatchlist]
  );

  const clearWatchlist = useCallback(() => {
    writeStorage('watchlist', []);
    setWatchlist([]);
    syncWatchlist([]);
  }, [syncWatchlist]);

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
