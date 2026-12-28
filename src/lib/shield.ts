import fs from 'node:fs';
import { isIP } from 'node:net';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

// Server-only Shield client. The guard daemon (security/guard.mjs) is the
// single writer of the shared blocklist; this module reads it and reports
// request signals. Env: SHIELD_SECRET, SHIELD_URL, SHIELD_STATE_FILE,
// SHIELD_ALLOWED_HOSTS.

export type ShieldKind =
  | 'watch'
  | 'watch-subtitle'
  | 'luffy-resolve'
  | 'luffy-proxy'
  | 'rayquaza-resolve'
  | 'rayquaza-proxy'
  | 'introdb'
  | 'anilist'
  | 'anime-resolve'
  | 'stream-proxy'
  | 'vumeto';

const STRICT_KINDS = new Set<ShieldKind>(['watch', 'watch-subtitle', 'luffy-resolve', 'rayquaza-resolve', 'introdb', 'anilist', 'anime-resolve', 'vumeto']);
const SEGMENT_KINDS = new Set<ShieldKind>(['luffy-proxy', 'rayquaza-proxy', 'stream-proxy']);
const JSON_KINDS = new Set<ShieldKind>(['watch', 'watch-subtitle', 'luffy-resolve', 'rayquaza-resolve', 'introdb', 'vumeto']);

const BOT_UA = /(curl|wget|python-requests|python-httpx|httpx|go-http-client|java\/|okhttp|scrapy|sqlmap|nikto|nmap|masscan|zgrab|hydra|gobuster|ffuf|feroxbuster|dirbuster|burpsuite|postman|insomnia|axios\/|node-fetch|undici|libwww-perl|httpclient|headlesschrome|headlesschromium|phantomjs|lightpanda|crawler|spider|\bbot\b)/i;
const SCRIPT_UA = /(headlesschrome|headlesschromium|phantomjs|lightpanda|curl|wget|python-requests|python-httpx|httpx|go-http-client|scrapy|sqlmap|nikto|nmap|masscan|zgrab|hydra|gobuster|ffuf|feroxbuster|dirbuster|burpsuite|postman|insomnia|axios\/|node-fetch|undici|okhttp|java\/|libwww-perl|httpclient)/i;
const CRAWLER_UA = /(googlebot|bingbot|duckduckbot|applebot|yandexbot|mojeekbot|kagibot|baiduspider|facebookexternalhit|twitterbot|linkedinbot|slackbot|discordbot|telegrambot|whatsapp)/i;
const BROWSER_LIKE_UA = /(Mozilla|Opera|AppleWebKit|Tizen|webOS|SmartTV|SMART-TV|HbbTV|AppleTV|CrKey|Viera|NetCast|PlayStation|Xbox|Nintendo|Android TV)/i;
const SCANNER_PATH = /(^|\/)(\.env(\..*)?|\.git(\/|$)|wp-admin|wp-login|wp-content|xmlrpc\.php|phpmyadmin|pma\/|adminer|cgi-bin|actuator|solr\/|\.aws\/|\.dockerenv|\.svn\/|\.hg\/|vendor\/phpunit|eval-stdin|\.php(\?|$)|shell\.php|config\.php|credentials)/i;

const alwaysWhitelisted = new Set(['127.0.0.1', '::1']);

function allowedHosts(): Set<string> {
  return new Set(
    (process.env.SHIELD_ALLOWED_HOSTS || 'moovie.fun,www.moovie.fun,lightspeed.moovie.fun')
      .split(',').map((h) => h.trim().toLowerCase()).filter(Boolean),
  );
}

interface BlockEntry {
  ip: string;
  scope?: string;
  permanent?: boolean;
  expiresAt?: string | null;
  reason?: string;
}

let cachedState: { mtimeMs: number; entries: Record<string, BlockEntry>; whitelist: Record<string, unknown> } | null = null;

