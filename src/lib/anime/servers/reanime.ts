import crypto from 'node:crypto';
import type { AnimeResolveInput, AnimeResolveResult, AnimeSubtitleTrack } from './types';
import { ANIME_UA, uniqueNumbers } from './types';
import type { AnimeMapping } from '@/lib/anime/mapping';

// Palkia (ReAnime / FlixCloud).
//
// Chain (reverse-engineered from the FlixCloud SvelteKit bundle):
// 1. reanime.to/api/flix/{anilistId}/{ep}?mal={malId} -> embed entries
//    { serverName, dataLink (flixcloud.cc/e/{id}?v=N), dataType sub|dub }.
// 2. GET flixcloud.cc/e/{id}/__data.json -> devalue-flattened page data
//    carrying obfuscation_seed, w_payload (WASM), subtitles, chapters and
//    an obfuscated_crypto_data payload with per-load randomized field
//    names derived from SHA-256 chains over the seed.
// 3. tokenRef = data[tokenField]; GET /api/m3u8/{tokenRef} -> two keyed
//    fields (sha256(tokenRef+"vid"/"key")[:10]) holding the encrypted
//    master URL and a key fragment.
// 4. WASM unwrap: _s(seedInt) then _r(frag1, keyFrag2, tokenFrag, out, len)
//    yields a 32-byte secret; _c() points at the 32-byte playlist XOR key.
// 5. PBKDF2(secret, seed, 1000) XOR seed bytes -> SHA-256 -> AES-256-CBC
//    key decrypts the master URL (fetch9.flixcloud.cc .../master.m3u8).
// 6. Playlists (master/variants/audio) are base64 + repeating-XOR(pk)
//    obfuscated; segments are raw AES-128 TS on lostdreamland.cc fetched
//    with Referer https://flixcloud.cc/. The stream proxy decodes the
//    playlists when the signed URL carries the XOR key.

const REANIME_BASE = 'https://reanime.to';
const FLIX_BASE = 'https://flixcloud.cc';
const FLIX_REFERER = 'https://flixcloud.cc/';

type AnyRecord = Record<string, unknown>;

function shaHex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function b64Decode(value: string): Buffer {
  return Buffer.from(value, 'base64');
}

// Minimal devalue `unflatten` for the plain object/array/primitive subset
// SvelteKit emits here (verified byte-identical to devalue.unflatten).
function unflatten(values: unknown[]): AnyRecord {
  const hydrated: unknown[] = Array(values.length);
  const hydrate = (index: number): unknown => {
    if (index === -1) return undefined;
    if (index in hydrated) return hydrated[index];
    const value = values[index];
    if (!value || typeof value !== 'object') {
      hydrated[index] = value;
    } else if (Array.isArray(value)) {
      const array: unknown[] = new Array(value.length);
      hydrated[index] = array;
      for (let i = 0; i < value.length; i += 1) {
        const item = value[i];
        array[i] = typeof item === 'number' ? hydrate(item) : item;
      }
    } else {
      const object: AnyRecord = {};
      hydrated[index] = object;
      for (const key of Object.keys(value as AnyRecord)) {
        const item = (value as AnyRecord)[key];
        object[key] = typeof item === 'number' ? hydrate(item) : item;
      }
    }
    return hydrated[index];
  };
  return hydrate(0) as AnyRecord;
}

function timeoutSignal(signal: AbortSignal, ms: number): AbortSignal {
  return AbortSignal.any([signal, AbortSignal.timeout(ms)]);
}

function asRecord(value: unknown): AnyRecord | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as AnyRecord) : null;
}

function subtitleLang(label: string): string {
  const text = label.toLowerCase();
  if (/english/.test(text)) return 'en';
  if (/japanese/.test(text)) return 'ja';
  if (/spanish|castilian/.test(text)) return 'es';
  if (/portuguese/.test(text)) return 'pt';
  if (/arabic/.test(text)) return 'ar';
  if (/french/.test(text)) return 'fr';
  if (/german/.test(text)) return 'de';
  if (/italian/.test(text)) return 'it';
  if (/hindi/.test(text)) return 'hi';
  if (/indonesian|bahasa/.test(text)) return 'id';
  if (/malay/.test(text)) return 'ms';
  if (/thai/.test(text)) return 'th';
  if (/vietnam/.test(text)) return 'vi';
  if (/korean/.test(text)) return 'ko';
  if (/chinese/.test(text)) return 'zh';
  if (/russian/.test(text)) return 'ru';
  if (/turkish/.test(text)) return 'tr';
  return 'und';
}

interface FlixEntry {
  dataLink: string;
  dataType: string;
}

