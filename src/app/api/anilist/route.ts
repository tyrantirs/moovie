import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { shieldGuard, reportShield } from '@/lib/shield';
import { isRateLimited } from '@/lib/serverRateLimit';
import tmdbClient from '@/lib/tmdb';

// AniList proxy for the Anime section. The AniList OAuth client secret
// (ANILIST_CLIENT_ID / ANILIST_CLIENT_SECRET, server env only) is exchanged
// for a bearer token here and never reaches the browser. AniList IDs are
// enriched with TMDB IDs so cards can link into the existing detail/player
// pages and streaming servers.

export const dynamic = 'force-dynamic';

const ANILIST_GRAPHQL = 'https://graphql.anilist.co';
const ANILIST_TOKEN_URL = 'https://anilist.co/api/v2/oauth/token';

let tokenCache: { token: string; expiresAt: number } | null = null;

// AniList responses are identical for every visitor: cache 5 minutes in
// memory (plus the fastcdn nginx/Cloudflare edge cache in front of this
// route) so AniList API calls stay far below rate limits.
const RESPONSE_CACHE_MS = 5 * 60 * 1000;
const FAILURE_CACHE_MS = 20 * 1000;
const DISK_CACHE_FILE =
  process.env.ANILIST_CACHE_FILE || '/var/lib/moovie/anilist-cache.json';
const DISK_CACHE_MAX_MS = 24 * 60 * 60 * 1000;
const responseCache = new Map<string, { at: number; body: unknown }>();
const failureCache = new Map<string, number>();
let rateLimitedUntil = 0;

