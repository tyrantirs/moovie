# Moovie Shield

> **Operating policy for any AI/human working on Shield:
> [`docs/SHIELD-AI-PROMPT.md`](SHIELD-AI-PROMPT.md)** — read it first.
> Core rule: deny the resource and ban the tooling, never the viewer.

> **⚠️ AUTOMATIC BANNING IS DISABLED (owner directive, Dec 26 2026).**
> Shield detects and warns in Discord, and refuses abusive *requests* at
> the app layer, but bans **nobody** automatically. IP blocks are manual
> only (panel / Discord button / admin API), until the owner explicitly
> re-enables them (`SHIELD_AUTO_BAN=1`). The tables below describe the
> detection scoring; "block" outcomes are warn-only while disabled.

Scrape / leech protection with Discord alerts and one-click Block / Unblock.

## How it works

```
Browser / scraper
  │
  ├─ nginx (public edge) ── deny list from /etc/nginx/moovie-blocklist.conf
  │     └─ Anubis (moovie.fun): denies scanner agents + non-browser UAs,
  │        challenges real browsers with proof-of-work
  ├─ lightspeed.moovie.fun (no Anubis) ── app-level Shield in Next routes
  │
  ├─ Next.js routes (/api/watch, /api/luffy*, /api/rayquaza*, subtitles, introdb)
  │     └─ src/lib/shield.ts → POST http://127.0.0.1:4010/event
  ├─ Express backend (/api/*, /api/vumeto, /ws, auth failures)
  │     └─ server/shield.js → same guard endpoint
  │
  └─ moovie-shield.service (security/guard.mjs, localhost:4010)
        ├─ scoring → request/API decisions → blocked.json (shared with both apps) + nginx deny list
        ├─ Discord webhook embeds with [Block] [Unblock] [Whitelist] URL buttons
        ├─ tails /var/log/nginx/access.log for edge denies / 429s Anubis stopped
        └─ receives SSH bans from fail2ban → alert only (fail2ban blocks SSH port 22)
```

## Rules

**Instant block on the first event (hard signals)**

| Signal | Result |
| --- | --- |
| Scanner paths (`/.env`, `/wp-*`, `phpmyadmin`, `*.php`, `actuator`, …) | Request rejected; non-browser automation gets a 24 h stream-API block. Browser-like requests are never banned by this signal alone. |
| Bot / script User-Agent (`curl`, `wget`, `python-requests`, `go-http-client`, `scrapy`, `sqlmap`, headless, …) | 24 h stream-API block **only on stream/sensitive paths**; homepage-only bots are not banned (Anubis already refuses them). Browser-like UAs are not banned by UA matching |
| Known crawler UA hitting stream APIs | Request rejected; 24 h stream-API block |
| Foreign `Origin` or `Referer` on stream APIs (leeching via another site) | Request rejected; non-browser leech traffic gets a 24 h stream-API block |
| No `Origin` **and** no `Referer` on resolve endpoints | Soft signal only; embedded browsers can omit both |
| Proxy probe for private/local/metadata targets (`169.254.169.254`, `localhost`, …) | Request rejected; 24 h stream-API block |
| SSH brute-force (fail2ban ban) | UFW blocks the OpenSSH application (port 22); Discord alert only, no website ban |

**Playback volume never creates an IP block.** Watch, resolver, subtitle, and
segment requests can be rejected individually or receive the route's normal
429 rate limit response. Their volume and subtitle discovery only produce
warnings. Clear scraper/leech signals create a 24-hour stream-API block;
browser-like users are exempt from volume-based blocks. Permanent site blocks
are reserved for explicit operator actions in the admin panel or signed
Discord controls.

**Warn on accumulated signals (score ≥ 35 in 10 min; sign-in failures never ban)**

- Missing Origin+Referer from a browser UA, missing `Sec-Fetch-*`
- ≥ 25 distinct titles / 10 min (enumeration warning)
- ≥ 15 stream resolver requests / minute (burst warning)
- Rate-limit hits, auth failures (sign-in typos are cheap: 15 pts; admin-code failures: 34 pts), rejected proxy targets, bad methods

First soft event already sends a Discord **warning** (deduped per IP / 10 min).

**Real-user safety:** old/TV/embedded browsers are explicitly allowed at the
Anubis edge (Tizen, webOS, SmartTV, HbbTV, PlayStation, …) and the
non-browser DENY only covers `/api/`, `/stream`, `/watch` paths. `http://`
visitors are redirected to HTTPS by nginx, and `http://` Origin/Referer
headers are accepted (checks are by hostname). Missing User-Agent on media
segment fetches is only a soft score — TV webviews that omit it keep playing.
Playback rate limits return 429 responses without adding the viewer's IP to
the blocklist.
Whitelisted IPs (incl. `127.0.0.1`) skip everything — whitelist your own IP
in the admin panel before testing attacks from it.

## Discord controls

Each alert shows the IP, action, **exact requested URL**, request count from
nginx in the last 10 minutes, and the reason. A foreign Origin or Referer adds
the leeching site's hostname.

