// Express-side Shield client. Reads the guard-owned blocklist file and
// reports signals to the guard daemon (security/guard.mjs).
// Env: SHIELD_SECRET, SHIELD_URL, SHIELD_STATE_FILE.

import fs from 'node:fs';
import { isIP } from 'node:net';

const BOT_UA = /(curl|wget|python-requests|python-httpx|httpx|go-http-client|java\/|okhttp|scrapy|sqlmap|nikto|nmap|masscan|zgrab|hydra|gobuster|ffuf|feroxbuster|dirbuster|burpsuite|postman|insomnia|axios\/|node-fetch|undici|libwww-perl|httpclient|headlesschrome|headlesschromium|phantomjs|lightpanda|crawler|spider|\bbot\b)/i;
const SCRIPT_UA = /(headlesschrome|headlesschromium|phantomjs|lightpanda|curl|wget|python-requests|python-httpx|httpx|go-http-client|scrapy|sqlmap|nikto|nmap|masscan|zgrab|hydra|gobuster|ffuf|feroxbuster|dirbuster|burpsuite|postman|insomnia|axios\/|node-fetch|undici|okhttp|java\/|libwww-perl|httpclient)/i;
const CRAWLER_UA = /(googlebot|bingbot|duckduckbot|applebot|yandexbot|mojeekbot|kagibot|baiduspider|facebookexternalhit|twitterbot|linkedinbot|slackbot|discordbot|telegrambot|whatsapp)/i;
const BROWSER_LIKE_UA = /(Mozilla|Opera|AppleWebKit|Tizen|webOS|SmartTV|SMART-TV|HbbTV|AppleTV|CrKey|Viera|NetCast|PlayStation|Xbox|Nintendo|Android TV)/i;
const SCANNER_PATH = /(^|\/)(\.env(\..*)?|\.git(\/|$)|wp-admin|wp-login|wp-content|xmlrpc\.php|phpmyadmin|pma\/|adminer|cgi-bin|actuator|solr\/|\.aws\/|\.dockerenv|\.svn\/|\.hg\/|vendor\/phpunit|eval-stdin|\.php(\?|$)|shell\.php|config\.php|credentials)/i;
const ALWAYS_WHITELISTED = new Set(['127.0.0.1', '::1']);
const DEPLOY_PATH = '/api/deploy';

let cached = null;

function readState() {
  const file = process.env.SHIELD_STATE_FILE || '/var/lib/moovie-shield/blocked.json';
  try {
    const stat = fs.statSync(file);
    if (cached && cached.mtimeMs === stat.mtimeMs) return cached.data;
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    cached = {
      mtimeMs: stat.mtimeMs,
      data: {
        entries: parsed?.entries && typeof parsed.entries === 'object' ? parsed.entries : {},
        whitelist: parsed?.whitelist && typeof parsed.whitelist === 'object' ? parsed.whitelist : {},
      },
    };
    return cached.data;
  } catch {
    return { entries: {}, whitelist: {} };
  }
}

export function shieldClientIp(req) {
  const realIp = String(req.headers['x-real-ip'] || '').split(',')[0].trim();
  if (isIP(realIp)) return realIp;
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).find((s) => isIP(s));
  if (forwarded) return forwarded;
  return isIP(req.ip) ? req.ip : 'unknown';
}

export function shieldIsBlocked(ip, pathOnly = '') {
  if (!ip || ALWAYS_WHITELISTED.has(ip)) return false;
  const { entries, whitelist } = readState();
  if (whitelist[ip]) return false;
  const entry = entries[ip];
  if (!entry) return false;
  if (entry.expiresAt && Date.parse(entry.expiresAt) <= Date.now()) return false;
  // API-scoped Shield blocks only cover the movie stream resolver. They must
  // not lock users out of sign-in, comments, or other account APIs.
  return entry.scope !== 'api' || pathOnly === '/api/vumeto';
}

