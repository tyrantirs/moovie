import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { Readable } from 'node:stream';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import Database from 'better-sqlite3';
import express from 'express';
import jwt from 'jsonwebtoken';
import { WebSocketServer } from 'ws';
import { shieldMiddleware, shieldReport, shieldCallGuard, shieldClientIp, shieldIsBlocked } from './shield.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load deployment-only settings from server/.env without adding a runtime dependency.
try {
  const localEnv = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
  for (const line of localEnv.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || !['JWT_SECRET', 'ADMIN_CODE', 'DEPLOY_SECRET', 'CORS_ORIGINS', 'KLIPY_API_KEY', 'OPENSUBTITLES_API_KEY', 'GROQ_API_KEY', 'GROQ_MODEL', 'YOUTUBE_API_KEY', 'HOST', 'PORT', 'DB_DIR', 'SHIELD_SECRET', 'SHIELD_URL', 'SHIELD_STATE_FILE'].includes(match[1]) || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^(?:"([\s\S]*)"|'([\s\S]*)')$/, (_whole, doubleQuoted, singleQuoted) => doubleQuoted ?? singleQuoted);
  }
} catch { /* A local env file is optional. */ }
const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '127.0.0.1';
const JWT_SECRET = process.env.JWT_SECRET || '';
if (Buffer.byteLength(JWT_SECRET) < 32) {
  throw new Error('JWT_SECRET must be set to at least 32 random bytes before starting the backend.');
}
const DB_DIR = process.env.DB_DIR || path.join(__dirname, 'data');
const DB_PATH = path.join(DB_DIR, 'moovie.db');

fs.mkdirSync(DB_DIR, { recursive: true });
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// ── Schema ───────────────────────────────────────────────────────────────────
const existingUserCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
const needsUserTableMigration =
  existingUserCols.length > 0 &&
  !['id', 'username', 'pin', 'created_at'].every((col) => existingUserCols.includes(col));
const legacyUsers = needsUserTableMigration
  ? db.prepare('SELECT * FROM users').all()
  : [];
if (needsUserTableMigration) {
  db.exec('DROP TABLE users');
}

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    pin TEXT NOT NULL,
    user_code TEXT,
    created_at TEXT NOT NULL,
    pin_version INTEGER NOT NULL DEFAULT 0,
    is_moderator INTEGER NOT NULL DEFAULT 0
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_nocase ON users(username COLLATE NOCASE);

  CREATE TABLE IF NOT EXISTS user_settings (
    user_id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_watchlist (
    user_id TEXT PRIMARY KEY,
    items TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS writing_entries (
    id TEXT PRIMARY KEY,
    author_id TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    category TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_writing_entries_created ON writing_entries(created_at DESC);

  CREATE TABLE IF NOT EXISTS admin_credentials (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    code_hash TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    media_type TEXT NOT NULL,
    media_id TEXT NOT NULL,
    parent_id TEXT,
    author TEXT NOT NULL,
    author_id TEXT,
    text TEXT NOT NULL,
    episode_tag TEXT,
    likes INTEGER NOT NULL DEFAULT 0,
    reply_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_comments_media ON comments(media_type, media_id);

  CREATE TABLE IF NOT EXISTS comment_likes (
    comment_id TEXT NOT NULL,
    voter_key TEXT NOT NULL,
    PRIMARY KEY (comment_id, voter_key)
  );

  CREATE TABLE IF NOT EXISTS wt_rooms (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    host_name TEXT NOT NULL,
    is_public INTEGER NOT NULL DEFAULT 1,
    media_type TEXT NOT NULL,
    media_id TEXT NOT NULL,
    media_title TEXT NOT NULL,
    poster_path TEXT,
    backdrop_path TEXT,
    season INTEGER NOT NULL DEFAULT 1,
    episode INTEGER NOT NULL DEFAULT 1,
    server_index INTEGER NOT NULL DEFAULT 0,
    playback_state TEXT NOT NULL DEFAULT 'playing',
    updated_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS wt_messages (
    id TEXT PRIMARY KEY,
    room_id TEXT NOT NULL,
    sender TEXT NOT NULL,
    sender_role TEXT NOT NULL,
    text TEXT NOT NULL,
    timestamp TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_wt_messages_room ON wt_messages(room_id);

  CREATE TABLE IF NOT EXISTS groq_keys (
    slot INTEGER PRIMARY KEY,
    api_key TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'ready',
    cooldown_until TEXT,
    last_error TEXT,
    failures INTEGER NOT NULL DEFAULT 0,
    uses INTEGER NOT NULL DEFAULT 0,
    last_used_at TEXT,
    updated_at TEXT NOT NULL DEFAULT ''
  );
`);

// Groq key pool: 10 admin-managed slots. Seed empty slots, then migrate
// the legacy GROQ_API_KEY env value into slot 1 (only on a fresh table).
{
  const seedSlot = db.prepare('INSERT OR IGNORE INTO groq_keys (slot, api_key, status, updated_at) VALUES (?, ?, ?, ?)');
  for (let slot = 1; slot <= 10; slot += 1) seedSlot.run(slot, '', 'ready', '');
  const untouched = db.prepare("SELECT COUNT(*) AS n FROM groq_keys WHERE updated_at != ''").get().n === 0;
  const envKey = (process.env.GROQ_API_KEY || '').trim();
  if (untouched && envKey) {
    db.prepare("UPDATE groq_keys SET api_key = ?, status = 'ready', updated_at = ? WHERE slot = 1")
      .run(envKey, new Date().toISOString());
  }
}

db.exec(`
  CREATE TABLE IF NOT EXISTS wt_room_kicks (
    room_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    kicked_at TEXT NOT NULL,
    PRIMARY KEY (room_id, user_id)
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS youtube_keys (
    slot INTEGER PRIMARY KEY,
    api_key TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'ready',
    cooldown_until TEXT,
    last_error TEXT,
    failures INTEGER NOT NULL DEFAULT 0,
    uses INTEGER NOT NULL DEFAULT 0,
    last_used_at TEXT,
    updated_at TEXT NOT NULL DEFAULT ''
  );
`);

// YouTube key pool: seed slots, migrate legacy YOUTUBE_API_KEY env (fresh table only).
{
  const seedSlot = db.prepare('INSERT OR IGNORE INTO youtube_keys (slot, api_key, status, updated_at) VALUES (?, ?, ?, ?)');
  for (let slot = 1; slot <= 10; slot += 1) seedSlot.run(slot, '', 'ready', '');
  const untouched = db.prepare("SELECT COUNT(*) AS n FROM youtube_keys WHERE updated_at != ''").get().n === 0;
  const envKey = (process.env.YOUTUBE_API_KEY || '').trim();
  if (untouched && envKey) {
    db.prepare("UPDATE youtube_keys SET api_key = ?, status = 'ready', updated_at = ? WHERE slot = 1")
      .run(envKey, new Date().toISOString());
  }
}

db.exec(`
  CREATE TABLE IF NOT EXISTS wt_room_hosts (
    room_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    granted_at TEXT NOT NULL,
    PRIMARY KEY (room_id, user_id)
  );
`);

const commentColumns = db.prepare('PRAGMA table_info(comments)').all().map((column) => column.name);
if (!commentColumns.includes('reply_count')) db.exec('ALTER TABLE comments ADD COLUMN reply_count INTEGER NOT NULL DEFAULT 0');
db.exec(`
  UPDATE comments
  SET reply_count = (
    SELECT COUNT(*) FROM comments AS replies WHERE replies.parent_id = comments.id
  )
`);

// Trakt and Simkl connections were removed; discard any saved grants and pending auth states.
db.exec('DROP TABLE IF EXISTS user_integrations; DROP TABLE IF EXISTS integration_oauth_states;');

const accountColumns = db.prepare('PRAGMA table_info(users)').all().map((column) => column.name);
if (!accountColumns.includes('user_code')) db.exec('ALTER TABLE users ADD COLUMN user_code TEXT');
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_user_code ON users(user_code)');

const roomColumns = db.prepare('PRAGMA table_info(wt_rooms)').all().map((column) => column.name);
if (!roomColumns.includes('host_user_id')) {
  db.exec('ALTER TABLE wt_rooms ADD COLUMN host_user_id TEXT');
}
{ // Playback sync state + room settings (added Dec 2026)
  const cols = db.prepare('PRAGMA table_info(wt_rooms)').all().map((c) => c.name);
  if (!cols.includes('playback')) db.exec('ALTER TABLE wt_rooms ADD COLUMN playback TEXT');
  if (!cols.includes('settings')) db.exec('ALTER TABLE wt_rooms ADD COLUMN settings TEXT');
}
{ // Permanent room creator: the original host always keeps access,
  // even after hosting is transferred/promoted to someone else.
  const cols = db.prepare('PRAGMA table_info(wt_rooms)').all().map((c) => c.name);
  if (!cols.includes('creator_user_id')) db.exec('ALTER TABLE wt_rooms ADD COLUMN creator_user_id TEXT');
  db.exec('UPDATE wt_rooms SET creator_user_id = host_user_id WHERE creator_user_id IS NULL AND host_user_id IS NOT NULL');
}
{ // Scheduled room deletion (host-set auto-delete) (added Dec 2026)
  const cols = db.prepare('PRAGMA table_info(wt_rooms)').all().map((c) => c.name);
  if (!cols.includes('delete_after')) db.exec('ALTER TABLE wt_rooms ADD COLUMN delete_after TEXT');
}
{ // Bot suggestion metadata on chat messages (added Dec 2026)
  const cols = db.prepare('PRAGMA table_info(wt_messages)').all().map((c) => c.name);
  if (!cols.includes('meta')) db.exec('ALTER TABLE wt_messages ADD COLUMN meta TEXT');
}
// Preserve ownership for older private rooms where the host name matches an account.
db.exec(`
  UPDATE wt_rooms
  SET host_user_id = (SELECT id FROM users WHERE username = wt_rooms.host_name COLLATE NOCASE LIMIT 1)
  WHERE is_public = 0 AND host_user_id IS NULL
`);

const userColumns = db.prepare('PRAGMA table_info(users)').all().map((column) => column.name);
if (!userColumns.includes('is_moderator')) {
  db.exec('ALTER TABLE users ADD COLUMN is_moderator INTEGER NOT NULL DEFAULT 0');
}

// Backfill historical community chat messages for existing moderators.
db.prepare(`
  UPDATE wt_messages
  SET sender_role = 'moderator'
  WHERE room_id IN ('CHAT_GENERAL', 'CHAT_HELP')
    AND sender IN (SELECT username FROM users WHERE is_moderator = 1)
`).run();

const adminCredentials = db.prepare('SELECT code_hash FROM admin_credentials WHERE id = 1').get();
const configuredAdminCode = process.env.ADMIN_CODE || '';
if (!adminCredentials) {
  if (/^\d{6}$/.test(configuredAdminCode)) {
    const initialAdminCodeHash = await bcrypt.hash(configuredAdminCode, 12);
    db.prepare('INSERT INTO admin_credentials (id, code_hash, updated_at) VALUES (1, ?, ?)')
      .run(initialAdminCodeHash, new Date().toISOString());
  }
} else if (/^\d{6}$/.test(configuredAdminCode) && !(await bcrypt.compare(configuredAdminCode, adminCredentials.code_hash))) {
  const replacementHash = await bcrypt.hash(configuredAdminCode, 12);
  db.prepare('UPDATE admin_credentials SET code_hash = ?, updated_at = ? WHERE id = 1')
    .run(replacementHash, new Date().toISOString());
}

const currentUserCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
if (!currentUserCols.includes('pin_version')) {
  db.exec('ALTER TABLE users ADD COLUMN pin_version INTEGER NOT NULL DEFAULT 0');
}

// Rebuild users table into clean { id, username, pin, created_at } shape.
if (legacyUsers.length > 0) {
  const insertLegacy = db.prepare(
    'INSERT INTO users (id, username, pin, created_at) VALUES (?, ?, ?, ?)'
  );
  const usedNames = new Set();
  for (const row of legacyUsers) {
    const rawBase = String(
      row.username || row.name || String(row.email || '').split('@')[0] || 'user'
    ).trim() || 'user';
    const base = rawBase.replace(/[^a-zA-Z0-9._-]/g, '') || 'user';
    let candidate = base;
    let suffix = 1;
    while (usedNames.has(candidate.toLowerCase())) {
      candidate = `${base}${suffix++}`;
    }
    usedNames.add(candidate.toLowerCase());
    insertLegacy.run(
      row.id || crypto.randomUUID(),
      candidate,
      row.pin || row.pin_hash || row.password_hash || '',
      row.created_at || new Date().toISOString()
    );
  }
}

function generateUniqueUserCode() {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const code = String(crypto.randomInt(0, 10_000_000_000)).padStart(10, '0');
    if (!db.prepare('SELECT 1 FROM users WHERE user_code = ?').get(code)) return code;
  }
  throw new Error('Could not allocate a unique user code.');
}

const usersMissingCode = db.prepare('SELECT id FROM users WHERE user_code IS NULL').all();
const assignUserCode = db.prepare('UPDATE users SET user_code = ? WHERE id = ? AND user_code IS NULL');
for (const user of usersMissingCode) assignUserCode.run(generateUniqueUserCode(), user.id);

// ── Helpers ──────────────────────────────────────────────────────────────────
function signToken(user) {
  return jwt.sign({ id: user.id, name: user.name }, JWT_SECRET, {
    expiresIn: '30d',
  });
}

function getAuthUser(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(header.slice(7), JWT_SECRET);
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Admin access required.' });
  }
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    if (payload.role !== 'admin') throw new Error('Invalid role');
    req.admin = payload;
    next();
  } catch {
    res.status(401).json({ error: 'Admin session expired. Enter the code again.' });
  }
}

function parseAudioVariant(value) {
  if (!value || typeof value !== 'object') return null;
  const server = String(value.server || '');
  if (!['zekrom', 'kyurem', 'reshiram'].includes(server)) return null;
  return {
    server,
    ...(typeof value.variantId === 'string' && value.variantId ? { variantId: value.variantId.slice(0, 64) } : {}),
    ...(typeof value.label === 'string' && value.label ? { label: value.label.slice(0, 60) } : {}),
  };
}

function parseRoomSettings(raw) {
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      sync: parsed?.sync !== false,
      bot: parsed?.bot !== false,
      youtube: parsed?.youtube === true,
      shorts: parsed?.shorts === true,
      youtubeVideoId: typeof parsed?.youtubeVideoId === 'string' ? parsed.youtubeVideoId : null,
      youtubeTitle: typeof parsed?.youtubeTitle === 'string' ? parsed.youtubeTitle : null,
      custom: parsed?.custom === true,
      customUrl: typeof parsed?.customUrl === 'string' ? parsed.customUrl : null,
      customTitle: typeof parsed?.customTitle === 'string' ? parsed.customTitle : null,
      customHls: parsed?.customHls === true,
      customDrive: parsed?.customDrive === true,
      customFile: parsed?.customFile === true,
      hlsUrl: typeof parsed?.hlsUrl === 'string' ? parsed.hlsUrl : null,
      hlsTitle: typeof parsed?.hlsTitle === 'string' ? parsed.hlsTitle : null,
      driveUrl: typeof parsed?.driveUrl === 'string' ? parsed.driveUrl : null,
      driveTitle: typeof parsed?.driveTitle === 'string' ? parsed.driveTitle : null,
      fileUrl: typeof parsed?.fileUrl === 'string' ? parsed.fileUrl : null,
      fileTitle: typeof parsed?.fileTitle === 'string' ? parsed.fileTitle : null,
      torbox: parsed?.torbox === true,
      torboxUrl: typeof parsed?.torboxUrl === 'string' ? parsed.torboxUrl : null,
      torboxTitle: typeof parsed?.torboxTitle === 'string' ? parsed.torboxTitle : null,
      audioVariant: parseAudioVariant(parsed?.audioVariant),
      deleteAfterDays: Number.isInteger(Number(parsed?.deleteAfterDays)) && Number(parsed.deleteAfterDays) >= 1 && Number(parsed.deleteAfterDays) <= 365 ? Number(parsed.deleteAfterDays) : null,
    };
  } catch {
    return { sync: true, bot: true, youtube: false, shorts: false, youtubeVideoId: null, youtubeTitle: null, custom: false, customUrl: null, customTitle: null, customHls: false, customDrive: false, customFile: false, hlsUrl: null, hlsTitle: null, driveUrl: null, driveTitle: null, fileUrl: null, fileTitle: null, torbox: false, torboxUrl: null, torboxTitle: null, audioVariant: null, deleteAfterDays: null };
  }
}

function normalizeCustomUrl(raw) {
  let url;
  try {
    url = new URL(String(raw || '').trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase();
  if (host === 'drive.google.com' || host.endsWith('.drive.google.com')) {
    const id = url.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || url.searchParams.get('id');
    if (id) return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`;
  }
  if (host === 'dropbox.com' || host === 'www.dropbox.com') {
    url.searchParams.delete('dl');
    url.searchParams.set('raw', '1');
    return url.toString();
  }
  return url.toString();
}

function titleFromCustomUrl(value) {
  try {
    const url = new URL(value);
    if (url.hostname.toLowerCase().includes('drive')) return 'Google Drive video';
    const name = decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() || '');
    const cleaned = name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim();
    return (cleaned || url.hostname).slice(0, 80);
  } catch {
    return 'Custom video';
  }
}

function mapRoom(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    hostName: row.host_name,
    isPublic: Boolean(row.is_public),
    mediaType: row.media_type,
    mediaId: row.media_id,
    mediaTitle: row.media_title,
    posterPath: row.poster_path || undefined,
    backdropPath: row.backdrop_path || undefined,
    season: row.season,
    episode: row.episode,
    serverIndex: row.server_index,
    playbackState: row.playback_state,
    hostUserId: row.host_user_id || null,
    creatorUserId: row.creator_user_id || null,
    deleteAfter: row.delete_after || null,
    settings: parseRoomSettings(row.settings),
    coHosts: loadCoHostIds(row.id),
    updatedAt: row.updated_at,
    createdAt: row.created_at,
  };
}

function isUserKicked(roomId, userId) {
  if (!roomId || !userId) return false;
  return Boolean(
    db.prepare('SELECT 1 FROM wt_room_kicks WHERE room_id = ? AND user_id = ?')
      .get(String(roomId).toUpperCase(), userId),
  );
}

function loadCoHostIds(roomId) {
  if (!roomId) return [];
  try {
    return db.prepare('SELECT user_id FROM wt_room_hosts WHERE room_id = ?').all(String(roomId).toUpperCase()).map((row) => row.user_id);
  } catch {
    return [];
  }
}

function isHostOfRoom(room, userId) {
  if (!room || !userId) return false;
  if (room.host_user_id === userId || room.creator_user_id === userId) return true;
  if (!room.id) return false;
  return Boolean(
    db.prepare('SELECT 1 FROM wt_room_hosts WHERE room_id = ? AND user_id = ?')
      .get(String(room.id).toUpperCase(), userId),
  );
}

function isPrimaryHostOfRoom(room, userId) {
  return Boolean(room && userId && (room.host_user_id === userId || room.creator_user_id === userId));
}

function canAccessRoom(row, req) {
  if (!row) return false;
  if (isUserKicked(row.id, getAuthUser(req)?.id)) return false;
  return Boolean(row.is_public) || isHostOfRoom(row, getAuthUser(req)?.id);
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += chars[crypto.randomInt(chars.length)];
  }
  return `MV-${code}`;
}

// ── App & HTTP/WS Server ─────────────────────────────────────────────────────
const app = express();
app.set('trust proxy', 'loopback');
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS || 'https://moovie.fun,https://www.moovie.fun')
    .split(',').map((origin) => origin.trim()).filter(Boolean)
);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: false,
}));
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

