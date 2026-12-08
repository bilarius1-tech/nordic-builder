#!/usr/bin/env bash
set -euo pipefail

# Cleanup deploy artifacts on the server.
# Safe defaults: remove Vite timestamped config artifacts and prune old backups/exports.
#
# Usage:
#   bash scripts/deploy-cleanup.sh --yes
# Optional:
#   --keep-backups-days N   (default: 14)
#   --keep-exports-days N   (default: 30)
#   --remove-dist           (also deletes ./dist)

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"
cd "$ROOT_DIR"

KEEP_BACKUPS_DAYS="${NB_KEEP_DEPLOY_BACKUPS_DAYS:-14}"
KEEP_EXPORTS_DAYS="${NB_KEEP_EXPORTS_DAYS:-30}"
REMOVE_DIST=0
CONFIRM=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --keep-backups-days)
      KEEP_BACKUPS_DAYS="${2:-}"; shift 2 ;;
    --keep-exports-days)
      KEEP_EXPORTS_DAYS="${2:-}"; shift 2 ;;
    --remove-dist)
      REMOVE_DIST=1; shift 1 ;;
    --yes)
      CONFIRM="yes"; shift 1 ;;
    -h|--help)
      echo "Usage: bash scripts/deploy-cleanup.sh --yes [--keep-backups-days N] [--keep-exports-days N] [--remove-dist]" >&2
      exit 0 ;;
    *)
      echo "Unknown arg: $1" >&2
      exit 1 ;;
  esac
done

if [[ "$CONFIRM" != "yes" ]]; then
  echo "⚠️  This will delete deploy artifacts in: $ROOT_DIR" >&2
  echo "    Re-run with --yes to proceed." >&2
  exit 2
fi

if ! [[ "$KEEP_BACKUPS_DAYS" =~ ^[0-9]+$ ]]; then
  echo "❌ --keep-backups-days must be a non-negative integer" >&2
  exit 1
fi

if ! [[ "$KEEP_EXPORTS_DAYS" =~ ^[0-9]+$ ]]; then
  echo "❌ --keep-exports-days must be a non-negative integer" >&2
  exit 1
fi

echo "[1/3] Removing Vite timestamped config artifacts..."
rm -f "$ROOT_DIR"/vite.config.ts.timestamp-* || true

echo "[2/3] Pruning old deploy backups (>${KEEP_BACKUPS_DAYS} days)..."
if [[ -d "$ROOT_DIR/deploy-backups" ]]; then
  find "$ROOT_DIR/deploy-backups" -mindepth 1 -maxdepth 1 -type d -mtime "+$KEEP_BACKUPS_DAYS" -print -exec rm -rf {} + || true
fi

echo "[3/3] Pruning old exports ZIPs (>${KEEP_EXPORTS_DAYS} days)..."
if [[ -d "$ROOT_DIR/exports" ]]; then
  find "$ROOT_DIR/exports" -type f -name '*.zip' -mtime "+$KEEP_EXPORTS_DAYS" -print -delete || true
fi

if [[ "$REMOVE_DIST" == "1" ]]; then
  echo "[extra] Removing dist/ ..."
  rm -rf "$ROOT_DIR/dist" || true
fi

echo "Done. Note: node_modules/ is intentionally not removed."
