#!/bin/sh
# Run on the NEW VPS after compose files exist, BEFORE or AFTER first up.
# Usage: ./scripts/restore-backup.sh /path/to/portfolio-backup
set -eu

SRC="${1:-}"
if [ -z "$SRC" ] || [ ! -d "$SRC" ]; then
  echo "Usage: $0 /path/to/portfolio-backup"
  echo "Expected: portfolio.db and optional work/"
  exit 1
fi

if [ ! -f "$SRC/portfolio.db" ]; then
  echo "Missing $SRC/portfolio.db"
  exit 1
fi

APP_DIR="${APP_DIR:-$HOME/sites/portfolio}"
cd "$APP_DIR"

echo "Stopping web (if running)…"
docker compose stop web 2>/dev/null || true

VOL_DATA="$(docker volume ls -q | grep portfolio_data | head -n1 || true)"
VOL_WORK="$(docker volume ls -q | grep work_uploads | head -n1 || true)"

# Ensure volumes exist by starting once if needed.
if [ -z "$VOL_DATA" ] || [ -z "$VOL_WORK" ]; then
  echo "Creating volumes via compose…"
  docker compose up -d --no-start web 2>/dev/null || docker compose create web
  VOL_DATA="$(docker volume ls -q | grep portfolio_data | head -n1)"
  VOL_WORK="$(docker volume ls -q | grep work_uploads | head -n1)"
fi

echo "Restoring DB into volume: $VOL_DATA"
docker run --rm \
  -v "$VOL_DATA:/data" \
  -v "$(cd "$SRC" && pwd):/backup:ro" \
  alpine sh -c 'cp /backup/portfolio.db /data/portfolio.db && touch /data/.seeded && chmod 664 /data/portfolio.db'

if [ -d "$SRC/work" ]; then
  echo "Restoring work images into volume: $VOL_WORK"
  docker run --rm \
    -v "$VOL_WORK:/work" \
    -v "$(cd "$SRC/work" && pwd):/backup:ro" \
    alpine sh -c 'mkdir -p /work && cp -a /backup/. /work/ && chmod -R a+rX /work'
fi

echo "Starting web…"
SEED_FORCE= docker compose up -d --force-recreate --no-build web

echo "Restore complete. Seed will be skipped (.seeded present)."
