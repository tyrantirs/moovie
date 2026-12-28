import crypto from 'node:crypto';
import type { AnimeResolveInput, AnimeResolveResult } from './types';
import { ANIME_UA, uniqueNumbers } from './types';
import type { AnimeMapping } from '@/lib/anime/mapping';

// Rayquaza (MegaPlay): MAL page -> data-id -> getSources (AES-256-CBC
// encrypted) -> master.m3u8. Decryption keys are read from the player
// bundle (app.main.js DOMAINS_ENC_KEY/IV) with vetted fallbacks.

const PAGE_BASE = 'https://megaplay.buzz';
const FALLBACK_KEY = 'i?LMTAx0Q6,:}50U';
const FALLBACK_IV = "W0;27ToaUpl_P%'c";

let cachedKeys: { key: string; iv: string; at: number } | null = null;

async function getDecryptKeys(signal: AbortSignal): Promise<{ key: string; iv: string }> {
  if (cachedKeys && Date.now() - cachedKeys.at < 60 * 60 * 1000) return cachedKeys;
  try {
    const res = await fetch(`${PAGE_BASE}/lib/app.main.js`, {
      headers: { 'User-Agent': ANIME_UA },
      signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]),
    });
    if (res.ok) {
      const js = await res.text();
      const key = js.match(/DOMAINS_ENC_KEY="([^"]+)"/)?.[1];
      const iv = js.match(/DOMAINS_ENC_IV="([^"]+)"/)?.[1];
      if (key && iv) {
        cachedKeys = { key, iv, at: Date.now() };
        return cachedKeys;
      }
    }
  } catch {
    // fall through to vetted defaults
  }
  return { key: FALLBACK_KEY, iv: FALLBACK_IV };
}

function padBytes(text: string, size: number): Buffer {
  const buf = Buffer.alloc(size);
  Buffer.from(text, 'utf8').copy(buf);
  return buf;
}

function decryptEnc(enc: string, key: string, iv: string): string {
  const decipher = crypto.createDecipheriv('aes-256-cbc', padBytes(key, 32), padBytes(iv, 16));
  return Buffer.concat([decipher.update(Buffer.from(enc, 'base64url')), decipher.final()]).toString('utf8');
}

interface MegaPlayTrack {
  file?: string;
  label?: string;
  kind?: string;
  default?: boolean;
}

export async function resolveMegaPlay(
  input: AnimeResolveInput,
  mapping: AnimeMapping,
  signal: AbortSignal,
): Promise<AnimeResolveResult> {
  if (!mapping.malId) throw new Error('MegaPlay unavailable: no MAL id for this title');
  const timeout = () => AbortSignal.any([signal, AbortSignal.timeout(4000)]);
  const keys = await getDecryptKeys(signal);
  const audioOrder = input.audio === 'dub' ? (['dub', 'sub'] as const) : (['sub'] as const);
  const epCandidates = uniqueNumbers([mapping.epNum, mapping.absoluteEpNum]);
  let lastError: unknown = null;

  for (const audio of audioOrder) {
    for (const ep of epCandidates) {
      try {
        const pageUrl = `${PAGE_BASE}/stream/mal/${mapping.malId}/${ep}/${audio}`;
        const pageRes = await fetch(pageUrl, {
          headers: { 'User-Agent': ANIME_UA, Referer: 'https://aniyan.to/' },
          signal: timeout(),
        });
        if (!pageRes.ok) throw new Error(`MegaPlay page ${pageRes.status}`);
        const pageHtml = await pageRes.text();
        const dataId = pageHtml.match(/data-id="(\d+)"/)?.[1];
        if (!dataId) throw new Error('MegaPlay data-id not found');

        const sourcesRes = await fetch(`${PAGE_BASE}/stream/getSources?id=${dataId}`, {
          headers: { 'User-Agent': ANIME_UA, Referer: pageUrl, 'X-Requested-With': 'XMLHttpRequest' },
          signal: timeout(),
        });
        if (!sourcesRes.ok) throw new Error(`MegaPlay getSources ${sourcesRes.status}`);
        const payload = await sourcesRes.json().catch(() => null) as {
          enc?: string;
          sources?: { file?: string } | Array<{ file?: string }>;
          tracks?: MegaPlayTrack[];
          intro?: { start?: number; end?: number };
          outro?: { start?: number; end?: number };
        } | null;
        if (!payload) throw new Error('MegaPlay getSources invalid JSON');

        let masterUrl: string | undefined;
        const plainFile = Array.isArray(payload.sources)
          ? payload.sources.find((s) => s?.file)?.file
          : payload.sources?.file;
        if (plainFile) {
          masterUrl = plainFile;
        } else if (payload.enc) {
          const decrypted = JSON.parse(decryptEnc(payload.enc, keys.key, keys.iv)) as { file?: string };
          masterUrl = decrypted.file;
        }
        if (!masterUrl) throw new Error('MegaPlay stream URL not found');

        const subtitles = (payload.tracks ?? [])
          .filter((tr) => tr.file && (!tr.kind || tr.kind === 'captions' || tr.kind === 'subtitles'))
          .map((tr) => ({
            label: tr.label || 'English',
            lang: (tr.label || 'English').toLowerCase().startsWith('en') ? 'en' : tr.label || 'en',
            url: tr.file as string,
            format: /(\w+)(?:\?|$)/.exec(tr.file as string)?.[1],
            default: !!tr.default,
          }));

        return {
          masterUrl,
          referer: `${PAGE_BASE}/`,
          origin: PAGE_BASE,
          quality: 'Auto',
          subtitles,
          hasDub: audio === 'dub',
          audioType: audio,
          intro: payload.intro && (payload.intro.end ?? 0) > (payload.intro.start ?? 0)
            ? { start: payload.intro.start ?? 0, end: payload.intro.end ?? 0 }
            : null,
          outro: payload.outro && (payload.outro.end ?? 0) > (payload.outro.start ?? 0)
            ? { start: payload.outro.start ?? 0, end: payload.outro.end ?? 0 }
            : null,
        };
      } catch (err) {
        lastError = err;
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('MegaPlay unavailable');
}