// Per-process limits are a last line of defense; configure matching edge limits at the proxy/CDN.
const rateBuckets = new Map();
function rateLimit({ windowMs, max, scope = 'path', key = (req) => req.ip || req.socket.remoteAddress || 'unknown' }) {
  return (req, res, next) => {
    const now = Date.now();
    const bucketKey = `${scope === 'path' ? req.path : scope}:${key(req)}`;
    let bucket = rateBuckets.get(bucketKey);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      rateBuckets.set(bucketKey, bucket);
    }
    bucket.count += 1;
    res.set('RateLimit-Limit', String(max));
    res.set('RateLimit-Remaining', String(Math.max(0, max - bucket.count)));
    res.set('RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));
    if (bucket.count > max) {
      void shieldReport(req, 'api', { rateLimited: true });
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    if (rateBuckets.size > 1000) {
      for (const [key, value] of rateBuckets) if (value.resetAt <= now) rateBuckets.delete(key);
    }
    next();
  };
}
app.use(shieldMiddleware);
app.use('/api', rateLimit({ windowMs: 60_000, max: 180, scope: 'api' }));

function roomMembers(roomId) {
  const target = String(roomId).toUpperCase();
  const byUser = new Map();
  for (const client of wss.clients) {
    if (client.readyState !== 1 || client.roomId !== target || !client.userId) continue;
    if (!byUser.has(client.userId)) {
      byUser.set(client.userId, { userId: client.userId, connectedAt: client.connectedAt || null });
    }
  }
  const room = db.prepare('SELECT host_user_id, creator_user_id FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(target);
  const coHosts = new Set(loadCoHostIds(target));
  const usernameStmt = db.prepare('SELECT username FROM users WHERE id = ?');
  return [...byUser.values()]
    .map((m) => ({
      userId: m.userId,
      username: usernameStmt.get(m.userId)?.username || 'Guest',
      isHost: room?.host_user_id === m.userId || room?.creator_user_id === m.userId || coHosts.has(m.userId),
      isPrimaryHost: room?.host_user_id === m.userId || room?.creator_user_id === m.userId,
      connectedAt: m.connectedAt,
    }))
    .sort((a, b) => (a.isHost === b.isHost ? a.username.localeCompare(b.username) : a.isHost ? -1 : 1));
}

function broadcastPresence(roomId) {
  const target = String(roomId).toUpperCase();
  broadcastRoomEvent(target, { type: 'presence', roomId: target, members: roomMembers(target) });
}

function effectivePlayback(row) {
  if (!row?.playback) return null;
  try {
    const parsed = JSON.parse(row.playback);
    const now = Date.now();
    const state = parsed.state === 'paused' ? 'paused' : 'playing';
    const rate = Number.isFinite(parsed.rate) ? parsed.rate : 1;
    const base = Number.isFinite(parsed.position) ? parsed.position : 0;
    const position = state === 'playing' && parsed.updatedAt
      ? Math.max(0, base + ((now - parsed.updatedAt) / 1000) * rate)
      : Math.max(0, base);
    return { state, position, rate, serverNow: now };
  } catch {
    return null;
  }
}

function sendPlaybackSnapshot(ws, roomId) {
  const target = String(roomId).toUpperCase();
  const row = db.prepare('SELECT playback FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(target);
  const playback = effectivePlayback(row);
  if (playback && ws.readyState === 1) {
    ws.send(JSON.stringify({ type: 'playback_snapshot', roomId: target, playback }));
  }
}

function broadcastRoomEvent(roomId, payload) {
  const target = roomId.toUpperCase();
  const data = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === 1 && client.roomId === target) {
      client.send(data);
    }
  }
}

const voicePeersByRoom = new Map();
// Whoever last issued a discrete playback action (play/pause/seek)
// leads sync for the room; heartbeats from other hosts are dropped
// so a co-host's pause isn't instantly undone by the primary's
// heartbeat stream (and vice versa).
const playbackLeaderByRoom = new Map();
function broadcastVoiceEvent(roomId, payload, excludedSocket = null) {
  const room = voicePeersByRoom.get(roomId);
  if (!room) return;
  const data = JSON.stringify(payload);
  for (const peer of room.values()) {
    if (peer.ws !== excludedSocket && peer.ws.readyState === 1) peer.ws.send(data);
  }
}

const WATCH_PARTY_TTL_MS = 6 * 60 * 60 * 1000;

function hasActiveParticipants(roomId) {
  const target = roomId.toUpperCase();
  const hasVoicePeer = (voicePeersByRoom.get(target)?.size || 0) > 0;
  if (hasVoicePeer) return true;
  for (const client of wss.clients) {
    if (client.readyState === 1 && client.roomId === target) return true;
  }
  return false;
}

function deleteRoomNow(room) {
  const roomId = String(room.id).toUpperCase();
  playbackLeaderByRoom.delete(roomId);
  for (const client of wss.clients) {
    if (client.readyState === 1 && client.roomId === roomId) {
      try { client.send(JSON.stringify({ type: 'room_deleted', roomId })); } catch { /* ignore */ }
      try { client.close(4003, 'Room deleted'); } catch { /* ignore */ }
    }
  }
  db.prepare('DELETE FROM wt_messages WHERE UPPER(room_id) = ?').run(roomId);
  db.prepare('DELETE FROM wt_room_kicks WHERE room_id = ?').run(roomId);
  db.prepare('DELETE FROM wt_room_hosts WHERE room_id = ?').run(roomId);
  db.prepare('DELETE FROM wt_rooms WHERE id = ?').run(room.id);
}

function cleanupExpiredWatchParties() {
  // Scheduled deletions (host-set auto-delete) run regardless of activity.
  const due = db.prepare('SELECT * FROM wt_rooms WHERE delete_after IS NOT NULL AND delete_after <= ?').all(new Date().toISOString());
  for (const row of due) deleteRoomNow(row);
  const cutoff = new Date(Date.now() - WATCH_PARTY_TTL_MS).toISOString();
  const candidates = db.prepare(`
    SELECT r.id
    FROM wt_rooms r
    WHERE r.created_at <= ?
      AND NOT EXISTS (
        SELECT 1 FROM wt_messages m WHERE UPPER(m.room_id) = UPPER(r.id)
      )
  `).all(cutoff);
  const expired = candidates.filter((row) => !hasActiveParticipants(row.id));
  if (expired.length === 0) return 0;

  const deleteMessages = db.prepare('DELETE FROM wt_messages WHERE UPPER(room_id) = ?');
  const deleteKicks = db.prepare('DELETE FROM wt_room_kicks WHERE room_id = ?');
  const deleteHosts = db.prepare('DELETE FROM wt_room_hosts WHERE room_id = ?');
  const deleteRoom = db.prepare('DELETE FROM wt_rooms WHERE id = ?');
  const cleanup = db.transaction(() => {
    for (const row of expired) {
      deleteMessages.run(String(row.id).toUpperCase());
      deleteKicks.run(String(row.id).toUpperCase());
      deleteHosts.run(String(row.id).toUpperCase());
      deleteRoom.run(row.id);
    }
  });
  cleanup();
  return expired.length;
}

cleanupExpiredWatchParties();

function socketCanAccessRoom(ws, roomId) {
  if (!ws.userId || isUserKicked(roomId, ws.userId)) return false;
  const room = db.prepare('SELECT id, is_public, host_user_id, creator_user_id FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(roomId);
  return Boolean(room && (room.is_public || isHostOfRoom(room, ws.userId)));
}

function removeVoicePeer(ws) {
  const roomId = ws.voiceRoomId;
  const peerId = ws.voicePeerId;
  if (!roomId || !peerId) return;
  const room = voicePeersByRoom.get(roomId);
  room?.delete(peerId);
  if (room?.size === 0) voicePeersByRoom.delete(roomId);
  ws.voiceRoomId = null;
  ws.voicePeerId = null;
  broadcastVoiceEvent(roomId, { type: 'voice_peer_left', peerId });
}

// If the host disconnects while guests remain, the longest-connected
// member automatically becomes the new host. Called after a short
// grace period so a brief reconnect doesn't lose hosting.
function maybePromoteConnectedHost(roomId) {
  const target = String(roomId || '').toUpperCase();
  if (!target) return;
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(target);
  if (!room?.host_user_id) return;
  const clients = [...wss.clients].filter((client) => client.readyState === 1 && client.roomId === target && client.userId);
  if (!clients.length) return;
  if (clients.some((client) => client.userId === room.host_user_id || client.userId === room.creator_user_id)) return;
  const byUser = new Map();
  for (const client of clients) {
    if (!byUser.has(client.userId)) byUser.set(client.userId, client.connectedAt || Date.now());
  }
  const orderedMembers = [...byUser.entries()].sort((a, b) => a[1] - b[1]);
  const coHostIds = new Set(loadCoHostIds(target));
  const promotedId = orderedMembers.find(([userId]) => coHostIds.has(userId))?.[0] ?? orderedMembers[0][0];
  const promotedName = db.prepare('SELECT username FROM users WHERE id = ?').get(promotedId)?.username || 'Guest';
  db.prepare('UPDATE wt_rooms SET host_user_id = ?, host_name = ?, updated_at = ? WHERE id = ?')
    .run(promotedId, promotedName, new Date().toISOString(), room.id);
  db.prepare('DELETE FROM wt_room_hosts WHERE room_id = ? AND user_id = ?').run(target, promotedId);
  const updated = mapRoom(db.prepare('SELECT * FROM wt_rooms WHERE id = ?').get(room.id));
  broadcastRoomEvent(target, { type: 'host_changed', roomId: target, room: updated });
  const message = {
    id: `msg_${crypto.randomUUID()}`,
    roomId: target,
    sender: 'System',
    senderRole: 'system',
    text: `${promotedName} is now the host.`,
    timestamp: new Date().toISOString(),
  };
  db.prepare('INSERT INTO wt_messages (id, room_id, sender, sender_role, text, timestamp) VALUES (?, ?, ?, ?, ?, ?)')
    .run(message.id, message.roomId, message.sender, message.senderRole, message.text, message.timestamp);
  broadcastRoomEvent(target, { type: 'message_added', message });
  broadcastPresence(target);
}

wss.on('connection', (ws, req) => {
  try {
    const wsIp = shieldClientIp(req);
    const wsUa = String(req.headers['user-agent'] || '');
    if (shieldIsBlocked(wsIp) || wsUa.trim().length < 8 || /(curl|wget|python|go-http-client|okhttp|scrapy|sqlmap|headless)/i.test(wsUa)) {
      void shieldReport(req, 'ws', {});
      ws.close(1008, 'Blocked');
      return;
    }
    const url = new URL(req.url || '/ws', 'http://localhost');
    const room = url.searchParams.get('room');
    const token = url.searchParams.get('token');
    if (token) {
      try { ws.userId = jwt.verify(token, JWT_SECRET).id || null; } catch { ws.userId = null; }
    }
    if (room && !socketCanAccessRoom(ws, room)) {
      ws.close(1008, 'Room is private');
      return;
    }
    ws.roomId = room ? room.toUpperCase() : null;
    ws.connectedAt = Date.now();
    if (ws.roomId) {
      broadcastPresence(ws.roomId);
      sendPlaybackSnapshot(ws, ws.roomId);
    }
  } catch {
    ws.roomId = null;
  }
  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg?.type === 'subscribe' && msg.roomId) {
        const roomId = String(msg.roomId).toUpperCase();
        if (!socketCanAccessRoom(ws, roomId)) return;
        ws.roomId = roomId;
        broadcastPresence(roomId);
        sendPlaybackSnapshot(ws, roomId);
      } else if (msg?.type === 'playback' && msg.roomId) {
        const roomId = String(msg.roomId).trim().toUpperCase().slice(0, 64);
        if (!socketCanAccessRoom(ws, roomId)) return;
        const room = db.prepare('SELECT id, host_user_id, settings, playback_state FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(roomId);
        if (!room || !isHostOfRoom(room, ws.userId)) return;
        if (parseRoomSettings(room.settings).sync === false) return;
        const isHeartbeat = msg.heartbeat === true;
        const leader = playbackLeaderByRoom.get(roomId);
        const leaderConnected = leader && [...wss.clients].some((client) => client.readyState === 1 && client.roomId === roomId && client.userId === leader);
        if (isHeartbeat) {
          if (leader && leader !== ws.userId && leaderConnected) return;
          if (!leader || !leaderConnected) playbackLeaderByRoom.set(roomId, ws.userId);
        } else {
          playbackLeaderByRoom.set(roomId, ws.userId);
        }
        const action = msg.action === 'pause' ? 'pause' : msg.action === 'seek' ? 'seek' : 'play';
        const position = Number.isFinite(Number(msg.position)) ? Math.min(10 * 60 * 60, Math.max(0, Number(msg.position))) : 0;
        const rate = Math.min(4, Math.max(0.25, Number(msg.rate) || 1));
        const state = action === 'pause' ? 'paused' : action === 'seek' ? (room.playback_state || 'playing') : 'playing';
        const serverNow = Date.now();
        db.prepare('UPDATE wt_rooms SET playback = ?, playback_state = ?, updated_at = ? WHERE UPPER(id) = UPPER(?)')
          .run(JSON.stringify({ state, position, rate, updatedAt: serverNow }), state, new Date(serverNow).toISOString(), roomId);
        broadcastRoomEvent(roomId, { type: 'playback', roomId, action, position, rate, serverNow, senderUserId: ws.userId, heartbeat: msg.heartbeat === true });
      } else if (msg?.type === 'voice_join' && msg.roomId && msg.peerId) {
        removeVoicePeer(ws);
        const roomId = String(msg.roomId).trim().toUpperCase().slice(0, 64);
        const peerId = String(msg.peerId).trim().slice(0, 120);
        if (!roomId || !peerId || !socketCanAccessRoom(ws, roomId)) return;
        ws.roomId = roomId;
        ws.voiceRoomId = roomId;
        ws.voicePeerId = peerId;
        let room = voicePeersByRoom.get(roomId);
        if (!room) {
          room = new Map();
          voicePeersByRoom.set(roomId, room);
        }
        const peers = [...room.values()].map(({ peerId: id, displayName }) => ({ peerId: id, displayName }));
        ws.send(JSON.stringify({ type: 'voice_peers', peers }));
        room.set(peerId, { ws, peerId, displayName: String(msg.displayName || 'Guest').slice(0, 60) });
        broadcastVoiceEvent(roomId, { type: 'voice_peer_joined', peerId, displayName: String(msg.displayName || 'Guest').slice(0, 60) }, ws);
      } else if (msg?.type === 'voice_leave') {
        removeVoicePeer(ws);
      }
    } catch {
      // ignore malformed messages
    }
  });
  ws.on('close', () => {
    removeVoicePeer(ws);
    const closedRoomId = ws.roomId;
    if (closedRoomId) {
      setTimeout(() => broadcastPresence(closedRoomId), 0);
      const timer = setTimeout(() => maybePromoteConnectedHost(closedRoomId), 3000);
      timer.unref?.();
    }
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'moovie-backend' });
});

