import { readStorage, writeStorage } from './storage';

export interface WatchTogetherRoom {
  id: string;
  title: string;
  hostName: string;
  isPublic: boolean;
  mediaType: 'movie' | 'tv';
  mediaId: string;
  mediaTitle: string;
  posterPath?: string;
  backdropPath?: string;
  season: number;
  episode: number;
  serverIndex: number;
  playbackState: 'playing' | 'paused';
  hostUserId?: string | null;
  creatorUserId?: string | null;
  deleteAfter?: string | null;
  coHosts?: string[];
  settings?: { sync?: boolean; bot?: boolean; youtube?: boolean; shorts?: boolean; youtubeVideoId?: string | null; youtubeTitle?: string | null; custom?: boolean; customUrl?: string | null; customTitle?: string | null; customHls?: boolean; customDrive?: boolean; customFile?: boolean; hlsUrl?: string | null; hlsTitle?: string | null; driveUrl?: string | null; driveTitle?: string | null; fileUrl?: string | null; fileTitle?: string | null; torbox?: boolean; torboxUrl?: string | null; torboxTitle?: string | null; audioVariant?: { server: 'zekrom' | 'kyurem' | 'reshiram'; variantId?: string; label?: string } | null; deleteAfterDays?: number | null };
  updatedAt: string;
  createdAt: string;
}

export interface WatchTogetherMember {
  userId: string;
  username: string;
  isHost: boolean;
  isPrimaryHost?: boolean;
  connectedAt: number | null;
}

export interface WatchTogetherPlayback {
  state: 'playing' | 'paused';
  position: number;
  rate: number;
  serverNow: number;
}

export interface BotSuggestion {
  title: string;
  year?: number;
}

export interface WatchTogetherMessage {
  id: string;
  roomId: string;
  sender: string;
  senderRole: 'host' | 'guest' | 'system' | 'bot';
  text: string;
  suggestions?: BotSuggestion[];
  timestamp: string;
}

const ROOMS_KEY = 'lm:wt:rooms';
const MESSAGES_PREFIX = 'lm:wt:messages:';
const GUEST_NAME_KEY = 'lm:wt:guest_name';
const CHANNEL_NAME = 'lm:watch-together';

type BroadcastEvent =
  | { type: 'room_updated'; room: WatchTogetherRoom }
  | { type: 'message_added'; message: WatchTogetherMessage }
  | { type: 'presence'; roomId: string; members: WatchTogetherMember[] }
  | { type: 'host_changed'; roomId: string; room: WatchTogetherRoom }
  | { type: 'playback_snapshot'; roomId: string; playback: WatchTogetherPlayback }
  | {
      type: 'playback';
      roomId: string;
      action: 'play' | 'pause' | 'seek';
      position: number;
      rate: number;
      serverNow: number;
      senderUserId?: string;
    };

function createChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  try {
    return new BroadcastChannel(CHANNEL_NAME);
  } catch {
    return null;
  }
}

export function subscribeWatchTogether(
  onEvent: (event: BroadcastEvent) => void
): () => void {
  const channel = createChannel();
  if (!channel) return () => {};
  const handler = (e: MessageEvent<BroadcastEvent>) => {
    if (e.data) onEvent(e.data);
  };
  channel.addEventListener('message', handler);
  return () => {
    channel.removeEventListener('message', handler);
    channel.close();
  };
}

function broadcast(event: BroadcastEvent): void {
  const channel = createChannel();
  if (!channel) return;
  channel.postMessage(event);
  channel.close();
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    const value = typeof crypto !== 'undefined' && crypto.getRandomValues
      ? crypto.getRandomValues(new Uint32Array(1))[0] % chars.length
      : Math.floor(Math.random() * chars.length);
    code += chars[value];
  }
  return `MV-${code}`;
}

export function getGuestNickname(): string {
  return readStorage<string>(GUEST_NAME_KEY, '');
}

export function saveGuestNickname(name: string): void {
  writeStorage(GUEST_NAME_KEY, name.trim());
}

