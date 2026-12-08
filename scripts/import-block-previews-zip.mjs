#!/usr/bin/env node
import path from 'node:path'
import fs from 'node:fs/promises'
import process from 'node:process'
import AdmZip from 'adm-zip'

function usage(exitCode = 0) {
  const msg = `
Usage:
  node scripts/import-block-previews-zip.mjs --zip <file.zip> [--clean]

What it does:
  - Extracts screenshots/<id>.jpg from the ZIP (exported from the UI)
  - Writes them into fotos/screenshots/

Examples:
  node scripts/import-block-previews-zip.mjs --zip ~/Downloads/block-previews-2026-01-13.zip --clean
  npm run screenshots:import -- --zip ./block-previews.zip
`.trim()
  // eslint-disable-next-line no-console
  console.log(msg)
  process.exit(exitCode)
}

function parseArgs(argv) {
  const args = { zipPath: '', clean: false }

  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--help' || a === '-h') usage(0)
    if (a === '--clean') {
      args.clean = true
      continue
    }
    if (a === '--zip') {
      args.zipPath = argv[i + 1] || ''
      i++
      continue
    }
    if (!args.zipPath && !a.startsWith('-')) {
      args.zipPath = a
      continue
    }
  }

  return args
}

async function pathExists(p) {
  try {
    await fs.access(p)
    return true
  } catch {
    return false
  }
}

async function ensureEmptyDir(dir) {
  await fs.mkdir(dir, { recursive: true })
}

async function main() {
  const rootDir = process.cwd()
  const { zipPath, clean } = parseArgs(process.argv)
  if (!zipPath) usage(1)

  const absZipPath = path.isAbsolute(zipPath) ? zipPath : path.join(rootDir, zipPath)
  if (!(await pathExists(absZipPath))) {
    console.error(`❌ ZIP not found: ${absZipPath}`)
    process.exit(1)
  }

  const outDir = path.join(rootDir, 'fotos', 'screenshots')

  if (clean) {
    await fs.rm(outDir, { recursive: true, force: true })
  }
  await ensureEmptyDir(outDir)

  const zip = new AdmZip(absZipPath)
  const entries = zip.getEntries()

  let extracted = 0
  let skipped = 0

  for (const e of entries) {
    if (e.isDirectory) continue
    const name = String(e.entryName || '').replace(/\\/g, '/')

    if (!name.startsWith('screenshots/')) {
      skipped++
      continue
    }

    const rel = name.slice('screenshots/'.length)
    if (!rel) {
      skipped++
      continue
    }

    // Only allow flat files: <id>.jpg|jpeg|png
    if (rel.includes('/')) {
      skipped++
      continue
    }

    if (!/\.(jpe?g|png)$/i.test(rel)) {
      skipped++
      continue
    }

    const outPath = path.join(outDir, rel)
    const buf = e.getData()
    await fs.writeFile(outPath, buf)
    extracted++
  }

  console.log(`✅ Imported screenshots: ${extracted}`)
  console.log(`ℹ️ Skipped entries: ${skipped}`)
  console.log(`📁 Output: ${outDir}`)
}

main().catch((err) => {
  console.error('❌ Failed to import screenshots ZIP')
  console.error(err)
  process.exit(1)
})