async function fetchFlixEntries(
  mapping: AnimeMapping,
  signal: AbortSignal,
): Promise<FlixEntry[]> {
  const epCandidates = uniqueNumbers([mapping.epNum, mapping.absoluteEpNum]);
  for (const ep of epCandidates) {
    try {
      const res = await fetch(`${REANIME_BASE}/api/flix/${mapping.anilistId}/${ep}?mal=${mapping.malId ?? ''}`, {
        headers: { 'User-Agent': ANIME_UA, Referer: `${REANIME_BASE}/`, Accept: 'application/json' },
        signal: timeoutSignal(signal, 6000),
      });
      if (!res.ok) continue;
      const json = await res.json().catch(() => null) as unknown;
      const list = (Array.isArray(json) ? json : (asRecord(json)?.result ?? asRecord(json)?.data ?? asRecord(json)?.servers ?? [])) as unknown[];
      const entries: FlixEntry[] = [];
      for (const item of list) {
        const record = asRecord(item);
        const link = typeof record?.dataLink === 'string' ? record.dataLink : (typeof record?.url === 'string' ? record.url : '');
        if (link) {
          entries.push({ dataLink: link, dataType: String(record?.dataType || '').toLowerCase() });
        }
      }
      if (entries.length) return entries;
    } catch {
      // try next episode candidate
    }
  }
  return [];
}

async function fetchPageData(embedId: string, version: string, signal: AbortSignal): Promise<AnyRecord> {
  const res = await fetch(`${FLIX_BASE}/e/${embedId}/__data.json?v=${encodeURIComponent(version)}`, {
    headers: { 'User-Agent': ANIME_UA, Referer: `${REANIME_BASE}/`, Accept: 'application/json' },
    signal: timeoutSignal(signal, 8000),
  });
  if (!res.ok) throw new Error(`Palkia page data ${res.status}`);
  const json = await res.json().catch(() => null) as AnyRecord | null;
  const nodes = (json?.nodes ?? []) as Array<AnyRecord | null>;
  for (const node of nodes) {
    const values = node?.data;
    if (!Array.isArray(values)) continue;
    try {
      const data = unflatten(values);
      if (typeof data.obfuscation_seed === 'string' && typeof data.w_payload === 'string') {
        return data;
      }
    } catch {
      // keep searching nodes
    }
  }
  throw new Error('Palkia page data missing stream payload');
}

