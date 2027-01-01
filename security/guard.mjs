// Moovie Shield guard — single writer for the shared blocklist.
// Zero dependencies (Node >= 18). Binds to localhost only.
// Env: SHIELD_SECRET (required), DISCORD_WEBHOOK_URL, SHIELD_PORT, SHIELD_HOST,
// SHIELD_STATE_DIR, SHIELD_PUBLIC_BASE, SHIELD_ALLOWED_HOSTS,
// SHIELD_NGINX_BLOCKLIST_FILE, SHIELD_NGINX_RELOAD_CMD, SHIELD_NGINX_LOG.

import crypto from 'node:crypto';
import { exec } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import { isIP } from 'node:net';
import path from 'node:path';

const SECRET = process.env.SHIELD_SECRET || '';
if (Buffer.byteLength(SECRET) < 32) {
  console.error('[shield] SHIELD_SECRET must be at least 32 bytes. Refusing to start.');
  process.exit(1);
}
const PORT = Number(process.env.SHIELD_PORT || 4010);
const HOST = process.env.SHIELD_HOST || '127.0.0.1';
const WEBHOOK = process.env.DISCORD_WEBHOOK_URL || '';
const STATE_DIR = process.env.SHIELD_STATE_DIR || '/var/lib/moovie-shield';
const BLOCKED_FILE = path.join(STATE_DIR, 'blocked.json');
const EVENTS_FILE = path.join(STATE_DIR, 'events.jsonl');
const OFFSET_FILE = path.join(STATE_DIR, 'nginx-log.offset');
const PUBLIC_BASE = (process.env.SHIELD_PUBLIC_BASE || 'https://moovie.fun').replace(/\/$/, '');
const ALLOWED_HOSTS = new Set(
  (process.env.SHIELD_ALLOWED_HOSTS || 'moovie.fun,www.moovie.fun,lightspeed.moovie.fun,moovie.sbs,www.moovie.sbs,lightspeed.moovie.sbs,proxy.moovie.sbs')
    .split(',').map((h) => h.trim().toLowerCase()).filter(Boolean),
);
const NGINX_BLOCKLIST_FILE = process.env.SHIELD_NGINX_BLOCKLIST_FILE || '/etc/nginx/moovie-blocklist.conf';
const NGINX_RELOAD_CMD = process.env.SHIELD_NGINX_RELOAD_CMD || 'sudo -n /usr/sbin/nginx -t && sudo -n /usr/sbin/nginx -s reload';
const NGINX_LOG = process.env.SHIELD_NGINX_LOG || '/var/log/nginx/access.log';
const ACTION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SOFT_WINDOW_MS = 10 * 60 * 1000;
const SOFT_BLOCK_MS = 60 * 60 * 1000; // temporary blocks: 1h (never lock out end users)

const STRICT_KINDS = new Set(['watch', 'watch-subtitle', 'luffy-resolve', 'rayquaza-resolve', 'introdb', 'anime-resolve', 'vumeto']);
const RESOLVE_KINDS = new Set(['luffy-resolve', 'rayquaza-resolve']);
const SEGMENT_KINDS = new Set(['luffy-proxy', 'rayquaza-proxy', 'stream-proxy']);
const ALL_KINDS = new Set([...STRICT_KINDS, ...SEGMENT_KINDS, 'edge', 'auth', 'ws', 'sshd-ban', 'api', 'admin-unlock', 'anime-resolve', 'stream-proxy']);
const AUTO_BLOCK_HOURS = 24;
// Owner directive (Dec 2026): NO automatic IP bans. Detections warn in
// Discord and the offending requests are refused at the app layer, but
// nobody is IP-banned automatically. Manual blocks (panel/Discord
// button) still work. Re-enable only on explicit owner instruction.
const AUTO_BAN_ENABLED = process.env.SHIELD_AUTO_BAN === '1';

const BOT_UA = /(curl|wget|python-requests|python-httpx|httpx|go-http-client|java\/|okhttp|scrapy|sqlmap|nikto|nmap|masscan|zgrab|hydra|gobuster|ffuf|feroxbuster|dirbuster|burpsuite|postman|insomnia|axios\/|node-fetch|undici|libwww-perl|httpclient|headlesschrome|headlesschromium|phantomjs|lightpanda|crawler|spider|\bbot\b)/i;
const SCRIPT_UA = /(headlesschrome|headlesschromium|phantomjs|lightpanda|curl|wget|python-requests|python-httpx|httpx|go-http-client|scrapy|sqlmap|nikto|nmap|masscan|zgrab|hydra|gobuster|ffuf|feroxbuster|dirbuster|burpsuite|postman|insomnia|axios\/|node-fetch|undici|okhttp|java\/|libwww-perl|httpclient)/i;
const BENIGN_PROBE_UA = /(wordpress\.com|jetpack)/i;
const BROWSER_LIKE_UA = /(Mozilla|Opera|AppleWebKit|Tizen|webOS|SmartTV|SMART-TV|HbbTV|AppleTV|CrKey|Viera|NetCast|PlayStation|Xbox|Nintendo|Android TV)/i;
const GOOD_CRAWLER = /(googlebot|bingbot|duckduckbot|applebot|yandexbot|mojeekbot|kagibot|baiduspider|facebookexternalhit|twitterbot|linkedinbot|slackbot|discordbot|telegrambot|whatsapp)/i;
const SCANNER_PATH = /(^|\/)(\.env(\..*)?|\.git(\/|$)|wp-admin|wp-login|wp-content|xmlrpc\.php|phpmyadmin|pma\/|adminer|cgi-bin|actuator|solr\/|\.aws\/|\.dockerenv|\.svn\/|\.hg\/|vendor\/phpunit|eval-stdin|\.php(\?|$)|shell\.php|config\.php|backup.*\.(sql|zip|tar|gz)$|credentials|boot\.ini|win\.ini|\.DS_Store)/i;

const ALWAYS_WHITELISTED = new Set(['127.0.0.1', '::1']);

function log(...args) {
  console.log('[shield]', new Date().toISOString(), ...args);
}
function isValidIp(value) {
  return typeof value === 'string' && (isIP(value) === 4 || isIP(value) === 6);
}
function isValidTarget(value) {
  if (typeof value !== 'string' || !value || value.length > 64) return false;
  if (isValidIp(value)) return true;
  const m = value.match(/^(.+)\/(\d{1,3})$/);
  if (!m) return false;
  const fam = isIP(m[1]);
  const prefix = Number(m[2]);
  if (fam === 4) return prefix >= 0 && prefix <= 32;
  if (fam === 6) return prefix >= 0 && prefix <= 128;
  return false;
}
function hostOf(value) {
  if (!value || typeof value !== 'string') return null;
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return null;
  }
}
function timingSafeEqualStr(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ── State ────────────────────────────────────────────────────────────────────
fs.mkdirSync(STATE_DIR, { recursive: true });
let state = { version: 1, entries: {}, whitelist: {} };

function loadState() {
  try {
    const raw = fs.readFileSync(BLOCKED_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.entries && parsed.whitelist) state = parsed;
  } catch (err) {
    if (err.code !== 'ENOENT') {
      const broken = `${BLOCKED_FILE}.corrupt-${Date.now()}`;
      try { fs.renameSync(BLOCKED_FILE, broken); } catch { /* ignore */ }
      log('state file corrupt, moved to', broken, err.message);
    }
  }
}

let saveTimer = null;
function saveState(immediate = false) {
  const write = () => {
    try {
      const tmp = `${BLOCKED_FILE}.tmp-${process.pid}`;
      fs.writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o644 });
      fs.renameSync(tmp, BLOCKED_FILE);
    } catch (err) {
      log('failed to save state:', err.message);
    }
  };
  if (immediate) {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    write();
  } else if (!saveTimer) {
    saveTimer = setTimeout(() => { saveTimer = null; write(); }, 250);
    saveTimer.unref?.();
  }
}

