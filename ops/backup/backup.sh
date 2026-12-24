#!/usr/bin/env bash
# Moovie daily backup: SQLite DB (online .backup) + env/config files.
# Output: /var/backups/moovie/moovie-<timestamp>.tar.gz (mode 600, has secrets).
# Retention: newest 7 archives. Notifies Discord on success/failure.
set -uo pipefail

APP_DIR="/var/www/moovie"
BKP_DIR="/var/backups/moovie"
STAMP="$(date +%Y%m%d-%H%M%S)"
WORK="$(mktemp -d)"
OUT="$BKP_DIR/moovie-$STAMP.tar.gz"
STATUS="ok"
DETAIL=""

cleanup() { rm -rf "$WORK"; }
trap cleanup EXIT

mkdir -p "$BKP_DIR" "$WORK/stage/db" "$WORK/stage/etc"

# Database: consistent online backup (handles WAL correctly).
DB_FILE="$APP_DIR/server/data/moovie.db"
if [ -f "$DB_FILE" ] && command -v sqlite3 >/dev/null 2>&1; then
  if ! sqlite3 "$DB_FILE" ".backup '$WORK/stage/db/moovie.db'"; then
    STATUS="fail"; DETAIL="sqlite3 .backup failed"
  fi
elif [ -f "$DB_FILE" ]; then
  cp "$DB_FILE" "$WORK/stage/db/moovie.db" || { STATUS="fail"; DETAIL="db copy failed (sqlite3 missing?)"; }
else
  STATUS="fail"; DETAIL="database file not found: $DB_FILE"
fi

# Configs + secrets (mode 600 archive).
for f in \
  "$APP_DIR/.env" \
  "$APP_DIR/server/.env" \
  "/etc/moovie-shield/shield.env" \
  "/etc/anubis/moovie.botPolicies.yaml" \
  "/etc/anubis/moovie.env" \
  "/var/lib/moovie-shield/blocked.json" \
  "/var/lib/moovie-shield/whitelist.json" \
  "/etc/cron.d/moovie-backup" \
  "/etc/systemd/system/moovie-shield.service"
do
  if [ -e "$f" ]; then
    mkdir -p "$WORK/stage/$(dirname "$f" | sed 's|^/||')"
    cp -a "$f" "$WORK/stage/$(dirname "$f" | sed 's|^/||')/" 2>/dev/null || true
  fi
done
tar czf "$WORK/sites.tar.gz" -C /etc/nginx sites-available conf.d 2>/dev/null || true
cp "$WORK/sites.tar.gz" "$WORK/stage/etc/nginx-sites.tar.gz" 2>/dev/null || true

if [ "$STATUS" = "ok" ]; then
  if tar czf "$OUT" -C "$WORK/stage" . 2>/dev/null; then
    chmod 600 "$OUT"
    SIZE="$(du -h "$OUT" | cut -f1)"
    # Retention: keep newest 7.
    ls -t "$BKP_DIR"/moovie-*.tar.gz 2>/dev/null | tail -n +8 | while read -r old; do rm -f "$old"; done
    DETAIL="Backup written: $OUT ($SIZE)"
  else
    STATUS="fail"; DETAIL="tar failed"
  fi
fi

# Discord notify (best effort; never fails the backup).
WEBHOOK=""
if [ -r /etc/moovie-shield/shield.env ]; then
  WEBHOOK="$(grep -E '^DISCORD_WEBHOOK_URL=' /etc/moovie-shield/shield.env | head -1 | cut -d= -f2-)"
fi
if [ -n "$WEBHOOK" ]; then
  if [ "$STATUS" = "ok" ]; then
    TITLE="Daily backup OK"; COLOR=3066993
  else
    TITLE="Daily backup FAILED"; COLOR=15158332
  fi
  curl -s -m 8 -o /dev/null -X POST "$WEBHOOK" -H 'Content-Type: application/json' -d "{\"username\":\"Moovie Shield\",\"embeds\":[{\"title\":\"$TITLE\",\"color\":$COLOR,\"description\":\"$DETAIL\",\"timestamp\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",\"footer\":{\"text\":\"Moovie backup · moovie.fun\"}}]}" || true
fi

echo "[$(date -Is)] $STATUS $DETAIL"
[ "$STATUS" = "ok" ]
