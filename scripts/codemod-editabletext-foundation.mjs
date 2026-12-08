#!/usr/bin/env node

import fs from 'node:fs/promises'
import path from 'node:path'

const ROOT = process.cwd()
const BLOCKS_DIR = path.join(ROOT, 'frontend', 'src', 'blocks')

const IGNORE_DIRS = new Set([
  '_shared',
  '_template',
  'hero-base-template',
])

function isDirentDirectory(d) {
  return d && typeof d === 'object' && d.isDirectory && d.isDirectory()
}

function guessOverrideKeyFromTag(tag) {
  // Prefer explicit key in value={...}
  // Examples:
  //   value={d.title} -> title
  //   value={d.body} -> body
  //   value={item.name} -> name
  //   value={data['subtitle']} -> subtitle

  const valueMatch = tag.match(/\bvalue\s*=\s*\{([\s\S]*?)\}/)
  if (!valueMatch) return 'body'

  const expr = String(valueMatch[1] || '').trim()

  const bracket = expr.match(/\[['"]([^'"]+)['"]\]/)
  if (bracket?.[1]) return String(bracket[1]).trim() || 'body'

  const dot = expr.match(/\b[A-Za-z_$][A-Za-z0-9_$]*\.([A-Za-z_$][A-Za-z0-9_$]*)\b/)
  if (dot?.[1]) return String(dot[1]).trim() || 'body'

  return 'body'
}

function ensureEditableProps(tag) {
  const hasMiniToolbar = /\bminiToolbar\b/.test(tag)
  const hasOverrideKey = /\bdataNbOverrideKey\b/.test(tag) || /\bdata-nb-override-key\b/.test(tag)

  if (hasMiniToolbar && hasOverrideKey) return tag

  const insert = []
  if (!hasMiniToolbar) insert.push({ kind: 'flag', text: 'miniToolbar' })
  if (!hasOverrideKey) {
    const key = guessOverrideKeyFromTag(tag)
    insert.push({ kind: 'kv', text: `dataNbOverrideKey="${key}"` })
  }

  if (tag.includes('\n')) {
    const m = tag.match(/^(\s*)<EditableText\b\s*\n(\s*)/)
    const propIndent = m?.[2] || (m?.[1] ? `${m[1]}  ` : '  ')
    const idx = tag.indexOf('\n') + 1
    const injected = insert.map((p) => `${propIndent}${p.text}`).join('\n') + '\n'
    return tag.slice(0, idx) + injected + tag.slice(idx)
  }

  // single-line: inject after component name
  const after = insert.map((p) => ` ${p.text}`).join('')
  return tag.replace(/<EditableText\b/, `<EditableText${after}`)
}

async function main() {
  const entries = await fs.readdir(BLOCKS_DIR, { withFileTypes: true })

  let changedFiles = 0
  let changedTags = 0

  for (const ent of entries) {
    if (!isDirentDirectory(ent)) continue
    const dirName = ent.name
    if (!dirName || dirName.startsWith('.')) continue
    if (IGNORE_DIRS.has(dirName)) continue

    const editorPath = path.join(BLOCKS_DIR, dirName, 'Editor.tsx')
    try {
      await fs.access(editorPath)
    } catch {
      continue
    }

    const src = await fs.readFile(editorPath, 'utf8')

    let localChangedTags = 0
    const out = src.replace(/<EditableText\b[\s\S]{0,1200}?>/g, (tag) => {
      const next = ensureEditableProps(tag)
      if (next !== tag) localChangedTags++
      return next
    })

    if (out !== src) {
      await fs.writeFile(editorPath, out, 'utf8')
      changedFiles++
      changedTags += localChangedTags
    }
  }

  // eslint-disable-next-line no-console
  console.log(`[codemod-editabletext-foundation] changed files: ${changedFiles}`)
  // eslint-disable-next-line no-console
  console.log(`[codemod-editabletext-foundation] changed tags: ${changedTags}`)
}

main().catch((e) => {
  console.error('[codemod-editabletext-foundation] Failed:', e)
  process.exitCode = 1
})
