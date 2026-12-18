'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Hls from 'hls.js';
import { toCloudflareImageUrl } from '@/lib/cdn';
import { createCloudflareFragmentLoader } from '@/lib/hlsCloudflareLoader';
import { useSettings } from '@/context/SettingsContext';
import { getWebImage } from '@/lib/image';
import {
  fetchPartnerStream,
  fetchRayquazaStream,
  resolveDedicatedStreamUrl,
  type StreamQualitySource,
  type StreamSubtitleTrack,
} from '@/lib/stream';
import type { PlayerControlId, StreamQuality } from '@/lib/settings';

export interface MooviePlayerProps {
  title?: string;
  backdropPath?: string;
  posterPath?: string;
  mediaId: string | number;
  mediaType?: 'movie' | 'tv';
  season?: number;
  episode?: number;
  releaseYear?: string;
  backHref?: string;
  canNextEpisode?: boolean;
  onNextEpisode?: () => void;
  onOpenEpisodes?: () => void;
  onReady?: () => void;
}

const SUBTITLE_FONT_MAP: Record<string, string> = {
  default: 'var(--font-ui)',
  fraunces: 'var(--font-display)',
  'general-sans': "'General Sans', sans-serif",
  mono: 'var(--font-mono)',
  serif: 'Georgia, serif',
};

