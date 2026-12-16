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
  npm install --omit=dev

  cd "$APP_DIR"
  npm install
  npm run build

  pm2 restart moovie-web
  pm2 restart moovie-backend
  echo "[$(date -Is)] Deploy finished successfully."
} >> "$LOG_FILE" 2>&1
