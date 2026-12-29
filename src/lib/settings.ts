import { readStorage, writeStorage } from './storage';
import { movieServers } from './stream';

export type ThemeId =
  | 'signature'
  | 'winter'
  | 'aurora'
  | 'nocturne'
  | 'cosmos'
  | 'sunset'
  | 'sakura'
  | 'abyss'
  | 'cinder'
  | 'obsidian'
  | 'glacier'
  | 'velvet';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  description: string;
  bg: string;
  surface: string;
  accent: string;
  accent600: string;
  glow: string;
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'signature',
    name: 'Signature',
    description: 'New look',
    bg: '#0b0a08',
    surface: '#13110e',
    accent: '#ff5a1f',
    accent600: '#e84817',
    glow: 'rgba(255, 90, 31, 0.35)',
  },
  {
    id: 'winter',
    name: 'Frostbite',
    description: 'Near-black slate with dark sea-glass',
    bg: '#030506',
    surface: '#080b0c',
    accent: '#3b827a',
    accent600: '#2a635d',
    glow: 'rgba(59, 130, 122, 0.16)',
  },
  {
    id: 'aurora',
    name: 'Emerald',
    description: 'Obsidian black with dark olive sage',
    bg: '#040503',
    surface: '#090b07',
    accent: '#5d7c38',
    accent600: '#47612a',
    glow: 'rgba(93, 124, 56, 0.16)',
  },
  {
    id: 'nocturne',
    name: 'Neon Noir',
    description: 'Pitch black with deep dark crimson',
    bg: '#050304',
    surface: '#0c080a',
    accent: '#8f394c',
    accent600: '#702a3a',
    glow: 'rgba(143, 57, 76, 0.16)',
  },
  {
    id: 'cosmos',
    name: 'Starlight',
    description: 'Void black with shadowed violet',
    bg: '#040306',
    surface: '#0a080e',
    accent: '#6d548f',
    accent600: '#543f70',
    glow: 'rgba(109, 84, 143, 0.16)',
  },
  {
    id: 'sunset',
    name: 'Horizon',
    description: 'Espresso black with burnt dark amber',
    bg: '#050402',
    surface: '#0c0907',
    accent: '#8e6430',
    accent600: '#704d23',
    glow: 'rgba(142, 100, 48, 0.16)',
  },
  {
    id: 'sakura',
    name: 'Blossom',
    description: 'Plum black with dusky dark rose',
    bg: '#050304',
    surface: '#0c0809',
    accent: '#8f5a64',
    accent600: '#70454e',
    glow: 'rgba(143, 90, 100, 0.16)',
  },
  {
    id: 'abyss',
    name: 'Oceanic',
    description: 'Abyssal black with deep slate blue',
    bg: '#020407',
    surface: '#070a0f',
    accent: '#3c6e91',
    accent600: '#2d5572',
    glow: 'rgba(60, 110, 145, 0.16)',
  },
  {
    id: 'cinder',
    name: 'Ember',
    description: 'Soot black with darkened copper',
    bg: '#050303',
    surface: '#0c0908',
    accent: '#874f3d',
    accent600: '#6a3c2e',
    glow: 'rgba(135, 79, 61, 0.16)',
  },
  {
    id: 'obsidian',
    name: 'Graphite',
    description: 'Pure charcoal black with dim steel',
    bg: '#040405',
    surface: '#090a0c',
    accent: '#6b7582',
    accent600: '#525b66',
    glow: 'rgba(107, 117, 130, 0.14)',
  },
  {
    id: 'glacier',
    name: 'Nordic',
    description: 'Pine black with dark muted eucalyptus',
    bg: '#030504',
    surface: '#080b0a',
    accent: '#467a66',
    accent600: '#335e4e',
    glow: 'rgba(70, 122, 102, 0.16)',
  },
  {
    id: 'velvet',
    name: 'Gala',
    description: 'Cocoa black with aged dark bronze',
    bg: '#050403',
    surface: '#0c0a07',
    accent: '#806b34',
    accent600: '#645327',
    glow: 'rgba(128, 107, 52, 0.16)',
  },
];

export type PlayerControlId =
  | 'play'
  | 'rewind'
  | 'forward'
  | 'next'
  | 'volume'
  | 'subtitles'
  | 'episodes'
  | 'settings'
  | 'cast'
  | 'fullscreen';

