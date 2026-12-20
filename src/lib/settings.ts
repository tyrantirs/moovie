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
    name: 'Winter',
    description: 'Snowfall settling on everything',
    bg: '#0b0f14',
    surface: '#121820',
    accent: '#7dd3fc',
    accent600: '#38bdf8',
    glow: 'rgba(125, 211, 252, 0.3)',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    description: 'Ribbons of light over deep night',
    bg: '#071110',
    surface: '#0e1d1b',
    accent: '#34d399',
    accent600: '#10b981',
    glow: 'rgba(52, 211, 153, 0.3)',
  },
  {
    id: 'nocturne',
    name: 'Nocturne',
    description: 'Neon noir, city after dark',
    bg: '#0e0914',
    surface: '#171021',
    accent: '#e879f9',
    accent600: '#d946ef',
    glow: 'rgba(232, 121, 249, 0.32)',
  },
  {
    id: 'cosmos',
    name: 'Cosmos',
    description: 'Adrift among distant stars',
    bg: '#080914',
    surface: '#101225',
    accent: '#818cf8',
    accent600: '#6366f1',
    glow: 'rgba(129, 140, 248, 0.32)',
  },
  {
    id: 'sunset',
    name: 'Sunset',
    description: 'Retro horizon, endless dusk',
    bg: '#130b0d',
    surface: '#1e1215',
    accent: '#fb7185',
    accent600: '#f43f5e',
    glow: 'rgba(251, 113, 133, 0.32)',
  },
  {
    id: 'sakura',
    name: 'Sakura',
    description: 'Petals adrift on a quiet night',
    bg: '#120b10',
    surface: '#1d121a',
    accent: '#f472b6',
    accent600: '#ec4899',
    glow: 'rgba(244, 114, 182, 0.32)',
  },
  {
    id: 'abyss',
    name: 'Abyss',
    description: 'Deep water, slow currents',
    bg: '#060d14',
    surface: '#0d1924',
    accent: '#22d3ee',
    accent600: '#06b6d4',
    glow: 'rgba(34, 211, 238, 0.3)',
  },
  {
    id: 'cinder',
    name: 'Cinder',
    description: 'Embers rising from the hearth',
    bg: '#120b07',
    surface: '#1d130d',
    accent: '#fb923c',
    accent600: '#f97316',
    glow: 'rgba(251, 146, 60, 0.34)',
  },
  {
    id: 'obsidian',
    name: 'Obsidian',
    description: 'Polished dark glass, one clean accent',
    bg: '#090a0d',
    surface: '#111318',
    accent: '#60a5fa',
    accent600: '#3b82f6',
    glow: 'rgba(96, 165, 250, 0.3)',
  },
  {
    id: 'glacier',
    name: 'Glacier',
    description: 'Breath on glass, morning cold',
    bg: '#091015',
    surface: '#121c24',
    accent: '#93c5fd',
    accent600: '#60a5fa',
    glow: 'rgba(147, 197, 253, 0.3)',
  },
  {
    id: 'velvet',
    name: 'Velvet',
    description: 'Deep burgundy, gold-trimmed dusk',
    bg: '#120b0c',
    surface: '#1c1214',
    accent: '#eab308',
    accent600: '#ca8a04',
    glow: 'rgba(234, 179, 8, 0.3)',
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

export interface ConnectedServices {
  febbox: { connected: boolean; label?: string };
  trakt: { connected: boolean; label?: string };
  simkl: { connected: boolean; label?: string };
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
  useLastWorkingServer: boolean;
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
}

export interface ExperimentalSettings {
  ambientBloom: boolean;
  cinemaGrain: boolean;
  preloadNextEpisode: boolean;
  streamDiagnostics: boolean;
}

export interface AppSettings {
  theme: ThemeId;
  connections: ConnectedServices;
  playback: PlaybackSettings;
  subtitles: SubtitleSettings;
  experimental: ExperimentalSettings;
}

const SETTINGS_KEY = 'lm:settings:v1';

export const DEFAULT_SOURCE_PRIORITY = movieServers.map((s) => s.name);

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'signature',
  connections: {
    febbox: { connected: false },
    trakt: { connected: false },
    simkl: { connected: false },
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
    useLastWorkingServer: false,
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
  },
  experimental: {
    ambientBloom: true,
    cinemaGrain: true,
    preloadNextEpisode: false,
    streamDiagnostics: false,
  },
};

export function loadSettings(): AppSettings {
  const saved = readStorage<Partial<AppSettings> | null>(SETTINGS_KEY, null);
  if (!saved) return DEFAULT_SETTINGS;
  return {
    theme: saved.theme || DEFAULT_SETTINGS.theme,
    connections: {
      febbox: saved.connections?.febbox || DEFAULT_SETTINGS.connections.febbox,
      trakt: saved.connections?.trakt || DEFAULT_SETTINGS.connections.trakt,
      simkl: saved.connections?.simkl || DEFAULT_SETTINGS.connections.simkl,
    },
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
