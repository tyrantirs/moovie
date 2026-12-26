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
import { useReveal } from '@/hooks/useReveal';
import { cleanStaleVersionParam, isChunkLoadError, tryChunkRecovery } from '@/lib/chunkRecovery';

export function Providers({ children }: { children: React.ReactNode }) {
  useReveal();

  React.useEffect(() => {
    cleanStaleVersionParam();
    // Stale-cache chunk failures can surface as unhandled script errors
    // before React boundaries catch them. Self-heal with one cache-busting
    // reload instead of showing the visitor a dead error page.
    const onError = (event: ErrorEvent) => {
      const chunkFailed =
        (event.filename || '').includes('/_next/static/chunks/') ||
        isChunkLoadError(event.error) ||
        isChunkLoadError(event.message);
      if (chunkFailed) tryChunkRecovery();
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      if (isChunkLoadError(event.reason)) tryChunkRecovery();
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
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
