#!/usr/bin/env node
import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import archiver from 'archiver'
import puppeteer from 'puppeteer'

function usage(exitCode = 0) {
  const msg = `
Usage:
  node scripts/screenshots-export.mjs \
    --url https://nordic-builder.ru/__block-previews \
    --zip exports/block-previews.zip \
    [--ids steps-magazine-01,steps-magazine-02] \
    [--delay-ms 1500] \
    [--media-timeout-ms 8000]

Options:
  --url   Page URL that renders all preview canvases (default: https://nordic-builder.ru/__block-previews)
  --zip   Output ZIP path (default: exports/block-previews-YYYYMMDD-HHMMSS.zip)
  --ids   Comma-separated block IDs (default: all blocks on the page)
  --delay-ms          Extra delay after waiting for media, per block (default: 1500)
  --media-timeout-ms  Max wait time for images/videos/iframes per block (default: 8000)

Notes:
  - The ZIP will contain entries like: screenshots/<blockId>.jpg
  - Uses data attributes from /__block-previews: data-preview-canvas
`.trim()
  // eslint-disable-next-line no-console
  console.log(msg)
  process.exit(exitCode)
}

function parseArgs(argv) {
  const args = {
    url: 'https://nordic-builder.ru/__block-previews',
    zip: '',
    ids: '',
    delayMs: 1500,
    mediaTimeoutMs: 8000,
  }
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--help' || a === '-h') usage(0)
    if (a === '--url') {
      args.url = argv[i + 1] || ''
      i++
      continue
    }
    if (a === '--zip') {
      args.zip = argv[i + 1] || ''
      i++
      continue
    }
    if (a === '--ids') {
      args.ids = argv[i + 1] || ''
      i++
      continue
    }
    if (a === '--delay-ms') {
      args.delayMs = Number(argv[i + 1] || '0') || 0
      i++
      continue
    }
    if (a === '--media-timeout-ms') {
      args.mediaTimeoutMs = Number(argv[i + 1] || '0') || 0
      i++
      continue
    }
  }
  return args
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

