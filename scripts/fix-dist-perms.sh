#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# dist/assets must be writable by php-fpm user (www-data) so admin saves
# can publish /assets/nb-admin-state.json.
if [[ -d "$ROOT_DIR/dist/assets" ]]; then
  chown -R www-data:www-data "$ROOT_DIR/dist/assets" || true
  chmod -R ug+rwX,o+rX "$ROOT_DIR/dist/assets" || true
fi

echo "OK: dist/assets permissions fixed"