const DEFAULT_ROOMS: WatchTogetherRoom[] = [
  {
    id: 'MV-2026',
    title: 'Late Night Screening',
    hostName: 'moovie',
    isPublic: true,
    mediaType: 'movie',
    mediaId: '550',
    mediaTitle: 'Fight Club',
    season: 1,
    episode: 1,
    serverIndex: 0,
    playbackState: 'playing',
    updatedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  },
];

export function getRooms(): WatchTogetherRoom[] {
  const rooms = readStorage<WatchTogetherRoom[] | null>(ROOMS_KEY, null);
  if (!rooms) {
    writeStorage(ROOMS_KEY, DEFAULT_ROOMS);
    return DEFAULT_ROOMS;
  }
  if (DEFAULT_ROOMS.every((fallback) => rooms.some((room) => room.id.toUpperCase() === fallback.id.toUpperCase()))) {
    return rooms;
  }
  const merged = [...rooms, ...DEFAULT_ROOMS.filter((fallback) =>
    !rooms.some((room) => room.id.toUpperCase() === fallback.id.toUpperCase())
  )];
  writeStorage(ROOMS_KEY, merged);
  return merged;
}

export function getRoomById(roomId: string): WatchTogetherRoom | null {
  const normalized = roomId.trim().toUpperCase();
  return getRooms().find((r) => r.id.toUpperCase() === normalized) || null;
}

export function saveRoom(room: WatchTogetherRoom): WatchTogetherRoom {
  const rooms = getRooms();
  const idx = rooms.findIndex((r) => r.id.toUpperCase() === room.id.toUpperCase());
  const next = { ...room, updatedAt: new Date().toISOString() };
  if (idx >= 0) {
    rooms[idx] = next;
  } else {
    rooms.unshift(next);
  }
  writeStorage(ROOMS_KEY, rooms);
  broadcast({ type: 'room_updated', room: next });
  return next;
}

export function createRoom(input: {
  title: string;
  hostName: string;
  isPublic: boolean;
  mediaType: 'movie' | 'tv';
  mediaId: string;
  mediaTitle: string;
  posterPath?: string;
  backdropPath?: string;
  season?: number;
  episode?: number;
}): WatchTogetherRoom {
  const now = new Date().toISOString();
  const room: WatchTogetherRoom = {
    id: generateRoomCode(),
    title: input.title.trim() || `${input.mediaTitle} Party`,
    hostName: input.hostName.trim() || 'Guest',
    isPublic: input.isPublic,
    mediaType: input.mediaType,
    mediaId: input.mediaId,
    mediaTitle: input.mediaTitle,
    posterPath: input.posterPath,
    backdropPath: input.backdropPath,
    season: input.season || 1,
    episode: input.episode || 1,
    serverIndex: 0,
    playbackState: 'playing',
    updatedAt: now,
    createdAt: now,
  };

  saveRoom(room);
  addRoomMessage(room.id, {
    sender: 'System',
    senderRole: 'system',
    text: `${room.hostName} opened the screening room for "${room.mediaTitle}".`,
  });
  return room;
}

export function getRoomMessages(roomId: string): WatchTogetherMessage[] {
  const key = `${MESSAGES_PREFIX}${roomId.toUpperCase()}`;
  return readStorage<WatchTogetherMessage[]>(key, []);
}

export function addRoomMessage(
  roomId: string,
  input: {
    sender: string;
    senderRole: 'host' | 'guest' | 'system';
    text: string;
  }
): WatchTogetherMessage {
  const normalizedId = roomId.toUpperCase();
  const key = `${MESSAGES_PREFIX}${normalizedId}`;
  const existing = getRoomMessages(normalizedId);
  const message: WatchTogetherMessage = {
    id: `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    roomId: normalizedId,
    sender: input.sender,
    senderRole: input.senderRole,
    text: input.text.trim(),
    timestamp: new Date().toISOString(),
  };

  const next = [...existing.slice(-199), message];
  writeStorage(key, next);
  broadcast({ type: 'message_added', message });
  return message;
}
