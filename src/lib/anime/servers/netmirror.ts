import crypto from 'node:crypto';
import type { AnimeResolveInput, AnimeResolveResult } from './types';
import { ANIME_UA } from './types';
import type { AnimeMapping } from '@/lib/anime/mapping';

// Zekrom: catalogue/search via public JSON APIs
// (api2.imdb4.shop search, api2.imdb3.shop detail), playback via the
// signed .php resolver pages. The page signing is HMAC-SHA256 over
// `${tmId}:${ts}` with the secret embedded in their public bundle and
// ts from the SERVER_TIME value injected into their homepage. With
// exten=true the resolver page embeds real signed CDN stream URLs
// (bcdnt.hakunaymatata.com .mp4 files) which we extract and hand to
// the stream proxy like every other direct server.

const NM_SEARCH = 'https://api2.imdb4.shop/api/search2';
const NM_API = 'https://api2.imdb3.shop/api';
const NM_SECRET = 'net###@@sss';
const NM_REFERER = 'https://netmirror.show/';

const PLAY_PAGE_TEMPLATES = [
  'https://play3.watch21.shop/play/watchbox.php',
  'https://webvp.watch11.website/play/watchbox.php',
  'https://play3.watch21.shop/play/external.php',
];

type AnyRecord = Record<string, unknown>;

function asRecord(value: unknown): AnyRecord | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as AnyRecord) : null;
}

function timeoutSignal(signal: AbortSignal, ms: number): AbortSignal {
  return AbortSignal.any([signal, AbortSignal.timeout(ms)]);
}

async function probeStreamUrl(url: string, signal: AbortSignal): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { 'User-Agent': ANIME_UA, Range: 'bytes=0-0', Accept: '*/*' },
      signal: timeoutSignal(signal, 8000),
    });
    try { await res.body?.cancel(); } catch { /* ignore */ }
    return res.status === 200 || res.status === 206;
  } catch {
    return false;
  }
}

const audioOptionsCache = new Map<string, { at: number; options: Array<{ label: string; variantId: string }>; defaultVariantId?: string }>();

function labelFromTitle(value: string): string {
  const brackets = [...value.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].trim()).filter(Boolean);
  return brackets.pop() || 'Original';
}

function normalizeTitle(value: string): string {
  return value
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+s\d+\s*-\s*s?\d+\s*$/i, ' ')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .toLowerCase();
}

async function fetchJson(url: string, signal: AbortSignal, ms = 8000): Promise<AnyRecord | null> {
  const res = await fetch(url, {
    headers: { 'User-Agent': ANIME_UA, Referer: NM_REFERER, Accept: 'application/json' },
    signal: timeoutSignal(signal, ms),
  });
  if (!res.ok) return null;
  return (await res.json().catch(() => null)) as AnyRecord | null;
}

let cachedServerTime: { value: number; at: number } | null = null;

async function getServerTime(signal: AbortSignal): Promise<number> {
  if (cachedServerTime && Date.now() - cachedServerTime.at < 60_000) return cachedServerTime.value;
  try {
    const res = await fetch('https://netmirror.show/', {
      headers: { 'User-Agent': ANIME_UA },
      signal: timeoutSignal(signal, 8000),
    });
    const html = await res.text();
    const parsed = Number(html.match(/SERVER_TIME\s*=\s*(\d+)/)?.[1] || 0);
    if (parsed > 0) {
      cachedServerTime = { value: parsed, at: Date.now() };
      return parsed;
    }
  } catch {
    // fall back to local time below
  }
  return Math.floor(Date.now() / 1000);
}

async function fetchDetail(type: 'movie' | 'tv', internalId: string, signal: AbortSignal): Promise<AnyRecord | null> {
  const first = await fetchJson(`${NM_API}/${type}/${encodeURIComponent(internalId)}`, signal);
  const item = (Array.isArray(first?.results) ? asRecord(first.results[0]) : null);
  if (!item) return null;
  if (typeof item.ttl === 'string' && item.ttl) {
    const second = await fetchJson(`${NM_API}/${type}/${encodeURIComponent(internalId)}?ttl=${encodeURIComponent(item.ttl)}`, signal);
    const item2 = Array.isArray(second?.results) ? asRecord(second.results[0]) : null;
    return item2 || item;
  }
  return item;
}