function defaultZipPath() {
  const d = new Date()
  const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`
  return path.join('exports', `block-previews-${stamp}.zip`)
}

async function ensureDir(p) {
  await fs.mkdir(p, { recursive: true })
}

async function zipBuffersToFile({ absZipPath, entries }) {
  await ensureDir(path.dirname(absZipPath))

  const out = await fs.open(absZipPath, 'w')
  const outputStream = out.createWriteStream()

  const archive = archiver('zip', { zlib: { level: 9 } })

  const done = new Promise((resolve, reject) => {
    outputStream.on('close', resolve)
    outputStream.on('error', reject)
    archive.on('warning', (err) => {
      if (err.code === 'ENOENT') return
      reject(err)
    })
    archive.on('error', reject)
  })

  archive.pipe(outputStream)

  for (const e of entries) {
    archive.append(e.buffer, { name: e.name })
  }

  await archive.finalize()
  await done
  await out.close()
}

async function main() {
  const args = parseArgs(process.argv)
  const url = args.url
  if (!url) usage(1)

  const zipPath = args.zip || defaultZipPath()
  const absZipPath = path.resolve(process.cwd(), zipPath)

  const idsFilter = args.ids
    ? args.ids
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : null

  const resolvedUrl = (() => {
    try {
      const u = new URL(url)
      if (idsFilter && idsFilter.length) {
        u.searchParams.set('ids', idsFilter.join(','))
      }
      return u.toString()
    } catch {
      return url
    }
  })()

  // eslint-disable-next-line no-console
  console.log(`[screenshots:export] Opening: ${resolvedUrl}`)

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  })

  try {
    const page = await browser.newPage()
    await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 2 })
    await page.setBypassCSP(true)

    page.on('pageerror', (err) => {
      // eslint-disable-next-line no-console
      console.error('[screenshots:export] pageerror:', err)
    })

    page.on('console', (msg) => {
      // eslint-disable-next-line no-console
      console.log(`[screenshots:export] console.${msg.type()}:`, msg.text())
    })

    page.on('requestfailed', (req) => {
      const failure = req.failure()
      // eslint-disable-next-line no-console
      console.error('[screenshots:export] requestfailed:', req.url(), failure?.errorText || '')
    })

    // Some environments may require ignoring HTTPS issues (self-signed, etc.)
    // Puppeteer option is on browser launch, but most prod certs are fine.

    // Vite/HMR and other long-lived connections can prevent `networkidle2` from ever resolving.
    // We explicitly wait for preview canvases below, so DOMContentLoaded is enough here.
    await page.goto(resolvedUrl, { waitUntil: 'domcontentloaded', timeout: 180_000 })

    // Wait until at least one preview canvas is present
    try {
      await page.waitForSelector('[data-preview-canvas]', { timeout: 180_000 })
    } catch (err) {
      const debugDir = path.join(process.cwd(), 'exports', 'screenshots-debug')
      await ensureDir(debugDir)
      const safeStamp = new Date().toISOString().replace(/[:.]/g, '-')
      const htmlPath = path.join(debugDir, `page-${safeStamp}.html`)
      const screenshotPath = path.join(debugDir, `page-${safeStamp}.png`)
      try {
        await fs.writeFile(htmlPath, await page.content(), 'utf-8')
        await page.screenshot({ path: screenshotPath, fullPage: true })
        // eslint-disable-next-line no-console
        console.error('[screenshots:export] Debug saved:', htmlPath)
        // eslint-disable-next-line no-console
        console.error('[screenshots:export] Debug saved:', screenshotPath)
      } catch {
        // ignore
      }
      throw err
    }

    const ids = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('[data-preview-canvas]'))
        .map((el) => el.getAttribute('data-preview-canvas') || '')
        .filter(Boolean)
    })

    const selectedIds = idsFilter ? ids.filter((id) => idsFilter.includes(id)) : ids

    if (!selectedIds.length) {
      throw new Error(`No blocks found to capture. ids on page=${ids.length}, filter=${idsFilter ? idsFilter.join(',') : 'none'}`)
    }

    // eslint-disable-next-line no-console
    console.log(`[screenshots:export] Capturing ${selectedIds.length} block(s) …`)

    const entries = []

    for (const id of selectedIds) {
      // Scroll to element and wait for layout
      await page.evaluate((blockId) => {
        const el = document.querySelector(`[data-preview-canvas="${blockId}"]`)
        if (!el) return
        el.scrollIntoView({ block: 'center', inline: 'nearest' })
      }, id)

      // Wait for media inside the canvas to load (best-effort)
      await page.evaluate(async (blockId, mediaTimeoutMs, extraDelayMs) => {
        const root = document.querySelector(`[data-preview-canvas="${blockId}"]`)
        if (!root) return

        const timeoutMs = Math.max(0, Number(mediaTimeoutMs) || 0)

        const waitWithTimeout = async (promise) => {
          if (!timeoutMs) return promise
          return await Promise.race([promise, new Promise((r) => setTimeout(r, timeoutMs))])
        }

        // Images
        const imgs = Array.from(root.querySelectorAll('img'))
        const imgPromises = imgs.map((img) => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve()
          return new Promise((resolve) => {
            const done = () => resolve()
            img.addEventListener('load', done, { once: true })
            img.addEventListener('error', done, { once: true })
          })
        })

        // Videos
        const videos = Array.from(root.querySelectorAll('video'))
        const videoPromises = videos.map((v) => {
          // readyState >= 2 means HAVE_CURRENT_DATA
          if (v.readyState >= 2) return Promise.resolve()
          return new Promise((resolve) => {
            const done = () => resolve()
            v.addEventListener('loadeddata', done, { once: true })
            v.addEventListener('canplay', done, { once: true })
            v.addEventListener('error', done, { once: true })
          })
        })

        // Iframes (maps, embeds) – best effort: wait for 'load'
        const iframes = Array.from(root.querySelectorAll('iframe'))
        const iframePromises = iframes.map((fr) => {
          // Some browsers expose .complete on HTMLIFrameElement, but not reliably.
          // We just listen for 'load' and fall back to timeout.
          return new Promise((resolve) => {
            const done = () => resolve()
            fr.addEventListener('load', done, { once: true })
          })
        })

        await waitWithTimeout(Promise.allSettled([...imgPromises, ...videoPromises, ...iframePromises]))

        const d = Math.max(0, Number(extraDelayMs) || 0)
        if (d) {
          await new Promise((r) => setTimeout(r, d))
        }
      }, id, args.mediaTimeoutMs, args.delayMs)

      const handle = await page.$(`[data-preview-canvas="${id}"]`)
      if (!handle) {
        // eslint-disable-next-line no-console
        console.warn(`[screenshots:export] Skip (not found): ${id}`)
        continue
      }

      const buffer = await handle.screenshot({ type: 'jpeg', quality: 88 })
      entries.push({ name: `screenshots/${id}.jpg`, buffer })

      // eslint-disable-next-line no-console
      console.log(`  ✓ ${id}`)
    }

    if (!entries.length) {
      throw new Error('No screenshots captured (all skipped?)')
    }

    await zipBuffersToFile({ absZipPath, entries })

    // eslint-disable-next-line no-console
    console.log(`[screenshots:export] ZIP written: ${absZipPath}`)
  } finally {
    await browser.close()
  }
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('❌ screenshots-export failed')
  // eslint-disable-next-line no-console
  console.error(String(err?.stack || err?.message || err))
  process.exit(1)
})
