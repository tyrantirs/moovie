# Anime direct servers (Pokemon-god names)

Shown in the player’s **Direct** server list only for anime titles
(TMDB Japanese original language + Animation genre), alongside the
regular Arceus/Giratina servers. Sub/Dub toggle lives in the player’s
server popover.

| Pill | Provider | Flow |
| --- | --- | --- |
| **Rayquaza** | MegaPlay (`megaplay.buzz`) | MAL page → `data-id` → `getSources` → AES-256-CBC decrypt (`enc`, keys from `app.main.js` `DOMAINS_ENC_KEY/IV`) → master `.m3u8` + caption tracks + intro/outro. Dub falls back to Sub with `hasDub:false`. |
| **Dialga** | KickAssAnime (`kaa.al`) | `fsearch` → slug → episodes → episode servers → krussdomi cat-player → dual-audio master (Japanese default + English group; switch via player audio menu). |
| **Palkia** | ReAnime / FlixCloud | **Not implemented.** The flix API (`reanime.to/api/flix/{anilistId}/{epNum}?mal={malId}`) responds, but the embed payload is per-load randomized obfuscation (`aes256cbc`) unwrapped by a tiny WASM module buried in minified page chunks. Resolver stub returns a clean 502 so only the Palkia pill errors. |

## Shared pieces

- **Mapping** (`src/lib/anime/mapping.ts`): TMDB detail (season name +
  episode offset) → AniList GraphQL (title search, SEQUEL relations walk
  for season > 1) → `{ anilistId, idMal, epNum, absoluteEpNum }`.
  Results cached 1h in memory.
- **Resolve API**: `GET /api/anime/resolve?server=<rayquaza|dialga|palkia>&tmdbId=&title=&type=tv|movie&season=&episode=&absolute=&audio=sub|dub`
  — Shield-guarded (`anime-resolve`), 12/min rate limit, 4s per-hop
  timeouts, 20s overall deadline, per-provider fallbacks.
- **Proxy** (`/api/stream/proxy?d=<signed>`): served by the Next server
  on `moovie.fun` via exact nginx locations in the private (8081)
  server block for `/api/anilist`, `/api/anime/resolve`,
  `/api/stream/proxy` — without them the Express `/api/` catch-all
  shadows every Next `/api/*` route except `/api/watch` (404). all returned stream,
  subtitle and thumbnail URLs are HMAC-signed (30 min, `STREAM_PROXY_SECRET`
  or fallback `SHIELD_SECRET`) and rewritten server-side with the
  provider’s `Referer`/`Origin`/`User-Agent`. Playlists, AES keys and
  `.vtt` cue URLs are rewritten through the proxy; SSRF-safe upstream
  fetching (same guards as the Giratina luffy proxy).

## Pokemon-god naming

Arceus (partner vault) · Giratina (Citadel/lightspeed) · Rayquaza
(MegaPlay) · Dialga (KAA) · Palkia (ReAnime, pending).
