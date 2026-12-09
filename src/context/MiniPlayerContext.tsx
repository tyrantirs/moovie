'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';

export interface MiniPlayerState {
  mediaId: string;
  mediaType: 'movie' | 'tv';
  title: string;
  embedUrl: string;
  posterPath?: string;
  backdropPath?: string;
  season?: number;
  episode?: number;
  returnHref: string;
}

interface MiniPlayerContextValue {
  state: MiniPlayerState | null;
  visible: boolean;
  isActive: boolean;
  setStream: (next: MiniPlayerState) => void;
  show: () => void;
  hide: () => void;
  clear: () => void;
}

const MiniPlayerContext = createContext<MiniPlayerContextValue | null>(null);

export function MiniPlayerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<MiniPlayerState | null>(null);
  const [visible, setVisible] = useState(false);

  const setStream = useCallback((next: MiniPlayerState) => setState(next), []);
  const show = useCallback(() => setVisible(true), []);
  const hide = useCallback(() => setVisible(false), []);
  const clear = useCallback(() => {
    setState(null);
    setVisible(false);
  }, []);

  return (
    <MiniPlayerContext.Provider
      value={{
        state,
        visible,
        isActive: visible && state !== null,
        setStream,
        show,
        hide,
        clear,
      }}
    >
      {children}
    </MiniPlayerContext.Provider>
  );
}

export function useMiniPlayer() {
  const ctx = useContext(MiniPlayerContext);
  if (!ctx) throw new Error('useMiniPlayer must be used within MiniPlayerProvider');
  return ctx;
}