function readShieldState(): { entries: Record<string, BlockEntry>; whitelist: Record<string, unknown> } {
  const file = process.env.SHIELD_STATE_FILE || '/var/lib/moovie-shield/blocked.json';
  try {
    const stat = fs.statSync(file);
    if (cachedState && cachedState.mtimeMs === stat.mtimeMs) {
      return { entries: cachedState.entries, whitelist: cachedState.whitelist };
    }
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as { entries?: Record<string, BlockEntry>; whitelist?: Record<string, unknown> };
    cachedState = {
      mtimeMs: stat.mtimeMs,
      entries: parsed?.entries && typeof parsed.entries === 'object' ? parsed.entries : {},
      whitelist: parsed?.whitelist && typeof parsed.whitelist === 'object' ? parsed.whitelist : {},
    };
    return { entries: cachedState.entries, whitelist: cachedState.whitelist };
  } catch {
    return { entries: {}, whitelist: {} };
  }
}

function isCleanEntry(entry: BlockEntry | undefined): boolean {
  if (!entry) return false;
  if (!entry.expiresAt) return true;
  return Date.parse(entry.expiresAt) > Date.now();
}

export function getClientIp(request: NextRequest): string {
  const realIp = request.headers.get('x-real-ip')?.trim().split(',')[0]?.trim() || '';
  if (isIP(realIp)) return realIp;
  const forwarded = request.headers.get('x-forwarded-for')?.split(',').map((s) => s.trim()).find((s) => isIP(s));
  if (forwarded) return forwarded;
  return 'unknown';
}

function hostOf(value: string | null): string | null {
  if (!value) return null;
  try { return new URL(value).hostname.toLowerCase(); } catch { return null; }
}

/** Echo back an allowed CORS origin (never `*`); null when the origin is not ours. */
export function allowedCorsOrigin(request: NextRequest): string | null {
  const origin = request.headers.get('origin');
  if (!origin) return null;
  const host = hostOf(origin);
  if (!host || !allowedHosts().has(host)) return null;
  return origin;
}

export interface ShieldMeta {
  tmdbId?: string;
  type?: string;
  rateLimited?: boolean;
  probe?: 'private-target' | 'rejected-target';
}

function buildEvent(request: NextRequest, kind: ShieldKind, meta: ShieldMeta) {
  const host = request.headers.get('host') || request.nextUrl.host;
  const forwardedProto = (request.headers.get('x-forwarded-proto') || '').split(',')[0]?.trim();
  const proto = forwardedProto || (host && !host.includes('127.0.0.1') && !host.startsWith('localhost') ? 'https' : 'http');
  return {
    ip: getClientIp(request),
    kind,
    method: request.method,
    host,
    url: `${proto}://${host}${request.nextUrl.pathname}${request.nextUrl.search}`,
    path: `${request.nextUrl.pathname}${request.nextUrl.search}`,
    ua: request.headers.get('user-agent') || '',
    origin: request.headers.get('origin') || '',
    referer: request.headers.get('referer') || '',
    secFetchMode: request.headers.get('sec-fetch-mode') || '',
    source: 'app',
    meta,
  };
}

export async function reportShield(request: NextRequest, kind: ShieldKind, meta: ShieldMeta = {}): Promise<void> {
  const secret = process.env.SHIELD_SECRET || '';
  if (!secret) return;
  const url = `${(process.env.SHIELD_URL || 'http://127.0.0.1:4010').replace(/\/$/, '')}/event`;
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-shield-secret': secret },
      body: JSON.stringify(buildEvent(request, kind, meta)),
      signal: AbortSignal.timeout(700),
    });
  } catch {
    // Guard is best-effort reporting; local checks below still apply.
  }
}

