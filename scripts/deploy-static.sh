#!/usr/bin/env bash
set -euo pipefail

# Deploy STATIC exported site (SEO export) to web root.
# It builds the app, runs scripts/export-site.mjs in --static mode from a .nordic project,
# then publishes the resulting static bundle (index.html + assets + robots/sitemap + pages dirs)
# to the selected webroot.
#
# Usage:
#   bash scripts/deploy-static.sh --project path/to/project.nordic --site-url https://example.com --yes
# Optional:
#   --webroot /absolute/path   (default: repo root)

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"

PROJECT=""
SITE_URL=""
WEBROOT="$ROOT_DIR"
CONFIRM=""
MANIFEST_NAME=".nordic-static-manifest.json"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --project|-p)
      PROJECT="${2:-}"; shift 2 ;;
    --site-url)
      SITE_URL="${2:-}"; shift 2 ;;
    --webroot)
      WEBROOT="${2:-}"; shift 2 ;;
    --yes)
      CONFIRM="yes"; shift 1 ;;
    -h|--help)
      echo "Usage: bash scripts/deploy-static.sh --project path/to/project.nordic [--site-url https://example.com] [--webroot /abs/path] --yes"
      exit 0 ;;
    *)
      echo "Unknown arg: $1" >&2
      exit 1 ;;
  esac
done

if [[ -z "$PROJECT" ]]; then
  echo "❌ --project is required" >&2
  exit 1
fi

PROJECT_ABS="$PROJECT"
if [[ "$PROJECT_ABS" != /* ]]; then
  PROJECT_ABS="$PWD/$PROJECT"
fi

if [[ ! -f "$PROJECT_ABS" ]]; then
  echo "❌ Project file not found: $PROJECT_ABS" >&2
  exit 1
fi

if [[ "$WEBROOT" != /* ]]; then
  echo "❌ --webroot must be an absolute path" >&2
  exit 1
fi

if [[ ! -d "$WEBROOT" ]]; then
  echo "❌ Webroot directory not found: $WEBROOT" >&2
  exit 1
fi

if [[ "$CONFIRM" != "yes" ]]; then
  echo "⚠️  This will publish a STATIC exported site into: $WEBROOT" >&2
  echo "    Re-run with --yes to proceed." >&2
  exit 2
fi

cd "$ROOT_DIR"

TS="$(date +"%Y%m%d-%H%M%S")"
BKDIR="$ROOT_DIR/deploy-backups/$TS-static"
mkdir -p "$BKDIR"

echo "[1/4] Building project with Vite..."
npm run build

echo "[2/4] Running static export from project (.nordic)..."
before_zip="$(ls -1t "$ROOT_DIR"/exports/site-*.zip 2>/dev/null | head -n 1 || true)"
if [[ -n "$SITE_URL" ]]; then
  node scripts/export-site.mjs --project "$PROJECT_ABS" --static --site-url "$SITE_URL"
else
  node scripts/export-site.mjs --project "$PROJECT_ABS" --static
fi

latest_zip="$(ls -1t "$ROOT_DIR"/exports/site-*.zip 2>/dev/null | head -n 1 || true)"
if [[ -z "$latest_zip" ]]; then
  echo "❌ No export zip found in exports/." >&2
  exit 1
fi

if [[ -n "$before_zip" && "$latest_zip" == "$before_zip" ]]; then
  echo "⚠️  Latest ZIP did not change after export. Continuing with: $latest_zip" >&2
fi

echo "[3/4] Unpacking export: $latest_zip"
STAGE="$(mktemp -d -t nordic-static-stage-XXXXXXXX)"
unzip -q "$latest_zip" -d "$STAGE"

# Backup current published files (only what we overwrite)
echo "[4/4] Publishing static bundle to webroot (backup -> $BKDIR)"
if [[ -f "$WEBROOT/$MANIFEST_NAME" ]]; then
  cp "$WEBROOT/$MANIFEST_NAME" "$BKDIR/$MANIFEST_NAME.prev" || true
fi

# If a previous manifest exists, remove only the previously deployed entries to avoid stale pages.
if [[ -f "$WEBROOT/$MANIFEST_NAME" ]]; then
  echo "    Cleaning previously deployed static entries (from manifest)..."
  prev_entries="$(node -e "try{const m=require('fs').readFileSync(process.argv[1],'utf8');const j=JSON.parse(m);(j.entries||[]).forEach(e=>console.log(String(e)));}catch(e){process.exit(0)}" "$WEBROOT/$MANIFEST_NAME" || true)"
  while IFS= read -r e; do
    [[ -z "$e" ]] && continue
    # Safety: never remove critical project folders
    case "$e" in
      frontend|scripts|node_modules|deploy-backups|exports|fotos|.git|.gitignore|package.json|vite.config.ts|tsconfig.json|tsconfig.node.json)
        echo "    Skip protected entry from manifest: $e" >&2
        continue
        ;;
    esac
    rm -rf "$WEBROOT/$e" || true
  done <<< "$prev_entries"
fi

if [[ -d "$WEBROOT/assets" ]]; then
  mv "$WEBROOT/assets" "$BKDIR/assets-prev" || true
fi
if [[ -f "$WEBROOT/index.html" ]]; then
  cp "$WEBROOT/index.html" "$BKDIR/index-prev.html" || true
fi
if [[ -f "$WEBROOT/robots.txt" ]]; then
  cp "$WEBROOT/robots.txt" "$BKDIR/robots-prev.txt" || true
fi
if [[ -f "$WEBROOT/sitemap.xml" ]]; then
  cp "$WEBROOT/sitemap.xml" "$BKDIR/sitemap-prev.xml" || true
fi

# Publish assets + root files + any page folders from stage
if [[ -d "$STAGE/assets" ]]; then
  cp -a "$STAGE/assets" "$WEBROOT/assets"
fi

# Copy all top-level entries except assets (includes index.html, robots.txt, sitemap.xml, images, and page dirs)
shopt -s dotglob
entries_json=""
entries_sep=""
for entry in "$STAGE"/*; do
  name="$(basename "$entry")"
  if [[ "$name" == "assets" ]]; then
    continue
  fi
  cp -a "$entry" "$WEBROOT/$name"
  # build manifest entries list
  safe_name="${name//\\/\\\\}"
  safe_name="${safe_name//\"/\\\"}"
  entries_json+="$entries_sep\"$safe_name\""
  entries_sep="," 
done
shopt -u dotglob

# Write manifest for safe future cleanup
cat > "$WEBROOT/$MANIFEST_NAME" <<EOF
{
  "deployedAt": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "project": "${PROJECT_ABS//\"/\\\"}",
  "siteUrl": "${SITE_URL//\"/\\\"}",
  "zip": "${latest_zip//\"/\\\"}",
  "entries": [${entries_json}]
}
EOF

echo "Done. Backup at: $BKDIR"
ls -la "$WEBROOT/assets" | head -n 20 || true
