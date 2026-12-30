import type { AnimeResolveInput, AnimeResolveResult, AnimeSubtitleTrack } from './types';
import { ANIME_UA } from './types';
import type { AnimeMapping } from '@/lib/anime/mapping';

// Kyurem (DramaHQ / WhereWatch hub): slug-resolve via their catalog
// API (verified against TMDB id), fetch the watch page, and read the
// warmPayload JSON it ships: per-audio-language groups, each with
// provider servers. We pick the requested language group (variantId
// = languageCode) and the best directly-playable HLS server in it
// (Andromeda CDN first, then their KissKH API proxy; the tier-0
// Vega bridge is bot-walled server-side and MovieBox is DASH-only,
// so both are skipped). The stream then plays through the standard
// signed proxy like every other direct server.

const DH_BASE = 'https://dramahq.to';
const dhAudioOptionsCache = new Map<string, { at: number; options: Array<{ label: string; variantId: string }> }>();
const DH_REFERER = 'https://dramahq.to/';

type AnyRecord = Record<string, unknown>;

function asRecord(value: unknown): AnyRecord | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as AnyRecord) : null;
}

function timeoutSignal(signal: AbortSignal, ms: number): AbortSignal {
  return AbortSignal.any([signal, AbortSignal.timeout(ms)]);
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function absolutize(value: string): string {
  if (value.startsWith('//')) return `https:${value}`;
  if (value.startsWith('/')) return `${DH_BASE}${value}`;
  return value;
}

interface DhServer {
  name: string;
  streamUrl: string;
  subtitles: AnimeSubtitleTrack[];
}

function serverRank(name: string): number {
  if (/andromeda/i.test(name)) return 0;
  if (/kisskh/i.test(name)) return 1;
  return 2;
}

function playableServers(group: AnyRecord): DhServer[] {
  const rawServers = (Array.isArray(group.servers) ? group.servers : [])
    .map((item) => asRecord(item))
    .filter((item): item is AnyRecord => Boolean(item));
  const usable: Array<DhServer & { rank: number }> = [];
  for (const server of rawServers) {
    const name = String(server.server || server.providerId || '');
    // Vega is delivered through a browser bridge that bot-walls
    // direct server-side fetches; DASH-only entries can't play in
    // the HLS/MP4 player. Skip both.
    if (/vega/i.test(name)) continue;
    if (String(server.format || '').toLowerCase() === 'dash') continue;
    const rawUrl = String(server.streamUrl || server.directCdnUrl || '').trim();
    if (!rawUrl) continue;
    const streamUrl = absolutize(rawUrl);
    if (!/^https?:\/\//i.test(streamUrl)) continue;
    const subtitles: AnimeSubtitleTrack[] = [];
    const rawTracks = Array.isArray(server.subtitleTracks) ? server.subtitleTracks : [];
    for (const trackRaw of rawTracks) {
      const track = asRecord(trackRaw);
      if (!track) continue;
      const trackUrl = absolutize(String(track.src || track.url || '').trim());
      if (!trackUrl) continue;
      const ext = trackUrl.split('?')[0].split('.').pop()?.toLowerCase();
      subtitles.push({
        label: String(track.label || track.language || 'Subtitle'),
        lang: String(track.language || ''),
        url: trackUrl,
        format: ext === 'vtt' || ext === 'ass' || ext === 'srt' ? ext : undefined,
        default: track.default === true,
      });
    }
    usable.push({ name, streamUrl, subtitles, rank: serverRank(name) });
  }
  usable.sort((a, b) => a.rank - b.rank);
  return usable;
}

function extractWarmPayload(html: string): AnyRecord | null {
  const keyIndex = html.indexOf('"warmPayload":');
  if (keyIndex < 0) return null;
  const braceStart = html.indexOf('{', keyIndex);
  if (braceStart < 0) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = braceStart; i < html.length; i += 1) {
    const ch = html[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === '"') inString = !inString;
    if (inString) continue;
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(braceStart, i + 1)) as AnyRecord;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

async function resolveSlug(
  type: 'movie' | 'tv',
  slug: string,
  signal: AbortSignal,
): Promise<{ watchUrl: string; tmdbId: string } | null> {
  try {
    const res = await fetch(`${DH_BASE}/api/v1/catalog/resolve/${type}/${encodeURIComponent(slug)}`, {
      headers: { 'User-Agent': ANIME_UA, Referer: DH_REFERER, Accept: 'application/json' },
      signal: timeoutSignal(signal, 8000),
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null) as AnyRecord | null;
    const watchUrl = typeof data?.watchUrl === 'string' ? data.watchUrl : '';
    const tmdbId = String(data?.tmdbId || '');
    return watchUrl ? { watchUrl, tmdbId } : null;
  } catch {
    return null;
  }
}

export async function resolveDramaHq(
  input: AnimeResolveInput,
  mapping: AnimeMapping | null,
  signal: AbortSignal,
): Promise<AnimeResolveResult> {
  const type = input.type === 'tv' ? 'tv' : 'movie';
  const season = Math.max(1, input.season || 1);
  const episode = Math.max(1, input.episode || 1);

  // 1) Resolve slug candidates against their catalog API; a candidate
  //    only counts when its TMDB id matches the requested title.
  const rawTitleCandidates = [input.title, mapping?.english, mapping?.romaji, mapping?.native]
    .filter(Boolean)
    .map((value) => String(value));
  const slugCandidates = [...new Set(
    [...rawTitleCandidates, ...rawTitleCandidates.map((value) => value.split(':')[0]), ...rawTitleCandidates.map((value) => value.split(':').slice(-1)[0])]
      .map((value) => slugify(value)),
  )].filter(Boolean);
  const wantedTmdbId = /^\d+$/.test(input.tmdbId) ? input.tmdbId : '';

  let watchPath: string | null = null;
  for (const slug of slugCandidates) {
    const resolved = await resolveSlug(type, slug, signal);
    if (!resolved) continue;
    if (wantedTmdbId && resolved.tmdbId && resolved.tmdbId !== wantedTmdbId) continue;
    watchPath = resolved.watchUrl;
    break;
  }
  if (!watchPath) throw new Error('No stream found for this title on this server.');

  if (type === 'tv') {
    watchPath = watchPath.replace(/season-\d+\/episode-\d+/, `season-${season}/episode-${episode}`);
  }
  const watchUrl = absolutize(watchPath);

  // 2) Fetch the watch page and read its warmPayload.
  const pageRes = await fetch(watchUrl, {
    headers: { 'User-Agent': ANIME_UA, Referer: DH_REFERER, Accept: 'text/html,*/*' },
    signal: timeoutSignal(signal, 15000),
  }).catch(() => null);
  if (!pageRes?.ok) throw new Error('No stream found for this title on this server.');
  const html = await pageRes.text().catch(() => '');
  const payload = extractWarmPayload(html);
  const groups = (Array.isArray(payload?.audioLanguageGroups) ? payload.audioLanguageGroups : [])
    .map((item) => asRecord(item))
    .filter((item): item is AnyRecord => Boolean(item && typeof item.languageCode === 'string'));
  if (!groups.length) throw new Error('No stream found for this title on this server.');

  // 3) Pick the audio group: explicit variant (languageCode) first,
  //    then English for dub requests, then the original-language group.
  const byCode = (code: string) => groups.find((g) => String(g.languageCode).toLowerCase() === code.toLowerCase());
  let group = (input.variantId ? byCode(input.variantId) : undefined)
    || (input.audio === 'dub' ? byCode('en') : undefined)
    || groups.find((g) => g.isOriginal === true)
    || groups[0];

  let servers = playableServers(group);
  if (!servers.length) {
    // Fall back to any group with a playable HLS server (original first).
    const fallback = [...groups].sort((a, b) => Number(b.isOriginal === true) - Number(a.isOriginal === true))
      .find((candidate) => playableServers(candidate).length > 0);
    if (!fallback) throw new Error('No stream found for this title on this server.');
    group = fallback;
    servers = playableServers(group);
  }
  const chosen = servers[0];
  if (!chosen) throw new Error('No stream found for this title on this server.');

  // 4) Audio options = groups that have at least one playable server.
  const optionsCacheKey = `${input.tmdbId || watchPath}:${type}:${season}`;
  const cachedEntry = dhAudioOptionsCache.get(optionsCacheKey);
  let audioOptions: Array<{ label: string; variantId: string }>;
  if (cachedEntry && Date.now() - cachedEntry.at < (cachedEntry.options.length ? 600_000 : 60_000)) {
    audioOptions = cachedEntry.options;
  } else {
    audioOptions = [];
    for (const candidate of groups) {
      if (!playableServers(candidate).length) continue;
      const label = String(candidate.label || candidate.language || candidate.languageCode);
      const variantId = String(candidate.languageCode);
      if (!audioOptions.some((option) => option.variantId === variantId)) {
        audioOptions.push({ label, variantId });
      }
    }
    if (dhAudioOptionsCache.size > 200) dhAudioOptionsCache.clear();
    dhAudioOptionsCache.set(optionsCacheKey, { at: Date.now(), options: audioOptions });
  }

  return {
    masterUrl: chosen.streamUrl,
    referer: DH_REFERER,
    origin: DH_BASE,
    quality: 'Auto',
    subtitles: chosen.subtitles,
    hasDub: groups.some((g) => g.isOriginal !== true),
    audioType: input.audio,
    audioOptions: audioOptions.length >= 1 ? audioOptions : undefined,
    audioVariantId: String(group.languageCode),
    audioLanguage: String(group.label || group.language || ''),
  };
}
