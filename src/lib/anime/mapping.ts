import { anilistGraphQL } from '@/lib/anilist';
import tmdbClient from '@/lib/tmdb';

// TMDB -> AniList/MAL mapping for anime resolving.
// - TMDB detail supplies the season name + episode offset (sum of episode
//   counts of earlier seasons) so multi-season shows map to the right
//   AniList entry and relative episode number.
// - AniList search by (romaji/english) title picks the best entry; for
//   season > 1 we walk SEQUEL relations from the base entry when possible.

export interface AnimeMapping {
  anilistId: number;
  malId: number | null;
  /** Episode number within the matched AniList/MAL entry. */
  epNum: number;
  /** Absolute episode number across TMDB seasons (for unified entries). */
  absoluteEpNum: number;
  seasonYear: number | null;
  romaji: string | null;
  english: string | null;
  native: string | null;
  format: string | null;
  tmdbSeasonName: string | null;
}

interface TmdbSeason {
  season_number: number;
  episode_count: number;
  name?: string;
}

interface AniListTitle {
  romaji?: string | null;
  english?: string | null;
  native?: string | null;
}

interface AniListMedia {
  id: number;
  idMal?: number | null;
  title: AniListTitle;
  format?: string | null;
  seasonYear?: number | null;
  startDate?: { year?: number | null } | null;
  episodes?: number | null;
}

const SEARCH_QUERY = `
query ($search: String, $type: MediaType) {
  Page(perPage: 10) {
    media(search: $search, type: $type, sort: POPULARITY_DESC, isAdult: false) {
      id
      idMal
      title { romaji english native }
      format
      seasonYear
      startDate { year }
      episodes
    }
  }
}`;

const RELATIONS_QUERY = `
query ($id: Int) {
  Media(id: $id, type: ANIME) {
    relations {
      edges {
        relationType
        node { id idMal format seasonYear episodes title { romaji english native } }
      }
    }
  }
}`;

const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const mappingCache = new Map<string, { at: number; value: AnimeMapping }>();
const CACHE_MS = 60 * 60 * 1000;

async function searchAniList(search: string, type: 'tv' | 'movie'): Promise<AniListMedia[]> {
  const data = await anilistGraphQL<{ Page?: { media?: AniListMedia[] } }>(SEARCH_QUERY, {
    search,
    type: type === 'movie' ? 'MOVIE' : 'ANIME',
  });
  return data.Page?.media ?? [];
}

function scoreCandidate(candidate: AniListMedia, titles: string[], year: number | null, format: string | null): number {
  let score = 0;
  const candidateTitles = [candidate.title?.romaji, candidate.title?.english, candidate.title?.native]
    .filter(Boolean)
    .map((t) => normalize(String(t)));
  for (const title of titles) {
    const n = normalize(title);
    if (candidateTitles.includes(n)) score += 100;
    else if (candidateTitles.some((c) => c.includes(n) || n.includes(c))) score += 40;
  }
  if (format && candidate.format === format) score += 20;
  const cy = candidate.startDate?.year || candidate.seasonYear;
  if (year && cy) score += cy === year ? 20 : Math.abs(cy - year) <= 1 ? 10 : 0;
  return score;
}

export async function resolveAnimeMapping(input: {
  tmdbId: string;
  title?: string;
  type: 'tv' | 'movie';
  season: number;
  episode: number;
}): Promise<AnimeMapping> {
  const cacheKey = `${input.type}:${input.tmdbId}:${input.season}`;
  const cached = mappingCache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;

  // --- TMDB detail: names, years, season offset ---
  let tmdbNames: string[] = input.title ? [input.title] : [];
  let year: number | null = null;
  let offset = 0;
  let tmdbSeasonName: string | null = null;
  let expectedFormat: string | null = input.type === 'movie' ? 'MOVIE' : 'TV';
  try {
    const path = input.type === 'movie' ? `3/movie/${input.tmdbId}` : `3/tv/${input.tmdbId}`;
    const res = await tmdbClient.get<{
      title?: string; name?: string; original_title?: string; original_name?: string;
      release_date?: string; first_air_date?: string; seasons?: TmdbSeason[];
    }>(path);
    const d = res.data;
    tmdbNames = [d.original_name, d.original_title, d.name, d.title, input.title].filter(Boolean) as string[];
    const rawYear = (d.first_air_date || d.release_date || '').slice(0, 4);
    year = parseInt(rawYear, 10) || null;
    if (input.type === 'tv' && Array.isArray(d.seasons)) {
      tmdbSeasonName = d.seasons.find((s) => s.season_number === input.season)?.name || null;
      offset = d.seasons
        .filter((s) => s.season_number > 0 && s.season_number < input.season)
        .reduce((sum, s) => sum + (s.episode_count || 0), 0);
    }
  } catch {
    // Fall back to the caller-provided title only.
  }

  // --- AniList search: base + season-qualified queries ---
  const queries: string[] = [];
  for (const name of tmdbNames) queries.push(name);
  if (input.season > 1 && tmdbNames[0]) {
    queries.push(`${tmdbNames[0]} Season ${input.season}`);
    if (tmdbSeasonName && normalize(tmdbSeasonName) !== `season ${input.season}`) {
      queries.push(`${tmdbNames[0]} ${tmdbSeasonName.replace(/^Season\s*\d+\s*:?\s*/i, '')}`.trim());
    }
  }

  let best: AniListMedia | null = null;
  let bestScore = -1;
  const seen = new Set<number>();
  for (const q of queries.slice(0, 4)) {
    let results: AniListMedia[] = [];
    try { results = await searchAniList(q, input.type); } catch { continue; }
    for (const candidate of results) {
      if (seen.has(candidate.id)) continue;
      seen.add(candidate.id);
      const score = scoreCandidate(candidate, tmdbNames, year, expectedFormat);
      if (score > bestScore) { bestScore = score; best = candidate; }
    }
    if (bestScore >= 100) break;
  }
  if (!best) throw new Error('Could not map this title on AniList');

  // --- Season > 1: walk SEQUEL relations from the base entry when the
  // match does not already look season-specific. ---
  let matched: AniListMedia = best;
  let epNum = input.episode;
  if (input.type === 'tv' && input.season > 1) {
    try {
      let currentId = best.id;
      let walked = true;
      for (let hop = 1; hop < input.season && walked; hop += 1) {
        const data = await anilistGraphQL<{ Media?: { relations?: { edges?: Array<{ relationType?: string; node?: AniListMedia }> } } }>(RELATIONS_QUERY, { id: currentId });
        const sequel = (data.Media?.relations?.edges ?? [])
          .filter((e) => e.relationType === 'SEQUEL' && e.node)
          .map((e) => e.node as AniListMedia)
          .sort((a, b) => (a.format === 'TV' ? 0 : 1) - (b.format === 'TV' ? 0 : 1))[0];
        if (!sequel) { walked = false; break; }
        currentId = sequel.id;
        matched = sequel;
      }
      if (matched.id === best.id) epNum = offset + input.episode;
    } catch {
      epNum = offset + input.episode;
    }
    if (matched.id === best.id) epNum = offset + input.episode;
  }

  const mapping: AnimeMapping = {
    anilistId: matched.id,
    malId: matched.idMal ?? null,
    epNum,
    absoluteEpNum: offset + input.episode,
    seasonYear: matched.seasonYear || matched.startDate?.year || null,
    romaji: matched.title?.romaji || null,
    english: matched.title?.english || null,
    native: matched.title?.native || null,
    format: matched.format || expectedFormat,
    tmdbSeasonName,
  };
  mappingCache.set(cacheKey, { at: Date.now(), value: mapping });
  return mapping;
}
