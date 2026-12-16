'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { buildTrailerEmbed, fetchTrailerKey } from '@/lib/trailer';
import { readStorage, writeStorage } from '@/lib/storage';
import { useSettings } from '@/context/SettingsContext';

interface UseTrailerEmbedOptions {
  id: number | string;
  type: 'movie' | 'tv';
  rootRef?: RefObject<HTMLElement | null>;
  dwellMs?: number;
  blockTimeoutMs?: number;
}

export function useTrailerEmbed({
  id,
  type,
  rootRef,
  dwellMs = 2000,
  blockTimeoutMs = 6000,
}: UseTrailerEmbedOptions) {
  const { settings } = useSettings();
  const lowDataMode = settings.playback.lowDataMode;
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [trailerActive, setTrailerActive] = useState(false);
  const [trailerLive, setTrailerLive] = useState(false);
  const [trailerBlocked, setTrailerBlocked] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [userMuted, setUserMuted] = useState(true);
  const [offscreen, setOffscreen] = useState(false);

  useEffect(() => {
    setUserMuted(readStorage('lm:trailer:muted', true));
  }, []);

  useEffect(() => {
    let active = true;
    setTrailerActive(false);
    setTrailerLive(false);
    setTrailerBlocked(false);
    setTrailerKey(null);
    setUserPaused(false);

    if (
      lowDataMode ||
      (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      return;
    }

    const timer = window.setTimeout(async () => {
      const key = await fetchTrailerKey(id, type);
      if (!active || !key) return;
      setTrailerKey(key);
      setTrailerActive(true);
    }, dwellMs);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [id, type, dwellMs, lowDataMode]);

  useEffect(() => {
    if (!trailerActive || trailerLive) return;
    const t = window.setTimeout(() => setTrailerBlocked(true), blockTimeoutMs);
    return () => window.clearTimeout(t);
  }, [trailerActive, trailerLive, blockTimeoutMs]);

  useEffect(() => {
    const el = rootRef?.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setOffscreen(!entry.isIntersecting);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootRef]);

  const postCommand = useCallback((func: string) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');
  }, []);

  const togglePause = useCallback(() => {
    setUserPaused((p) => {
      const next = !p;
      postCommand(next ? 'pauseVideo' : 'playVideo');
      return next;
    });
  }, [postCommand]);

  const toggleMute = useCallback(() => {
    setUserMuted((m) => {
      const next = !m;
      writeStorage('lm:trailer:muted', next);
      postCommand(next ? 'mute' : 'unMute');
      return next;
    });
  }, [postCommand]);

  useEffect(() => {
    if (!trailerLive) return;
    if (offscreen || userPaused) postCommand('pauseVideo');
    else postCommand('playVideo');
  }, [offscreen, userPaused, trailerLive, postCommand]);

  const onIframeLoad = useCallback(() => {
    setTrailerLive(true);
    if (!userMuted) postCommand('unMute');
  }, [userMuted, postCommand]);

  const embedOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const trailerSrc = trailerKey
    ? buildTrailerEmbed(trailerKey, {
        muted: true,
        autoplay: true,
        controls: false,
        loop: true,
        jsApi: true,
        origin: embedOrigin,
      })
    : '';

  return {
    iframeRef,
    trailerSrc,
    trailerVisible: trailerActive && !trailerBlocked,
    trailerLive,
    userPaused,
    userMuted,
    togglePause,
    toggleMute,
    onIframeLoad,
  };
}