function buildEvent(req, kind, meta = {}) {
  const host = String(req.headers.host || '');
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || (host && !host.includes('127.0.0.1') && !host.startsWith('localhost') ? 'https' : 'http');
  const path = req.originalUrl || req.url || '';
  return {
    ip: shieldClientIp(req),
    kind,
    method: req.method,
    host,
    url: host ? `${proto}://${host}${path.startsWith('/') ? path : `/${path}`}` : '',
    path,
    ua: String(req.headers['user-agent'] || ''),
    origin: String(req.headers.origin || ''),
    referer: String(req.headers.referer || ''),
    secFetchMode: String(req.headers['sec-fetch-mode'] || ''),
    source: 'app',
    meta,
  };
}

export async function shieldReport(req, kind, meta = {}) {
  const secret = process.env.SHIELD_SECRET || '';
  if (!secret) return null;
  const url = `${(process.env.SHIELD_URL || 'http://127.0.0.1:4010').replace(/\/$/, '')}/event`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-shield-secret': secret },
      body: JSON.stringify(buildEvent(req, kind, meta)),
      signal: AbortSignal.timeout(700),
    });
    return await res.json().catch(() => null);
  } catch {
    return null;
  }
}

export async function shieldCallGuard(method, pathName, body) {
  const secret = process.env.SHIELD_SECRET || '';
  if (!secret) throw new Error('Shield is not configured on the backend.');
  const url = `${(process.env.SHIELD_URL || 'http://127.0.0.1:4010').replace(/\/$/, '')}${pathName}`;
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', 'x-shield-secret': secret },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(3000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Shield request failed (${res.status}).`);
  return data;
}

// Global /api middleware: site blocks, stream-only API blocks, scanner paths + bot UAs.
// /api/vumeto additionally consults the guard on every request so pace and
// enumeration scoring applies (one low-volume stream resolver).
export async function shieldMiddleware(req, res, next) {
  try {
    const ip = shieldClientIp(req);
    const pathOnly = String(req.path || '').split('?')[0];
    if (!pathOnly.startsWith('/api')) return next();
    if (pathOnly === DEPLOY_PATH) return next();
    const { whitelist } = readState();
    if (ALWAYS_WHITELISTED.has(ip) || whitelist[ip]) return next();
    if (shieldIsBlocked(ip, pathOnly)) {
      return res.status(403).json({ error: 'Blocked.' });
    }

    let decoded = pathOnly;
    try { decoded = decodeURIComponent(decoded); } catch { /* keep raw */ }
    const ua = String(req.headers['user-agent'] || '');
    const scannerHit = SCANNER_PATH.test(decoded);
    // Missing-UA alone never blocks API routes here (old TV webviews); the
    // guard scores it, and /api/vumeto below still consults the guard.
    const botHit = BOT_UA.test(ua) && !BROWSER_LIKE_UA.test(ua);

    if (pathOnly === '/api/vumeto') {
      const allowedHosts = new Set((process.env.SHIELD_ALLOWED_HOSTS || 'moovie.fun,www.moovie.fun,lightspeed.moovie.fun').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean));
      const originHost = (() => { try { return new URL(String(req.headers.origin || '')).hostname.toLowerCase(); } catch { return null; } })();
      if (originHost && !allowedHosts.has(originHost)) {
        void shieldReport(req, 'vumeto', {});
        return res.status(403).json({ success: false, error: 'Blocked.' });
      }
      const result = await shieldReport(req, 'vumeto', {
        tmdbId: String(req.query.tmdbId || ''),
        type: String(req.query.type || ''),
      });
      if (result?.action === 'blocked') {
        return res.status(403).json({ success: false, error: 'Blocked.' });
      }
      if (scannerHit || SCRIPT_UA.test(ua) || CRAWLER_UA.test(ua) || (botHit && ua.trim().length >= 8)) {
        return res.status(403).json({ success: false, error: 'Blocked.' });
      }
      return next();
    }

    if (scannerHit) {
      void shieldReport(req, 'edge', {});
      return res.status(403).json({ error: 'Blocked.' });
    }
    if (botHit) {
      void shieldReport(req, 'api', {});
      return res.status(403).json({ error: 'Blocked.' });
    }
    return next();
  } catch {
    return next();
  }
}
