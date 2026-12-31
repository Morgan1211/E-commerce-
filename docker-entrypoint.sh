#!/bin/sh
# Container entrypoint: make the SQLite directory writable, then drop root.
#
# Why this exists: bind mounts and cloud volumes (Fly.io, Docker named volumes on
# some drivers, Kubernetes PVCs) are created root:root even when the image's own
# /app/data is owned by the app user. The app then fails on first write with
# EACCES/SQLITE_CANTOPEN. Fixing ownership needs root, and the app should not
# keep root — so: fix, then hand over.
set -eu

DATA_DIR="$(dirname "${DATABASE_PATH:-/app/data/morgan-deals.db}")"

if [ "$(id -u)" = "0" ]; then
  mkdir -p "$DATA_DIR"
  chown -R nextjs:nodejs "$DATA_DIR" 2>/dev/null || true
  if command -v setpriv >/dev/null 2>&1; then
    exec setpriv --reuid=nextjs --regid=nodejs --init-groups "$@"
  fi
  echo "[entrypoint] setpriv unavailable — running as root (not recommended)" >&2
fi

exec "$@"
