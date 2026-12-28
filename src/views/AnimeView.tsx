'use client';

import React from 'react';
import { useSettings } from '@/context/SettingsContext';
import { AnimeTmdbView } from '@/views/AnimeTmdbView';
import { AnimeAnilistView } from '@/views/AnimeAnilistView';

// Anime catalogue source is user-configurable in Settings
// (settings.animeSource): AniList by default, TMDB on request.
export function AnimeView() {
  const { settings } = useSettings();
  return settings.animeSource === 'anilist' ? <AnimeAnilistView /> : <AnimeTmdbView />;
}
