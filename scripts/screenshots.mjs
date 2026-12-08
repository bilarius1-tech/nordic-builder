#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { spawnSync } from 'node:child_process'
import AdmZip from 'adm-zip'

function parseArgs(argv) {
  const args = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--zip' || a === '-z') {
      args.zip = argv[++i]
      continue
    }
    if (a === '--out' || a === '-o') {
      args.out = argv[++i]
      continue
    }
    if (a === '--help' || a === '-h') {
      args.help = true
      continue
    }
    if (a === '--clean') {
      args.clean = true
      continue
    }
    args._.push(a)
  }
  return args
}

function usage(exitCode = 0) {
  const msg = [
    'Usage:',
    '  node scripts/screenshots.mjs import  --zip /path/to/screenshots.zip [--out fotos/screenshots]',
    '  node scripts/screenshots.mjs publish --zip /path/to/screenshots.zip [--out fotos/screenshots]',
    '  node scripts/screenshots.mjs publish --zip /path/to/screenshots.zip --clean',
    '',
    'Notes:',
    '  - Expects ZIP entries like: screenshots/<blockId>.jpg (or png/webp).',
    '  - publish = import + npm run deploy (build + копирование в /screenshots).',
    '  - --clean clears the output directory before writing files.',
  ].join('\n')
  console.log(msg)
  process.exit(exitCode)
}

function isImageExt(ext) {
  return ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.webp'
}

function importZipToDir(zipPath, outDir) {
  if (!zipPath) throw new Error('Missing --zip (or env ZIP=...)')

  const absZip = path.resolve(process.cwd(), zipPath)
  const absOut = path.resolve(process.cwd(), outDir)

  if (!fs.existsSync(absZip)) {
    throw new Error(`ZIP not found: ${absZip}`)
  }

  fs.mkdirSync(absOut, { recursive: true })

  const zip = new AdmZip(absZip)
  const entries = zip.getEntries()

  let written = 0
  let skipped = 0

  for (const entry of entries) {
    if (entry.isDirectory) continue

    const entryName = String(entry.entryName || '').replace(/\\/g, '/')
    const base = path.posix.basename(entryName)
    const ext = path.extname(base).toLowerCase()

    if (!isImageExt(ext)) {
      skipped++
      continue
    }

    const isScreenshotEntry = entryName.startsWith('screenshots/') || entryName.includes('/screenshots/')
    if (!isScreenshotEntry) {
      skipped++
      continue
    }

    const outPath = path.join(absOut, base)
    fs.writeFileSync(outPath, entry.getData())
    written++
  }

  return { absZip, absOut, written, skipped }
}

function run() {
  const argv = process.argv.slice(2)
  const cmd = argv[0]
  const args = parseArgs(argv.slice(1))

  if (args.help || !cmd || (cmd !== 'import' && cmd !== 'publish')) {
    usage(cmd ? 0 : 1)
  }

  const zipPath = args.zip || process.env.ZIP
  const outDir = args.out || process.env.OUT || 'fotos/screenshots'

  if (args.clean) {
    const absOut = path.resolve(process.cwd(), outDir)
    fs.rmSync(absOut, { recursive: true, force: true })
  }

  const result = importZipToDir(zipPath, outDir)
  console.log(`[screenshots] Imported ${result.written} file(s) to: ${result.absOut}`)

  if (cmd === 'publish') {
    console.log('[screenshots] Running deploy (vite build + publish to web root)...')
    const r = spawnSync('npm', ['run', 'deploy'], { stdio: 'inherit' })
    process.exit(r.status ?? 0)
  }
}

try {
  run()
} catch (e) {
  console.error(String(e?.message || e))
  process.exit(1)
}