app.post('/api/admin/access', rateLimit({ windowMs: 5 * 60_000, max: 8 }), async (req, res) => {
  const code = String(req.body?.code ?? '');
  const row = db.prepare('SELECT code_hash FROM admin_credentials WHERE id = 1').get();
  const valid = /^\d{6}$/.test(code) && row ? await bcrypt.compare(code, row.code_hash) : false;
  if (!valid) {
    void shieldReport(req, 'auth', { authFail: true, adminFail: true });
    return res.status(401).json({ error: 'That code is not correct.' });
  }
  void shieldReport(req, 'admin-unlock', {});
  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token });
});

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const stats = {
    users: db.prepare('SELECT COUNT(*) AS count FROM users').get().count,
    comments: db.prepare('SELECT COUNT(*) AS count FROM comments').get().count,
    watchTogetherRooms: db.prepare('SELECT COUNT(*) AS count FROM wt_rooms').get().count,
  };
  const latestUsers = db.prepare(
    'SELECT username, created_at FROM users ORDER BY created_at DESC LIMIT 8'
  ).all().map((user) => ({ name: user.username, createdAt: user.created_at }));
  res.json({ stats, latestUsers });
});

app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const users = db.prepare(
    'SELECT id, username, created_at, is_moderator FROM users ORDER BY username COLLATE NOCASE'
  ).all().map((user) => ({
    id: user.id,
    name: user.username,
    createdAt: user.created_at,
    isModerator: Boolean(user.is_moderator),
  }));
  res.json({ users });
});

app.put('/api/admin/users/:id/moderator', requireAdmin, (req, res) => {
  if (typeof req.body?.enabled !== 'boolean') {
    return res.status(400).json({ error: 'Choose whether moderator access should be enabled.' });
  }
  const result = db.prepare('UPDATE users SET is_moderator = ? WHERE id = ?')
    .run(req.body.enabled ? 1 : 0, req.params.id);
  if (!result.changes) return res.status(404).json({ error: 'Member not found.' });
  const user = db.prepare('SELECT id, username, created_at, is_moderator FROM users WHERE id = ?')
    .get(req.params.id);
  if (req.body.enabled) {
    db.prepare(`
      UPDATE wt_messages
      SET sender_role = 'moderator'
      WHERE sender = ? AND room_id IN ('CHAT_GENERAL', 'CHAT_HELP')
    `).run(user.username);
  }
  res.json({
    user: {
      id: user.id,
      name: user.username,
      createdAt: user.created_at,
      isModerator: Boolean(user.is_moderator),
    },
  });
});

// ── Moovie Shield admin (proxies to the guard daemon) ───────────────────────

app.get('/api/admin/groq-keys', requireAdmin, (_req, res) => {
  res.json({ keys: loadGroqKeyRows().map(publicGroqSlot), model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b' });
});

app.put('/api/admin/groq-keys/:slot', requireAdmin, (req, res) => {
  const slot = Number(req.params.slot);
  if (!Number.isInteger(slot) || slot < 1 || slot > GROQ_SLOT_COUNT) return res.status(400).json({ error: 'Slot must be between 1 and 10.' });
  const apiKey = String(req.body?.apiKey || '').trim();
  if (!apiKey || /\s/.test(apiKey) || apiKey.length < 10 || apiKey.length > 200) {
    return res.status(400).json({ error: 'Paste a valid Groq API key.' });
  }
  db.prepare("UPDATE groq_keys SET api_key = ?, status = 'ready', cooldown_until = NULL, last_error = NULL, failures = 0, updated_at = ? WHERE slot = ?")
    .run(apiKey, new Date().toISOString(), slot);
  const row = db.prepare('SELECT * FROM groq_keys WHERE slot = ?').get(slot);
  res.json({ key: publicGroqSlot(row) });
});

app.delete('/api/admin/groq-keys/:slot', requireAdmin, (req, res) => {
  const slot = Number(req.params.slot);
  if (!Number.isInteger(slot) || slot < 1 || slot > GROQ_SLOT_COUNT) return res.status(400).json({ error: 'Slot must be between 1 and 10.' });
  db.prepare("UPDATE groq_keys SET api_key = '', status = 'ready', cooldown_until = NULL, last_error = NULL, failures = 0, updated_at = ? WHERE slot = ?")
    .run(new Date().toISOString(), slot);
  res.json({ keys: loadGroqKeyRows().map(publicGroqSlot) });
});

app.post('/api/admin/groq-keys/:slot/test', requireAdmin, async (req, res) => {
  const slot = Number(req.params.slot);
  if (!Number.isInteger(slot) || slot < 1 || slot > GROQ_SLOT_COUNT) return res.status(400).json({ error: 'Slot must be between 1 and 10.' });
  const row = db.prepare('SELECT * FROM groq_keys WHERE slot = ?').get(slot);
  if (!row?.api_key) return res.status(400).json({ error: 'That slot has no key yet.' });
  let response;
  try {
    response = await groqChatWithKey(row.api_key, [{ role: 'user', content: 'Reply with exactly: OK' }], 8);
  } catch {
    return res.status(502).json({ error: 'Could not reach Groq.' });
  }
  if (response.ok) {
    markGroqKeySuccess(slot);
    const updated = db.prepare('SELECT * FROM groq_keys WHERE slot = ?').get(slot);
    return res.json({ ok: true, key: publicGroqSlot(updated) });
  }
  const bodyText = await response.text().catch(() => '');
  const detail = groqErrorDetail(bodyText);
  if (response.status === 429) {
    markGroqKeyCooldown(slot, new Date(Date.now() + parseGroqResetMs(response.headers, bodyText)).toISOString(), detail ? `Rate limited: ${detail}` : 'Rate limited (429)');
  } else if (response.status === 401 || response.status === 403) {
    markGroqKeyInvalid(slot, detail ? `Rejected (${response.status}): ${detail}` : `Rejected (${response.status})`);
  }
  const updated = db.prepare('SELECT * FROM groq_keys WHERE slot = ?').get(slot);
  return res.status(502).json({ ok: false, key: publicGroqSlot(updated), error: detail || `Groq returned ${response.status}` });
});


app.get('/api/admin/youtube-keys', requireAdmin, (_req, res) => {
  res.json({ keys: loadYoutubeKeyRows().map(publicYoutubeSlot) });
});

app.put('/api/admin/youtube-keys/:slot', requireAdmin, (req, res) => {
  const slot = Number(req.params.slot);
  if (!Number.isInteger(slot) || slot < 1 || slot > YOUTUBE_SLOT_COUNT) return res.status(400).json({ error: 'Slot must be between 1 and 10.' });
  const apiKey = String(req.body?.apiKey || '').trim();
  if (!apiKey || /\s/.test(apiKey) || apiKey.length < 10 || apiKey.length > 200) {
    return res.status(400).json({ error: 'Paste a valid YouTube API key.' });
  }
  db.prepare("UPDATE youtube_keys SET api_key = ?, status = 'ready', cooldown_until = NULL, last_error = NULL, failures = 0, updated_at = ? WHERE slot = ?")
    .run(apiKey, new Date().toISOString(), slot);
  const row = db.prepare('SELECT * FROM youtube_keys WHERE slot = ?').get(slot);
  res.json({ key: publicYoutubeSlot(row) });
});

app.delete('/api/admin/youtube-keys/:slot', requireAdmin, (req, res) => {
  const slot = Number(req.params.slot);
  if (!Number.isInteger(slot) || slot < 1 || slot > YOUTUBE_SLOT_COUNT) return res.status(400).json({ error: 'Slot must be between 1 and 10.' });
  db.prepare("UPDATE youtube_keys SET api_key = '', status = 'ready', cooldown_until = NULL, last_error = NULL, failures = 0, updated_at = ? WHERE slot = ?")
    .run(new Date().toISOString(), slot);
  res.json({ keys: loadYoutubeKeyRows().map(publicYoutubeSlot) });
});

app.post('/api/admin/youtube-keys/:slot/test', requireAdmin, async (req, res) => {
  const slot = Number(req.params.slot);
  if (!Number.isInteger(slot) || slot < 1 || slot > YOUTUBE_SLOT_COUNT) return res.status(400).json({ error: 'Slot must be between 1 and 10.' });
  const row = db.prepare('SELECT * FROM youtube_keys WHERE slot = ?').get(slot);
  if (!row?.api_key) return res.status(400).json({ error: 'That slot has no key yet.' });
  let response;
  try {
    response = await fetchYouTubeSearch(row.api_key, 'lofi', 1);
  } catch {
    return res.status(502).json({ error: 'Could not reach YouTube.' });
  }
  if (response.ok) {
    markYoutubeKeySuccess(slot);
    const updated = db.prepare('SELECT * FROM youtube_keys WHERE slot = ?').get(slot);
    return res.json({ ok: true, key: publicYoutubeSlot(updated) });
  }
  const payload = await response.json().catch(() => null);
  const reason = String(payload?.error?.errors?.[0]?.reason || '');
  const message = String(payload?.error?.message || '');
  if (response.status === 403 && /quota|dailyLimit|limitExceeded/i.test(`${reason} ${message}`)) {
    markYoutubeKeyCooldown(slot, nextPacificMidnightIso(), message ? `Quota exceeded: ${message.slice(0, 120)}` : 'Quota exceeded until reset');
  } else if (response.status === 429) {
    markYoutubeKeyCooldown(slot, new Date(Date.now() + 3600000).toISOString(), message ? `Rate limited: ${message.slice(0, 120)}` : 'Rate limited (429)');
  } else if (response.status === 400 || response.status === 401 || response.status === 403) {
    markYoutubeKeyInvalid(slot, message ? `Rejected (${response.status}): ${message.slice(0, 120)}` : `Rejected (${response.status})`);
  }
  const updated = db.prepare('SELECT * FROM youtube_keys WHERE slot = ?').get(slot);
  return res.status(502).json({ ok: false, key: publicYoutubeSlot(updated), error: message || `YouTube returned ${response.status}` });
});

app.get('/api/admin/shield/blocked', requireAdmin, async (_req, res) => {
  try { res.json(await shieldCallGuard('GET', '/admin/blocked')); }
  catch (err) { res.status(502).json({ error: err.message || 'Shield unavailable.' }); }
});

app.get('/api/admin/shield/events', requireAdmin, async (req, res) => {
  try {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 50)));
    res.json(await shieldCallGuard('GET', `/admin/events?limit=${limit}`));
  } catch (err) { res.status(502).json({ error: err.message || 'Shield unavailable.' }); }
});

app.post('/api/admin/shield/block', requireAdmin, async (req, res) => {
  try {
    const data = await shieldCallGuard('POST', '/admin/block', {
      ip: String(req.body?.ip || ''),
      scope: req.body?.scope === 'api' ? 'api' : 'site',
      durationHours: req.body?.durationHours,
      reason: String(req.body?.reason || 'manual-block').slice(0, 120),
    });
    res.json(data);
  } catch (err) { res.status(400).json({ error: err.message || 'Could not block.' }); }
});

app.post('/api/admin/shield/unblock', requireAdmin, async (req, res) => {
  try { res.json(await shieldCallGuard('POST', '/admin/unblock', { ip: String(req.body?.ip || '') })); }
  catch (err) { res.status(400).json({ error: err.message || 'Could not unblock.' }); }
});

app.post('/api/admin/shield/whitelist', requireAdmin, async (req, res) => {
  try {
    res.json(await shieldCallGuard('POST', '/admin/whitelist', {
      ip: String(req.body?.ip || ''),
      enabled: req.body?.enabled !== false,
      note: String(req.body?.note || '').slice(0, 120),
    }));
  } catch (err) { res.status(400).json({ error: err.message || 'Could not update whitelist.' }); }
});

// ── GitHub Auto-Deploy Webhook ───────────────────────────────────────────────
let deployRunning = false;