function extractStreams(html: string): string[] {
  const found = [...html.matchAll(/https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4|webm|mov)(?:\?[^\s"'<>]*)?/gi)].map((m) => m[0]);
  const seen = new Set<string>();
  const streams: string[] = [];
  for (const candidate of found) {
    try {
      const url = new URL(candidate);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') continue;
      if (!/\.(m3u8|mp4|webm|mov)$/i.test(url.pathname)) continue;
      if (seen.has(candidate)) continue;
      seen.add(candidate);
      streams.push(candidate);
    } catch {
      // skip malformed candidate
    }
  }
  return streams;
}

export async function resolveNetMirror(
  input: AnimeResolveInput,
  _mapping: AnimeMapping | null,
  signal: AbortSignal,
): Promise<AnimeResolveResult> {
  void _mapping;
  const wantedType = input.type === 'tv' ? 'tv' : 'movie';
  const wantedTitle = normalizeTitle(input.title);

  // 1) Search their catalogue by title.
  const searchQuery = encodeURIComponent(input.title.trim()).replace(/%20/g, '+');
  const search = await fetchJson(`${NM_SEARCH}/${searchQuery}?page=0`, signal);
  const results = (Array.isArray(search?.results) ? search.results : [])
    .map((item) => asRecord(item))
    .filter((item): item is AnyRecord => Boolean(item && String(item.id || '').trim()));
  const typed = results.filter((item) => String(item.media_type || wantedType) === wantedType);
  const pool = typed.length ? typed : results;
  if (!pool.length) throw new Error('No match for this title on this server.');

  // 2) Pick the entry: verify by TMDB id via detail when possible.
  const tmdbId = /^\d+$/.test(input.tmdbId) ? input.tmdbId : '';
  const exactFirst = pool
    .slice()
    .sort((a, b) => {
      const score = (item: AnyRecord) => {
        const title = String(item.title || '');
        let s = normalizeTitle(title) === wantedTitle ? 2 : 0;
        if (!/\[[^\]]+\]\s*$/.test(title.trim())) s += 1;
        return s;
      };
      return score(b) - score(a);
    })
    .slice(0, 4);

  let detail: AnyRecord | null = null;
  if (input.variantId) {
    detail = await fetchDetail(wantedType, input.variantId, signal).catch(() => null);
  }
  if (!detail && tmdbId) {
    for (const candidate of exactFirst) {
      const candidateDetail = await fetchDetail(wantedType, String(candidate.id), signal);
      if (candidateDetail && String(candidateDetail.tm_id || '') === tmdbId) {
        detail = candidateDetail;
        break;
      }
    }
  }
  if (!detail) {
    const first = exactFirst[0] || pool[0];
    detail = await fetchDetail(wantedType, String(first.id), signal);
  }
  if (!detail) throw new Error('Title not found on this server.');

  // Multi-audio catalogue: other entries for the same TMDB title are
  // language editions ([Hindi], [Telugu], … or the untagged original).
  const targetTmId = String(detail.tm_id || '');
  const optionsCacheKey = `${targetTmId || tmdbId}:${wantedType}`;
  const cachedOptions = audioOptionsCache.get(optionsCacheKey);
  const freshCachedOptions = cachedOptions && Date.now() - cachedOptions.at < (cachedOptions.options.length ? 600_000 : 60_000) ? cachedOptions.options : null;
  const audioByLabel = new Map<string, { label: string; variantId: string }>();
  let chosenLabel = labelFromTitle(String(detail.title || ''));
  audioByLabel.set(chosenLabel.toLowerCase(), { label: chosenLabel, variantId: String(detail.id) });
  const variantDetailById = new Map<string, AnyRecord>();
  const chosenBaseTitle = normalizeTitle(String(detail.title || ''));
  const chosenDetailId = String(detail.id);
  if (freshCachedOptions) {
    for (const option of freshCachedOptions) audioByLabel.set(option.label.toLowerCase(), option);
    const cachedDefaultId = cachedOptions?.defaultVariantId;
    if (!input.variantId && cachedDefaultId && cachedDefaultId !== String(detail.id)) {
      const cachedDefaultDetail = await fetchDetail(wantedType, cachedDefaultId, signal).catch(() => null);
      if (cachedDefaultDetail) {
        detail = cachedDefaultDetail;
        chosenLabel = labelFromTitle(String(detail.title || ''));
      }
    }
  } else if (pool.length > 1) {
    const variantDetails = await Promise.all(
      pool
        .filter((candidate) => String(candidate.id) !== chosenDetailId)
        .slice(0, 6)
        .map(async (candidate) => {
          try {
            const variantDetail = await fetchDetail(wantedType, String(candidate.id), signal);
            if (!variantDetail) return null;
            const variantTmId = String(variantDetail.tm_id || '');
            if (targetTmId && variantTmId && variantTmId !== targetTmId) return null;
            const variantBase = normalizeTitle(String(variantDetail.title || candidate.title || ''));
            if (chosenBaseTitle && variantBase && variantBase !== chosenBaseTitle) return null;
            variantDetailById.set(String(candidate.id), variantDetail);
            return { label: labelFromTitle(String(variantDetail.title || candidate.title || '')), variantId: String(candidate.id) };
          } catch {
            return null;
          }
        }),
    );
    for (const variant of variantDetails) {
      if (variant && !audioByLabel.has(variant.label.toLowerCase())) {
        audioByLabel.set(variant.label.toLowerCase(), variant);
      }
    }
    // Default playback should be the untagged original edition when
    // one exists (the TMDB-id verify loop may have landed on a
    // language edition whose tm_id matches while the original's
    // entry carries a different/null tm_id).
    if (!input.variantId) {
      const originalOption = audioByLabel.get('original');
      if (originalOption && originalOption.variantId !== String(detail.id)) {
        const originalDetail = variantDetailById.get(originalOption.variantId);
        if (originalDetail) {
          detail = originalDetail;
          chosenLabel = 'Original';
        }
      }
    }
  }
  // Canonical order (Original first, then alphabetical) so the pill
  // list never reshuffles when the selected variant changes.
  const orderedOptions = [...audioByLabel.values()].sort((a, b) => {
    const aOriginal = a.label.toLowerCase() === 'original' ? 0 : 1;
    const bOriginal = b.label.toLowerCase() === 'original' ? 0 : 1;
    return aOriginal - bOriginal || a.label.localeCompare(b.label);
  });
  const audioOptions = orderedOptions.length >= 1 ? orderedOptions : undefined;
  if (!freshCachedOptions && optionsCacheKey !== ':movie' && optionsCacheKey !== ':tv') {
    if (audioOptionsCache.size > 200) audioOptionsCache.clear();
    audioOptionsCache.set(optionsCacheKey, {
      at: Date.now(),
      options: audioOptions || [],
      defaultVariantId: audioByLabel.get('original')?.variantId,
    });
  }

  const internalId = String(detail.id || '').trim();
  const tmId = String(detail.tm_id || internalId);
  const ts = await getServerTime(signal);
  const sig = crypto.createHmac('sha256', NM_SECRET).update(`${tmId}:${ts}`).digest('hex');
  const na = Buffer.from(String(detail.title || input.title), 'utf8').toString('base64');
  const year = String(detail.release_date || '').split(',')[1]?.trim() || String(detail.release_date || '').slice(0, 4);
  const season = wantedType === 'tv' ? Math.max(1, input.season) : 0;
  const episode = wantedType === 'tv' ? Math.max(1, input.episode) : 0;

  // 3) Build signed resolver URLs (embed-entry pages first when the
  //    detail carries them, then the generic watchbox fallbacks).
  const signedSuffix = `&ts=${ts}&sig=${sig}&nid=${internalId}&exten=true&tv=&token=`;
  const playUrls: string[] = [];
  const embedEntries = (Array.isArray(detail.embed_json) ? detail.embed_json : [])
    .map((item) => asRecord(item))
    .filter((item): item is AnyRecord => Boolean(item && typeof item.url === 'string' && typeof item.name === 'string'));
  const entry = embedEntries.find((item) => Number(item.se) === season && Number(item.ep) === episode) || embedEntries[0];
  if (entry) {
    const ie = `?url=${encodeURIComponent(String(entry.url))}&size=${entry.size ?? ''}&se=${entry.se}&ep=${entry.ep}&name=${encodeURIComponent(String(entry.name))}&year=${year}&na=${encodeURIComponent(na)}&tm_id=${tmId}`;
    playUrls.push(`https://play3.watch21.shop/play/${entry.name}.php${ie}${signedSuffix}`);
    playUrls.push(`https://webvp.watch11.website/play/${entry.name}.php${ie}${signedSuffix}`);
  }
  const watchboxIe = `?id=${encodeURIComponent(String(detail.subjectid || ''))}&se=${season}&ep=${episode}&dp=${encodeURIComponent(String(detail.dp || ''))}&na=${encodeURIComponent(na)}&year=${year}&tm_id=${tmId}`;
  for (const host of PLAY_PAGE_TEMPLATES) {
    playUrls.push(`${host}${watchboxIe}${signedSuffix}&warp=false`);
  }

  // 4) Fetch resolver pages and extract the real stream URL.
  const detailReferer = `https://netmirror.show/${wantedType}/${internalId}`;
  for (const playUrl of playUrls) {
    try {
      const res = await fetch(playUrl, {
        headers: { 'User-Agent': ANIME_UA, Referer: detailReferer, Accept: 'text/html,*/*' },
        signal: timeoutSignal(signal, 15000),
      });
      if (!res.ok) continue;
      const html = await res.text();
      const streams = extractStreams(html);
      // Prefer a candidate the CDN actually serves right now; the
      // first listed file is often on a host currently throttling us.
      let streamUrl = streams[0];
      for (const candidate of streams) {
        if (await probeStreamUrl(candidate, signal)) {
          streamUrl = candidate;
          break;
        }
      }
      if (streamUrl) {
        return {
          masterUrl: streamUrl,
          // The CDN serves signed files without a referer (the
          // extension's spoofed referer is for other CDN hosts and
          // actually gets rate-limited here).
          referer: '',
          origin: '',
          quality: 'Auto',
          subtitles: [],
          hasDub: false,
          audioType: input.audio,
          audioOptions,
          audioVariantId: String(detail.id),
          audioLanguage: chosenLabel,
        };
      }
    } catch {
      // try next resolver host
    }
  }
  throw new Error('No stream found for this title on this server.');
}
