#!/usr/bin/env node
import fs from 'node:fs/promises'
import fssync from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import puppeteer from 'puppeteer'

function parseArgs(argv) {
  const args = {
    url: 'https://nordic-builder.ru/__block-previews',
    out: 'admin-previews',
    state: 'admin-data/admin-state.json',
    force: false,
    ids: '',
    max: 0,
  }

  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--url') {
      args.url = argv[++i] || args.url
      continue
    }
    if (a === '--out') {
      args.out = argv[++i] || args.out
      continue
    }
    if (a === '--state') {
      args.state = argv[++i] || args.state
      continue
    }
    if (a === '--ids') {
      args.ids = argv[++i] || ''
      continue
    }
    if (a === '--force') {
      args.force = true
      continue
    }
    if (a === '--max') {
      args.max = Number(argv[++i] || '0') || 0
      continue
    }
    if (a === '--help' || a === '-h') {
      console.log(`Usage:\n  node scripts/auto-previews.mjs [--url https://nordic-builder.ru/__block-previews] [--ids a,b,c] [--out admin-previews] [--state admin-data/admin-state.json] [--force] [--max 10]\n\nNotes:\n  - Captures screenshots from the service route and writes <out>/<blockId>.jpg\n  - Updates admin-state.json blocks[blockId].previewUrl to /admin-previews/<blockId>.jpg\n  - Default behavior: only captures blocks missing previewUrl or missing files.\n`)
      process.exit(0)
    }
  }
  return args
}

async function readJson(fp) {
  try {
    const raw = await fs.readFile(fp, 'utf8')
    const v = JSON.parse(raw)
    return v && typeof v === 'object' ? v : null
  } catch {
    return null
  }
}

async function writeJsonPretty(fp, obj) {
  const json = JSON.stringify(obj, null, 2)
  await fs.mkdir(path.dirname(fp), { recursive: true })
  await fs.writeFile(fp, json + '\n', 'utf8')
}

function extractBlockIdsFromRegistryTs(tsText) {
  const s = String(tsText || '')

  // Prefer BLOCK_LOADERS keys (single source of truth).
  // Example lines:  'hero-magazine-01': async () => (await import('@/blocks/hero-magazine-01')).HeroMagazine01,
  const mLoaders = s.match(/const\s+BLOCK_LOADERS\s*:\s*Record<[^>]+>\s*=\s*\{([\s\S]*?)\n\}/)
  if (mLoaders) {
    const inner = mLoaders[1] || ''
    const ids = []
    const rx = /'([^']+)'\s*:/g
    let mm
    while ((mm = rx.exec(inner))) {
      const id = String(mm[1] || '').trim()
      if (id) ids.push(id)
    }
    const uniq = Array.from(new Set(ids))
    if (uniq.length) return uniq
  }

  // Fallback for older registries (manual knownBlocks array)
  const mKnown = s.match(/const\s+knownBlocks\s*:\s*string\[\]\s*=\s*\[((?:.|\n)*?)\]\s*\n\s*const\s+metas/)
  if (!mKnown) return []
  const inner = mKnown[1] || ''
  const ids = []
  const rx = /'([^']+)'/g
  let mm
  while ((mm = rx.exec(inner))) {
    const id = String(mm[1] || '').trim()
    if (id) ids.push(id)
  }
  return Array.from(new Set(ids))
}

function ensureObject(v) {
  if (!v || typeof v !== 'object') return {}
  if (Array.isArray(v)) return {}
  return v
}

