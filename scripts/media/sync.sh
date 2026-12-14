#!/usr/bin/env bash
# Copies the built media to the host. Run it by hand, after `pnpm media:build`:
#
#   MEDIA_SYNC_TARGET=<admin>@<host> scripts/media/sync.sh [--dry-run]
#
# Files must belong to `deploy`, so the remote side runs as that user. Nothing is deleted on the host: an older image
# still needs its files after a rollback.
set -euo pipefail

cd "$(dirname "$0")/../.."

target="${MEDIA_SYNC_TARGET:?Set MEDIA_SYNC_TARGET to <admin>@<host>.}"
directory="${MEDIA_SYNC_DIR:-/opt/moonbase/web/media}"

if [ ! -d .media ]; then
  echo "No .media folder. Run pnpm media:build first." >&2
  exit 1
fi

rsync -rt --chmod=D755,F644 --rsync-path='sudo -u deploy rsync' --stats "$@" .media/ "${target}:${directory}/"
