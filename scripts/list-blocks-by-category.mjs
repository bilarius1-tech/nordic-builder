#!/usr/bin/env node

import fs from 'node:fs/promises'
import path from 'node:path'

const ROOT = process.cwd()
const GENERATED_LOADERS = path.join(ROOT, 'frontend', 'src', 'core', 'generatedBlockLoaders.ts')
const BLOCKS_DIR = path.join(ROOT, 'frontend', 'src', 'blocks')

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

  // Common content/card-ish categories that are not strictly “media/page/forms/hero/header/footer”.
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

  // Fallback by id prefix (helps if category is missing).
  const id = String(blockId || '')
  if (id.startsWith('hero-')) return 'Hero'
  if (id.startsWith('page-')) return 'Page'
  if (id.startsWith('form-') || id.includes('calculator')) return 'Forms'
  if (id.startsWith('menu-') || id.startsWith('footer-')) return 'Header+Footer'
  if (id.startsWith('media-') || id.startsWith('gallery-')) return 'Media'

  return 'Misc'
}

function mdEscape(text) {
  return String(text || '').replace(/\|/g, '\\|').trim()
}

function mdCode(text) {
  const s = mdEscape(text)
  return '`' + s + '`'
}

async function main() {
  const src = await fs.readFile(GENERATED_LOADERS, 'utf8')
  const blockIds = extractBlockIdsFromGeneratedLoaders(src)

  const rows = []
  for (const id of blockIds) {
    const indexPath = path.join(BLOCKS_DIR, id, 'index.ts')
    let indexSrc = ''
    try {
      indexSrc = await fs.readFile(indexPath, 'utf8')
    } catch {
      rows.push({ id, rawCategory: null, bucket: toRoadmapBucket(null, id), name: null })
      continue
    }

    const rawCategory = extractStringProp(indexSrc, 'category')
    const name = extractStringProp(indexSrc, 'name')

    rows.push({
      id,
      rawCategory,
      bucket: toRoadmapBucket(rawCategory, id),
      name,
    })
  }

  const byBucket = new Map()
  for (const r of rows) {
    const key = r.bucket
    if (!byBucket.has(key)) byBucket.set(key, [])
    byBucket.get(key).push(r)
  }

  const bucketOrder = ['Hero', 'Header+Footer', 'Page', 'Media', 'Forms', 'Card', 'Misc']
  for (const list of byBucket.values()) {
    list.sort((a, b) => a.id.localeCompare(b.id, 'ru'))
  }

  const now = new Date().toISOString().slice(0, 10)

  let out = ''
  out += '# Блоки по категориям (автогенерация)\n\n'
  out += 'Источник: ' + mdCode('frontend/src/core/generatedBlockLoaders.ts') + ' + ' + mdCode('frontend/src/blocks/*/index.ts') + '.\n\n'
  out += `Дата генерации: ${now}.\n\n`

  for (const bucket of bucketOrder) {
    const list = byBucket.get(bucket) || []
    if (!list.length) continue

    out += `## ${bucket} (${list.length})\n\n`
    out += `| BlockId | meta.category | Name |\n`
    out += `|---|---|---|\n`
    for (const r of list) {
      out += `| ${mdCode(r.id)} | ${mdEscape(r.rawCategory || '—')} | ${mdEscape(r.name || '—')} |\n`
    }
    out += `\n`
  }

  // Raw categories appendix (useful for deeper triage)
  const byRaw = new Map()
  for (const r of rows) {
    const key = r.rawCategory || '—'
    if (!byRaw.has(key)) byRaw.set(key, [])
    byRaw.get(key).push(r)
  }

  const rawKeys = Array.from(byRaw.keys()).sort((a, b) => String(a).localeCompare(String(b), 'ru'))
  out += `---\n\n`
  out += `# Приложение: raw meta.category\n\n`
  out += `| meta.category | Count |\n`
  out += `|---|---:|\n`
  for (const k of rawKeys) {
    out += `| ${mdEscape(k)} | ${byRaw.get(k).length} |\n`
  }

  process.stdout.write(out)
}

main().catch((e) => {
  console.error('[list-blocks-by-category] Failed:', e)
  process.exitCode = 1
})