function logEvent(entry) {
  const line = `${JSON.stringify({ ts: new Date().toISOString(), ...entry })}\n`;
  try {
    fs.appendFileSync(EVENTS_FILE, line, { mode: 0o644 });
    try {
      if (fs.statSync(EVENTS_FILE).size > 5 * 1024 * 1024) {
        fs.renameSync(EVENTS_FILE, `${EVENTS_FILE}.1`);
      }
    } catch { /* ignore */ }
  } catch (err) {
    log('event log failed:', err.message);
  }
}

function readRecentEvents(limit = 50) {
  const events = [];
  for (const file of [`${EVENTS_FILE}.1`, EVENTS_FILE]) {
    let raw = '';
    try { raw = fs.readFileSync(file, 'utf8'); } catch { continue; }
    for (const line of raw.split(/\r?\n/)) {
      if (!line.trim()) continue;
      try { events.push(JSON.parse(line)); } catch { /* skip bad line */ }
    }
  }
  return events.slice(-Math.max(1, Math.min(limit, 500))).reverse();
}

// ── Blocklist ────────────────────────────────────────────────────────────────
function pruneExpired() {
  const now = Date.now();
  let changed = false;
  for (const [ip, entry] of Object.entries(state.entries)) {
    if (entry.expiresAt && Date.parse(entry.expiresAt) <= now) {
      delete state.entries[ip];
      if (entry.scope === 'site') firewallSync(ip, false);
      logEvent({ action: 'expire', ip, reason: entry.reason, scope: entry.scope, source: 'system' });
      changed = true;
    }
  }
  return changed;
}

function clearLegacyAutomaticSiteBlocks() {
  let changed = false;
  for (const [ip, entry] of Object.entries(state.entries)) {
    // Older Shield versions converted stream volume, bot UA, scanner and SSH
    // signals into permanent site-wide bans. Remove those at upgrade; current
    // automatic bans are temporary and limited to streaming APIs.
    if (entry.source === 'panel' || entry.source === 'discord') continue;
    if (entry.scope !== 'site') continue;
    delete state.entries[ip];
    firewallSync(ip, false);
    logEvent({ action: 'unblock', ip, reason: 'legacy-automatic-block-cleared', source: 'system' });
    changed = true;
  }
  if (changed) {
    saveState(true);
    regenerateNginxBlocklist();
    log('cleared legacy automatic site blocks; manual blocks were preserved');
  }
  return changed;
}

function clearAutomaticBlocks() {
  if (AUTO_BAN_ENABLED) return false;
  let changed = false;
  for (const [ip, entry] of Object.entries(state.entries)) {
    if (entry.source === 'panel' || entry.source === 'discord') continue;
    delete state.entries[ip];
    if (entry.scope === 'site') firewallSync(ip, false);
    logEvent({ action: 'unblock', ip, reason: 'auto-ban-disabled-cleared', source: 'system' });
    changed = true;
  }
  if (changed) {
    saveState(true);
    regenerateNginxBlocklist();
    log('cleared automatic blocks (auto-ban disabled by owner directive)');
  }
  return changed;
}

function activeEntry(ip) {
  const entry = state.entries[ip];
  if (!entry) return null;
  if (entry.expiresAt && Date.parse(entry.expiresAt) <= Date.now()) return null;
  return entry;
}

function isWhitelisted(ip) {
  return ALWAYS_WHITELISTED.has(ip) || Boolean(state.whitelist[ip]);
}

function regenerateNginxBlocklist() {
  const lines = ['# Moovie Shield — auto-generated. Do not edit by hand.'];
  for (const ip of Object.keys(state.entries).sort()) {
    const entry = activeEntry(ip);
    if (entry?.scope === 'site') lines.push(`deny ${ip};`);
  }
  const content = `${lines.join('\n')}\n`;
  let current = '';
  try { current = fs.readFileSync(NGINX_BLOCKLIST_FILE, 'utf8'); } catch { /* missing */ }
  if (current === content) return false;
  try {
    fs.mkdirSync(path.dirname(NGINX_BLOCKLIST_FILE), { recursive: true });
    const tmp = `${NGINX_BLOCKLIST_FILE}.tmp-${process.pid}`;
    fs.writeFileSync(tmp, content, { mode: 0o644 });
    fs.renameSync(tmp, NGINX_BLOCKLIST_FILE);
  } catch (err) {
    log('failed to write nginx blocklist:', err.message);
    return false;
  }
  exec(NGINX_RELOAD_CMD, { timeout: 8000 }, (err, stdout, stderr) => {
    if (err) log('nginx reload failed (blocklist file written, will retry on next change):', (stderr || err.message).slice(0, 300));
    else log('nginx blocklist updated and reloaded:', Object.keys(state.entries).length, 'entries total');
  });
  return true;
}

const UFW_ADD_CMD = process.env.SHIELD_UFW_ADD_CMD || 'sudo -n /usr/sbin/ufw deny from {ip}';
const UFW_DELETE_CMD = process.env.SHIELD_UFW_DELETE_CMD || 'sudo -n /usr/sbin/ufw delete deny from {ip}';
function firewallSync(ip, add) {
  if (process.env.SHIELD_UFW_SYNC === '0') return;
  if (!isValidTarget(ip) || ALWAYS_WHITELISTED.has(ip)) return;
  const cmd = (add ? UFW_ADD_CMD : UFW_DELETE_CMD).replace('{ip}', ip);
  exec(cmd, { timeout: 8000 }, (err, _stdout, stderr) => {
    if (err) log(`firewall ${add ? 'deny' : 'allow'} sync failed for ${ip}:`, (stderr || err.message).slice(0, 200));
    else log(`firewall ${add ? 'deny' : 'allow'} synced for ${ip}`);
  });
}

function applyBlock({ ip, scope, permanent, durationHours, reason, detail, score, ua, path: reqPath, kind, source, url, origin, referer, host }) {
  const now = new Date();
  const existing = state.entries[ip];
  const existingActive = existing && (!existing.expiresAt || Date.parse(existing.expiresAt) > Date.now());
  const keepSite = Boolean(existingActive && existing.scope === 'site');
  const effectivePermanent = keepSite ? true : Boolean(permanent);
  const expiresAt = effectivePermanent
    ? null
    : new Date(now.getTime() + (durationHours ? durationHours * 3600_000 : SOFT_BLOCK_MS)).toISOString();
  const entry = {
    ip,
    scope: keepSite ? 'site' : scope === 'site' ? 'site' : 'api',
    permanent: effectivePermanent,
    expiresAt,
    reason,
    detail: detail || '',
    score: score ?? 100,
    ua: String(ua || '').slice(0, 240),
    path: String(reqPath || '').slice(0, 240),
    url: String(url || '').slice(0, 600),
    origin: String(origin || '').slice(0, 300),
    referer: String(referer || '').slice(0, 500),
    host: String(host || '').slice(0, 120),
    kind: kind || '',
    hits: (existing?.hits || 0) + 1,
    firstSeen: existing?.firstSeen || now.toISOString(),
    lastSeen: now.toISOString(),
    blockedAt: existing?.blockedAt && existing.ip === ip ? existing.blockedAt : now.toISOString(),
    source: source || 'auto',
    notifiedAt: existing?.notifiedAt || null,
  };
  state.entries[ip] = entry;
  saveState(true);
  regenerateNginxBlocklist();
  if (entry.scope === 'site') firewallSync(ip, true);
  return entry;
}

function removeBlock(ip) {
  const existed = Boolean(state.entries[ip]);
  const wasSite = state.entries[ip]?.scope === 'site';
  delete state.entries[ip];
  if (wasSite) firewallSync(ip, false);
  saveState(true);
  regenerateNginxBlocklist();
  return existed;
}

