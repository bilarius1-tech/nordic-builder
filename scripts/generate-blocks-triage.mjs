#!/usr/bin/env node

import fs from 'node:fs/promises'
import path from 'node:path'

const ROOT = process.cwd()
const GENERATED_LOADERS = path.join(ROOT, 'frontend', 'src', 'core', 'generatedBlockLoaders.ts')
const BLOCKS_DIR = path.join(ROOT, 'frontend', 'src', 'blocks')
const ROADMAP_PATH = path.join(ROOT, 'docs', 'plans', 'SETTINGS_UX_ROADMAP.md')
const TRIAGE_PATH = path.join(ROOT, 'docs', 'plans', 'BLOCKS_TRIAGE.md')

function getArgValue(args, name) {
  const idx = args.indexOf(name)
  if (idx === -1) return null
  return args[idx + 1] || null
}

function hasArg(args, name) {
  return args.includes(name)
}

function normalizeStatus(input) {
  const s = String(input || '').trim().toUpperCase()
  if (!s) return null
  if (s === 'KEEP' || s === 'MIGRATE' || s === 'ARCHIVE' || s === 'DELETE' || s === 'TBD') return s
  return null
}

function extractBlockIdsFromGeneratedLoaders(src) {
  const ids = []
  const re = /\s'([^']+)'\s*:\s*async\s*\(\)\s*=>/g
  let m
  while ((m = re.exec(src))) ids.push(m[1])
  return ids
}

function extractStringProp(src, propName) {
  const re = new RegExp(`\\b${propName}\\s*:\\s*['\"]([^'\"\\n]+)['\"]`)
  const m = src.match(re)
  return m ? m[1].trim() : null
}

function toRoadmapBucket(rawCategory, blockId) {
  const c = String(rawCategory || '').trim().toLowerCase()

  if (c === 'hero') return 'Hero'
  if (c === 'page') return 'Page'
  if (c === 'form') return 'Forms'
  if (c === 'menu' || c === 'footer' || c === 'header') return 'Header+Footer'
  if (c === 'media' || c === 'gallery') return 'Media'

  if (
    c === 'pricing' ||
    c === 'shop' ||
    c === 'product' ||
    c === 'faq' ||
    c === 'testimonials' ||
    c === 'about' ||
    c === 'contacts' ||
    c === 'partners' ||
    c === 'team' ||
    c === 'advantages' ||
    c === 'steps' ||
    c === 'grids' ||
    c === 'features' ||
    c === 'text'
  ) {
    return 'Card'
  }

  const id = String(blockId || '')
  if (id.startsWith('hero-')) return 'Hero'
  if (id.startsWith('page-')) return 'Page'
  if (id.startsWith('form-') || id.includes('calculator')) return 'Forms'
  if (id.startsWith('menu-') || id.startsWith('footer-')) return 'Header+Footer'
  if (id.startsWith('media-') || id.startsWith('gallery-')) return 'Media'

  return 'Misc'
}

function extractGoldenStatusesFromRoadmap(src) {
  const map = new Map()

  // Matches rows like:
  // | hero | `hero-02-magic` | KEEP | ... |
  const re = /\|\s*[^|]+\|\s*`([^`]+)`\s*\|\s*(KEEP|MIGRATE|ARCHIVE|DELETE)\s*\|/g
  let m
  while ((m = re.exec(src))) {
    const blockId = m[1].trim()
    const status = m[2].trim()
    map.set(blockId, status)
  }
  return map
}

function parseExistingTriage(src) {
  const map = new Map()
  const lines = String(src || '').split(/\r?\n/)
  for (const line of lines) {
    // Row format:
    // | `block-id` | meta.category | Name | Status | Notes |
    const m = line.match(/^\|\s*`([^`]+)`\s*\|\s*([^|]*)\|\s*([^|]*)\|\s*([^|]*)\|\s*(.*)\|\s*$/)
    if (!m) continue

    const id = m[1].trim()
    const status = String(m[4] || '').trim()
    const notes = String(m[5] || '').trim()
    if (!id) continue

    map.set(id, {
      status: status || null,
      notes: notes || null,
    })
  }
  return map
}

function mdEscape(text) {
  return String(text || '').replace(/\|/g, '\\|').trim()
}

function mdCode(text) {
  return '`' + mdEscape(text) + '`'
}

