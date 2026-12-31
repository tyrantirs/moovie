'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { Button } from '@/components/primitives';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { useToast } from '@/context/ToastContext';
import { fetchMovie } from '@/lib/api/movies';
import { fetchTvShow } from '@/lib/api/tv';
import { fetchMultiSearch } from '@/lib/api/search';
import { getWebImage } from '@/lib/image';
import { buildStreamUrl, buildVidgoldEmbedUrl, buildVidmarioEmbedUrl, buildVidriftEmbedUrl } from '@/lib/stream';
import { MooviePlayer, type PlaybackCommand, type PlaybackStateEvent } from '@/components/player/MooviePlayer';
import { AnimatedEmoji, isAnimatedEmoji, renderChatText } from '@/components/AnimatedEmoji';
import { PlayerSourceControls, type DirectPlayerServer, type EmbedPlayerProvider } from '@/components/player/PlayerSourceControls';
import {
  addRoomMessage,
  getRoomById,
  getRoomMessages,
  saveRoom,
  subscribeWatchTogether,
  type BotSuggestion,
  type WatchTogetherMember,
  type WatchTogetherMessage,
  type WatchTogetherRoom,
} from '@/lib/watchTogether';
import { apiRequest, getApiBase, getAuthToken, getWsUrl } from '@/lib/apiClient';
import Hls from 'hls.js';
import { planSyncCommand } from '@/lib/watchSync';

interface PickerItem {
  id: number;
  type: 'movie' | 'tv';
  title: string;
  year: string;
  posterPath?: string;
}

const PAGE_SIZE = 20;

// Room serverIndex map: 0 Arceus, 1 Giratina, 2 Vidgold, 3 Vidrift,
// 4 VidMario (embeds), 5 Rayquaza, 6 Dialga, 7 Palkia (anime direct),
// 8 Zekrom, 9 Reshiram, 10 Kyurem (direct).
const DIRECT_SERVER_INDEX: Record<DirectPlayerServer, number> = {
  arceus: 0,
  giratina: 1,
  rayquaza: 5,
  dialga: 6,
  palkia: 7,
  zekrom: 8,
  reshiram: 9,
  kyurem: 10,
};
const isEmbedServerIndex = (index: number) => index === 2 || index === 3 || index === 4;
const directServerForIndex = (index: number): DirectPlayerServer =>
  index === 1 ? 'giratina' : index === 5 ? 'rayquaza' : index === 6 ? 'dialga' : index === 7 ? 'palkia' : index === 8 ? 'zekrom' : index === 9 ? 'reshiram' : index === 10 ? 'kyurem' : 'arceus';
const embedProviderForIndex = (index: number): EmbedPlayerProvider =>
  index === 3 ? 'vidrift' : index === 4 ? 'vidmario' : 'vidgold';

const CHAT_EMOJI_GROUPS: Array<{ label: string; emojis: string[] }> = [
  { label: 'Smileys', emojis: [
    '😀', '😁', '😂', '🤣', '😊', '😍', '😘', '😎', '🤩', '😏',
    '😌', '😴', '😋', '😛', '😜', '🤪', '🥳', '😇', '🤗', '🫠',
    '🙃', '😚', '😗', '😉', '😃', '😄', '😆', '😅', '☺️', '🙂',
    '😺', '😸', '😻', '😼', '😽', '😾', '😿', '🙀', '😹',
  ]},
  { label: 'Crying & sad', emojis: [
    '😭', '😢', '🥺', '😥', '😓', '😞', '😖', '😫', '😩', '😔',
    '😕', '🙁', '☹️', '😟', '😰', '😨', '😱', '😳', '🥹', '😮‍💨',
    '😤', '😡', '😠', '🤬', '💔', '🥀',
  ]},
  { label: 'Wow & love', emojis: [
    '😮', '😯', '😲', '🤯', '❤️', '💯', '🔥', '✨', '💖', '💕',
    '💓', '💗', '💙', '💚', '🖤', '🤍', '💜', '🫶', '❣️', '💘',
    '💝', '🧡', '💛', '🤎',
  ]},
  { label: 'Sick & dizzy', emojis: [
    '🤧', '🤒', '🤕', '😷', '🤢', '🤮', '🥴', '🥵', '🥶', '😵',
    '😵‍💫', '🤠', '🥸', '🫡',
  ]},
  { label: 'Hands', emojis: [
    '👍', '👎', '👏', '🙏', '💪', '🤝', '🙌', '👋', '👌', '✌️',
    '🤞', '🫰', '🤲', '👐', '💅', '👀', '👂', '👃', '🫂',
  ]},
  { label: 'Animals', emojis: [
    '🐱', '🐶', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷',
    '🐸', '🐵', '🙈', '🙉', '🙊', '🦄', '🐝', '🦋', '🐢', '🐙',
    '🦑', '🦀', '🐠', '🐬', '🦩', '🦜', '🐔', '🦉',
  ]},
  { label: 'Food & fun', emojis: [
    '🍿', '🎬', '🍜', '☕', '🎉', '🎂', '🍕', '🍔', '🍟', '🍩',
    '🍦', '🍫', '🍷', '🍺', '🍾', '🎈', '🎁', '🏆', '⭐', '🌙',
    '🚀', '💥', '🎥', '⚽', '🏀', '🎮', '🎲', '🎯', '🪩',
  ]},
  { label: 'Symbols', emojis: [
    '🌟', '💫', '💬', '💭', '🌀', '💢', '❗', '❓', '💤', '💦',
    '💨',
  ]},
  { label: 'More animated', emojis: [
    '😙', '🥰', '🥲', '🤤', '😝', '🫪', '😬', '😑', '😐', '😶',
    '🫥', '🤐', '🤔', '🤫', '🫢', '🤭', '🥱', '🫣', '🤨', '🧐',
    '😒', '🙄', '🫤', '😧', '😦', '😣', '🫨', '🫩', '😪', '🤥',
    '🤑', '🤓', '🤡', '💩', '😈', '👿', '👻', '💀', '🤖', '👹',
    '⛄', '👽', '👾', '🌚', '🌝', '🌞', '🌛', '🌜', '⚡', '🫯',
    '🎊', '🩵', '🩶', '🩷', '💞', '💌', '💟', '💋', '👣', '🫆',
    '🧠', '🫀', '🩸', '🦠', '🦴', '🫦', '🦻', '🦶', '🦵', '🦿',
    '🦾', '🤜', '🤛', '✊', '👊', '🫳', '🫴', '🫱', '🫲', '🫸',
    '🫷', '🤚', '✋', '🖖', '🤟', '🤘', '🤙', '🤌', '🤏', '🫵',
    '👉', '👈', '👆', '👇', '🖕', '🤳', '🪂', '🫈', '💃', '💐',
  ]},
];

function formatPlaybackTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}


interface YoutubeSearchResult {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail?: string;
  publishedAt?: string;
}

// Bring-your-own-link playback: streams the room's pasted URL through
// the backend proxy (room + JWT in the query) so CORS-blocked hosts
// still play for everyone. HLS via hls.js, everything else native.
function CustomVideoPlayer({ url, roomId }: { url: string; roomId: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const token = getAuthToken() || '';
  const proxyUrl = `${getApiBase()}/api/custom-proxy?room=${encodeURIComponent(roomId)}&token=${encodeURIComponent(token)}&url=${encodeURIComponent(url)}`;
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let hls: Hls | null = null;
    if (/\.m3u8(\?|#|$)/i.test(url) && Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(proxyUrl);
      hls.attachMedia(video);
    } else {
      video.src = proxyUrl;
    }
    const attemptPlay = () => {
      void video.play().catch(() => {});
    };
    video.addEventListener('loadedmetadata', attemptPlay, { once: true });
    return () => {
      video.removeEventListener('loadedmetadata', attemptPlay);
      try {
        hls?.destroy();
      } catch {
        // ignore destroy failures
      }
    };
  }, [proxyUrl, url]);
  return <video ref={videoRef} controls playsInline className="wt-custom__video" aria-label="Custom video" />;
}

let ytApiPromise: Promise<void> | null = null;

function loadYoutubeApi(): Promise<void> {
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const w = window as unknown as { YT?: { Player?: unknown }; onYouTubeIframeAPIReady?: () => void };
    if (w.YT?.Player) {
      resolve();
      return;
    }
    const previous = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve();
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = () => reject(new Error('YouTube API failed to load'));
    document.head.appendChild(tag);
  });
  return ytApiPromise;
}

