'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Hls from 'hls.js';
import { loadStoryboardSprite, toCloudflareImageUrl } from '@/lib/cdn';
import { createCloudflareFragmentLoader } from '@/lib/hlsCloudflareLoader';
import { useSettings } from '@/context/SettingsContext';
import { useToast } from '@/context/ToastContext';
import { getWebImage } from '@/lib/image';
import { SeasonPicker } from '@/components/player/SeasonPicker';
import { getResumeTimestamp, saveProgress } from '@/lib/progress';
import {
  configureNativeCasting,
  hasNativeAirPlayPicker,
  loadCastSdk,
  promptNativeCast,
  startCasting,
  stopCasting,
  subscribeCastSession,
} from '@/lib/cast';
import {
  buildOptionsFromHlsLevels,
  buildOptionsFromQualitySources,
  findLevelIndex,
  getLowerQualityOption,
  pickInitialQuality,
  type StreamQualityOption,
} from '@/lib/hlsQualities';
import {
  discoverStoryboard,
  discoverSubtitleTracks,
  findThumbnailCue,
  getStreamAssetBaseUrls,
  type ThumbnailCue,
} from '@/lib/streamVtt';
import { fetchAnimeStream, fetchPartnerStream, fetchRayquazaStream, type AnimeServerId, type PartnerStreamResponse, type StreamSubtitleTrack } from '@/lib/stream';
import type { DirectPlayerServer } from './PlayerSourceControls';
import type { PlayerControlId, SubtitleSettings } from '@/lib/settings';
import type { Episode, TVShowDetails } from '@/types/tmdb';

export interface PlaybackCommand {
  id: number;
  action: 'play' | 'pause' | 'seek';
  position: number;
  rate?: number;
  /** When false, do not seek — apply rate/play-state only (buffer-free drift correction). */
  seek?: boolean;
  /** Multiplier on the viewer's own playback rate (1 restores it). */
  rateAdjust?: number;
}

export interface PlaybackStateEvent {
  action: 'play' | 'pause' | 'seeked';
  position: number;
  rate: number;
  heartbeat?: boolean;
}

export interface MooviePlayerProps {
  title?: string;
  backdropPath?: string;
  posterPath?: string;
  mediaId: string | number;
  imdbId?: string;
  mediaType?: 'movie' | 'tv';
  preferredServer?: 'arceus' | 'giratina' | 'rayquaza' | 'dialga' | 'palkia' | 'zekrom' | 'reshiram' | 'kyurem';
  isAnime?: boolean;
  season?: number;
  episode?: number;
  releaseYear?: string;
  backHref?: string;
  canNextEpisode?: boolean;
  onNextEpisode?: () => void;
  seasons?: TVShowDetails['seasons'];
  episodes?: Episode[];
  episodesLoading?: boolean;
  onSeasonChange?: (season: number) => void;
  onSelectEpisode?: (episode: number) => void;
  onReady?: () => void;
  explicitServer?: boolean;
  audioVariantCommand?: { server: 'zekrom' | 'kyurem' | 'reshiram'; variantId?: string; at: number } | null;
  onAudioVariantChange?: (cmd: { server: 'zekrom' | 'kyurem' | 'reshiram'; variantId?: string }) => void;
  onUnavailable?: () => void;
  onActiveServerChange?: (server: DirectPlayerServer) => void;
  chatSplit?: { active: boolean; onToggle: () => void } | null;
  playbackCommand?: PlaybackCommand | null;
  onPlaybackStateChange?: (event: PlaybackStateEvent) => void;
}

const SUBTITLE_FONT_MAP: Record<string, string> = {
  default: 'var(--font-ui)',
  fraunces: 'var(--font-display)',
  'general-sans': "'General Sans', sans-serif",
  mono: 'var(--font-mono)',
  serif: 'Georgia, serif',
};

const SUBTITLE_FONT_OPTIONS: Array<{ value: SubtitleSettings['font']; label: string }> = [
  { value: 'default', label: 'Default' },
  { value: 'fraunces', label: 'Fraunces' },
  { value: 'general-sans', label: 'General Sans' },
  { value: 'mono', label: 'JetBrains Mono' },
  { value: 'serif', label: 'Classic Serif' },
];

const SUBTITLE_LANGUAGE_NAMES: Record<string, string> = {
  en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian', pt: 'Portuguese',
  ja: 'Japanese', ko: 'Korean', zh: 'Chinese', hi: 'Hindi', ar: 'Arabic', ru: 'Russian',
  nl: 'Dutch', pl: 'Polish', tr: 'Turkish', sv: 'Swedish', uk: 'Ukrainian', custom: 'Local file',
};
const SUBTITLE_LANGUAGE_FLAGS: Record<string, string> = {
  en: '🇬🇧', es: '🇪🇸', fr: '🇫🇷', de: '🇩🇪', it: '🇮🇹', pt: '🇵🇹', ja: '🇯🇵', ko: '🇰🇷',
  zh: '🇨🇳', hi: '🇮🇳', ar: '🇸🇦', ru: '🇷🇺', nl: '🇳🇱', pl: '🇵🇱', tr: '🇹🇷', sv: '🇸🇪', uk: '🇺🇦',
};

function subtitleLanguageMeta(code: string): { name: string; flag: string } {
  const normalized = code.toLowerCase().split(/[-_]/)[0];
  return {
    name: SUBTITLE_LANGUAGE_NAMES[normalized] || (code ? code.toUpperCase() : 'Unknown language'),
    flag: SUBTITLE_LANGUAGE_FLAGS[normalized] || '🌐',
  };
}

function languageMatches(preferred: string, language: string, label: string): boolean {
  if (!preferred || preferred === 'auto') return false;
  const code = language.toLowerCase().split(/[-_]/)[0];
  const wanted = preferred.toLowerCase().split(/[-_]/)[0];
  const name = SUBTITLE_LANGUAGE_NAMES[code]?.toLowerCase();
  return code === wanted || label.toLowerCase() === preferred.toLowerCase() || name === preferred.toLowerCase();
}

function getStreamHost(streamUrl: string | undefined): string {
  if (!streamUrl) return 'Not provided';
  try {
    return new URL(streamUrl).hostname;
  } catch {
    return 'Unavailable';
  }
}

function formatStreamExpiry(seconds: number | undefined): string {
  if (!seconds || seconds <= 0) return 'Not provided';
  if (seconds < 3600) return `About ${Math.ceil(seconds / 60)} min`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.ceil((seconds % 3600) / 60);
  return minutes ? `About ${hours}h ${minutes}m` : `About ${hours}h`;
}

function formatSubtitleOffset(seconds: number): string {
  if (seconds === 0) return '0s';
  return `${seconds > 0 ? '+' : '−'}${Math.abs(seconds)}s`;
}

function subtitleFileToVtt(contents: string, fileName: string): string {
  const normalized = contents.replace(/^\uFEFF/, '').replace(/\r/g, '');
  if (/\.vtt$/i.test(fileName) || /^WEBVTT(?:\s|$)/i.test(normalized)) return normalized;
  const body = normalized
    .replace(/^\d+\s*\n(?=\d{2}:\d{2}:\d{2}[,.]\d{3})/gm, '')
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
  return `WEBVTT\n\n${body}`;
}

type IntroDbSegmentKind = 'intro' | 'recap' | 'outro' | 'post_credits';
interface IntroDbSegment { kind: IntroDbSegmentKind; startMs: number; endMs: number | null; confidence?: number | null; submissionCount?: number | null; id: string; }
const INTRO_DB_SEGMENT_LABELS: Record<IntroDbSegmentKind, string> = { intro: 'Intro', recap: 'Recap', outro: 'Outro / end credits', post_credits: 'Post-credits' };

const SETTINGS_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const BUFFERING_MESSAGES = [
  'Hold on a sec — have some patience, I know something good is coming.',
  'Hold tight! The internet is doing its little cardio workout.',
  'Patience, my friend. Rome wasn’t buffered in a day.',
  'Easy there, speedster — the pixels are sprinting to catch up.',
  'Don’t touch that dial, the good part is still loading.',
  'One moment — even the projector needs a dramatic pause.',
  'The frame is catching its breath. We’ll be right back.',
  'A few pixels are taking the scenic route.',
  'Cue the dramatic pause while the stream catches up.',
  'The next scene is making an entrance.',
  'Almost there — the reel is turning.',
  'Just a moment while the picture settles in.',
];
const MOBILE_BUFFERING_MESSAGES = [
  'Hold on…',
  'Just buffering…',
  'Almost ready…',
  'Loading…',
  'One moment…',
  'Getting things ready…',
  'Finding the next frame…',
  'Starting soon…',
  'Nearly there…',
  'Settling in…',
];

function isTimeBuffered(video: HTMLVideoElement, time: number): boolean {
  const ranges = video.buffered;
  for (let i = 0; i < ranges.length; i += 1) {
    if (time >= ranges.start(i) && time <= ranges.end(i) - 0.25) return true;
  }
  return false;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

function PlayerControlIcon({
  id,
  isPlaying,
  isMuted,
  isFullscreen,
}: {
  id: PlayerControlId;
  isPlaying: boolean;
  isMuted: boolean;
  isFullscreen: boolean;
}) {
  switch (id) {
    case 'play':
      return isPlaying ? (
        <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path d="M8 5v14l11-7z" />
        </svg>
      );
    case 'rewind':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <path d="M11 19l-7-7 7-7M19 19l-7-7 7-7" />
        </svg>
      );
    case 'forward':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <path d="M13 19l7-7-7-7M5 19l7-7-7-7" />
        </svg>
      );
    case 'next':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path d="M5 4l10 8-10 8V4zm12 0h2v16h-2V4z" />
        </svg>
      );
    case 'volume':
      return isMuted ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <line x1="23" y1="9" x2="17" y2="15" />
          <line x1="17" y1="9" x2="23" y2="15" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        </svg>
      );
    case 'subtitles':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M7 15h4M13 15h4M7 11h2M11 11h6" />
        </svg>
      );
    case 'episodes':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case 'settings':
      return SETTINGS_ICON;
    case 'cast':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true">
          <path d="M1 18v3h3c0-1.66-1.34-3-3-3zm0-4v2c2.76 0 5 2.24 5 5h2c0-3.87-3.13-7-7-7zm0-4v2c4.97 0 9 4.03 9 9h2c0-6.08-4.92-11-11-11zm20-7H3c-1.1 0-2 .9-2 2v3h2V5h18v14h-7v2h7c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z" />
        </svg>
      );
    case 'fullscreen':
      return isFullscreen ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
        </svg>
      );
  }
}

