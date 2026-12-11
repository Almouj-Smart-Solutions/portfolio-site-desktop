#!/bin/sh
set -e

mkdir -p /data /app/public/assets/work /app/data-seed

# Seed bundled / backup work images into the uploads volume (never overwrite newer files).
if [ -d /app/asset-seed ]; then
  cp -an /app/asset-seed/. /app/public/assets/work/ || true
fi
if [ -d /app/asset-seed-backup ]; then
  cp -an /app/asset-seed-backup/. /app/public/assets/work/ || true
fi

# Volume mounts often start as root — make sure the app user can write uploads.
chown -R nextjs:nodejs /data /app/public/assets/work || true
chmod -R u+rwX,g+rwX /data /app/public/assets/work || true

RESTORED_BACKUP=0
# First boot: restore live backup DB instead of the code seeder when available.
if [ ! -f /data/.seeded ] && [ -f /app/data-seed/portfolio.db ]; then
  echo "Restoring database from packaged backup seed…"
  cp /app/data-seed/portfolio.db /data/portfolio.db
  chown nextjs:nodejs /data/portfolio.db || true
  chmod 664 /data/portfolio.db || true
  RESTORED_BACKUP=1
fi

su-exec nextjs node /app/node_modules/prisma/build/index.js migrate deploy

# Code seeder: only if forced, or first boot with no backup DB.
if [ "$SEED_FORCE" = "1" ] || [ "$SEED_FORCE" = "true" ]; then
  echo "SEED_FORCE set — running prisma seed…"
  su-exec nextjs node /app/node_modules/tsx/dist/cli.mjs /app/prisma/seed.ts
  su-exec nextjs touch /data/.seeded
elif [ ! -f /data/.seeded ]; then
  if [ "$RESTORED_BACKUP" = "1" ]; then
    echo "Backup DB restored — skipping code seeder."
  else
    echo "No backup seed found — running prisma seed…"
    su-exec nextjs node /app/node_modules/tsx/dist/cli.mjs /app/prisma/seed.ts
  fi
  su-exec nextjs touch /data/.seeded
fi

exec su-exec nextjs node server.js
