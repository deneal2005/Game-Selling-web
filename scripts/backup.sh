#!/usr/bin/env bash
# Dumps the whole database to one file. Run it daily from cron on a machine that is not the database server.
#   DATABASE_URL=postgres://... ./scripts/backup.sh /path/to/backups
# Restore into an empty database: pg_restore --no-owner --dbname "$DATABASE_URL" file.dump
# Account logins stay encrypted in the dump. Without CREDENTIALS_KEY they cannot be read, so keep that key somewhere else.
set -euo pipefail
umask 077
dir="${1:?Give a folder to write to}"
keep_days="${KEEP_DAYS:-30}"
mkdir -p "$dir"
file="$dir/mlbb-$(date -u +%Y%m%d-%H%M%S).dump"
trap 'rm -f "$file.part"' EXIT
pg_dump --format=custom --no-owner --file "$file.part" "${DATABASE_URL:?DATABASE_URL is not set}"
pg_restore --list "$file.part" > /dev/null
mv "$file.part" "$file"
find "$dir" -maxdepth 1 -name 'mlbb-*.dump' -mtime "+$keep_days" -delete
echo "$file"