export function MooviePlayer({
  title = 'Moovie Stream',
  backdropPath = '',
  posterPath = '',
  mediaId,
  imdbId,
  mediaType = 'movie',
  preferredServer = 'arceus',
  isAnime = false,
  explicitServer = false,
  audioVariantCommand = null,
  onAudioVariantChange,
  season = 1,
  episode = 1,
  releaseYear,
  backHref,
  canNextEpisode = false,
  onNextEpisode,
  seasons = [],
  episodes = [],
  episodesLoading = false,
  onSeasonChange,
  onSelectEpisode,
  onReady,
  onUnavailable,
  onActiveServerChange,
  chatSplit = null,
  playbackCommand = null,
  onPlaybackStateChange,
}: MooviePlayerProps) {
  const router = useRouter();
  const { settings, ready: settingsReady, updateSettings } = useSettings();
  const { addToast } = useToast();
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const tapTimerRef = useRef<number | null>(null);
  const cloudflareAssetFailuresRef = useRef(0);
  const cloudflarePlaybackKeyRef = useRef('');
  const hlsRef = useRef<Hls | null>(null);
  const selectedQualityRef = useRef<StreamQualityOption | null>(null);
  const qualityOptionsRef = useRef<StreamQualityOption[]>([]);
  const qualitySourcesRef = useRef<StreamQualityOption[]>([]);
  const manualQualitySelectionRef = useRef(false);
  const pendingResumeRef = useRef<{ time: number; shouldPlay: boolean } | null>(null);
  // Preserve the current position/play-state across manual server or
  // audio switches so the new stream resumes where the old one was.
  const captureResumePoint = useCallback(() => {
    const video = videoRef.current;
    const time = video?.currentTime || lastTimeRef.current || 0;
    if (time > 1) {
      pendingResumeRef.current = { time, shouldPlay: video ? !video.paused : false };
    }
  }, []);
  const lastTimeRef = useRef(0);
  const lastProgressSaveAtRef = useRef(0);
  const previewImageRef = useRef<HTMLImageElement>(null);
  const previewSpriteUrlRef = useRef<string | null>(null);
  const refreshSubtitleCueRef = useRef<(() => void) | null>(null);

  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [streamInfo, setStreamInfo] = useState<PartnerStreamResponse | null>(null);
  const [streamKey, setStreamKey] = useState(0);
  const [assetBaseUrls, setAssetBaseUrls] = useState<string[]>([]);
  const [qualityOptions, setQualityOptions] = useState<StreamQualityOption[]>([]);
  const [activeQualityLabel, setActiveQualityLabel] = useState<string | null>(null);
  const [audioTrackOptions, setAudioTrackOptions] = useState<Array<{ id: number; label: string; language: string }>>([]);
  const [rememberedAudioTracks, setRememberedAudioTracks] = useState<Array<{ label: string; language: string; server: string; variantId?: string }>>([]);
  const pendingAudioTrackRef = useRef<{ language: string; label: string } | null>(null);
  const [activeAudioTrack, setActiveAudioTrack] = useState(-1);
  const [subtitleTracks, setSubtitleTracks] = useState<StreamSubtitleTrack[]>([]);
  const [customSubtitleTracks, setCustomSubtitleTracks] = useState<StreamSubtitleTrack[]>([]);
  const customSubtitleTracksRef = useRef<StreamSubtitleTrack[]>([]);
  const [subtitleSearchResults, setSubtitleSearchResults] = useState<Array<{ fileId: number; language: string; release: string; fileName: string; hearingImpaired: boolean }>>([]);
  const [subtitleSearchBusy, setSubtitleSearchBusy] = useState(false);
  const [subtitleSearchError, setSubtitleSearchError] = useState('');
  const [subtitleLanguage, setSubtitleLanguage] = useState(
    settings.playback.preferredSubtitleLanguage === 'auto' ? 'en' : settings.playback.preferredSubtitleLanguage
  );
  const [subtitlePanelTab, setSubtitlePanelTab] = useState<'tracks' | 'appearance'>('tracks');
  const [subtitleSourceTab, setSubtitleSourceTab] = useState<'direct' | 'opensubtitles'>('direct');
  const [subtitleTrackFilter, setSubtitleTrackFilter] = useState('');
  const subtitleFileInputRef = useRef<HTMLInputElement>(null);
  const allSubtitleTracks = useMemo(
    () => [...(subtitleTracks.length > 0 ? subtitleTracks : streamInfo?.subtitles || []), ...customSubtitleTracks],
    [subtitleTracks, streamInfo?.subtitles, customSubtitleTracks]
  );
  const [activeSubLang, setActiveSubLang] = useState<string | null>(null);
  const [activeSubUrl, setActiveSubUrl] = useState<string | null>(null);
  const [activeCueText, setActiveCueText] = useState<string>('');
  const [introDbSegments, setIntroDbSegments] = useState<IntroDbSegment[]>([]);
  const introDbSkippedRef = useRef<Set<string>>(new Set());
  const [storyboardCues, setStoryboardCues] = useState<ThumbnailCue[]>([]);
  const [previewRatio, setPreviewRatio] = useState<number | null>(null);
  const [previewSpriteReady, setPreviewSpriteReady] = useState(false);
  const [vaultMessage, setVaultMessage] = useState<string | null>(null);
  const [resolving, setResolving] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(settings.playback.savedVolume);
  const [isMuted, setIsMuted] = useState(settings.playback.savedMuted);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [subtitlesOn, setSubtitlesOn] = useState(settings.playback.autoEnableSubtitles);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [episodePickerSeason, setEpisodePickerSeason] = useState(season);
  useEffect(() => setEpisodePickerSeason(season), [season]);
  const episodeTriggerRef = useRef<HTMLButtonElement>(null);
  const activeEpisodeRef = useRef<HTMLButtonElement>(null);
  const [settingsView, setSettingsView] = useState<'main' | 'server' | 'quality' | 'subtitles' | 'speed' | 'introdb' | 'audio' | 'episodes'>('main');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [seekFeedback, setSeekFeedback] = useState<string | null>(null);
  const [videoError, setVideoError] = useState(false);
  // Zekrom (NetMirror) now plays browser-direct (see /api/anime/
  // resolve direct mode) because its media CDN throttles our VPS
  // IP. Set true again only if direct playback misbehaves.
  const ZEKROM_HIDDEN = false;
  const [activeServer, setActiveServer] = useState<'arceus' | 'giratina' | 'rayquaza' | 'dialga' | 'palkia' | 'zekrom' | 'reshiram' | 'kyurem'>('arceus');
  const [animeAudio, setAnimeAudio] = useState<'sub' | 'dub'>('sub');
  const [zekromVariantId, setZekromVariantId] = useState<string | null>(null);
  const [kyuremVariantId, setKyuremVariantId] = useState<string | null>(null);
  const lastAudioCmdAtRef = useRef(0);
  useEffect(() => {
    if (!audioVariantCommand || audioVariantCommand.at === lastAudioCmdAtRef.current) return;
    lastAudioCmdAtRef.current = audioVariantCommand.at;
    const { server, variantId } = audioVariantCommand;
    if (server === 'zekrom' && activeServer === 'zekrom' && variantId && zekromVariantId === variantId) return;
    if (server === 'kyurem' && activeServer === 'kyurem' && variantId && kyuremVariantId === variantId) return;
    if (server === 'reshiram' && activeServer === 'reshiram') return;
    if (ZEKROM_HIDDEN && server === 'zekrom') return;
    if (server === 'zekrom') setZekromVariantId(variantId || null);
    if (server === 'kyurem') setKyuremVariantId(variantId || null);
    void loadAnimeServer(server, animeAudio, variantId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioVariantCommand]);
  const [kyuremAudioOptions, setKyuremAudioOptions] = useState<Array<{ label: string; variantId: string }> | null>(null);
  const kyuremOptionsFetchRef = useRef<string | null>(null);
  const [zekromAudioOptions, setZekromAudioOptions] = useState<Array<{ label: string; variantId: string }> | null>(null);
  const zekromOptionsFetchRef = useRef<string | null>(null);
  const [reshiramAvailable, setReshiramAvailable] = useState(false);
  const reshiramOptionsFetchRef = useRef<string | null>(null);
  const explicitPickRef = useRef(false);
  const manualLoadSeqRef = useRef(0);
  const animeAudioInitRef = useRef(false);
  useEffect(() => {
    if (settingsReady && !animeAudioInitRef.current) {
      animeAudioInitRef.current = true;
      setAnimeAudio(settings.animeDefaultAudio === 'dub' ? 'dub' : 'sub');
    }
  }, [settingsReady, settings.animeDefaultAudio]);

  // Zekrom audio variants reset per title.
  useEffect(() => {
    setZekromAudioOptions(null);
    zekromOptionsFetchRef.current = null;
    setReshiramAvailable(false);
    reshiramOptionsFetchRef.current = null;
    setKyuremAudioOptions(null);
    kyuremOptionsFetchRef.current = null;
    setRememberedAudioTracks([]);
    pendingAudioTrackRef.current = null;
  }, [mediaId, mediaType, season, episode]);

  // Populate Zekrom/Kyurem/Reshiram audio variants as soon as the
  // title loads (whatever direct server is playing), so they are
  // already in the Audio menu by the time the user opens it.
  useEffect(() => {
    const cacheKey = `${mediaId}:${mediaType}:${season}:${episode}`;
    if (activeServer !== 'reshiram' && reshiramOptionsFetchRef.current !== cacheKey) {
      reshiramOptionsFetchRef.current = cacheKey;
      const absoluteEpisodeForReshiram =
        seasons.filter((s) => s.season_number > 0 && s.season_number < season).reduce((sum, s) => sum + (s.episode_count || 0), 0) + episode;
      void fetchAnimeStream('reshiram', {
        tmdbId: mediaId,
        title,
        type: mediaType,
        season,
        episode,
        absoluteEpisode: absoluteEpisodeForReshiram,
        audio: animeAudio,
      }).then(({ data }) => {
        if (data?.success && data.streamUrl) setReshiramAvailable(true);
      }).catch(() => {});
    }
    if ((activeServer !== 'kyurem' || !streamInfo?.audioOptions?.length) && kyuremOptionsFetchRef.current !== cacheKey) {
      kyuremOptionsFetchRef.current = cacheKey;
      const absoluteEpisodeForKyurem =
        seasons.filter((s) => s.season_number > 0 && s.season_number < season).reduce((sum, s) => sum + (s.episode_count || 0), 0) + episode;
      void fetchAnimeStream('kyurem', {
        tmdbId: mediaId,
        title,
        type: mediaType,
        season,
        episode,
        absoluteEpisode: absoluteEpisodeForKyurem,
        audio: animeAudio,
        ...(kyuremVariantId ? { variantId: kyuremVariantId } : {}),
      }).then(({ data }) => {
        if (kyuremOptionsFetchRef.current !== cacheKey) return;
        if (data?.audioOptions?.length) setKyuremAudioOptions(data.audioOptions);
        else if (data?.success) {
          setKyuremAudioOptions(null);
          // Allow a retry next time the menu opens / stream changes.
          kyuremOptionsFetchRef.current = null;
        }
      }).catch(() => {});
    }
    if (ZEKROM_HIDDEN) return;
    if (activeServer === 'zekrom' && streamInfo?.audioOptions?.length) return;
    if (zekromOptionsFetchRef.current === cacheKey) return;
    zekromOptionsFetchRef.current = cacheKey;
    const absoluteEpisode =
      seasons.filter((s) => s.season_number > 0 && s.season_number < season).reduce((sum, s) => sum + (s.episode_count || 0), 0) + episode;
    void fetchAnimeStream('zekrom', {
      tmdbId: mediaId,
      title,
      type: mediaType,
      season,
      episode,
      absoluteEpisode,
      audio: animeAudio,
      ...(zekromVariantId ? { variantId: zekromVariantId } : {}),
    }).then(({ data }) => {
      // No cleanup-cancel: re-renders during playback must not discard
      // the result. The cache ref (cleared per title) is the guard.
      if (zekromOptionsFetchRef.current !== cacheKey) return;
      if (data?.audioOptions?.length) {
        setZekromAudioOptions(data.audioOptions);
      } else {
        // Allow a retry next time the menu opens.
        zekromOptionsFetchRef.current = null;
      }
    }).catch(() => {
      if (zekromOptionsFetchRef.current === cacheKey) zekromOptionsFetchRef.current = null;
    });
  }, [activeServer, mediaId, mediaType, season, episode, settingsOpen, settingsView]);
  const applyingRemoteRef = useRef(false);
  const lastSyncReportRef = useRef(0);

  const reportPlayback = (action: PlaybackStateEvent['action']) => {
    if (applyingRemoteRef.current || !onPlaybackStateChange) return;
    const v = videoRef.current;
    if (!v) return;
    onPlaybackStateChange({ action, position: v.currentTime || 0, rate: v.playbackRate || 1 });
  };

  const reportHeartbeat = () => {
    if (applyingRemoteRef.current || !onPlaybackStateChange) return;
    const now = Date.now();
    if (now - lastSyncReportRef.current < 5000) return;
    lastSyncReportRef.current = now;
    const v = videoRef.current;
    if (!v) return;
    onPlaybackStateChange({ action: 'play', position: v.currentTime || 0, rate: v.playbackRate || 1, heartbeat: true });
  };

  // Remote playback commands (Watch Together host sync). Seeks are only
  // issued by the parent when drift exceeds tolerance, so applying them
  // directly is safe; `seek` preserves the current play state.
  useEffect(() => {
    if (!playbackCommand) return;
    const v = videoRef.current;
    if (!v) return;
    const apply = () => {
      applyingRemoteRef.current = true;
      try {
        if (playbackCommand.seek !== false && Number.isFinite(playbackCommand.position)) {
          try { v.currentTime = Math.max(0, playbackCommand.position); } catch { /* not seekable yet */ }
        }
        if (playbackCommand.rateAdjust) v.playbackRate = playbackRate * playbackCommand.rateAdjust;
        else if (playbackCommand.rate) v.playbackRate = playbackCommand.rate;
        if (playbackCommand.action === 'play') void v.play().catch(() => {});
        else if (playbackCommand.action === 'pause') v.pause();
      } catch {
        // ignore apply errors (stream not ready)
      } finally {
        window.setTimeout(() => { applyingRemoteRef.current = false; }, 800);
      }
    };
    if (v.readyState >= 1) {
      apply();
      return;
    }
    const onMeta = () => apply();
    v.addEventListener('loadedmetadata', onMeta, { once: true });
    return () => v.removeEventListener('loadedmetadata', onMeta);
  }, [playbackCommand]);
  const serverPillsRef = useRef<HTMLDivElement>(null);

  // Tell the surrounding source panels which server is actually playing
  // (auto-fallbacks switch it without the preferred-server state changing).
  useEffect(() => {
    onActiveServerChange?.(activeServer);
  }, [activeServer, onActiveServerChange]);

  // Keep the active server row visible in the vertical server list.
  useEffect(() => {
    if (!settingsOpen || settingsView !== 'server') return;
    const container = serverPillsRef.current;
    const btn = container?.querySelector<HTMLElement>('.moovie-player__pill.is-active');
    if (!container || !btn) return;
    const cRect = container.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    if (bRect.top >= cRect.top && bRect.bottom <= cRect.bottom) return;
    const target = container.scrollTop + (bRect.top - cRect.top) - (container.clientHeight - bRect.height) / 2;
    container.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
  }, [settingsOpen, settingsView, activeServer]);
  const giratinaTriedRef = useRef(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [bufferingMsgIndex, setBufferingMsgIndex] = useState(0);
  const [castSessionActive, setCastSessionActive] = useState(false);
  const [wirelessPlaybackActive, setWirelessPlaybackActive] = useState(false);
  const [castBusy, setCastBusy] = useState(false);
  const isCasting = castSessionActive || wirelessPlaybackActive;

  useEffect(() => {
    if (!settingsReady || !settings.playback.rememberVolume) return;
    setVolume(settings.playback.savedVolume);
    setIsMuted(settings.playback.savedMuted);
  }, [settingsReady, settings.playback.rememberVolume, settings.playback.savedVolume, settings.playback.savedMuted]);

  const persistPlaybackProgress = useCallback((video = videoRef.current) => {
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    saveProgress(mediaId, mediaType, video.currentTime, video.duration, season, episode);
    lastProgressSaveAtRef.current = Date.now();
    window.dispatchEvent(new Event('moovie:progress-updated'));
  }, [episode, mediaId, mediaType, season]);

  const requestPlayback = useCallback((video: HTMLVideoElement) => {
    const attempt = video.play();
    if (!attempt) return;
    attempt
      .then(() => setAutoplayBlocked(false))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        if (video.paused) setAutoplayBlocked(true);
      });
  }, []);

  useEffect(() => {
    const saveWhenLeaving = () => persistPlaybackProgress();
    const saveWhenHidden = () => {
      if (document.visibilityState === 'hidden') saveWhenLeaving();
    };
    window.addEventListener('pagehide', saveWhenLeaving);
    document.addEventListener('visibilitychange', saveWhenHidden);
    return () => {
      saveWhenLeaving();
      window.removeEventListener('pagehide', saveWhenLeaving);
      document.removeEventListener('visibilitychange', saveWhenHidden);
    };
  }, [persistPlaybackProgress]);

  const handlePlaybackError = useCallback(() => {
    // Rapid source switches abort the old stream (MEDIA_ERR_ABORTED);
    // that is not a failure of the stream just switched to.
    if (videoRef.current?.error?.code === 1) return;
    setIsBuffering(false);
    setResolving(false);
    if (explicitServer || explicitPickRef.current) {
      setVideoError(true);
      return;
    }
    if (activeServer === 'arceus' && !giratinaTriedRef.current) {
      const video = videoRef.current;
      const resumeTime = video?.currentTime || lastTimeRef.current;
      if (resumeTime > 0) {
        pendingResumeRef.current = { time: resumeTime, shouldPlay: video ? !video.paused : !settings.playback.lowDataMode };
      }
      giratinaTriedRef.current = true;
      setResolving(true);
      void fetchRayquazaStream(mediaId, mediaType, season, episode).then(({ data }) => {
        setStreamInfo(data);
        if (data?.success && data.streamUrl) {
          setActiveServer('giratina');
          setVideoError(false);
          setStreamUrl(data.streamUrl);
          setIsBuffering(true);
          setQualityOptions([]);
          setActiveQualityLabel(data.quality || 'Auto');
          setSubtitleTracks(data.subtitles || []);
          setAssetBaseUrls(getStreamAssetBaseUrls(data.streamUrl, []));
        } else {
          setVideoError(true);
        }
      }).catch(() => setVideoError(true)).finally(() => setResolving(false));
      return;
    }
    setVideoError(true);
  }, [activeServer, episode, mediaId, mediaType, season, settings.playback.lowDataMode, explicitServer]);

  const updateSubtitleSettings = useCallback(
    (patch: Partial<SubtitleSettings>) => {
      updateSettings((prev) => ({
        ...prev,
        subtitles: { ...prev.subtitles, ...patch },
      }));
    },
    [updateSettings]
  );

  const addSubtitleText = useCallback((text: string, name: string, language: string) => {
    const url = URL.createObjectURL(new Blob([subtitleFileToVtt(text, name)], { type: 'text/vtt;charset=utf-8' }));
    const track = { url, lang: language, label: name.replace(/\.(srt|vtt)$/i, '') || 'Custom subtitle' };
    setCustomSubtitleTracks((current) => [...current.filter((item) => item.url !== url), track]);
    setActiveSubLang(language);
    setActiveSubUrl(url);
    setSubtitlesOn(true);
    updateSettings((prev) => ({ ...prev, playback: { ...prev.playback, preferredSubtitleLanguage: language } }));
  }, [updateSettings]);

  useEffect(() => { customSubtitleTracksRef.current = customSubtitleTracks; }, [customSubtitleTracks]);
  useEffect(() => () => customSubtitleTracksRef.current.forEach((track) => URL.revokeObjectURL(track.url)), []);

  const searchOpenSubtitles = async () => {
    setSubtitleSearchBusy(true);
    setSubtitleSearchError('');
    setSubtitleSearchResults([]);
    const params = new URLSearchParams({ tmdb_id: String(mediaId), type: mediaType === 'tv' ? 'episode' : 'movie', languages: subtitleLanguage });
    if (mediaType === 'tv') {
      params.set('season_number', String(season));
      params.set('episode_number', String(episode));
    }
    try {
      const response = await fetch(`/api/subtitles/opensubtitles?${params}`);
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error || 'OpenSubtitles search failed.');
      setSubtitleSearchResults(payload?.results || []);
      if (!payload?.results?.length) setSubtitleSearchError('No subtitles found for this language.');
    } catch (error) {
      setSubtitleSearchError(error instanceof Error ? error.message : 'OpenSubtitles search failed.');
    } finally { setSubtitleSearchBusy(false); }
  };

  const downloadOpenSubtitle = async (result: { fileId: number; language: string; fileName: string }) => {
    setSubtitleSearchBusy(true);
    setSubtitleSearchError('');
    try {
      const response = await fetch('/api/subtitles/opensubtitles/download', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fileId: result.fileId }) });
      const payload = await response.json().catch(() => null);
      if (!response.ok || typeof payload?.text !== 'string') throw new Error(payload?.error || 'Subtitle download failed.');
      addSubtitleText(payload.text, result.fileName, result.language || 'en');
      setSettingsOpen(false);
    } catch (error) { setSubtitleSearchError(error instanceof Error ? error.message : 'Subtitle download failed.'); }
    finally { setSubtitleSearchBusy(false); }
  };

  const visibleControls = useMemo(
    () => settings.playback.playerControls.filter((c) => c.visible),
    [settings.playback.playerControls]
  );

  const bgImage = backdropPath
    ? getWebImage(backdropPath, 'large')
    : posterPath
    ? getWebImage(posterPath, 'medium')
    : '';

  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  const onUnavailableRef = useRef(onUnavailable);
  const unavailableNotifiedRef = useRef(false);
  useEffect(() => {
    onUnavailableRef.current = onUnavailable;
  }, [onUnavailable]);

  useEffect(() => {
    if (!videoError || resolving || unavailableNotifiedRef.current) return;
    // Explicitly chosen servers never auto-switch: the player error UI
    // (with the server pills) is the end of the road for those.
    if (explicitServer || explicitPickRef.current) return;
    unavailableNotifiedRef.current = true;
    onUnavailableRef.current?.();
  }, [resolving, videoError, explicitServer]);

  useEffect(() => {
    let cancelled = false;
    const playbackKey = `${mediaType}:${mediaId}:${season}:${episode}`;
    if (cloudflarePlaybackKeyRef.current !== playbackKey) {
      cloudflarePlaybackKeyRef.current = playbackKey;
      cloudflareAssetFailuresRef.current = 0;
    }
    selectedQualityRef.current = null;
    qualitySourcesRef.current = [];
    manualQualitySelectionRef.current = false;
    pendingResumeRef.current = null;
    unavailableNotifiedRef.current = false;
    lastTimeRef.current = 0;
    setResolving(true);
    setVideoError(false);
    setActiveServer(preferredServer);
    giratinaTriedRef.current = false;
    setIsBuffering(false);
    setIsPlaying(false);
    setAutoplayBlocked(false);
    setStreamUrl(null);
    setStreamInfo(null);
    setAssetBaseUrls([]);
    setCurrentTime(0);
    setDuration(0);
    qualityOptionsRef.current = [];
    setQualityOptions([]);
    setActiveQualityLabel(null);
    setSubtitleTracks([]);
    setActiveSubLang(null);
    setActiveSubUrl(null);
    setActiveCueText('');
    setIntroDbSegments([]);
    introDbSkippedRef.current.clear();
    setStoryboardCues([]);
    setPreviewRatio(null);
    setPreviewSpriteReady(false);
    previewSpriteUrlRef.current = null;
    setSubtitlesOn(settings.playback.autoEnableSubtitles);
    setVaultMessage(null);
    const resumeAt = getResumeTimestamp(mediaId, mediaType, season, episode);

    async function loadStream() {
      if (preferredServer === 'rayquaza' || preferredServer === 'dialga' || preferredServer === 'palkia' || preferredServer === 'zekrom' || preferredServer === 'reshiram' || preferredServer === 'kyurem') {
        await loadAnimeServer(preferredServer);
        return;
      }
      if (preferredServer === 'giratina') {
        giratinaTriedRef.current = true;
        const giratina = await fetchRayquazaStream(mediaId, mediaType, season, episode);
        if (cancelled) return;
        setStreamInfo(giratina.data);
        if (giratina.data?.success && giratina.data.streamUrl) {
          if (resumeAt > 0) pendingResumeRef.current = { time: resumeAt, shouldPlay: !settings.playback.lowDataMode };
          setStreamUrl(giratina.data.streamUrl);
          setIsBuffering(true);
          setQualityOptions([]);
          setActiveQualityLabel(giratina.data.quality || 'Auto');
          setSubtitleTracks(giratina.data.subtitles || []);
          setAssetBaseUrls(getStreamAssetBaseUrls(giratina.data.streamUrl, []));
          return;
        }
        // Giratina failed: fall through to the other direct servers
        // instead of dying straight to the embed fallback.
        if (!ZEKROM_HIDDEN) {
          const gZekromOk = await tryLoadAnimeServer('zekrom', animeAudio, zekromVariantId || undefined);
          if (cancelled) return;
          if (gZekromOk) return;
        }
        const gReshiramOk = await tryLoadAnimeServer('reshiram', animeAudio);
        if (cancelled) return;
        if (gReshiramOk) return;
        const gKyuremOk = await tryLoadAnimeServer('kyurem', animeAudio, kyuremVariantId || undefined);
        if (cancelled) return;
        if (gKyuremOk) return;
        if (isAnime) {
          for (const server of ['rayquaza', 'dialga', 'palkia'] as const) {
            const ok = await tryLoadAnimeServer(server, animeAudio);
            if (cancelled) return;
            if (ok) return;
          }
        }
        setVideoError(true);
        return;
      }
      const partner = await fetchPartnerStream(mediaId, mediaType, season, episode);
      if (cancelled) return;
      setStreamInfo(partner.data);
      if (partner.data?.success && partner.data.streamUrl) {
        const primaryStreamUrl = partner.data.streamUrl;
        const qualitySources = partner.data.qualitySources || [];
        // Start playback as soon as the API answers. The old flow awaited a
        // master-playlist probe before touching the video element, which added
        // 1-4s of dead time (the CDN manifest can be slow on a cold edge).
        // hls.js reports the real variants on MANIFEST_PARSED and the source
        // list below is enough to pick the preferred mirror up front.
        setAssetBaseUrls(
          getStreamAssetBaseUrls(
            primaryStreamUrl,
            qualitySources.map((source) => source.streamUrl)
          )
        );
        const sourceOptions = buildOptionsFromQualitySources(
          primaryStreamUrl,
          partner.data.quality,
          qualitySources
        );
        const initialQuality = pickInitialQuality(
          sourceOptions,
          settings.playback.lowDataMode,
          settings.playback.defaultQuality
        );
        qualitySourcesRef.current = sourceOptions;
        selectedQualityRef.current = initialQuality;
        qualityOptionsRef.current = sourceOptions;
        setQualityOptions(sourceOptions);
        setActiveQualityLabel(initialQuality?.label || null);
        if (resumeAt > 0) pendingResumeRef.current = { time: resumeAt, shouldPlay: !settings.playback.lowDataMode };
        setStreamUrl(initialQuality?.streamUrl || primaryStreamUrl);
        setIsBuffering(true);
        const subs = partner.data.subtitles || [];
        // Streamly currently returns an empty list; keep tracks already
        // discovered from the CDN instead of wiping them.
        if (subs.length > 0) {
          setSubtitleTracks(subs);
          const defaultSub = subs.find((s) => s.default) || subs[0] || null;
          if (defaultSub && (settings.playback.autoEnableSubtitles || defaultSub.default)) {
            setActiveSubLang(defaultSub.lang);
            setActiveSubUrl(defaultSub.url);
            if (settings.playback.autoEnableSubtitles) setSubtitlesOn(true);
          }
        }
        return;
      }

      if (partner.status === 404) {
        setVaultMessage('This title is not available in the stream vault yet.');
      } else if (partner.status === 429) {
        setVaultMessage('Stream rate limit reached — please wait a moment and try again.');
      } else if (partner.data?.error) {
        setVaultMessage(partner.data.error);
      }
      setStreamUrl(null);
      if (explicitServer || explicitPickRef.current) {
        setVideoError(true);
        return;
      }
      const giratina = await fetchRayquazaStream(mediaId, mediaType, season, episode);
      if (cancelled) return;
      setStreamInfo(giratina.data);
      if (giratina.data?.success && giratina.data.streamUrl) {
        setActiveServer('giratina');
        if (resumeAt > 0) pendingResumeRef.current = { time: resumeAt, shouldPlay: !settings.playback.lowDataMode };
        setStreamUrl(giratina.data.streamUrl);
        setIsBuffering(true);
        setQualityOptions([]);
        setActiveQualityLabel(giratina.data.quality || 'Auto');
        setSubtitleTracks(giratina.data.subtitles || []);
        setAssetBaseUrls(getStreamAssetBaseUrls(giratina.data.streamUrl, []));
        return;
      }
      if (!ZEKROM_HIDDEN) {
        const zekromOk = await tryLoadAnimeServer('zekrom', animeAudio, zekromVariantId || undefined);
        if (cancelled) return;
        if (zekromOk) return;
      }
      {
        const reshiramOk = await tryLoadAnimeServer('reshiram', animeAudio);
        if (cancelled) return;
        if (reshiramOk) return;
        const kyuremOk = await tryLoadAnimeServer('kyurem', animeAudio, kyuremVariantId || undefined);
        if (cancelled) return;
        if (kyuremOk) return;
      }
      if (isAnime) {
        for (const server of ['rayquaza', 'dialga', 'palkia'] as const) {
          const ok = await tryLoadAnimeServer(server, animeAudio);
          if (cancelled) return;
          if (ok) return;
        }
      }
      setVideoError(true);
    }

    loadStream()
      .catch(() => {
        if (cancelled) return;
        if (explicitServer || explicitPickRef.current) {
          setVideoError(true);
          return undefined;
        }
        setStreamUrl(null);
        giratinaTriedRef.current = true;
        return fetchRayquazaStream(mediaId, mediaType, season, episode).then(({ data }) => {
          if (cancelled) return;
          setStreamInfo(data);
          if (data?.success && data.streamUrl) {
            setActiveServer('giratina');
            if (resumeAt > 0) pendingResumeRef.current = { time: resumeAt, shouldPlay: !settings.playback.lowDataMode };
            setStreamUrl(data.streamUrl);
            setIsBuffering(true);
            setQualityOptions([]);
            setActiveQualityLabel(data.quality || 'Auto');
            setSubtitleTracks(data.subtitles || []);
            setAssetBaseUrls(getStreamAssetBaseUrls(data.streamUrl, []));
          } else setVideoError(true);
        }).catch(() => { if (!cancelled) setVideoError(true); });
      })
      .finally(() => {
        if (!cancelled) {
          setResolving(false);
          onReadyRef.current?.();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [mediaId, mediaType, season, episode, preferredServer, settings.playback.autoEnableSubtitles]);

  useEffect(() => {
    if (!streamUrl || !imdbId) {
      setIntroDbSegments([]);
      return;
    }
    const controller = new AbortController();
    let cancelled = false;
    const params = new URLSearchParams({ imdbId, type: mediaType });
    if (mediaType === 'tv') {
      params.set('season', String(season));
      params.set('episode', String(episode));
    }
    fetch(`/api/introdb/segments?${params}`, { signal: controller.signal, cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => {
        if (cancelled) return;
        const data = payload?.data;
        const segments = (['intro', 'recap', 'outro', 'post_credits'] as const).flatMap((kind) => {
          const segment = data?.[kind];
          if (!segment || !Number.isFinite(segment.start_ms) || (segment.end_ms !== null && !Number.isFinite(segment.end_ms))) return [];
          const normalized = { kind, startMs: Number(segment.start_ms), endMs: segment.end_ms === null ? null : Number(segment.end_ms), confidence: segment.confidence, submissionCount: segment.submission_count, id: kind };
          return normalized.endMs === null || normalized.endMs > normalized.startMs ? [normalized] : [];
        });
        setIntroDbSegments(segments);
      })
      .catch(() => {});
    return () => { cancelled = true; controller.abort(); };
  }, [episode, imdbId, mediaType, season, streamUrl]);

  useEffect(() => {
    if (!settings.playback.autoSkipSegments || duration <= 0 || introDbSegments.length === 0) return;
    const segment = introDbSegments.find((item) => {
      const start = item.startMs / 1000;
      const end = item.endMs === null ? duration : item.endMs / 1000;
      return currentTime >= start && currentTime < end && !introDbSkippedRef.current.has(item.id);
    });
    if (!segment) return;
    const end = segment.endMs === null ? duration : segment.endMs / 1000;
    if (end <= currentTime + 0.25) return;
    introDbSkippedRef.current.add(segment.id);
    if (videoRef.current) videoRef.current.currentTime = Math.min(end + 0.15, duration);
    setCurrentTime(Math.min(end + 0.15, duration));
  }, [currentTime, duration, introDbSegments, settings.playback.autoSkipSegments]);

  useEffect(() => {
    if (!settings.playback.pauseOnTabSwitch) return;
    const handleVisibilityChange = () => {
      if (!document.hidden) return;
      const video = videoRef.current;
      if (video && !video.paused) {
        video.pause();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [settings.playback.pauseOnTabSwitch]);

  useEffect(() => {
    if (assetBaseUrls.length === 0) return;
    const controller = new AbortController();
    let cancelled = false;

    setStoryboardCues([]);
    setPreviewRatio(null);

    discoverStoryboard(assetBaseUrls, { signal: controller.signal })
      .then((cues) => {
        if (!cancelled && cues.length > 0) setStoryboardCues(cues);
      })
      .catch(() => {});

    // Arceus often returns an empty `subtitles` array even when language VTTs
    // exist beside the stream. Discover those tracks in the background so
    // playback starts immediately and unavailable files never appear in UI.
    discoverSubtitleTracks(assetBaseUrls[0], {
      signal: controller.signal,
      restDelayMs: 4000,
      onProgress: (tracks) => {
        if (cancelled) return;
        setSubtitleTracks((current) => {
          const knownUrls = new Set(current.map((track) => track.url));
          return [...current, ...tracks.filter((track) => !knownUrls.has(track.url))];
        });
        setActiveSubLang((previous) => {
          if (previous && tracks.some((track) => track.lang === previous)) return previous;
          const preferred = tracks.find((track) => track.lang === 'en') || tracks[0] || null;
          return preferred?.lang || previous;
        });
        setActiveSubUrl((previous) => {
          if (previous && tracks.some((track) => track.url === previous)) return previous;
          return (tracks.find((track) => track.lang === 'en') || tracks[0])?.url || previous;
        });
      },
    }).catch(() => {});



    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [assetBaseUrls]);

  const tryLoadAnimeServer = async (server: AnimeServerId, audio: 'sub' | 'dub', variantId?: string, isCurrent?: () => boolean): Promise<boolean> => {
    const absoluteEpisode =
      seasons
        .filter((s) => s.season_number > 0 && s.season_number < season)
        .reduce((sum, s) => sum + (s.episode_count || 0), 0) + episode;
    try {
      const { data } = await fetchAnimeStream(server, {
        tmdbId: mediaId,
        title,
        type: mediaType,
        season,
        episode,
        absoluteEpisode,
        audio,
        ...(variantId ? { variantId } : {}),
      });
      if (isCurrent && !isCurrent()) return false;
      setStreamInfo(data);
      if (data?.success && data.streamUrl) {
        setActiveServer(server);
        if (server === 'zekrom') setZekromVariantId(data.audioVariantId || variantId || null);
        if (server === 'kyurem') setKyuremVariantId(data.audioVariantId || variantId || null);
        setStreamUrl(data.streamUrl);
        setIsBuffering(true);
        setQualityOptions([]);
        setActiveQualityLabel(data.quality || 'Auto');
        setSubtitleTracks(data.subtitles || []);
        setAssetBaseUrls(getStreamAssetBaseUrls(data.streamUrl, []));
        setStreamKey((key) => key + 1);
        if (audio === 'dub' && data.hasDub === false) {
          addToast('English dub unavailable on this server — showing Sub.', 'info');
        }
        return true;
      }
      if (isCurrent && !isCurrent()) return false;
      setVaultMessage(data?.error || 'This server has no stream for this title.');
      return false;
    } catch {
      if (isCurrent && !isCurrent()) return false;
      setVaultMessage('This server could not load this title.');
      return false;
    }
  };

  const loadAnimeServer = async (server: AnimeServerId, audioOverride?: 'sub' | 'dub', variantId?: string) => {
    const audio = audioOverride ?? animeAudio;
    explicitPickRef.current = true;
    const seq = ++manualLoadSeqRef.current;
    captureResumePoint();
    // NOTE: activeServer only switches on success (inside
    // tryLoadAnimeServer). Flipping it here made the Audio menu read
    // options from the previous server's streamInfo while loading,
    // so the clicked pill briefly vanished.
    setVideoError(false);
    setResolving(true);
    setVaultMessage(null);
    const ok = await tryLoadAnimeServer(server, audio, variantId, () => manualLoadSeqRef.current === seq);
    if (manualLoadSeqRef.current !== seq) return;
    if (!ok) setVideoError(true);
    setResolving(false);
    // Clear any parent loading overlay (e.g. StreamFrame) after
    // manual server/audio switches, not just the initial load.
    onReadyRef.current?.();
  };

  const reloadArceus = async (force = false) => {
    explicitPickRef.current = true;
    const seq = ++manualLoadSeqRef.current;
    setActiveServer('arceus');
    giratinaTriedRef.current = false;
    if (!force && streamUrl && !videoError) return;
    setResolving(true);
    setVideoError(false);
    setVaultMessage(null);
    captureResumePoint();
    try {
      const partner = await fetchPartnerStream(mediaId, mediaType, season, episode);
      if (manualLoadSeqRef.current !== seq) return;
      setStreamInfo(partner.data);
      if (partner.data?.success && partner.data.streamUrl) {
        const primaryStreamUrl = partner.data.streamUrl;
        const qualitySources = partner.data.qualitySources || [];
        setAssetBaseUrls(
          getStreamAssetBaseUrls(
            primaryStreamUrl,
            qualitySources.map((source) => source.streamUrl)
          )
        );
        const sourceOptions = buildOptionsFromQualitySources(
          primaryStreamUrl,
          partner.data.quality,
          qualitySources
        );
        const initialQuality = pickInitialQuality(
          sourceOptions,
          settings.playback.lowDataMode,
          settings.playback.defaultQuality
        );
        qualitySourcesRef.current = sourceOptions;
        manualQualitySelectionRef.current = false;
        selectedQualityRef.current = initialQuality;
        qualityOptionsRef.current = sourceOptions;
        setQualityOptions(sourceOptions);
        setActiveQualityLabel(initialQuality?.label || null);
        const subs = partner.data.subtitles || [];
        if (subs.length > 0) {
          setSubtitleTracks(subs);
          const defaultSub = subs.find((s) => s.default) || subs[0] || null;
          if (defaultSub && (settings.playback.autoEnableSubtitles || defaultSub.default)) {
            setActiveSubLang(defaultSub.lang);
            setActiveSubUrl(defaultSub.url);
            if (settings.playback.autoEnableSubtitles) setSubtitlesOn(true);
          }
        }
        setStreamUrl(initialQuality?.streamUrl || primaryStreamUrl);
        setIsBuffering(true);
        setStreamKey((key) => key + 1);
        return;
      }
      if (partner.status === 404) {
        setVaultMessage('This title is not available in the stream vault yet.');
      } else if (partner.status === 429) {
        setVaultMessage('Stream rate limit reached — please wait a moment and try again.');
      } else {
        setVaultMessage(partner.data?.error || 'Arceus has no stream for this title.');
      }
      setStreamUrl(null);
      setVideoError(true);
      setVideoError(true);
    } catch {
      setVaultMessage('Arceus could not load this title.');
      setVideoError(true);
      setVideoError(true);
    } finally {
      setResolving(false);
    }
  };

  const switchToRememberedAudioTrack = (track: { label: string; language: string; server: string; variantId?: string }) => {
    pendingAudioTrackRef.current = { language: track.language, label: track.label };
    if (track.server === 'zekrom' || track.server === 'kyurem') {
      onAudioVariantChange?.({ server: track.server, variantId: track.variantId });
      void loadAnimeServer(track.server, animeAudio, track.variantId);
    } else if (track.server === 'reshiram' || track.server === 'rayquaza' || track.server === 'dialga' || track.server === 'palkia') {
      void loadAnimeServer(track.server, animeAudio, track.variantId);
    } else if (track.server === 'arceus') {
      void reloadArceus(true);
    } else if (track.server === 'giratina') {
      explicitPickRef.current = true;
      captureResumePoint();
      const seq = ++manualLoadSeqRef.current;
      setVideoError(false);
      setResolving(true);
      void fetchRayquazaStream(mediaId, mediaType, season, episode).then(({ data }) => {
        if (manualLoadSeqRef.current !== seq) return;
        setStreamInfo(data);
        if (data?.success && data.streamUrl) {
          setActiveServer('giratina');
          setStreamUrl(data.streamUrl);
          setIsBuffering(true);
          setSubtitleTracks(data.subtitles || []);
          setStreamKey((key) => key + 1);
        } else setVideoError(true);
      }).finally(() => setResolving(false));
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (video && !video.paused) video.pause();
    setIsPlaying(false);
    setIsBuffering(false);
    setSeekFeedback(null);
    setSettingsOpen(false);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamUrl) return;

    setAudioTrackOptions([]);
    setActiveAudioTrack(-1);

    const isHls = /\.m3u8(\?|$)/i.test(streamUrl) || streamUrl.includes('master.m3u8') || streamUrl.includes('hls=1');
    let hls: Hls | null = null;

    const applySelectedQuality = (instance: Hls) => {
      const selected = selectedQualityRef.current;
      if (!selected) return;
      const index = findLevelIndex(instance.levels, selected);
      if (index >= 0) {
        instance.startLevel = index;
        instance.currentLevel = index;
      }
    };

    if (isHls && Hls.isSupported()) {
      const instance = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        fLoader: createCloudflareFragmentLoader(cloudflareAssetFailuresRef),
      });
      hls = instance;
      hlsRef.current = instance;
      instance.loadSource(streamUrl);
      instance.attachMedia(video);
      const syncAudioTracks = () => {
        if (hlsRef.current !== instance) return;
        const options = instance.audioTracks.map((track, index) => {
          const language = track.lang?.trim() || '';
          const name = track.name?.trim() || '';
          return {
            id: index,
            language,
            label: name || language || `Audio ${index + 1}`,
          };
        });
        setAudioTrackOptions(options);
        if (options.length) {
          const originServer = activeServer;
          const originVariant = streamInfo?.audioVariantId || undefined;
          setRememberedAudioTracks((prev) => {
            const kept = prev.filter((t) => `${t.server}|${t.variantId || ''}` !== `${originServer}|${originVariant || ''}`);
            return [...kept, ...options.map((o) => ({ label: o.label, language: o.language, server: originServer, variantId: originVariant }))];
          });
        }
        const pendingTrack = pendingAudioTrackRef.current;
        let pendingApplied = false;
        if (pendingTrack) {
          const pendingMatch = options.find((o) => o.label.toLowerCase() === pendingTrack.label.toLowerCase() || languageMatches(pendingTrack.language, o.language, o.label) || languageMatches(pendingTrack.label, o.language, o.label));
          if (pendingMatch) {
            pendingApplied = true;
            instance.audioTrack = pendingMatch.id;
            setActiveAudioTrack(pendingMatch.id);
            pendingAudioTrackRef.current = null;
            updateSettings((prev) => ({
              ...prev,
              playback: { ...prev.playback, preferredAudioLanguage: pendingMatch.language || pendingMatch.label },
            }));
          }
        }
        const preferredIndex = options.find((track) => languageMatches(
          settings.playback.preferredAudioLanguage,
          track.language,
          track.label
        ))?.id;
        if (preferredIndex !== undefined && !pendingApplied) instance.audioTrack = preferredIndex;
        setActiveAudioTrack(instance.audioTrack);
      };
      instance.on(Hls.Events.AUDIO_TRACKS_UPDATED, syncAudioTracks);
      instance.on(Hls.Events.AUDIO_TRACK_SWITCHED, (_event, data) => {
        if (hlsRef.current === instance) setActiveAudioTrack(data.id);
      });
      instance.on(Hls.Events.MANIFEST_PARSED, () => {
        if (hlsRef.current !== instance) return;
        syncAudioTracks();
        if (instance.levels.length > 0) {
          const derived = buildOptionsFromHlsLevels(
            instance.levels.map((level) => ({
              name: level.name,
              width: level.width,
              height: level.height,
              bitrate: level.bitrate,
              uri: Array.isArray(level.url) ? level.url[0] : undefined,
            })),
            streamUrl
          );
          // Merge the partner mirrors (for example a separate 4K source) with
          // the variants hls.js just discovered, keeping one entry per height.
          const seenHeights = new Set<number>();
          const merged = [
            ...derived,
            ...qualitySourcesRef.current.filter((source) => source.streamUrl !== streamUrl),
          ]
            .filter((option) => {
              if (option.height <= 0) return true;
              if (seenHeights.has(option.height)) return false;
              seenHeights.add(option.height);
              return true;
            })
            .sort((a, b) => b.height - a.height || b.bitrate - a.bitrate);
          qualityOptionsRef.current = merged;
          setQualityOptions(merged);

          const current = selectedQualityRef.current;
          const matchesVariant =
            current &&
            derived.some(
              (option) =>
                option.streamUrl === current.streamUrl &&
                option.height === current.height &&
                option.label === current.label
            );
          if (!matchesVariant) {
            // The selection is still a source-level placeholder (or the
            // stream changed). Resolve it against the real variants: honour a
            // manual mirror pick by height, otherwise apply the quality
            // preference (including 4K levels inside the primary master).
            const picked =
              current && current.streamUrl === streamUrl && manualQualitySelectionRef.current
                ? current.height > 0
                  ? pickInitialQuality(derived, false, String(current.height))
                  : null
                : pickInitialQuality(
                    derived,
                    settings.playback.lowDataMode,
                    settings.playback.defaultQuality
                  );
            if (picked) {
              selectedQualityRef.current = picked;
              setActiveQualityLabel(picked.label);
            }
          } else if (current) {
            setActiveQualityLabel(current.label);
          }
        }
        applySelectedQuality(instance);

        const pending = pendingResumeRef.current;
        if (pending) {
          pendingResumeRef.current = null;
          lastTimeRef.current = pending.time;
          if (pending.time > 0) {
            try {
              video.currentTime = pending.time;
            } catch {
              // Ignore seek errors on streams that are not seekable yet.
            }
          }
          setCurrentTime(pending.time);
          if (pending.shouldPlay) {
            requestPlayback(video);
          } else {
            setIsBuffering(false);
          }
        } else if (!settings.playback.lowDataMode) {
          requestPlayback(video);
        }
      });
      let fatalErrorHandled = false;
      instance.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal || fatalErrorHandled || hlsRef.current !== instance) return;
        fatalErrorHandled = true;
        const isCodecError =
          data.details === Hls.ErrorDetails.BUFFER_ADD_CODEC_ERROR ||
          data.details === Hls.ErrorDetails.BUFFER_INCOMPATIBLE_CODECS_ERROR ||
          data.details === Hls.ErrorDetails.MANIFEST_INCOMPATIBLE_CODECS_ERROR;
        if (isCodecError) {
          const fallback = getLowerQualityOption(
            qualityOptionsRef.current,
            selectedQualityRef.current
          );
          if (fallback) {
            selectedQualityRef.current = fallback;
            manualQualitySelectionRef.current = true;
            setActiveQualityLabel(fallback.label);
            setVideoError(false);
            setIsBuffering(true);
            if (video.currentTime > 0) {
              pendingResumeRef.current = {
                time: video.currentTime,
                shouldPlay: !video.paused,
              };
            }
            if (fallback.streamUrl !== streamUrl) {
              setStreamUrl(fallback.streamUrl);
            } else {
              setStreamKey((key) => key + 1);
            }
            return;
          }
        }
        handlePlaybackError();
      });
    } else {
      hlsRef.current = null;
      video.src = streamUrl;
      if (!pendingResumeRef.current && !settings.playback.lowDataMode) {
        requestPlayback(video);
      }
    }

    return () => {
      if (hlsRef.current === hls) hlsRef.current = null;
      if (hls) {
        hls.destroy();
      }
      video.removeAttribute('src');
      video.load();
    };
  }, [streamUrl, streamKey, settings.playback.lowDataMode, handlePlaybackError, requestPlayback]);

  useEffect(() => {
    const preferred = settings.playback.preferredAudioLanguage;
    if (!preferred || preferred === 'auto') return;
    const match = audioTrackOptions.find((track) => languageMatches(preferred, track.language, track.label));
    if (!match || !hlsRef.current) return;
    hlsRef.current.audioTrack = match.id;
    setActiveAudioTrack(match.id);
  }, [audioTrackOptions, settings.playback.preferredAudioLanguage]);

  useEffect(() => {
    const preferred = settings.playback.preferredSubtitleLanguage;
    if (preferred !== 'auto') setSubtitleLanguage(preferred);
    if (!preferred || preferred === 'auto') return;
    const match = allSubtitleTracks.find((track) => languageMatches(preferred, track.lang, track.label));
    if (!match) return;
    setActiveSubLang(match.lang);
    setActiveSubUrl(match.url);
    setSubtitlesOn(true);
  }, [allSubtitleTracks, settings.playback.preferredSubtitleLanguage]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const subtitleOffset = settings.subtitles.offsetSeconds || 0;
    let activeTrack: TextTrack | null = null;

    const updateCue = (track: TextTrack | null) => {
      if (!track || !track.cues) {
        setActiveCueText('');
        return;
      }
      const cueTime = video.currentTime - subtitleOffset;
      const texts: string[] = [];
      const cues = track.cues;
      for (let i = 0; i < cues.length; i++) {
        const cue = cues[i] as VTTCue;
        if (cueTime >= cue.startTime && cueTime <= cue.endTime && cue.text) {
          texts.push(cue.text.replace(/<[^>]+>/g, ''));
        }
      }
      setActiveCueText(texts.join('\n'));
    };

    const syncTracks = () => {
      const tracks = video.textTracks;
      let selectedTrack: TextTrack | null = null;
      for (let i = 0; i < tracks.length; i++) {
        const t = tracks[i];
        const selectedSubtitle = activeSubUrl ? allSubtitleTracks.find((sub) => sub.url === activeSubUrl) : null;
        const isMatch = subtitlesOn && (selectedSubtitle ? (t.language === selectedSubtitle.lang && t.label === selectedSubtitle.label) : (!activeSubLang || t.language === activeSubLang));
        if (isMatch && !selectedTrack) {
          t.mode = 'hidden';
          selectedTrack = t;
        } else {
          t.mode = 'disabled';
        }
      }

      if (activeTrack && activeTrack !== selectedTrack) {
        activeTrack.oncuechange = null;
      }
      activeTrack = selectedTrack;

      if (!selectedTrack) {
        refreshSubtitleCueRef.current = null;
        setActiveCueText('');
        return;
      }

      const handleCueChange = () => updateCue(selectedTrack);
      selectedTrack.oncuechange = handleCueChange;
      refreshSubtitleCueRef.current = handleCueChange;
      handleCueChange();
    };

    const handleTimeUpdate = () => refreshSubtitleCueRef.current?.();
    syncTracks();
    const list = video.textTracks;
    list.addEventListener?.('addtrack', syncTracks);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('seeking', handleTimeUpdate);
    video.addEventListener('seeked', handleTimeUpdate);
    return () => {
      list.removeEventListener?.('addtrack', syncTracks);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('seeking', handleTimeUpdate);
      video.removeEventListener('seeked', handleTimeUpdate);
      if (activeTrack) activeTrack.oncuechange = null;
      refreshSubtitleCueRef.current = null;
    };
  }, [
    subtitlesOn,
    activeSubLang,
    activeSubUrl,
    allSubtitleTracks,
    streamUrl,
    settings.subtitles.offsetSeconds,
  ]);

  useEffect(() => {
    const onFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  useEffect(() => {
    if (hasNativeAirPlayPicker()) return;
    let disposed = false;
    let unsubscribe: (() => void) | null = null;

    loadCastSdk()
      .then((available) => {
        if (disposed || !available) return;
        unsubscribe = subscribeCastSession((active) => {
          if (!disposed) setCastSessionActive(active);
        });
      })
      .catch(() => {
        // Native AirPlay/Remote Playback remains available as a fallback.
      });

    return () => {
      disposed = true;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    return configureNativeCasting(video, setWirelessPlaybackActive);
  }, [streamUrl]);

  useEffect(() => {
    if (!castSessionActive) return;
    const video = videoRef.current;
    if (video && !video.paused) video.pause();
  }, [castSessionActive]);

  const showBufferingLoader = !videoError && (resolving || (Boolean(streamUrl) && isBuffering));
  const previewTime =
    previewRatio !== null && duration > 0 ? previewRatio * duration : null;
  const previewCue =
    previewTime !== null ? findThumbnailCue(storyboardCues, previewTime) : null;

  useEffect(() => {
    const image = previewImageRef.current;
    if (!image || !previewCue) {
      previewSpriteUrlRef.current = null;
      setPreviewSpriteReady(false);
      return;
    }
    if (previewSpriteUrlRef.current === previewCue.image) return;
    previewSpriteUrlRef.current = previewCue.image;
    setPreviewSpriteReady(false);
    loadStoryboardSprite(image, previewCue.image);
  }, [previewCue]);

  useEffect(() => {
    if (!showBufferingLoader) return;
    setBufferingMsgIndex(Math.floor(Math.random() * BUFFERING_MESSAGES.length));
    const id = window.setInterval(() => {
      setBufferingMsgIndex((index) => (index + 1) % BUFFERING_MESSAGES.length);
    }, 1700);
    return () => window.clearInterval(id);
  }, [showBufferingLoader]);

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    setControlsVisible(true);
    if (isPlaying && !settingsOpen) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 3000);
    }
  }, [isPlaying, settingsOpen]);

  useEffect(() => {
    scheduleHideControls();
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [scheduleHideControls]);

  const showSeekToast = useCallback((label: string) => {
    setSeekFeedback(label);
    if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    tapTimerRef.current = window.setTimeout(() => setSeekFeedback(null), 700);
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || !streamUrl) {
      setIsPlaying((p) => !p);
      return;
    }
    if (video.paused) {
      requestPlayback(video);
    } else {
      video.pause();
    }
  }, [streamUrl, requestPlayback]);

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (video && streamUrl) {
        const next = Math.max(0, Math.min(video.duration || 0, video.currentTime + delta));
        if (delta > 0 && !isTimeBuffered(video, next)) {
          setIsBuffering(true);
        }
        video.currentTime = next;
        setCurrentTime(next);
      } else if (duration > 0) {
        setCurrentTime((t) => Math.max(0, Math.min(duration, t + delta)));
      }
      showSeekToast(delta > 0 ? `+${delta}s` : `${delta}s`);
    },
    [streamUrl, duration, showSeekToast]
  );

  const selectQuality = (option: StreamQualityOption) => {
    if (activeQualityLabel === option.label) return;
    manualQualitySelectionRef.current = true;
    const video = videoRef.current;
    const resumeTime = video ? video.currentTime : 0;
    const shouldPlay = video ? !video.paused : !settings.playback.lowDataMode;
    selectedQualityRef.current = option;
    setActiveQualityLabel(option.label);
    setVideoError(false);

    if (option.streamUrl === streamUrl) {
      const hls = hlsRef.current;
      if (hls) {
        const index = findLevelIndex(hls.levels, option);
        if (index >= 0) {
          hls.currentLevel = index;
        }
        return;
      }
      if (video && option.variantUrl) {
        pendingResumeRef.current = { time: resumeTime, shouldPlay };
        setIsBuffering(true);
        video.src = option.variantUrl;
        video.load();
      }
      return;
    }

    pendingResumeRef.current = { time: resumeTime, shouldPlay };
    setIsBuffering(true);
    setStreamUrl(option.streamUrl);
  };

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (video) video.muted = nextMuted;
    if (settings.playback.rememberVolume) {
      updateSettings((prev) => ({ ...prev, playback: { ...prev.playback, savedMuted: nextMuted } }));
    }
  }, [isMuted, settings.playback.rememberVolume, updateSettings]);

  const handleVolumeChange = useCallback((nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    if (videoRef.current) {
      videoRef.current.volume = clamped;
      videoRef.current.muted = clamped === 0;
    }
    if (settings.playback.rememberVolume) {
      updateSettings((prev) => ({
        ...prev,
        playback: { ...prev.playback, savedVolume: clamped, savedMuted: clamped === 0 },
      }));
    }
  }, [settings.playback.rememberVolume, updateSettings]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      const enterNativeFullscreen = () => {
        // iOS/iPadOS (incl. Brave on iPhone) has no element fullscreen. Native
        // video fullscreen only engages when the native controls
        // graft is enabled, so enable it right before entering and
        // restore it shortly after (the OS player takes over).
        const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void; webkitDisplayingFullscreen?: boolean }) | null;
        if (!video?.webkitEnterFullscreen) return;
        const hadControls = video.controls;
        try {
          video.controls = true;
          video.webkitEnterFullscreen();
        } catch {
          /* unsupported */
        }
        window.setTimeout(() => {
          if (!video.webkitDisplayingFullscreen) video.controls = hadControls;
        }, 1200);
      };
      const requestFn = el.requestFullscreen || (el as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> }).webkitRequestFullscreen;
      if (requestFn) {
        // Call synchronously inside the tap/click so iOS Safari/iPad
        // keeps transient activation; an async rejection fallback
        // loses it and forces the native player (no custom seek bar).
        try {
          const request = requestFn.call(el) as Promise<void> | undefined;
          Promise.resolve(request).catch(() => {
            // Element fullscreen exists but was rejected (rare);
            // only fall back natively if still not fullscreened.
            window.setTimeout(() => {
              if (!document.fullscreenElement) enterNativeFullscreen();
            }, 60);
          });
        } catch {
          enterNativeFullscreen();
        }
      } else {
        enterNativeFullscreen();
      }
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleCastClick = useCallback(async () => {
    scheduleHideControls();
    const video = videoRef.current;
    if (!video || !streamUrl) {
      addToast('Start playback before casting.', 'info');
      return;
    }
    if (castBusy) return;

    if (castSessionActive) {
      stopCasting();
      addToast('Stopped casting.', 'info');
      return;
    }

    setCastBusy(true);
    try {
      if (hasNativeAirPlayPicker()) {
        const prompted = await promptNativeCast(video);
        if (!prompted) addToast('AirPlay is not available in this browser.', 'warning');
        return;
      }

      const subtitleParts: string[] = [];
      if (mediaType === 'tv') {
        subtitleParts.push(`S${season} E${String(episode).padStart(2, '0')}`);
      }
      if (releaseYear) subtitleParts.push(releaseYear);

      const result = await startCasting({
        url: streamUrl,
        title,
        subtitle: subtitleParts.join(' · ') || undefined,
        currentTime: video.currentTime,
      });

      if (result === 'connected') {
        video.pause();
        setCastSessionActive(true);
        addToast('Casting to TV.', 'success');
        return;
      }
      if (result === 'cancelled') return;

      const prompted = await promptNativeCast(video);
      if (prompted) return;

      addToast(
        result === 'unavailable'
          ? 'Casting is not supported in this browser.'
          : 'Could not connect to a Cast device. Make sure your TV is on the same Wi-Fi network.',
        'warning'
      );
    } finally {
      setCastBusy(false);
    }
  }, [
    addToast,
    castBusy,
    castSessionActive,
    episode,
    mediaType,
    releaseYear,
    scheduleHideControls,
    season,
    streamUrl,
    title,
  ]);

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const bar = progressRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const target = ratio * (duration || 0);
    const video = videoRef.current;
    if (video && streamUrl) {
      if (target > lastTimeRef.current + 0.25 && !isTimeBuffered(video, target)) {
        setIsBuffering(true);
      }
      video.currentTime = target;
    }
    setCurrentTime(target);
  };

  const handleProgressHover = (e: React.MouseEvent<HTMLDivElement>) => {
    const bar = progressRef.current;
    if (!bar || duration <= 0) return;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setPreviewRatio(ratio);
  };

  const handleSurfaceDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!settings.playback.doubleTapToSeek) {
      toggleFullscreen();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / rect.width;
    const step = settings.playback.seekAmount;
    if (xRatio < 0.33) {
      seekBy(-step);
    } else if (xRatio > 0.67) {
      seekBy(step);
    } else {
      toggleFullscreen();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('.moovie-player__popover--settings')) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setSettingsOpen(false);
        episodeTriggerRef.current?.focus();
      }
      return;
    }
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

    switch (e.key) {
      case ' ':
      case 'k':
        e.preventDefault();
        togglePlay();
        break;
      case 'ArrowLeft':
      case 'j':
        e.preventDefault();
        seekBy(-settings.playback.seekAmount);
        break;
      case 'ArrowRight':
      case 'l':
        e.preventDefault();
        seekBy(settings.playback.seekAmount);
        break;
      case 'f':
        e.preventDefault();
        toggleFullscreen();
        break;
      case 'm':
        e.preventDefault();
        toggleMute();
        break;
      case 'c':
        e.preventDefault();
        setSubtitlesOn((s) => !s);
        break;
    }
  };

  const handleBack = () => {
    if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  };

  const handleControlClick = (id: PlayerControlId) => {
    scheduleHideControls();
    switch (id) {
      case 'play':
        togglePlay();
        break;
      case 'rewind':
        seekBy(-settings.playback.seekAmount);
        break;
      case 'forward':
        seekBy(settings.playback.seekAmount);
        break;
      case 'next':
        if (canNextEpisode && onNextEpisode) onNextEpisode();
        break;
      case 'volume':
        toggleMute();
        break;
      case 'subtitles':
        setSettingsView('subtitles');
        setSettingsOpen(true);
        break;
      case 'episodes':
        setSettingsView('episodes');
        setSettingsOpen(true);
        break;
      case 'settings':
        setSettingsOpen((o) => { if (!o) setSettingsView('main'); return !o; });
        break;
      case 'cast':
        void handleCastClick();
        break;
      case 'fullscreen':
        // Pointer-up already handled fullscreen (iOS gesture path);
        // click fires right after and would toggle it back off.
        break;
    }
  };

  useEffect(() => {
    if (settingsOpen && settingsView === 'episodes') activeEpisodeRef.current?.focus();
  }, [settingsOpen, settingsView]);

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const visibleIntroDbSegment = settings.playback.skipSegments
    ? introDbSegments.find((segment) => {
        const start = segment.startMs / 1000;
        const end = segment.endMs === null ? duration : segment.endMs / 1000;
        return currentTime >= Math.max(0, start - 3) && currentTime < end - 0.25;
      })
    : undefined;
  const castControl = visibleControls.find((ctrl) => ctrl.id === 'cast');
  const castControlLabel = castBusy
    ? 'Connecting to Cast…'
    : castSessionActive
      ? 'Stop casting'
      : 'Cast / AirPlay';
  const zekromSyntheticOption = activeServer === 'zekrom' && streamInfo?.audioVariantId && streamInfo.audioLanguage
    ? [{ label: streamInfo.audioLanguage, variantId: streamInfo.audioVariantId }]
    : null;
  const zekromDisplayOptions = activeServer === 'zekrom' ? (streamInfo?.audioOptions || zekromAudioOptions || zekromSyntheticOption) : zekromAudioOptions;
  const zekromActiveVariantId = activeServer === 'zekrom' ? (streamInfo?.audioVariantId || zekromVariantId) : null;
  const kyuremSyntheticOption = activeServer === 'kyurem' && streamInfo?.audioVariantId && streamInfo.audioLanguage
    ? [{ label: streamInfo.audioLanguage, variantId: streamInfo.audioVariantId }]
    : null;
  const kyuremDisplayOptions = activeServer === 'kyurem' ? (streamInfo?.audioOptions || kyuremAudioOptions || kyuremSyntheticOption) : kyuremAudioOptions;
  const kyuremActiveVariantId = activeServer === 'kyurem' ? (streamInfo?.audioVariantId || kyuremVariantId) : null;
  const zekromPillOptions = ZEKROM_HIDDEN ? [] : (zekromDisplayOptions && zekromDisplayOptions.length ? zekromDisplayOptions : []);
  const kyuremPillOptions = kyuremDisplayOptions && kyuremDisplayOptions.length ? kyuremDisplayOptions : [];
  const showReshiramPill = reshiramAvailable && activeServer !== 'reshiram';
  const audioVersionCount = zekromPillOptions.length + kyuremPillOptions.length + (showReshiramPill ? 1 : 0);
  const rememberedOtherTracks = rememberedAudioTracks.filter((t) => `${t.server}|${t.variantId || ''}` !== `${activeServer}|${streamInfo?.audioVariantId || ''}`);
  const totalAudioCount = audioVersionCount + audioTrackOptions.length + rememberedOtherTracks.length;

  return (
    <div
      ref={containerRef}
      className={`moovie-player ${controlsVisible ? 'is-controls-visible' : 'is-controls-hidden'}`}
      tabIndex={0}
      role="region"
      aria-label={`Moovie Server video player: ${title}`}
      onMouseMove={scheduleHideControls}
      onKeyDown={handleKeyDown}
      onClick={(event) => {
        if (!settingsOpen) return;
        const target = event.target;
        if (target instanceof Element && target.closest('.moovie-player__popover--settings, .moovie-player__btn--settings')) return;
        setSettingsOpen(false);
      }}
    >
      {bgImage && (
        <div
          className="moovie-player__backdrop"
          style={{ backgroundImage: `url(${bgImage})` }}
          aria-hidden="true"
        />
      )}

      {streamUrl && (
        <video
          key={streamUrl.startsWith('/api/') ? 'proxied' : 'direct'}
          ref={videoRef}
          className="moovie-player__video"
          crossOrigin={streamUrl.startsWith('/api/') || streamUrl.includes('/api/stream/proxy') ? 'anonymous' : undefined}
          playsInline
          autoPlay={!settings.playback.lowDataMode}
          onPlay={() => {
            setIsPlaying(true);
            setAutoplayBlocked(false);
            reportPlayback('play');
          }}
          onPlaying={() => {
            setIsPlaying(true);
            setIsBuffering(false);
          }}
          onPause={() => {
            setIsPlaying(false);
            setIsBuffering(false);
            persistPlaybackProgress();
            reportPlayback('pause');
          }}
          onWaiting={() => setIsBuffering(true)}
          onSeeking={() => {
            const v = videoRef.current;
            if (!v) return;
            if (
              v.currentTime > lastTimeRef.current + 0.25 &&
              !isTimeBuffered(v, v.currentTime)
            ) {
              setIsBuffering(true);
            }
          }}
          onSeeked={() => {
            const v = videoRef.current;
            if (v) lastTimeRef.current = v.currentTime;
            setIsBuffering(false);
            reportPlayback('seeked');
          }}
          onCanPlay={() => setIsBuffering(false)}
          onTimeUpdate={() => {
            const v = videoRef.current;
            if (!v) return;
            lastTimeRef.current = v.currentTime;
            setCurrentTime(v.currentTime);
            if (Date.now() - lastProgressSaveAtRef.current >= 5000) {
              persistPlaybackProgress(v);
            }
            reportHeartbeat();
            if (v.buffered.length > 0 && v.duration > 0) {
              const end = v.buffered.end(v.buffered.length - 1);
              setBufferedPercent(Math.min(100, (end / v.duration) * 100));
            }
          }}
          onLoadedMetadata={() => {
            const v = videoRef.current;
            if (!v) return;
            setDuration(v.duration || 0);
            v.volume = volume;
            v.muted = isMuted;
            v.playbackRate = playbackRate;

            const pending = pendingResumeRef.current;
            if (pending && !hlsRef.current) {
              pendingResumeRef.current = null;
              const maxDuration =
                Number.isFinite(v.duration) && v.duration > 0 ? v.duration : pending.time;
              const resumeTime = Math.max(0, Math.min(pending.time, maxDuration));
              lastTimeRef.current = resumeTime;
              if (resumeTime > 0) {
                try {
                  v.currentTime = resumeTime;
                } catch {
                  // Ignore seek errors on streams that are not seekable yet.
                }
              }
              setCurrentTime(resumeTime);
              if (pending.shouldPlay) {
                requestPlayback(v);
              } else {
                setIsBuffering(false);
              }
            }
          }}
          onEnded={() => {
            setIsPlaying(false);
            persistPlaybackProgress();
            if (settings.playback.autoNextEpisode && canNextEpisode && onNextEpisode) {
              onNextEpisode();
            }
          }}
          onError={handlePlaybackError}
        >
          {allSubtitleTracks.map((sub) => {
            const cloudflareUrl = toCloudflareImageUrl(sub.url);
            return (
              <track
                key={`${sub.lang}-${sub.url}`}
                kind="subtitles"
                src={cloudflareUrl || sub.url}
                data-bunny-fallback-url={cloudflareUrl ? sub.url : undefined}
                onLoad={() => refreshSubtitleCueRef.current?.()}
                onError={(event) => {
                  const track = event.currentTarget;
                  const fallbackUrl = track.dataset.bunnyFallbackUrl;
                  if (!fallbackUrl) return;
                  delete track.dataset.bunnyFallbackUrl;
                  track.src = fallbackUrl;
                }}
                srcLang={sub.lang}
                label={sub.label}
                default={sub.default}
              />
            );
          })}
        </video>
      )}

      <div
        className="moovie-player__surface"
        onClick={togglePlay}
        onDoubleClick={handleSurfaceDoubleClick}
      >
        {seekFeedback && (
          <div className="moovie-player__seek-badge" aria-live="polite">
            {seekFeedback}
          </div>
        )}
        {autoplayBlocked && streamUrl && !isPlaying && !showBufferingLoader && (
          <button
            type="button"
            className="moovie-player__autoplay"
            onClick={(event) => {
              event.stopPropagation();
              const video = videoRef.current;
              if (video) requestPlayback(video);
            }}
          >
            Tap to play
          </button>
        )}

        {!resolving && (!streamUrl || videoError) && (
          <div
            className="moovie-player__empty"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="eyebrow">Moovie Server</span>
            <h3>{videoError ? 'Stream could not be loaded.' : 'Stream unavailable.'}</h3>
            <p>
              {videoError
                ? 'Playback failed for this stream. Please try again later.'
                : vaultMessage || 'No stream is currently available for this title.'}
            </p>
          </div>
        )}
      </div>

      {showBufferingLoader && (
        <div className="moovie-player__buffering" role="status" aria-live="polite">
          <div className="moovie-player__buffering-card">
            <span className="moovie-player__buffering-spinner" aria-hidden="true" />
            <p className="moovie-player__buffering-text">
              {BUFFERING_MESSAGES[bufferingMsgIndex]}
            </p>
            <p className="moovie-player__buffering-text moovie-player__buffering-text--mobile">
              {MOBILE_BUFFERING_MESSAGES[bufferingMsgIndex % MOBILE_BUFFERING_MESSAGES.length]}
            </p>
          </div>
        </div>
      )}

      {subtitlesOn && activeCueText && (
        <div className="moovie-player__subtitles" aria-live="polite" style={{ bottom: `calc(84px + ${Math.max(0, Math.min(25, settings.subtitles.verticalPosition || 0))}%)` }}>
          <span
            className="moovie-player__subtitles-text"
            style={{
              fontFamily: SUBTITLE_FONT_MAP[settings.subtitles.font],
              fontSize: `${settings.subtitles.textSize}px`,
              color: settings.subtitles.textColor,
              backgroundColor: `rgba(0, 0, 0, ${settings.subtitles.backgroundOpacity / 100})`,
              backdropFilter: `blur(${settings.subtitles.backgroundBlur}px)`,
            }}
          >
            {activeCueText}
          </span>
        </div>
      )}

      {visibleIntroDbSegment && !settings.playback.autoSkipSegments && (() => {
        const end = visibleIntroDbSegment.endMs === null ? duration : visibleIntroDbSegment.endMs / 1000;
        return <button type="button" className="moovie-player__skip-segment" onClick={(event) => {
          event.stopPropagation();
          const target = Math.min(end + 0.15, duration);
          if (videoRef.current) videoRef.current.currentTime = target;
          setCurrentTime(target);
        }}>Skip {INTRO_DB_SEGMENT_LABELS[visibleIntroDbSegment.kind]} <span aria-hidden="true">›</span></button>;
      })()}

      {/* Top Bar — matches Settings -> Playback -> Your Player */}
      <div className="moovie-player__top">
        <button
          type="button"
          className="moovie-player__back"
          onClick={handleBack}
        >
          ← {title}
          {mediaType === 'tv' ? ` · S${season} E${String(episode).padStart(2, '0')}` : ''}
        </button>
        {castControl && (
          <button
            type="button"
            className={`moovie-player__btn moovie-player__cast-btn moovie-player__cast-btn--mobile ${isCasting ? 'is-active' : ''}`}
            title={castControlLabel}
            aria-label={castControlLabel}
            disabled={!streamUrl || castBusy}
            onClick={() => handleControlClick('cast')}
          >
            <PlayerControlIcon id="cast" isPlaying={isPlaying} isMuted={isMuted} isFullscreen={isFullscreen} />
          </button>
        )}
      </div>

      {/* Settings Popover */}
      {settingsOpen && (
        <div
          className="moovie-player__popover moovie-player__popover--settings"
          role="dialog"
          aria-label="Player settings"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="moovie-player__popover-head">
            <div className={`moovie-player__settings-heading ${settingsView === 'subtitles' ? 'moovie-player__settings-heading--subtitles' : ''}`}>
              {settingsView !== 'main' && <button type="button" className="moovie-player__settings-back" aria-label="Back to player settings" onClick={() => setSettingsView('main')}>‹</button>}
              {settingsView === 'subtitles' ? (
                <div className="moovie-player__subtitle-tabs" role="tablist" aria-label="Subtitle options">
                  <button type="button" role="tab" aria-selected={subtitlePanelTab === 'tracks'} className={subtitlePanelTab === 'tracks' ? 'is-active' : ''} onClick={() => setSubtitlePanelTab('tracks')}>Captions</button>
                  <button type="button" role="tab" aria-selected={subtitlePanelTab === 'appearance'} className={subtitlePanelTab === 'appearance' ? 'is-active' : ''} onClick={() => setSubtitlePanelTab('appearance')}>Appearance</button>
                </div>
              ) : (
                <h2>{settingsView === 'main' ? 'Settings' : ({ server: 'Server', quality: 'Quality', speed: 'Playback speed', introdb: 'Segments', audio: 'Audio', episodes: 'Episodes' } as const)[settingsView]}</h2>
              )}
            </div>
            {settingsView === 'episodes' && mediaType === 'tv' && (
              <SeasonPicker seasons={seasons} currentSeason={episodePickerSeason} onSeasonChange={(value) => { setEpisodePickerSeason(value); onSeasonChange?.(value); }} />
            )}
            <button
              type="button"
              className="moovie-player__popover-close"
              aria-label="Close player settings"
              onClick={() => setSettingsOpen(false)}
            >
              ×
            </button>
          </div>

          {settingsView === 'main' && <>
            <nav className="moovie-player__settings-menu" aria-label="Player settings sections">
              <button type="button" onClick={() => setSettingsView('server')}><span>Server</span><span>{({ arceus: 'Arceus', giratina: 'Giratina', rayquaza: 'Rayquaza', dialga: 'Dialga', palkia: 'Palkia', zekrom: 'Zekrom', reshiram: 'Reshiram', kyurem: 'Kyurem' } as const)[activeServer]} <b>›</b></span></button>
              {qualityOptions.length > 0 && <button type="button" onClick={() => setSettingsView('quality')}><span>Quality</span><span>{activeQualityLabel || 'Auto'} <b>›</b></span></button>}
              <button type="button" onClick={() => setSettingsView('subtitles')}><span>Subtitles</span><span>{subtitlesOn ? (allSubtitleTracks.find((sub) => sub.url === activeSubUrl)?.label || 'On') : 'Off'} <b>›</b></span></button>
              <button type="button" onClick={() => setSettingsView('audio')}><span>Audio</span><span>{audioTrackOptions.find((track) => track.id === activeAudioTrack)?.label || streamInfo?.audioLanguage || 'Unknown'}{totalAudioCount > 0 ? ` (${totalAudioCount})` : ''} <b>›</b></span></button>
              {mediaType === 'tv' && <button type="button" onClick={() => { setSettingsView('episodes'); setSettingsOpen(true); }}><span>Episodes</span><span>S{season} · E{episode} <b>›</b></span></button>}
              <button type="button" onClick={() => setSettingsView('introdb')}><span>Segments</span><span>{introDbSegments.length ? `${introDbSegments.length} markers` : 'Open'} <b>›</b></span></button>
              <button type="button" onClick={() => setSettingsView('speed')}><span>Playback speed</span><span>{playbackRate}× <b>›</b></span></button>
              <button
                type="button"
                aria-pressed={settings.playback.pauseOnTabSwitch}
                onClick={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    playback: {
                      ...prev.playback,
                      pauseOnTabSwitch: !prev.playback.pauseOnTabSwitch,
                    },
                  }))
                }
              >
                <span>Pause on tab switch</span>
                <span>{settings.playback.pauseOnTabSwitch ? 'On' : 'Off'}</span>
              </button>
            </nav>
          </>}

          {settingsView === 'audio' && <div className="moovie-player__popover-group">
            <span className="moovie-player__popover-label">Audio track{totalAudioCount > 0 ? ` (${totalAudioCount})` : ''}</span>
            {audioVersionCount > 0 && (
              <div className="moovie-player__popover-pills moovie-player__audio-list" aria-label="Audio versions">
                {zekromPillOptions.map((option, index) => (
                  <button
                    key={option.variantId}
                    type="button"
                    className={`moovie-player__pill ${zekromActiveVariantId === option.variantId ? 'is-active' : ''}`}
                    aria-pressed={zekromActiveVariantId === option.variantId}
                      disabled={resolving}
                    onClick={() => {
                      setZekromVariantId(option.variantId);
                      onAudioVariantChange?.({ server: 'zekrom', variantId: option.variantId });
                      void loadAnimeServer('zekrom', animeAudio, option.variantId);
                    }}
                  >
                    {`${index + 1}. `}{option.label}(Z)
                  </button>
                ))}
                {kyuremPillOptions.map((option, index) => (
                  <button
                    key={`kyurem-${option.variantId}`}
                    type="button"
                    className={`moovie-player__pill ${kyuremActiveVariantId === option.variantId ? 'is-active' : ''}`}
                    aria-pressed={kyuremActiveVariantId === option.variantId}
                      disabled={resolving}
                    title={`${option.label} via Kyurem`}
                    onClick={() => {
                      setKyuremVariantId(option.variantId);
                      onAudioVariantChange?.({ server: 'kyurem', variantId: option.variantId });
                      void loadAnimeServer('kyurem', animeAudio, option.variantId);
                    }}
                  >
                    {`${zekromPillOptions.length + index + 1}. `}{option.label}(K)
                  </button>
                ))}
                {showReshiramPill && (
                  <button
                    type="button"
                    className="moovie-player__pill"
                    aria-pressed={false}
                    title="Russian audio via Reshiram"
                      disabled={resolving}
                    onClick={() => {
                      onAudioVariantChange?.({ server: 'reshiram' });
                      void loadAnimeServer('reshiram');
                    }}
                  >
                    {`${audioVersionCount}. `}Russian(R)
                  </button>
                )}
              </div>
            )}
            {audioTrackOptions.length > 0 ? (
              <div className="moovie-player__popover-pills moovie-player__audio-list" aria-label="Available audio languages">
                {audioTrackOptions.map((track, trackIndex) => (
                  <button
                    key={track.id}
                    type="button"
                    className={`moovie-player__pill ${activeAudioTrack === track.id ? 'is-active' : ''}`}
                    aria-pressed={activeAudioTrack === track.id}
                    onClick={() => {
                      const hls = hlsRef.current;
                      if (!hls) return;
                      hls.audioTrack = track.id;
                      setActiveAudioTrack(track.id);
                      updateSettings((prev) => ({
                        ...prev,
                        playback: { ...prev.playback, preferredAudioLanguage: track.language || track.label },
                      }));
                    }}
                  >
                    {`${audioVersionCount + trackIndex + 1}. `}{track.label}{track.language && track.label !== track.language ? ` (${track.language})` : ''}
                  </button>
                ))}
              </div>
            ) : audioVersionCount > 0 || rememberedOtherTracks.length > 0 ? null : (
              <p className="moovie-player__subtitle-status">Audio language is not available for this stream.</p>
            )}
            {rememberedOtherTracks.length > 0 && (
              <div className="moovie-player__popover-pills moovie-player__audio-list" aria-label="Audio from other servers">
                {rememberedOtherTracks.map((track, trackIndex) => (
                  <button
                    key={`${track.server}-${track.variantId || ''}-${track.label}`}
                    type="button"
                    className="moovie-player__pill"
                    aria-pressed={false}
                    disabled={resolving}
                    title={`${track.label} via ${track.server.charAt(0).toUpperCase()}${track.server.slice(1)}`}
                    onClick={() => switchToRememberedAudioTrack(track)}
                  >
                    {`${audioVersionCount + audioTrackOptions.length + trackIndex + 1}. `}{track.label}{track.language && track.label !== track.language ? ` (${track.language})` : ''}
                  </button>
                ))}
              </div>
            )}
          </div>}

          {settingsView === 'episodes' && mediaType === 'tv' && <div className="moovie-player__popover-group moovie-player__episodes-settings">
            <div className="moovie-player__episode-tools">
              <span>{episodes.findIndex((item) => item.episode_number === episode) + 1} / {episodes.length}</span>
            </div>
            {episodesLoading ? <p className="moovie-player__episode-empty">Loading episodes…</p> : (
              <ol className="moovie-player__episode-list" onKeyDown={(e) => {
                if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
                e.preventDefault();
                const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('.moovie-player__episode-item'));
                const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
                const nextIndex = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : Math.max(0, Math.min(buttons.length - 1, currentIndex + (e.key === 'ArrowDown' ? 1 : -1)));
                buttons[nextIndex]?.focus();
              }}>
                {episodes.map((item) => (
                  <li key={item.id}>
                    <button ref={item.episode_number === episode ? activeEpisodeRef : undefined} type="button" tabIndex={item.episode_number === episode ? 0 : -1} className={`moovie-player__episode-item ${item.episode_number === episode ? 'is-active' : ''}`} aria-current={item.episode_number === episode ? 'true' : undefined} onClick={() => { onSelectEpisode?.(item.episode_number); setSettingsOpen(false); setSettingsView('main'); episodeTriggerRef.current?.focus(); }}>
                      <span className="moovie-player__episode-still">{item.still_path ? <img src={getWebImage(item.still_path, 'small')} alt="" /> : <span>EP {String(item.episode_number).padStart(2, '0')}</span>}</span>
                      <span className="moovie-player__episode-copy"><strong>{item.episode_number}. {item.name || `Episode ${item.episode_number}`}</strong><small>{item.runtime ? `${item.runtime} min` : `Episode ${item.episode_number}`}</small></span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>}

          {settingsView === 'server' && <div className="moovie-player__popover-group">
            <div ref={serverPillsRef} className="moovie-player__popover-pills moovie-player__popover-pills--servers">
              <button
                type="button"
                className={`moovie-player__pill ${activeServer === 'arceus' ? 'is-active' : ''}`}
                onClick={() => void reloadArceus()}
              >
                Arceus
              </button>
              <button type="button" className={`moovie-player__pill ${activeServer === 'giratina' ? 'is-active' : ''}`} onClick={() => { explicitPickRef.current = true; captureResumePoint(); const seq = ++manualLoadSeqRef.current; setVideoError(false); setResolving(true); void fetchRayquazaStream(mediaId, mediaType, season, episode).then(({ data }) => { if (manualLoadSeqRef.current !== seq) return; setStreamInfo(data); if (data?.success && data.streamUrl) { setActiveServer('giratina'); setStreamUrl(data.streamUrl); setIsBuffering(true); setSubtitleTracks(data.subtitles || []); setStreamKey((key) => key + 1); } else setVideoError(true); }).finally(() => setResolving(false)); }}>Giratina</button>
                <button
                  type="button"
                  className={`moovie-player__pill ${activeServer === 'rayquaza' ? 'is-active' : ''}`}
                  onClick={() => void loadAnimeServer('rayquaza')}
                >
                  Rayquaza
                </button>
                <button
                  type="button"
                  className={`moovie-player__pill ${activeServer === 'dialga' ? 'is-active' : ''}`}
                  onClick={() => void loadAnimeServer('dialga')}
                >
                  Dialga
                </button>
                <button
                  type="button"
                  className={`moovie-player__pill ${activeServer === 'palkia' ? 'is-active' : ''}`}
                  onClick={() => void loadAnimeServer('palkia')}
                >
                  Palkia
                </button>
                {!ZEKROM_HIDDEN && (
                <button
                  type="button"
                  className={`moovie-player__pill ${activeServer === 'zekrom' ? 'is-active' : ''}`}
                  onClick={() => void loadAnimeServer('zekrom', undefined, zekromVariantId || undefined)}
                >
                  Zekrom
                </button>
                )}
                <button
                  type="button"
                  className={`moovie-player__pill ${activeServer === 'reshiram' ? 'is-active' : ''}`}
                  onClick={() => void loadAnimeServer('reshiram')}
                >
                  Reshiram
                </button>
                <button
                  type="button"
                  className={`moovie-player__pill ${activeServer === 'kyurem' ? 'is-active' : ''}`}
                  onClick={() => void loadAnimeServer('kyurem', undefined, kyuremVariantId || undefined)}
                >
                  Kyurem
                </button>
            </div>
            {(isAnime || activeServer === 'rayquaza' || activeServer === 'dialga' || activeServer === 'palkia') && (
              <div className="moovie-player__popover-pills" role="group" aria-label="Audio language">
                <button
                  type="button"
                  className={`moovie-player__pill ${animeAudio === 'sub' ? 'is-active' : ''}`}
                  onClick={() => {
                    setAnimeAudio('sub');
                    updateSettings((prev) => ({ ...prev, animeDefaultAudio: 'sub' }));
                    if (activeServer === 'rayquaza' || activeServer === 'dialga' || activeServer === 'palkia') void loadAnimeServer(activeServer, 'sub');
                  }}
                >
                  Sub
                </button>
                <button
                  type="button"
                  className={`moovie-player__pill ${animeAudio === 'dub' ? 'is-active' : ''}`}
                  onClick={() => {
                    setAnimeAudio('dub');
                    updateSettings((prev) => ({ ...prev, animeDefaultAudio: 'dub' }));
                    if (activeServer === 'rayquaza' || activeServer === 'dialga' || activeServer === 'palkia') void loadAnimeServer(activeServer, 'dub');
                  }}
                >
                  Dub
                </button>
              </div>
            )}
          </div>}

          {settingsView === 'quality' && qualityOptions.length > 0 && (
        <div className="moovie-player__popover-group">
              <div className="moovie-player__popover-pills">
                {qualityOptions.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    className={`moovie-player__pill ${activeQualityLabel === option.label ? 'is-active' : ''}`}
                    onClick={() => selectQuality(option)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {settingsView === 'subtitles' && <div className="moovie-player__popover-group">
            <div className="moovie-player__subtitle-source-tabs" role="tablist" aria-label="Subtitle source" hidden={subtitlePanelTab !== 'tracks'}>
              <button type="button" role="tab" aria-selected={subtitleSourceTab === 'direct'} className={subtitleSourceTab === 'direct' ? 'is-active' : ''} onClick={() => setSubtitleSourceTab('direct')}>Direct subtitles <small>{allSubtitleTracks.length}</small></button>
              <button type="button" role="tab" aria-selected={subtitleSourceTab === 'opensubtitles'} className={subtitleSourceTab === 'opensubtitles' ? 'is-active' : ''} onClick={() => { setSubtitleSourceTab('opensubtitles'); if (!subtitleSearchBusy) void searchOpenSubtitles(); }}>OpenSubtitles</button>
            </div>
            <div className="moovie-player__sub-settings" hidden={subtitlePanelTab !== 'tracks' || subtitleSourceTab !== 'opensubtitles'}>
              <div className="moovie-player__subtitle-sources">
                <div className="moovie-player__subtitle-source-row">
                  <label className="moovie-player__subtitle-language">
                    <span>OpenSubtitles language</span>
                    <select className="moovie-player__sub-select" value={subtitleLanguage} onChange={(event) => {
                      const language = event.target.value;
                      setSubtitleLanguage(language);
                      updateSettings((prev) => ({ ...prev, playback: { ...prev.playback, preferredSubtitleLanguage: language } }));
                    }} aria-label="Preferred subtitle language">
                      <option value="en">English</option><option value="es">Spanish</option><option value="fr">French</option><option value="de">German</option><option value="it">Italian</option><option value="pt">Portuguese</option><option value="ja">Japanese</option><option value="ko">Korean</option><option value="zh">Chinese</option><option value="hi">Hindi</option><option value="ar">Arabic</option><option value="ru">Russian</option>
                    </select>
                  </label>
                  <div className="moovie-player__subtitle-source-actions">
                    <button type="button" className="moovie-player__pill" onClick={() => void searchOpenSubtitles()} disabled={subtitleSearchBusy}>{subtitleSearchBusy ? 'Searching…' : 'Search OpenSubtitles'}</button>
                    <button type="button" className="moovie-player__pill" onClick={() => subtitleFileInputRef.current?.click()}>Upload SRT / VTT</button>
                  </div>
                </div>
                <input ref={subtitleFileInputRef} type="file" accept=".srt,.vtt,text/vtt,application/x-subrip" hidden onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = '';
                  if (!file) return;
                  if (file.size > 2_000_000) { setSubtitleSearchError('Subtitle file must be 2 MB or smaller.'); return; }
                  void file.text().then((text) => addSubtitleText(text, file.name, 'custom')).catch(() => setSubtitleSearchError('Could not read that subtitle file.'));
                }} />
              </div>
              {subtitleSearchResults.length > 0 && <div className="moovie-player__subtitle-track-list moovie-player__subtitle-track-list--search" aria-label="OpenSubtitles search results">
                {subtitleSearchResults.map((result) => {
                  const language = subtitleLanguageMeta(result.language);
                  return <button key={result.fileId} type="button" className="moovie-player__subtitle-track" title={result.release} disabled={subtitleSearchBusy} onClick={() => void downloadOpenSubtitle(result)}>
                    <span className="moovie-player__subtitle-flag" aria-hidden="true">{language.flag}</span>
                    <span className="moovie-player__subtitle-track-copy"><strong>{result.release}</strong><small>{language.name}{result.hearingImpaired ? ' · SDH' : ''}</small></span>
                    <span className="moovie-player__subtitle-track-action">{subtitleSearchBusy ? 'Loading…' : 'Add'}</span>
                  </button>;
                })}
              </div>}
              {subtitleSearchError && <p className="moovie-player__subtitle-status" role="status">{subtitleSearchError}</p>}
            </div>
            <div className="moovie-player__subtitle-available" hidden={subtitlePanelTab !== 'tracks' || subtitleSourceTab !== 'direct'}>
              {allSubtitleTracks.length > 3 && <input className="moovie-player__sub-search" type="search" value={subtitleTrackFilter} onChange={(event) => setSubtitleTrackFilter(event.target.value)} placeholder="Filter subtitles" aria-label="Filter available subtitles" />}
              <div className="moovie-player__subtitle-track-list" aria-label="Direct subtitles">
                <button type="button" className={`moovie-player__subtitle-track ${!subtitlesOn ? 'is-active' : ''}`} aria-pressed={!subtitlesOn} onClick={() => { setSubtitlesOn(false); setActiveSubUrl(null); }}>
                  <span className="moovie-player__subtitle-flag moovie-player__subtitle-flag--off" aria-hidden="true">×</span>
                  <span className="moovie-player__subtitle-track-copy"><strong>Off</strong><small>Hide subtitles</small></span>
                  {!subtitlesOn && <span className="moovie-player__subtitle-track-check" aria-hidden="true">✓</span>}
                </button>
                {allSubtitleTracks.filter((sub) => `${sub.label} ${sub.lang}`.toLowerCase().includes(subtitleTrackFilter.trim().toLowerCase())).map((sub) => {
                  const language = subtitleLanguageMeta(sub.lang);
                  const selected = subtitlesOn && activeSubUrl === sub.url;
                  return <button key={sub.url} type="button" className={`moovie-player__subtitle-track ${selected ? 'is-active' : ''}`} title={sub.label} aria-pressed={selected} onClick={() => { setActiveSubLang(sub.lang); setActiveSubUrl(sub.url); setSubtitlesOn(true); updateSettings((prev) => ({ ...prev, playback: { ...prev.playback, preferredSubtitleLanguage: sub.lang } })); }}>
                    <span className="moovie-player__subtitle-flag" aria-hidden="true">{language.flag}</span>
                    <span className="moovie-player__subtitle-track-copy"><strong>{sub.label}</strong><small>{language.name}</small></span>
                    {selected && <span className="moovie-player__subtitle-track-check" aria-hidden="true">✓</span>}
                  </button>;
                })}
                {allSubtitleTracks.length === 0 && <p className="moovie-player__subtitle-status">{activeServer === 'arceus' ? 'Arceus did not provide subtitle tracks for this stream.' : 'This stream did not provide subtitle tracks.'} Upload a file or search OpenSubtitles above.</p>}
              </div>
            </div>
            <div className="moovie-player__sub-settings" hidden={subtitlePanelTab !== 'appearance'}>
              <label className="moovie-player__sub-row">
                <span>Font</span>
                <select
                  className="moovie-player__sub-select"
                  value={settings.subtitles.font}
                  onChange={(e) =>
                    updateSubtitleSettings({
                      font: e.target.value as SubtitleSettings['font'],
                    })
                  }
                >
                  {SUBTITLE_FONT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="moovie-player__sub-row">
                <span>Size</span>
                <input
                  type="range"
                  min={12}
                  max={36}
                  value={settings.subtitles.textSize}
                  className="moovie-player__sub-range"
                  onChange={(e) => updateSubtitleSettings({ textSize: Number(e.target.value) })}
                />
                <em>{settings.subtitles.textSize}px</em>
              </label>
              <label className="moovie-player__sub-row">
                <span>Color</span>
                <input
                  type="color"
                  value={settings.subtitles.textColor}
                  className="moovie-player__sub-color"
                  onChange={(e) =>
                    updateSubtitleSettings({ textColor: e.target.value.toUpperCase() })
                  }
                />
                <em>{settings.subtitles.textColor}</em>
              </label>
              <label className="moovie-player__sub-row">
                <span>Opacity</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.subtitles.backgroundOpacity}
                  className="moovie-player__sub-range"
                  onChange={(e) =>
                    updateSubtitleSettings({ backgroundOpacity: Number(e.target.value) })
                  }
                />
                <em>{settings.subtitles.backgroundOpacity}%</em>
              </label>
              <label className="moovie-player__sub-row">
                <span>Blur</span>
                <input
                  type="range"
                  min={0}
                  max={16}
                  value={settings.subtitles.backgroundBlur}
                  className="moovie-player__sub-range"
                  onChange={(e) =>
                    updateSubtitleSettings({ backgroundBlur: Number(e.target.value) })
                  }
                />
                <em>{settings.subtitles.backgroundBlur}px</em>
              </label>
              <div className="moovie-player__sub-row moovie-player__sub-row--sync">
                <span>Sync</span>
                <input
                  type="range"
                  min={-60}
                  max={60}
                  step={0.5}
                  value={settings.subtitles.offsetSeconds}
                  className="moovie-player__sub-range"
                  aria-label="Subtitle sync offset"
                  onChange={(e) => updateSubtitleSettings({ offsetSeconds: Number(e.target.value) })}
                />
                <em>{formatSubtitleOffset(settings.subtitles.offsetSeconds)}</em>
              </div>
              <label className="moovie-player__sub-row moovie-player__sub-row--sync">
                <span>Position</span>
                <input type="range" min={0} max={25} step={1} value={settings.subtitles.verticalPosition || 0} className="moovie-player__sub-range" aria-label="Subtitle vertical position" onChange={(e) => updateSubtitleSettings({ verticalPosition: Number(e.target.value) })} />
                <em>{settings.subtitles.verticalPosition || 0}%</em>
              </label>
            </div>
          </div>}

          {settingsView === 'introdb' && <div className="moovie-player__popover-group">
            <p className="moovie-player__subtitle-status">Community timestamps are matched using this title’s TMDB id, episode, and playback duration.</p>
            <div className="moovie-player__popover-pills">
              <button type="button" className={`moovie-player__pill ${settings.playback.skipSegments ? 'is-active' : ''}`} onClick={() => updateSettings((prev) => ({ ...prev, playback: { ...prev.playback, skipSegments: !prev.playback.skipSegments } }))}>Skip buttons {settings.playback.skipSegments ? 'On' : 'Off'}</button>
              <button type="button" className={`moovie-player__pill ${settings.playback.autoSkipSegments ? 'is-active' : ''}`} onClick={() => updateSettings((prev) => ({ ...prev, playback: { ...prev.playback, autoSkipSegments: !prev.playback.autoSkipSegments } }))}>Auto skip {settings.playback.autoSkipSegments ? 'On' : 'Off'}</button>
            </div>
            {introDbSegments.length > 0 ? <div className="moovie-player__introdb-list">
              {introDbSegments.map((segment) => <div key={segment.id} className="moovie-player__introdb-row"><span>{INTRO_DB_SEGMENT_LABELS[segment.kind]}</span><strong>{formatTime(segment.startMs / 1000)} – {segment.endMs === null ? 'End' : formatTime(segment.endMs / 1000)}</strong>{typeof segment.submissionCount === 'number' && <small>{segment.submissionCount} submissions</small>}</div>)}
            </div> : <p className="moovie-player__subtitle-status">No skip markers are available for this version yet.</p>}
          </div>}

          {settingsView === 'speed' && <div className="moovie-player__popover-group">
            <div className="moovie-player__popover-pills">
              {SPEED_OPTIONS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  className={`moovie-player__pill ${playbackRate === rate ? 'is-active' : ''}`}
                  onClick={() => {
                    setPlaybackRate(rate);
                    if (videoRef.current) videoRef.current.playbackRate = rate;
                  }}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>}
        </div>
      )}

      {/* Bottom Bar — matches Settings -> Playback -> Your Player */}
      <div className="moovie-player__bar" onClick={(e) => e.stopPropagation()}>
        <div
          className="moovie-player__progress-wrap"
          onClick={handleProgressClick}
          onMouseMove={handleProgressHover}
          onMouseLeave={() => setPreviewRatio(null)}
        >
          {previewCue && previewTime !== null && previewRatio !== null && (
            <div
              className="moovie-player__preview"
              style={{
                left: `clamp(88px, ${previewRatio * 100}%, calc(100% - 88px))`,
              }}
              aria-hidden="true"
            >
              <div className="moovie-player__preview-thumb">
                <img
                  ref={previewImageRef}
                  className={`moovie-player__preview-image ${previewSpriteReady ? '' : 'is-loading'}`}
                  alt=""
                  draggable={false}
                  style={{ left: `-${previewCue.x}px`, top: `-${previewCue.y}px` }}
                  onLoad={() => setPreviewSpriteReady(true)}
                />
              </div>
              <span className="moovie-player__preview-time">
                {formatTime(previewTime)}
              </span>
            </div>
          )}
          <div
            ref={progressRef}
            className="moovie-player__progress"
            role="slider"
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={duration || 100}
            aria-valuenow={currentTime}
            tabIndex={0}
          >
            <span
              className="moovie-player__buffer"
              style={{ width: `${bufferedPercent}%` }}
            />
            {settings.playback.skipSegments && duration > 0 && introDbSegments.map((segment) => {
              const start = Math.max(0, Math.min(duration, segment.startMs / 1000));
              const end = Math.max(start, Math.min(duration, (segment.endMs ?? duration * 1000) / 1000));
              if (end <= start) return null;
              return <span
                key={segment.id}
                className="moovie-player__segment-marker"
                style={{ left: `${(start / duration) * 100}%`, width: `${Math.max((end - start) / duration * 100, 0.35)}%` }}
                title={`${INTRO_DB_SEGMENT_LABELS[segment.kind]} · ${formatTime(start)}–${formatTime(end)}`}
                aria-label={`${INTRO_DB_SEGMENT_LABELS[segment.kind]} marker from ${formatTime(start)} to ${formatTime(end)}`}
              />;
            })}
            <span
              className="moovie-player__fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="moovie-player__controls">
          {visibleControls.map((ctrl) => {
            if (ctrl.id === 'cast') return null;
            if (ctrl.id === 'next' && mediaType === 'movie') return null;
            if (ctrl.id === 'episodes' && mediaType === 'movie') return null;

            const isDisabled =
              ctrl.id === 'next' && !canNextEpisode;
            const isActive =
              (ctrl.id === 'subtitles' && subtitlesOn) ||
              (ctrl.id === 'settings' && settingsOpen) ||
              (ctrl.id === 'episodes' && settingsOpen && settingsView === 'episodes');

            return (
              <React.Fragment key={ctrl.id}>
                {ctrl.id === 'fullscreen' && castControl && (
                  <button
                    type="button"
                    className={`moovie-player__btn moovie-player__cast-btn ${isCasting ? 'is-active' : ''}`}
                    title={castControlLabel}
                    aria-label={castControlLabel}
                    disabled={!streamUrl || castBusy}
                    onClick={() => handleControlClick('cast')}
                  >
                    <PlayerControlIcon id="cast" isPlaying={isPlaying} isMuted={isMuted} isFullscreen={isFullscreen} />
                  </button>
                )}
                <button
                  ref={ctrl.id === 'episodes' ? episodeTriggerRef : undefined}
                  type="button"
                  className={`moovie-player__btn moovie-player__btn--${ctrl.id} ${ctrl.id === 'episodes' ? 'moovie-player__episodes-btn' : ''} ${ctrl.id === 'next' ? 'moovie-player__next-episode-btn' : ''} ${isActive ? 'is-active' : ''}`}
                  title={ctrl.label}
                  aria-label={ctrl.label}
                  disabled={isDisabled}
                  onClick={() => handleControlClick(ctrl.id)}
                  onPointerUp={ctrl.id === 'fullscreen' ? () => toggleFullscreen() : undefined}
                >
                  <PlayerControlIcon
                    id={ctrl.id}
                    isPlaying={isPlaying}
                    isMuted={isMuted}
                    isFullscreen={isFullscreen}
                  />
                </button>
                {ctrl.id === 'fullscreen' && chatSplit && isFullscreen && (
                  <button
                    type="button"
                    className={`moovie-player__btn moovie-player__chat-split-btn ${chatSplit.active ? 'is-active' : ''}`}
                    title={chatSplit.active ? 'Hide chat' : 'Show chat beside video (70/30 split)'}
                    aria-label="Toggle chat beside video"
                    aria-pressed={chatSplit.active}
                    onClick={() => chatSplit.onToggle()}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /><path d="M8 12h.01" /><path d="M12 12h.01" /><path d="M16 12h.01" /></svg>
                  </button>
                )}
                {ctrl.id === 'volume' && (
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="moovie-player__volume"
                    aria-label="Volume level"
                  />
                )}
              </React.Fragment>
            );
          })}
          <span className="moovie-player__time">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>
      </div>
    </div>
  );
}