app.post('/api/deploy', (req, res) => {
  const secret = process.env.DEPLOY_SECRET || '';
  if (!secret || Buffer.byteLength(secret) < 32) {
    return res.status(503).json({ error: 'Signed deploy webhooks are not configured.' });
  }
  {
    const sig = req.headers['x-hub-signature-256'];
    const expected =
      'sha256=' +
      crypto
        .createHmac('sha256', secret)
        .update(req.rawBody || JSON.stringify(req.body || {}))
        .digest('hex');
    if (
      typeof sig !== 'string' ||
      sig.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
    ) {
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }
  }

  const ref = req.body?.ref;
  if (ref && ref !== 'refs/heads/main') {
    return res.json({ ok: true, skipped: true, reason: `Ignored ref ${ref}` });
  }

  if (deployRunning) {
    return res.status(202).json({ ok: true, alreadyRunning: true });
  }

  deployRunning = true;
  const deployScript = path.resolve(__dirname, '..', 'deploy.sh');
  const child = spawn('bash', [deployScript], {
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
  child.on('exit', () => {
    deployRunning = false;
  });
  setTimeout(() => {
    deployRunning = false;
  }, 5 * 60 * 1000);

  res.status(202).json({ ok: true, deploying: true });
});

// ── Auth Routes ──────────────────────────────────────────────────────────────
app.post('/api/auth/signup', rateLimit({ windowMs: 60 * 60_000, max: 5 }), async (req, res) => {
  const username = String(req.body?.username ?? req.body?.name ?? '').trim();
  const pin = String(req.body?.pin ?? '').trim();

  if (!/^\d{4}$/.test(pin)) {
    return res.status(400).json({ error: 'Choose a 4-digit PIN.' });
  }
  if (username.length < 2 || username.length > 24) {
    return res.status(400).json({ error: 'Username must be 2–24 characters.' });
  }
  if (!/^[a-z]+$/.test(username)) {
    return res
      .status(400)
      .json({ error: 'Username must contain lowercase letters only.' });
  }

  const exists = db
    .prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE')
    .get(username);
  if (exists) {
    return res.status(409).json({ error: 'That username is already taken.' });
  }

  const pinHash = await bcrypt.hash(pin, 10);
  const userCode = generateUniqueUserCode();
  const user = {
    id: crypto.randomUUID(),
    name: username,
    createdAt: new Date().toISOString(),
  };

  db.prepare('INSERT INTO users (id, username, pin, user_code, created_at, pin_version) VALUES (?, ?, ?, ?, ?, 1)').run(
    user.id,
    user.name,
    pinHash,
    userCode,
    user.createdAt
  );

  const token = signToken(user);
  res.status(201).json({ user: { ...user, requiresPinReset: false }, token });
});

app.post('/api/auth/signin', rateLimit({ windowMs: 15 * 60_000, max: 10 }), async (req, res) => {
  const username = String(req.body?.username ?? req.body?.name ?? '')
    .trim()
    .toLowerCase();
  const pin = String(req.body?.pin ?? '').trim();
  if (!username || !/^\d{4}$/.test(pin)) {
    return res.status(400).json({ error: 'Enter your username and 4-digit PIN.' });
  }

  const row = db.prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE').get(username);
  if (!row || !row.pin) {
    void shieldReport(req, 'auth', { authFail: true });
    return res.status(401).json({ error: 'Invalid username or PIN.' });
  }

  const ok = await bcrypt.compare(pin, row.pin);
  if (!ok) {
    void shieldReport(req, 'auth', { authFail: true });
    return res.status(401).json({ error: 'Invalid username or PIN.' });
  }

  const user = {
    id: row.id,
    name: row.username,
    createdAt: row.created_at,
    requiresPinReset: Number(row.pin_version || 0) < 1,
  };
  const token = signToken(user);
  res.json({ user, token });
});

app.post('/api/auth/pin', requireAuth, rateLimit({ windowMs: 15 * 60_000, max: 10 }), async (req, res) => {
  const pin = String(req.body?.pin ?? '').trim();
  if (!/^\d{4}$/.test(pin)) {
    return res.status(400).json({ error: 'Choose a 4-digit PIN.' });
  }
  const pinHash = await bcrypt.hash(pin, 10);
  db.prepare('UPDATE users SET pin = ?, pin_version = 1 WHERE id = ?').run(pinHash, req.user.id);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const row = db.prepare('SELECT id, username, created_at, pin_version FROM users WHERE id = ?').get(req.user.id);
  if (!row) return res.status(404).json({ error: 'User not found.' });
  res.json({ user: {
    id: row.id,
    name: row.username,
    createdAt: row.created_at,
    requiresPinReset: Number(row.pin_version || 0) < 1,
  } });
});

// ── Personal writing board ──────────────────────────────────────────────────
app.get('/api/writing', (_req, res) => {
  const entries = db.prepare(`
    SELECT id, title, body, category, created_at AS date
    FROM writing_entries ORDER BY created_at DESC
  `).all();
  res.json({ entries });
});

app.post('/api/writing', requireAuth, (req, res) => {
  const title = String(req.body?.title ?? '').trim();
  const body = String(req.body?.body ?? '').trim();
  const category = String(req.body?.category ?? '').trim();
  if (!title || title.length > 120) return res.status(400).json({ error: 'Title must be 1–120 characters.' });
  if (!body || body.length > 20000) return res.status(400).json({ error: 'Entry must be 1–20,000 characters.' });
  if (!['Stories', 'Journal', 'Notes'].includes(category)) return res.status(400).json({ error: 'Choose a valid entry category.' });
  const entry = { id: crypto.randomUUID(), title, body, category, date: new Date().toISOString() };
  db.prepare(`
    INSERT INTO writing_entries (id, author_id, title, body, category, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(entry.id, req.user.id, entry.title, entry.body, entry.category, entry.date);
  res.status(201).json({ entry });
});

// ── Settings Routes ──────────────────────────────────────────────────────────
app.get('/api/settings', requireAuth, (req, res) => {
  const row = db.prepare('SELECT data FROM user_settings WHERE user_id = ?').get(req.user.id);
  res.json({ settings: row ? JSON.parse(row.data) : null });
});

app.put('/api/settings', requireAuth, (req, res) => {
  const settings = req.body?.settings;
  if (!settings || typeof settings !== 'object') {
    return res.status(400).json({ error: 'Invalid settings payload.' });
  }
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO user_settings (user_id, data, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at
  `).run(req.user.id, JSON.stringify(settings), now);
  res.json({ ok: true });
});

// ── Watchlist Routes ─────────────────────────────────────────────────────────
app.get('/api/watchlist', requireAuth, (req, res) => {
  const row = db.prepare('SELECT items FROM user_watchlist WHERE user_id = ?').get(req.user.id);
  res.json({ items: row ? JSON.parse(row.items) : [] });
});

app.put('/api/watchlist', requireAuth, (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO user_watchlist (user_id, items, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET items = excluded.items, updated_at = excluded.updated_at
  `).run(req.user.id, JSON.stringify(items), now);
  res.json({ ok: true });
});

// ── Comments Routes ──────────────────────────────────────────────────────────
function getVoterKey(req) {
  const user = getAuthUser(req);
  if (user) return `u:${user.id}`;
  const clientKey = req.headers['x-client-id'];
  if (typeof clientKey === 'string' && clientKey.trim()) return `c:${clientKey.trim()}`;
  return `ip:${req.ip || 'anon'}`;
}

function listCommentsForMedia(mediaType, mediaId, voterKey) {
  const rows = db
    .prepare('SELECT * FROM comments WHERE media_type = ? AND media_id = ? ORDER BY created_at DESC')
    .all(mediaType, String(mediaId));
  const likedRows = db
    .prepare('SELECT comment_id FROM comment_likes WHERE voter_key = ?')
    .all(voterKey);
  const likedSet = new Set(likedRows.map((r) => r.comment_id));

  return rows.map((r) => ({
    id: r.id,
    parentId: r.parent_id || undefined,
    author: r.author,
    authorId: r.author_id || undefined,
    text: r.text,
    episodeTag: r.episode_tag || undefined,
    likes: r.likes,
    replyCount: r.reply_count,
    likedByMe: likedSet.has(r.id),
    createdAt: r.created_at,
  }));
}

app.get('/api/comments/:type/:id', (req, res) => {
  const { type, id } = req.params;
  if (type !== 'movie' && type !== 'tv') return res.status(400).json({ error: 'Invalid media type.' });
  res.json({ comments: listCommentsForMedia(type, id, getVoterKey(req)) });
});

app.post('/api/comments/:type/:id', requireAuth, rateLimit({ windowMs: 60_000, max: 10 }), (req, res) => {
  const { type, id } = req.params;
  if (type !== 'movie' && type !== 'tv') return res.status(400).json({ error: 'Invalid media type.' });
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Comment text is required.' });

  const author = req.user.name;
  const authorId = req.user.id;
  const parentId = req.body?.parentId ? String(req.body.parentId) : null;
  const episodeTag = req.body?.episodeTag ? String(req.body.episodeTag) : null;
  const commentId = `cmt_${crypto.randomUUID()}`;

  if (parentId && !db.prepare('SELECT id FROM comments WHERE id = ? AND media_type = ? AND media_id = ?').get(parentId, type, String(id))) {
    return res.status(404).json({ error: 'Reply target not found for this title.' });
  }

  const createComment = db.transaction(() => {
    db.prepare(`
      INSERT INTO comments (id, media_type, media_id, parent_id, author, author_id, text, episode_tag, likes, reply_count, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
    `).run(commentId, type, String(id), parentId, author, authorId, text.slice(0, 800), episodeTag, new Date().toISOString());
    if (parentId) db.prepare('UPDATE comments SET reply_count = reply_count + 1 WHERE id = ?').run(parentId);
  });
  createComment();

  res.status(201).json({ comments: listCommentsForMedia(type, id, getVoterKey(req)) });
});

app.post('/api/comments/:type/:id/:commentId/like', (req, res) => {
  const { type, id, commentId } = req.params;
  if (type !== 'movie' && type !== 'tv') return res.status(400).json({ error: 'Invalid media type.' });
  const voterKey = getVoterKey(req);

  const toggleLike = db.transaction(() => {
    const existing = db.prepare('SELECT 1 FROM comment_likes WHERE comment_id = ? AND voter_key = ?').get(commentId, voterKey);
    if (existing) {
      db.prepare('DELETE FROM comment_likes WHERE comment_id = ? AND voter_key = ?').run(commentId, voterKey);
      db.prepare('UPDATE comments SET likes = MAX(0, likes - 1) WHERE id = ?').run(commentId);
    } else {
      db.prepare('INSERT INTO comment_likes (comment_id, voter_key) VALUES (?, ?)').run(commentId, voterKey);
      db.prepare('UPDATE comments SET likes = likes + 1 WHERE id = ?').run(commentId);
    }
  });
  toggleLike();

  res.json({ comments: listCommentsForMedia(type, id, voterKey) });
});

app.delete('/api/comments/:type/:id/:commentId', requireAuth, (req, res) => {
  const { type, id, commentId } = req.params;
  const actor = db.prepare('SELECT username, is_moderator FROM users WHERE id = ?').get(req.user.id);
  if (!actor) return res.status(401).json({ error: 'Account not found.' });
  const target = db.prepare('SELECT author_id, parent_id FROM comments WHERE id = ? AND media_type = ? AND media_id = ?')
    .get(commentId, type, String(id));
  if (!target) return res.status(404).json({ error: 'Comment not found.' });
  if (!actor.is_moderator && target.author_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own comments.' });
  }
  const all = db
    .prepare('SELECT id, parent_id FROM comments WHERE media_type = ? AND media_id = ?')
    .all(type, String(id));
  const toDelete = new Set([commentId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const row of all) {
      if (row.parent_id && toDelete.has(row.parent_id) && !toDelete.has(row.id)) {
        toDelete.add(row.id);
        changed = true;
      }
    }
  }
  const deleteThread = db.transaction(() => {
    if (target.parent_id) db.prepare('UPDATE comments SET reply_count = MAX(0, reply_count - 1) WHERE id = ?').run(target.parent_id);
    const delLikes = db.prepare('DELETE FROM comment_likes WHERE comment_id = ?');
    const delComment = db.prepare('DELETE FROM comments WHERE id = ?');
    for (const cid of toDelete) {
      delLikes.run(cid);
      delComment.run(cid);
    }
  });
  deleteThread();

  res.json({ comments: listCommentsForMedia(type, id, getVoterKey(req)) });
});

app.get('/api/subtitles/opensubtitles', rateLimit({ windowMs: 60_000, max: 20 }), async (req, res) => {
  const apiKey = process.env.OPENSUBTITLES_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'OpenSubtitles is not configured on this server.' });
  const tmdbId = String(req.query.tmdb_id || '');
  const type = req.query.type === 'episode' ? 'episode' : 'movie';
  const languages = String(req.query.languages || 'en').replace(/[^a-z,]/gi, '').slice(0, 40) || 'en';
  if (!/^\d{1,12}$/.test(tmdbId)) return res.status(400).json({ error: 'Invalid media id.' });
  const url = new URL('https://api.opensubtitles.com/api/v1/subtitles');
  url.searchParams.set('tmdb_id', tmdbId);
  url.searchParams.set('type', type);
  url.searchParams.set('languages', languages);
  url.searchParams.set('per_page', '50');
  if (type === 'episode') {
    const season = Number(req.query.season_number);
    const episode = Number(req.query.episode_number);
    if (!Number.isSafeInteger(season) || season < 1 || !Number.isSafeInteger(episode) || episode < 1) return res.status(400).json({ error: 'Invalid episode.' });
    url.searchParams.set('season_number', String(season));
    url.searchParams.set('episode_number', String(episode));
  }
  try {
    const response = await fetch(url, { headers: { 'Api-Key': apiKey, 'User-Agent': 'Moovie v1.0', Accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) return res.status(502).json({ error: 'OpenSubtitles search failed.' });
    const payload = await response.json();
    const results = (Array.isArray(payload?.data) ? payload.data : []).slice(0, 50).flatMap((item) => {
      const a = item?.attributes;
      const file = Array.isArray(a?.files) ? a.files[0] : null;
      if (!file || !Number.isSafeInteger(Number(file.file_id))) return [];
      return [{ fileId: Number(file.file_id), language: String(a.language || ''), release: String(a.release || file.file_name || 'Subtitle'), fileName: String(file.file_name || 'subtitle.srt'), hearingImpaired: Boolean(a.feature_details?.hearing_impaired) }];
    });
    return res.json({ results });
  } catch { return res.status(502).json({ error: 'Unable to reach OpenSubtitles.' }); }
});

app.post('/api/subtitles/opensubtitles/download', rateLimit({ windowMs: 60_000, max: 20 }), async (req, res) => {
  const apiKey = process.env.OPENSUBTITLES_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'OpenSubtitles is not configured on this server.' });
  const fileId = Number(req.body?.fileId);
  if (!Number.isSafeInteger(fileId) || fileId < 1) return res.status(400).json({ error: 'Invalid subtitle file.' });
  try {
    const response = await fetch('https://api.opensubtitles.com/api/v1/download', { method: 'POST', headers: { 'Api-Key': apiKey, 'User-Agent': 'Moovie v1.0', 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ file_id: fileId, sub_format: 'srt' }), signal: AbortSignal.timeout(12000) });
    if (!response.ok) return res.status(502).json({ error: 'OpenSubtitles could not prepare this file.' });
    const payload = await response.json();
    let downloadUrl;
    try { downloadUrl = new URL(payload?.link); } catch { return res.status(502).json({ error: 'OpenSubtitles returned an invalid download.' }); }
    if (downloadUrl.protocol !== 'https:' || !/(^|\.)opensubtitles\.com$/i.test(downloadUrl.hostname)) return res.status(502).json({ error: 'OpenSubtitles returned an untrusted download.' });
    const fileResponse = await fetch(downloadUrl, { signal: AbortSignal.timeout(15000) });
    if (!fileResponse.ok) return res.status(502).json({ error: 'Subtitle download failed.' });
    const text = await fileResponse.text();
    if (!text || text.length > 2_000_000) return res.status(502).json({ error: 'Subtitle file is empty or too large.' });
    return res.json({ text });
  } catch { return res.status(502).json({ error: 'Unable to download this subtitle.' }); }
});

app.get('/api/introdb/segments', rateLimit({ windowMs: 60_000, max: 30 }), async (req, res) => {
  const imdbId = String(req.query.imdbId || '').trim();
  const type = req.query.type === 'tv' ? 'tv' : req.query.type === 'movie' ? 'movie' : null;
  if (!/^tt\d{7,8}$/.test(imdbId) || !type) return res.status(400).json({ error: 'Invalid IntroDB media identity.' });
  const url = new URL('https://api.introdb.app/segments');
  url.searchParams.set('imdb_id', imdbId);
  if (type === 'movie') {
    url.searchParams.set('is_movie', 'true');
  } else {
    const season = Number(req.query.season);
    const episode = Number(req.query.episode);
    if (!Number.isSafeInteger(season) || season < 1 || !Number.isSafeInteger(episode) || episode < 1) return res.status(400).json({ error: 'Invalid IntroDB episode identity.' });
    url.searchParams.set('season', String(season));
    url.searchParams.set('episode', String(episode));
  }
  try {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
    if (response.status === 404) return res.json({ data: null });
    if (!response.ok) return res.status(502).json({ error: 'IntroDB is temporarily unavailable.' });
    const data = await response.json();
    res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=1800');
    return res.json({ data });
  } catch { return res.status(502).json({ error: 'Unable to reach IntroDB.' }); }
});

app.get('/api/vumeto', rateLimit({ windowMs: 60_000, max: 12 }), async (req, res) => {
  const mediaId = String(req.query.tmdbId || '');
  const type = req.query.type === 'tv' ? 'tv' : 'movie';
  const season = Math.max(1, Number(req.query.season || 1));
  const episode = Math.max(1, Number(req.query.episode || 1));
  if (!/^\d+$/.test(mediaId) || !Number.isSafeInteger(season) || !Number.isSafeInteger(episode)) {
    return res.status(400).json({ error: 'Invalid Vumeto title or episode.' });
  }

  const host = req.headers['x-forwarded-host'] || req.headers.host || 'moovie.fun';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const parentOrigin = `${proto}://${String(host).split(',')[0].trim()}`;
  const playerOrigin = 'https://player.vumeto.live';
  const embedPath = type === 'movie'
    ? `/embed/movie/${mediaId}`
    : `/embed/tv/${mediaId}/${season}/${episode}`;
  const embedUrl = new URL(embedPath, playerOrigin);
  embedUrl.searchParams.set('parentOrigin', parentOrigin);
  embedUrl.searchParams.set('autoplay', '1');
  embedUrl.searchParams.set('muted', '0');

  try {
    const page = await fetch(embedUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://vumeto.live/' },
      signal: AbortSignal.timeout(12000),
    });
    if (!page.ok) return res.status(502).json({ error: 'Vumeto player is unavailable.' });
    const html = await page.text();
    const session = html.match(/<meta name="vumeto-session" content="([^"]+)"/i)?.[1];
    if (!session) return res.status(502).json({ error: 'Vumeto did not provide a player session.' });

    const resolveUrl = new URL('/_player/resolve', playerOrigin);
    resolveUrl.searchParams.set('type', type);
    resolveUrl.searchParams.set('id', mediaId);
    resolveUrl.searchParams.set('provider', 'stream-library');
    if (type === 'tv') {
      resolveUrl.searchParams.set('season', String(season));
      resolveUrl.searchParams.set('episode', String(episode));
    }
    const resolved = await fetch(resolveUrl, {
      headers: {
        Accept: 'application/json',
        Origin: playerOrigin,
        Referer: embedUrl.toString(),
        'User-Agent': 'Mozilla/5.0',
        'X-Vumeto-Session': session,
      },
      signal: AbortSignal.timeout(35000),
    });
    if (!resolved.ok) return res.status(502).json({ error: 'Vumeto could not resolve this episode.' });
    const payload = await resolved.json();
    const source = Array.isArray(payload?.sources)
      ? payload.sources.find((item) => typeof item?.url === 'string' && item.url.startsWith('https://media.vumeto.live/') && /\.m3u8(?:\?|$)/i.test(item.url))
      : null;
    if (!source) return res.status(404).json({ error: 'Vumeto has no HLS source for this title.' });
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, streamUrl: source.url, quality: source.quality || source.label || 'auto' });
  } catch {
    return res.status(502).json({ error: 'Unable to reach Vumeto.' });
  }
});

