'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { Button } from '@/components/primitives';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { fetchMovie } from '@/lib/api/movies';
import { fetchTvShow } from '@/lib/api/tv';
import { fetchMultiSearch } from '@/lib/api/search';
import { getWebImage } from '@/lib/image';
import { buildStreamUrl, buildVidgoldEmbedUrl, buildVidmarioEmbedUrl, buildVidriftEmbedUrl } from '@/lib/stream';
import { MooviePlayer } from '@/components/player/MooviePlayer';
import { PlayerSourceControls, type EmbedPlayerProvider } from '@/components/player/PlayerSourceControls';
import { WatchTogetherAudioCall } from '@/components/watch-together/WatchTogetherAudioCall';
import {
  addRoomMessage,
  getRoomById,
  getRoomMessages,
  saveRoom,
  subscribeWatchTogether,
  type WatchTogetherMessage,
  type WatchTogetherRoom,
} from '@/lib/watchTogether';
import { apiRequest, getWsUrl } from '@/lib/apiClient';

interface PickerItem {
  id: number;
  type: 'movie' | 'tv';
  title: string;
  year: string;
  posterPath?: string;
}

const PAGE_SIZE = 20;

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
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
  const chatMessagesRef = useRef<HTMLDivElement>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [isPartyPublic, setIsPartyPublic] = useState(true);
  const [theatreMode, setTheatreMode] = useState(false);

  const [lobbySearchInput, setLobbySearchInput] = useState('');
  const [lobbySearchQuery, setLobbySearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PickerItem[]>([]);
  const [searching, setSearching] = useState(false);

  const displayName = user?.name || 'Guest';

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
      ws?.close();
    };
  }, [activeRoom?.id]);

  useEffect(() => {
    const el = chatMessagesRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, activeRoom?.id]);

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
      if (!room.isPublic) return;
      if (!user) {
        const redirect = `/watch-together?room=${room.id}`;
        router.push(`/sign-in?redirect=${encodeURIComponent(redirect)}`);
        return;
      }
      setActiveRoom(room);
      setShowMediaPicker(false);
      router.push(`/watch-together?room=${room.id}`);
      try {
        const res = await apiRequest<{ messages: WatchTogetherMessage[] }>(
          `/api/rooms/${room.id}/messages`
        );
        setMessages(res.messages);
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

  const featuredRoom = filteredRooms.find((room) => room.isPublic) || rooms.find((room) => room.isPublic) || null;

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

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom) return;
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    setChatInput('');
    const isHost = displayName.toLowerCase() === activeRoom.hostName.toLowerCase();
    try {
      const res = await apiRequest<{ message: WatchTogetherMessage }>(
        `/api/rooms/${activeRoom.id}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({
            sender: displayName,
            senderRole: isHost ? 'host' : 'guest',
            text: trimmed,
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
        text: trimmed,
      });
      setMessages(getRoomMessages(activeRoom.id));
    }
  };

  const embedUrl = useMemo(() => {
    if (!activeRoom) return '';
    if (activeRoom.serverIndex >= 2) {
      const provider = activeRoom.serverIndex === 3 ? 'vidrift' : activeRoom.serverIndex === 4 ? 'vidmario' : 'vidgold';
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
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void updateActiveRoom({ isPublic: !activeRoom.isPublic })}
                >
                  {activeRoom.isPublic ? 'Make Private' : 'Make Public'}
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

            <div className="wt-stage">
              <section className="wt-stage__player-col">
                <div className="wt-player-wrap">
                  {ambientImage && (
                    <div
                      className="wt-player-wrap__bloom"
                      style={{ backgroundImage: `url(${ambientImage})` }}
                      aria-hidden="true"
                    />
                  )}
                  <div className="wt-player-frame">
                    {activeRoom.serverIndex < 2 ? (
                      <MooviePlayer
                        key={`${activeRoom.mediaId}-${activeRoom.mediaType}-${activeRoom.season}-${activeRoom.episode}-${activeRoom.serverIndex}`}
                        title={activeRoom.mediaTitle}
                        backdropPath={activeRoom.backdropPath}
                        posterPath={activeRoom.posterPath}
                        mediaId={activeRoom.mediaId}
                        imdbId={activeRoomImdbId}
                        mediaType={activeRoom.mediaType}
                        preferredServer={activeRoom.serverIndex === 1 ? 'giratina' : 'arceus'}
                        season={activeRoom.season}
                        episode={activeRoom.episode}
                        onUnavailable={() => {
                          if (activeRoom.serverIndex >= 2) return;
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

                <div className="wt-source-controls-desktop">
                  <PlayerSourceControls
                    mode={activeRoom.serverIndex >= 2 ? 'embed' : 'direct'}
                    directServer={activeRoom.serverIndex === 1 ? 'giratina' : 'arceus'}
                    embedProvider={activeRoom.serverIndex === 3 ? 'vidrift' : activeRoom.serverIndex === 4 ? 'vidmario' : 'vidgold'}
                    onModeChange={(mode) => updateActiveRoom({ serverIndex: mode === 'direct' ? 0 : 2 })}
                    onDirectServerChange={(server) => updateActiveRoom({ serverIndex: server === 'arceus' ? 0 : 1 })}
                    onEmbedProviderChange={(provider: EmbedPlayerProvider) => updateActiveRoom({ serverIndex: provider === 'vidgold' ? 2 : provider === 'vidrift' ? 3 : 4 })}
                  />
                </div>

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

              <aside className="wt-chat" aria-label="Room chat">
                <div className="wt-source-controls-mobile">
                  <PlayerSourceControls
                    mode={activeRoom.serverIndex >= 2 ? 'embed' : 'direct'}
                    directServer={activeRoom.serverIndex === 1 ? 'giratina' : 'arceus'}
                    embedProvider={activeRoom.serverIndex === 3 ? 'vidrift' : activeRoom.serverIndex === 4 ? 'vidmario' : 'vidgold'}
                    onModeChange={(mode) => updateActiveRoom({ serverIndex: mode === 'direct' ? 0 : 2 })}
                    onDirectServerChange={(server) => updateActiveRoom({ serverIndex: server === 'arceus' ? 0 : 1 })}
                    onEmbedProviderChange={(provider: EmbedPlayerProvider) => updateActiveRoom({ serverIndex: provider === 'vidgold' ? 2 : provider === 'vidrift' ? 3 : 4 })}
                  />
                </div>
                <div className="wt-chat__header">
                  <span className="wt-chat__title">Live Chat</span>
                  <WatchTogetherAudioCall roomId={activeRoom.id} displayName={displayName} />
                </div>

                <div className="wt-chat__messages" ref={chatMessagesRef}>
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
                          className={`wt-msg ${isOwn ? 'wt-msg--own' : ''}`}
                        >
                          <div className="wt-msg__body">
                            <div className="wt-msg__meta">
                              <span className="wt-msg__sender">{msg.sender}</span>
                              {msg.senderRole === 'host' && (
                                <span className="wt-msg__host">HOST</span>
                              )}
                              <span className="wt-msg__time">{formatTime(msg.timestamp)}</span>
                            </div>
                            <p className="wt-msg__text">{msg.text}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form className="wt-chat__form" onSubmit={handleSendChat}>
                  <input
                    type="text"
                    className="wt-input"
                    placeholder="Type a message…"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    maxLength={400}
                  />
                  <Button type="submit" variant="primary" size="sm">
                    Send
                  </Button>
                </form>
              </aside>
            </div>
          </div>
        ) : (
          <div className="container-lm wt-lobby">
            <header className="wt-lobby__head">
              <div>
                <p className="eyebrow wt-lobby__eyebrow">The Moovie screening room</p>
                <h1 className="wt-lobby__title display">Watch Together</h1>
                <p className="wt-lobby__sub">Find a room, bring your friends, and watch in sync.</p>
              </div>
              {!user && (
                <Button variant="primary" size="md" to="/sign-in?redirect=%2Fwatch-together">Sign in to join</Button>
              )}
            </header>

            {showMediaPicker && (
              <section className="wt-lobby-picker" aria-label="Choose a movie or show for your party">
                <div>
                  <p className="eyebrow">Choose the screening</p>
                  <p className="wt-lobby-picker__hint">Search for a movie or series to open a room.</p>
                </div>
                <label className="wt-party-visibility">
                  <input type="checkbox" checked={!isPartyPublic} onChange={(event) => setIsPartyPublic(!event.target.checked)} />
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

            {featuredRoom && <section className="wt-featured" style={featuredRoom.backdropPath ? { backgroundImage: `linear-gradient(90deg, rgba(13,12,10,.96) 0%, rgba(13,12,10,.75) 48%, rgba(13,12,10,.4) 100%), url(${getWebImage(featuredRoom.backdropPath, 'large')})` } : undefined}>
              <div className="wt-featured__copy">
                <span className="wt-featured__badge"><span className="wt-featured__dot" /> {featuredRoom.playbackState === 'playing' ? 'LIVE SCREENING' : 'ROOM PAUSED'}</span>
                <h2>{featuredRoom.mediaTitle}</h2>
                <p>Hosted by <strong>{featuredRoom.hostName}</strong>{featuredRoom.mediaType === 'tv' ? ` · Season ${featuredRoom.season}, Episode ${featuredRoom.episode}` : ' · Movie night'}</p>
                <span className="wt-featured__room">{featuredRoom.title}</span>
              </div>
              <Button variant="primary" size="md" onClick={() => void enterRoom(featuredRoom)}>Join screening</Button>
            </section>}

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
                      {room.isPublic ? (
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