const QUALITY_OPTIONS: StreamQuality[] = ['auto', '360p', '480p', '720p', '1080p'];
const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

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
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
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
  mediaType = 'movie',
  season = 1,
  episode = 1,
  releaseYear,
  backHref,
  canNextEpisode = false,
  onNextEpisode,
  onOpenEpisodes,
  onReady,
}: MooviePlayerProps) {
  const router = useRouter();
  const { settings, updateSettings } = useSettings();
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const tapTimerRef = useRef<number | null>(null);
  const cloudflareAssetFailuresRef = useRef(0);
  const cloudflarePlaybackKeyRef = useRef('');

  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [qualitySources, setQualitySources] = useState<StreamQualitySource[]>([]);
  const [activeQualityLabel, setActiveQualityLabel] = useState<string | null>(null);
  const [subtitleTracks, setSubtitleTracks] = useState<StreamSubtitleTrack[]>([]);
  const [activeSubLang, setActiveSubLang] = useState<string | null>(null);
  const [activeCueText, setActiveCueText] = useState<string>('');
  const [vaultMessage, setVaultMessage] = useState<string | null>(null);
  const [resolving, setResolving] = useState(true);
  const [activeServer, setActiveServer] = useState<'arceus' | 'rayquaza' | 'zekrom'>('arceus');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [subtitlesOn, setSubtitlesOn] = useState(settings.playback.autoEnableSubtitles);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [seekFeedback, setSeekFeedback] = useState<string | null>(null);
  const [videoError, setVideoError] = useState(false);
  const fallbackAttemptedRef = useRef(false);
  const fallbackResolvingRef = useRef(false);

  const tryVumetoFallback = useCallback(async () => {
    if (fallbackAttemptedRef.current || fallbackResolvingRef.current) return;
    fallbackAttemptedRef.current = true;
    fallbackResolvingRef.current = true;
    setResolving(true);
    try {
      const fallbackUrl = await resolveDedicatedStreamUrl(
        mediaId,
        mediaType,
        season,
        episode,
        title,
        releaseYear
      );
      if (fallbackUrl && fallbackUrl !== streamUrl) {
        setActiveServer('zekrom');
        setVideoError(false);
        setStreamUrl(fallbackUrl);
      } else {
        setVideoError(true);
      }
    } catch {
      setVideoError(true);
    } finally {
      fallbackResolvingRef.current = false;
      setResolving(false);
    }
  }, [mediaId, mediaType, season, episode, title, releaseYear, streamUrl]);

  const visibleControls = useMemo(
    () => settings.playback.playerControls.filter((c) => c.visible),
    [settings.playback.playerControls]
  );

  const effectiveQuality = settings.playback.lowDataMode
    ? '360p'
    : settings.playback.defaultQuality;

  const bgImage = backdropPath
    ? getWebImage(backdropPath, 'large')
    : posterPath
    ? getWebImage(posterPath, 'medium')
    : '';

  useEffect(() => {
    let cancelled = false;
    const playbackKey = `${mediaType}:${mediaId}:${season}:${episode}`;
    if (cloudflarePlaybackKeyRef.current !== playbackKey) {
      cloudflarePlaybackKeyRef.current = playbackKey;
      cloudflareAssetFailuresRef.current = 0;
    }
    fallbackAttemptedRef.current = false;
    fallbackResolvingRef.current = false;
    setResolving(true);
    setVideoError(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setQualitySources([]);
    setActiveQualityLabel(null);
    setSubtitleTracks([]);
    setActiveSubLang(null);
    setActiveCueText('');
    setVaultMessage(null);

    async function loadStream() {
      const partner = await fetchPartnerStream(mediaId, mediaType, season, episode);
      if (cancelled) return;
      if (partner.data?.success && partner.data.streamUrl) {
        setActiveServer('arceus');
        setStreamUrl(partner.data.streamUrl);
        setQualitySources(partner.data.qualitySources || []);
        setActiveQualityLabel(partner.data.qualitySources?.[0]?.label || partner.data.quality || null);
        const subs = partner.data.subtitles || [];
        setSubtitleTracks(subs);
        const defaultSub = subs.find((s) => s.default) || subs[0] || null;
        if (defaultSub && (settings.playback.autoEnableSubtitles || defaultSub.default)) {
          setActiveSubLang(defaultSub.lang);
          if (settings.playback.autoEnableSubtitles) setSubtitlesOn(true);
        }
        return;
      }

      if (partner.status === 404) {
        setVaultMessage('This title is not available in the stream vault yet.');
      } else if (partner.status === 429) {
        setVaultMessage('Stream rate limit reached — please wait a moment and try again.');
      }

      const rayquaza = await fetchRayquazaStream(mediaId, mediaType, season, episode);
      if (cancelled) return;
      if (rayquaza.data?.success && rayquaza.data.streamUrl) {
        setActiveServer('rayquaza');
        setStreamUrl(rayquaza.data.streamUrl);
        setQualitySources([]);
        setActiveQualityLabel(rayquaza.data.quality || null);
        const subs = rayquaza.data.subtitles || [];
        setSubtitleTracks(subs);
        const defaultSub = subs.find((s) => s.default) || subs[0] || null;
        if (defaultSub && settings.playback.autoEnableSubtitles) {
          setActiveSubLang(defaultSub.lang);
          setSubtitlesOn(true);
        }
        return;
      }

      fallbackAttemptedRef.current = true;
      const fallbackUrl = await resolveDedicatedStreamUrl(
        mediaId,
        mediaType,
        season,
        episode,
        title,
        releaseYear
      );
      if (!cancelled) {
        if (fallbackUrl) setActiveServer('zekrom');
        setStreamUrl(fallbackUrl);
      }
    }

    loadStream()
      .catch(() => {
        if (!cancelled) setStreamUrl(null);
      })
      .finally(() => {
        if (!cancelled) {
          setResolving(false);
          onReady?.();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [mediaId, mediaType, season, episode, title, releaseYear, settings.playback.autoEnableSubtitles, onReady]);

  const selectServer = async (server: 'arceus' | 'rayquaza' | 'zekrom') => {
    if (server === activeServer && streamUrl && !videoError) return;
    setResolving(true);
    setVideoError(false);
    setVaultMessage(null);
    fallbackAttemptedRef.current = server === 'zekrom';
    try {
      if (server === 'arceus') {
        const partner = await fetchPartnerStream(mediaId, mediaType, season, episode);
        if (partner.data?.success && partner.data.streamUrl) {
          setActiveServer('arceus');
          setQualitySources(partner.data.qualitySources || []);
          setActiveQualityLabel(partner.data.qualitySources?.[0]?.label || partner.data.quality || null);
          setSubtitleTracks(partner.data.subtitles || []);
          setStreamUrl(partner.data.streamUrl);
          return;
        }
        setVaultMessage(partner.data?.error || 'Arceus has no stream for this title.');
        setVideoError(true);
        return;
      }

      if (server === 'rayquaza') {
        const result = await fetchRayquazaStream(mediaId, mediaType, season, episode);
        if (result.data?.success && result.data.streamUrl) {
          setActiveServer('rayquaza');
          setQualitySources([]);
          setActiveQualityLabel(result.data.quality || null);
          setSubtitleTracks(result.data.subtitles || []);
          setStreamUrl(result.data.streamUrl);
          return;
        }
        setVaultMessage(result.data?.error || 'Rayquaza has no stream for this title.');
        setVideoError(true);
        return;
      }

      const url = await resolveDedicatedStreamUrl(mediaId, mediaType, season, episode, title, releaseYear);
      if (url) {
        setActiveServer('zekrom');
        setQualitySources([]);
        setActiveQualityLabel(null);
        setSubtitleTracks([]);
        setStreamUrl(url);
      } else {
        setVaultMessage('Zekrom has no stream for this title.');
        setVideoError(true);
      }
    } catch {
      setVaultMessage(`${server === 'arceus' ? 'Arceus' : server === 'rayquaza' ? 'Rayquaza' : 'Zekrom'} could not load this title.`);
      setVideoError(true);
    } finally {
      setResolving(false);
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamUrl) return;

    const isHls = /\.m3u8(\?|$)/i.test(streamUrl) || streamUrl.includes('master.m3u8') || streamUrl.includes('hls=1');
    let hls: Hls | null = null;

    if (isHls && Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        fLoader: createCloudflareFragmentLoader(cloudflareAssetFailuresRef),
      });
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (!settings.playback.lowDataMode) {
          video.play().catch(() => {});
        }
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          void tryVumetoFallback();
        }
      });
    } else {
      video.src = streamUrl;
      if (!settings.playback.lowDataMode) {
        video.play().catch(() => {});
      }
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
      video.removeAttribute('src');
      video.load();
    };
  }, [streamUrl, settings.playback.lowDataMode, tryVumetoFallback]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncTracks = () => {
      const tracks = video.textTracks;
      let selectedTrack: TextTrack | null = null;
      for (let i = 0; i < tracks.length; i++) {
        const t = tracks[i];
        const isMatch = subtitlesOn && (!activeSubLang || t.language === activeSubLang);
        if (isMatch && !selectedTrack) {
          t.mode = 'hidden';
          selectedTrack = t;
        } else {
          t.mode = 'disabled';
        }
      }

      if (!selectedTrack) {
        setActiveCueText('');
        return;
      }

      const updateCue = () => {
        const cues = selectedTrack?.activeCues;
        if (!cues || cues.length === 0) {
          setActiveCueText('');
          return;
        }
        const texts: string[] = [];
        for (let j = 0; j < cues.length; j++) {
          const cue = cues[j] as VTTCue;
          if (cue.text) texts.push(cue.text.replace(/<[^>]+>/g, ''));
        }
        setActiveCueText(texts.join('\n'));
      };

      updateCue();
      selectedTrack.oncuechange = updateCue;
    };

    syncTracks();
    const list = video.textTracks;
    list.addEventListener?.('addtrack', syncTracks);
    return () => {
      list.removeEventListener?.('addtrack', syncTracks);
    };
  }, [subtitlesOn, activeSubLang, subtitleTracks, streamUrl]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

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
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [streamUrl]);

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (video && streamUrl) {
        const next = Math.max(0, Math.min(video.duration || 0, video.currentTime + delta));
        video.currentTime = next;
        setCurrentTime(next);
      } else if (duration > 0) {
        setCurrentTime((t) => Math.max(0, Math.min(duration, t + delta)));
      }
      showSeekToast(delta > 0 ? `+${delta}s` : `${delta}s`);
    },
    [streamUrl, duration, showSeekToast]
  );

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

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const bar = progressRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const target = ratio * (duration || 0);
    if (videoRef.current && streamUrl) {
      videoRef.current.currentTime = target;
    }
    setCurrentTime(target);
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
        setSubtitlesOn((s) => !s);
        break;
      case 'episodes':
        if (onOpenEpisodes) {
          onOpenEpisodes();
        } else {
          const el = document.querySelector('.episode-navigator');
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        break;
      case 'settings':
        setSettingsOpen((o) => !o);
        break;
      case 'fullscreen':
        toggleFullscreen();
        break;
    }
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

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
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={() => {
            const v = videoRef.current;
            if (!v) return;
            setCurrentTime(v.currentTime);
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
          }}
          onEnded={() => {
            setIsPlaying(false);
            if (settings.playback.autoNextEpisode && canNextEpisode && onNextEpisode) {
              onNextEpisode();
            }
          }}
          onError={() => void tryVumetoFallback()}
        >
          {subtitleTracks.map((sub) => {
            const cloudflareUrl = toCloudflareImageUrl(sub.url);
            return (
              <track
                key={`${sub.lang}-${sub.url}`}
                kind="subtitles"
                src={cloudflareUrl || sub.url}
                data-bunny-fallback-url={cloudflareUrl ? sub.url : undefined}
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

      {subtitlesOn && activeCueText && (
        <div className="moovie-player__subtitles" aria-live="polite">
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
        <span className="moovie-player__badge">
          Moovie Server · {activeQualityLabel || effectiveQuality}
        </span>
      </div>

      {/* Settings Popover */}
      {settingsOpen && (
        <div
          className="moovie-player__popover"
          role="dialog"
          aria-label="Player settings"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="moovie-player__popover-group">
            <span className="moovie-player__popover-label">Server</span>
            <div className="moovie-player__popover-pills">
              <button type="button" className={`moovie-player__pill ${activeServer === 'arceus' ? 'is-active' : ''}`} onClick={() => void selectServer('arceus')}>Arceus</button>
              <button type="button" className={`moovie-player__pill ${activeServer === 'rayquaza' ? 'is-active' : ''}`} onClick={() => void selectServer('rayquaza')}>Rayquaza</button>
              <button type="button" className={`moovie-player__pill ${activeServer === 'zekrom' ? 'is-active' : ''}`} onClick={() => void selectServer('zekrom')}>Zekrom</button>
            </div>
          </div>

          <div className="moovie-player__popover-group">
            <span className="moovie-player__popover-label">Quality</span>
            <div className="moovie-player__popover-pills">
              {qualitySources.length > 0
                ? qualitySources.map((src) => (
                    <button
                      key={`${src.label}-${src.height}`}
                      type="button"
                      className={`moovie-player__pill ${activeQualityLabel === src.label ? 'is-active' : ''}`}
                      onClick={() => {
                        setActiveQualityLabel(src.label);
                        setVideoError(false);
                        setStreamUrl(src.streamUrl);
                      }}
                    >
                      {src.label}
                    </button>
                  ))
                : QUALITY_OPTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={settings.playback.lowDataMode && q !== '360p'}
                      className={`moovie-player__pill ${effectiveQuality === q ? 'is-active' : ''}`}
                      onClick={() =>
                        updateSettings((prev) => ({
                          ...prev,
                          playback: { ...prev.playback, defaultQuality: q },
                        }))
                      }
                    >
                      {q}
                    </button>
                  ))}
            </div>
          </div>

          {subtitleTracks.length > 0 && (
            <div className="moovie-player__popover-group">
              <span className="moovie-player__popover-label">Subtitles</span>
              <div className="moovie-player__popover-pills">
                <button
                  type="button"
                  className={`moovie-player__pill ${!subtitlesOn ? 'is-active' : ''}`}
                  onClick={() => setSubtitlesOn(false)}
                >
                  Off
                </button>
                {subtitleTracks.map((sub) => (
                  <button
                    key={sub.lang}
                    type="button"
                    className={`moovie-player__pill ${subtitlesOn && activeSubLang === sub.lang ? 'is-active' : ''}`}
                    onClick={() => {
                      setActiveSubLang(sub.lang);
                      setSubtitlesOn(true);
                    }}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="moovie-player__popover-group">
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
          </div>
        </div>
      )}

      {/* Bottom Bar — matches Settings -> Playback -> Your Player */}
      <div className="moovie-player__bar" onClick={(e) => e.stopPropagation()}>
        <div
          ref={progressRef}
          className="moovie-player__progress"
          role="slider"
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={duration || 100}
          aria-valuenow={currentTime}
          tabIndex={0}
          onClick={handleProgressClick}
        >
          <span
            className="moovie-player__buffer"
            style={{ width: `${bufferedPercent}%` }}
          />
          <span
            className="moovie-player__fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="moovie-player__controls">
          {visibleControls.map((ctrl) => {
            if (ctrl.id === 'next' && mediaType === 'movie') return null;
            if (ctrl.id === 'episodes' && mediaType === 'movie') return null;

            const isDisabled = ctrl.id === 'next' && !canNextEpisode;
            const isActive =
              (ctrl.id === 'subtitles' && subtitlesOn) ||
              (ctrl.id === 'settings' && settingsOpen);

            return (
              <React.Fragment key={ctrl.id}>
                <button
                  type="button"
                  className={`moovie-player__btn ${isActive ? 'is-active' : ''}`}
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
