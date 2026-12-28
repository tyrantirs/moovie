import type { AnimeResolveInput, AnimeResolveResult } from './types';
import { ANIME_UA, uniqueNumbers } from './types';
import type { AnimeMapping } from '@/lib/anime/mapping';

// Dialga (KickAssAnime): fsearch -> slug -> episodes -> episode servers ->
// krussdomi cat-player -> dual-audio master.m3u8 (Japanese default +
// English dub group in the same manifest).

const KAA_BASE = 'https://kaa.al';
const KRUSS_REFERER = 'https://krussdomi.com/';

const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export function cleanKaaTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\(TV\)/gi, ' ')
    .replace(/season\s*\d+/gi, ' ')
    .replace(/[^a-zA-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface KaaShow {
  slug: string;
  title?: string;
  title_en?: string;
  type?: string;
}

async function fsearch(query: string, signal: AbortSignal): Promise<KaaShow[]> {
  const res = await fetch(`${KAA_BASE}/api/fsearch`, {
    method: 'POST',
    headers: { 'User-Agent': ANIME_UA, 'Content-Type': 'application/json', Referer: `${KAA_BASE}/` },
    body: JSON.stringify({ query }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]),
  });
  if (!res.ok) throw new Error(`KAA fsearch ${res.status}`);
  const data = await res.json().catch(() => null) as { result?: KaaShow[] } | null;
  return data?.result ?? [];
}

interface KaaEpisodeRef {
  slug: string;
  episode_number: number;
}

export async function resolveKaa(
  input: AnimeResolveInput,
  mapping: AnimeMapping | null,
  signal: AbortSignal,
): Promise<AnimeResolveResult> {
  const timeout = () => AbortSignal.any([signal, AbortSignal.timeout(4000)]);
  const wantedType = input.type === 'movie' ? 'movie' : 'tv';

  // 1) Search: romaji (AniList) first, then TMDB title, then progressively
  //    shorter title words (per provider behaviour).
  const searchTerms = uniqueTitleCandidates(input, mapping);
  let show: KaaShow | null = null;
  for (const term of searchTerms) {
    const results = await fsearch(term, signal).catch(() => [] as KaaShow[]);
    if (!results.length) continue;
    const normalizedTerm = normalize(term);
    show =
      results.find((r) => normalize(r.title || '') === normalizedTerm || normalize(r.title_en || '') === normalizedTerm) ||
      results.find((r) => r.type === wantedType) ||
      results[0] ||
      null;
    if (show) break;
  }
  if (!show?.slug) throw new Error('KAA show not found');

  // 2) Episode list (windowed by ep=): find the episode ref.
  const epCandidates = uniqueNumbers([mapping?.epNum ?? input.episode, input.episode, input.absoluteEpisode]);
  let episodeRef: KaaEpisodeRef | null = null;
  for (const ep of epCandidates) {
    const res = await fetch(`${KAA_BASE}/api/show/${show.slug}/episodes?ep=${ep}&lang=ja-JP`, {
      headers: { 'User-Agent': ANIME_UA, Referer: `${KAA_BASE}/` },
      signal: timeout(),
    });
    if (!res.ok) continue;
    const data = await res.json().catch(() => null) as { result?: Array<KaaEpisodeRef & { episode_string?: string }> } | null;
    const found = (data?.result ?? []).find((e) => e.episode_number === ep);
    if (found) { episodeRef = found; break; }
  }
  if (!episodeRef) throw new Error('KAA episode not found');
  const episodeSlug = `ep-${episodeRef.episode_number}-${episodeRef.slug}`;

  // 3) Episode detail -> servers (VidStreaming preferred).
  const detailRes = await fetch(`${KAA_BASE}/api/show/${show.slug}/episode/${episodeSlug}`, {
    headers: { 'User-Agent': ANIME_UA, Referer: `${KAA_BASE}/` },
    signal: timeout(),
  });
  if (!detailRes.ok) throw new Error(`KAA episode detail ${detailRes.status}`);
  const detail = await detailRes.json().catch(() => null) as { servers?: Array<{ name?: string; src?: string }> } | null;
  const servers = detail?.servers ?? [];
  const playerEntry =
    servers.find((s) => /vidstream/i.test(s.src || '') || /vidstream/i.test(s.name || '')) ||
    servers.find((s) => /krussdomi/i.test(s.src || '')) ||
    servers[0];
  if (!playerEntry?.src) throw new Error('KAA player server not found');
  const playerUrl = playerEntry.src.replace(/&amp;/g, '&');

  // 4) Krussdomi cat-player page embeds the master manifest URL.
  const playerRes = await fetch(playerUrl, {
    headers: { 'User-Agent': ANIME_UA, Referer: `${KAA_BASE}/` },
    signal: timeout(),
  });
  if (!playerRes.ok) throw new Error(`KAA player ${playerRes.status}`);
  const playerHtml = await playerRes.text();
  const unescaped = playerHtml.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const masterUrl = unescaped.match(/https?:\/\/[^'"\s]+?\.m3u8[^'"\s]*/i)?.[0];
  if (!masterUrl) throw new Error('KAA master playlist not found in player');

  return {
    masterUrl,
    referer: KRUSS_REFERER,
    origin: 'https://krussdomi.com',
    quality: 'Auto',
    subtitles: [],
    // The VidStreaming master carries Japanese (default) + English audio
    // groups; the player audio menu switches between them.
    hasDub: true,
    audioType: input.audio,
  };
}

function uniqueTitleCandidates(input: AnimeResolveInput, mapping: AnimeMapping | null): string[] {
  const bases = [mapping?.romaji, mapping?.english, input.title].filter(Boolean) as string[];
  const candidates: string[] = [];
  for (const base of bases) {
    const cleaned = cleanKaaTitle(base);
    if (cleaned && !candidates.includes(cleaned)) candidates.push(cleaned);
    const words = cleaned.split(' ');
    for (let n = words.length - 1; n >= 2; n -= 1) {
      const shortened = words.slice(0, n).join(' ');
      if (shortened && !candidates.includes(shortened)) candidates.push(shortened);
    }
  }
  return candidates.slice(0, 6);
}
