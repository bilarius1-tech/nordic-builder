#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const BLOCKS_DIR = path.join(ROOT, 'frontend', 'src', 'blocks')
const CANON_PATH = path.join(ROOT, 'scripts', 'canonical-override-keys.json')

const IGNORE_DIRS = new Set(['_shared', 'hero-base-template'])

function getArgValue(name) {
  const key = `--${name}`
  const argv = process.argv
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === key) return argv[i + 1]
    if (typeof a === 'string' && a.startsWith(key + '=')) return a.slice((key + '=').length)
  }
  return null
}

function hasFlag(name) {
  const key = `--${name}`
  return process.argv.includes(key) || process.argv.some((a) => typeof a === 'string' && a.startsWith(key + '='))
}

function rel(p) {
  return path.relative(ROOT, p).replaceAll('\\', '/')
}

function walk(dir) {
  const out = []
  const items = fs.readdirSync(dir, { withFileTypes: true })
  for (const it of items) {
    const p = path.join(dir, it.name)
    if (it.isDirectory()) {
      if (!it.name || it.name.startsWith('.') || IGNORE_DIRS.has(it.name)) continue
      out.push(...walk(p))
      continue
    }
    out.push(p)
  }
  return out
}

function loadCanon() {
  try {
    const raw = fs.readFileSync(CANON_PATH, 'utf8')
    const obj = JSON.parse(raw)

    const canonicalKeys = new Set(Array.isArray(obj?.canonicalKeys) ? obj.canonicalKeys : [])
    const legacyAliases = obj?.legacyAliases && typeof obj.legacyAliases === 'object' ? obj.legacyAliases : {}
    const discouragedKeys = obj?.discouragedKeys && typeof obj.discouragedKeys === 'object' ? obj.discouragedKeys : {}

    const aliasMap = new Map()
    for (const [from, meta] of Object.entries(legacyAliases)) {
      const to = String(meta?.to || '').trim()
      if (from && to) aliasMap.set(String(from), to)
    }

    return { canonicalKeys, aliasMap, discouragedKeys }
  } catch {
    return { canonicalKeys: new Set(), aliasMap: new Map(), discouragedKeys: {} }
  }
}

function collectOverrideKeysFromText(text) {
  const src = String(text || '')
  const keys = []

  // data-nb-override-key="panel"
  for (const m of src.matchAll(/\bdata-nb-override-key\s*=\s*['"]([^'"]+)['"]/g)) {
    const k = String(m[1] || '').trim()
    if (k) keys.push(k)
  }

  // dataNbOverrideKey="title"
  for (const m of src.matchAll(/\bdataNbOverrideKey\s*=\s*['"]([^'"]+)['"]/g)) {
    const k = String(m[1] || '').trim()
    if (k) keys.push(k)
  }

  return keys
}

function toMarkdownReport({ rows, totals, scannedFiles, limit, canon }) {
  const lines = []
  lines.push('# Override Keys Inventory')
  lines.push('')
  lines.push(`- Scanned files: ${scannedFiles}`)
  lines.push(`- Unique keys: ${Object.keys(totals).length}`)
  lines.push(`- Canonical keys: ${canon.canonicalKeys.size}`)
  lines.push('')

  function section(title, items) {
    lines.push(`## ${title}`)
    lines.push('')
    if (!items.length) {
      lines.push('- (none)')
      lines.push('')
      return
    }
    for (const it of items.slice(0, limit)) {
      const note = it.note ? ` — ${it.note}` : ''
      lines.push(`- ${it.key}: ${it.count}${note}`)
    }
    if (items.length > limit) lines.push(`- … +${items.length - limit} more`)
    lines.push('')
  }

  const all = Object.entries(totals)
    .map(([key, count]) => ({ key, count: Number(count) || 0 }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))

  const legacy = all
    .filter((x) => canon.aliasMap.has(x.key))
    .map((x) => ({ ...x, note: `alias → ${canon.aliasMap.get(x.key)}` }))

  const discouraged = all
    .filter((x) => Object.prototype.hasOwnProperty.call(canon.discouragedKeys, x.key))
    .map((x) => ({ ...x, note: String(canon.discouragedKeys[x.key] || '') }))

  const unknown = all
    .filter((x) => !canon.canonicalKeys.has(x.key) && !canon.aliasMap.has(x.key))

  section('Top Keys', all)
  section('Legacy Aliases (should migrate)', legacy)
  section('Discouraged Keys', discouraged)
  section('Unknown / Not In Canon (review)', unknown)

  lines.push('## Files (per block)')
  lines.push('')
  for (const r of rows) {
    const keys = r.keys
      .slice()
      .sort()
      .join(', ')
    lines.push(`- ${r.blockId}: ${keys}`)
  }
  lines.push('')

  return lines.join('\n')
}

function main() {
  if (!fs.existsSync(BLOCKS_DIR)) {
    console.error(`[override-keys-inventory] Missing blocks dir: ${BLOCKS_DIR}`)
    process.exit(1)
  }

  const outPath = getArgValue('out')
  const jsonOutPath = getArgValue('out-json')
  const limit = (() => {
    const n = Number(getArgValue('limit') || 120)
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 120
  })()

  const canon = loadCanon()

  const editorFiles = walk(BLOCKS_DIR).filter((p) => p.endsWith(path.sep + 'Editor.tsx'))

  const totals = Object.create(null)
  const rows = []

  for (const fp of editorFiles) {
    const src = fs.readFileSync(fp, 'utf8')
    const keys = collectOverrideKeysFromText(src)

    const blockId = rel(path.dirname(fp)).split('/').pop() || rel(path.dirname(fp))
    const uniqKeys = Array.from(new Set(keys))

    for (const k of keys) {
      totals[k] = (totals[k] || 0) + 1
    }

    rows.push({ blockId, file: rel(fp), keys: uniqKeys })
  }

  rows.sort((a, b) => a.blockId.localeCompare(b.blockId))

  const report = {
    scannedFiles: editorFiles.length,
    totals,
    blocks: rows,
    canon: {
      canonicalKeys: Array.from(canon.canonicalKeys),
      legacyAliases: Object.fromEntries(Array.from(canon.aliasMap.entries()).map(([k, v]) => [k, { to: v }])),
      discouragedKeys: canon.discouragedKeys,
    },
  }

  const md = toMarkdownReport({ rows, totals, scannedFiles: editorFiles.length, limit, canon })

  if (outPath) {
    fs.mkdirSync(path.dirname(path.resolve(ROOT, outPath)), { recursive: true })
    fs.writeFileSync(path.resolve(ROOT, outPath), md, 'utf8')
    console.log(`[override-keys-inventory] wrote: ${outPath}`)
  } else {
    console.log(md)
  }

  if (jsonOutPath) {
    fs.mkdirSync(path.dirname(path.resolve(ROOT, jsonOutPath)), { recursive: true })
    fs.writeFileSync(path.resolve(ROOT, jsonOutPath), JSON.stringify(report, null, 2), 'utf8')
    console.log(`[override-keys-inventory] wrote: ${jsonOutPath}`)
  }

  if (hasFlag('ci')) {
    // In CI we only fail if discouraged/legacy keys are present in new blocks, but that needs block age metadata.
    // Keep this as warn-only for now.
    process.exit(0)
  }
}

main()
