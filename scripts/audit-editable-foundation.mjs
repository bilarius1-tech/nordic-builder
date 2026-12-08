#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()

function readText(p) {
  return fs.readFileSync(p, 'utf8')
}

function exists(p) {
  try {
    fs.accessSync(p)
    return true
  } catch {
    return false
  }
}

function parseArgs(argv) {
  const args = {
    out: null,
    only: null,
    ci: false,
  }

  for (let i = 0; i < argv.length; i++) {
    const a = String(argv[i] || '')
    if (a === '--out') {
      args.out = String(argv[i + 1] || '').trim() || null
      i++
    } else if (a === '--only') {
      args.only = String(argv[i + 1] || '').trim() || null
      i++
    } else if (a === '--ci') {
      args.ci = true
    }
  }

  return args
}

function extractBlockIdsFromGeneratedLoaders() {
  const loadersPath = path.join(ROOT, 'frontend', 'src', 'core', 'generatedBlockLoaders.ts')
  if (!exists(loadersPath)) return []
  const src = readText(loadersPath)

  const ids = new Set()
  // Current generator format:
  // export const BLOCK_LOADERS = { 'id': async () => (await import('...')).X, ... }
  // Keep this as a tolerant regex (it is a generated file).
  const re = /['"]([a-z0-9-]+)['"]\s*:\s*async\b/gi
  let m
  while ((m = re.exec(src))) {
    const id = String(m[1] || '').trim()
    if (id) ids.add(id)
  }

  return Array.from(ids).sort()
}

function findEditorPath(blockId) {
  const dir = path.join(ROOT, 'frontend', 'src', 'blocks', blockId)
  const editor = path.join(dir, 'Editor.tsx')
  if (exists(editor)) return editor
  return null
}

function auditEditorSource(src) {
  const s = String(src || '')

  const hasEditableText = /<EditableText\b/.test(s)
  const hasMiniToolbar = /\bminiToolbar\b/.test(s)

  const hasRawContentEditable = /\bcontentEditable\s*=/.test(s)

  const hasOverrideKey = /\bdata-nb-override-key\b/.test(s) || /\bdataNbOverrideKey\b/.test(s)

  return {
    hasEditableText,
    hasMiniToolbar,
    hasRawContentEditable,
    hasOverrideKey,
  }
}

function icon(ok) {
  return ok ? '✅' : '❌'
}

function main() {
  const args = parseArgs(process.argv.slice(2))

  const blockIds = extractBlockIdsFromGeneratedLoaders()
  if (!blockIds.length) {
    console.error('[audit-editable-foundation] No block ids found (generatedBlockLoaders.ts missing?)')
    process.exit(2)
  }

  const targetIds = args.only ? blockIds.filter((id) => id === args.only) : blockIds
  if (args.only && !targetIds.length) {
    console.error(`[audit-editable-foundation] Unknown blockId for --only: ${args.only}`)
    process.exit(2)
  }

  const rows = []
  const findings = []

  for (const id of targetIds) {
    const editorPath = findEditorPath(id)
    if (!editorPath) {
      findings.push({ id, kind: 'missing-editor' })
      rows.push({
        id,
        editable: false,
        miniToolbar: false,
        overrideKey: false,
        noRawContentEditable: false,
        notes: 'Нет Editor.tsx',
      })
      continue
    }

    const src = readText(editorPath)
    const a = auditEditorSource(src)

    const noRaw = !a.hasRawContentEditable

    const notes = []
    if (!a.hasEditableText) notes.push('Нет EditableText')
    else if (!a.hasMiniToolbar) notes.push('EditableText без miniToolbar')
    if (!a.hasOverrideKey) notes.push('Нет якорей data-nb-override-key')
    if (a.hasRawContentEditable) notes.push('Есть raw contentEditable=')

    if (notes.length) findings.push({ id, kind: 'foundation-gap', notes })

    rows.push({
      id,
      editable: a.hasEditableText,
      miniToolbar: a.hasMiniToolbar,
      overrideKey: a.hasOverrideKey,
      noRawContentEditable: noRaw,
      notes: notes.join('; '),
    })
  }

  const header = [
    '# Аудит блоков: Editable foundation (автоотчёт)',
    '',
    `Дата: ${new Date().toISOString().slice(0, 10)}`,
    '',
    'Что проверяем (быстрые эвристики по Editor.tsx):',
    '- Есть ли `<EditableText>`',
    '- Есть ли `miniToolbar` (для on-canvas форматирования)',
    '- Есть ли якоря `data-nb-override-key` / `dataNbOverrideKey`',
    '- Нет ли raw `contentEditable=` (должны использоваться общие компоненты)',
    '',
    'Примечание: это не «идеальная» проверка (не гарантирует, что *весь* текст в блоке покрыт), но хорошо ловит несоответствия быстро.',
    '',
  ].join('\n')

  const tableLines = []
  tableLines.push('| BlockId | EditableText | miniToolbar | override key | no raw contentEditable | Notes |')
  tableLines.push('|---|---:|---:|---:|---:|---|')
  for (const r of rows) {
    tableLines.push(`| ${r.id} | ${icon(r.editable)} | ${icon(r.miniToolbar)} | ${icon(r.overrideKey)} | ${icon(r.noRawContentEditable)} | ${r.notes || ''} |`)
  }

  const summaryLines = []
  const total = rows.length
  const okCount = rows.filter((r) => r.editable && r.miniToolbar && r.overrideKey && r.noRawContentEditable).length
  const badCount = total - okCount
  summaryLines.push('## Сводка')
  summaryLines.push('')
  summaryLines.push(`- Всего блоков: ${total}`)
  summaryLines.push(`- Ок по фундаменту (эвристика): ${okCount}`)
  summaryLines.push(`- Требуют внимания: ${badCount}`)
  summaryLines.push('')

  const out = [header, summaryLines.join('\n'), '## Таблица', '', tableLines.join('\n'), ''].join('\n')

  if (args.out) {
    const outPath = path.isAbsolute(args.out) ? args.out : path.join(ROOT, args.out)
    fs.mkdirSync(path.dirname(outPath), { recursive: true })
    fs.writeFileSync(outPath, out, 'utf8')
    console.log(`[audit-editable-foundation] wrote: ${path.relative(ROOT, outPath)}`)
  } else {
    console.log(out)
  }

  if (args.ci && findings.length) {
    console.error(`[audit-editable-foundation] findings: ${findings.length}`)
    process.exit(1)
  }
}

main()