async function main() {
  const args = parseArgs(process.argv)

  const absOut = path.resolve(process.cwd(), args.out)
  const absState = path.resolve(process.cwd(), args.state)
  const registryPath = path.resolve(process.cwd(), 'frontend/src/core/generatedBlockLoaders.ts')
  const legacyRegistryPath = path.resolve(process.cwd(), 'frontend/src/core/BlockRegistry.ts')

  await fs.mkdir(absOut, { recursive: true })

  const state = (await readJson(absState)) || { version: 1, blocks: {} }
  state.version = 1
  state.blocks = ensureObject(state.blocks)

  const ids = (() => {
    const explicit = args.ids
      ? args.ids.split(',').map((x) => x.trim()).filter(Boolean)
      : []
    if (explicit.length) return explicit

    const regText = fssync.existsSync(registryPath) ? fssync.readFileSync(registryPath, 'utf8') : ''
    const extracted = extractBlockIdsFromRegistryTs(regText)
    if (extracted.length) return extracted

    // Backward compatibility (older setups where BLOCK_LOADERS lived in BlockRegistry.ts)
    const legacyText = fssync.existsSync(legacyRegistryPath) ? fssync.readFileSync(legacyRegistryPath, 'utf8') : ''
    return extractBlockIdsFromRegistryTs(legacyText)
  })()

  if (!ids.length) {
    console.log('[auto-previews] No block ids found. Use --ids or ensure BLOCK_LOADERS exists in generatedBlockLoaders.ts')
    process.exit(1)
  }

  const pending = []
  for (const id of ids) {
    const meta = ensureObject(state.blocks[id])
    const hasUrl = typeof meta.previewUrl === 'string' && meta.previewUrl.startsWith('/admin-previews/')
    const outFile = path.join(absOut, `${id}.jpg`)
    const exists = fssync.existsSync(outFile)

    if (args.force) {
      pending.push(id)
      continue
    }

    if (!hasUrl) {
      pending.push(id)
      continue
    }

    if (!exists) {
      pending.push(id)
      continue
    }
  }

  const selected = args.max > 0 ? pending.slice(0, args.max) : pending

  if (!selected.length) {
    console.log(`[auto-previews] Nothing to do. (${ids.length} block(s) checked)`)
    process.exit(0)
  }

  console.log(`[auto-previews] Capturing ${selected.length} block(s) from: ${args.url}`)

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  })

  try {
    const page = await browser.newPage()
    await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 2 })
    await page.setBypassCSP(true)

    // Vite/HMR and other long-lived connections can prevent `networkidle2` from ever resolving.
    // We explicitly wait for preview canvases below, so DOMContentLoaded is enough here.
    await page.goto(args.url, { waitUntil: 'domcontentloaded', timeout: 180_000 })
    await page.waitForSelector('[data-preview-canvas]', { timeout: 180_000 })

    for (const id of selected) {
      await page.evaluate((blockId) => {
        const el = document.querySelector(`[data-preview-canvas="${blockId}"]`)
        if (!el) return
        el.scrollIntoView({ block: 'center', inline: 'nearest' })
      }, id)

      await page.evaluate(async (blockId) => {
        const root = document.querySelector(`[data-preview-canvas="${blockId}"]`)
        if (!root) return

        const imgs = Array.from(root.querySelectorAll('img'))
        const promises = imgs.map((img) => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve()
          return new Promise((resolve) => {
            const done = () => resolve()
            img.addEventListener('load', done, { once: true })
            img.addEventListener('error', done, { once: true })
          })
        })

        await Promise.race([
          Promise.allSettled(promises),
          new Promise((r) => setTimeout(r, 5000)),
        ])
      }, id)

      const handle = await page.$(`[data-preview-canvas="${id}"]`)
      if (!handle) {
        console.warn(`[auto-previews] Skip (not found on page): ${id}`)
        continue
      }

      const buffer = await handle.screenshot({ type: 'jpeg', quality: 88 })
      const outFile = path.join(absOut, `${id}.jpg`)
      await fs.writeFile(outFile, buffer)

      state.blocks[id] = { ...ensureObject(state.blocks[id]), previewUrl: `/admin-previews/${id}.jpg` }
      console.log(`  ✓ ${id} -> ${path.relative(process.cwd(), outFile)}`)
    }
  } finally {
    await browser.close()
  }

  state.updatedAt = new Date().toISOString()
  await writeJsonPretty(absState, state)
  console.log(`[auto-previews] Updated state: ${path.relative(process.cwd(), absState)}`)
}

main().catch((err) => {
  console.error('❌ auto-previews failed')
  console.error(String(err?.stack || err?.message || err))
  process.exit(1)
})
