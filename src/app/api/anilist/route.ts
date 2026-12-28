import { NextRequest, NextResponse } from 'next/server';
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

const QUERY = `
query ($page: Int, $perPage: Int, $sort: [MediaSort], $format: MediaFormat, $genre_in: [String], $startDate_greater: FuzzyDateInt, $startDate_lesser: FuzzyDateInt) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage currentPage lastPage }
    media(type: ANIME, sort: $sort, format: $format, genre_in: $genre_in, startDate_greater: $startDate_greater, startDate_lesser: $startDate_lesser, isAdult: false) {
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
    }
  }
}`;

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
  if (isRateLimited(request, 'anilist', 30, 60_000)) {
    void reportShield(request, 'anilist', { rateLimited: true });
    return NextResponse.json({ success: false, error: 'Too many requests. Try again shortly.' }, { status: 429 });
  }

  const listName = request.nextUrl.searchParams.get('list') || 'trending';
  const list = LISTS[listName] || LISTS.trending;
  const page = Math.min(500, Math.max(1, Number(request.nextUrl.searchParams.get('page') || 1) || 1));

  // Optional filters (validated against allow-lists; invalid values ignored)
  const ALLOWED_GENRES = new Set(['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mahou Shoujo', 'Mecha', 'Music', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller']);
  const genres = (request.nextUrl.searchParams.get('genres') || '')
    .split(',').map((g) => g.trim()).filter((g) => ALLOWED_GENRES.has(g)).slice(0, 5);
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
        query: QUERY,
        // AniList rejects explicit nulls for genre_in/startDate_* variables
        // ("Illegal operator and value combination") — omit unset filters.
        // AniList startDate filters are exclusive YYYYMMDD ints; client
        // ranges are inclusive years, so widen by the boundary year.
        variables: {
          page,
          perPage: 24,
          sort,
          format,
          ...(genres.length ? { genre_in: genres } : {}),
          ...(yearMin !== null ? { startDate_greater: yearMin * 10000 - 1 } : {}),
          ...(yearMax !== null ? { startDate_lesser: (yearMax + 1) * 10000 + 1 } : {}),
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      return NextResponse.json({ success: false, error: `AniList returned ${res.status}.` }, { status: 502 });
    }
    const payload = await res.json().catch(() => null) as {
      data?: { Page?: { pageInfo?: { hasNextPage?: boolean; currentPage?: number; lastPage?: number }; media?: AniListMedia[] } };
      errors?: unknown;
    } | null;
    const media = payload?.data?.Page?.media ?? [];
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
        tmdbId: await resolveTmdbId(kind === 'movie' ? 'movie' : 'tv', item),
        tmdbType: kind,
      };
    }));
    const pageInfo = payload?.data?.Page?.pageInfo;
    return NextResponse.json({
      success: true,
      list: listName,
      page,
      hasNextPage: !!pageInfo?.hasNextPage,
      lastPage: pageInfo?.lastPage ?? page,
      items,
    }, { headers: { 'Cache-Control': 'private, max-age=300' } });
  } catch {
    return NextResponse.json({ success: false, error: 'AniList is unavailable.' }, { status: 502 });
  }
}
