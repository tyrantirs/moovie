'use client';

import React from 'react';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { CommandPaletteProvider } from '@/context/CommandPaletteContext';
import { MiniPlayerProvider } from '@/context/MiniPlayerContext';
import { WatchlistProvider } from '@/context/WatchlistContext';
import { ToastContainer } from '@/components/feedback/ToastContainer';
import { CommandPalette } from '@/components/navigation/CommandPalette';
import { MiniPlayer } from '@/components/player/MiniPlayer';
import { useReveal } from '@/hooks/useReveal';

export function Providers({ children }: { children: React.ReactNode }) {
  useReveal();

  return (
    <ToastProvider>
      <AuthProvider>
        <SettingsProvider>
          <WatchlistProvider>
            <CommandPaletteProvider>
              <MiniPlayerProvider>
                <div className="app-stage">
                  <a className="app-skip" href="#main">
                    Skip to content
                  </a>
                  <span className="grain" aria-hidden="true" />
                  {children}
                  <CommandPalette />
                  <MiniPlayer />
                  <ToastContainer />
                </div>
              </MiniPlayerProvider>
            </CommandPaletteProvider>
          </WatchlistProvider>
        </SettingsProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