function forbidden(kind: ShieldKind): NextResponse {
  if (JSON_KINDS.has(kind)) {
    return NextResponse.json(
      { success: false, error: 'Blocked.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  return new NextResponse('Forbidden', { status: 403, headers: { 'Cache-Control': 'no-store' } });
}

/**
 * Returns a 403 response when the request must be blocked, otherwise null.
 * Strict kinds always consult the guard (low volume: one per title).
 * Segment kinds only call the guard on suspicious signals (high volume).
 */
export async function shieldGuard(request: NextRequest, kind: ShieldKind, meta: ShieldMeta = {}): Promise<NextResponse | null> {
  const ip = getClientIp(request);
  const { entries, whitelist } = readShieldState();
  if (alwaysWhitelisted.has(ip) || whitelist[ip]) return null;
  if (isIP(ip) && isCleanEntry(entries[ip])) return forbidden(kind);

  const ua = request.headers.get('user-agent') || '';
  const origin = request.headers.get('origin') || '';
  const referer = request.headers.get('referer') || '';
  const originHost = hostOf(origin);
  const refererHost = hostOf(referer);
  const hosts = allowedHosts();
  const foreignOrigin = Boolean(originHost && !hosts.has(originHost));
  const foreignReferer = Boolean(refererHost && !hosts.has(refererHost));
  const missingOriginReferer = !origin && !referer;

  let decodedPath = request.nextUrl.pathname;
  try { decodedPath = decodeURIComponent(decodedPath); } catch { /* keep raw */ }

  const missingUa = ua.trim().length < 8;
  const browserLike = BROWSER_LIKE_UA.test(ua);
  // Old TV / embedded browsers may send no UA on media fetches and may lack
  // Sec-Fetch / Referer headers — never hard-block those alone on segments.
  const localHard =
    SCANNER_PATH.test(decodedPath) ||
    SCRIPT_UA.test(ua) ||
    CRAWLER_UA.test(ua) ||
    (BOT_UA.test(ua) && !browserLike) ||
    foreignOrigin ||
    (foreignReferer && STRICT_KINDS.has(kind));

  const secret = process.env.SHIELD_SECRET || '';
  const guardUrl = `${(process.env.SHIELD_URL || 'http://127.0.0.1:4010').replace(/\/$/, '')}/event`;
  const suspiciousSegment = SEGMENT_KINDS.has(kind)
    && (localHard || missingUa || missingOriginReferer || foreignReferer || meta.probe || meta.rateLimited);

  if (STRICT_KINDS.has(kind) || suspiciousSegment) {
    if (secret) {
      try {
        const res = await fetch(guardUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-shield-secret': secret },
          body: JSON.stringify(buildEvent(request, kind, meta)),
          signal: AbortSignal.timeout(700),
        });
        const data = await res.json().catch(() => null) as { action?: string } | null;
        if (data?.action === 'blocked') return forbidden(kind);
      } catch {
        if (localHard) {
          void reportShield(request, kind, meta);
          return forbidden(kind);
        }
      }
    }
    if (localHard) return forbidden(kind);
    return null;
  }

  // Segment kinds, clean request: local checks only, no guard round-trip.
  if (localHard) {
    void reportShield(request, kind, meta);
    return forbidden(kind);
  }
  if (foreignReferer) {
    void reportShield(request, kind, meta);
    return forbidden(kind);
  }
  return null;
}

/** Lexically classify a proxy `url` param for SSRF-probe reporting (no DNS). */
export function classifyProxyTarget(raw: string): 'private-target' | 'invalid' | null {
  if (!raw) return 'invalid';
  let url: URL;
  try { url = new URL(raw); } catch { return 'invalid'; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'private-target';
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return 'private-target';
  if (host === '169.254.169.254' || host === '100.100.100.200' || host === 'fd00:ec2::254' || host === 'metadata.google.internal') return 'private-target';
  const family = isIP(host);
  if (family === 4) {
    const [a, b] = host.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 0 || b === 168)) || (a === 198 && (b === 18 || b === 19))) {
      return 'private-target';
    }
  }
  if (family === 6 && !/^[23]/i.test(host)) return 'private-target';
  return null;
}