// ── Discord ──────────────────────────────────────────────────────────────────
function makeActionToken(ip, act) {
  const payload = Buffer.from(JSON.stringify({ ip, act, exp: Date.now() + ACTION_TTL_MS })).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
function verifyActionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  if (!timingSafeEqualStr(sig, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.ip || !['block', 'unblock', 'whitelist', 'unwhitelist'].includes(data.act)) return null;
    if (!isValidTarget(data.ip)) return null;
    if (typeof data.exp !== 'number' || data.exp <= Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}
function actionUrl(ip, act) {
  return `${PUBLIC_BASE}/shield/action?token=${encodeURIComponent(makeActionToken(ip, act))}`;
}

const lastNotify = new Map();
function shouldNotify(key, cooldownMs) {
  const now = Date.now();
  const last = lastNotify.get(key) || 0;
  if (now - last < cooldownMs) return false;
  lastNotify.set(key, now);
  return true;
}

async function sendDiscord(payload) {
  if (!WEBHOOK) {
    log('[discord disabled] would send:', payload.embeds?.[0]?.title);
    return;
  }
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok || res.status === 204) return;
      if (res.status === 429 && attempt === 0) {
        const retry = Number(res.headers.get('retry-after') || 2);
        await new Promise((r) => setTimeout(r, Math.min(retry * 1000, 5000)));
        continue;
      }
      log('discord webhook failed:', res.status, (await res.text().catch(() => '')).slice(0, 200));
      return;
    } catch (err) {
      log('discord webhook error:', err.message);
      return;
    }
  }
}

function buildEmbed({ title, color, ip, actionLabel, reason, detail, origin, referer, source, url, path: reqPath, host }) {
  const fields = [
    { name: 'IP', value: `\`${ip}\``, inline: true },
    { name: 'Action', value: actionLabel, inline: true },
  ];
  const exactUrl = url ? String(url) : reqPath ? String(reqPath) : '';
  const domainTargeted = host || hostOf(exactUrl);
  if (domainTargeted) fields.push({ name: 'Domain targeted', value: String(domainTargeted), inline: true });
  if (exactUrl) fields.push({ name: 'Requested URL', value: exactUrl.slice(0, 1000), inline: false });
  const requestCount = countRequests(ip) + (source === 'app' ? 1 : 0);
  fields.push({ name: 'Requests (last 10 min)', value: String(requestCount), inline: true });
  const reasonText = [reason, detail].filter(Boolean).join(' — ');
  if (reasonText) fields.push({ name: 'Reason', value: reasonText.slice(0, 500), inline: false });
  const originHost = origin ? hostOf(String(origin)) : null;
  const refererHost = referer ? hostOf(String(referer)) : null;
  const leechHost =
    (originHost && !ALLOWED_HOSTS.has(originHost) && originHost) ||
    (refererHost && !ALLOWED_HOSTS.has(refererHost) && refererHost);
  if (leechHost) fields.push({ name: 'Foreign Origin/Referer', value: String(leechHost).slice(0, 200), inline: true });
  else if (exactUrl && !originHost && !refererHost) fields.push({ name: 'Origin/Referer', value: 'None — direct call (no Origin/Referer)', inline: true });
  else if (originHost || refererHost) fields.push({ name: 'Origin/Referer', value: `Origin: ${originHost || '—'} · Referer: ${refererHost || '—'}`, inline: true });

  const blockedNow = Boolean(state.entries[ip]);
  const components = [];
  const buttons = [];
  if (blockedNow) {
    buttons.push({ type: 2, label: 'Unblock IP', emoji: { name: '✅' }, style: 5, url: actionUrl(ip, 'unblock') });
  } else if (isValidTarget(ip)) {
    buttons.push({ type: 2, label: 'Block IP', emoji: { name: '🔨' }, style: 5, url: actionUrl(ip, 'block') });
  }
  if (!state.whitelist[ip] && isValidTarget(ip)) {
    buttons.push({ type: 2, label: 'Whitelist IP', emoji: { name: '⭐' }, style: 5, url: actionUrl(ip, 'whitelist') });
  }
  if (state.whitelist[ip] && isValidTarget(ip)) {
    buttons.push({ type: 2, label: 'Remove whitelist', emoji: { name: '🗑️' }, style: 5, url: actionUrl(ip, 'unwhitelist') });
  }
  buttons.push({ type: 2, label: 'Admin Panel', emoji: { name: '🛡️' }, style: 5, url: `${PUBLIC_BASE}/admin` });
  if (buttons.length) components.push({ type: 1, components: buttons });

  return {
    username: 'Moovie Shield',
    embeds: [{
      title,
      color,
      fields,
      timestamp: new Date().toISOString(),
      footer: { text: 'Moovie Shield · moovie.fun' },
    }],
    ...(components.length ? { components } : {}),
  };
}

const COLOR_BLOCK = 0xd7263d;
const COLOR_WARN = 0xf5a623;
const COLOR_OK = 0x2ea043;

async function notifyBlock(entry, source) {
  const manual = entry.source === 'panel' || entry.source === 'discord';
  await sendDiscord(buildEmbed({
    title: manual ? 'Manual IP block' : 'Automatic 24-hour API ban',
    color: COLOR_BLOCK,
    ip: entry.ip,
    actionLabel: manual
      ? entry.permanent ? 'MANUALLY BANNED — PERMANENT' : 'MANUAL TEMPORARY BAN'
      : 'AUTO-BANNED — 24 HOURS',
    reason: entry.reason,
    detail: entry.detail,
    path: entry.path,
    url: entry.url,
    host: entry.host,
    origin: entry.origin,
    referer: entry.referer,
    source,
  }));
  entry.notifiedAt = new Date().toISOString();
  saveState();
}
async function notifyWarn(event, reason, detail) {
  await sendDiscord(buildEmbed({
    title: 'Suspicious activity — warning',
    color: COLOR_WARN,
    ip: event.ip,
    actionLabel: 'WARN — not blocked yet',
    reason,
    detail,
    path: event.path,
    url: event.url,
    host: event.host,
    origin: event.origin,
    referer: event.referer,
    source: event.source || 'auto',
  }));
}
async function notifyAction({ title, color, ip, actionLabel, reason, source }) {
  await sendDiscord(buildEmbed({ title, color, ip, actionLabel, reason, source }));
}

// ── Scoring ──────────────────────────────────────────────────────────────────
const counters = new Map(); // ip -> {scores:[{ts,reason,score}], countedReasons:Map, ids:Map key->ts, pace:[ts]}
const requestCountBuckets = new Map(); // IP -> 10-second nginx request buckets
const REQUEST_BUCKET_MS = 10_000;
const REQUEST_WINDOW_MS = 10 * 60 * 1000;
function recordRequest(ip, now = Date.now()) {
  let buckets = requestCountBuckets.get(ip);
  if (!buckets) {
    buckets = new Map();
    requestCountBuckets.set(ip, buckets);
  }
  const current = Math.floor(now / REQUEST_BUCKET_MS);
  buckets.set(current, (buckets.get(current) || 0) + 1);
  const oldest = Math.floor((now - REQUEST_WINDOW_MS) / REQUEST_BUCKET_MS);
  for (const bucket of buckets.keys()) if (bucket <= oldest) buckets.delete(bucket);
  if (requestCountBuckets.size > 5000) {
    let dropped = 0;
    for (const key of requestCountBuckets.keys()) {
      if (dropped >= 1000) break;
      if (key !== ip) { requestCountBuckets.delete(key); dropped += 1; }
    }
  }
}
function countRequests(ip, now = Date.now()) {
  const buckets = requestCountBuckets.get(ip);
  if (!buckets) return 0;
  const oldest = Math.floor((now - REQUEST_WINDOW_MS) / REQUEST_BUCKET_MS);
  let count = 0;
  for (const [bucket, total] of buckets) {
    if (bucket > oldest) count += total;
    else buckets.delete(bucket);
  }
  return count;
}
function counterFor(ip) {
  let c = counters.get(ip);
  if (!c) {
    c = { scores: [], counted: new Map(), ids: new Map(), pace: [] };
    counters.set(ip, c);
  }
  return c;
}
function pruneCounter(c, now) {
  c.scores = c.scores.filter((s) => now - s.ts < SOFT_WINDOW_MS);
  for (const [k, ts] of c.counted) if (now - ts >= SOFT_WINDOW_MS) c.counted.delete(k);
  for (const [k, ts] of c.ids) if (now - ts >= SOFT_WINDOW_MS) c.ids.delete(k);
  c.pace = c.pace.filter((ts) => now - ts < 60_000);
}
function addScore(c, now, reason, score, { oncePerWindow = false } = {}) {
  if (oncePerWindow) {
    if (c.counted.has(reason)) return 0;
    c.counted.set(reason, now);
  }
  c.scores.push({ ts: now, reason, score });
  return score;
}
function windowScore(c) {
  return c.scores.reduce((sum, s) => sum + s.score, 0);
}

