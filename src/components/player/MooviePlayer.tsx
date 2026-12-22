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
import { fetchPartnerStream, fetchRayquazaStream, type StreamSubtitleTrack } from '@/lib/stream';
import type { PlayerControlId, SubtitleSettings } from '@/lib/settings';
import type { Episode, TVShowDetails } from '@/types/tmdb';

export interface MooviePlayerProps {
  title?: string;
  backdropPath?: string;
  posterPath?: string;
  mediaId: string | number;
  imdbId?: string;
  mediaType?: 'movie' | 'tv';
  preferredServer?: 'arceus' | 'giratina';
  season?: number;
  episode?: number;
  releaseYear?: string;
  backHref?: string;
  canNextEpisode?: boolean;
  onNextEpisode?: () => void;
  onOpenEpisodes?: () => void;
  seasons?: TVShowDetails['seasons'];
  episodes?: Episode[];
  episodesLoading?: boolean;
  onSeasonChange?: (season: number) => void;
  onSelectEpisode?: (episode: number) => void;
  onReady?: () => void;
  onUnavailable?: () => void;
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
  season = 1,
  episode = 1,
  releaseYear,
  backHref,
  canNextEpisode = false,
  onNextEpisode,
  onOpenEpisodes,
  seasons = [],
  episodes = [],
  episodesLoading = false,
  onSeasonChange,
  onSelectEpisode,
  onReady,
  onUnavailable,
}: MooviePlayerProps) {
  const router = useRouter();
  const { settings, updateSettings } = useSettings();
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
  const lastTimeRef = useRef(0);
  const lastProgressSaveAtRef = useRef(0);
  const previewImageRef = useRef<HTMLImageElement>(null);
  const previewSpriteUrlRef = useRef<string | null>(null);
  const refreshSubtitleCueRef = useRef<(() => void) | null>(null);

  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [streamKey, setStreamKey] = useState(0);
  const [assetBaseUrls, setAssetBaseUrls] = useState<string[]>([]);
  const [qualityOptions, setQualityOptions] = useState<StreamQualityOption[]>([]);
  const [activeQualityLabel, setActiveQualityLabel] = useState<string | null>(null);
  const [subtitleTracks, setSubtitleTracks] = useState<StreamSubtitleTrack[]>([]);
  const [customSubtitleTracks, setCustomSubtitleTracks] = useState<StreamSubtitleTrack[]>([]);
  const customSubtitleTracksRef = useRef<StreamSubtitleTrack[]>([]);
  const [subtitleSearchResults, setSubtitleSearchResults] = useState<Array<{ fileId: number; language: string; release: string; fileName: string; hearingImpaired: boolean }>>([]);
  const [subtitleSearchBusy, setSubtitleSearchBusy] = useState(false);
  const [subtitleSearchError, setSubtitleSearchError] = useState('');
  const [subtitleLanguage, setSubtitleLanguage] = useState('en');
  const [subtitlePanelTab, setSubtitlePanelTab] = useState<'tracks' | 'appearance'>('tracks');
  const [subtitleTrackFilter, setSubtitleTrackFilter] = useState('');
  const subtitleFileInputRef = useRef<HTMLInputElement>(null);
  const allSubtitleTracks = useMemo(() => [...subtitleTracks, ...customSubtitleTracks], [subtitleTracks, customSubtitleTracks]);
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
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [subtitlesOn, setSubtitlesOn] = useState(settings.playback.autoEnableSubtitles);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [episodesOpen, setEpisodesOpen] = useState(false);
  const [episodePickerSeason, setEpisodePickerSeason] = useState(season);
  useEffect(() => setEpisodePickerSeason(season), [season]);
  const episodeTriggerRef = useRef<HTMLButtonElement>(null);
  const activeEpisodeRef = useRef<HTMLButtonElement>(null);
  const [settingsView, setSettingsView] = useState<'main' | 'server' | 'quality' | 'subtitles' | 'speed' | 'introdb'>('main');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [seekFeedback, setSeekFeedback] = useState<string | null>(null);
  const [videoError, setVideoError] = useState(false);
  const [activeServer, setActiveServer] = useState<'arceus' | 'giratina'>('arceus');
  const giratinaTriedRef = useRef(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [bufferingMsgIndex, setBufferingMsgIndex] = useState(0);
  const [castSessionActive, setCastSessionActive] = useState(false);
  const [wirelessPlaybackActive, setWirelessPlaybackActive] = useState(false);
  const [castBusy, setCastBusy] = useState(false);
  const isCasting = castSessionActive || wirelessPlaybackActive;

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
    setIsBuffering(false);
    setResolving(false);
    if (activeServer === 'arceus' && !giratinaTriedRef.current) {
      const video = videoRef.current;
      const resumeTime = video?.currentTime || lastTimeRef.current;
      if (resumeTime > 0) {
        pendingResumeRef.current = { time: resumeTime, shouldPlay: video ? !video.paused : !settings.playback.lowDataMode };
      }
      giratinaTriedRef.current = true;
      setResolving(true);
      void fetchRayquazaStream(mediaId, mediaType, season, episode).then(({ data }) => {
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
  }, [activeServer, episode, mediaId, mediaType, season, settings.playback.lowDataMode]);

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
  }, []);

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
    unavailableNotifiedRef.current = true;
    onUnavailableRef.current?.();
  }, [resolving, videoError]);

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
      if (preferredServer === 'giratina') {
        giratinaTriedRef.current = true;
        const giratina = await fetchRayquazaStream(mediaId, mediaType, season, episode);
        if (cancelled) return;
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
        setVideoError(true);
        return;
      }
      const partner = await fetchPartnerStream(mediaId, mediaType, season, episode);
      if (cancelled) return;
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
      const giratina = await fetchRayquazaStream(mediaId, mediaType, season, episode);
      if (cancelled) return;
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
      setVideoError(true);
    }

    loadStream()
      .catch(() => {
        if (cancelled) return;
        setStreamUrl(null);
        giratinaTriedRef.current = true;
        return fetchRayquazaStream(mediaId, mediaType, season, episode).then(({ data }) => {
          if (cancelled) return;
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

    discoverSubtitleTracks(assetBaseUrls[0], {
      signal: controller.signal,
      restDelayMs: 4000,
      onProgress: (tracks) => {
        if (cancelled) return;
        setSubtitleTracks(tracks);
        setActiveSubLang((prev) => {
          if (prev && tracks.some((track) => track.lang === prev)) return prev;
          const preferred = tracks.find((track) => track.lang === 'en') || tracks[0] || null;
          return preferred?.lang || null;
        });
        setActiveSubUrl((prev) => {
          if (prev && tracks.some((track) => track.url === prev)) return prev;
          return (tracks.find((track) => track.lang === 'en') || tracks[0])?.url || null;
        });
      },
    }).catch(() => {});

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [assetBaseUrls]);

  const reloadArceus = async () => {
    setActiveServer('arceus');
    giratinaTriedRef.current = false;
    if (streamUrl && !videoError) return;
    setResolving(true);
    setVideoError(false);
    setVaultMessage(null);
    pendingResumeRef.current = null;
    try {
      const partner = await fetchPartnerStream(mediaId, mediaType, season, episode);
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
      instance.on(Hls.Events.MANIFEST_PARSED, () => {
        if (hlsRef.current !== instance) return;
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
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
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
  }, [isMuted]);

  const handleVolumeChange = useCallback((nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    if (videoRef.current) {
      videoRef.current.volume = clamped;
      videoRef.current.muted = clamped === 0;
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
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
    if (target.closest('.moovie-player__episode-panel')) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setEpisodesOpen(false);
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
        if (onOpenEpisodes) onOpenEpisodes();
        else setEpisodesOpen((open) => !open);
        break;
      case 'settings':
        setSettingsOpen((o) => { if (!o) setSettingsView('main'); return !o; });
        break;
      case 'cast':
        void handleCastClick();
        break;
      case 'fullscreen':
        toggleFullscreen();
        break;
    }
  };

  useEffect(() => {
    if (episodesOpen) activeEpisodeRef.current?.focus();
  }, [episodesOpen]);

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

  return (
    <div
      ref={containerRef}
      className={`moovie-player ${controlsVisible ? 'is-controls-visible' : 'is-controls-hidden'}`}
      tabIndex={0}
      role="region"
      aria-label={`Moovie Server video player: ${title}`}
      onMouseMove={scheduleHideControls}
      onKeyDown={handleKeyDown}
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
          ref={videoRef}
          className="moovie-player__video"
          crossOrigin="anonymous"
          playsInline
          autoPlay={!settings.playback.lowDataMode}
          onPlay={() => {
            setIsPlaying(true);
            setAutoplayBlocked(false);
          }}
          onPlaying={() => {
            setIsPlaying(true);
            setIsBuffering(false);
          }}
          onPause={() => {
            setIsPlaying(false);
            setIsBuffering(false);
            persistPlaybackProgress();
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
            <div className="moovie-player__settings-heading">
              {settingsView !== 'main' && <button type="button" className="moovie-player__settings-back" onClick={() => setSettingsView('main')}>‹ Player settings</button>}
              <h2>{settingsView === 'main' ? 'Settings' : ({ server: 'Server', quality: 'Quality', subtitles: 'Subtitles', speed: 'Playback speed', introdb: 'IntroDB skip markers' } as const)[settingsView]}</h2>
            </div>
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
              <button type="button" onClick={() => setSettingsView('server')}><span>Server</span><span>{activeServer === 'giratina' ? 'Giratina' : 'Arceus'} <b>›</b></span></button>
              {qualityOptions.length > 0 && <button type="button" onClick={() => setSettingsView('quality')}><span>Quality</span><span>{activeQualityLabel || 'Auto'} <b>›</b></span></button>}
              <button type="button" onClick={() => setSettingsView('subtitles')}><span>Subtitles</span><span>{subtitlesOn ? (allSubtitleTracks.find((sub) => sub.url === activeSubUrl)?.label || 'On') : 'Off'} <b>›</b></span></button>
              {mediaType === 'tv' && <button type="button" onClick={() => { setSettingsOpen(false); if (onOpenEpisodes) onOpenEpisodes(); else setEpisodesOpen(true); }}><span>Episodes</span><span>S{season} · E{episode} <b>›</b></span></button>}
              <button type="button" onClick={() => setSettingsView('introdb')}><span>IntroDB</span><span>{introDbSegments.length ? `${introDbSegments.length} markers` : 'Skip markers'} <b>›</b></span></button>
              <button type="button" onClick={() => setSettingsView('speed')}><span>Playback speed</span><span>{playbackRate}× <b>›</b></span></button>
            </nav>
            <div className="moovie-player__settings-volume">
              <button type="button" onClick={toggleMute}>{isMuted ? 'Unmute' : 'Mute'}</button>
              <input type="range" min={0} max={1} step={0.05} value={isMuted ? 0 : volume} onChange={(event) => handleVolumeChange(Number(event.target.value))} aria-label="Volume level" />
            </div>
          </>}

          {settingsView === 'server' && <div className="moovie-player__popover-group">
            <span className="moovie-player__popover-label">Server</span>
            <div className="moovie-player__popover-pills">
              <button
                type="button"
                className={`moovie-player__pill ${activeServer === 'arceus' ? 'is-active' : ''}`}
                onClick={() => void reloadArceus()}
              >
                Arceus
              </button>
              <button type="button" className={`moovie-player__pill ${activeServer === 'giratina' ? 'is-active' : ''}`} onClick={() => { setVideoError(false); setResolving(true); void fetchRayquazaStream(mediaId, mediaType, season, episode).then(({ data }) => { if (data?.success && data.streamUrl) { setActiveServer('giratina'); setStreamUrl(data.streamUrl); setIsBuffering(true); setSubtitleTracks(data.subtitles || []); setStreamKey((key) => key + 1); } else setVideoError(true); }).finally(() => setResolving(false)); }}>Giratina</button>
            </div>
          </div>}

          {settingsView === 'quality' && qualityOptions.length > 0 && (
            <div className="moovie-player__popover-group">
              <span className="moovie-player__popover-label">Quality</span>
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
            <div className="moovie-player__subtitle-panel-head">
              <span className="moovie-player__popover-label">Subtitles</span>
              <div className="moovie-player__subtitle-tabs" role="tablist" aria-label="Subtitle options">
                <button type="button" role="tab" aria-selected={subtitlePanelTab === 'tracks'} className={subtitlePanelTab === 'tracks' ? 'is-active' : ''} onClick={() => setSubtitlePanelTab('tracks')}>Captions</button>
                <button type="button" role="tab" aria-selected={subtitlePanelTab === 'appearance'} className={subtitlePanelTab === 'appearance' ? 'is-active' : ''} onClick={() => setSubtitlePanelTab('appearance')}>Appearance</button>
              </div>
            </div>
            <div className="moovie-player__sub-settings" hidden={subtitlePanelTab !== 'tracks'}>
              <div className="moovie-player__subtitle-sources">
                <div className="moovie-player__subtitle-source-row">
                  <label className="moovie-player__subtitle-language">
                    <span>OpenSubtitles language</span>
                    <select className="moovie-player__sub-select" value={subtitleLanguage} onChange={(event) => setSubtitleLanguage(event.target.value)} aria-label="OpenSubtitles language">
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
              {subtitleSearchResults.length > 0 && <div className="moovie-player__subtitle-track-list" aria-label="OpenSubtitles search results">
                {subtitleSearchResults.map((result) => {
                  const language = subtitleLanguageMeta(result.language);
                  return <button key={result.fileId} type="button" className="moovie-player__subtitle-track" disabled={subtitleSearchBusy} onClick={() => void downloadOpenSubtitle(result)}>
                    <span className="moovie-player__subtitle-flag" aria-hidden="true">{language.flag}</span>
                    <span className="moovie-player__subtitle-track-copy"><strong>{result.release}</strong><small>{language.name}{result.hearingImpaired ? ' · SDH' : ''}</small></span>
                    <span className="moovie-player__subtitle-track-action">{subtitleSearchBusy ? 'Loading…' : 'Add'}</span>
                  </button>;
                })}
              </div>}
              {subtitleSearchError && <p className="moovie-player__subtitle-status" role="status">{subtitleSearchError}</p>}
            </div>
            <div className="moovie-player__subtitle-available" hidden={subtitlePanelTab !== 'tracks'}>
              <div className="moovie-player__subtitle-list-head"><span className="moovie-player__popover-label">Available subtitles</span><small>{allSubtitleTracks.length}</small></div>
              {allSubtitleTracks.length > 3 && <input className="moovie-player__sub-search" type="search" value={subtitleTrackFilter} onChange={(event) => setSubtitleTrackFilter(event.target.value)} placeholder="Filter subtitles" aria-label="Filter available subtitles" />}
              <div className="moovie-player__subtitle-track-list" aria-label="Available subtitles">
                <button type="button" className={`moovie-player__subtitle-track ${!subtitlesOn ? 'is-active' : ''}`} aria-pressed={!subtitlesOn} onClick={() => { setSubtitlesOn(false); setActiveSubUrl(null); }}>
                  <span className="moovie-player__subtitle-flag moovie-player__subtitle-flag--off" aria-hidden="true">×</span>
                  <span className="moovie-player__subtitle-track-copy"><strong>Off</strong><small>Hide subtitles</small></span>
                  {!subtitlesOn && <span className="moovie-player__subtitle-track-check" aria-hidden="true">✓</span>}
                </button>
                {allSubtitleTracks.filter((sub) => `${sub.label} ${sub.lang}`.toLowerCase().includes(subtitleTrackFilter.trim().toLowerCase())).map((sub) => {
                  const language = subtitleLanguageMeta(sub.lang);
                  const selected = subtitlesOn && activeSubUrl === sub.url;
                  return <button key={sub.url} type="button" className={`moovie-player__subtitle-track ${selected ? 'is-active' : ''}`} aria-pressed={selected} onClick={() => { setActiveSubLang(sub.lang); setActiveSubUrl(sub.url); setSubtitlesOn(true); }}>
                    <span className="moovie-player__subtitle-flag" aria-hidden="true">{language.flag}</span>
                    <span className="moovie-player__subtitle-track-copy"><strong>{sub.label}</strong><small>{language.name}</small></span>
                    {selected && <span className="moovie-player__subtitle-track-check" aria-hidden="true">✓</span>}
                  </button>;
                })}
                {allSubtitleTracks.length === 0 && <p className="moovie-player__subtitle-status">No stream subtitles are available yet. Upload a file or search OpenSubtitles above.</p>}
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
            <span className="moovie-player__popover-label">Skip markers by TheIntroDB</span>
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
            <span className="moovie-player__popover-label">Speed</span>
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

      {mediaType === 'tv' && episodesOpen && (
        <aside className="moovie-player__episode-panel" aria-label="Episodes" onClick={(e) => e.stopPropagation()}>
          <div className="moovie-player__episode-tools">
            <SeasonPicker seasons={seasons} currentSeason={episodePickerSeason} onSeasonChange={(value) => { setEpisodePickerSeason(value); onSeasonChange?.(value); }} />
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
                  <button ref={item.episode_number === episode ? activeEpisodeRef : undefined} type="button" tabIndex={item.episode_number === episode ? 0 : -1} className={`moovie-player__episode-item ${item.episode_number === episode ? 'is-active' : ''}`} aria-current={item.episode_number === episode ? 'true' : undefined} onClick={() => { onSelectEpisode?.(item.episode_number); setEpisodesOpen(false); episodeTriggerRef.current?.focus(); }}>
                    <span className="moovie-player__episode-still">{item.still_path ? <img src={getWebImage(item.still_path, 'small')} alt="" /> : <span>EP {String(item.episode_number).padStart(2, '0')}</span>}</span>
                    <span className="moovie-player__episode-copy"><strong>{item.episode_number}. {item.name || `Episode ${item.episode_number}`}</strong><small>{item.runtime ? `${item.runtime} min` : `Episode ${item.episode_number}`}</small></span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </aside>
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
              (ctrl.id === 'episodes' && episodesOpen);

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
                >
                  <PlayerControlIcon
                    id={ctrl.id}
                    isPlaying={isPlaying}
                    isMuted={isMuted}
                    isFullscreen={isFullscreen}
                  />
                </button>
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