export interface PlayerControlConfig {
  id: PlayerControlId;
  label: string;
  visible: boolean;
}

export const DEFAULT_PLAYER_CONTROLS: PlayerControlConfig[] = [
  { id: 'play', label: 'Play / Pause', visible: true },
  { id: 'rewind', label: 'Rewind', visible: true },
  { id: 'forward', label: 'Forward', visible: true },
  { id: 'next', label: 'Next Episode', visible: true },
  { id: 'volume', label: 'Volume', visible: true },
  { id: 'subtitles', label: 'Subtitles', visible: true },
  { id: 'episodes', label: 'Episodes', visible: true },
  { id: 'settings', label: 'Quality / Settings', visible: true },
  { id: 'cast', label: 'Cast / AirPlay', visible: true },
  { id: 'fullscreen', label: 'Fullscreen', visible: true },
];

/** Merge saved player controls with defaults, adding newly introduced controls. */
export function normalizePlayerControls(
  saved?: PlayerControlConfig[] | null
): PlayerControlConfig[] {
  const byId = new Map<PlayerControlId, PlayerControlConfig>();
  if (Array.isArray(saved)) {
    for (const control of saved) {
      if (control && DEFAULT_PLAYER_CONTROLS.some((item) => item.id === control.id)) {
        byId.set(control.id, { ...control, visible: control.visible !== false });
      }
    }
  }
  return DEFAULT_PLAYER_CONTROLS.map((control) => byId.get(control.id) || control);
}

export type StreamQuality = 'auto' | '360p' | '480p' | '720p' | '1080p';

export interface PlaybackSettings {
  lowDataMode: boolean;
  hoverPreviews: boolean;
  defaultQuality: StreamQuality;
  autoNextEpisode: boolean;
  autoEnableSubtitles: boolean;
  upNextEpisode: boolean;
  skipSegments: boolean;
  autoSkipSegments: boolean;
  seekAmount: 5 | 10 | 15 | 30;
  doubleTapToSeek: boolean;
  pauseOnTabSwitch: boolean;
  rememberVolume: boolean;
  savedVolume: number;
  savedMuted: boolean;
  preferredAudioLanguage: string;
  preferredSubtitleLanguage: string;
  sourcePriority: string[];
  playerControls: PlayerControlConfig[];
}

export interface SubtitleSettings {
  font: 'default' | 'fraunces' | 'general-sans' | 'mono' | 'serif';
  textSize: number;
  textColor: string;
  backgroundOpacity: number;
  backgroundBlur: number;
  /** Positive values delay subtitles; negative values show them earlier. */
  offsetSeconds: number;
  /** Extra vertical lift from the player's default subtitle baseline, in percent. */
  verticalPosition: number;
}

export interface ExperimentalSettings {
  ambientBloom: boolean;
  cinemaGrain: boolean;
  preloadNextEpisode: boolean;
}

export type AnimeSource = 'tmdb' | 'anilist';

export interface WatchTogetherSettings {
  syncEnabled: boolean;
  toleranceSec: number;
  /** New rooms you host start private instead of public. */
  defaultPrivate: boolean;
  /** New rooms you host start with sync playback on. */
  defaultSync: boolean;
  /** New rooms you host start with the @bot assistant enabled. */
  defaultBot: boolean;
  /** New rooms you host start in YouTube mode. */
  defaultYoutube: boolean;
}

export interface AppSettings {
  theme: ThemeId;
  animeSource: AnimeSource;
  /** Default audio for anime direct servers (Rayquaza/Dialga/Palkia). */
  animeDefaultAudio: 'sub' | 'dub';
  /** ISO 3166-1 alpha-2 country code for catalogue filtering; '' = Global. */
  region: string;
  watchTogether: WatchTogetherSettings;
  playback: PlaybackSettings;
  subtitles: SubtitleSettings;
  experimental: ExperimentalSettings;
}

const SETTINGS_KEY = 'lm:settings:v1';