// ── Watch Together Routes ────────────────────────────────────────────────────
const COMMUNITY_CHANNELS = new Set(['general', 'help']);
const KLIPY_MEDIA_HOSTS = new Set(['static.klipy.com', 'static1.klipy.com', 'static2.klipy.com']);

function isKlipyMediaUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && KLIPY_MEDIA_HOSTS.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function findKlipyMediaUrl(value) {
  if (typeof value === 'string') return isKlipyMediaUrl(value) ? value : null;
  if (!value || typeof value !== 'object') return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findKlipyMediaUrl(item);
      if (found) return found;
    }
    return null;
  }
  if (typeof value.url === 'string' && isKlipyMediaUrl(value.url)) return value.url;
  const preferredKeys = ['gif', 'mediumgif', 'tinygif', 'preview', 'md', 'sm', 'xs', 'nanogif', 'webp'];
  for (const key of preferredKeys) {
    if (value[key] !== undefined) {
      const found = findKlipyMediaUrl(value[key]);
      if (found) return found;
    }
  }
  for (const [key, child] of Object.entries(value)) {
    if (!preferredKeys.includes(key) && key !== 'url') {
      const found = findKlipyMediaUrl(child);
      if (found) return found;
    }
  }
  return null;
}

app.get('/api/community-chat/:channel/messages', (req, res) => {
  const channel = String(req.params.channel || '').toLowerCase();
  if (!COMMUNITY_CHANNELS.has(channel)) return res.status(404).json({ error: 'Chat channel not found.' });
  const rows = db.prepare(
    'SELECT * FROM wt_messages WHERE room_id = ? ORDER BY timestamp DESC LIMIT 100'
  ).all(`CHAT_${channel.toUpperCase()}`).reverse();
  res.json({ messages: rows.map((row) => ({
    id: row.id,
    channel,
    sender: row.sender,
    senderRole: row.sender_role === 'moderator' ? 'moderator' : 'member',
    text: row.text,
    timestamp: row.timestamp,
  })) });
});

app.post('/api/community-chat/:channel/messages', requireAuth, (req, res) => {
  const channel = String(req.params.channel || '').toLowerCase();
  if (!COMMUNITY_CHANNELS.has(channel)) return res.status(404).json({ error: 'Chat channel not found.' });
  const text = String(req.body?.text || '').trim();
  if (!text || text.length > 400) return res.status(400).json({ error: 'Message must be between 1 and 400 characters.' });
  if (text.startsWith('http') && !isKlipyMediaUrl(text)) {
    return res.status(400).json({ error: 'Only Klipy GIF links can be shared as media.' });
  }
  const member = db.prepare('SELECT username, is_moderator FROM users WHERE id = ?').get(req.user.id);
  if (!member) return res.status(401).json({ error: 'Member account not found.' });
  const senderRole = member.is_moderator ? 'moderator' : 'member';
  const message = {
    id: `msg_${crypto.randomUUID()}`,
    channel,
    roomId: `CHAT_${channel.toUpperCase()}`,
    sender: member.username,
    senderRole,
    text,
    timestamp: new Date().toISOString(),
  };
  db.prepare('INSERT INTO wt_messages (id, room_id, sender, sender_role, text, timestamp) VALUES (?, ?, ?, ?, ?, ?)')
    .run(message.id, message.roomId, message.sender, message.senderRole, message.text, message.timestamp);
  broadcastRoomEvent(message.roomId, { type: 'message_added', message });
  res.status(201).json({ message });
});



// ── YouTube key pool (admin-managed slots with quota failover) ───────
const YOUTUBE_SLOT_COUNT = 10;
let youtubeNextSlot = 1;

function loadYoutubeKeyRows() {
  return db.prepare('SELECT * FROM youtube_keys ORDER BY slot ASC').all();
}

function hasAnyYoutubeKey() {
  return loadYoutubeKeyRows().some((row) => row.api_key);
}

function youtubeSlotDisplayStatus(row) {
  if (!row.api_key) return 'empty';
  if (row.status === 'invalid') return 'invalid';
  if (row.cooldown_until && Date.parse(row.cooldown_until) > Date.now()) return 'cooldown';
  return 'ready';
}

function candidateYoutubeKeys() {
  const now = Date.now();
  return loadYoutubeKeyRows()
    .filter((row) => row.api_key && row.status !== 'invalid' && !(row.cooldown_until && Date.parse(row.cooldown_until) > now))
    .sort((a, b) => ((a.slot - youtubeNextSlot + YOUTUBE_SLOT_COUNT) % YOUTUBE_SLOT_COUNT) - ((b.slot - youtubeNextSlot + YOUTUBE_SLOT_COUNT) % YOUTUBE_SLOT_COUNT));
}

function markYoutubeKeySuccess(slot) {
  const now = new Date().toISOString();
  db.prepare("UPDATE youtube_keys SET status = 'ready', cooldown_until = NULL, last_error = NULL, failures = 0, uses = uses + 1, last_used_at = ?, updated_at = ? WHERE slot = ?")
    .run(now, now, slot);
  youtubeNextSlot = (slot % YOUTUBE_SLOT_COUNT) + 1;
}

function markYoutubeKeyCooldown(slot, untilIso, message) {
  const now = new Date().toISOString();
  db.prepare("UPDATE youtube_keys SET status = 'cooldown', cooldown_until = ?, last_error = ?, failures = failures + 1, last_used_at = ?, updated_at = ? WHERE slot = ?")
    .run(untilIso, message, now, now, slot);
}

function markYoutubeKeyInvalid(slot, message) {
  const now = new Date().toISOString();
  db.prepare("UPDATE youtube_keys SET status = 'invalid', cooldown_until = NULL, last_error = ?, failures = failures + 1, last_used_at = ?, updated_at = ? WHERE slot = ?")
    .run(message, now, now, slot);
}

// YouTube Data API quota resets at midnight Pacific Time.
function pacificOffsetMs(utcMs) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(utcMs));
  const get = (type) => Number(parts.find((part) => part.type === type)?.value);
  let hour = get('hour');
  if (hour === 24) hour = 0;
  const wallAsUtc = Date.UTC(get('year'), get('month') - 1, get('day'), hour, get('minute'), get('second'));
  return wallAsUtc - Math.floor(utcMs / 1000) * 1000;
}

function nextPacificMidnightIso(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const get = (type) => Number(parts.find((part) => part.type === type)?.value);
  const nextDay = new Date(Date.UTC(get('year'), get('month') - 1, get('day') + 1));
  const desired = Date.UTC(nextDay.getUTCFullYear(), nextDay.getUTCMonth(), nextDay.getUTCDate(), 0, 0, 0);
  let candidate = desired;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const corrected = desired - pacificOffsetMs(candidate);
    if (corrected === candidate) break;
    candidate = corrected;
  }
  return new Date(candidate).toISOString();
}

function publicYoutubeSlot(row) {
  return {
    slot: row.slot,
    hasKey: Boolean(row.api_key),
    masked: row.api_key ? `••••••••••${row.api_key.slice(-4)}` : '',
    status: youtubeSlotDisplayStatus(row),
    cooldownUntil: row.cooldown_until || null,
    lastError: row.last_error || null,
    failures: row.failures || 0,
    uses: row.uses || 0,
    lastUsedAt: row.last_used_at || null,
    updatedAt: row.updated_at || null,
  };
}

function fetchYouTubeSearch(apiKey, q, maxResults = 12, kind = 'video') {
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('type', 'video');
  url.searchParams.set('videoEmbeddable', 'true');
  if (kind === 'shorts') url.searchParams.set('videoDuration', 'short');
  url.searchParams.set('maxResults', String(maxResults));
  url.searchParams.set('q', q);
  url.searchParams.set('key', apiKey);
  return fetch(url, { signal: AbortSignal.timeout(10000) });
}

function mapYouTubeResults(payload) {
  return (payload?.items || [])
    .map((item) => ({
      videoId: item?.id?.videoId,
      title: item?.snippet?.title || '',
      channelTitle: item?.snippet?.channelTitle || '',
      thumbnail: item?.snippet?.thumbnails?.medium?.url || item?.snippet?.thumbnails?.default?.url || undefined,
      publishedAt: item?.snippet?.publishedAt || undefined,
    }))
    .filter((video) => video.videoId);
}

// Try keys in rotation order. Quota exhaustion (403 quotaExceeded)
// parks the slot until the Pacific-midnight reset; rejected keys are
// marked invalid; either way the next slot answers the search.
async function callYouTubeWithPool(q, kind = 'video') {
  const rows = candidateYoutubeKeys();
  if (!rows.length) {
    return hasAnyYoutubeKey() ? { exhausted: true } : { notConfigured: true };
  }
  let lastError = '';
  for (const row of rows) {
    let response;
    try {
      response = await fetchYouTubeSearch(row.api_key, q, 12, kind);
    } catch {
      continue;
    }
    const payload = await response.json().catch(() => null);
    if (response.ok) {
      markYoutubeKeySuccess(row.slot);
      return { results: mapYouTubeResults(payload) };
    }
    const reason = String(payload?.error?.errors?.[0]?.reason || '');
    const message = String(payload?.error?.message || '');
    lastError = message;
    if (response.status === 403 && /quota|dailyLimit|limitExceeded/i.test(`${reason} ${message}`)) {
      markYoutubeKeyCooldown(row.slot, nextPacificMidnightIso(), message ? `Quota exceeded: ${message.slice(0, 120)}` : 'Quota exceeded until reset');
      continue;
    }
    if (response.status === 429) {
      markYoutubeKeyCooldown(row.slot, new Date(Date.now() + 3600000).toISOString(), message ? `Rate limited: ${message.slice(0, 120)}` : 'Rate limited (429)');
      continue;
    }
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      markYoutubeKeyInvalid(row.slot, message ? `Rejected (${response.status}): ${message.slice(0, 120)}` : `Rejected (${response.status})`);
      continue;
    }
    if (response.status >= 500) continue;
    return { error: message || 'YouTube search failed.' };
  }
  return { exhausted: true, error: lastError };
}

// YouTube search for Watch Together YouTube mode. Keys stay server-side;
// clients only see video metadata.
// server-side (YOUTUBE_API_KEY env); clients only see video metadata.

// Custom-link playback proxy: streams a room member's pasted URL
// (direct file / HLS / Drive share) through the backend so hosts
// without CORS headers still play for everyone in the room.
// Room membership + JWT ride in the query (same pattern as WS),
// and every upstream URL passes the SSRF guard below.
const CUSTOM_PROXY_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

function isPublicIp(address) {
  const family = isIP(address);
  if (family === 4) {
    const [a, b] = address.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224
      || (a === 100 && b >= 64 && b <= 127)
      || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && (b === 0 || b === 168)) || (a === 198 && (b === 18 || b === 19)));
  }
  return family === 6 && /^[23]/i.test(address);
}

async function assertSafePublicUrl(value) {
  try {
    const url = new URL(value);
    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || (url.port && url.port !== '80' && url.port !== '443')) return null;
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return null;
    const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true });
    if (!addresses.length || addresses.some(({ address }) => !isPublicIp(address))) return null;
    return url;
  } catch {
    return null;
  }
}

async function fetchPublicRedirects(url, init) {
  let current = url;
  for (let hop = 0; hop <= 3; hop += 1) {
    const response = await fetch(current, { ...init, redirect: 'manual' });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get('location');
    if (!location || hop === 3) return response;
    const next = await assertSafePublicUrl(new URL(location, current).toString());
    if (!next) throw new Error('Unsafe upstream redirect');
    current = next;
  }
  throw new Error('Too many upstream redirects');
}

app.get('/api/custom-proxy', rateLimit({ windowMs: 60_000, max: 240 }), async (req, res) => {
  const roomId = String(req.query.room || '').toUpperCase();
  const token = String(req.query.token || '');
  let user = null;
  try {
    user = jwt.verify(token, JWT_SECRET);
  } catch {
    user = null;
  }
  if (!user?.id) return res.status(401).json({ error: 'Authentication required.' });
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(roomId);
  if (!room || isUserKicked(roomId, user.id) || (!room.is_public && !isHostOfRoom(room, user.id))) {
    return res.status(404).json({ error: 'Room not found.' });
  }
  const target = await assertSafePublicUrl(String(req.query.url || ''));
  if (!target) return res.status(400).json({ error: 'Invalid URL.' });
  try {
    const upstream = await fetchPublicRedirects(target, {
      headers: {
        'User-Agent': CUSTOM_PROXY_UA,
        Accept: '*/*',
        ...(req.headers.range ? { Range: req.headers.range } : {}),
      },
      signal: AbortSignal.timeout(20000),
    });
    const contentType = upstream.headers.get('content-type') || '';
    const looksLikePlaylist = /mpegurl/i.test(contentType) || /\.m3u8(?:$|\?)/i.test(target.pathname);
    if (upstream.ok && looksLikePlaylist) {
      const text = await upstream.text();
      const rewrite = (uri) => {
        try {
          const absolute = new URL(uri, target).toString();
          return `/api/custom-proxy?room=${roomId}&token=${encodeURIComponent(token)}&url=${encodeURIComponent(absolute)}`;
        } catch {
          return uri;
        }
      };
      const rewritten = text.split(/\r?\n/).map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return line;
        if (trimmed.startsWith('#')) {
          return line.replace(/URI="([^"]+)"/g, (_match, uri) => `URI="${rewrite(uri)}"`);
        }
        return rewrite(trimmed);
      }).join('\n');
      res.set('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
      res.set('Cache-Control', 'no-store');
      return res.status(upstream.status).send(rewritten);
    }
    res.status(upstream.status);
    for (const name of ['content-type', 'content-length', 'content-range', 'accept-ranges']) {
      const value = upstream.headers.get(name);
      if (value) res.set(name, value);
    }
    if (!upstream.headers.get('content-type')) res.set('Content-Type', 'application/octet-stream');
    if (!upstream.body) return res.end();
    Readable.fromWeb(upstream.body).on('error', () => res.destroy()).pipe(res);
    return undefined;
  } catch {
    if (!res.headersSent) return res.status(502).json({ error: 'Could not fetch that link.' });
    return undefined;
  }
});


// ── TorBox resolve (custom-link mode) ────────────────────────────────
// The member's own TorBox API key arrives with the request, is used
// only to resolve the magnet/link to a CDN stream URL, and is never
// stored. The resolved URL (valid ~3h from issuance) becomes the
// room's torboxUrl and plays back through /api/custom-proxy like
// other custom links.
const TORBOX_API_BASE = 'https://api.torbox.app/v1/api';