const recentAppEvents = new Map(); // `${ip}|${pathClass}` -> ts (edge dedupe)
function rememberAppEvent(ip, pathClass) {
  recentAppEvents.set(`${ip}|${pathClass}`, Date.now());
}
function sawAppEvent(ip, pathClass, withinMs = 90_000) {
  const ts = recentAppEvents.get(`${ip}|${pathClass}`);
  return Boolean(ts && Date.now() - ts < withinMs);
}

function pathClassFor(event) {
  const p = String(event.path || '').split('?')[0];
  if (p.startsWith('/api/watch')) return 'watch';
  if (p === '/resolve' || p.startsWith('/api/luffy')) return 'resolve';
  if (p === '/proxy' || p.startsWith('/api/luffy/proxy')) return 'proxy';
  if (p.startsWith('/api/rayquaza')) return 'rayquaza';
  if (p.startsWith('/api/')) return 'api';
  return 'edge';
}

async function evaluate(event) {
  const ip = String(event.ip || '');
  if (!isValidIp(ip)) return { action: 'allow', reason: 'invalid-ip' };
  const kind = ALL_KINDS.has(event.kind) ? event.kind : 'api';
  const ua = String(event.ua || '');
  const reqPath = String(event.path || '').slice(0, 500);
  const origin = event.origin ? String(event.origin).slice(0, 300) : '';
  const referer = event.referer ? String(event.referer).slice(0, 300) : '';
  const meta = event.meta && typeof event.meta === 'object' ? event.meta : {};
  const source = String(event.source || 'app').slice(0, 40);
  const host = String(event.host || '').slice(0, 120);
  let exactUrl = String(event.url || '').slice(0, 600);
  if (!exactUrl && reqPath && !reqPath.startsWith('ssh')) {
    if (host) exactUrl = `https://${host}${reqPath.startsWith('/') ? reqPath : `/${reqPath}`}`;
    else if (kind === 'luffy-resolve' || kind === 'luffy-proxy') exactUrl = `https://${(origin || '').includes('.sbs') ? 'lightspeed.moovie.sbs' : 'lightspeed.moovie.fun'}${reqPath.startsWith('/') ? reqPath : `/${reqPath}`}`;
    else exactUrl = `https://moovie.fun${reqPath.startsWith('/') ? reqPath : `/${reqPath}`}`;
  }
  // nginx maps the public lightspeed URLs to internal Next paths; show the
  // public URL people actually requested in Discord.
  if ((host === 'lightspeed.moovie.fun' || host === 'lightspeed.moovie.sbs') && exactUrl.includes('/api/luffy')) {
    exactUrl = exactUrl.replace('/api/luffy/proxy', '/proxy').replace('/api/luffy', '/resolve');
  }
  const normalized = { ...event, ip, kind, ua, path: reqPath, origin, referer, meta, source, host, url: exactUrl };

  if (isWhitelisted(ip)) {
    logEvent({ action: 'allow-whitelisted', ip, kind, path: reqPath, source });
    return { action: 'allow', reason: 'whitelisted' };
  }
  const existing = activeEntry(ip);
  if (existing) {
    existing.hits += 1;
    existing.lastSeen = new Date().toISOString();
    existing.ua = ua.slice(0, 240) || existing.ua;
    existing.path = reqPath.slice(0, 240) || existing.path;
    saveState();
    return { action: 'blocked', reason: existing.reason, scope: existing.scope, score: existing.score, entry: existing };
  }

  if (kind === 'admin-unlock') {
    logEvent({ action: 'admin-unlock', ip, kind, path: reqPath, ua: ua.slice(0, 200), source });
    await notifyAction({
      title: 'Admin panel unlocked', color: COLOR_WARN, ip,
      actionLabel: 'ADMIN UNLOCKED', reason: 'Successful admin code entry', source, ua,
    });
    return { action: 'allow', reason: 'admin-unlock' };
  }

  const now = Date.now();
  const counter = counterFor(ip);
  pruneCounter(counter, now);
  let score = 0;
  const reasons = [];
  const add = (reason, points, opts) => {
    const added = addScore(counter, now, reason, points, opts);
    if (added > 0) { score += added; reasons.push(reason); }
  };

  const hard = (reason, detail) => ({ reason, detail });

  let hardHit = null;

  // Hard: scanner paths anywhere.
  let decodedPath = reqPath;
  try { decodedPath = decodeURIComponent(reqPath); } catch { /* keep raw */ }
  const browserLike = BROWSER_LIKE_UA.test(ua) && !GOOD_CRAWLER.test(ua);
  if (SCANNER_PATH.test(decodedPath) || decodedPath.includes('/../') || decodedPath.includes('..%2f')) {
    if (browserLike || BENIGN_PROBE_UA.test(ua)) {
      add('scanner-path-browser', 30, { oncePerWindow: true });
    } else {
      hardHit = hard('scanner-path', decodedPath.slice(0, 200));
    }
  }

  // Fail2ban owns SSH bans. Keep the alert, but never extend an SSH ban to
  // website visitors who happen to share that public IP.
  if (kind === 'sshd-ban') {
    logEvent({ action: 'ssh-ban-alert', ip, kind, path: reqPath, ua: ua.slice(0, 200), source });
    await notifyAction({
      title: 'SSH brute-force blocked by fail2ban', color: COLOR_WARN, ip,
      actionLabel: 'SSH PORT ONLY — website access unchanged',
      reason: 'Fail2ban blocked SSH attempts; no site-wide IP block was added.', source, ua,
    });
    return { action: 'allow', reason: 'ssh-ban-alert-only' };
  }

  // Hard: SSRF-style proxy probes against private/local targets.
  if (!hardHit && meta.probe === 'private-target') {
    hardHit = hard('ssrf-probe', 'Proxy target was a private/local/metadata address');
  } else if (!hardHit && meta.probe === 'rejected-target') {
    add('proxy-target-rejected', 60, { oncePerWindow: true });
  }

  // Hard: bot / script user-agents on API traffic.
  const goodCrawler = GOOD_CRAWLER.test(ua);
  if (!hardHit && kind !== 'edge') {
    if (ua.trim().length < 8) {
      add(SEGMENT_KINDS.has(kind) ? 'missing-ua-segment' : 'missing-ua', SEGMENT_KINDS.has(kind) ? 20 : 50, { oncePerWindow: true });
    } else if (BOT_UA.test(ua) || goodCrawler) {
      if (goodCrawler) {
        hardHit = hard('crawler-api', ua.slice(0, 160));
      } else if (SCRIPT_UA.test(ua)) {
        hardHit = hard('bot-ua', ua.slice(0, 160));
      } else if (browserLike) {
        add('bot-like-browser-ua', 30, { oncePerWindow: true });
      } else {
        hardHit = hard('bot-ua', ua.slice(0, 160));
      }
    }
  } else if (!hardHit && kind === 'edge') {
    const edgeSensitive = ['watch', 'resolve', 'proxy', 'rayquaza'].includes(pathClassFor(normalized));
    if (edgeSensitive && SCRIPT_UA.test(ua) && !goodCrawler) {
      hardHit = hard('bot-ua', ua.slice(0, 160));
    }
  }

  // Hard: foreign Origin / Referer on stream traffic (leeching via another site).
  const originHost = hostOf(origin);
  const refererHost = hostOf(referer);
  const foreignOrigin = Boolean(originHost && !ALLOWED_HOSTS.has(originHost));
  const foreignReferer = Boolean(refererHost && !ALLOWED_HOSTS.has(refererHost));
  const sensitivePath = ['watch', 'resolve', 'proxy', 'rayquaza'].includes(pathClassFor(normalized));
  if (!hardHit && foreignOrigin && (STRICT_KINDS.has(kind) || SEGMENT_KINDS.has(kind) || (kind === 'edge' && sensitivePath))) {
    if (browserLike) add('foreign-origin', 50, { oncePerWindow: true });
    else hardHit = hard('foreign-origin', `Origin ${originHost} is not an allowed Moovie host`);
  }
  if (!hardHit && foreignReferer && (STRICT_KINDS.has(kind) || (kind === 'edge' && sensitivePath))) {
    if (browserLike) add('foreign-referer', 50, { oncePerWindow: true });
    else hardHit = hard('foreign-referer', `Referer ${refererHost} is not an allowed Moovie host`);
  } else if (!hardHit && foreignReferer && SEGMENT_KINDS.has(kind)) {
    add('foreign-referer-segment', 50, { oncePerWindow: true });
  }

  // Missing Origin/Referer is common in embedded browsers. Score it for
  // visibility, but don't turn that alone into a playback IP block.
  const missingOriginReferer = !origin && !referer;
  if (!hardHit && missingOriginReferer && RESOLVE_KINDS.has(kind)) {
    add('missing-origin-referer', BROWSER_LIKE_UA.test(ua) ? 60 : 35, { oncePerWindow: true });
  }

  // Soft: missing Origin+Referer elsewhere (some webviews strip them).
  if (!hardHit && missingOriginReferer) {
    if (STRICT_KINDS.has(kind)) add('missing-origin-referer', 35, { oncePerWindow: true });
    else if (SEGMENT_KINDS.has(kind)) add('missing-origin-referer-segment', 15, { oncePerWindow: true });
    else if (kind === 'auth') add('missing-origin-referer', 20, { oncePerWindow: true });
  }

  // Soft: real browsers send Sec-Fetch-* on fetch/XHR; spoofed scripts usually don't.
  if (!hardHit && STRICT_KINDS.has(kind) && !event.secFetchMode && !meta.secFetchMode) {
    add('no-sec-fetch', 20, { oncePerWindow: true });
  }

  // Soft: authentication failures.
  if (!hardHit && meta.authFail) {
    add(meta.adminFail ? 'admin-failure' : 'auth-failure', meta.adminFail ? 34 : 15);
  }

  // Soft: rate-limit hits (reported by apps / nginx 429).
  if (!hardHit && meta.rateLimited) {
    add('rate-limit', 40, { oncePerWindow: true });
  }

  // Soft: odd methods on GET-only stream endpoints (OPTIONS preflight is fine).
  const method = String(event.method || '').toUpperCase();
  if (!hardHit && method && method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS'
    && (STRICT_KINDS.has(kind) || SEGMENT_KINDS.has(kind))) {
    add('bad-method', 40, { oncePerWindow: true });
  }

  // Soft/block: catalogue enumeration (many distinct titles, fast).
  let distinctIds = 0;
  if (meta.tmdbId) {
    const key = `${meta.type || kind}:${meta.tmdbId}`;
    if (!counter.ids.has(key)) counter.ids.set(key, now);
    distinctIds = counter.ids.size;
    if (distinctIds >= 100) add('enumeration-extreme', 50, { oncePerWindow: true });
    else if (distinctIds >= 25) add('enumeration', 50, { oncePerWindow: true });
  }

  // Playback activity can be noisy (episode changes, retries, subtitle
  // discovery). Warn on resolver bursts; the route-level rate limiter still
  // returns 429s, but playback volume never creates an IP block.
  const paceKind = kind === 'watch' || kind === 'vumeto' || RESOLVE_KINDS.has(kind);
  if (paceKind) {
    counter.pace.push(now);
    if (counter.pace.length >= 15) add('burst', 40, { oncePerWindow: true });
  }

  if (counters.size > 5000) {
    let dropped = 0;
    for (const key of counters.keys()) {
      if (dropped >= 1000) break;
      if (key !== ip) { counters.delete(key); dropped += 1; }
    }
  }

  if (hardHit && !AUTO_BAN_ENABLED) {
    logEvent({ action: 'warn', ip, kind, path: reqPath, ua: ua.slice(0, 200), origin, referer, reason: hardHit.reason, detail: hardHit.detail, score: 100, source, url: exactUrl, autoBanDisabled: true });
    if (!goodCrawler && shouldNotify(`warn:${ip}`, 10 * 60 * 1000)) {
      await notifyWarn(normalized, hardHit.reason, hardHit.detail);
    }
    return { action: 'warn', reason: hardHit.reason, score: 100, autoBanDisabled: true };
  }

  if (hardHit) {
    const entry = applyBlock({
      ip, scope: 'api', permanent: false, durationHours: AUTO_BLOCK_HOURS,
      reason: hardHit.reason, detail: hardHit.detail, score: Math.max(100, windowScore(counter)),
      ua, path: reqPath, kind, source, url: exactUrl, origin, referer, host,
    });
    logEvent({ action: 'block', ip, kind, path: reqPath, ua: ua.slice(0, 200), origin, referer, reason: hardHit.reason, score: entry.score, scope: entry.scope, permanent: false, expiresAt: entry.expiresAt, source, url: exactUrl });
    await notifyBlock(entry, source);
    return { action: 'blocked', reason: hardHit.reason, scope: 'api', score: entry.score, entry };
  }

  const total = windowScore(counter);
  // Playback volume and subtitle discovery can be noisy. They still produce
  // warnings and route-level 429s, but never create an IP ban from score or
  // request volume. Only a clear hard scraper/leech signal triggers the
  // 24-hour API ban above.

  if (total >= 35) {
    logEvent({ action: 'warn', ip, kind, path: reqPath, ua: ua.slice(0, 200), origin, referer, reason: reasons.join('+'), score: total, source, url: exactUrl });
    if (!goodCrawler && shouldNotify(`warn:${ip}`, 10 * 60 * 1000)) {
      await notifyWarn(normalized, reasons.join('+') || 'suspicious', distinctIds >= 25 ? `${distinctIds} distinct titles in 10 minutes` : '');
    }
    return { action: 'warn', reason: reasons.join('+'), score: total };
  }

  logEvent({ action: 'allow', ip, kind, path: reqPath, score: total, source });
  return { action: 'allow', score: total };
}

