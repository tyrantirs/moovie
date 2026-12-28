import type { AnimeResolveInput, AnimeResolveResult } from './types';
import { ANIME_UA, uniqueNumbers } from './types';
import type { AnimeMapping } from '@/lib/anime/mapping';

// Palkia (ReAnime / FlixCloud) — NOT YET IMPLEMENTED.
//
// Verified so far (Dec 2026):
// - GET https://reanime.to/api/flix/{anilistId}/{epNum}?mal={malId} returns
//   server entries { serverName, dataLink (flixcloud.cc/e/{id}?v=N),
//   dataType: "sub"|"dub" }.
// - The FlixCloud embed page (SvelteKit) carries `__data.json` with
//   subtitles, chapters (intro/outro), thumbnails_vtt and an
//   `obfuscated_crypto_data` payload (metadata.encoding = "aes256cbc")
//   plus a tiny WASM module (`w_payload`, exports _s/_r/_c) that the
//   player uses to unwrap the stream key. Field names are randomized
//   per page load, and the decrypt call sites are buried in minified
//   page chunks — cracking this needs dedicated reverse-engineering
//   of the bundle's WASM invocation, which is still TODO.
//
// Until then this resolver fails cleanly (502) so the player shows an
// error only for Palkia; Rayquaza/Dialga are unaffected.

const REANIME_BASE = 'https://reanime.to';

export async function resolveReAnime(
  input: AnimeResolveInput,
  mapping: AnimeMapping,
  signal: AbortSignal,
): Promise<AnimeResolveResult> {
  // Probe the server list (also validates AniList/MAL mapping + episode).
  const epCandidates = uniqueNumbers([mapping.epNum, mapping.absoluteEpNum]);
  let lastStatus = 0;
  for (const ep of epCandidates) {
    try {
      const res = await fetch(`${REANIME_BASE}/api/flix/${mapping.anilistId}/${ep}?mal=${mapping.malId ?? ''}`, {
        headers: { 'User-Agent': ANIME_UA, Referer: `${REANIME_BASE}/`, Accept: 'application/json' },
        signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]),
      });
      lastStatus = res.status;
      if (res.ok) break;
    } catch {
      // try next episode candidate
    }
  }
  void lastStatus;
  void input;
  throw new Error('Palkia (ReAnime/FlixCloud) decryption is not implemented yet — try Rayquaza or Dialga.');
}