function loadDiskCache(): void {
  try {
    const raw = fs.readFileSync(DISK_CACHE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, { at?: unknown; body?: unknown }>;
    const now = Date.now();
    for (const [key, entry] of Object.entries(parsed)) {
      if (
        entry &&
        typeof entry.at === 'number' &&
        now - entry.at < DISK_CACHE_MAX_MS &&
        entry.body &&
        typeof entry.body === 'object'
      ) {
        responseCache.set(key, { at: entry.at, body: entry.body });
      }
    }
  } catch {
    // No cache yet (or unreadable) — start cold.
  }
}

function persistDiskCache(): void {
  try {
    const now = Date.now();
    const out: Record<string, { at: number; body: unknown }> = {};
    for (const [key, entry] of responseCache) {
      if (now - entry.at < DISK_CACHE_MAX_MS) out[key] = entry;
    }
    fs.mkdirSync(path.dirname(DISK_CACHE_FILE), { recursive: true });
    const tmp = `${DISK_CACHE_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(out));
    fs.renameSync(tmp, DISK_CACHE_FILE);
  } catch {
    // Cache persistence is best-effort.
  }
}

loadDiskCache();
type AniListResult =
  | { kind: 'ok'; body: unknown }
  | { kind: 'stale'; body: unknown }
  | { kind: 'error'; status: number; error: string };

const inFlight = new Map<string, Promise<AniListResult>>();

function json(body: unknown, init?: { status?: number; stale?: boolean; retryAfter?: number }) {
  const headers: Record<string, string> = {
    'Cache-Control': 'public, max-age=60, s-maxage=300',
    'Access-Control-Allow-Origin': '*',
  };
  if (init?.stale) headers['X-Stale'] = '1';
  if (init?.retryAfter) headers['Retry-After'] = String(init.retryAfter);
  return NextResponse.json(body, { status: init?.status ?? 200, headers });
}
let tokenPromise: Promise<string | null> | null = null;

async function getAniListToken(): Promise<string | null> {
  const clientId = process.env.ANILIST_CLIENT_ID || '';
  const clientSecret = process.env.ANILIST_CLIENT_SECRET || '';
  if (!clientId || !clientSecret) return null;
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.token;
  if (!tokenPromise) {
    tokenPromise = (async () => {
      try {
        const res = await fetch(ANILIST_TOKEN_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret }),
          signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) return null;
        const data = await res.json().catch(() => null) as { access_token?: string; expires_in?: number } | null;
        if (!data?.access_token) return null;
        tokenCache = {
          token: data.access_token,
          expiresAt: Date.now() + Math.max(60, (data.expires_in || 3600) - 120) * 1000,
        };
        return data.access_token;
      } catch {
        return null;
      } finally {
        tokenPromise = null;
      }
    })();
  }
  return tokenPromise;
}

// AniList's filter builder misbehaves when optional filter args are
// present-but-null alongside status_not (results collapse to ~0), so the
// query is built with ONLY the filters actually in use. Variables for
// absent filters are likewise omitted entirely.
function buildQuery(flags: { format: boolean; genres: boolean; tags: boolean; yearMin: boolean; yearMax: boolean; releasedOnly: boolean }): string {
  const varDefs = ['$page: Int', '$perPage: Int', '$sort: [MediaSort]'];
  const args = ['type: ANIME', 'sort: $sort', 'isAdult: false'];
  if (flags.format) { varDefs.push('$format: MediaFormat'); args.push('format: $format'); }
  if (flags.genres) { varDefs.push('$genre_in: [String]'); args.push('genre_in: $genre_in'); }
  if (flags.tags) { varDefs.push('$tag_in: [String]'); args.push('tag_in: $tag_in'); }
  if (flags.yearMin) { varDefs.push('$startDate_greater: FuzzyDateInt'); args.push('startDate_greater: $startDate_greater'); }
  if (flags.yearMax) { varDefs.push('$startDate_lesser: FuzzyDateInt'); args.push('startDate_lesser: $startDate_lesser'); }
  if (flags.releasedOnly) {
    varDefs.push('$status_not: MediaStatus', '$episodes_greater: Int');
    args.push('status_not: $status_not', 'episodes_greater: $episodes_greater');
  }
  return `
query (${varDefs.join(', ')}) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage currentPage lastPage }
    media(${args.join(', ')}) {
      id
      title { romaji english native }
      format
      seasonYear
      startDate { year month day }
      averageScore
      popularity
      episodes
      duration
      coverImage { large extraLarge }
      bannerImage
      genres
      status
    }
  }
}
`;
}


const LISTS: Record<string, { sort: string[]; format: string | null }> = {
  trending: { sort: ['TRENDING_DESC', 'POPULARITY_DESC'], format: null },
  popular: { sort: ['POPULARITY_DESC'], format: null },
  top: { sort: ['SCORE_DESC'], format: null },
  movies: { sort: ['POPULARITY_DESC'], format: 'MOVIE' },
};

interface AniListMedia {
  id: number;
  title: { romaji?: string; english?: string | null; native?: string };
  format?: string | null;
  seasonYear?: number | null;
  startDate?: { year?: number | null } | null;
  averageScore?: number | null;
  popularity?: number | null;
  episodes?: number | null;
  duration?: number | null;
  status?: string | null;
  coverImage?: { large?: string | null; extraLarge?: string | null } | null;
  bannerImage?: string | null;
  genres?: string[] | null;
}

const tmdbIdCache = new Map<number, number | null>();
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

async function resolveTmdbId(kind: 'movie' | 'tv', media: AniListMedia): Promise<number | null> {
  if (tmdbIdCache.has(media.id)) return tmdbIdCache.get(media.id) ?? null;
  const titles = [media.title?.english, media.title?.romaji, media.title?.native].filter(Boolean) as string[];
  const year = media.startDate?.year || media.seasonYear || null;
  let found: number | null = null;
  for (const query of titles) {
    try {
      const res = await tmdbClient.get(`3/search/${kind}`, { params: { query, page: 1 } });
      const results = (res.data?.results ?? []) as Array<Record<string, unknown>>;
      const exact = results.find((r) => {
        const names = [r.title, r.name, r.original_title, r.original_name].filter(Boolean).map((n) => normalize(String(n)));
        return titles.some((t) => names.includes(normalize(t)));
      });
      const byYear = !exact && year
        ? results.find((r) => {
            const raw = String(r.release_date || r.first_air_date || '').slice(0, 4);
            const y = parseInt(raw, 10);
            return Number.isFinite(y) && Math.abs(y - year) <= 1;
          })
        : undefined;
      const pick = exact || byYear || results[0];
      if (pick && typeof pick.id === 'number') { found = pick.id; break; }
    } catch {
      // try the next title variant
    }
  }
  tmdbIdCache.set(media.id, found);
  return found;
}

export async function GET(request: NextRequest) {
  const blocked = await shieldGuard(request, 'anilist');
  if (blocked) return blocked;
  if (isRateLimited(request, 'anilist', 60, 60_000)) {
    void reportShield(request, 'anilist', { rateLimited: true });
    return json({ success: false, error: 'Too many requests. Try again shortly.' }, { status: 429 });
  }

  const listName = request.nextUrl.searchParams.get('list') || 'trending';
  const list = LISTS[listName] || LISTS.trending;
  const page = Math.min(500, Math.max(1, Number(request.nextUrl.searchParams.get('page') || 1) || 1));

  // Optional filters (validated against allow-lists; invalid values ignored)
  const ALLOWED_GENRES = new Set(['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mahou Shoujo', 'Mecha', 'Music', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller']);
  const genres = (request.nextUrl.searchParams.get('genres') || '')
    .split(',').map((g) => g.trim()).filter((g) => ALLOWED_GENRES.has(g)).slice(0, 5);
  const ALLOWED_TAGS = new Set(['Shounen', 'Seinen', 'Shoujo', 'Josei', 'Isekai', 'Magic', 'School', 'Mecha', 'Cyberpunk', 'Post-Apocalyptic', 'Time Travel', 'Space', 'Military', 'Samurai', 'Historical', 'Detective', 'Survival', 'Tragedy', 'Vampire', 'Zombie', 'Super Power', 'Demons', 'Swordplay', 'Gore', 'Urban Fantasy', 'Kaiju', 'Revenge', 'Anti-Hero']);
  const tags = (request.nextUrl.searchParams.get('tags') || '')
    .split(',').map((tg) => tg.trim()).filter((tg) => ALLOWED_TAGS.has(tg)).slice(0, 5);
  const ALLOWED_FORMATS = new Set(['TV', 'TV_SHORT', 'MOVIE', 'OVA', 'ONA', 'SPECIAL']);
  const formatParam = request.nextUrl.searchParams.get('format') || '';
  const format = ALLOWED_FORMATS.has(formatParam) ? formatParam : list.format;
  const ALLOWED_SORTS = new Set(['POPULARITY_DESC', 'SCORE_DESC', 'TRENDING_DESC', 'START_DATE_DESC', 'START_DATE_ASC']);
  const sortParam = request.nextUrl.searchParams.get('sort') || '';
  const sort = ALLOWED_SORTS.has(sortParam) ? [sortParam] : list.sort;
  const yearMinRaw = parseInt(request.nextUrl.searchParams.get('yearMin') || '', 10);
  const yearMaxRaw = parseInt(request.nextUrl.searchParams.get('yearMax') || '', 10);
  const yearMin = Number.isFinite(yearMinRaw) ? Math.min(2100, Math.max(1950, yearMinRaw)) : null;
  const yearMax = Number.isFinite(yearMaxRaw) ? Math.min(2100, Math.max(1950, yearMaxRaw)) : null;
  // Popular/Top/Movies show released titles only. AniList popularity is
  // dominated by NOT_YET_RELEASED hype titles (many with null dates, which
  // slip past date filters), so filter at query level via status/episodes.
  const releasedOnly = listName === 'popular' || listName === 'top' || listName === 'movies';
  const startDateLesser = yearMax !== null ? (yearMax + 1) * 10000 + 1 : null;

  const cacheKey = `${listName}|${page}|${genres.join(',')}|${tags.join(',')}|${format}|${sort.join(',')}|${yearMin}|${yearMax}`;
  const cached = responseCache.get(cacheKey);
  if (cached && Date.now() - cached.at < RESPONSE_CACHE_MS) {
    return json(cached.body);
  }

  const fail = (status: number, error: string): AniListResult => {
    failureCache.set(cacheKey, Date.now());
    if (cached) return { kind: 'stale', body: cached.body };
    return { kind: 'error', status, error };
  };

  if (cached && Date.now() < rateLimitedUntil) {
    return json(cached.body, { stale: true });
  }

  if (!cached) {
    const lastFail = failureCache.get(cacheKey);
    if (lastFail && Date.now() - lastFail < FAILURE_CACHE_MS) {
      return json(
        { success: false, error: 'AniList is rate-limiting us. Try again in a few seconds.' },
        { status: 502, retryAfter: 20 },
      );
    }
  } else {
    const lastFail = failureCache.get(cacheKey);
    if (lastFail && Date.now() - lastFail < FAILURE_CACHE_MS) return json(cached.body, { stale: true });
  }

  const toResponse = (result: AniListResult) => {
    if (result.kind === 'ok') return json(result.body);
    if (result.kind === 'stale') return json(result.body, { stale: true });
    return json({ success: false, error: result.error }, { status: result.status, retryAfter: 20 });
  };

  const pending = inFlight.get(cacheKey);
  if (pending) return toResponse(await pending);

  const work = (async (): Promise<AniListResult> => {
  try {
    const token = await getAniListToken();
    const res = await fetch(ANILIST_GRAPHQL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        query: buildQuery({ format: !!format, genres: genres.length > 0, tags: tags.length > 0, yearMin: yearMin !== null, yearMax: yearMax !== null, releasedOnly }),
        // AniList rejects explicit nulls for genre_in/startDate_* variables
        // ("Illegal operator and value combination") — omit unset filters.
        // AniList startDate filters are exclusive YYYYMMDD ints; client
        // ranges are inclusive years, so widen by the boundary year.
        variables: {
          page,
          perPage: 24,
          sort,
          ...(format ? { format } : {}),
          ...(genres.length ? { genre_in: genres } : {}),
          ...(tags.length ? { tag_in: tags } : {}),
          ...(yearMin !== null ? { startDate_greater: yearMin * 10000 - 1 } : {}),
          ...(startDateLesser !== null ? { startDate_lesser: startDateLesser } : {}),
          ...(releasedOnly ? { status_not: 'NOT_YET_RELEASED', episodes_greater: 0 } : {}),
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error('[anilist] upstream error', res.status, errBody.slice(0, 300));
      if (res.status === 429) {
        const retryAfterSec = Math.max(0, parseInt(res.headers.get('retry-after') || '', 10) || 0);
        const resetSec = Math.max(0, parseInt(res.headers.get('x-ratelimit-reset') || '', 10) || 0);
        const nowSec = Math.floor(Date.now() / 1000);
        const waitMs = retryAfterSec
          ? retryAfterSec * 1000
          : resetSec > nowSec
            ? (resetSec - nowSec) * 1000
            : 30_000;
        rateLimitedUntil = Date.now() + Math.min(300_000, Math.max(10_000, waitMs));
      }
      return fail(502, `AniList returned ${res.status}.`);
    }
    const payload = await res.json().catch(() => null) as {
      data?: { Page?: { pageInfo?: { hasNextPage?: boolean; currentPage?: number; lastPage?: number }; media?: AniListMedia[] } };
      errors?: unknown;
    } | null;
    const media = (payload?.data?.Page?.media ?? []).filter(
      (item) => !releasedOnly || item.status !== 'NOT_YET_RELEASED',
    );
    const items = await Promise.all(media.map(async (item) => {
      const kind = item.format === 'MOVIE' ? 'movie' : 'tv';
      return {
        anilistId: item.id,
        title: item.title?.english || item.title?.romaji || item.title?.native || 'Untitled',
        romaji: item.title?.romaji || null,
        english: item.title?.english || null,
        native: item.title?.native || null,
        format: item.format || null,
        year: item.startDate?.year || item.seasonYear || null,
        averageScore: item.averageScore ?? null,
        popularity: item.popularity ?? null,
        episodes: item.episodes ?? null,
        duration: item.duration ?? null,
        coverImage: item.coverImage?.extraLarge || item.coverImage?.large || null,
        bannerImage: item.bannerImage || null,
        genres: item.genres ?? [],
        status: item.status ?? null,
        tmdbId: await resolveTmdbId(kind === 'movie' ? 'movie' : 'tv', item),
        tmdbType: kind,
      };
    }));
    const pageInfo = payload?.data?.Page?.pageInfo;
    const body = {
      success: true,
      list: listName,
      page,
      hasNextPage: !!pageInfo?.hasNextPage,
      lastPage: pageInfo?.lastPage ?? page,
      items,
    };
    if (responseCache.size > 200) {
      let dropped = 0;
      for (const key of responseCache.keys()) { responseCache.delete(key); dropped += 1; if (dropped >= 100) break; }
    }
    responseCache.set(cacheKey, { at: Date.now(), body });
    persistDiskCache();
    failureCache.delete(cacheKey);
    return { kind: 'ok', body };
  } catch {
    return fail(502, 'AniList is unavailable.');
  }
  })();

  inFlight.set(cacheKey, work);
  try {
    return toResponse(await work);
  } finally {
    if (inFlight.get(cacheKey) === work) inFlight.delete(cacheKey);
  }
}
