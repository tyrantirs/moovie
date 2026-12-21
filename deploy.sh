#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/var/www/moovie"
LOG_FILE="/var/log/moovie-deploy.log"

{
  echo "[$(date -Is)] Starting deploy..."
  cd "$APP_DIR"
  git fetch origin
  git reset --hard origin/main

  cd "$APP_DIR/server"
  npm ci --omit=dev

  cd "$APP_DIR"
  npm ci
  npm run build

  install -m 0644 "$APP_DIR/ops/anubis/moovie.env" /etc/anubis/moovie.env
  install -m 0644 "$APP_DIR/ops/anubis/moovie.botPolicies.yaml" /etc/anubis/moovie.botPolicies.yaml
  systemctl enable anubis@moovie
  systemctl restart anubis@moovie

  install -m 0644 "$APP_DIR/ops/nginx/moovie.conf" /etc/nginx/sites-available/moovie
  install -m 0644 "$APP_DIR/ops/nginx/fastcdn.hahaevilcraft.site.conf" \
    /etc/nginx/sites-available/fastcdn.hahaevilcraft.site
  nginx -t
  systemctl reload nginx

  pm2 restart moovie-web
  pm2 restart moovie-backend
  echo "[$(date -Is)] Deploy finished successfully."
} >> "$LOG_FILE" 2>&1