function torboxError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function torboxFetch(apiKey, path, init = {}) {
  const response = await fetch(`${TORBOX_API_BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${apiKey}`, ...(init.headers || {}) },
    signal: AbortSignal.timeout(15000),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    if (response.status === 401) throw torboxError(401, 'That TorBox API key was rejected — check the key and try again.');
    if (response.status === 403) throw torboxError(403, 'TorBox says this key is not allowed to do that (plan limits?).');
    const detail = payload?.detail || payload?.error?.message || payload?.error || 'TorBox request failed.';
    throw torboxError(response.status >= 400 && response.status < 500 ? response.status : 502, String(detail).slice(0, 200));
  }
  return payload;
}

function pickTorboxFile(files) {
  const list = (files || []).filter((file) => file && typeof file.name === 'string');
  if (!list.length) return null;
  const playable = list.filter((file) => /\.(mp4|webm|mov|m4v)$/i.test(file.name));
  const pool = playable.length ? playable : list;
  return pool.slice().sort((a, b) => (b.size || 0) - (a.size || 0))[0];
}

async function torboxResolve(apiKey, input, onProgress) {
  const isMagnet = input.startsWith('magnet:');
  const prefix = isMagnet ? 'torrents' : 'webdl';
  const idParam = isMagnet ? 'torrent_id' : 'web_id';
  const form = new FormData();
  if (isMagnet) {
    form.set('magnet', input);
    form.set('details', 'true');
  } else {
    form.set('link', input);
  }
  const created = await torboxFetch(apiKey, `/${prefix}/${isMagnet ? 'createtorrent' : 'createwebdownload'}`, { method: 'POST', body: form });
  const data = created?.data || {};
  const itemId = data?.torrent_id ?? data?.webdownload_id ?? data?.details?.id ?? data?.id ?? (typeof data === 'number' ? data : null);
  if (itemId == null) throw torboxError(502, 'TorBox did not return a download id.');

  let item = data?.details && typeof data.details === 'object' && !Array.isArray(data.details) ? data.details : null;
  const isReady = (candidate) => {
    if (!candidate) return false;
    const files = Array.isArray(candidate.files) ? candidate.files : [];
    if (!files.length) return false;
    const state = String(candidate.download_state || '').toLowerCase();
    return state === 'cached' || state === 'completed' || state === 'uploading' || candidate.complete === true || Number(candidate.progress || 0) >= 1;
  };

  const deadline = Date.now() + 30000;
  while (!isReady(item) && Date.now() < deadline) {
    await new Promise((resolveSleep) => setTimeout(resolveSleep, 2500));
    try {
      const itemRes = await torboxFetch(apiKey, `/${prefix}/myitem?id=${encodeURIComponent(String(itemId))}&bypass_cache=true`);
      if (itemRes?.data && typeof itemRes.data === 'object') item = itemRes.data;
    } catch {
      // keep polling with the last known item
    }
    if (isReady(item)) break;
    try {
      const listRes = await torboxFetch(apiKey, `/${prefix}/mylist?limit=20&offset=0&bypass_cache=true`);
      const list = Array.isArray(listRes?.data) ? listRes.data : [];
      const found = list.find((entry) => entry?.id === itemId);
      if (found) item = found;
    } catch {
      // keep polling
    }
    const state = String(item?.download_state || '').toLowerCase();
    const prog = state === 'cached' || state === 'completed' || state === 'uploading'
      ? 1
      : Math.min(1, Math.max(0, Number(item?.progress || 0)));
    const stateText = state === 'cached' || state === 'completed' || state === 'uploading'
      ? 'Cached on TorBox — preparing files…'
      : state === 'metadl'
        ? 'Fetching torrent metadata…'
        : state === 'downloading'
          ? 'Downloading on TorBox…'
          : 'Waiting for TorBox…';
    onProgress?.('downloading', Math.round(10 + prog * 75), `${stateText} ${Math.round(prog * 100)}%`);
  }

  const file = pickTorboxFile(item?.files);
  if (!file) return { ready: false };
  onProgress?.('picking', 92, `Selected ${file.name} — getting stream link…`);
  const dlParams = new URLSearchParams({
    token: apiKey,
    [idParam]: String(itemId),
    append_name: 'true',
  });
  if (file.id != null) dlParams.set('file_id', String(file.id));
  const dlRes = await fetch(`${TORBOX_API_BASE}/${prefix}/requestdl?${dlParams.toString()}`, { signal: AbortSignal.timeout(15000) });
  const dlPayload = await dlRes.json().catch(() => null);
  const url = typeof dlPayload?.data === 'string' ? dlPayload.data : dlPayload?.data?.url;
  if (!dlRes.ok || dlPayload?.success === false || !url) {
    const detail = dlPayload?.detail || dlPayload?.error?.message || dlPayload?.error || 'TorBox did not return a stream link.';
    throw torboxError(dlRes.status === 401 ? 401 : 502, String(detail).slice(0, 200));
  }
  return { ready: true, url, title: file.name || item?.name || 'TorBox video', fileName: file.name, fileSize: file.size || 0 };
}

const torboxJobs = new Map();

async function runTorboxJob(job) {
  const progress = (stage, percent, message) => {
    job.stage = stage;
    job.percent = percent;
    job.message = message;
    broadcastRoomEvent(job.roomId, { type: 'torbox_progress', roomId: job.roomId, jobId: job.id, stage, percent, message });
  };
  try {
    progress('adding', 5, 'Adding torrent to TorBox…');
    const resolved = await torboxResolve(job.apiKey, job.input, progress);
    if (!resolved.ready) {
      progress('error', 0, 'TorBox is still downloading that torrent — wait a bit and press Resolve again.');
      return;
    }
    const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(job.roomId);
    if (!room) {
      progress('error', 0, 'Room no longer exists.');
      return;
    }
    const merged = { ...parseRoomSettings(room.settings) };
    merged.torbox = true;
    merged.customHls = false;
    merged.customDrive = false;
    merged.customFile = false;
    merged.torboxUrl = resolved.url;
    merged.torboxTitle = resolved.title.slice(0, 200);
    db.prepare('UPDATE wt_rooms SET settings = ?, updated_at = ? WHERE id = ?')
      .run(JSON.stringify(merged), new Date().toISOString(), room.id);
    const updated = mapRoom(db.prepare('SELECT * FROM wt_rooms WHERE id = ?').get(room.id));
    broadcastRoomEvent(job.roomId, { type: 'room_updated', room: updated });
    progress('done', 100, 'Ready');
  } catch (err) {
    progress('error', 0, err.message || 'TorBox resolve failed.');
  } finally {
    job.apiKey = '';
    job.input = '';
    const cleanup = setTimeout(() => torboxJobs.delete(job.id), 60000);
    cleanup.unref?.();
  }
}

app.post('/api/rooms/:id/torbox-resolve', requireAuth, rateLimit({ windowMs: 60_000, max: 6 }), async (req, res) => {
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(req.params.id);
  if (!room || !canAccessRoom(room, req)) return res.status(404).json({ error: 'Room not found.' });
  const apiKey = String(req.body?.apiKey || '').trim();
  if (!apiKey || /\s/.test(apiKey) || apiKey.length > 200) {
    return res.status(400).json({ error: 'Paste your TorBox API key in the panel first.' });
  }
  const input = String(req.body?.magnet || req.body?.link || '').trim().slice(0, 2048);
  if (!input) return res.status(400).json({ error: 'Paste a magnet link or a direct http(s) link.' });
  if (!input.startsWith('magnet:')) {
    let parsed = null;
    try {
      parsed = new URL(input);
    } catch {
      parsed = null;
    }
    if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) {
      return res.status(400).json({ error: 'Paste a magnet link or a direct http(s) link.' });
    }
  }
  const job = {
    id: crypto.randomUUID(),
    roomId: String(room.id).toUpperCase(),
    userId: req.user.id,
    apiKey,
    input,
    stage: 'adding',
    percent: 5,
    message: 'Adding torrent to TorBox…',
    done: false,
  };
  torboxJobs.set(job.id, job);
  runTorboxJob(job).catch(() => {});
  return res.status(202).json({ jobId: job.id });
});

const ytSuggestCache = new Map();

app.get('/api/youtube/suggest', requireAuth, rateLimit({ windowMs: 60_000, max: 120 }), async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 120);
  if (q.length < 2) return res.json({ suggestions: [] });
  const cacheKey = q.toLowerCase();
  const cached = ytSuggestCache.get(cacheKey);
  if (cached && Date.now() - cached.at < 60_000) return res.json({ suggestions: cached.suggestions });
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(q)}`;
    const upstream = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36' },
      signal: AbortSignal.timeout(8000),
    });
    if (!upstream.ok) return res.status(502).json({ error: 'Suggestions unavailable.' });
    const payload = await upstream.json().catch(() => null);
    const suggestions = Array.isArray(payload?.[1])
      ? payload[1].filter((item) => typeof item === 'string').slice(0, 8)
      : [];
    if (ytSuggestCache.size > 200) ytSuggestCache.clear();
    ytSuggestCache.set(cacheKey, { at: Date.now(), suggestions });
    res.json({ suggestions });
  } catch {
    res.status(502).json({ error: 'Suggestions unavailable.' });
  }
});

app.get('/api/youtube/search', requireAuth, rateLimit({ windowMs: 60_000, max: 30 }), async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 120);
  if (!q) return res.status(400).json({ error: 'Search query required.' });
  const kind = req.query.kind === 'shorts' ? 'shorts' : 'video';
  const outcome = await callYouTubeWithPool(q, kind);
  if (outcome.results) return res.json({ results: outcome.results });
  if (outcome.notConfigured) {
    return res.status(503).json({ error: 'YouTube search is not configured yet — add a YouTube key in the admin panel.' });
  }
  if (outcome.exhausted) {
    return res.status(429).json({ error: 'All YouTube API keys are out of quota or busy right now — try again later.' });
  }
  return res.status(502).json({ error: outcome.error || 'YouTube search failed.' });
});

app.get('/api/gifs/search', rateLimit({ windowMs: 60_000, max: 30 }), async (req, res) => {
  const apiKey = process.env.KLIPY_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'GIF search is not configured.' });
  const query = String(req.query.q || '').trim().slice(0, 80);
  const endpoint = query ? 'search' : 'trending';
  const url = new URL(`https://api.klipy.com/api/v1/${encodeURIComponent(apiKey)}/gifs/${endpoint}`);
  if (query) url.searchParams.set('q', query);
  url.searchParams.set('per_page', '24');
  url.searchParams.set('customer_id', 'moovieweb');
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) return res.status(502).json({ error: 'Klipy GIF search failed.' });
    const payload = await response.json();
    if (!payload?.result) return res.status(502).json({ error: 'Klipy GIF search failed.' });
    const data = payload.data;
    const items = Array.isArray(data)
      ? data
      : [data?.items, data?.data, data?.results, payload.results].find(Array.isArray) || [];
    const gifs = items.map((item) => {
      const formats = item.media_formats || item.mediaFormats || item.files || item.file || item;
      const url =
        findKlipyMediaUrl(formats.gif) ||
        findKlipyMediaUrl(formats.mediumgif) ||
        findKlipyMediaUrl(formats.md) ||
        findKlipyMediaUrl(formats.sm) ||
        findKlipyMediaUrl(formats.tinygif) ||
        findKlipyMediaUrl(formats) ||
        findKlipyMediaUrl(item.url);
      const preview =
        findKlipyMediaUrl(formats.preview) ||
        findKlipyMediaUrl(formats.tinygif) ||
        findKlipyMediaUrl(formats.nanogif) ||
        findKlipyMediaUrl(formats.sm) ||
        findKlipyMediaUrl(formats.xs) ||
        url;
      return {
        id: String(item.id || item.slug || url || ''),
        title: String(item.title || item.content_description || 'GIF'),
        url,
        preview,
      };
    }).filter((gif) => gif.url);
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ gifs });
  } catch {
    res.status(502).json({ error: 'Klipy GIF search is unavailable.' });
  }
});

app.use('/api/rooms', (_req, _res, next) => {
  cleanupExpiredWatchParties();
  next();
});

app.get('/api/rooms', (_req, res) => {
  const rows = db.prepare('SELECT * FROM wt_rooms ORDER BY updated_at DESC').all();
  res.json({ rooms: rows.map(mapRoom) });
});

app.get('/api/rooms/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Room not found.' });
  if (!canAccessRoom(row, req)) return res.status(404).json({ error: 'Room not found.' });
  res.json({ room: mapRoom(row) });
});

app.post('/api/rooms', requireAuth, rateLimit({ windowMs: 60_000, max: 10 }), (req, res) => {
  const now = new Date().toISOString();
  const id = generateRoomCode();
  const mediaTitle = String(req.body?.mediaTitle || 'Screening');
  const title = String(req.body?.title || mediaTitle);
  const hostName = String(req.body?.hostName || 'Guest');
  const isPublic = req.body?.isPublic === false ? 0 : 1;
  const user = req.user;
  const mediaType = req.body?.mediaType === 'tv' ? 'tv' : 'movie';
  const mediaId = String(req.body?.mediaId || '550');
  const posterPath = req.body?.posterPath ? String(req.body.posterPath) : null;
  const backdropPath = req.body?.backdropPath ? String(req.body.backdropPath) : null;
  const season = Math.max(1, Number(req.body?.season || 1));
  const episode = Math.max(1, Number(req.body?.episode || 1));
  const initialSettings = JSON.stringify({
    sync: req.body?.settings?.sync !== false,
    bot: req.body?.settings?.bot !== false,
    youtube: req.body?.settings?.youtube === true,
  });

  db.prepare(`
    INSERT INTO wt_rooms (
      id, title, host_name, is_public, media_type, media_id, media_title,
      poster_path, backdrop_path, season, episode, server_index, playback_state,
      settings, updated_at, created_at, host_user_id, creator_user_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'playing', ?, ?, ?, ?, ?)
  `).run(
    id,
    title,
    hostName,
    isPublic,
    mediaType,
    mediaId,
    mediaTitle,
    posterPath,
    backdropPath,
    season,
    episode,
    initialSettings,
    now,
    now,
    user?.id || null,
    user?.id || null
  );

  const room = mapRoom(db.prepare('SELECT * FROM wt_rooms WHERE id = ?').get(id));
  broadcastRoomEvent(id, { type: 'room_updated', room });
  res.status(201).json({ room });
});

