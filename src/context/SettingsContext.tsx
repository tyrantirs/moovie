'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getAuthToken } from '@/lib/apiClient';
import { useAuth } from '@/context/AuthContext';
import {
  applyThemeToDocument,
  DEFAULT_SETTINGS,
  loadSettings,
  normalizePlayerControls,
  saveSettings,
  type AppSettings,
} from '@/lib/settings';

interface SettingsContextValue {
  settings: AppSettings;
  ready: boolean;
  updateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const loaded = loadSettings();
    setSettings(loaded);
    applyThemeToDocument(loaded.theme);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!user || !getAuthToken()) return;
    let cancelled = false;
    apiRequest<{ settings: AppSettings | null }>('/api/settings')
      .then((res) => {
        if (cancelled || !res.settings) return;
        const merged: AppSettings = {
          ...DEFAULT_SETTINGS,
          ...res.settings,
          animeSource: res.settings.animeSource === 'tmdb' ? 'tmdb' : 'anilist',
          animeDefaultAudio: res.settings.animeDefaultAudio === 'dub' ? 'dub' : 'sub',
          region: typeof res.settings.region === 'string' && /^[A-Z]{2}$/.test(res.settings.region) ? res.settings.region : '',
          playback: {
            ...DEFAULT_SETTINGS.playback,
            ...res.settings.playback,
            playerControls: normalizePlayerControls(res.settings.playback?.playerControls),
          },
          subtitles: { ...DEFAULT_SETTINGS.subtitles, ...res.settings.subtitles },
          experimental: { ...DEFAULT_SETTINGS.experimental, ...res.settings.experimental },
          watchTogether: {
            syncEnabled: res.settings.watchTogether?.syncEnabled !== false,
            toleranceSec: [0.5, 1.5, 3].includes(res.settings.watchTogether?.toleranceSec ?? 1.5) ? (res.settings.watchTogether!.toleranceSec as number) : 1.5,
            defaultPrivate: res.settings.watchTogether?.defaultPrivate === true,
            defaultSync: res.settings.watchTogether?.defaultSync !== false,
            defaultBot: res.settings.watchTogether?.defaultBot !== false,
            defaultYoutube: res.settings.watchTogether?.defaultYoutube === true,
          },
        };
        setSettings(merged);
        saveSettings(merged);
        applyThemeToDocument(merged.theme);
      })
      .catch(() => {
        // keep local settings if backend is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const syncToBackend = useCallback((next: AppSettings) => {
    if (!getAuthToken()) return;
    apiRequest('/api/settings', {
      method: 'PUT',
      body: JSON.stringify({ settings: next }),
    }).catch(() => {
      // ignore offline sync errors
    });
  }, []);

  const updateSettings = useCallback(
    (updater: (prev: AppSettings) => AppSettings) => {
      setSettings((prev) => {
        const next = updater(prev);
        saveSettings(next);
        applyThemeToDocument(next.theme);
        syncToBackend(next);
        return next;
      });
    },
    [syncToBackend]
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    saveSettings(DEFAULT_SETTINGS);
    applyThemeToDocument(DEFAULT_SETTINGS.theme);
    syncToBackend(DEFAULT_SETTINGS);
  }, [syncToBackend]);

  return (
    <SettingsContext.Provider value={{ settings, ready, updateSettings, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