async function main() {
  const args = process.argv.slice(2)
  const toStdout = hasArg(args, '--stdout')
  const outPathArg = getArgValue(args, '--out')
  const outPath = outPathArg ? path.resolve(ROOT, outPathArg) : TRIAGE_PATH

  const tbdToArg = getArgValue(args, '--tbd-to')
  const tbdTo = normalizeStatus(tbdToArg)
  if (tbdToArg && !tbdTo) {
    throw new Error(`Invalid --tbd-to value: ${tbdToArg}. Use KEEP/MIGRATE/ARCHIVE/DELETE.`)
  }
  if (tbdTo === 'TBD') {
    throw new Error(`Invalid --tbd-to value: TBD. Use KEEP/MIGRATE/ARCHIVE/DELETE.`)
  }

  const [loadersSrc, roadmapSrc, existingTriageSrc] = await Promise.all([
    fs.readFile(GENERATED_LOADERS, 'utf8'),
    fs.readFile(ROADMAP_PATH, 'utf8').catch(() => ''),
    fs.readFile(TRIAGE_PATH, 'utf8').catch(() => ''),
  ])

  const goldenStatuses = extractGoldenStatusesFromRoadmap(roadmapSrc)
  const existingTriage = parseExistingTriage(existingTriageSrc)
  const blockIds = extractBlockIdsFromGeneratedLoaders(loadersSrc)

  function resolveStatus(id) {
    const prev = existingTriage.get(id)
    const prevStatus = prev?.status
    if (prevStatus && prevStatus !== 'TBD') return prevStatus

    const golden = goldenStatuses.get(id)
    if (golden) return golden

    if (prevStatus === 'TBD') return tbdTo || 'TBD'
    return tbdTo || 'TBD'
  }

  function resolveNotes(id) {
    return existingTriage.get(id)?.notes || null
  }

  const rows = []
  for (const id of blockIds) {
    const indexPath = path.join(BLOCKS_DIR, id, 'index.ts')
    let indexSrc = ''
    try {
      indexSrc = await fs.readFile(indexPath, 'utf8')
    } catch {
      rows.push({
        id,
        rawCategory: null,
        bucket: toRoadmapBucket(null, id),
        name: null,
        status: resolveStatus(id),
        notes: resolveNotes(id),
      })
      continue
    }

    const rawCategory = extractStringProp(indexSrc, 'category')
    const name = extractStringProp(indexSrc, 'name')

    rows.push({
      id,
      rawCategory,
      bucket: toRoadmapBucket(rawCategory, id),
      name,
      status: resolveStatus(id),
      notes: resolveNotes(id),
    })
  }

  const byBucket = new Map()
  for (const r of rows) {
    if (!byBucket.has(r.bucket)) byBucket.set(r.bucket, [])
    byBucket.get(r.bucket).push(r)
  }

  const bucketOrder = ['Hero', 'Header+Footer', 'Page', 'Media', 'Forms', 'Card', 'Misc']
  for (const list of byBucket.values()) {
    list.sort((a, b) => a.id.localeCompare(b.id, 'ru'))
  }

  const now = new Date().toISOString().slice(0, 10)

  const statusCounts = new Map()
  for (const r of rows) {
    statusCounts.set(r.status, (statusCounts.get(r.status) || 0) + 1)
  }

  let out = ''
  out += '# Реестр триажа блоков (KEEP/MIGRATE/ARCHIVE/DELETE)\n\n'
  out += 'Источник: ' + mdCode('frontend/src/core/generatedBlockLoaders.ts') + ' + ' + mdCode('frontend/src/blocks/*/index.ts') + '.\n\n'
  out += `Дата генерации: ${now}.\n\n`
  out += 'Правило: этот файл — **источник правды** по статусам. Правим колонку **Status** (KEEP/MIGRATE/ARCHIVE/DELETE) и при необходимости **Notes**.\n\n'
  out += 'Процесс и команды: см. [BLOCKS_TRIAGE_WORKFLOW.md](BLOCKS_TRIAGE_WORKFLOW.md).\n\n'
  out += 'Подсказка: при первой генерации статусы из секции “30 золотых” в roadmap подставляются автоматически. Далее, если статус уже проставлен вручную — он сохраняется.\n\n'
  out += '## Сводка\n\n'
  out += `Всего блоков: **${rows.length}**.\n\n`
  out += '| Status | Count |\n'
  out += '|---|---:|\n'
  for (const key of Array.from(statusCounts.keys()).sort((a, b) => String(a).localeCompare(String(b), 'ru'))) {
    out += `| ${mdEscape(key)} | ${statusCounts.get(key)} |\n`
  }
  out += '\n'

  for (const bucket of bucketOrder) {
    const list = byBucket.get(bucket) || []
    if (!list.length) continue

    out += `## ${bucket} (${list.length})\n\n`
    out += '| BlockId | meta.category | Name | Status | Notes |\n'
    out += '|---|---|---|---|---|\n'
    for (const r of list) {
      out += `| ${mdCode(r.id)} | ${mdEscape(r.rawCategory || '—')} | ${mdEscape(r.name || '—')} | ${mdEscape(r.status)} | ${mdEscape(r.notes || '')} |\n`
    }
    out += '\n'
  }

  if (toStdout) {
    process.stdout.write(out)
    return
  }

  const tmpPath = `${outPath}.tmp-${process.pid}`
  await fs.writeFile(tmpPath, out, 'utf8')
  await fs.rename(tmpPath, outPath)
}

main().catch((e) => {
  console.error('[generate-blocks-triage] Failed:', e)
  process.exitCode = 1
})