app.patch('/api/rooms/:id', requireAuth, rateLimit({ windowMs: 60_000, max: 30 }), (req, res) => {
  const existing = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Room not found.' });
  if (!canAccessRoom(existing, req)) return res.status(404).json({ error: 'Room not found.' });

  let nextSettingsRaw = existing.settings;
  if (req.body?.settings !== undefined) {
    const settingsPatch = req.body.settings || {};
    const isHostUser = isHostOfRoom(existing, req.user.id);
    const hostOnlyPresent = ['sync', 'bot', 'youtube', 'shorts', 'custom', 'customHls', 'customDrive', 'customFile', 'torbox', 'audioVariant'].some((key) => settingsPatch[key] !== undefined);
    if (!isHostUser && hostOnlyPresent) {
      return res.status(403).json({ error: 'Only the host can change group settings.' });
    }
    const merged = { ...parseRoomSettings(existing.settings) };
    if (typeof settingsPatch.sync === 'boolean') merged.sync = settingsPatch.sync;
    if (typeof settingsPatch.bot === 'boolean') merged.bot = settingsPatch.bot;
    if (typeof settingsPatch.youtube === 'boolean') merged.youtube = settingsPatch.youtube;
    if (typeof settingsPatch.shorts === 'boolean') merged.shorts = settingsPatch.shorts;
    if (typeof settingsPatch.custom === 'boolean') merged.custom = settingsPatch.custom;
    if (typeof settingsPatch.customHls === 'boolean') merged.customHls = settingsPatch.customHls;
    if (typeof settingsPatch.customDrive === 'boolean') merged.customDrive = settingsPatch.customDrive;
    if (typeof settingsPatch.customFile === 'boolean') merged.customFile = settingsPatch.customFile;
    if (typeof settingsPatch.torbox === 'boolean') merged.torbox = settingsPatch.torbox;
    if (settingsPatch.audioVariant !== undefined) merged.audioVariant = parseAudioVariant(settingsPatch.audioVariant);
    // At most one custom panel is active at a time.
    if (settingsPatch.customHls === true) { merged.customDrive = false; merged.customFile = false; merged.torbox = false; }
    if (settingsPatch.customDrive === true) { merged.customHls = false; merged.customFile = false; merged.torbox = false; }
    if (settingsPatch.customFile === true) { merged.customHls = false; merged.customDrive = false; merged.torbox = false; }
    if (settingsPatch.torbox === true) { merged.customHls = false; merged.customDrive = false; merged.customFile = false; }
    if (typeof settingsPatch.torboxUrl === 'string') {
      const rawTorbox = settingsPatch.torboxUrl.trim();
      if (!rawTorbox) {
        merged.torboxUrl = null;
        merged.torboxTitle = null;
      } else {
        const normalizedTorbox = normalizeCustomUrl(rawTorbox);
        if (!normalizedTorbox) return res.status(400).json({ error: 'Paste a valid http(s) TorBox link.' });
        merged.torboxUrl = normalizedTorbox;
        merged.torboxTitle = typeof settingsPatch.torboxTitle === 'string' && settingsPatch.torboxTitle.trim()
          ? settingsPatch.torboxTitle.trim().slice(0, 200)
          : titleFromCustomUrl(normalizedTorbox);
      }
    }
    if (typeof settingsPatch.hlsUrl === 'string') {
      const rawHls = settingsPatch.hlsUrl.trim();
      if (!rawHls) {
        merged.hlsUrl = null;
        merged.hlsTitle = null;
      } else {
        const normalizedHls = normalizeCustomUrl(rawHls);
        if (!normalizedHls || !/\.m3u8(?:\?|#|$)/i.test(normalizedHls)) {
          return res.status(400).json({ error: 'Paste an .m3u8 HLS link.' });
        }
        merged.hlsUrl = normalizedHls;
        merged.hlsTitle = typeof settingsPatch.hlsTitle === 'string' && settingsPatch.hlsTitle.trim()
          ? settingsPatch.hlsTitle.trim().slice(0, 200)
          : titleFromCustomUrl(normalizedHls);
      }
    }
    if (typeof settingsPatch.driveUrl === 'string') {
      const rawDrive = settingsPatch.driveUrl.trim();
      if (!rawDrive) {
        merged.driveUrl = null;
        merged.driveTitle = null;
      } else {
        const normalizedDrive = normalizeCustomUrl(rawDrive);
        if (!normalizedDrive || !normalizedDrive.includes('drive.usercontent.google.com')) {
          return res.status(400).json({ error: 'Paste a Google Drive share link.' });
        }
        merged.driveUrl = normalizedDrive;
        merged.driveTitle = typeof settingsPatch.driveTitle === 'string' && settingsPatch.driveTitle.trim()
          ? settingsPatch.driveTitle.trim().slice(0, 200)
          : 'Google Drive video';
      }
    }
    if (typeof settingsPatch.fileUrl === 'string') {
      const rawFile = settingsPatch.fileUrl.trim();
      if (!rawFile) {
        merged.fileUrl = null;
        merged.fileTitle = null;
      } else {
        const normalizedFile = normalizeCustomUrl(rawFile);
        if (!normalizedFile) return res.status(400).json({ error: 'Paste a valid http(s) file link.' });
        merged.fileUrl = normalizedFile;
        merged.fileTitle = typeof settingsPatch.fileTitle === 'string' && settingsPatch.fileTitle.trim()
          ? settingsPatch.fileTitle.trim().slice(0, 200)
          : titleFromCustomUrl(normalizedFile);
      }
    }
    if (typeof settingsPatch.customUrl === 'string') {
      const rawUrl = settingsPatch.customUrl.trim();
      if (!rawUrl) {
        merged.customUrl = null;
        merged.customTitle = null;
      } else {
        const normalized = normalizeCustomUrl(rawUrl);
        if (!normalized) return res.status(400).json({ error: 'Paste a valid http(s) video link.' });
        merged.customUrl = normalized;
        merged.customTitle = typeof settingsPatch.customTitle === 'string' && settingsPatch.customTitle.trim()
          ? settingsPatch.customTitle.trim().slice(0, 200)
          : titleFromCustomUrl(normalized);
      }
    } else if (typeof settingsPatch.customTitle === 'string') {
      merged.customTitle = settingsPatch.customTitle.trim().slice(0, 200) || null;
    }
    if (typeof settingsPatch.youtubeVideoId === 'string') merged.youtubeVideoId = settingsPatch.youtubeVideoId.slice(0, 32);
    if (typeof settingsPatch.youtubeTitle === 'string') merged.youtubeTitle = settingsPatch.youtubeTitle.slice(0, 200);
    nextSettingsRaw = JSON.stringify(merged);
  }

  const next = {
    title: req.body?.title !== undefined ? String(req.body.title) : existing.title,
    isPublic: req.body?.isPublic !== undefined ? (req.body.isPublic ? 1 : 0) : existing.is_public,
    mediaType: req.body?.mediaType !== undefined ? String(req.body.mediaType) : existing.media_type,
    mediaId: req.body?.mediaId !== undefined ? String(req.body.mediaId) : existing.media_id,
    mediaTitle: req.body?.mediaTitle !== undefined ? String(req.body.mediaTitle) : existing.media_title,
    posterPath: req.body?.posterPath !== undefined ? req.body.posterPath : existing.poster_path,
    backdropPath: req.body?.backdropPath !== undefined ? req.body.backdropPath : existing.backdrop_path,
    season: req.body?.season !== undefined ? Math.max(1, Number(req.body.season)) : existing.season,
    episode: req.body?.episode !== undefined ? Math.max(1, Number(req.body.episode)) : existing.episode,
    serverIndex: req.body?.serverIndex !== undefined ? Math.max(0, Number(req.body.serverIndex)) : existing.server_index,
    playbackState: req.body?.playbackState !== undefined ? String(req.body.playbackState) : existing.playback_state,
  };

  db.prepare(`
    UPDATE wt_rooms SET
      title = ?, is_public = ?, media_type = ?, media_id = ?, media_title = ?,
      poster_path = ?, backdrop_path = ?, season = ?, episode = ?,
      server_index = ?, playback_state = ?, settings = ?, updated_at = ?
    WHERE id = ?
  `).run(
    next.title,
    next.isPublic,
    next.mediaType,
    next.mediaId,
    next.mediaTitle,
    next.posterPath || null,
    next.backdropPath || null,
    next.season,
    next.episode,
    next.serverIndex,
    next.playbackState,
    nextSettingsRaw,
    new Date().toISOString(),
    existing.id
  );

  const room = mapRoom(db.prepare('SELECT * FROM wt_rooms WHERE id = ?').get(existing.id));
  broadcastRoomEvent(existing.id, { type: 'room_updated', room });
  res.json({ room });
});

app.get('/api/rooms/:id/members', requireAuth, (req, res) => {
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(req.params.id);
  if (!room || !canAccessRoom(room, req)) return res.status(404).json({ error: 'Room not found.' });
  res.json({ roomId: String(room.id).toUpperCase(), members: roomMembers(room.id) });
});

app.post('/api/rooms/:id/transfer-host', requireAuth, rateLimit({ windowMs: 60_000, max: 10 }), (req, res) => {
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(req.params.id);
  if (!room || !canAccessRoom(room, req)) return res.status(404).json({ error: 'Room not found.' });
  if (!isPrimaryHostOfRoom(room, req.user.id)) {
    return res.status(403).json({ error: 'Only the current host can transfer hosting.' });
  }
  const targetUserId = String(req.body?.userId || '');
  const members = roomMembers(room.id);
  const target = members.find((m) => m.userId === targetUserId);
  if (!target) {
    return res.status(400).json({ error: 'That person is not connected in this room right now.' });
  }
  if (target.userId === req.user.id) {
    return res.status(400).json({ error: 'You are already the host.' });
  }
  db.prepare('UPDATE wt_rooms SET host_user_id = ?, host_name = ?, updated_at = ? WHERE id = ?')
    .run(target.userId, target.username, new Date().toISOString(), room.id);
  db.prepare('DELETE FROM wt_room_hosts WHERE room_id = ? AND user_id = ?').run(String(room.id).toUpperCase(), target.userId);
  const updated = mapRoom(db.prepare('SELECT * FROM wt_rooms WHERE id = ?').get(room.id));
  broadcastRoomEvent(room.id, { type: 'host_changed', roomId: String(room.id).toUpperCase(), room: updated });
  broadcastPresence(room.id);
  res.json({ room: updated });
});

app.post('/api/rooms/:id/kick', requireAuth, rateLimit({ windowMs: 60_000, max: 10 }), (req, res) => {
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(req.params.id);
  if (!room || !canAccessRoom(room, req)) return res.status(404).json({ error: 'Room not found.' });
  if (!isHostOfRoom(room, req.user.id)) {
    return res.status(403).json({ error: 'Only the host can remove people from this room.' });
  }
  const targetUserId = String(req.body?.userId || '');
  if (!targetUserId) return res.status(400).json({ error: 'No user specified.' });
  if (targetUserId === req.user.id) return res.status(400).json({ error: 'You cannot remove yourself.' });
  if (targetUserId === room.host_user_id || targetUserId === room.creator_user_id) return res.status(400).json({ error: 'The host cannot be removed.' });
  const targetUser = db.prepare('SELECT username FROM users WHERE id = ?').get(targetUserId);
  if (!targetUser) return res.status(400).json({ error: 'User not found.' });
  const roomId = String(room.id).toUpperCase();
  db.prepare('INSERT OR IGNORE INTO wt_room_kicks (room_id, user_id, kicked_at) VALUES (?, ?, ?)')
    .run(roomId, targetUserId, new Date().toISOString());
  db.prepare('DELETE FROM wt_room_hosts WHERE room_id = ? AND user_id = ?').run(roomId, targetUserId);
  const message = {
    id: `msg_${crypto.randomUUID()}`,
    roomId,
    sender: 'System',
    senderRole: 'system',
    text: `${targetUser.username} was removed by the host.`,
    timestamp: new Date().toISOString(),
  };
  db.prepare('INSERT INTO wt_messages (id, room_id, sender, sender_role, text, timestamp) VALUES (?, ?, ?, ?, ?, ?)')
    .run(message.id, message.roomId, message.sender, message.senderRole, message.text, message.timestamp);
  broadcastRoomEvent(roomId, { type: 'message_added', message });
  for (const client of wss.clients) {
    if (client.readyState === 1 && client.roomId === roomId && client.userId === targetUserId) {
      try { client.send(JSON.stringify({ type: 'kicked', roomId })); } catch { /* ignore */ }
      try { client.close(4003, 'Removed by host'); } catch { /* ignore */ }
    }
  }
  broadcastPresence(roomId);
  res.json({ ok: true, userId: targetUserId });
});

app.post('/api/rooms/:id/delete-schedule', requireAuth, rateLimit({ windowMs: 60_000, max: 10 }), (req, res) => {
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(req.params.id);
  if (!room || !canAccessRoom(room, req)) return res.status(404).json({ error: 'Room not found.' });
  if (!isPrimaryHostOfRoom(room, req.user.id)) {
    return res.status(403).json({ error: 'Only the original host can schedule room deletion.' });
  }
  const daysRaw = req.body?.days;
  const days = daysRaw === null ? null : Number(daysRaw);
  if (daysRaw !== null && (!Number.isInteger(days) || days < 1 || days > 365)) {
    return res.status(400).json({ error: 'Choose between 1 and 365 days, or null to cancel.' });
  }
  const deleteAfter = days ? new Date(Date.now() + days * 86_400_000).toISOString() : null;
  const merged = { ...parseRoomSettings(room.settings), deleteAfterDays: days };
  db.prepare('UPDATE wt_rooms SET delete_after = ?, settings = ?, updated_at = ? WHERE id = ?')
    .run(deleteAfter, JSON.stringify(merged), new Date().toISOString(), room.id);
  const updated = mapRoom(db.prepare('SELECT * FROM wt_rooms WHERE id = ?').get(room.id));
  broadcastRoomEvent(room.id, { type: 'room_updated', room: updated });
  res.json({ room: updated });
});

app.delete('/api/rooms/:id', requireAuth, rateLimit({ windowMs: 60_000, max: 10 }), (req, res) => {
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(req.params.id);
  if (!room || !canAccessRoom(room, req)) return res.status(404).json({ error: 'Room not found.' });
  if (!isPrimaryHostOfRoom(room, req.user.id)) {
    return res.status(403).json({ error: 'Only the original host can delete this room.' });
  }
  deleteRoomNow(room);
  res.json({ ok: true });
});

function roomSystemMessage(roomId, text) {
  const message = {
    id: `msg_${crypto.randomUUID()}`,
    roomId,
    sender: 'System',
    senderRole: 'system',
    text,
    timestamp: new Date().toISOString(),
  };
  db.prepare('INSERT INTO wt_messages (id, room_id, sender, sender_role, text, timestamp) VALUES (?, ?, ?, ?, ?, ?)')
    .run(message.id, message.roomId, message.sender, message.senderRole, message.text, message.timestamp);
  broadcastRoomEvent(roomId, { type: 'message_added', message });
  return message;
}

app.post('/api/rooms/:id/hosts', requireAuth, rateLimit({ windowMs: 60_000, max: 10 }), (req, res) => {
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(req.params.id);
  if (!room || !canAccessRoom(room, req)) return res.status(404).json({ error: 'Room not found.' });
  if (!isPrimaryHostOfRoom(room, req.user.id)) {
    return res.status(403).json({ error: 'Only the original host can add hosts.' });
  }
  const targetUserId = String(req.body?.userId || '');
  if (!targetUserId) return res.status(400).json({ error: 'No user specified.' });
  if (targetUserId === req.user.id) return res.status(400).json({ error: 'You are already the host.' });
  const target = roomMembers(room.id).find((m) => m.userId === targetUserId);
  if (!target) return res.status(400).json({ error: 'That person is not connected in this room right now.' });
  const roomId = String(room.id).toUpperCase();
  db.prepare('INSERT OR IGNORE INTO wt_room_hosts (room_id, user_id, granted_at) VALUES (?, ?, ?)')
    .run(roomId, targetUserId, new Date().toISOString());
  roomSystemMessage(roomId, `${target.username} is now a co-host.`);
  const updated = mapRoom(db.prepare('SELECT * FROM wt_rooms WHERE id = ?').get(room.id));
  broadcastRoomEvent(roomId, { type: 'hosts_changed', roomId, room: updated });
  broadcastPresence(roomId);
  res.json({ room: updated });
});

app.post('/api/rooms/:id/hosts/remove', requireAuth, rateLimit({ windowMs: 60_000, max: 10 }), (req, res) => {
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(req.params.id);
  if (!room || !canAccessRoom(room, req)) return res.status(404).json({ error: 'Room not found.' });
  if (!isPrimaryHostOfRoom(room, req.user.id)) {
    return res.status(403).json({ error: 'Only the original host can remove hosts.' });
  }
  const targetUserId = String(req.body?.userId || '');
  if (!targetUserId) return res.status(400).json({ error: 'No user specified.' });
  const roomId = String(room.id).toUpperCase();
  const targetName = db.prepare('SELECT username FROM users WHERE id = ?').get(targetUserId)?.username || 'A guest';
  db.prepare('DELETE FROM wt_room_hosts WHERE room_id = ? AND user_id = ?').run(roomId, targetUserId);
  roomSystemMessage(roomId, `${targetName} is no longer a co-host.`);
  const updated = mapRoom(db.prepare('SELECT * FROM wt_rooms WHERE id = ?').get(room.id));
  broadcastRoomEvent(roomId, { type: 'hosts_changed', roomId, room: updated });
  broadcastPresence(roomId);
  res.json({ room: updated });
});

app.get('/api/rooms/:id/messages', requireAuth, (req, res) => {
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(req.params.id);
  if (!room || !canAccessRoom(room, req)) return res.status(404).json({ error: 'Room not found.' });
  const before = String(req.query.before || '');
  const beforeId = String(req.query.beforeId || '');
  const limitRaw = Number(req.query.limit || 1000);
  const limit = Math.min(1000, Math.max(1, Number.isFinite(limitRaw) ? Math.floor(limitRaw) : 1000));
  const rows = (before
    ? db.prepare('SELECT * FROM wt_messages WHERE UPPER(room_id) = UPPER(?) AND (timestamp < ? OR (timestamp = ? AND id < ?)) ORDER BY timestamp DESC, id DESC LIMIT ?')
      .all(req.params.id, before, before, beforeId, limit)
    : db.prepare('SELECT * FROM wt_messages WHERE UPPER(room_id) = UPPER(?) ORDER BY timestamp DESC, id DESC LIMIT ?')
      .all(req.params.id, limit)).reverse();
  res.json({
    messages: rows.map((r) => ({
      id: r.id,
      roomId: r.room_id,
      sender: r.sender,
      senderRole: r.sender_role,
      text: r.text,
      ...(parseMessageSuggestions(r.meta).length ? { suggestions: parseMessageSuggestions(r.meta) } : {}),
      timestamp: r.timestamp,
    })),
  });
});



// ── Groq key pool (admin-managed slots with automatic failover) ──────
const GROQ_SLOT_COUNT = 10;
let groqNextSlot = 1;

function loadGroqKeyRows() {
  return db.prepare('SELECT * FROM groq_keys ORDER BY slot ASC').all();
}

function hasAnyGroqKey() {
  return loadGroqKeyRows().some((row) => row.api_key);
}

function groqSlotDisplayStatus(row) {
  if (!row.api_key) return 'empty';
  if (row.status === 'invalid') return 'invalid';
  if (row.cooldown_until && Date.parse(row.cooldown_until) > Date.now()) return 'cooldown';
  return 'ready';
}

function candidateGroqKeys() {
  const now = Date.now();
  return loadGroqKeyRows()
    .filter((row) => row.api_key && row.status !== 'invalid' && !(row.cooldown_until && Date.parse(row.cooldown_until) > now))
    .sort((a, b) => ((a.slot - groqNextSlot + GROQ_SLOT_COUNT) % GROQ_SLOT_COUNT) - ((b.slot - groqNextSlot + GROQ_SLOT_COUNT) % GROQ_SLOT_COUNT));
}

function markGroqKeySuccess(slot) {
  const now = new Date().toISOString();
  db.prepare("UPDATE groq_keys SET status = 'ready', cooldown_until = NULL, last_error = NULL, failures = 0, uses = uses + 1, last_used_at = ?, updated_at = ? WHERE slot = ?")
    .run(now, now, slot);
  groqNextSlot = (slot % GROQ_SLOT_COUNT) + 1;
}

function markGroqKeyCooldown(slot, untilIso, message) {
  const now = new Date().toISOString();
  db.prepare("UPDATE groq_keys SET status = 'cooldown', cooldown_until = ?, last_error = ?, failures = failures + 1, last_used_at = ?, updated_at = ? WHERE slot = ?")
    .run(untilIso, message, now, now, slot);
}

function markGroqKeyInvalid(slot, message) {
  const now = new Date().toISOString();
  db.prepare("UPDATE groq_keys SET status = 'invalid', cooldown_until = NULL, last_error = ?, failures = failures + 1, last_used_at = ?, updated_at = ? WHERE slot = ?")
    .run(message, now, now, slot);
}

function parseGroqResetMs(headers, bodyText) {
  const parseDuration = (value) => {
    if (!value) return 0;
    let total = 0;
    const pattern = /(\d+(?:\.\d+)?)(ms|s|m|h)/g;
    let match;
    while ((match = pattern.exec(value)) !== null) {
      const amount = parseFloat(match[1]);
      total += match[2] === 'ms' ? amount : match[2] === 's' ? amount * 1000 : match[2] === 'm' ? amount * 60000 : amount * 3600000;
    }
    return total;
  };
  let ms = Math.max(
    parseDuration(headers.get('x-ratelimit-reset-tokens')),
    parseDuration(headers.get('x-ratelimit-reset-requests')),
  );
  const retryAfter = headers.get('retry-after');
  if (retryAfter) {
    const seconds = Number(retryAfter);
    ms = Math.max(ms, Number.isFinite(seconds) ? seconds * 1000 : (Date.parse(retryAfter) - Date.now()) || 0);
  }
  if (!ms && /per day|daily/i.test(bodyText || '')) {
    const now = new Date();
    ms = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime();
  }
  if (!ms) ms = 60000;
  return Math.min(Math.max(ms, 15000), 12 * 3600000);
}

function groqErrorDetail(bodyText) {
  try {
    return String(JSON.parse(bodyText)?.error?.message || '').slice(0, 140);
  } catch {
    return '';
  }
}

async function groqChatWithKey(apiKey, messages, maxTokens) {
  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
      messages,
      temperature: 0.7,
      max_tokens: maxTokens,
    }),
    signal: AbortSignal.timeout(15000),
  });
}

