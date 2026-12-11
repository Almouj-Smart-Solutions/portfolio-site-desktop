# First-deploy seed from live backup

The old VPS backup is packaged as the production seed:

- [`deploy/seed/portfolio.db`](seed/portfolio.db) — live SQLite content
- [`deploy/seed/work/`](seed/work/) — uploaded work-volume images

On **first container boot**, [`scripts/docker-entrypoint.sh`](../scripts/docker-entrypoint.sh):

1. Copies backup work images into the `work_uploads` volume
2. Restores `portfolio.db` into `/data`
3. Runs Prisma migrations
4. Skips `prisma/seed.ts` (so admin content is not overwritten)
5. Writes `/data/.seeded`

`SEED_FORCE=1` still runs the **code** seeder from `lib/data.ts` (not the backup). Use that only if you intentionally want to reset to static seed data.

## Refresh the seed from a new backup

```bash
# after downloading portfolio-backup.tar.gz
tar -xzf portfolio-backup.tar.gz -C deploy/backup
# or extract then:
robocopy deploy\backup\portfolio-backup\work deploy\seed\work /E
copy /Y deploy\backup\portfolio-backup\portfolio.db deploy\seed\portfolio.db
```

Commit `deploy/seed/` and redeploy so the next image build includes it.

## Manual restore on a running VPS

```bash
./scripts/restore-backup.sh ./portfolio-backup
```