// ── Manual actions ───────────────────────────────────────────────────────────
async function manualBlock({ ip, scope, durationHours, reason, source, ua, path: reqPath, url, origin, referer, host }) {
  const permanent = !durationHours || Number(durationHours) <= 0;
  const entry = applyBlock({
    ip, scope: scope === 'site' ? 'site' : 'api', permanent,
    durationHours: permanent ? null : Number(durationHours),
    reason: reason || 'manual-block', detail: 'Blocked manually', score: 100,
    ua: ua || '', path: reqPath || '', kind: 'manual', source, url, origin, referer, host,
  });
  delete state.whitelist[ip];
  saveState(true);
  logEvent({ action: 'block', ip, reason: entry.reason, scope: entry.scope, permanent: entry.permanent, source });
  await notifyBlock(entry, source);
  return entry;
}
async function manualUnblock(ip, source) {
  const existed = removeBlock(ip);
  logEvent({ action: 'unblock', ip, source, existed });
  await notifyAction({
    title: 'IP unblocked', color: COLOR_OK, ip,
    actionLabel: existed ? 'UNBLOCKED' : 'Was not blocked', reason: `via ${source}`, source,
  });
  return existed;
}
async function setWhitelist(ip, enabled, source, note) {
  if (enabled) {
    state.whitelist[ip] = { ip, note: note || '', addedAt: new Date().toISOString(), source };
    if (state.entries[ip]?.scope === 'site') firewallSync(ip, false);
    delete state.entries[ip];
    saveState(true);
    regenerateNginxBlocklist();
    logEvent({ action: 'whitelist', ip, source });
    await notifyAction({ title: 'IP whitelisted', color: COLOR_OK, ip, actionLabel: 'WHITELISTED — Shield checks skipped', reason: note || `via ${source}`, source });
  } else {
    delete state.whitelist[ip];
    saveState(true);
    logEvent({ action: 'unwhitelist', ip, source });
    await notifyAction({ title: 'Whitelist removed', color: COLOR_WARN, ip, actionLabel: 'WHITELIST REMOVED', reason: `via ${source}`, source });
  }
}

