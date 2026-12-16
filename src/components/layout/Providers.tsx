'use client';

import React, { useEffect } from 'react';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { CommandPaletteProvider } from '@/context/CommandPaletteContext';
import { MiniPlayerProvider } from '@/context/MiniPlayerContext';
import { WatchlistProvider } from '@/context/WatchlistContext';
import { ToastContainer } from '@/components/feedback/ToastContainer';
import { CommandPalette } from '@/components/navigation/CommandPalette';
import { MiniPlayer } from '@/components/player/MiniPlayer';
import { CommunityChat } from '@/components/chat/CommunityChat';
import { useReveal } from '@/hooks/useReveal';
import { installAntiInspect, uninstallAntiInspect } from '@/lib/antiInspect';

export function Providers({ children }: { children: React.ReactNode }) {
  useReveal();

  useEffect(() => {
    installAntiInspect();
    return () => uninstallAntiInspect();
  }, []);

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
                  <CommunityChat />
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
