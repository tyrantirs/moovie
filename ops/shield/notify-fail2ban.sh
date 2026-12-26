#!/usr/bin/env bash
# fail2ban action helper: reports an SSH ban for a Discord alert. The jail's
# UFW action blocks only the OpenSSH application, not website traffic.
# Usage: notify-fail2ban.sh ban <ip>
set -u
IP="${2:-${1:-}}"
[ -n "$IP" ] || exit 0
SECRET=""
if [ -r /etc/moovie-shield/shield.env ]; then
  SECRET="$(grep -E '^SHIELD_SECRET=' /etc/moovie-shield/shield.env | head -1 | cut -d= -f2-)"
fi
[ -n "$SECRET" ] || exit 0
curl -s -m 3 -o /dev/null -X POST http://127.0.0.1:4010/event \
  -H 'Content-Type: application/json' \
  -H "x-shield-secret: $SECRET" \
  -d "{\"ip\":\"$IP\",\"kind\":\"sshd-ban\",\"method\":\"\",\"path\":\"ssh\",\"ua\":\"fail2ban\",\"source\":\"fail2ban\",\"meta\":{}}" || true
exit 0
