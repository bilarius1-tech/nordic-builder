#!/usr/bin/env node

import fs from 'node:fs/promises'
import path from 'node:path'

const ROOT = process.cwd()
const TRIAGE_PATH = path.join(ROOT, 'docs', 'plans', 'BLOCKS_TRIAGE.md')
const OUT_PATH = path.join(ROOT, 'docs', 'plans', 'BLOCKS_REFERENCES_BY_CATEGORY.md')
const LOADERS_PATH = path.join(ROOT, 'frontend', 'src', 'core', 'generatedBlockLoaders.ts')

const STATUSES = new Set(['KEEP', 'MIGRATE', 'ARCHIVE', 'DELETE'])

function mdEscape(text) {
  return String(text || '').replace(/\|/g, '\\|').trim()
}

function mdCode(text) {
  return '`' + mdEscape(text) + '`'
}

function parseTriageRows(markdown) {
  const rows = []
  const lines = String(markdown || '').split(/\r?\n/)

  for (const line of lines) {
    // Row format (from BLOCKS_TRIAGE.md):
    // | `block-id` | meta.category | Name | Status | Notes |
    const m = /^\|\s*`([^`]+)`\s*\|\s*([^|]*)\|\s*([^|]*)\|\s*([^|]*)\|/.exec(line)
    if (!m) continue

    const id = m[1].trim()
    const category = String(m[2] || '').trim()
    const name = String(m[3] || '').trim()
    const status = String(m[4] || '').trim().toUpperCase()

    if (!id || !category || !STATUSES.has(status)) continue

    rows.push({ id, category, name, status })
  }

  return rows
}

function extractBlockIdsFromGeneratedLoaders(src) {
  const ids = []
  const re = /\s'([^']+)'\s*:\s*async\s*\(\)\s*=>/g
  let m
  while ((m = re.exec(src))) ids.push(m[1])
  return ids
}

function buildReferences(rows) {
  // Keep insertion order by category appearance in triage
  const byCategory = new Map()

  for (const r of rows) {
    if (r.status !== 'KEEP') continue
    if (!byCategory.has(r.category)) byCategory.set(r.category, [])
    byCategory.get(r.category).push(r)
  }

  const categories = [...byCategory.keys()]
  const refs = categories.map((category) => {
    const keepList = byCategory.get(category) || []
    const r1 = keepList[0] || null
    const r2 = keepList[1] || null
    return { category, r1, r2, keepCount: keepList.length }
  })

  return refs
}

function toMarkdown(refs, dateIso) {
  let out = ''
  out += '# Эталоны блоков по категориям (автогенерация)\n\n'
  out += 'Источник: ' + mdCode('docs/plans/BLOCKS_TRIAGE.md') + '.\n\n'
  out += `Дата генерации: ${dateIso}.\n\n`
  out += 'Правило: 1–2 блока со статусом **KEEP** на каждую ' + mdCode('meta.category') + ' как reference implementation.\n\n'
  out += '| meta.category | Эталон 1 | Эталон 2 | KEEP count |\n'
  out += '|---|---|---|---:|\n'

  for (const r of refs) {
    const a = r.r1 ? mdCode(r.r1.id) : '—'
    const b = r.r2 ? mdCode(r.r2.id) : '—'
    out += `| ${mdCode(r.category)} | ${a} | ${b} | ${r.keepCount} |\n`
  }

  out += ''
  return out
}

async function main() {
  const [raw, loadersSrc] = await Promise.all([
    fs.readFile(TRIAGE_PATH, 'utf8'),
    fs.readFile(LOADERS_PATH, 'utf8').catch(() => ''),
  ])

  const rows = parseTriageRows(raw)
  const expected = extractBlockIdsFromGeneratedLoaders(loadersSrc).length
  const minExpected = Math.max(1, Math.floor(expected * 0.9))
  if (rows.length < minExpected) {
    throw new Error(`[generate-blocks-references] Too few triage rows parsed: ${rows.length} (expected ~${expected})`)
  }

  const refs = buildReferences(rows)
  const now = new Date().toISOString().slice(0, 10)

  await fs.writeFile(OUT_PATH, toMarkdown(refs, now), 'utf8')

  const rel = path.relative(ROOT, OUT_PATH)
  // eslint-disable-next-line no-console
  console.log(`[generate-blocks-references] Wrote ${rel} (${refs.length} categories)`) 
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error('[generate-blocks-references] Failed:', e)
  process.exitCode = 1
})