// YouTube embed via the IFrame API so end-of-video behaviour is ours
// (advance/replay) instead of YouTube's clickable end-screen cards,
// which navigate away to youtube.com. The iframe is also sandboxed
// (no popups / top-navigation) as a second layer of protection.
function YoutubeEmbed({
  videoId,
  title,
  onEnded,
  replayOnEnd = false,
}: {
  videoId: string;
  title?: string;
  onEnded?: () => void;
  replayOnEnd?: boolean;
}) {
  const targetRef = useRef<HTMLDivElement>(null);
  const behaviorRef = useRef<{ onEnded?: () => void; replayOnEnd: boolean }>({ onEnded, replayOnEnd });
  behaviorRef.current = { onEnded, replayOnEnd };
  const [apiReady, setApiReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadYoutubeApi()
      .then(() => {
        if (!cancelled) setApiReady(true);
      })
      .catch(() => {
        if (!cancelled) setApiReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!apiReady || !targetRef.current) return;
    const w = window as unknown as {
      YT: {
        Player: new (
          el: HTMLElement,
          options: {
            videoId: string;
            width: string;
            height: string;
            playerVars: Record<string, string | number>;
            events: {
              onReady: (event: { target: { getIframe?: () => HTMLIFrameElement | null } }) => void;
              onStateChange: (event: { data: number; target: { seekTo?: (s: number, a: boolean) => void; playVideo?: () => void } }) => void;
            };
          },
        ) => { destroy?: () => void };
        PlayerState: { ENDED: number };
      };
    };
    let player: { destroy?: () => void } | undefined;
    try {
      player = new w.YT.Player(targetRef.current, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: { rel: 0, modestbranding: 1, iv_load_policy: 3, playsinline: 1 },
        events: {
          onReady: (event) => {
            try {
              event.target.getIframe?.()?.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
            } catch {
              // ignore sandbox failures
            }
          },
          onStateChange: (event) => {
            if (event.data !== w.YT.PlayerState.ENDED) return;
            const behavior = behaviorRef.current;
            if (behavior.replayOnEnd) {
              try {
                event.target.seekTo?.(0, true);
                event.target.playVideo?.();
                return;
              } catch {
                // fall through to advance
              }
            }
            behavior.onEnded?.();
          },
        },
      });
    } catch {
      player = undefined;
    }
    return () => {
      try {
        player?.destroy?.();
      } catch {
        // ignore destroy failures
      }
    };
  }, [apiReady, videoId]);

  if (!apiReady) {
    return (
      <iframe
        key={videoId}
        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1&iv_load_policy=3&playsinline=1`}
        title={title || 'YouTube video'}
        className="wt-player-frame__iframe yt-embed-host"
        allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        sandbox="allow-scripts allow-same-origin allow-presentation"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }
  return (
    <div className="yt-embed-host">
      <div ref={targetRef} />
    </div>
  );
}

interface ResolvedSuggestion {
  id: number;
  mediaType: 'movie' | 'tv';
  title: string;
  year?: string;
  posterPath?: string;
  backdropPath?: string;
}

const resolvedSuggestionCache = new Map<string, ResolvedSuggestion | null>();

function normalizeSuggestionTitle(value: string): string {
  return value.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
}

// Resolve a bot-suggested title against the TMDB catalogue so the chat
// can show its poster; clicking a poster (host only) switches the room.
async function resolveBotSuggestion(suggestion: BotSuggestion): Promise<ResolvedSuggestion | null> {
  const cacheKey = `${suggestion.title}|${suggestion.year || ''}`.toLowerCase();
  if (resolvedSuggestionCache.has(cacheKey)) return resolvedSuggestionCache.get(cacheKey) ?? null;
  let resolved: ResolvedSuggestion | null = null;
  try {
    const results = await fetchMultiSearch(suggestion.title);
    const wanted = normalizeSuggestionTitle(suggestion.title);
    const candidates: Array<{ score: number; value: ResolvedSuggestion }> = [];
    const consider = (
      title: string | undefined,
      date: string | undefined,
      popularity: number | undefined,
      entry: ResolvedSuggestion,
    ) => {
      let score = popularity || 0;
      const candidateTitle = normalizeSuggestionTitle(title || '');
      if (candidateTitle === wanted) score += 100;
      else if (wanted && candidateTitle && (candidateTitle.startsWith(wanted) || wanted.startsWith(candidateTitle))) score += 40;
      const year = date ? date.slice(0, 4) : undefined;
      if (suggestion.year && year === String(suggestion.year)) score += 50;
      else if (suggestion.year && year) score -= 20;
      candidates.push({ score, value: { ...entry, year } });
    };
    for (const movie of results.movies) {
      const extra = movie as unknown as { backdrop_path?: string | null; popularity?: number };
      consider(movie.title || movie.original_title, movie.release_date, extra.popularity, {
        id: movie.id,
        mediaType: 'movie',
        title: movie.title || movie.original_title || suggestion.title,
        posterPath: movie.poster_path || undefined,
        backdropPath: extra.backdrop_path || undefined,
      });
    }
    for (const show of results.tv) {
      const extra = show as unknown as { backdrop_path?: string | null; popularity?: number };
      consider(show.name || show.original_name, show.first_air_date, extra.popularity, {
        id: show.id,
        mediaType: 'tv',
        title: show.name || show.original_name || suggestion.title,
        posterPath: show.poster_path || undefined,
        backdropPath: extra.backdrop_path || undefined,
      });
    }
    candidates.sort((a, b) => b.score - a.score);
    resolved = candidates[0]?.value ?? null;
  } catch {
    resolved = null;
  }
  resolvedSuggestionCache.set(cacheKey, resolved);
  return resolved;
}

function BotSuggestions({ suggestions, onPick }: { suggestions: BotSuggestion[]; onPick: (item: ResolvedSuggestion) => void }) {
  const [resolved, setResolved] = useState<Array<ResolvedSuggestion | null>>([]);
  useEffect(() => {
    let cancelled = false;
    void Promise.all(suggestions.map((suggestion) => resolveBotSuggestion(suggestion))).then((items) => {
      if (!cancelled) setResolved(items);
    });
    return () => { cancelled = true; };
  }, [suggestions]);
  const visible = resolved.filter((item): item is ResolvedSuggestion => Boolean(item));
  if (!visible.length) return null;
  return (
    <div className="wt-msg__suggestions" aria-label="Suggested titles — click a poster to watch">
      {visible.map((item) => (
        <button
          key={`${item.mediaType}-${item.id}`}
          type="button"
          className="wt-suggestion"
          onClick={() => onPick(item)}
          title={`Watch ${item.title}${item.year ? ` (${item.year})` : ''} in this room`}
        >
          {item.posterPath ? (
            <img className="wt-suggestion__poster" src={getWebImage(item.posterPath, 'small')} alt="" loading="lazy" />
          ) : (
            <span className="wt-suggestion__poster wt-suggestion__poster--empty" aria-hidden="true">{item.title.slice(0, 1).toUpperCase()}</span>
          )}
          <span className="wt-suggestion__label">{item.title}{item.year ? ` (${item.year})` : ''}</span>
        </button>
      ))}
    </div>
  );
}

export function WatchTogetherView() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const { addToast } = useToast();

  const [rooms, setRooms] = useState<WatchTogetherRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<WatchTogetherRoom | null>(null);
  const [activeRoomImdbId, setActiveRoomImdbId] = useState<string | undefined>();
  const [messages, setMessages] = useState<WatchTogetherMessage[]>([]);

  useEffect(() => {
    if (!activeRoom) {
      setActiveRoomImdbId(undefined);
      return;
    }
    let cancelled = false;
    setActiveRoomImdbId(undefined);
    const details = activeRoom.mediaType === 'movie'
      ? fetchMovie(String(activeRoom.mediaId)).then((movie) => movie.imdb_id)
      : fetchTvShow(String(activeRoom.mediaId)).then((show) => show.external_ids?.imdb_id || undefined);
    void details.then((imdbId) => { if (!cancelled) setActiveRoomImdbId(imdbId || undefined); }).catch(() => {});
    return () => { cancelled = true; };
  }, [activeRoom?.mediaId, activeRoom?.mediaType]);

  const [chatInput, setChatInput] = useState('');
  const [ytQuery, setYtQuery] = useState('');
  const [ytResults, setYtResults] = useState<YoutubeSearchResult[]>([]);
  const [ytSearching, setYtSearching] = useState(false);
  const [ytError, setYtError] = useState('');
  const [customInputs, setCustomInputs] = useState<Record<'hls' | 'drive' | 'file', string>>({ hls: '', drive: '', file: '' });
  const [customError, setCustomError] = useState('');
  const [customBusy, setCustomBusy] = useState(false);
  const [torboxMagnet, setTorboxMagnet] = useState('');
  const [torboxBusy, setTorboxBusy] = useState(false);
  const [torboxProgress, setTorboxProgress] = useState<{ percent: number; message: string } | null>(null);
  const torboxJobRef = useRef<string | null>(null);
  const torboxTimerRef = useRef<number | null>(null);
  const [torboxKey, setTorboxKey] = useState(() => (typeof window !== 'undefined' ? window.localStorage.getItem('lm:torbox:key') || '' : ''));
  const [ytSuggestions, setYtSuggestions] = useState<string[]>([]);
  const [ytSuggestOpen, setYtSuggestOpen] = useState(false);
  const [ytSuggestIndex, setYtSuggestIndex] = useState(-1);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [caretPos, setCaretPos] = useState(0);
  const [mentionDismissed, setMentionDismissed] = useState(false);
  const [mentionIndex, setMentionIndex] = useState(0);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const [ownPosition, setOwnPosition] = useState(0);
  const [panelTab, setPanelTab] = useState<'chat' | 'people' | 'settings'>('chat');
  const [members, setMembers] = useState<WatchTogetherMember[]>([]);
  const [kickingId, setKickingId] = useState('');
  const [deletingRoom, setDeletingRoom] = useState(false);
  const [exportingChat, setExportingChat] = useState<'txt' | 'json' | null>(null);
  const [confirmDeleteArm, setConfirmDeleteArm] = useState(false);
  const confirmDeleteTimerRef = useRef<number | null>(null);
  const [audioVariantCommand, setAudioVariantCommand] = useState<{ server: 'zekrom' | 'kyurem' | 'reshiram'; variantId?: string; at: number } | null>(null);
  const lastAudioVariantJsonRef = useRef<string | null>(null);
  const [hostBusyId, setHostBusyId] = useState('');
  const wtExplicitServerRef = useRef(false);
  const [playbackCommand, setPlaybackCommand] = useState<PlaybackCommand | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const wsRef = useRef<WebSocket | null>(null);
  const cmdSeqRef = useRef(0);
  const guestPosRef = useRef(0);
  const guestPlayingRef = useRef(false);
  const lastAdjustRef = useRef(1);
  const lastHardSeekRef = useRef(0);
  const lastReportAtRef = useRef(0);
  const activeRoomRef = useRef<WatchTogetherRoom | null>(null);
  const userIdRef = useRef<string | undefined>(undefined);
  const userNameRef = useRef<string>('Guest');
  const syncPrefsRef = useRef({ enabled: true, tolerance: 1.5 });
  const chatMessagesRef = useRef<HTMLDivElement>(null);
  const [showScrollUp, setShowScrollUp] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [chatScrollActive, setChatScrollActive] = useState(false);
  const chatScrollTimerRef = useRef<number | null>(null);
  const programmaticScrollUntilRef = useRef(0);
  const [unseenChatCount, setUnseenChatCount] = useState(0);
  const chatNearBottomRef = useRef(true);
  const [loadingOlderChat, setLoadingOlderChat] = useState(false);
  const loadingOlderChatRef = useRef(false);
  const hasOlderChatRef = useRef(true);
  const messagesRef = useRef<WatchTogetherMessage[]>([]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const [reloadKey, setReloadKey] = useState(0);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [isPartyPublic, setIsPartyPublic] = useState(true);
  const [theatreMode, setTheatreMode] = useState(false);
  const [chatSplit, setChatSplit] = useState(true);
  const [splitRatio, setSplitRatio] = useState(0.7);
  const splitRafRef = useRef(0);
  const [videoHeightRatio, setVideoHeightRatio] = useState<number | null>(null);
  const videoSplitRafRef = useRef(0);
  const [stageFullscreen, setStageFullscreen] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [lobbySearchInput, setLobbySearchInput] = useState('');
  const [lobbySearchQuery, setLobbySearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PickerItem[]>([]);
  const [searching, setSearching] = useState(false);

  const displayName = user?.name || 'Guest';

  const { settings, ready: settingsReady, updateSettings } = useSettings();
  const defaultVisibilityAppliedRef = useRef(false);
  const partyVisibilityTouchedRef = useRef(false);
  useEffect(() => {
    if (settingsReady && !defaultVisibilityAppliedRef.current && !partyVisibilityTouchedRef.current) {
      defaultVisibilityAppliedRef.current = true;
      setIsPartyPublic(!settings.watchTogether.defaultPrivate);
    }
  }, [settingsReady, settings.watchTogether.defaultPrivate]);

  useEffect(() => { activeRoomRef.current = activeRoom; }, [activeRoom]);
  useEffect(() => { userIdRef.current = user?.id; userNameRef.current = user?.name || 'Guest'; }, [user?.id, user?.name]);
  useEffect(() => {
    syncPrefsRef.current = {
      enabled: settings.watchTogether.syncEnabled,
      tolerance: settings.watchTogether.toleranceSec,
    };
  }, [settings.watchTogether.syncEnabled, settings.watchTogether.toleranceSec]);
  useEffect(() => {
    if (activeRoom) setTitleDraft(activeRoom.title);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoom?.id]);

  const isPrimaryHost = !!activeRoom && !!user && (activeRoom.hostUserId === user.id || activeRoom.creatorUserId === user.id);
  const isHost = !!activeRoom && (activeRoom.hostUserId || activeRoom.creatorUserId
    ? activeRoom.hostUserId === user?.id || activeRoom.creatorUserId === user?.id || (activeRoom.coHosts || []).includes(user?.id || '')
    : activeRoom.hostName === displayName);
  const roomSyncEnabled = activeRoom?.settings?.sync !== false;
  const botEnabled = activeRoom?.settings?.bot !== false;
  const youtubeMode = activeRoom?.settings?.youtube === true;
  const shortsMode = activeRoom?.settings?.shorts === true;
  const customKind: 'hls' | 'drive' | 'file' | 'torbox' | null = activeRoom?.settings?.customHls
    ? 'hls'
    : activeRoom?.settings?.customDrive
      ? 'drive'
      : activeRoom?.settings?.customFile
        ? 'file'
        : activeRoom?.settings?.torbox
          ? 'torbox'
          : activeRoom?.settings?.custom
            ? 'file'
            : null;
  const customMode = customKind !== null;
  const activeCustomUrl = customKind === 'hls'
    ? activeRoom?.settings?.hlsUrl
    : customKind === 'drive'
      ? activeRoom?.settings?.driveUrl
      : customKind === 'torbox'
        ? activeRoom?.settings?.torboxUrl
        : customKind === 'file'
          ? (activeRoom?.settings?.fileUrl || activeRoom?.settings?.customUrl)
          : null;
  const activeCustomTitle = customKind === 'hls'
    ? activeRoom?.settings?.hlsTitle
    : customKind === 'drive'
      ? activeRoom?.settings?.driveTitle
      : customKind === 'torbox'
        ? activeRoom?.settings?.torboxTitle
        : customKind === 'file'
          ? (activeRoom?.settings?.fileTitle || activeRoom?.settings?.customTitle)
          : null;

  // Buffer-free sync: small drift is corrected with a temporary rate
  // nudge (no seek); hard seeks only for discrete host seeks and large
  // drift, rate-limited, and skipped while this guest is stalled.
  const applyRemotePlayback = useCallback((evt: {
    action: 'play' | 'pause' | 'seek';
    position: number;
    rate?: number;
    serverNow?: number;
    heartbeat?: boolean;
  }) => {
    const prefs = syncPrefsRef.current;
    if (!prefs.enabled) return;
    const room = activeRoomRef.current;
    if (!room || room.settings?.sync === false) return;
    const target = evt.action === 'pause'
      ? evt.position
      : evt.position + (evt.serverNow ? Math.max(0, (Date.now() - evt.serverNow) / 1000) * (evt.rate || 1) : 0);
    const plan = planSyncCommand({
      action: evt.action,
      heartbeat: !!evt.heartbeat,
      target: Math.max(0, target),
      guestPosition: guestPosRef.current,
      guestPlaying: guestPlayingRef.current,
      guestStale: Date.now() - lastReportAtRef.current > 6000,
      toleranceSec: prefs.tolerance,
      lastRateAdjust: lastAdjustRef.current,
      now: Date.now(),
      lastHardSeekAt: lastHardSeekRef.current,
    });
    if (plan.kind === 'ignore') return;
    if (plan.hardSeek) lastHardSeekRef.current = Date.now();
    lastAdjustRef.current = plan.rateAdjust;
    cmdSeqRef.current += 1;
    setPlaybackCommand({
      id: cmdSeqRef.current,
      action: plan.action,
      position: plan.position,
      seek: plan.seek,
      rateAdjust: plan.rateAdjust,
    });
  }, []);

  const handlePlayerPlaybackState = useCallback((event: PlaybackStateEvent) => {
    guestPosRef.current = event.position;
    setOwnPosition(event.position);
    lastReportAtRef.current = Date.now();
    if (event.action === 'play') guestPlayingRef.current = true;
    if (event.action === 'pause') guestPlayingRef.current = false;
    const room = activeRoomRef.current;
    if (!room) return;
    const host = room.hostUserId || room.creatorUserId
      ? room.hostUserId === userIdRef.current || room.creatorUserId === userIdRef.current || (room.coHosts || []).includes(userIdRef.current || '')
      : room.hostName === userNameRef.current;
    if (!host) return;
    if (!syncPrefsRef.current.enabled || room.settings?.sync === false) return;
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({
      type: 'playback',
      roomId: room.id,
      action: event.action === 'seeked' ? 'seek' : event.action,
      position: event.position,
      rate: event.rate,
      heartbeat: event.heartbeat === true,
    }));
  }, []);

  const handleTransferHost = async (member: WatchTogetherMember) => {
    if (!activeRoom) return;
    try {
      const res = await apiRequest<{ room: WatchTogetherRoom }>(`/api/rooms/${activeRoom.id}/transfer-host`, {
        method: 'POST',
        body: JSON.stringify({ userId: member.userId }),
      });
      setActiveRoom(res.room);
      setRooms((prev) => prev.map((r) => (r.id === res.room.id ? res.room : r)));
      addToast(`Host transferred to ${member.username}.`, 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Could not transfer host.', 'error');
    }
  };

  const handleKickMember = async (member: WatchTogetherMember) => {
    if (!activeRoom || !isHost || kickingId) return;
    setKickingId(member.userId);
    try {
      await apiRequest(`/api/rooms/${activeRoom.id}/kick`, {
        method: 'POST',
        body: JSON.stringify({ userId: member.userId }),
      });
      setMembers((prev) => prev.filter((m) => m.userId !== member.userId));
      addToast(`${member.username} was removed from the room.`, 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Could not remove that person.', 'error');
    } finally {
      setKickingId('');
    }
  };

  const toggleGroupYoutube = async (enabled: boolean) => {
    if (!activeRoom) return;
    try {
      const res = await apiRequest<{ room: WatchTogetherRoom }>(`/api/rooms/${activeRoom.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ settings: enabled ? { youtube: true } : { youtube: false, shorts: false } }),
      });
      setActiveRoom(res.room);
      setRooms((prev) => prev.map((r) => (r.id === res.room.id ? res.room : r)));
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Could not update group settings.', 'error');
    }
  };

  const toggleGroupShorts = async (enabled: boolean) => {
    if (!activeRoom) return;
    try {
      const res = await apiRequest<{ room: WatchTogetherRoom }>(`/api/rooms/${activeRoom.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ settings: { youtube: true, shorts: enabled } }),
      });
      setActiveRoom(res.room);
      setRooms((prev) => prev.map((r) => (r.id === res.room.id ? res.room : r)));
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Could not update group settings.', 'error');
    }
  };

  const toggleGroupCustomKind = async (kind: 'hls' | 'drive' | 'file' | 'torbox', enabled: boolean) => {
    if (!activeRoom) return;
    try {
      const res = await apiRequest<{ room: WatchTogetherRoom }>(`/api/rooms/${activeRoom.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          settings: {
            customHls: kind === 'hls' && enabled,
            customDrive: kind === 'drive' && enabled,
            customFile: kind === 'file' && enabled,
            torbox: kind === 'torbox' && enabled,
            custom: false,
          },
        }),
      });
      setActiveRoom(res.room);
      setRooms((prev) => prev.map((r) => (r.id === res.room.id ? res.room : r)));
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Could not update group settings.', 'error');
    }
  };

  const handleCustomLinkSubmit = async (event: React.FormEvent, kind: 'hls' | 'drive' | 'file') => {
    event.preventDefault();
    if (!activeRoom || customBusy) return;
    const value = customInputs[kind].trim();
    if (!value) return;
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('bad protocol');
    } catch {
      setCustomError('Paste a valid http(s) link.');
      return;
    }
    setCustomBusy(true);
    setCustomError('');
    try {
      const field = kind === 'hls' ? 'hlsUrl' : kind === 'drive' ? 'driveUrl' : 'fileUrl';
      const res = await apiRequest<{ room: WatchTogetherRoom }>(`/api/rooms/${activeRoom.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ settings: { [field]: value } }),
      });
      setActiveRoom(res.room);
      setRooms((prev) => prev.map((r) => (r.id === res.room.id ? res.room : r)));
      setCustomInputs((prev) => ({ ...prev, [kind]: '' }));
      addToast('Link set for the room.', 'success');
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : 'Could not use that link.');
    } finally {
      setCustomBusy(false);
    }
  };

  const handleTorboxKeyChange = (value: string) => {
    setTorboxKey(value);
    try {
      if (value.trim()) window.localStorage.setItem('lm:torbox:key', value.trim());
      else window.localStorage.removeItem('lm:torbox:key');
    } catch {
      // storage unavailable — key stays in memory only
    }
  };

  const handleTorBoxResolve = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeRoom || torboxBusy) return;
    const apiKey = torboxKey.trim();
    const magnet = torboxMagnet.trim();
    if (!apiKey) {
      setCustomError('Paste your TorBox API key first (it stays in this browser).');
      return;
    }
    if (!magnet) return;
    setTorboxBusy(true);
    setCustomError('');
    setTorboxProgress({ percent: 5, message: 'Adding torrent to TorBox…' });
    try {
      const res = await apiRequest<{ jobId: string }>(`/api/rooms/${activeRoom.id}/torbox-resolve`, {
        method: 'POST',
        body: JSON.stringify({ apiKey, magnet }),
      });
      torboxJobRef.current = res.jobId;
      if (torboxTimerRef.current) window.clearTimeout(torboxTimerRef.current);
      torboxTimerRef.current = window.setTimeout(() => {
        if (torboxJobRef.current === res.jobId) {
          torboxJobRef.current = null;
          setTorboxBusy(false);
          setTorboxProgress(null);
          setCustomError('Still resolving in the background — if it finishes, the player will update.');
        }
      }, 120000);
    } catch (err) {
      setTorboxBusy(false);
      setTorboxProgress(null);
      setCustomError(err instanceof Error ? err.message : 'TorBox resolve failed.');
    }
  };

  const runYoutubeSearch = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q || ytSearching) return;
    setYtSearching(true);
    setYtError('');
    setYtSuggestOpen(false);
    try {
      const res = await apiRequest<{ results: YoutubeSearchResult[] }>(`/api/youtube/search?q=${encodeURIComponent(q)}${shortsMode ? '&kind=shorts' : ''}`);
      setYtResults(res.results || []);
    } catch (err) {
      setYtError(err instanceof Error ? err.message : 'YouTube search failed.');
      setYtResults([]);
    } finally {
      setYtSearching(false);
    }
  };

  const handleYoutubeSearch = (event: React.FormEvent) => {
    event.preventDefault();
    void runYoutubeSearch(ytQuery);
  };

  const pickYtSuggestion = (suggestion: string) => {
    setYtQuery(suggestion);
    setYtSuggestOpen(false);
    setYtSuggestIndex(-1);
    void runYoutubeSearch(suggestion);
  };

  // Live suggestions while typing (debounced, like the @mention popup).
  useEffect(() => {
    const q = ytQuery.trim();
    if (q.length < 2) {
      setYtSuggestions([]);
      setYtSuggestOpen(false);
      setYtSuggestIndex(-1);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const res = await apiRequest<{ suggestions: string[] }>(`/api/youtube/suggest?q=${encodeURIComponent(q)}`);
          if (cancelled) return;
          setYtSuggestions(res.suggestions || []);
          setYtSuggestIndex(-1);
          setYtSuggestOpen(true);
        } catch {
          if (!cancelled) setYtSuggestions([]);
        }
      })();
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [ytQuery]);

  const handleYtInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!ytSuggestOpen || !ytSuggestions.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setYtSuggestIndex((value) => (value + 1) % ytSuggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setYtSuggestIndex((value) => (value <= 0 ? ytSuggestions.length - 1 : value - 1));
    } else if (event.key === 'Enter' && ytSuggestIndex >= 0) {
      event.preventDefault();
      pickYtSuggestion(ytSuggestions[ytSuggestIndex]);
    } else if (event.key === 'Escape') {
      setYtSuggestOpen(false);
      setYtSuggestIndex(-1);
    }
  };

  const selectYoutubeVideo = (video: YoutubeSearchResult) => {
    void updateActiveRoom({ settings: { youtubeVideoId: video.videoId, youtubeTitle: video.title } });
  };

  const stepShorts = (direction: 1 | -1) => {
    const currentId = activeRoom?.settings?.youtubeVideoId;
    if (ytResults.length) {
      const currentIndex = ytResults.findIndex((video) => video.videoId === currentId);
      const nextIndex = currentIndex === -1
        ? (direction === 1 ? 0 : ytResults.length - 1)
        : (currentIndex + direction + ytResults.length) % ytResults.length;
      const target = ytResults[nextIndex];
      if (target && target.videoId !== currentId) {
        selectYoutubeVideo(target);
        return;
      }
      if (target) return;
    }
    void (async () => {
      const q = ytQuery.trim() || 'shorts';
      try {
        const res = await apiRequest<{ results: YoutubeSearchResult[] }>(`/api/youtube/search?q=${encodeURIComponent(q)}&kind=shorts`);
        const list = res.results || [];
        setYtResults(list);
        const pick = list.find((video) => video.videoId !== currentId) || list[0];
        if (pick) selectYoutubeVideo(pick);
      } catch {
        addToast('Could not load the next Short.', 'error');
      }
    })();
  };

  const handleGrantHost = async (member: WatchTogetherMember) => {
    if (!activeRoom || !isPrimaryHost || hostBusyId) return;
    setHostBusyId(member.userId);
    try {
      const res = await apiRequest<{ room: WatchTogetherRoom }>(`/api/rooms/${activeRoom.id}/hosts`, {
        method: 'POST',
        body: JSON.stringify({ userId: member.userId }),
      });
      setActiveRoom(res.room);
      setRooms((prev) => prev.map((r) => (r.id === res.room.id ? res.room : r)));
      setMembers((prev) => prev.map((m) => (m.userId === member.userId ? { ...m, isHost: true } : m)));
      addToast(`${member.username} is now a co-host.`, 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Could not add a host.', 'error');
    } finally {
      setHostBusyId('');
    }
  };

  const handleRevokeHost = async (member: WatchTogetherMember) => {
    if (!activeRoom || !isPrimaryHost || hostBusyId) return;
    setHostBusyId(member.userId);
    try {
      const res = await apiRequest<{ room: WatchTogetherRoom }>(`/api/rooms/${activeRoom.id}/hosts/remove`, {
        method: 'POST',
        body: JSON.stringify({ userId: member.userId }),
      });
      setActiveRoom(res.room);
      setRooms((prev) => prev.map((r) => (r.id === res.room.id ? res.room : r)));
      setMembers((prev) => prev.map((m) => (m.userId === member.userId ? { ...m, isHost: false } : m)));
      addToast(`${member.username} is no longer a co-host.`, 'info');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Could not remove that host.', 'error');
    } finally {
      setHostBusyId('');
    }
  };

  const ytCurrentIndex = ytResults.findIndex((video) => video.videoId === activeRoom?.settings?.youtubeVideoId);
  const ytHasNext = ytCurrentIndex >= 0 && ytCurrentIndex < ytResults.length - 1;
  const advanceYoutube = () => {
    if (ytCurrentIndex >= 0 && ytCurrentIndex < ytResults.length - 1) {
      selectYoutubeVideo(ytResults[ytCurrentIndex + 1]);
    }
  };

  const saveGroupTitle = async () => {
    const next = titleDraft.trim();
    if (!activeRoom || !next || next === activeRoom.title) return;
    await updateActiveRoom({ title: next });
    addToast('Room name saved.', 'success');
  };

  const toggleGroupSync = async (enabled: boolean) => {
    if (!activeRoom) return;
    try {
      const res = await apiRequest<{ room: WatchTogetherRoom }>(`/api/rooms/${activeRoom.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ settings: { sync: enabled } }),
      });
      setActiveRoom(res.room);
      setRooms((prev) => prev.map((r) => (r.id === res.room.id ? res.room : r)));
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Could not update group settings.', 'error');
    }
  };

  const toggleGroupBot = async (enabled: boolean) => {
    if (!activeRoom) return;
    try {
      const res = await apiRequest<{ room: WatchTogetherRoom }>(`/api/rooms/${activeRoom.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ settings: { bot: enabled } }),
      });
      setActiveRoom(res.room);
      setRooms((prev) => prev.map((r) => (r.id === res.room.id ? res.room : r)));
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Could not update group settings.', 'error');
    }
  };

  useEffect(() => {
    if (!activeRoom || panelTab !== 'people') return;
    let cancelled = false;
    apiRequest<{ members: WatchTogetherMember[] }>(`/api/rooms/${activeRoom.id}/members`)
      .then((res) => { if (!cancelled) setMembers(res.members || []); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [activeRoom?.id, panelTab]);

  useEffect(() => {
    if (!ready) return;
    const hydrateRoomArtwork = async (items: WatchTogetherRoom[]) => {
      const missingArt = items.filter((room) => !room.backdropPath && !room.posterPath);
      if (!missingArt.length) return;
      const artwork = await Promise.all(missingArt.map(async (room) => {
        try {
          const details = room.mediaType === 'movie'
            ? await fetchMovie(room.mediaId)
            : await fetchTvShow(room.mediaId);
          return [room.id, { backdropPath: details.backdrop_path, posterPath: details.poster_path }] as const;
        } catch {
          return [room.id, null] as const;
        }
      }));
      const byRoomId = new Map(artwork.filter(([, art]) => art).map(([roomId, art]) => [roomId, art!]));
      if (byRoomId.size) {
        setRooms((current) => current.map((room) => {
          const art = byRoomId.get(room.id);
          return art && !room.backdropPath && !room.posterPath ? { ...room, ...art } : room;
        }));
      }
    };

    apiRequest<{ rooms: WatchTogetherRoom[] }>('/api/rooms')
      .then((res) => {
        if (Array.isArray(res.rooms)) {
          setRooms(res.rooms);
          void hydrateRoomArtwork(res.rooms);
        }
      })
      .catch(() => setRooms([]));

    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    const typeParam = params.get('type');
    const idParam = params.get('id');
    const seasonParam = Number(params.get('season') || '1') || 1;
    const episodeParam = Number(params.get('episode') || '1') || 1;

    if ((roomParam || (idParam && (typeParam === 'movie' || typeParam === 'tv'))) && !user) {
      const redirect = `${window.location.pathname}${window.location.search}`;
      router.replace(`/sign-in?redirect=${encodeURIComponent(redirect)}`);
      return;
    }

    if (roomParam) {
      (async () => {
        try {
          const res = await apiRequest<{ room: WatchTogetherRoom }>(`/api/rooms/${roomParam}`);
          setActiveRoom(res.room);
          const msgRes = await apiRequest<{ messages: WatchTogetherMessage[] }>(
            `/api/rooms/${res.room.id}/messages`
          );
          setMessages(msgRes.messages);
          hasOlderChatRef.current = msgRes.messages.length >= 1000;
        } catch {
          const found = getRoomById(roomParam);
          if (found) {
            setActiveRoom(found);
            setMessages(getRoomMessages(found.id));
          } else {
            addToast(`Room "${roomParam}" was not found.`, 'warning');
          }
        }
      })();
      return;
    }

    if (idParam && (typeParam === 'movie' || typeParam === 'tv')) {
      const host = user?.name || 'Host';
      (async () => {
        try {
          const payload =
            typeParam === 'movie'
              ? await fetchMovie(idParam).then((m) => ({
                  title: m.title,
                  hostName: host,
                  isPublic: true,
                  mediaType: 'movie' as const,
                  mediaId: String(m.id),
                  mediaTitle: m.title,
                  posterPath: m.poster_path || undefined,
                  backdropPath: m.backdrop_path || undefined,
                }))
              : await fetchTvShow(idParam).then((tv) => ({
                  title: tv.name,
                  hostName: host,
                  isPublic: true,
                  mediaType: 'tv' as const,
                  mediaId: String(tv.id),
                  mediaTitle: tv.name,
                  posterPath: tv.poster_path || undefined,
                  backdropPath: tv.backdrop_path || undefined,
                  season: seasonParam,
                  episode: episodeParam,
                }));

          let created: WatchTogetherRoom;
          try {
            const res = await apiRequest<{ room: WatchTogetherRoom }>('/api/rooms', {
              method: 'POST',
              body: JSON.stringify(payload),
            });
            created = res.room;
          } catch {
            if (!payload.isPublic) throw new Error('Private parties must be saved to the server.');
            throw new Error('Party could not be saved to the server.');
          }
          setRooms((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
          setActiveRoom(created);
          setMessages(getRoomMessages(created.id));
          router.replace(`/watch-together?room=${created.id}`);
        } catch {
          addToast('Could not load title for Watch Together.', 'error');
        }
      })();
    }
  }, [addToast, ready, router, user?.name]);

  useEffect(() => {
    const unsubLocal = subscribeWatchTogether((event) => {
      if (event.type === 'room_updated') {
        setActiveRoom((prev) =>
          prev && prev.id.toUpperCase() === event.room.id.toUpperCase() ? event.room : prev
        );
      } else if (event.type === 'message_added') {
        setActiveRoom((prev) => {
          if (prev && prev.id.toUpperCase() === event.message.roomId.toUpperCase()) {
            setMessages(getRoomMessages(prev.id));
          }
          return prev;
        });
      }
    });

    const wsUrl = getWsUrl(activeRoom?.id);
    if (!wsUrl) return unsubLocal;
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      ws.onmessage = (e) => {
        try {
          const event = JSON.parse(e.data);
          if (event.type === 'room_updated' && event.room) {
            setRooms((prev) => {
              const idx = prev.findIndex((r) => r.id === event.room.id);
              if (idx === -1) return [event.room, ...prev];
              const copy = [...prev];
              copy[idx] = event.room;
              return copy;
            });
            setActiveRoom((prev) =>
              prev && prev.id.toUpperCase() === event.room.id.toUpperCase() ? event.room : prev
            );
          } else if (event.type === 'message_added' && event.message) {
            setMessages((prev) =>
              prev.some((m) => m.id === event.message.id) ? prev : [...prev, event.message]
            );
          } else if (event.type === 'playback' && typeof event.position === 'number') {
            if (event.senderUserId && userIdRef.current && event.senderUserId === userIdRef.current) return;
            applyRemotePlayback({ action: event.action, position: event.position, rate: event.rate, serverNow: event.serverNow, heartbeat: event.heartbeat === true });
          } else if (event.type === 'playback_snapshot' && event.playback) {
            applyRemotePlayback({ action: event.playback.state === 'playing' ? 'play' : 'pause', position: event.playback.position, rate: event.playback.rate });
          } else if (event.type === 'presence' && Array.isArray(event.members)) {
            setMembers(event.members);
          } else if (event.type === 'host_changed' && event.room) {
            setActiveRoom(event.room);
            setRooms((prev) => prev.map((r) => (r.id === event.room.id ? event.room : r)));
            addToast(`Hosting transferred to ${event.room.hostName}.`, 'info');
          } else if (event.type === 'hosts_changed' && event.room) {
            setActiveRoom((prev) =>
              prev && prev.id.toUpperCase() === event.room.id.toUpperCase() ? event.room : prev
            );
            setRooms((prev) => prev.map((r) => (r.id === event.room.id ? event.room : r)));
          } else if (event.type === 'torbox_progress') {
            if (torboxJobRef.current && event.jobId === torboxJobRef.current) {
              if (event.stage === 'error') {
                if (torboxTimerRef.current) window.clearTimeout(torboxTimerRef.current);
                torboxJobRef.current = null;
                setTorboxBusy(false);
                setTorboxProgress(null);
                setCustomError(event.message || 'TorBox resolve failed.');
              } else if (event.stage === 'done') {
                if (torboxTimerRef.current) window.clearTimeout(torboxTimerRef.current);
                torboxJobRef.current = null;
                setTorboxBusy(false);
                setTorboxProgress(null);
                setTorboxMagnet('');
                addToast('TorBox link set for the room.', 'success');
              } else {
                setTorboxProgress({
                  percent: typeof event.percent === 'number' ? event.percent : 0,
                  message: event.message || 'Resolving…',
                });
              }
            }
          } else if (event.type === 'kicked') {
            addToast('The host removed you from this room.', 'error');
            setActiveRoom(null);
            setMessages([]);
            setMembers([]);
            setShowMediaPicker(false);
            setTheatreMode(false);
          } else if (event.type === 'room_deleted') {
            addToast('This room was deleted by the host.', 'error');
            setActiveRoom(null);
            setMessages([]);
            setMembers([]);
            setShowMediaPicker(false);
            setTheatreMode(false);
          }
        } catch {
          // ignore malformed WS frames
        }
      };
    } catch {
      // ignore WS connection errors
    }

    return () => {
      unsubLocal();
      wsRef.current = null;
      ws?.close();
    };
  }, [activeRoom?.id]);

  useEffect(() => {
    chatNearBottomRef.current = true;
    hasOlderChatRef.current = true;
    loadingOlderChatRef.current = false;
    setUnseenChatCount(0);
    setShowScrollUp(false);
    setShowScrollDown(false);
    setChatScrollActive(false);
  }, [activeRoom?.id]);

  const loadOlderChatMessages = async () => {
    const el = chatMessagesRef.current;
    const first = messagesRef.current[0];
    if (!el || !first?.timestamp || loadingOlderChatRef.current || !hasOlderChatRef.current || !activeRoomRef.current) return;
    loadingOlderChatRef.current = true;
    setLoadingOlderChat(true);
    const prevScrollHeight = el.scrollHeight;
    const prevScrollTop = el.scrollTop;
    const roomId = activeRoomRef.current.id;
    try {
      const res = await apiRequest<{ messages: WatchTogetherMessage[] }>(
        `/api/rooms/${roomId}/messages?before=${encodeURIComponent(first.timestamp)}&beforeId=${encodeURIComponent(first.id)}&limit=200`,
      );
      const older = res.messages || [];
      if (older.length) {
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          return [...older.filter((m) => !seen.has(m.id)), ...prev];
        });
        if (older.length < 200) hasOlderChatRef.current = false;
        requestAnimationFrame(() => {
          const el2 = chatMessagesRef.current;
          if (el2) el2.scrollTop = prevScrollTop + (el2.scrollHeight - prevScrollHeight);
        });
      } else {
        hasOlderChatRef.current = false;
      }
    } catch {
      // leave hasOlderChatRef set so the next scroll near the top retries
    } finally {
      loadingOlderChatRef.current = false;
      setLoadingOlderChat(false);
    }
  };

  const handleChatScroll = () => {
    const el = chatMessagesRef.current;
    if (!el) return;
    if (el.scrollTop < 120) void loadOlderChatMessages();
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 80;
    chatNearBottomRef.current = nearBottom;
    setShowScrollDown(!nearBottom);
    setShowScrollUp(el.scrollTop > 320);
    if (nearBottom) setUnseenChatCount(0);
    // Arrows only appear while the user is actively scrolling manually;
    // programmatic jumps (buttons/auto-follow) don't flash them.
    if (Date.now() < programmaticScrollUntilRef.current) return;
    setChatScrollActive(true);
    if (chatScrollTimerRef.current) window.clearTimeout(chatScrollTimerRef.current);
    chatScrollTimerRef.current = window.setTimeout(() => setChatScrollActive(false), 1200);
  };

  const jumpToChatTop = () => {
    programmaticScrollUntilRef.current = Date.now() + 600;
    chatMessagesRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToChatBottom = () => {
    programmaticScrollUntilRef.current = Date.now() + 600;
    const el = chatMessagesRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  };

  useEffect(() => {
    const el = chatMessagesRef.current;
    if (!el) return;
    const lastMessage = messages[messages.length - 1];
    const isOwnMessage = lastMessage?.sender?.trim().toLowerCase() === displayName.trim().toLowerCase();
    if (chatNearBottomRef.current || isOwnMessage || !activeRoom?.id) {
      programmaticScrollUntilRef.current = Date.now() + 400;
      el.scrollTop = el.scrollHeight;
      setUnseenChatCount(0);
    } else {
      setUnseenChatCount((count) => count + 1);
    }
  }, [messages.length, activeRoom?.id, displayName]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetchMultiSearch(q);
        const combined: PickerItem[] = [
          ...res.movies.slice(0, 5).map((m) => ({
            id: m.id,
            type: 'movie' as const,
            title: m.title || 'Untitled',
            year: (m.release_date || '').slice(0, 4),
            posterPath: m.poster_path || undefined,
          })),
          ...res.tv.slice(0, 5).map((t) => ({
            id: t.id,
            type: 'tv' as const,
            title: t.name || 'Untitled',
            year: (t.first_air_date || '').slice(0, 4),
            posterPath: t.poster_path || undefined,
          })),
        ];
        setSearchResults(combined);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const enterRoom = useCallback(
    async (room: WatchTogetherRoom) => {
      if (!user) {
        const redirect = `/watch-together?room=${room.id}`;
        router.push(`/sign-in?redirect=${encodeURIComponent(redirect)}`);
        return;
      }
      const canEnter = room.isPublic || room.hostUserId === user.id || room.creatorUserId === user.id || (room.coHosts || []).includes(user.id);
      if (!canEnter) return;
      setActiveRoom(room);
      setShowMediaPicker(false);
      router.push(`/watch-together?room=${room.id}`);
      try {
        const res = await apiRequest<{ messages: WatchTogetherMessage[] }>(
          `/api/rooms/${room.id}/messages`
        );
        setMessages(res.messages);
        hasOlderChatRef.current = res.messages.length >= 1000;
      } catch {
        setMessages(getRoomMessages(room.id));
      }
    },
    [router, user]
  );

  useEffect(() => {
    if (!theatreMode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTheatreMode(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [theatreMode]);

  useEffect(() => {
    const onFullscreenChange = () => setStageFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const [chatPanelHeight, setChatPanelHeight] = useState<number | null>(null);

  useEffect(() => {
    if (!(stageFullscreen || theatreMode) || !chatSplit) {
      setChatPanelHeight(null);
      return;
    }
    const frame = stageRef.current?.querySelector<HTMLElement>('.wt-player-frame');
    if (!frame) return;
    const update = () => setChatPanelHeight(frame.getBoundingClientRect().height);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [stageFullscreen, theatreMode, chatSplit, splitRatio, videoHeightRatio]);

  const handleChatSplitToggle = useCallback(() => {
    const stage = stageRef.current;
    const fsElement = document.fullscreenElement;
    const inActualFullscreen = Boolean(fsElement && fsElement !== stage);
    if (inActualFullscreen) {
      // Video-only fullscreen -> switch to stage fullscreen with chat split.
      setChatSplit(true);
      if (stage?.requestFullscreen) {
        void Promise.resolve(document.exitFullscreen?.())
          .then(() => stage.requestFullscreen())
          .catch(() => setTheatreMode(true));
      } else {
        // No Fullscreen API (e.g. Brave on iOS): theatre mode is the
        // in-page approximation of the split layout.
        setTheatreMode(true);
      }
    } else if (theatreMode) {
      setChatSplit((v) => !v);
    } else {
      setChatSplit((v) => !v);
    }
  }, []);

  const handleSplitPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    event.preventDefault();
    const rect = stage.getBoundingClientRect();
    const pad = Number.parseFloat(window.getComputedStyle(stage).paddingLeft || '0') || 0;
    const updateRatio = (clientX: number) => {
      const ratio = (clientX - rect.left - pad) / Math.max(1, rect.width - pad * 2);
      setSplitRatio(Math.min(0.85, Math.max(0.45, ratio)));
    };
    const onMove = (moveEvent: PointerEvent) => {
      if (splitRafRef.current) cancelAnimationFrame(splitRafRef.current);
      const clientX = moveEvent.clientX;
      splitRafRef.current = window.requestAnimationFrame(() => updateRatio(clientX));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (splitRafRef.current) cancelAnimationFrame(splitRafRef.current);
      splitRafRef.current = 0;
      document.body.style.cursor = '';
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    document.body.style.cursor = 'col-resize';
  };

  const handleSplitKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSplitRatio((v) => Math.max(0.45, v - 0.02));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setSplitRatio((v) => Math.min(0.85, v + 0.02));
    }
  };

  const handleVideoResizePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    event.preventDefault();
    const col = stage.querySelector<HTMLElement>('.wt-stage__player-col');
    const frame = stage.querySelector<HTMLElement>('.wt-player-frame');
    if (!col || !frame) return;
    const colHeight = col.getBoundingClientRect().height;
    if (colHeight <= 0) return;
    const startY = event.clientY;
    const startPx = frame.getBoundingClientRect().height;
    const onMove = (moveEvent: PointerEvent) => {
      if (videoSplitRafRef.current) cancelAnimationFrame(videoSplitRafRef.current);
      const clientY = moveEvent.clientY;
      videoSplitRafRef.current = window.requestAnimationFrame(() => {
        const ratio = (startPx + (clientY - startY)) / colHeight;
        setVideoHeightRatio(Math.min(0.9, Math.max(0.25, ratio)));
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (videoSplitRafRef.current) cancelAnimationFrame(videoSplitRafRef.current);
      videoSplitRafRef.current = 0;
      document.body.style.cursor = '';
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    document.body.style.cursor = 'row-resize';
  };

  const handleVideoResizeKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 0.02 : -0.02;
      setVideoHeightRatio((v) => {
        const base = v ?? 0.7;
        return Math.min(0.9, Math.max(0.25, base + delta));
      });
    }
  };

  const leaveRoom = () => {
    setActiveRoom(null);
    setMessages([]);
    setShowMediaPicker(false);
    setTheatreMode(false);
    apiRequest<{ rooms: WatchTogetherRoom[] }>('/api/rooms')
      .then((res) => {
        if (Array.isArray(res.rooms)) setRooms(res.rooms);
      })
      .catch(() => setRooms([]));
    router.push('/watch-together');
  };

  const scheduleRoomDeletion = async (days: number | null) => {
    if (!activeRoom || !isPrimaryHost) return;
    try {
      const res = await apiRequest<{ room: WatchTogetherRoom }>(`/api/rooms/${activeRoom.id}/delete-schedule`, {
        method: 'POST',
        body: JSON.stringify({ days }),
      });
      setActiveRoom(res.room);
      setRooms((prev) => prev.map((r) => (r.id === res.room.id ? res.room : r)));
      addToast(days ? `Room will auto-delete in ${days} day${days > 1 ? 's' : ''}.` : 'Auto-delete turned off.', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Could not schedule deletion.', 'error');
    }
  };

  const handleDeleteRoomNow = async () => {
    if (!activeRoom || !isPrimaryHost || deletingRoom) return;
    if (!confirmDeleteArm) {
      setConfirmDeleteArm(true);
      if (confirmDeleteTimerRef.current) window.clearTimeout(confirmDeleteTimerRef.current);
      confirmDeleteTimerRef.current = window.setTimeout(() => setConfirmDeleteArm(false), 5000);
      return;
    }
    if (confirmDeleteTimerRef.current) window.clearTimeout(confirmDeleteTimerRef.current);
    setConfirmDeleteArm(false);
    setDeletingRoom(true);
    try {
      await apiRequest(`/api/rooms/${activeRoom.id}`, { method: 'DELETE' });
      addToast('Room deleted.', 'success');
      leaveRoom();
    } catch (err) {
      setDeletingRoom(false);
      addToast(err instanceof Error ? err.message : 'Could not delete the room.', 'error');
    }
  };

  const handleExportChat = async (format: 'txt' | 'json') => {
    if (!activeRoom || exportingChat) return;
    setExportingChat(format);
    try {
      const token = getAuthToken() || '';
      const response = await fetch(`${getApiBase()}/api/rooms/${activeRoom.id}/messages/export?format=${format}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const errBody = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(errBody?.error || 'Could not export chat.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${activeRoom.id}-chat.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      addToast(`Chat exported as ${format.toUpperCase()}.`, 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Could not export chat.', 'error');
    } finally {
      setExportingChat(null);
    }
  };

  const handleLobbySearch = (e: React.FormEvent) => {
    e.preventDefault();
    setLobbySearchQuery(lobbySearchInput.trim());
    setPage(1);
  };

  const handleClearLobbySearch = () => {
    setLobbySearchInput('');
    setLobbySearchQuery('');
    setPage(1);
  };

  const filteredRooms = useMemo(() => {
    const q = lobbySearchQuery.toLowerCase();
    const matches = rooms.filter((room) => {
      if (q && !`${room.mediaTitle} ${room.hostName}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return matches.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [rooms, lobbySearchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRooms.length / PAGE_SIZE));
  const pagedRooms = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRooms.slice(start, start + PAGE_SIZE);
  }, [filteredRooms, page]);

  const handleCopyInvite = async () => {
    if (!activeRoom || typeof window === 'undefined') return;
    const url = `${window.location.origin}/watch-together?room=${activeRoom.id}`;
    try {
      await navigator.clipboard.writeText(url);
      addToast('Invite link copied.', 'success');
    } catch {
      addToast(`Room code: ${activeRoom.id}`, 'info');
    }
  };

  const updateActiveRoom = async (
    patch: Partial<WatchTogetherRoom>,
    systemNote?: string
  ) => {
    if (!activeRoom) return;
    let updated: WatchTogetherRoom;
    try {
      const res = await apiRequest<{ room: WatchTogetherRoom }>(`/api/rooms/${activeRoom.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      updated = res.room;
    } catch {
      updated = saveRoom({ ...activeRoom, ...patch });
    }
    setActiveRoom(updated);
    setRooms((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    if (systemNote) {
      try {
        const msgRes = await apiRequest<{ message: WatchTogetherMessage }>(
          `/api/rooms/${updated.id}/messages`,
          {
            method: 'POST',
            body: JSON.stringify({
              sender: 'System',
              senderRole: 'system',
              text: systemNote,
            }),
          }
        );
        setMessages((prev) =>
          prev.some((m) => m.id === msgRes.message.id) ? prev : [...prev, msgRes.message]
        );
      } catch {
        addRoomMessage(updated.id, {
          sender: 'System',
          senderRole: 'system',
          text: systemNote,
        });
        setMessages(getRoomMessages(updated.id));
      }
    }
  };

  const handleSelectMediaForRoom = async (item: PickerItem) => {
    if (activeRoom) {
      await updateActiveRoom(
        {
          title: item.title,
          mediaType: item.type,
          mediaId: String(item.id),
          mediaTitle: item.title,
          posterPath: item.posterPath,
          season: 1,
          episode: 1,
          serverIndex: 0,
        },
        `${displayName} switched to "${item.title}".`
      );
    } else {
      try {
        const details = item.type === 'movie' ? await fetchMovie(String(item.id)) : await fetchTvShow(String(item.id));
        const payload = {
          title: `${item.title} screening`,
          hostName: displayName,
          isPublic: isPartyPublic,
          settings: {
            sync: settings.watchTogether.defaultSync,
            bot: settings.watchTogether.defaultBot,
            youtube: settings.watchTogether.defaultYoutube,
          },
          mediaType: item.type,
          mediaId: String(item.id),
          mediaTitle: item.title,
          posterPath: item.posterPath,
          backdropPath: details.backdrop_path || undefined,
          season: 1,
          episode: 1,
        };
        let created: WatchTogetherRoom;
        try {
          const res = await apiRequest<{ room: WatchTogetherRoom }>('/api/rooms', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          created = res.room;
        } catch {
          if (!isPartyPublic) throw new Error('Private parties must be saved to the server.');
          throw new Error('Party could not be saved to the server.');
        }
        setRooms((previous) => [created, ...previous.filter((room) => room.id !== created.id)]);
        setActiveRoom(created);
        setMessages(getRoomMessages(created.id));
        router.replace(`/watch-together?room=${created.id}`);
      } catch {
        addToast(!isPartyPublic && !user ? 'Sign in to host a private party.' : 'Could not start a screening for that title.', 'error');
      }
    }
    setShowMediaPicker(false);
    setSearchQuery('');
    setSearchResults([]);
  };

  // Host audio choices propagate: when the host picks a Zekrom/
  // Kyurem/Reshiram audio variant, it is stored in room settings
  // and every member's player follows (see effect below).
  const handleAudioVariantChange = (cmd: { server: 'zekrom' | 'kyurem' | 'reshiram'; variantId?: string }) => {
    if (!isHost || !activeRoom) return;
    void apiRequest(`/api/rooms/${activeRoom.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ settings: { audioVariant: cmd } }),
    }).catch(() => {});
  };

  const audioVariantJson = JSON.stringify(activeRoom?.settings?.audioVariant || null);
  useEffect(() => {
    if (audioVariantJson === 'null') {
      lastAudioVariantJsonRef.current = null;
      return;
    }
    if (lastAudioVariantJsonRef.current === audioVariantJson) return;
    lastAudioVariantJsonRef.current = audioVariantJson;
    try {
      const parsed = JSON.parse(audioVariantJson) as { server: 'zekrom' | 'kyurem' | 'reshiram'; variantId?: string };
      if (parsed?.server === 'zekrom' || parsed?.server === 'kyurem' || parsed?.server === 'reshiram') {
        setAudioVariantCommand({ server: parsed.server, variantId: parsed.variantId, at: Date.now() });
      }
    } catch {
      // ignore malformed audioVariant
    }
  }, [audioVariantJson]);

  const handleBotSuggestionPick = (item: ResolvedSuggestion) => {
    void updateActiveRoom(
      {
        mediaType: item.mediaType,
        mediaId: String(item.id),
        mediaTitle: item.title,
        posterPath: item.posterPath,
        backdropPath: item.backdropPath,
        season: 1,
        episode: 1,
      },
      `${displayName} switched to "${item.title}".`,
    );
  };

  const sendChatText = async (text: string) => {
    if (!activeRoom) return;
    const isHost = displayName.toLowerCase() === activeRoom.hostName.toLowerCase();
    try {
      const res = await apiRequest<{ message: WatchTogetherMessage }>(
        `/api/rooms/${activeRoom.id}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({
            sender: displayName,
            senderRole: isHost ? 'host' : 'guest',
            text,
          }),
        }
      );
      setMessages((prev) =>
        prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
      );
    } catch {
      addRoomMessage(activeRoom.id, {
        sender: displayName,
        senderRole: isHost ? 'host' : 'guest',
        text,
      });
      setMessages(getRoomMessages(activeRoom.id));
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom) return;
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    setChatInput('');
    await sendChatText(trimmed);
  };

  const handleShareTimestamp = async () => {
    await sendChatText(`🕒 ${displayName} is at ${formatPlaybackTime(guestPosRef.current)}`);
  };

  const insertEmoji = (emoji: string) => {
    const input = chatInputRef.current;
    if (!input) {
      setChatInput((prev) => prev + emoji);
      return;
    }
    const start = input.selectionStart ?? chatInput.length;
    const end = input.selectionEnd ?? chatInput.length;
    const next = chatInput.slice(0, start) + emoji + chatInput.slice(end);
    setChatInput(next);
    requestAnimationFrame(() => {
      input.focus();
      const pos = start + emoji.length;
      try { input.setSelectionRange(pos, pos); } catch { /* ignore */ }
      setCaretPos(pos);
    });
  };

  const syncOff = !settings.watchTogether.syncEnabled;
  const togglePersonalSync = () => {
    updateSettings((prev) => ({
      ...prev,
      watchTogether: { ...prev.watchTogether, syncEnabled: syncOff },
    }));
  };

  // @mention dropdown: typing "@" offers the bot + everyone in the room.
  const mentionMatch = useMemo(() => {
    const upto = chatInput.slice(0, caretPos);
    const atIndex = upto.lastIndexOf('@');
    if (atIndex === -1) return null;
    if (atIndex > 0 && !/\s/.test(upto[atIndex - 1])) return null;
    const fragment = upto.slice(atIndex + 1);
    if (/\s/.test(fragment)) return null;
    return { query: fragment.toLowerCase(), start: atIndex, end: caretPos };
  }, [chatInput, caretPos]);

  const mentionOptions = useMemo(() => {
    if (!mentionMatch || mentionDismissed) return [];
    const options = [
      ...(botEnabled ? [{ label: 'Moovie Bot', insert: '@bot', hint: 'Ask me anything', isBot: true }] : []),
      ...members
        .filter((member) => member.username.toLowerCase() !== displayName.trim().toLowerCase())
        .map((member) => ({
          label: member.username,
          insert: `@${member.username}`,
          hint: member.isHost ? 'Host' : 'Room member',
          isBot: false,
        })),
    ];
    if (!mentionMatch.query) return options;
    return options.filter(
      (option) => option.label.toLowerCase().includes(mentionMatch.query) || option.insert.slice(1).toLowerCase().startsWith(mentionMatch.query),
    );
  }, [mentionMatch, mentionDismissed, members, displayName, botEnabled]);

  useEffect(() => {
    setMentionIndex(0);
  }, [mentionMatch?.query]);

  const selectMention = (option: { insert: string }) => {
    if (!mentionMatch) return;
    const inserted = `${option.insert} `;
    const next = chatInput.slice(0, mentionMatch.start) + inserted + chatInput.slice(mentionMatch.end);
    setChatInput(next);
    const pos = mentionMatch.start + inserted.length;
    setCaretPos(pos);
    setMentionDismissed(false);
    requestAnimationFrame(() => {
      const input = chatInputRef.current;
      if (!input) return;
      input.focus();
      try { input.setSelectionRange(pos, pos); } catch { /* ignore */ }
    });
  };

  const handleChatInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!mentionMatch || !mentionOptions.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setMentionIndex((value) => (value + 1) % mentionOptions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setMentionIndex((value) => (value - 1 + mentionOptions.length) % mentionOptions.length);
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      selectMention(mentionOptions[Math.min(mentionIndex, mentionOptions.length - 1)]);
    } else if (event.key === 'Escape') {
      setMentionDismissed(true);
    }
  };

  const embedUrl = useMemo(() => {
    if (!activeRoom) return '';
    if (isEmbedServerIndex(activeRoom.serverIndex)) {
      const provider = embedProviderForIndex(activeRoom.serverIndex);
      if (provider === 'vidrift') return buildVidriftEmbedUrl(activeRoom.mediaId, activeRoom.mediaType, activeRoom.season, activeRoom.episode);
      if (provider === 'vidmario') return buildVidmarioEmbedUrl(activeRoom.mediaId, activeRoom.mediaType, activeRoom.season, activeRoom.episode);
      return buildVidgoldEmbedUrl(activeRoom.mediaId, activeRoom.mediaType, activeRoom.season, activeRoom.episode);
    }
    return buildStreamUrl(
      activeRoom.mediaId,
      activeRoom.mediaType,
      0,
      activeRoom.season,
      activeRoom.episode
    );
  }, [activeRoom]);

  const ambientImage = activeRoom?.backdropPath
    ? getWebImage(activeRoom.backdropPath, 'medium')
    : activeRoom?.posterPath
    ? getWebImage(activeRoom.posterPath, 'medium')
    : '';

  return (
    <div className={`wt-layout ${activeRoom ? 'wt-layout--room' : ''}`}>
      <SiteHeader />
      <main id="main" className={`wt-page ${theatreMode ? 'wt-page--theatre' : ''}`}>
        {activeRoom ? (
          <div className="container-lm wt-room">
            {theatreMode && (
              <>
                <div
                  className="wt-theatre-shade"
                  aria-hidden="true"
                  onClick={() => setTheatreMode(false)}
                />
                <button
                  type="button"
                  className="wt-theatre-exit"
                  onClick={() => setTheatreMode(false)}
                >
                  Exit Theatre Mode
                </button>
              </>
            )}
            <header className="wt-room__bar">
              <div className="wt-room__bar-left">
                <button
                  type="button"
                  className="wt-room__back-btn"
                  onClick={leaveRoom}
                >
                  ← Rooms
                </button>
                <div className="wt-room__title-wrap">
                  <h1 className="wt-room__title">{activeRoom.mediaTitle}</h1>
                  {activeRoom.mediaType === 'tv' && (
                    <div className="wt-room__badges">
                      <span className="wt-badge">
                        S{activeRoom.season} E{activeRoom.episode}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="wt-room__bar-actions">
                <Button
                  variant={theatreMode ? 'primary' : 'outline'}
                  size="sm"
                  aria-pressed={theatreMode}
                  onClick={() => setTheatreMode((v) => !v)}
                >
                  Theatre Mode
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowMediaPicker((v) => !v)}
                >
                  {showMediaPicker ? 'Close' : 'Change Title'}
                </Button>
                <Button variant="primary" size="sm" onClick={handleCopyInvite}>
                  Copy Invite
                </Button>
              </div>
            </header>

            {showMediaPicker && (
              <section className="wt-picker" aria-label="Choose movie or show">
                <div className="wt-picker__row">
                  <input
                    type="search"
                    className="wt-input"
                    placeholder="Search TMDB for a movie or TV show..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                  />
                  {searching && <span className="wt-picker__status">Searching…</span>}
                </div>
                {searchResults.length > 0 && (
                  <div className="wt-picker__results">
                    {searchResults.map((item) => (
                      <button
                        key={`${item.type}-${item.id}`}
                        type="button"
                        className="wt-picker__item"
                        onClick={() => handleSelectMediaForRoom(item)}
                      >
                        <span className="wt-picker__item-title">{item.title}</span>
                        <span className="wt-picker__item-meta">
                          {item.type.toUpperCase()} {item.year ? `· ${item.year}` : ''}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}

            <div
              ref={stageRef}
              className={`wt-stage ${stageFullscreen ? 'wt-stage--fullscreen' : ''} ${chatSplit ? '' : 'wt-stage--chat-hidden'}`.trim()}
              style={(stageFullscreen || theatreMode) && chatSplit ? { gridTemplateColumns: `minmax(0, ${splitRatio}fr) 12px minmax(260px, ${1 - splitRatio}fr)` } : undefined}
            >
              <section className="wt-stage__player-col">
                <div
                  className="wt-player-wrap"
                  style={stageFullscreen && videoHeightRatio !== null ? { height: `${videoHeightRatio * 100}%`, flexShrink: 0, flexGrow: 0, marginBlock: 'auto' } : undefined}
                >
                  {ambientImage && (
                    <div
                      className="wt-player-wrap__bloom"
                      style={{ backgroundImage: `url(${ambientImage})` }}
                      aria-hidden="true"
                    />
                  )}
                  <div
                    className={`wt-player-frame ${youtubeMode && shortsMode && !customMode ? 'wt-player-frame--shorts' : ''}`}
                    style={stageFullscreen && videoHeightRatio !== null ? { height: '100%', width: 'auto', maxWidth: '100%', marginInline: 'auto' } : undefined}
                  >
                    {customMode ? (
                      activeCustomUrl ? (
                        <CustomVideoPlayer key={activeCustomUrl} url={activeCustomUrl} roomId={activeRoom.id} />
                      ) : (
                        <div className="wt-youtube__empty">{customKind === 'hls' ? 'Paste an HLS link below to play it in the room.' : customKind === 'drive' ? 'Paste a Google Drive link below to play it in the room.' : customKind === 'torbox' ? 'Paste a magnet link below and resolve it with TorBox.' : 'Paste a direct file link below to play it in the room.'}</div>
                      )
                    ) : youtubeMode && shortsMode ? (
                      <div className="wt-shorts">
                        <div className="wt-shorts__frame">
                          {activeRoom.settings?.youtubeVideoId ? (
                            <YoutubeEmbed
                              key={activeRoom.settings.youtubeVideoId}
                              videoId={activeRoom.settings.youtubeVideoId}
                              title={activeRoom.settings.youtubeTitle || 'YouTube Short'}
                              onEnded={() => stepShorts(1)}
                            />
                          ) : (
                            <div className="wt-youtube__empty wt-youtube__empty--shorts">Search Shorts below and pick one to watch together.</div>
                          )}
                        </div>
                      </div>
                    ) : youtubeMode ? (
                      activeRoom.settings?.youtubeVideoId ? (
                        <YoutubeEmbed
                          key={activeRoom.settings.youtubeVideoId}
                          videoId={activeRoom.settings.youtubeVideoId}
                          title={activeRoom.settings.youtubeTitle || 'YouTube video'}
                          replayOnEnd={!ytHasNext}
                          onEnded={advanceYoutube}
                        />
                      ) : (
                        <div className="wt-youtube__empty">Search YouTube below and pick a video to watch together.</div>
                      )
                    ) : !isEmbedServerIndex(activeRoom.serverIndex) ? (
                      <MooviePlayer
                        key={`${activeRoom.mediaId}-${activeRoom.mediaType}-${activeRoom.season}-${activeRoom.episode}-${activeRoom.serverIndex}`}
                        title={activeRoom.mediaTitle}
                        backdropPath={activeRoom.backdropPath}
                        posterPath={activeRoom.posterPath}
                        mediaId={activeRoom.mediaId}
                        imdbId={activeRoomImdbId}
                        mediaType={activeRoom.mediaType}
                        preferredServer={directServerForIndex(activeRoom.serverIndex)}
                        isAnime={activeRoom.serverIndex >= 5}
                        explicitServer={wtExplicitServerRef.current || activeRoom.serverIndex === 1 || activeRoom.serverIndex >= 5}
                        audioVariantCommand={audioVariantCommand}
                        onAudioVariantChange={handleAudioVariantChange}
                        season={activeRoom.season}
                        episode={activeRoom.episode}
                        playbackCommand={playbackCommand}
                        onPlaybackStateChange={handlePlayerPlaybackState}
                        chatSplit={{ active: chatSplit && (stageFullscreen || theatreMode), onToggle: handleChatSplitToggle }}
                        onUnavailable={() => {
                          if (isEmbedServerIndex(activeRoom.serverIndex)) return;
                          addToast('Direct servers unavailable — switched to Vidgold.', 'info');
                          void updateActiveRoom({ serverIndex: 2 });
                        }}
                      />
                    ) : (
                      <iframe
                        key={`${embedUrl}-${reloadKey}`}
                        src={embedUrl}
                        title={activeRoom.mediaTitle}
                        className="wt-player-frame__iframe"
                        allow="autoplay *; fullscreen *; encrypted-media *; picture-in-picture *"
                        allowFullScreen
                        referrerPolicy="strict-origin-when-cross-origin"
                      />
                    )}
                  </div>
                </div>

                {(stageFullscreen || theatreMode) && (
                  <div
                    className="wt-stage__split-handle wt-stage__split-handle--horizontal"
                    role="separator"
                    aria-orientation="horizontal"
                    aria-label="Drag to resize video height"
                    aria-valuenow={videoHeightRatio !== null ? Math.round(videoHeightRatio * 100) : undefined}
                    title="Drag to resize video height · Double-click to reset"
                    tabIndex={0}
                    onPointerDown={handleVideoResizePointerDown}
                    onKeyDown={handleVideoResizeKeyDown}
                    onDoubleClick={() => setVideoHeightRatio(null)}
                  />
                )}

                {youtubeMode && shortsMode && !customMode && (
                  <div className="wt-shorts__controls">
                    <Button size="sm" variant="outline" onClick={() => stepShorts(-1)}>← Prev</Button>
                    <span className="wt-shorts__title">{activeRoom.settings?.youtubeTitle || 'No Short selected'}</span>
                    <Button size="sm" variant="primary" onClick={() => stepShorts(1)}>Next →</Button>
                  </div>
                )}

                {!youtubeMode && !customMode && (
                  <div className="wt-source-controls-desktop">
                    <PlayerSourceControls
                      mode={isEmbedServerIndex(activeRoom.serverIndex) ? 'embed' : 'direct'}
                      directServer={directServerForIndex(activeRoom.serverIndex)}
                      embedProvider={embedProviderForIndex(activeRoom.serverIndex)}
                      onModeChange={(mode) => { if (mode === 'direct') wtExplicitServerRef.current = true; void updateActiveRoom({ serverIndex: mode === 'direct' ? 0 : 2 }); }}
                      onDirectServerChange={(server) => { wtExplicitServerRef.current = true; void updateActiveRoom({ serverIndex: DIRECT_SERVER_INDEX[server] }); }}
                      onEmbedProviderChange={(provider: EmbedPlayerProvider) => updateActiveRoom({ serverIndex: provider === 'vidgold' ? 2 : provider === 'vidrift' ? 3 : 4 })}
                    />
                  </div>
                )}

                {youtubeMode && !customMode && (
                  <section className="wt-youtube" aria-label="YouTube">
                    <form className="wt-youtube__form" onSubmit={handleYoutubeSearch}>
                      <div className="wt-youtube__field">
                        <input
                          type="text"
                          className="wt-input"
                          placeholder={shortsMode ? 'Search Shorts…' : 'Search YouTube videos…'}
                          value={ytQuery}
                          onChange={(e) => setYtQuery(e.target.value)}
                          onFocus={() => { if (ytSuggestions.length) setYtSuggestOpen(true); }}
                          onKeyDown={handleYtInputKeyDown}
                          aria-label="Search YouTube videos"
                          autoComplete="off"
                          maxLength={120}
                        />
                        {ytSuggestOpen && ytSuggestions.length > 0 && (
                          <div className="wt-youtube__suggest" role="listbox" aria-label="Search suggestions">
                            {ytSuggestions.map((suggestion, index) => (
                              <button
                                key={suggestion}
                                type="button"
                                role="option"
                                aria-selected={index === ytSuggestIndex}
                                className={`wt-youtube__suggest-item ${index === ytSuggestIndex ? 'is-active' : ''}`}
                                onMouseDown={(event) => { event.preventDefault(); pickYtSuggestion(suggestion); }}
                                onMouseEnter={() => setYtSuggestIndex(index)}
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <Button type="submit" size="sm" variant="primary" disabled={ytSearching || !ytQuery.trim()}>{ytSearching ? 'Searching…' : 'Search'}</Button>
                    </form>
                    {ytError && <p className="wt-youtube__error" role="alert">{ytError}</p>}
                    {ytResults.length > 0 && (
                      <div className="wt-youtube__results">
                        {ytResults.map((video) => (
                          <button
                            key={video.videoId}
                            type="button"
                            className={`wt-youtube__item ${video.videoId === activeRoom.settings?.youtubeVideoId ? 'is-active' : ''}`}
                            onClick={() => selectYoutubeVideo(video)}
                          >
                            {video.thumbnail && <img src={video.thumbnail} alt="" loading="lazy" />}
                            <span className="wt-youtube__item-title">{video.title}</span>
                            <span className="wt-youtube__item-channel">{video.channelTitle}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <p className="wt-youtube__hint">{shortsMode ? 'Shorts play independently on each screen — Next changes it for everyone.' : 'YouTube plays independently on each screen — chat while you watch.'}</p>
                  </section>
                )}

                {customMode && customKind && (
                  <section className="wt-custom" aria-label={customKind === 'hls' ? 'HLS link' : customKind === 'drive' ? 'Google Drive link' : customKind === 'torbox' ? 'TorBox link' : 'Direct file link'}>
                    <p className="wt-custom__label">{customKind === 'hls' ? 'HLS link' : customKind === 'drive' ? 'Google Drive link' : customKind === 'torbox' ? 'TorBox link' : 'Direct file link'}</p>
                    {customKind === 'torbox' ? (
                      <>
                        <form className="wt-custom__form" onSubmit={handleTorBoxResolve}>
                          <input
                            type="password"
                            className="wt-input"
                            placeholder="Your TorBox API key (stored only in this browser)"
                            value={torboxKey}
                            onChange={(e) => handleTorboxKeyChange(e.target.value)}
                            aria-label="TorBox API key"
                            autoComplete="off"
                            spellCheck={false}
                          />
                        </form>
                        <form className="wt-custom__form wt-custom__form--torbox-link" onSubmit={handleTorBoxResolve}>
                          <input
                            type="text"
                            className="wt-input"
                            placeholder="Paste a magnet link or torrent page link…"
                            value={torboxMagnet}
                            onChange={(e) => setTorboxMagnet(e.target.value)}
                            aria-label="TorBox magnet or torrent link"
                            autoComplete="off"
                            spellCheck={false}
                            maxLength={2048}
                          />
                          <Button type="submit" size="sm" variant="primary" disabled={torboxBusy || !torboxMagnet.trim() || !torboxKey.trim()}>{torboxBusy ? 'Resolving…' : 'Resolve & play'}</Button>
                        </form>
                      </>
                    ) : (
                    <form className="wt-custom__form" onSubmit={(e) => void handleCustomLinkSubmit(e, customKind)}>
                      <input
                        type="text"
                        className="wt-input"
                        placeholder={customKind === 'hls' ? 'Paste an .m3u8 HLS link…' : customKind === 'drive' ? 'Paste a Google Drive share link…' : 'Paste a direct video file link (mp4, webm…)'}
                        value={customInputs[customKind]}
                        onChange={(e) => setCustomInputs((prev) => ({ ...prev, [customKind]: e.target.value }))}
                        aria-label={customKind === 'hls' ? 'HLS stream link' : customKind === 'drive' ? 'Google Drive link' : 'Direct file link'}
                        autoComplete="off"
                        maxLength={2048}
                      />
                      <Button type="submit" size="sm" variant="primary" disabled={customBusy || !customInputs[customKind].trim()}>{customBusy ? 'Setting…' : 'Play link'}</Button>
                    </form>
                    )}
                    {torboxBusy && torboxProgress && (
                      <div className="wt-custom__progress" role="status">
                        <div className="wt-custom__progress-track"><span style={{ width: `${Math.max(0, Math.min(100, torboxProgress.percent))}%` }} /></div>
                        <p>{torboxProgress.message} ({Math.max(0, Math.min(100, torboxProgress.percent))}%)</p>
                      </div>
                    )}
                    {customError && <p className="wt-custom__error" role="alert">{customError}</p>}
                    {activeCustomUrl && (
                      <p className="wt-custom__now">Now: {activeCustomTitle || 'Custom video'}</p>
                    )}
                    <p className="wt-custom__hint">{customKind === 'hls' ? 'HLS streams play for everyone through our proxy — chat while you watch.' : customKind === 'drive' ? 'The file must be shared “anyone with the link”. Plays for everyone, each on their own screen.' : customKind === 'torbox' ? 'Uses your own TorBox key — it stays in this browser and is only sent to resolve the link. Stream links last ~3 hours; resolve again to refresh.' : 'Direct files play for everyone through our proxy — chat while you watch.'}</p>
                  </section>
                )}

                <div className="wt-controls">
                  <div className="wt-controls__now">
                    {activeRoom.posterPath && (
                      <img
                        src={getWebImage(activeRoom.posterPath, 'small')}
                        alt={activeRoom.mediaTitle}
                        className="wt-controls__poster"
                      />
                    )}
                    <div className="wt-controls__meta">
                      <p className="eyebrow wt-controls__eyebrow">
                        {activeRoom.mediaType === 'tv'
                          ? `S${activeRoom.season} E${activeRoom.episode}`
                          : 'Feature Film'}
                      </p>
                      <h2 className="wt-controls__media-title">
                        <Link
                          href={
                            activeRoom.mediaType === 'movie'
                              ? `/movie/${activeRoom.mediaId}`
                              : `/tv-show/${activeRoom.mediaId}`
                          }
                        >
                          {activeRoom.mediaTitle}
                        </Link>
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="wt-ctrl-btn"
                      onClick={() => setReloadKey((k) => k + 1)}
                    >
                      ↻ Reload
                    </button>
                  </div>

                  {activeRoom.mediaType === 'tv' && (
                    <div className="wt-controls__tv-bar">
                      <label className="wt-tv-field">
                        <span>Season</span>
                        <input
                          type="number"
                          min={1}
                          value={activeRoom.season}
                          onChange={(e) => {
                            const season = Math.max(1, Number(e.target.value) || 1);
                            updateActiveRoom({ season, episode: 1 });
                          }}
                        />
                      </label>
                      <label className="wt-tv-field">
                        <span>Episode</span>
                        <input
                          type="number"
                          min={1}
                          value={activeRoom.episode}
                          onChange={(e) => {
                            const episode = Math.max(1, Number(e.target.value) || 1);
                            updateActiveRoom({ episode });
                          }}
                        />
                      </label>
                    </div>
                  )}

                </div>
              </section>

              {(stageFullscreen || theatreMode) && chatSplit && (
                <div
                  className="wt-stage__split-handle"
                  role="separator"
                  aria-orientation="vertical"
                  aria-label="Drag to resize video and chat"
                  aria-valuenow={Math.round(splitRatio * 100)}
                  tabIndex={0}
                  onPointerDown={handleSplitPointerDown}
                  onKeyDown={handleSplitKeyDown}
                />
              )}

              <aside
                className="wt-chat"
                aria-label="Room chat"
                style={(stageFullscreen || theatreMode) && chatSplit && chatPanelHeight ? { height: chatPanelHeight } : undefined}
              >
                {!youtubeMode && !customMode && (
                  <div className="wt-source-controls-mobile">
                    <PlayerSourceControls
                      mode={isEmbedServerIndex(activeRoom.serverIndex) ? 'embed' : 'direct'}
                      directServer={directServerForIndex(activeRoom.serverIndex)}
                      embedProvider={embedProviderForIndex(activeRoom.serverIndex)}
                      onModeChange={(mode) => { if (mode === 'direct') wtExplicitServerRef.current = true; void updateActiveRoom({ serverIndex: mode === 'direct' ? 0 : 2 }); }}
                      onDirectServerChange={(server) => { wtExplicitServerRef.current = true; void updateActiveRoom({ serverIndex: DIRECT_SERVER_INDEX[server] }); }}
                      onEmbedProviderChange={(provider: EmbedPlayerProvider) => updateActiveRoom({ serverIndex: provider === 'vidgold' ? 2 : provider === 'vidrift' ? 3 : 4 })}
                    />
                  </div>
                )}
                <div className="wt-chat__tabs" role="tablist" aria-label="Room panel">
                  <button type="button" role="tab" aria-selected={panelTab === 'chat'} className={`wt-source-tab ${panelTab === 'chat' ? 'is-active' : ''}`} onClick={() => setPanelTab('chat')}>Chat</button>
                  <button type="button" role="tab" aria-selected={panelTab === 'people'} className={`wt-source-tab ${panelTab === 'people' ? 'is-active' : ''}`} onClick={() => setPanelTab('people')}>People{members.length > 0 ? ` (${members.length})` : ''}</button>
                  <button type="button" role="tab" aria-selected={panelTab === 'settings'} className={`wt-source-tab ${panelTab === 'settings' ? 'is-active' : ''}`} onClick={() => setPanelTab('settings')}>Settings</button>
                </div>
                {panelTab === 'chat' && (<>

                <div className="wt-chat__messages-wrap">
                <div className="wt-chat__messages" ref={chatMessagesRef} onScroll={handleChatScroll}>
                  {loadingOlderChat && <p className="wt-chat__loading-older">Loading older messages…</p>}
                  {messages.length === 0 ? (
                    <div className="wt-chat__empty">
                      <p>No messages yet.</p>
                      <span>Say hello in the chat below.</span>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      if (msg.senderRole === 'system') {
                        return (
                          <div key={msg.id} className="wt-msg wt-msg--system">
                            <span>{msg.text}</span>
                          </div>
                        );
                      }
                      const isOwn =
                        msg.sender.trim().toLowerCase() === displayName.trim().toLowerCase();
                      return (
                        <div
                          key={msg.id}
                          className={`wt-msg ${isOwn ? 'wt-msg--own' : ''} ${msg.senderRole === 'bot' ? 'wt-msg--bot' : ''}`.trim()}
                        >
                          <div className="wt-msg__body">
                            <div className="wt-msg__meta">
                              <span className="wt-msg__sender">{msg.sender}</span>
                              {msg.senderRole === 'host' && (
                                <span className="wt-msg__host">HOST</span>
                              )}
                              <span className="wt-msg__time">{formatTime(msg.timestamp)}</span>
                            </div>
                            <p className="wt-msg__text">{renderChatText(msg.text, 28)}</p>
                            {msg.senderRole === 'bot' && msg.suggestions?.length ? (
                              <BotSuggestions suggestions={msg.suggestions} onPick={handleBotSuggestionPick} />
                            ) : null}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                {(chatScrollActive && (showScrollUp || showScrollDown)) && (
                  <div className="wt-chat__scroll-btns">
                    {showScrollUp && (
                      <button type="button" className="wt-chat__scroll-btn" onClick={jumpToChatTop} aria-label="Scroll to top of chat">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
                      </button>
                    )}
                    {showScrollDown && (
                      <button type="button" className="wt-chat__scroll-btn" onClick={jumpToChatBottom} aria-label="Scroll to latest messages">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                        {unseenChatCount > 0 && <span className="wt-chat__scroll-badge">{unseenChatCount > 99 ? '99+' : unseenChatCount}</span>}
                      </button>
                    )}
                  </div>
                )}
                </div>

                {syncOff && (
                  <div className="wt-chat__sync-chip">
                    <span>Sync off · You&rsquo;re at {formatPlaybackTime(ownPosition)}</span>
                    <button type="button" onClick={() => void handleShareTimestamp()}>
                      Share in chat
                    </button>
                  </div>
                )}

                {emojiOpen && (
                  <div className="wt-chat__emoji-picker" role="group" aria-label="Emoji picker">
                    {CHAT_EMOJI_GROUPS.map((group) => (
                      <React.Fragment key={group.label}>
                        <span className="wt-chat__emoji-group-label">{group.label}</span>
                        {group.emojis.map((emoji) => (
                          <button
                            key={`${group.label}-${emoji}`}
                            type="button"
                            className="wt-chat__emoji"
                            onClick={() => insertEmoji(emoji)}
                            aria-label={`Insert ${emoji}`}
                          >
                            {isAnimatedEmoji(emoji) ? <AnimatedEmoji emoji={emoji} size={30} hoverOnly /> : emoji}
                          </button>
                        ))}
                      </React.Fragment>
                    ))}
                    <span className="wt-chat__emoji-credit">
                      Animated emojis by <a href="https://googlefonts.github.io/noto-emoji-animation/" target="_blank" rel="noreferrer">Google · Noto Emoji Animation (CC BY 4.0)</a>
                    </span>
                  </div>
                )}

                <div className="wt-chat__form-wrap">
                  {mentionMatch && mentionOptions.length > 0 && (
                    <div className="wt-mention" role="listbox" aria-label="Mention someone">
                      {mentionOptions.map((option, index) => {
                        const activeIndex = Math.min(mentionIndex, mentionOptions.length - 1);
                        return (
                          <button
                            key={option.insert}
                            type="button"
                            role="option"
                            aria-selected={index === activeIndex}
                            className={`wt-mention__option ${index === activeIndex ? 'is-active' : ''}`}
                            onMouseDown={(event) => { event.preventDefault(); selectMention(option); }}
                            onMouseEnter={() => setMentionIndex(index)}
                          >
                            <span className="wt-mention__avatar" aria-hidden="true">{option.isBot ? '🤖' : option.label.slice(0, 1).toUpperCase()}</span>
                            <span className="wt-mention__name">{option.label}</span>
                            <span className="wt-mention__hint">{option.hint}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <form className="wt-chat__form" onSubmit={handleSendChat}>
                    <button
                      type="button"
                      className="wt-chat__emoji-btn"
                      aria-label="Insert emoji"
                      aria-expanded={emojiOpen}
                      onClick={() => setEmojiOpen((v) => !v)}
                    >
                      <AnimatedEmoji emoji="😀" size={22} hoverOnly />
                    </button>
                    <input
                      ref={chatInputRef}
                      type="text"
                      className="wt-input"
                      placeholder="Type a message… (@ to mention)"
                      value={chatInput}
                      onChange={(e) => {
                        setChatInput(e.target.value);
                        setCaretPos(e.currentTarget.selectionStart ?? e.target.value.length);
                        setMentionDismissed(false);
                      }}
                      onSelect={(e) => setCaretPos(e.currentTarget.selectionStart ?? chatInput.length)}
                      onClick={(e) => setCaretPos(e.currentTarget.selectionStart ?? chatInput.length)}
                      onKeyDown={handleChatInputKeyDown}
                      maxLength={400}
                    />
                    <Button type="submit" variant="primary" size="sm">
                      Send
                    </Button>
                  </form>
                </div>
                </>)}

                {panelTab === 'people' && (
                  <div className="wt-chat__panel-scroll" role="tabpanel" aria-label="People in this room">
                    {members.length === 0 ? (
                      <p className="meta">No one is connected yet. People appear here as they join.</p>
                    ) : members.map((member) => (
                      <div key={member.userId} className="wt-member">
                        <span className="wt-member__avatar" aria-hidden="true">{member.username.slice(0, 1).toUpperCase()}</span>
                        <div className="wt-member__info">
                          <span className="wt-member__name">{member.username}{member.userId === user?.id ? ' (you)' : ''}</span>
                          {member.isHost && <span className="wt-member__badge">{member.isPrimaryHost ? 'Host' : 'Co-host'}</span>}
                        </div>
                        {isHost && !member.isHost && member.userId !== user?.id && (
                          <button type="button" className="wt-member__kick" disabled={kickingId === member.userId} onClick={() => void handleKickMember(member)}>{kickingId === member.userId ? 'Removing…' : 'Remove'}</button>
                        )}
                        {isPrimaryHost && !member.isPrimaryHost && member.userId !== user?.id && (
                          !member.isHost ? (
                            <button type="button" className="wt-member__transfer" disabled={hostBusyId === member.userId} onClick={() => void handleGrantHost(member)}>{hostBusyId === member.userId ? 'Adding…' : 'Make host'}</button>
                          ) : (
                            <>
                              <button type="button" className="wt-member__transfer" disabled={hostBusyId === member.userId} onClick={() => void handleTransferHost(member)}>Transfer</button>
                              <button type="button" className="wt-member__kick" disabled={hostBusyId === member.userId} onClick={() => void handleRevokeHost(member)}>{hostBusyId === member.userId ? 'Saving…' : 'Remove host'}</button>
                            </>
                          )
                        )}
                      </div>
                    ))}
                    <p className="meta">{isPrimaryHost ? 'Make co-hosts to share host controls, or transfer primary hosting.' : isHost ? 'You are a co-host and share host controls.' : 'Hosts manage this room.'}</p>
                  </div>
                )}

                {panelTab === 'settings' && (
                  <div className="wt-chat__panel-scroll" role="tabpanel" aria-label="Group settings">
                    <div className="wt-group-setting">
                      <label htmlFor="wt-group-title">Room name</label>
                      <input
                        id="wt-group-title"
                        className="wt-input"
                        value={titleDraft}
                        disabled={!isHost}
                        onChange={(e) => setTitleDraft(e.target.value)}
                        maxLength={80}
                      />
                      {isHost && (
                        <Button size="sm" variant="outline" onClick={() => void saveGroupTitle()} disabled={!titleDraft.trim() || titleDraft.trim() === activeRoom.title}>
                          Save name
                        </Button>
                      )}
                    </div>
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>Visibility</p>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!isHost}
                        onClick={() => void updateActiveRoom({ isPublic: !activeRoom.isPublic }, `${displayName} made the room ${!activeRoom.isPublic ? 'public' : 'private'}.`)}
                      >
                        {activeRoom.isPublic ? 'Make Private' : 'Make Public'}
                      </Button>
                    </div>
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>Turn off sync</p>
                      <Button size="sm" variant={syncOff ? 'primary' : 'outline'} onClick={togglePersonalSync}>
                        {syncOff ? 'Sync is off — turn on' : 'Turn off sync'}
                      </Button>
                    </div>
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>Sync playback</p>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={roomSyncEnabled}
                        aria-label="Sync playback"
                        disabled={!isHost}
                        className={`wt-group-switch ${roomSyncEnabled ? 'is-on' : ''}`}
                        onClick={() => void toggleGroupSync(!roomSyncEnabled)}
                      >
                        <span />
                      </button>
                    </div>
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>Bot (@bot)</p>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={botEnabled}
                        aria-label="Bot (@bot)"
                        disabled={!isHost}
                        className={`wt-group-switch ${botEnabled ? 'is-on' : ''}`}
                        onClick={() => void toggleGroupBot(!botEnabled)}
                      >
                        <span />
                      </button>
                    </div>
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>YouTube mode</p>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={youtubeMode}
                        aria-label="YouTube mode"
                        disabled={!isHost}
                        className={`wt-group-switch ${youtubeMode ? 'is-on' : ''}`}
                        onClick={() => void toggleGroupYoutube(!youtubeMode)}
                      >
                        <span />
                      </button>
                    </div>
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>Shorts mode</p>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={shortsMode}
                        aria-label="Shorts mode"
                        disabled={!isHost}
                        className={`wt-group-switch ${shortsMode ? 'is-on' : ''}`}
                        onClick={() => void toggleGroupShorts(!shortsMode)}
                      >
                        <span />
                      </button>
                    </div>
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>HLS link mode</p>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={customKind === 'hls'}
                        aria-label="HLS link mode"
                        disabled={!isHost}
                        className={`wt-group-switch ${customKind === 'hls' ? 'is-on' : ''}`}
                        onClick={() => void toggleGroupCustomKind('hls', customKind !== 'hls')}
                      >
                        <span />
                      </button>
                    </div>
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>Drive link mode</p>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={customKind === 'drive'}
                        aria-label="Drive link mode"
                        disabled={!isHost}
                        className={`wt-group-switch ${customKind === 'drive' ? 'is-on' : ''}`}
                        onClick={() => void toggleGroupCustomKind('drive', customKind !== 'drive')}
                      >
                        <span />
                      </button>
                    </div>
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>Direct file mode</p>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={customKind === 'file'}
                        aria-label="Direct file mode"
                        disabled={!isHost}
                        className={`wt-group-switch ${customKind === 'file' ? 'is-on' : ''}`}
                        onClick={() => void toggleGroupCustomKind('file', customKind !== 'file')}
                      >
                        <span />
                      </button>
                    </div>
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>TorBox mode</p>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={customKind === 'torbox'}
                        aria-label="TorBox mode"
                        disabled={!isHost}
                        className={`wt-group-switch ${customKind === 'torbox' ? 'is-on' : ''}`}
                        onClick={() => void toggleGroupCustomKind('torbox', customKind !== 'torbox')}
                      >
                        <span />
                      </button>
                    </div>
                    <div className="wt-group-setting">
                      <p>Invite</p>
                      <Button size="sm" variant="outline" onClick={() => void handleCopyInvite()}>Copy invite link</Button>
                    </div>
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>Auto-delete room</p>
                      <select
                        className="wt-input wt-room-delete-select"
                        value={String(activeRoom.settings?.deleteAfterDays ?? '')}
                        disabled={!isPrimaryHost}
                        onChange={(e) => void scheduleRoomDeletion(e.target.value === '' ? null : Number(e.target.value))}
                        aria-label="Auto-delete room after"
                      >
                        <option value="">Never</option>
                        {[1, 3, 7, 14, 30].map((days) => (
                          <option key={days} value={days}>{days} day{days > 1 ? 's' : ''}</option>
                        ))}
                      </select>
                    </div>
                    {activeRoom.deleteAfter && (
                      <div className="wt-group-setting">
                        <p className="meta">Scheduled for deletion on {new Date(activeRoom.deleteAfter).toLocaleString()}.</p>
                      </div>
                    )}
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>Delete room</p>
                      <button
                        type="button"
                        className="wt-room-delete"
                        disabled={!isPrimaryHost || deletingRoom}
                        onClick={() => void handleDeleteRoomNow()}
                      >
                        {deletingRoom ? 'Deleting…' : confirmDeleteArm ? 'Tap again to confirm' : 'Delete now'}
                      </button>
                    </div>
                    <div className="wt-group-setting wt-group-setting--row">
                      <p>Export chat</p>
                      <div className="wt-group-setting__inline-actions">
                        <Button size="sm" variant="outline" disabled={exportingChat !== null} onClick={() => void handleExportChat('txt')}>{exportingChat === 'txt' ? 'Exporting…' : 'TXT'}</Button>
                        <Button size="sm" variant="outline" disabled={exportingChat !== null} onClick={() => void handleExportChat('json')}>{exportingChat === 'json' ? 'Exporting…' : 'JSON'}</Button>
                      </div>
                    </div>
                  </div>
                )}
              </aside>
            </div>
          </div>
        ) : (
          <div className="container-lm wt-lobby">
            <section className="wt-lobby__features" aria-label="Watch Together features">
              <h2>Watch Together</h2>
              <ul>
                <li>Watch together in rooms with anyone, via link or code.</li>
                <li>Movies/shows stay in sync for everyone — or turn sync off for yourself.</li>
                <li>Chat with emoji and @mentions while watching.</li>
                <li>Ask the @bot for suggestions — click a poster to change the movie.</li>
                <li>Also play YouTube, Shorts, TorBox, and your own links (HLS, Drive, files).</li>
              </ul>
            </section>

            {!user && <header className="wt-lobby__head">
                <Button variant="primary" size="md" to="/sign-in?redirect=%2Fwatch-together">Sign in to join</Button>
            </header>}

            {showMediaPicker && (
              <section className="wt-lobby-picker" aria-label="Choose a movie or show for your party">
                <div>
                  <p className="eyebrow">Choose the screening</p>
                  <p className="wt-lobby-picker__hint">Search for a movie or series to open a room.</p>
                </div>
                <label className="wt-party-visibility">
                  <input type="checkbox" checked={!isPartyPublic} onChange={(event) => { partyVisibilityTouchedRef.current = true; setIsPartyPublic(!event.target.checked); }} />
                  <span><strong>Make this party private</strong><small>{user ? 'Only your account can open it; it will not appear for other users.' : 'Sign in is required to host a private party.'}</small></span>
                </label>
                <input type="search" className="wt-input" placeholder="Search movies and series…" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} autoFocus />
                {searching && <span className="meta">Searching…</span>}
                {searchResults.length > 0 && <div className="wt-picker__results">
                  {searchResults.map((item) => <button key={`${item.type}-${item.id}`} type="button" className="wt-picker__item" onClick={() => void handleSelectMediaForRoom(item)}>
                    <span className="wt-picker__item-title">{item.title}</span>
                    <span className="wt-picker__item-meta">{item.type === 'tv' ? 'SERIES' : 'FILM'}{item.year ? ` · ${item.year}` : ''}</span>
                  </button>)}
                </div>}
              </section>
            )}

            <form className="wt-lobby__search" onSubmit={handleLobbySearch}>
              <input
                type="search"
                className="wt-input"
                placeholder="Search movies, series, or hosts…"
                value={lobbySearchInput}
                onChange={(e) => {
                  const value = e.target.value;
                  setLobbySearchInput(value);
                  setLobbySearchQuery(value.trim());
                  setPage(1);
                }}
              />
              {lobbySearchQuery && (
                <Button type="button" variant="outline" size="md" onClick={handleClearLobbySearch}>
                  Clear
                </Button>
              )}
            </form>

            {pagedRooms.length === 0 ? (
              <div className="wt-lobby__empty">
                <p>
                  {lobbySearchQuery
                    ? `No rooms are currently watching "${lobbySearchQuery}".`
                    : 'No active rooms right now.'}
                </p>
              </div>
            ) : (
              <div className="wt-rooms-grid">
                {pagedRooms.map((room) => (
                  <article key={room.id} className="wt-room-card">
                    <div className="wt-room-card__media">
                      {(room.backdropPath || room.posterPath) ? (
                        <img
                          src={getWebImage(room.backdropPath || room.posterPath || '', 'medium')}
                          alt={room.mediaTitle}
                          className="wt-room-card__poster"
                          loading="lazy"
                        />
                      ) : (
                        <div className="wt-room-card__placeholder" aria-hidden="true">
                          <span>{room.mediaTitle.slice(0, 1).toUpperCase()}</span>
                        </div>
                      )}
                    </div>
                    <div className="wt-room-card__body">
                      <div className="wt-room-card__badges"><span className={`wt-room-card__live ${room.playbackState === 'paused' ? 'is-paused' : ''}`}><i /> {room.playbackState === 'playing' ? 'LIVE' : 'PAUSED'}</span></div>
                      <h2 className="wt-room-card__title">{room.mediaTitle}</h2>
                      {room.mediaType === 'tv' && (
                        <p className="wt-room-card__meta">
                          <span>S{room.season} E{room.episode}</span>
                        </p>
                      )}
                      <p className="wt-room-card__host">Hosted by <strong>{room.hostName}</strong></p>
                      {(room.isPublic || room.hostUserId === user?.id || room.creatorUserId === user?.id || (room.coHosts || []).includes(user?.id || '')) ? (
                        <Button
                          variant="primary"
                          size="sm"
                          block
                          onClick={() => enterRoom(room)}
                        >
                          Join party
                        </Button>
                      ) : (
                        <Button variant="outline" size="sm" block disabled>
                          Private party
                        </Button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="wt-pagination">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="wt-pagination__info">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
