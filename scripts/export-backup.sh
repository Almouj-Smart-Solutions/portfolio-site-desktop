#!/bin/sh
# Run on the OLD VPS from ~/sites/portfolio (compose directory).
# Creates ./portfolio-backup/ with DB + uploaded work images.
set -eu

OUT="${1:-./portfolio-backup}"
mkdir -p "$OUT/work"

echo "Exporting SQLite DB…"
docker compose exec -T web cat /data/portfolio.db > "$OUT/portfolio.db"

echo "Exporting work uploads…"
# Copy from the running container (covers volume-mounted uploads).
docker compose cp web:/app/public/assets/work/. "$OUT/work/"

# Marker so first boot restores instead of running the code seeder.
date -u +"exported_at=%Y-%m-%dT%H:%M:%SZ" > "$OUT/BACKUP_META.txt"
echo "source=old-vps" >> "$OUT/BACKUP_META.txt"

echo "Done: $OUT"
echo "  - portfolio.db"
echo "  - work/   (images)"
echo "Share this folder (zip it) so it can be used as the first-deploy seed."