// ── Nginx log watcher ────────────────────────────────────────────────────────
const SHIELD_LOG_RE = /^(\S+) - (\S+) \[([^\]]+)\] "(\S+) (\S+) (\S+) (\S+)" (\d{3}) (\d+) "([^"]*)" "([^"]*)" "origin=([^"]*)" "xff=([^"]*)"/;
const COMBINED_LOG_RE = /^(\S+) - (\S+) \[([^\]]+)\] "(\S+) (\S+) HTTP\/[^"]*" (\d{3}) (\d+) "([^"]*)" "([^"]*)"/;

let logOffset = 0;
let logRemainder = '';
function initLogOffset() {
  try {
    const saved = Number(fs.readFileSync(OFFSET_FILE, 'utf8').trim());
    const size = fs.statSync(NGINX_LOG).size;
    logOffset = Number.isSafeInteger(saved) && saved <= size ? saved : size;
  } catch {
    try { logOffset = fs.statSync(NGINX_LOG).size; } catch { logOffset = 0; }
  }
}
function saveLogOffset() {
  try { fs.writeFileSync(OFFSET_FILE, `${logOffset}\n`); } catch { /* ignore */ }
}

async function processLogLine(line) {
  let ip; let method; let uri; let status; let bytes = 0; let referer = ''; let ua = ''; let origin = ''; let host = '';
  const shield = line.match(SHIELD_LOG_RE);
  if (shield) {
    [, ip, , , host, method, uri, , status, bytes, referer, ua, origin] = shield;
  } else {
    const combined = line.match(COMBINED_LOG_RE);
    if (!combined) return;
    [, ip, , , method, uri, status, bytes, referer, ua] = combined;
  }
  if (origin === '-') origin = '';
  if (referer === '-') referer = '';
  if (ua === '-') ua = '';
  if (!isValidIp(ip)) return;
  recordRequest(ip);
  if (ALWAYS_WHITELISTED.has(ip)) return;
  const statusNum = Number(status);
  const pathOnly = String(uri).split('?')[0];
  const sensitive = pathOnly.startsWith('/api/') || pathOnly === '/resolve' || pathOnly === '/proxy';
  const scannerHit = SCANNER_PATH.test(decodeSafely(pathOnly));
  const botHit = BOT_UA.test(ua || '') && !GOOD_CRAWLER.test(ua || '');
  // Anubis serves its DENY page with HTTP 200 (a few KB of HTML). A small 200
  // with a bot UA on a sensitive path (or /) is an edge deny, not real content.
  const denySized = statusNum === 200 && Number(bytes) > 0 && Number(bytes) < 6000;
  if (!(statusNum === 403 || statusNum === 429 || statusNum === 401)) {
    if (!scannerHit && !(botHit && denySized && (sensitive || pathOnly === '/'))) return;
  }
  if (!sensitive && !scannerHit && !botHit) return;
  if (activeEntry(ip)) return;
  const cls = pathClassFor({ path: uri });
  if (sawAppEvent(ip, cls)) return;
  let kind = 'edge';
  if (pathOnly.startsWith('/api/watch')) kind = 'watch';
  else if (pathOnly === '/resolve') kind = 'luffy-resolve';
  else if (pathOnly === '/proxy') kind = 'luffy-proxy';
  else if (pathOnly.startsWith('/api/luffy/proxy')) kind = 'luffy-proxy';
  else if (pathOnly.startsWith('/api/luffy')) kind = 'luffy-resolve';
  else if (pathOnly.startsWith('/api/rayquaza/proxy')) kind = 'rayquaza-proxy';
  else if (pathOnly.startsWith('/api/rayquaza')) kind = 'rayquaza-resolve';
  if (!host) {
    host = (pathOnly === '/resolve' || pathOnly === '/proxy')
      ? ((referer || '').includes('.sbs') ? 'lightspeed.moovie.sbs' : 'lightspeed.moovie.fun')
      : ((referer || '').includes('.sbs') ? 'moovie.sbs' : 'moovie.fun');
  }
  await evaluate({
    ip, kind, method, path: uri, ua, origin: origin || '', referer, source: 'nginx-log',
    host, url: `https://${host}${String(uri).startsWith('/') ? uri : `/${uri}`}`,
    meta: statusNum === 429 ? { rateLimited: true } : {},
  });
}
function decodeSafely(value) {
  try { return decodeURIComponent(value); } catch { return value; }
}

function watchNginxLog() {
  if (!NGINX_LOG) return;
  initLogOffset();
  log('watching nginx log from offset', logOffset);
  setInterval(async () => {
    try {
      const stat = fs.statSync(NGINX_LOG);
      if (stat.size < logOffset) { logOffset = 0; logRemainder = ''; }
      if (stat.size === logOffset) return;
      const len = stat.size - logOffset;
      const fd = fs.openSync(NGINX_LOG, 'r');
      const buf = Buffer.alloc(Math.min(len, 1024 * 1024));
      const read = fs.readSync(fd, buf, 0, buf.length, logOffset);
      fs.closeSync(fd);
      logOffset += read;
      saveLogOffset();
      const text = logRemainder + buf.subarray(0, read).toString('utf8');
      const lines = text.split(/\r?\n/);
      logRemainder = lines.pop() || '';
      for (const line of lines) {
        if (line.trim()) await processLogLine(line).catch((e) => log('log line failed:', e.message));
      }
    } catch (err) {
      log('nginx log watcher error:', err.message);
    }
  }, 2000).unref?.();
}

