#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const BLOCKS_DIR = path.join(ROOT, 'frontend/src/blocks')
const OVERRIDES_REGISTRY_PATH = path.join(ROOT, 'frontend/src/overrides/blockOverridesRegistry.ts')

function exists(p) {
  try {
    fs.accessSync(p)
    return true
  } catch {
    return false
  }
}

function walk(dir) {
  /** @type {string[]} */
  const out = []
  const ents = fs.readdirSync(dir, { withFileTypes: true })
  for (const ent of ents) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) out.push(...walk(p))
    else out.push(p)
  }
  return out
}

function readText(p) {
  return fs.readFileSync(p, 'utf8')
}

function parseArgs(argv) {
  const res = {
    out: null,
    limit: 60,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--out') {
      res.out = String(argv[i + 1] || '').trim() || null
      i++
    } else if (a === '--limit') {
      const n = Number(argv[i + 1])
      if (Number.isFinite(n) && n > 0) res.limit = n
      i++
    }
  }
  return res
}

function extractOverrideKeys(src) {
  const s = String(src || '')
  /** @type {string[]} */
  const keys = []

  // data-nb-override-key="..." | '...'
  for (const m of s.matchAll(/\bdata-nb-override-key\s*=\s*['"]([^'"]+)['"]/g)) {
    keys.push(String(m[1] || '').trim())
  }

  // dataNbOverrideKey="..." | '...'
  for (const m of s.matchAll(/\bdataNbOverrideKey\s*=\s*['"]([^'"]+)['"]/g)) {
    keys.push(String(m[1] || '').trim())
  }

  return keys.filter(Boolean)
}

function toCountMap(arr) {
  /** @type {Record<string, number>} */
  const m = {}
  for (const x of arr) m[x] = (m[x] || 0) + 1
  return m
}

function parseKindIndexFromOverridesRegistry(src) {
  const s = String(src || '')

  /** @type {Record<string, Set<string>>} */
  const kindByKey = {}

  const add = (key, kind) => {
    if (!key) return
    if (!kindByKey[key]) kindByKey[key] = new Set()
    kindByKey[key].add(kind)
  }

  const patterns = [
    { kind: 'text', re: /\bmakeTextElement\s*\(\s*\{[^}]*?\bkey\s*:\s*['"]([^'"]+)['"]/gs },
    { kind: 'button', re: /\bmakeButtonElement\s*\(\s*\{[^}]*?\bkey\s*:\s*['"]([^'"]+)['"]/gs },
    { kind: 'surface', re: /\bmakeSurfaceElement\s*\(\s*\{[^}]*?\bkey\s*:\s*['"]([^'"]+)['"]/gs },
  ]

  for (const { kind, re } of patterns) {
    for (const m of s.matchAll(re)) {
      add(String(m[1] || '').trim(), kind)
    }
  }

  /** @type {Record<string, string[]>} */
  const out = {}
  for (const [k, v] of Object.entries(kindByKey)) {
    out[k] = Array.from(v).sort((a, b) => a.localeCompare(b))
  }
  return out
}

function main() {
  const args = parseArgs(process.argv.slice(2))

  if (!exists(BLOCKS_DIR)) {
    console.error(`[entity-inventory] Not found: ${path.relative(ROOT, BLOCKS_DIR)}`)
    process.exit(2)
  }

  const blockDirs = fs
    .readdirSync(BLOCKS_DIR, { withFileTypes: true })
    .filter((x) => x.isDirectory() && x.name && !x.name.startsWith('_') && !x.name.startsWith('.'))
    .map((x) => x.name)

  /** @type {Record<string, string[]>} */
  const keysByBlock = {}
  /** @type {string[]} */
  const allKeys = []

  for (const dirName of blockDirs) {
    const editorPath = path.join(BLOCKS_DIR, dirName, 'Editor.tsx')
    if (!exists(editorPath)) continue
    const src = readText(editorPath)
    const keys = extractOverrideKeys(src)
    if (!keys.length) continue

    keysByBlock[dirName] = keys
    allKeys.push(...keys)
  }

  const uniqueKeys = Array.from(new Set(allKeys)).sort((a, b) => a.localeCompare(b))
  const keyCounts = toCountMap(allKeys)

  const kindsIndex = exists(OVERRIDES_REGISTRY_PATH)
    ? parseKindIndexFromOverridesRegistry(readText(OVERRIDES_REGISTRY_PATH))
    : {}

  const keyByFreq = uniqueKeys
    .map((k) => ({ k, n: keyCounts[k] || 0 }))
    .sort((a, b) => b.n - a.n || a.k.localeCompare(b.k))

  const blocksWithOverrides = Object.keys(keysByBlock).length
  const totalBlocks = blockDirs.length

  const lines = []
  lines.push('# Entity Inventory (авто)\n')
  lines.push('Этот файл генерируется из исходников блоков и показывает, какие **override keys** реально используются в `Editor.tsx` сейчас.\n')
  lines.push(`- Всего блоков: **${totalBlocks}**\n- Блоков с on-canvas overrides: **${blocksWithOverrides}**\n- Уникальных override keys: **${uniqueKeys.length}**\n`)

  lines.push('## Топ ключей по частоте\n')
  lines.push('| Override key | Kind (по registry) | Вхождений |\n| :--- | :--- | ---: |')
  for (const row of keyByFreq.slice(0, args.limit)) {
    const kinds = kindsIndex[row.k]?.join(', ') || '—'
    lines.push(`| ${row.k} | ${kinds} | ${row.n} |`)
  }

  const unknownKeys = uniqueKeys.filter((k) => !kindsIndex[k])
  if (unknownKeys.length) {
    lines.push('\n## Ключи без kind (в registry не найдены)\n')
    lines.push('Это не обязательно ошибка: иногда ключ используется только как контент (schema), иногда — legacy/незарегистрированный override.\n')
    lines.push(unknownKeys.map((k) => `- ${k}`).join('\n'))
  }

  lines.push('\n## Ключи по блокам (кратко)\n')
  lines.push('Ниже — список блоков, где найдены override keys (без сортировки по важности).\n')

  const blocks = Object.keys(keysByBlock).sort((a, b) => a.localeCompare(b))
  for (const b of blocks) {
    const perBlockUnique = Array.from(new Set(keysByBlock[b])).sort((a, c) => a.localeCompare(c))
    lines.push(`- **${b}**: ${perBlockUnique.join(', ')}`)
  }

  const out = lines.join('\n') + '\n'

  if (args.out) {
    const outPath = path.isAbsolute(args.out) ? args.out : path.join(ROOT, args.out)
    fs.writeFileSync(outPath, out, 'utf8')
    console.log(`[entity-inventory] Wrote ${path.relative(ROOT, outPath)}`)
  } else {
    process.stdout.write(out)
  }
}

main()