export async function resolveReAnime(
  input: AnimeResolveInput,
  mapping: AnimeMapping,
  signal: AbortSignal,
): Promise<AnimeResolveResult> {
  const entries = await fetchFlixEntries(mapping, signal);
  if (!entries.length) throw new Error('Palkia has no stream for this episode.');
  const entry =
    entries.find((item) => item.dataType === input.audio) ||
    entries.find((item) => item.dataType.includes(input.audio)) ||
    entries[0];

  const embedLink = entry.dataLink.startsWith('http') ? entry.dataLink : `${REANIME_BASE}${entry.dataLink}`;
  const embedId = embedLink.match(/\/e\/([^/?#]+)/)?.[1];
  if (!embedId) throw new Error('Palkia embed link is malformed.');
  let version = '1';
  try {
    version = new URL(embedLink).searchParams.get('v') || '1';
  } catch {
    // keep default version
  }

  const data = await fetchPageData(embedId, version, signal);
  const seed = String(data.obfuscation_seed);

  // Field-name derivation (mirrors the bundle's Zr()).
  let e = seed;
  for (let a = 0; a < 3; a += 1) e = shaHex(e + String(a));
  let r = e;
  for (let a = 0; a < 3; a += 1) r = shaHex(r + String(a));
  const fields = {
    keyField: `kf_${e.substring(8, 16)}`,
    ivField: `ivf_${e.substring(16, 24)}`,
    containerName: `cd_${e.substring(24, 32)}`,
    arrayName: `ad_${e.substring(32, 40)}`,
    objectName: `od_${e.substring(40, 48)}`,
    tokenField: `${e.substring(48, 64)}_${e.substring(56, 64)}`,
    keyFrag2Field: `${r.substring(0, 16)}_${r.substring(16, 24)}`,
  };

  const container = asRecord(data.obfuscated_crypto_data)?.[fields.containerName];
  const arrayValue = asRecord(container)?.[fields.arrayName];
  const firstObject = Array.isArray(arrayValue) ? asRecord(arrayValue[0]) : null;
  const fragObject = asRecord(firstObject?.[fields.objectName]) || firstObject;
  const frag1B64 = typeof fragObject?.[fields.keyField] === 'string' ? (fragObject[fields.keyField] as string) : '';
  const ivB64 = typeof fragObject?.[fields.ivField] === 'string' ? (fragObject[fields.ivField] as string) : '';
  const keyFrag2B64 = typeof data[fields.keyFrag2Field] === 'string' ? (data[fields.keyFrag2Field] as string) : '';
  const tokenRef = typeof data[fields.tokenField] === 'string' ? (data[fields.tokenField] as string) : '';
  if (!frag1B64 || !ivB64 || !keyFrag2B64 || !tokenRef) {
    throw new Error('Palkia stream data is incomplete.');
  }

  const tokenRes = await fetch(`${FLIX_BASE}/api/m3u8/${encodeURIComponent(tokenRef)}`, {
    headers: { 'User-Agent': ANIME_UA, Referer: `${REANIME_BASE}/`, Accept: 'application/json' },
    signal: timeoutSignal(signal, 8000),
  });
  if (!tokenRes.ok) throw new Error(`Palkia token ${tokenRes.status}`);
  const tokenData = (await tokenRes.json().catch(() => null)) as AnyRecord | null;
  const encryptedUrlB64 = tokenData?.[shaHex(`${tokenRef}vid`).substring(0, 10)];
  const tokenFragB64 = tokenData?.[shaHex(`${tokenRef}key`).substring(0, 10)];
  if (typeof encryptedUrlB64 !== 'string' || typeof tokenFragB64 !== 'string') {
    throw new Error('Palkia token response is incomplete.');
  }

  // WASM unwrap (bundle's Yr()): seed the PRNG, then decode frag1 with
  // keyFrag2 + token fragment; _c() exposes the playlist XOR key.
  const frag1 = b64Decode(frag1B64);
  const keyFrag2 = b64Decode(keyFrag2B64);
  const tokenFrag = b64Decode(tokenFragB64);
  const wasm = (await WebAssembly.instantiate(new Uint8Array(b64Decode(String(data.w_payload))), {})) as unknown as { instance: WebAssembly.Instance };
  const exportsAny = wasm.instance.exports as unknown as {
    memory: WebAssembly.Memory;
    _s: (seed: number) => void;
    _r: (a: number, b: number, c: number, d: number, len: number) => void;
    _c: () => number;
  };
  const memory = exportsAny.memory;
  const len = frag1.length;
  const offIn = 1000;
  const offFrag2 = offIn + len;
  const offToken = offFrag2 + len;
  const offOut = offToken + len;
  if (memory.buffer.byteLength < offOut + len) {
    memory.grow(Math.ceil((offOut + len - memory.buffer.byteLength) / 65536));
  }
  const view = new Uint8Array(memory.buffer);
  view.set(frag1, offIn);
  view.set(keyFrag2, offFrag2);
  view.set(tokenFrag, offToken);
  exportsAny._s(parseInt(seed.substring(0, 8), 16));
  exportsAny._r(offIn, offFrag2, offToken, offOut, len);
  const unwrapped = Buffer.from(new Uint8Array(memory.buffer).subarray(offOut, offOut + len));
  const playlistKeyOffset = exportsAny._c();
  const playlistKey = Buffer.from(new Uint8Array(memory.buffer).slice(playlistKeyOffset, playlistKeyOffset + 32));
  if (!playlistKey.length) throw new Error('Palkia playlist key unavailable.');

  // PBKDF2 -> XOR seed -> SHA-256 is the AES key (bundle's Qr()).
  const derived = crypto.pbkdf2Sync(unwrapped, Buffer.from(seed, 'utf8'), 1000, 32, 'sha256');
  for (let i = 0; i < derived.length; i += 1) {
    derived[i] ^= seed.charCodeAt(i % seed.length);
  }
  const aesKey = crypto.createHash('sha256').update(derived).digest();
  const decipher = crypto.createDecipheriv('aes-256-cbc', aesKey, b64Decode(ivB64));
  const masterUrl = Buffer.concat([
    decipher.update(b64Decode(encryptedUrlB64)),
    decipher.final(),
  ]).toString('utf8').trim();
  if (!/^https?:\/\//i.test(masterUrl)) {
    throw new Error('Palkia stream URL decryption failed.');
  }

  const subtitles: AnimeSubtitleTrack[] = [];
  if (Array.isArray(data.subtitles)) {
    for (const item of data.subtitles as unknown[]) {
      const record = asRecord(item);
      const url = typeof record?.url === 'string' ? record.url : '';
      if (!url) continue;
      const label = typeof record?.language === 'string' && record.language ? record.language : 'Subtitle';
      subtitles.push({
        label,
        lang: subtitleLang(label),
        url,
        format: typeof record?.format === 'string' ? record.format : undefined,
        default: record?.default === true,
      });
    }
  }

  let intro: AnimeResolveResult['intro'] = null;
  let outro: AnimeResolveResult['outro'] = null;
  if (Array.isArray(data.chapters)) {
    for (const item of data.chapters as unknown[]) {
      const record = asRecord(item);
      const title = typeof record?.title === 'string' ? record.title : '';
      const start = typeof record?.start === 'number' ? record.start : null;
      const end = typeof record?.end === 'number' ? record.end : null;
      if (start === null || end === null) continue;
      if (/intro/i.test(title) && !intro) intro = { start, end };
      if (/(ending|outro)/i.test(title) && !outro) outro = { start, end };
    }
  }

  return {
    masterUrl,
    referer: FLIX_REFERER,
    origin: FLIX_BASE,
    quality: 'Auto',
    subtitles,
    hasDub: true,
    audioType: input.audio,
    xorPlaylistKey: playlistKey.toString('base64'),
    intro,
    outro,
  };
}