export const DEFAULT_SOURCE_PRIORITY = movieServers.map((s) => s.name);

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'signature',
  animeSource: 'anilist',
  animeDefaultAudio: 'sub',
  region: '',
  watchTogether: {
    syncEnabled: true,
    toleranceSec: 1.5,
    defaultPrivate: false,
    defaultSync: true,
    defaultBot: true,
    defaultYoutube: false,
  },
  playback: {
    lowDataMode: false,
    hoverPreviews: false,
    defaultQuality: 'auto',
    autoNextEpisode: true,
    autoEnableSubtitles: false,
    upNextEpisode: true,
    skipSegments: true,
    autoSkipSegments: false,
    seekAmount: 10,
    doubleTapToSeek: true,
    pauseOnTabSwitch: false,
    rememberVolume: true,
    savedVolume: 1,
    savedMuted: false,
    preferredAudioLanguage: 'auto',
    preferredSubtitleLanguage: 'auto',
    sourcePriority: DEFAULT_SOURCE_PRIORITY,
    playerControls: DEFAULT_PLAYER_CONTROLS,
  },
  subtitles: {
    font: 'default',
    textSize: 18,
    textColor: '#FFFFFF',
    backgroundOpacity: 55,
    backgroundBlur: 4,
    offsetSeconds: 0,
    verticalPosition: 0,
  },
  experimental: {
    ambientBloom: true,
    cinemaGrain: true,
    preloadNextEpisode: false,
  },
};

export function loadSettings(): AppSettings {
  const saved = readStorage<Partial<AppSettings> | null>(SETTINGS_KEY, null);
  if (!saved) return DEFAULT_SETTINGS;
  return {
    theme: saved.theme || DEFAULT_SETTINGS.theme,
    animeSource: saved.animeSource === 'tmdb' ? 'tmdb' : 'anilist',
    animeDefaultAudio: saved.animeDefaultAudio === 'dub' ? 'dub' : 'sub',
    region: typeof saved.region === 'string' && /^[A-Z]{2}$/.test(saved.region) ? saved.region : '',
    playback: {
      ...DEFAULT_SETTINGS.playback,
      ...(saved.playback || {}),
      sourcePriority:
        saved.playback?.sourcePriority?.length
          ? [
              ...saved.playback.sourcePriority.filter((name) =>
                DEFAULT_SOURCE_PRIORITY.includes(name)
              ),
              ...DEFAULT_SOURCE_PRIORITY.filter(
                (name) => !saved.playback!.sourcePriority!.includes(name)
              ),
            ]
          : DEFAULT_SOURCE_PRIORITY,
      playerControls: normalizePlayerControls(saved.playback?.playerControls),
    },
    subtitles: {
      ...DEFAULT_SETTINGS.subtitles,
      ...(saved.subtitles || {}),
    },
    experimental: {
      ...DEFAULT_SETTINGS.experimental,
      ...(saved.experimental || {}),
    },
    watchTogether: {
      syncEnabled: saved.watchTogether?.syncEnabled !== false,
      toleranceSec: [0.5, 1.5, 3].includes(saved.watchTogether?.toleranceSec ?? 1.5)
        ? (saved.watchTogether!.toleranceSec as number)
        : 1.5,
      defaultPrivate: saved.watchTogether?.defaultPrivate === true,
      defaultSync: saved.watchTogether?.defaultSync !== false,
      defaultBot: saved.watchTogether?.defaultBot !== false,
      defaultYoutube: saved.watchTogether?.defaultYoutube === true,
    },
  };
}

export function saveSettings(settings: AppSettings): void {
  writeStorage(SETTINGS_KEY, settings);
}

export function isLowDataModeEnabled(): boolean {
  return loadSettings().playback.lowDataMode;
}

export function getEffectiveStreamQuality(): StreamQuality {
  const { lowDataMode, defaultQuality } = loadSettings().playback;
  return lowDataMode ? '360p' : defaultQuality;
}

export function applyThemeToDocument(themeId: ThemeId): void {
  if (typeof document === 'undefined') return;
  const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];
  const root = document.documentElement;
  root.dataset.theme = theme.id;
  root.style.setProperty('--ink-900', theme.bg);
  root.style.setProperty('--ink-850', theme.bg);
  root.style.setProperty('--ink-800', theme.surface);
  root.style.setProperty('--ember', theme.accent);
  root.style.setProperty('--ember-600', theme.accent600);
  root.style.setProperty(
    '--ember-logo-end',
    theme.id === 'signature' ? '#ff8a00' : theme.accent600
  );
  root.style.setProperty('--ember-glow', theme.glow);
}
