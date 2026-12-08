#!/usr/bin/env bash
set -euo pipefail

# Simple deploy script: build and publish to web root
# Usage:
#   npm run deploy
# Optional (to separate repo and webroot):
#   bash scripts/deploy.sh --webroot /abs/path --yes

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"
cd "$ROOT_DIR"

WEBROOT="$ROOT_DIR"
CONFIRM=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --webroot)
      WEBROOT="${2:-}"; shift 2 ;;
    --yes)
      CONFIRM="yes"; shift 1 ;;
    -h|--help)
      echo "Usage: bash scripts/deploy.sh [--webroot /abs/path] [--yes]" >&2
      exit 0 ;;
    *)
      echo "Unknown arg: $1" >&2
      exit 1 ;;
  esac
done

if [[ "$WEBROOT" != /* ]]; then
  echo "❌ --webroot must be an absolute path" >&2
  exit 1
fi

if [[ ! -d "$WEBROOT" ]]; then
  echo "❌ Webroot directory not found: $WEBROOT" >&2
  exit 1
fi

if [[ "$WEBROOT" != "$ROOT_DIR" && "$CONFIRM" != "yes" ]]; then
  echo "⚠️  This will publish build artifacts into: $WEBROOT" >&2
  echo "    Re-run with --yes to proceed." >&2
  exit 2
fi

# Deploy publishes from the current working tree.
# Warn when the repo is dirty to avoid accidental production changes.
if command -v git >/dev/null 2>&1 && git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  if [[ -z "${NB_DEPLOY_ALLOW_DIRTY:-}" ]]; then
    if ! git diff --quiet || ! git diff --cached --quiet; then
      echo "❌ Git working tree has local modifications (tracked files)." >&2
      echo "    Deploy publishes the current working tree, not just committed changes." >&2
      echo "    Fix: commit+push (recommended) or export NB_DEPLOY_ALLOW_DIRTY=1 to bypass." >&2
      exit 2
    fi
    UNTRACKED_FILES="$(git ls-files --others --exclude-standard 2>/dev/null || true)"
    if [[ -n "$UNTRACKED_FILES" ]]; then
      # When WEBROOT == ROOT_DIR, deploy publishes prerendered static routes into the repo root.
      # Those outputs are intentionally untracked and should not block further deploys.
      # Allow only a very narrow shape: top-level directories that contain index.html and only *.html files.
      if [[ "$WEBROOT" == "$ROOT_DIR" ]]; then
        DISALLOWED=""
        while IFS= read -r p; do
          [[ -z "$p" ]] && continue

          # Expect: <dir>/<file> (no deeper nesting)
          if [[ "$p" =~ ^[^/]+/[^/]+$ ]]; then
            top="${p%%/*}"
            file="${p#*/}"

            if [[ "$file" == *.html && -d "$top" && -f "$top/index.html" ]]; then
              # No subdirectories and no non-HTML files.
              if [[ -z "$(find "$top" -mindepth 1 -maxdepth 1 -type d -print -quit 2>/dev/null)" ]] && \
                 [[ -z "$(find "$top" -mindepth 1 -maxdepth 1 -type f ! -name '*.html' -print -quit 2>/dev/null)" ]]; then
                continue
              fi
            fi
          fi

          DISALLOWED+="$p"$'\n'
        done <<< "$UNTRACKED_FILES"

        if [[ -n "$DISALLOWED" ]]; then
          echo "❌ Git working tree has untracked files (not deploy outputs):" >&2
          echo "$DISALLOWED" | sed 's/^/    - /' >&2
          echo "    Fix: add/commit (or remove) or export NB_DEPLOY_ALLOW_DIRTY=1 to bypass." >&2
          exit 2
        fi
      else
        echo "❌ Git working tree has untracked files." >&2
        echo "    Fix: add/commit (or remove) or export NB_DEPLOY_ALLOW_DIRTY=1 to bypass." >&2
        exit 2
      fi
    fi
  fi

  # Safety: prevent deploying an out-of-sync branch (common cause of "yesterday was overwritten").
  # Deploy should generally run from a commit that is already pushed to the upstream branch.
  if [[ -z "${NB_DEPLOY_ALLOW_OUT_OF_SYNC:-}" ]]; then
    git fetch --prune --quiet || true

    UPSTREAM=""
    if UPSTREAM=$(git rev-parse --abbrev-ref --symbolic-full-name @{u} 2>/dev/null); then
      :
    else
      UPSTREAM=""
    fi

    if [[ -z "$UPSTREAM" ]]; then
      if [[ -z "${NB_DEPLOY_ALLOW_NO_UPSTREAM:-}" ]]; then
        echo "❌ No upstream branch is configured for this branch." >&2
        echo "    Fix: set upstream (e.g. git push -u origin <branch>) or export NB_DEPLOY_ALLOW_NO_UPSTREAM=1" >&2
        exit 2
      fi
    else
      LOCAL_SHA=$(git rev-parse HEAD)
      REMOTE_SHA=$(git rev-parse @{u} 2>/dev/null || echo "")
      if [[ -n "$REMOTE_SHA" && "$LOCAL_SHA" != "$REMOTE_SHA" ]]; then
        COUNTS=$(git rev-list --left-right --count HEAD...@{u} 2>/dev/null || echo "")
        AHEAD=$(echo "$COUNTS" | awk '{print $1}')
        BEHIND=$(echo "$COUNTS" | awk '{print $2}')

        echo "❌ Refusing to deploy: branch is out of sync with upstream ($UPSTREAM)." >&2
        echo "    ahead=$AHEAD behind=$BEHIND" >&2
        echo "    Fix: git pull --rebase (if behind) and/or git push (if ahead)." >&2
        echo "    To bypass (not recommended): export NB_DEPLOY_ALLOW_OUT_OF_SYNC=1" >&2
        exit 2
      fi
    fi
  fi
fi

TS="$(date +"%Y%m%d-%H%M%S")"
BKDIR="$ROOT_DIR/deploy-backups/$TS"
mkdir -p "$BKDIR"

# nginx in production serves /assets from dist/assets.
# Vite rebuilds wipe dist/assets, which breaks clients with cached entry chunks (dynamic imports 404).
# We preserve previous dist/assets and merge it back after build so old hashed chunks stay available.
PREV_DIST_ASSETS="$BKDIR/dist-assets-prev"
if [[ -d "$ROOT_DIR/dist/assets" ]]; then
  mkdir -p "$PREV_DIST_ASSETS"
  cp -a "$ROOT_DIR/dist/assets/." "$PREV_DIST_ASSETS/" || true
fi

echo "[1/3] Building project with Vite..."
npm run validate-blocks:ci
npm run proto:validate

# Important: Vite build does not guarantee TypeScript typechecking.
# build:check runs guardrails + runtime:check + tsc + vite build.
npm run build:check

# Merge back old hashed chunks so cached clients don't break on dynamic imports.
if [[ -d "$PREV_DIST_ASSETS" && -d "$ROOT_DIR/dist/assets" ]]; then
  cp -a -n "$PREV_DIST_ASSETS/." "$ROOT_DIR/dist/assets/" || true
fi

# Also merge the currently published webroot assets back into dist/assets.
# nginx serves /assets from dist/assets, but deploys publish dist/assets -> WEBROOT/assets.
# If some old chunks only exist in WEBROOT/assets (e.g. restored manually), keep them served.
if [[ -d "$WEBROOT/assets" && -d "$ROOT_DIR/dist/assets" ]]; then
  cp -a -n "$WEBROOT/assets/." "$ROOT_DIR/dist/assets/" || true
fi

# Publish admin state into dist/assets (nginx serves /assets from dist/assets)
if [[ -f "$ROOT_DIR/admin-data/admin-state.json" ]]; then
  mkdir -p "$ROOT_DIR/dist/assets"
  cp "$ROOT_DIR/admin-data/admin-state.json" "$ROOT_DIR/dist/assets/nb-admin-state.json"
fi

# Ensure php-fpm user can update /assets/nb-admin-state.json after deploy.
bash "$ROOT_DIR/scripts/fix-dist-perms.sh" || true

# Generate static sitemap.xml and prerender SEO-friendly HTML snapshots.
# This helps crawlers that do not execute JS reliably.
php "$ROOT_DIR/scripts/generate-sitemap.php" || true
php "$ROOT_DIR/scripts/generate-rss.php" || true
node "$ROOT_DIR/scripts/prerender-public.mjs" || true

# Collect prerendered route directories generated by scripts/prerender-public.mjs.
# It writes dist/<route>/index.html for routes like /blog, /karta-saita and SEO landings.
# We publish these folders as real static pages so crawlers can fetch them without relying on JS.
PRERENDER_DIRS=()
shopt -s nullglob
for d in "$ROOT_DIR/dist"/*/; do
  name="$(basename "$d")"
  if [[ "$name" == "assets" ]]; then
    continue
  fi
  if [[ -f "$d/index.html" ]]; then
    PRERENDER_DIRS+=("$name")
  fi
done
shopt -u nullglob

echo "[2/3] Backing up current assets and index.html -> $BKDIR"
if [[ -d "$WEBROOT/assets" ]]; then
  cp -a "$WEBROOT/assets" "$BKDIR/assets-prev" || true
fi
if [[ -d "$ROOT_DIR/dist/assets" ]]; then
  cp -a "$ROOT_DIR/dist/assets" "$BKDIR/dist-assets-served-prev" || true
fi
if [[ -f "$WEBROOT/index.html" ]]; then
  cp "$WEBROOT/index.html" "$BKDIR/index-prev.html"
fi
if [[ -f "$WEBROOT/robots.txt" ]]; then
  cp "$WEBROOT/robots.txt" "$BKDIR/robots-prev.txt" || true
fi
if [[ -f "$WEBROOT/sitemap.xml" ]]; then
  cp "$WEBROOT/sitemap.xml" "$BKDIR/sitemap-prev.xml" || true
fi
if [[ -f "$WEBROOT/rss.xml" ]]; then
  cp "$WEBROOT/rss.xml" "$BKDIR/rss-prev.xml" || true
fi

# Backup prerendered route folders (if present) before overwriting.
for name in "${PRERENDER_DIRS[@]}"; do
  if [[ -d "$WEBROOT/$name" ]]; then
    mv "$WEBROOT/$name" "$BKDIR/${name}-prev" || true
  fi
done

echo "[3/3] Publishing dist to web root..."
mkdir -p "$WEBROOT/assets"
cp -a "$ROOT_DIR/dist/assets/." "$WEBROOT/assets/"
cp "$ROOT_DIR/dist/index.html" "$WEBROOT/index.html"

# Publish favicons/manifest (Yandex & browsers expect /favicon.ico).
FAV_FILES=(
  "favicon.ico"
  "favicon.svg"
  "favicon-32x32.png"
  "apple-touch-icon.png"
  "android-chrome-192x192.png"
  "android-chrome-512x512.png"
  "site.webmanifest"
)
for f in "${FAV_FILES[@]}"; do
  if [[ -f "$ROOT_DIR/dist/$f" ]]; then
    cp "$ROOT_DIR/dist/$f" "$WEBROOT/$f"
  fi
done

# Publish robots + sitemap (SEO)
if [[ -f "$ROOT_DIR/dist/robots.txt" ]]; then
  cp "$ROOT_DIR/dist/robots.txt" "$WEBROOT/robots.txt"
fi
if [[ -f "$ROOT_DIR/dist/sitemap.xml" ]]; then
  cp "$ROOT_DIR/dist/sitemap.xml" "$WEBROOT/sitemap.xml"
fi
if [[ -f "$ROOT_DIR/dist/rss.xml" ]]; then
  cp "$ROOT_DIR/dist/rss.xml" "$WEBROOT/rss.xml"
fi

# Publish prerendered route snapshots (e.g. /blog, /karta-saita, SEO landings)
for name in "${PRERENDER_DIRS[@]}"; do
  if [[ -d "$ROOT_DIR/dist/$name" ]]; then
    cp -r "$ROOT_DIR/dist/$name" "$WEBROOT/$name"
  fi
done

# Publish export runtime for self-healing browser ZIP export
# (served as a plain static file by nginx).
if [[ -f "$ROOT_DIR/dist/scripts/export-runtime/site.js" ]]; then
  mkdir -p "$WEBROOT/scripts/export-runtime"
  if [[ ! -f "$WEBROOT/scripts/export-runtime/site.js" ]] || ! cmp -s "$ROOT_DIR/dist/scripts/export-runtime/site.js" "$WEBROOT/scripts/export-runtime/site.js"; then
    cp "$ROOT_DIR/dist/scripts/export-runtime/site.js" "$WEBROOT/scripts/export-runtime/site.js"
  fi

  # Backward/alternative path used by some exports
  mkdir -p "$WEBROOT/export-runtime"
  if [[ ! -f "$WEBROOT/export-runtime/site.js" ]] || ! cmp -s "$ROOT_DIR/dist/scripts/export-runtime/site.js" "$WEBROOT/export-runtime/site.js"; then
    cp "$ROOT_DIR/dist/scripts/export-runtime/site.js" "$WEBROOT/export-runtime/site.js"
  fi
fi

# Publish public assets (e.g. block previews)
if [[ -d "$ROOT_DIR/dist/screenshots" ]]; then
  rm -rf "$WEBROOT/screenshots"
  cp -r "$ROOT_DIR/dist/screenshots" "$WEBROOT/screenshots"
fi

# Auto-generate missing block previews from the public service route
# Disable by setting NB_AUTO_PREVIEWS=0
if [[ "${NB_AUTO_PREVIEWS:-1}" != "0" ]]; then
  echo "[post] Auto-generating missing block previews (https://nordic-builder.ru/__block-previews)..."
  # Safety guard: default to only the newest product-card blocks.
  # - NB_AUTO_PREVIEWS_IDS=all -> use BlockRegistry knownBlocks
  # - NB_AUTO_PREVIEWS_IDS=a,b,c -> only those ids
  # - NB_AUTO_PREVIEWS_MAX=10 -> cap screenshots per deploy
  IDS_DEFAULT="product-card-01,product-card-02,product-card-03,product-card-04,product-card-05,products-catalog-01"
  IDS="${NB_AUTO_PREVIEWS_IDS:-$IDS_DEFAULT}"
  MAX_ARG=""
  if [[ -n "${NB_AUTO_PREVIEWS_MAX:-}" ]]; then
    MAX_ARG="--max ${NB_AUTO_PREVIEWS_MAX}"
  fi

  if [[ "$IDS" == "all" ]]; then
    node "$ROOT_DIR/scripts/auto-previews.mjs" --url "https://nordic-builder.ru/__block-previews" --out "admin-previews" --state "admin-data/admin-state.json" $MAX_ARG || true
  else
    node "$ROOT_DIR/scripts/auto-previews.mjs" --url "https://nordic-builder.ru/__block-previews" --ids "$IDS" --out "admin-previews" --state "admin-data/admin-state.json" $MAX_ARG || true
  fi
fi

echo "Done. Backup at: $BKDIR"
ls -la "$WEBROOT/assets" | head -n 20 || true
sed -n '1,12p' "$WEBROOT/index.html" || true