// ── Action pages (Discord URL buttons) ──────────────────────────────────────
function actionPageHtml(token) {
  const data = verifyActionToken(token);
  if (!data) return null;
  const entry = activeEntry(data.ip);
  const whitelisted = Boolean(state.whitelist[data.ip]);
  const verb = { block: 'Block', unblock: 'Unblock', whitelist: 'Whitelist', unwhitelist: 'Remove whitelist' }[data.act];
  const context = data.act === 'unblock'
    ? (entry ? `Currently blocked (${escapeHtml(entry.reason)}, ${escapeHtml(entry.scope)} scope${entry.permanent ? ', permanent' : ''}).` : 'This IP is not currently blocked.')
    : data.act === 'block'
      ? (entry ? `Already blocked (${escapeHtml(entry.reason)}). Blocking again refreshes it as a permanent API block.` : 'This IP is not blocked yet. This creates a permanent stream-API block.')
      : data.act === 'whitelist'
        ? (whitelisted ? 'This IP is already whitelisted.' : 'Whitelisted IPs skip all Shield checks.')
        : (whitelisted ? 'This IP is currently whitelisted.' : 'This IP is not whitelisted.');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Moovie Shield — ${escapeHtml(verb)} ${escapeHtml(data.ip)}</title>
<style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#12100e;color:#f5efe6;font-family:system-ui,sans-serif;padding:1.5rem}main{max-width:26rem;width:100%;border:1px solid #3a332a;border-radius:16px;padding:2rem;background:#1b1814}h1{margin:0 0 .5rem;font-size:1.4rem}.eyebrow{color:#ff7441;font-size:.7rem;letter-spacing:.14em;text-transform:uppercase;font-weight:700}code{background:#0d0b09;border:1px solid #3a332a;border-radius:8px;padding:.15rem .45rem}p{color:#cbbfa9;line-height:1.5}button{width:100%;margin-top:1rem;padding:.85rem 1rem;border:0;border-radius:10px;background:#ff5a1f;color:#180d08;font-weight:700;font-size:1rem;cursor:pointer}button:hover{background:#ff7441}.fine{font-size:.75rem;color:#8a7d68}</style></head>
<body><main><p class="eyebrow">Moovie Shield</p><h1>${escapeHtml(verb)} IP?</h1>
<p><code>${escapeHtml(data.ip)}</code></p><p>${context}</p>
<form method="post" action="/shield/action"><input type="hidden" name="token" value="${escapeHtml(token)}">
<button type="submit">${escapeHtml(verb)} ${escapeHtml(data.ip)}</button></form>
<p class="fine">This signed link expires in 7 days. If you did not expect this, close this tab — nothing happens until you press the button.</p>
</main></body></html>`;
}

function actionResultHtml(data, ok, message) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Moovie Shield — done</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#12100e;color:#f5efe6;font-family:system-ui,sans-serif;padding:1.5rem}main{max-width:26rem;width:100%;border:1px solid #3a332a;border-radius:16px;padding:2rem;background:#1b1814;text-align:center}h1{margin:0 0 .5rem;font-size:1.4rem}p{color:#cbbfa9;line-height:1.5}a{color:#ff9a70}</style></head>
<body><main><h1>${ok ? 'Done' : 'Something went wrong'}</h1><p>${escapeHtml(message)}</p><p><a href="${escapeHtml(PUBLIC_BASE)}/admin">Open Shield admin panel</a></p></main></body></html>`;
}

async function executeAction(data) {
  if (data.act === 'block') {
    const entry = await manualBlock({ ip: data.ip, scope: 'api', durationHours: 0, reason: 'discord-block', source: 'discord' });
    return `Blocked ${data.ip} on stream APIs (permanent). They can no longer use /api/watch, resolve or proxy endpoints.`;
  }
  if (data.act === 'unblock') {
    await manualUnblock(data.ip, 'discord');
    return `Unblocked ${data.ip}.`;
  }
  if (data.act === 'whitelist') {
    await setWhitelist(data.ip, true, 'discord', 'via Discord button');
    return `Whitelisted ${data.ip}. Shield checks are skipped for this IP.`;
  }
  await setWhitelist(data.ip, false, 'discord');
  return `Removed ${data.ip} from the whitelist.`;
}


// ── Health checks (down/recovery + cert/disk/memory alerts) ─────────────────
const HEALTH_ENABLED = process.env.SHIELD_HEALTH_CHECKS !== '0';
const HEALTH_INTERVAL_MS = Number(process.env.SHIELD_HEALTH_INTERVAL_MS || 60_000);
const HEALTH_FAIL_THRESHOLD = Number(process.env.SHIELD_HEALTH_FAIL_THRESHOLD || 3);
const WEB_HEALTH_URL = process.env.SHIELD_WEB_HEALTH_URL || 'http://127.0.0.1:3000/';
const API_HEALTH_URL = process.env.SHIELD_API_HEALTH_URL || 'http://127.0.0.1:4000/api/health';
const CERT_PATH = process.env.SHIELD_CERT_PATH || '/etc/letsencrypt/live/moovie.fun/cert.pem';
const healthState = {
  web: { status: 'unknown', fails: 0 },
  api: { status: 'unknown', fails: 0 },
};
const lastCondAlert = new Map();

async function healthAlert(title, color, fields) {
  await sendDiscord({
    username: 'Moovie Shield',
    embeds: [{
      title, color, fields,
      timestamp: new Date().toISOString(),
      footer: { text: 'Moovie Shield health · moovie.fun' },
    }],
  });
}

async function condAlert(key, color, title, fields) {
  const now = Date.now();
  if (now - (lastCondAlert.get(key) || 0) < 24 * 60 * 60 * 1000) return;
  lastCondAlert.set(key, now);
  logEvent({ action: 'health-alert', check: key, title });
  await healthAlert(title, color, fields);
}

const DIGEST_HHMM = process.env.SHIELD_DIGEST_UTC_HHMM || '04:00';

async function maybeDailyDigest() {
  const now = new Date();
  const hhmm = `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}`;
  const [dh, dm] = DIGEST_HHMM.split(':').map(Number);
  const mins = now.getUTCHours() * 60 + now.getUTCMinutes();
  const target = (dh || 4) * 60 + (dm || 0);
  if (mins < target || mins > target + 5) return;
  const today = now.toISOString().slice(0, 10);
  state.meta = state.meta || {};
  if (state.meta.lastDigestDate === today) return;
  state.meta.lastDigestDate = today;
  saveState(true);

  const since = Date.now() - 24 * 60 * 60 * 1000;
  const events = readRecentEvents(500).filter((e) => Date.parse(e.ts) > since);
  const byAction = {};
  for (const e of events) byAction[e.action] = (byAction[e.action] || 0) + 1;
  const site = Object.values(state.entries).filter((e) => e.scope === 'site').length;
  const api = Object.values(state.entries).filter((e) => e.scope !== 'site').length;
  logEvent({ action: 'digest', events: events.length });
  await healthAlert('Daily Shield digest', 3447003, [
    { name: 'Blocked now', value: `${Object.keys(state.entries).length} (${site} site-wide, ${api} API)`, inline: true },
    { name: 'Whitelisted', value: `${Object.keys(state.whitelist).length}`, inline: true },
    { name: 'Events (24h)', value: Object.entries(byAction).map(([k, v]) => `${k}: ${v}`).join(' · ') || 'none', inline: false },
    { name: 'Services', value: `web ${healthState.web.status} · api ${healthState.api.status}`, inline: false },
  ]);
}

async function probeUrl(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000), redirect: 'manual' });
    return res.status >= 200 && res.status < 400;
  } catch {
    return false;
  }
}