// Try keys in rotation order until one answers. 429s park that key in
// cooldown (per Groq's reset headers), 401/403 mark it invalid; both
// fall through to the next slot so the bot keeps working unattended.
async function callGroqWithPool(messages) {
  const rows = candidateGroqKeys();
  if (!rows.length) return { exhausted: true };
  for (const row of rows) {
    let response;
    try {
      response = await groqChatWithKey(row.api_key, messages, 1000);
    } catch {
      continue;
    }
    if (response.ok) {
      const payload = await response.json().catch(() => null);
      let reply = payload?.choices?.[0]?.message?.content?.trim();
      if (!reply) {
        // Reasoning models can spend the whole budget thinking and
        // return empty content; retry once with a larger budget.
        try {
          const retry = await groqChatWithKey(row.api_key, messages, 2000);
          if (retry.ok) {
            const retryPayload = await retry.json().catch(() => null);
            reply = retryPayload?.choices?.[0]?.message?.content?.trim();
          }
        } catch { /* fall through to the soft failure below */ }
      }
      markGroqKeySuccess(row.slot);
      return { reply: reply || null };
    }
    const bodyText = await response.text().catch(() => '');
    const detail = groqErrorDetail(bodyText);
    if (response.status === 429) {
      const until = new Date(Date.now() + parseGroqResetMs(response.headers, bodyText)).toISOString();
      markGroqKeyCooldown(row.slot, until, detail ? `Rate limited: ${detail}` : 'Rate limited (429)');
      continue;
    }
    if (response.status === 401 || response.status === 403) {
      markGroqKeyInvalid(row.slot, detail ? `Rejected (${response.status}): ${detail}` : `Rejected (${response.status})`);
      continue;
    }
    if (response.status >= 500) continue;
    return { reply: null };
  }
  return { exhausted: true };
}

function publicGroqSlot(row) {
  return {
    slot: row.slot,
    hasKey: Boolean(row.api_key),
    masked: row.api_key ? `••••••••••${row.api_key.slice(-4)}` : '',
    status: groqSlotDisplayStatus(row),
    cooldownUntil: row.cooldown_until || null,
    lastError: row.last_error || null,
    failures: row.failures || 0,
    uses: row.uses || 0,
    lastUsedAt: row.last_used_at || null,
    updatedAt: row.updated_at || null,
  };
}

// ── Watch Together @bot assistant (Groq) ─────────────────────────────
// A room member writes "@bot <question>" in chat; the reply is posted
// back as a 'bot' message so the whole room sees it. Fire-and-forget:
// the user's own message responds immediately, the bot answer arrives
// via the usual message_added broadcast a moment later.
const BOT_SENDER = '🤖 Moovie Bot';
const BOT_COOLDOWN_MS = 12_000;
const botLastCallAt = new Map();

function parseMessageSuggestions(raw) {
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    const list = Array.isArray(parsed?.suggestions) ? parsed.suggestions : [];
    return list
      .filter((item) => item && typeof item.title === 'string' && item.title.trim())
      .slice(0, 5)
      .map((item) => ({ title: item.title.trim(), ...(Number.isFinite(item.year) ? { year: item.year } : {}) }));
  } catch {
    return [];
  }
}

// The bot is asked to end recommendation replies with a final line:
// "SUGGESTIONS: Title (Year); Title (Year)". Pull that line out of the
// visible text and keep it as structured metadata so the client can
// render clickable poster chips for each suggested title.
function extractBotSuggestions(text) {
  const source = String(text || '');
  const match = source.match(/(?:^|\n)\s*SUGGESTIONS:\s*(.+?)\s*$/is);
  if (!match) return { text: source.trim(), suggestions: [] };
  const suggestions = [];
  const seen = new Set();
  for (const part of match[1].split(/[;|]/)) {
    const item = part.match(/^(.+?)\s*\((\d{4})\)\s*$/) || part.match(/^(.+?)\s*$/);
    const title = item?.[1]?.trim().replace(/^[-•\s]+/, '');
    const year = item?.[2] ? Number(item[2]) : undefined;
    if (!title) continue;
    const key = `${title.toLowerCase()}|${year || ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    suggestions.push(year ? { title, year } : { title });
    if (suggestions.length >= 5) break;
  }
  return { text: source.slice(0, match.index).trim(), suggestions };
}

function insertBotMessage(roomId, text, suggestions) {
  const cleanSuggestions = Array.isArray(suggestions) ? suggestions.slice(0, 5) : [];
  const message = {
    id: `msg_${crypto.randomUUID()}`,
    roomId,
    sender: BOT_SENDER,
    senderRole: 'bot',
    text: String(text).slice(0, 600),
    ...(cleanSuggestions.length ? { suggestions: cleanSuggestions } : {}),
    timestamp: new Date().toISOString(),
  };
  db.prepare(`
    INSERT INTO wt_messages (id, room_id, sender, sender_role, text, timestamp, meta)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    message.id,
    message.roomId,
    message.sender,
    message.senderRole,
    message.text,
    message.timestamp,
    cleanSuggestions.length ? JSON.stringify({ suggestions: cleanSuggestions }) : null,
  );
  broadcastRoomEvent(roomId, { type: 'message_added', message });
  return message;
}

function botQuestionFrom(text) {
  const match = String(text || '').match(/(?:^|\s)@bot\b\s*[:,\-]?[ ]?(.*)$/is);
  return match ? match[1].trim() : null;
}

async function replyAsBot(room, userMessage, userId) {
  const question = botQuestionFrom(userMessage.text);
  if (question === null) return;
  if (userMessage.senderRole === 'bot' || userMessage.sender === BOT_SENDER) return;
  if (parseRoomSettings(room.settings).bot === false) return;
  const roomId = String(room.id).toUpperCase();
  const cooldownKey = `${roomId}:${userId || userMessage.sender}`;
  const now = Date.now();
  if (now - (botLastCallAt.get(cooldownKey) || 0) < BOT_COOLDOWN_MS) return;
  botLastCallAt.set(cooldownKey, now);
  if (botLastCallAt.size > 500) {
    for (const [key, value] of botLastCallAt) {
      if (now - value > BOT_COOLDOWN_MS) botLastCallAt.delete(key);
    }
  }
  if (!question) {
    insertBotMessage(roomId, 'Hi! Ask me anything — for example: @bot suggest a horror movie like Wrong Turn.');
    return;
  }
  if (!hasAnyGroqKey()) {
    insertBotMessage(roomId, "The bot isn't configured yet — add a Groq key in the admin panel to enable @bot.");
    return;
  }
  const historyRows = db.prepare('SELECT sender, sender_role, text FROM wt_messages WHERE UPPER(room_id) = UPPER(?) AND id != ? ORDER BY timestamp DESC LIMIT 8')
    .all(roomId, userMessage.id).reverse();
  const watching = `${room.media_title || 'this title'} (${room.media_type === 'tv' ? `TV S${room.season} E${room.episode}` : 'movie'})`;
  const messages = [
    {
      role: 'system',
      content: `You are Moovie Bot, a friendly assistant inside a Watch Together party chat on a streaming site. The room is watching ${watching}. Format rules (important): reply ONLY in short bullet points, one per line, plain text starting with '• '. Maximum 5 bullets, each at most ~12 words. No paragraphs, no intro or outro lines, no markdown (no **bold**, no headings). For recommendations, one bullet per title like: • Title (Year) — tiny reason (max 5 words). For simple questions, a single short bullet is enough. Keep the whole reply under ~60 words. Do not mention @bot. If you recommend specific movies or TV shows, end your reply with a final line in exactly this format: SUGGESTIONS: Title One (2024); Title Two (1998) — exact official titles with release years, up to 5, separated by semicolons. Only add that line when you actually recommend specific titles.`,
    },
    ...historyRows.map((row) => ({
      role: row.sender_role === 'bot' ? 'assistant' : 'user',
      content: `${row.sender}: ${row.text}`,
    })),
    { role: 'user', content: `${userMessage.sender} asks: ${question.slice(0, 500)}` },
  ];
  const result = await callGroqWithPool(messages).catch(() => ({ reply: null }));
  if (result.reply) {
    const extracted = extractBotSuggestions(result.reply);
    const bulletLines = (extracted.text || result.reply).split('\n').map((line) => line.trim()).filter(Boolean);
    const shortText = (bulletLines.length > 6 ? bulletLines.slice(0, 6) : bulletLines).join('\n');
    insertBotMessage(roomId, shortText || result.reply, extracted.suggestions);
  } else if (result.exhausted) {
    insertBotMessage(roomId, 'All @bot API keys are out of quota or busy right now — please try again later.');
  } else {
    insertBotMessage(roomId, "Sorry, I couldn't think of an answer right now — try me again in a moment.");
  }
}

function maybeReplyAsBot(room, userMessage, userId) {
  replyAsBot(room, userMessage, userId).catch(() => {});
}

app.get('/api/rooms/:id/messages/export', requireAuth, rateLimit({ windowMs: 60_000, max: 10 }), (req, res) => {
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(req.params.id);
  if (!room || !canAccessRoom(room, req)) return res.status(404).json({ error: 'Room not found.' });
  const format = req.query.format === 'json' ? 'json' : 'txt';
  const rows = db.prepare('SELECT * FROM wt_messages WHERE UPPER(room_id) = UPPER(?) ORDER BY timestamp DESC, id DESC LIMIT 100000').all(req.params.id).reverse();
  const messages = rows.map((r) => ({
    id: r.id,
    roomId: r.room_id,
    sender: r.sender,
    senderRole: r.sender_role,
    text: r.text,
    ...(parseMessageSuggestions(r.meta).length ? { suggestions: parseMessageSuggestions(r.meta) } : {}),
    timestamp: r.timestamp,
  }));
  const roomId = String(room.id).toUpperCase();
  if (format === 'json') {
    res.set('Content-Type', 'application/json; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="${roomId}-chat.json"`);
    return res.send(JSON.stringify({
      room: { id: roomId, title: room.title, mediaTitle: room.media_title, mediaType: room.media_type, hostName: room.host_name },
      exportedAt: new Date().toISOString(),
      messageCount: messages.length,
      messages,
    }, null, 2));
  }
  const lines = [
    'Watch Together chat export',
    `Room: ${room.title} (${roomId})`,
    `Watching: ${room.media_title}`,
    `Exported: ${new Date().toISOString()}`,
    `Messages: ${messages.length}`,
    '',
    ...messages.map((m) => `[${m.timestamp}] ${m.sender}: ${m.text}`),
  ];
  res.set('Content-Type', 'text/plain; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${roomId}-chat.txt"`);
  return res.send(lines.join('\n'));
});

app.post('/api/rooms/:id/messages', requireAuth, rateLimit({ windowMs: 60_000, max: 20 }), (req, res) => {
  const roomId = req.params.id.toUpperCase();
  const room = db.prepare('SELECT * FROM wt_rooms WHERE UPPER(id) = UPPER(?)').get(roomId);
  if (!room || !canAccessRoom(room, req)) return res.status(404).json({ error: 'Room not found.' });
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Message text required.' });

  const message = {
    id: `msg_${crypto.randomUUID()}`,
    roomId,
    sender: String(req.body?.sender || 'Guest').trim() || 'Guest',
    senderRole: req.body?.senderRole || 'guest',
    text: text.slice(0, 400),
    timestamp: new Date().toISOString(),
  };

  db.prepare(`
    INSERT INTO wt_messages (id, room_id, sender, sender_role, text, timestamp)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(message.id, message.roomId, message.sender, message.senderRole, message.text, message.timestamp);

  broadcastRoomEvent(roomId, { type: 'message_added', message });
  res.status(201).json({ message });
  maybeReplyAsBot(room, message, req.user?.id);
});

const watchPartyCleanupTimer = setInterval(cleanupExpiredWatchParties, 60_000);
watchPartyCleanupTimer.unref();

server.listen(PORT, HOST, () => {
  console.log(`Moovie backend listening on http://${HOST}:${PORT}`);
});