A webhook cannot receive button callbacks, so alert embeds carry **URL
buttons**: `Block IP`, `Unblock IP`, `Whitelist IP`, `Admin Panel`. They open
`https://moovie.fun/shield/action?token=…` — an HMAC-signed, 7-day link that
shows a confirm page (prefetchers can't trigger it). Confirming posts a
follow-up embed (`IP unblocked`, …). Everything can also be done in
**`/admin` → Moovie Shield** (blocked list, manual IP/CIDR block with
scope + duration, whitelist, recent events).

## Files

| Path | What |
| --- | --- |
| `security/guard.mjs` | Guard daemon (zero-dep Node, localhost:4010) |
| `src/lib/shield.ts` | Next route guard + CORS origin allow-listing |
| `server/shield.js` | Express guard + admin proxy routes |
| `ops/shield/` | systemd unit, sudoers (nginx reload only), fail2ban notifier, env template |
| `ops/nginx/moovie-shield.conf` | log format, rate-limit zones, `server_tokens off` |
| `ops/nginx/*.conf` | blocklist include, shield access log, per-location limits, `/shield/action` proxy |
| `ops/anubis/moovie.botPolicies.yaml` | deny scanner agents + non-browser UAs |
| `ops/fail2ban/` | sshd jail (5 tries/10 min → 1 h+, escalating) + Discord bridge |
| `/var/lib/moovie-shield/` (VPS) | `blocked.json` (shared state), `events.jsonl` (audit log) |
| `/etc/nginx/moovie-blocklist.conf` (VPS) | generated nginx `deny` list |
| `/etc/moovie-shield/shield.env` (VPS, 600) | `SHIELD_SECRET`, `DISCORD_WEBHOOK_URL` — **never commit** |

## Configuration

Generate independent secrets; the **same** `SHIELD_SECRET` goes in three
places: web `.env`, `server/.env`, and `/etc/moovie-shield/shield.env`.

```bash
openssl rand -hex 32
```

Local dev without the guard: leave `SHIELD_SECRET` unset — routes still
enforce the local hard rules (bot UA, foreign origin, blocklist file if present).

## Operations

```bash
systemctl status moovie-shield
journalctl -u moovie-shield -f
tail -f /var/lib/moovie-shield/events.jsonl
curl -s http://127.0.0.1:4010/health
fail2ban-client status sshd
```

Unblock from shell (last resort): remove the IP from
`/var/lib/moovie-shield/blocked.json`, then `systemctl restart moovie-shield`
(it regenerates the nginx deny list on boot).

## Rollback

1. `systemctl disable --now moovie-shield`
2. Restore previous nginx sites + Anubis policy from backup, `nginx -t && systemctl reload nginx`, restart `anubis@moovie`
3. Apps fail open to local hard rules when the guard/blocklist are absent.

## Security notes

- Rotate the VPS root password and the Discord webhook if either was ever
  shared outside the server — both are full-access credentials.
- `next start` binds `127.0.0.1` only; port 3000 must never be reachable
  from the internet (UFW + localhost bind + nginx-only ingress).
- Automatic API blocks expire after 24 hours and cannot deny the rest of the
  site. Operators can add permanent IP or CIDR blocks from `/admin` when the
  evidence is clear.
- On startup, Shield removes legacy automatic site-wide bans and keeps
  operator-created blocks.


## P0 hardening (Dec 2026)

- **Backups:** daily 03:30 UTC via `/etc/cron.d/moovie-backup` →
  `/usr/local/libexec/moovie-backup`. Archives land in `/var/backups/moovie/`
  (mode 600 — they contain env secrets), newest 7 kept. DB is taken with
  sqlite3 `.backup` (WAL-safe). Discord embed on success/failure.
  Restore: untar, put back `db/moovie.db` and the `etc/`/`var/www/` files.
- **Health alerts:** guard probes web (127.0.0.1:3000) and backend
  (127.0.0.1:4000/api/health) every minute; DOWN after 3 misses, recovery
  notice on return. Cert (<14d warn / <3d critical), disk (>80/90%) and
  memory (<8% free) conditions alert once/day. Daily digest at 04:00 UTC
  (`SHIELD_DIGEST_UTC_HHMM`) summarises blocks and 24 h events.
- **Firewall sync:** site-scope blocks also add `ufw deny` (SSH included);
  removed on unblock/whitelist/expiry. Guard unit whitelists `/etc/ufw` and
  `/run` in its sandbox for this. Manual rollback:
  `ufw delete deny from <ip>`.
- **Admin-unlock alert:** every successful admin-code entry pings Discord
  (IP + UA) via the backend.
- **SSH:** key-only (`/etc/ssh/sshd_config.d/00-moovie-shield.conf` —
  must sort first, OpenSSH uses the first match). Break-glass root password
  is stored only on the operator's machine, never on the VPS.
- **Build:** production build is plain `next build` (no turbopack);
  `.next/` is git-ignored and must never be committed (mixed artifacts
  caused missing-chunk crashes).