async function runHealthChecks() {
  if (!HEALTH_ENABLED) return;
  await maybeDailyDigest().catch((e) => log('digest failed:', e.message));
  for (const [name, url] of [['web', WEB_HEALTH_URL], ['api', API_HEALTH_URL]]) {
    const s = healthState[name];
    if (await probeUrl(url)) {
      if (s.status === 'down') {
        logEvent({ action: 'health-recovered', check: name });
        await healthAlert(`${name === 'web' ? 'Website' : 'Backend'} recovered`, COLOR_OK, [
          { name: 'Check', value: url, inline: false },
          { name: 'Status', value: 'Responding again', inline: true },
        ]);
      }
      s.status = 'up';
      s.fails = 0;
    } else {
      s.fails += 1;
      if (s.fails >= HEALTH_FAIL_THRESHOLD && s.status !== 'down') {
        s.status = 'down';
        logEvent({ action: 'health-down', check: name, fails: s.fails });
        await healthAlert(`${name === 'web' ? 'Website' : 'Backend'} DOWN`, COLOR_BLOCK, [
          { name: 'Check', value: url, inline: false },
          { name: 'Detail', value: `No successful response in ${s.fails} consecutive checks`, inline: false },
        ]);
      }
    }
  }

  try {
    const cert = new crypto.X509Certificate(fs.readFileSync(CERT_PATH));
    const days = (Date.parse(cert.validTo) - Date.now()) / 86_400_000;
    if (days < 3) {
      await condAlert('cert-critical', COLOR_BLOCK, 'TLS certificate expires in under 3 days', [
        { name: 'Certificate', value: CERT_PATH, inline: false },
        { name: 'Expires', value: `${cert.validTo} (${days.toFixed(1)} days)`, inline: false },
      ]);
    } else if (days < 14) {
      await condAlert('cert-warn', COLOR_WARN, 'TLS certificate expires soon', [
        { name: 'Certificate', value: CERT_PATH, inline: false },
        { name: 'Expires', value: `${cert.validTo} (${days.toFixed(1)} days)`, inline: false },
      ]);
    }
  } catch (err) {
    await condAlert('cert-read', COLOR_WARN, 'Could not read TLS certificate', [
      { name: 'Path', value: CERT_PATH, inline: false },
      { name: 'Error', value: String(err?.message || err).slice(0, 200), inline: false },
    ]);
  }

  try {
    const st = fs.statfsSync('/');
    const usedPct = 100 * (1 - (st.bavail * st.bsize) / (st.blocks * st.bsize));
    if (usedPct > 90) {
      await condAlert('disk-critical', COLOR_BLOCK, 'Disk almost full', [
        { name: 'Usage', value: `${usedPct.toFixed(1)}%`, inline: true },
      ]);
    } else if (usedPct > 80) {
      await condAlert('disk-warn', COLOR_WARN, 'Disk usage high', [
        { name: 'Usage', value: `${usedPct.toFixed(1)}%`, inline: true },
      ]);
    }
  } catch { /* statfs unavailable */ }

  const freePct = (os.freemem() / os.totalmem()) * 100;
  if (freePct < 8) {
    await condAlert('mem-critical', COLOR_BLOCK, 'Memory critically low', [
      { name: 'Free memory', value: `${freePct.toFixed(1)}%`, inline: true },
    ]);
  }
}

// ── HTTP server ──────────────────────────────────────────────────────────────
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 64 * 1024) { reject(new Error('body too large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(body);
}
function sendHtml(res, status, html) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(html);
}

async function handle(req, res) {
  const url = new URL(req.url || '/', 'http://localhost');
  const route = url.pathname;

  if (route === '/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, service: 'moovie-shield', blocked: Object.keys(state.entries).length, checks: { web: healthState.web.status, api: healthState.api.status } });
  }

  // Public action pages (reached via Discord URL buttons through nginx).
  if (route === '/shield/action') {
    if (req.method === 'GET') {
      const token = url.searchParams.get('token') || '';
      const page = actionPageHtml(token);
      if (!page) return sendHtml(res, 410, actionResultHtml(null, false, 'This Shield link is invalid or expired. Open the admin panel to manage IPs.'));
      return sendHtml(res, 200, page);
    }
    if (req.method === 'POST') {
      let token = '';
      const contentType = String(req.headers['content-type'] || '');
      if (contentType.includes('application/x-www-form-urlencoded')) {
        const body = await readBody(req).catch(() => '');
        token = new URLSearchParams(body).get('token') || '';
      } else {
        try { token = JSON.parse(await readBody(req))?.token || ''; } catch { token = ''; }
      }
      const data = verifyActionToken(token);
      if (!data) return sendHtml(res, 410, actionResultHtml(null, false, 'This Shield link is invalid or expired. Open the admin panel to manage IPs.'));
      const message = await executeAction(data);
      return sendHtml(res, 200, actionResultHtml(data, true, message));
    }
    res.writeHead(405);
    return res.end();
  }

  // Everything below requires the shared secret (apps / admin backend / fail2ban helper).
  const provided = String(req.headers['x-shield-secret'] || '');
  if (!timingSafeEqualStr(provided, SECRET)) {
    return sendJson(res, 401, { error: 'shield secret required' });
  }

  if (route === '/event' && req.method === 'POST') {
    let event;
    try { event = JSON.parse(await readBody(req)); } catch { return sendJson(res, 400, { error: 'invalid json' }); }
    rememberAppEvent(String(event.ip || ''), pathClassFor(event));
    const result = await evaluate(event);
    return sendJson(res, 200, result);
  }

  if (route === '/check' && req.method === 'GET') {
    const ip = url.searchParams.get('ip') || '';
    return sendJson(res, 200, { ip, entry: activeEntry(ip), whitelisted: isWhitelisted(ip) });
  }

  if (route === '/admin/blocked' && req.method === 'GET') {
    pruneExpired();
    return sendJson(res, 200, {
      entries: Object.values(state.entries).filter((e) => activeEntry(e.ip)).sort((a, b) => String(b.blockedAt).localeCompare(String(a.blockedAt))),
      whitelist: Object.values(state.whitelist),
      summary: {
        blocked: Object.keys(state.entries).length,
        siteBlocked: Object.values(state.entries).filter((e) => e.scope === 'site').length,
        whitelisted: Object.keys(state.whitelist).length,
      },
    });
  }

  if (route === '/admin/events' && req.method === 'GET') {
    const limit = Number(url.searchParams.get('limit') || 50);
    return sendJson(res, 200, { events: readRecentEvents(limit) });
  }

  if (route === '/admin/block' && req.method === 'POST') {
    let body;
    try { body = JSON.parse(await readBody(req)); } catch { return sendJson(res, 400, { error: 'invalid json' }); }
    if (!isValidTarget(body.ip)) return sendJson(res, 400, { error: 'Invalid IP or CIDR.' });
    const entry = await manualBlock({
      ip: body.ip,
      scope: body.scope === 'api' ? 'api' : 'site',
      durationHours: body.durationHours,
      reason: String(body.reason || 'manual-block').slice(0, 120),
      source: 'panel',
    });
    return sendJson(res, 200, { entry });
  }

  if (route === '/admin/unblock' && req.method === 'POST') {
    let body;
    try { body = JSON.parse(await readBody(req)); } catch { return sendJson(res, 400, { error: 'invalid json' }); }
    if (!isValidTarget(body.ip)) return sendJson(res, 400, { error: 'Invalid IP or CIDR.' });
    await manualUnblock(body.ip, 'panel');
    return sendJson(res, 200, { ok: true });
  }

  if (route === '/admin/whitelist' && req.method === 'POST') {
    let body;
    try { body = JSON.parse(await readBody(req)); } catch { return sendJson(res, 400, { error: 'invalid json' }); }
    if (!isValidTarget(body.ip)) return sendJson(res, 400, { error: 'Invalid IP or CIDR.' });
    await setWhitelist(body.ip, body.enabled !== false, 'panel', String(body.note || '').slice(0, 120));
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'not found' });
}

loadState();
pruneExpired();
clearLegacyAutomaticSiteBlocks();
clearAutomaticBlocks();
saveState(true);
regenerateNginxBlocklist();
for (const entry of Object.values(state.entries)) {
  if (entry.scope === 'site') firewallSync(entry.ip, true);
}
if (HEALTH_ENABLED) {
  setTimeout(() => { runHealthChecks().catch((e) => log('health check failed:', e.message)); }, 10_000).unref?.();
  setInterval(() => { runHealthChecks().catch((e) => log('health check failed:', e.message)); }, HEALTH_INTERVAL_MS).unref?.();
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((err) => {
    log('request failed:', err.message);
    if (!res.headersSent) sendJson(res, 500, { error: 'shield error' });
    else res.end();
  });
});
server.listen(PORT, HOST, () => {
  log(`listening on http://${HOST}:${PORT} (blocked: ${Object.keys(state.entries).length}, whitelist: ${Object.keys(state.whitelist).length})`);
});
watchNginxLog();
setInterval(() => {
  if (pruneExpired()) {
    saveState(true);
    regenerateNginxBlocklist();
  }
}, 60_000).unref?.();
