#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const BLOCKS_DIR = path.join(ROOT, 'frontend', 'src', 'blocks')
const CANON_PATH = path.join(ROOT, 'scripts', 'canonical-override-keys.json')

const IGNORE_DIRS = new Set(['_shared', 'hero-base-template'])

function hasFlag(name) {
  const key = `--${name}`
  return process.argv.includes(key) || process.argv.some((a) => typeof a === 'string' && a.startsWith(key + '='))
}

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

function loadAliasMap() {
  const raw = fs.readFileSync(CANON_PATH, 'utf8')
  const obj = JSON.parse(raw)
  const legacyAliases = obj?.legacyAliases && typeof obj.legacyAliases === 'object' ? obj.legacyAliases : {}
  const aliasMap = new Map()
  for (const [from, meta] of Object.entries(legacyAliases)) {
    const to = String(meta?.to || '').trim()
    if (from && to && from !== to) aliasMap.set(String(from), to)
  }
  return aliasMap
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function applyReplacements(src, aliasMap) {
  let out = String(src)
  const changes = []

  for (const [from, to] of aliasMap.entries()) {
    const fromRe = escapeRe(from)
    const toRepl = to

    const patterns = [
      // JSX attrs
      { kind: 'data-nb-override-key', re: new RegExp(`(\\bdata-nb-override-key\\s*=\\s*['"])${fromRe}(['"])`, 'g'), repl: `$1${toRepl}$2` },
      { kind: 'dataNbOverrideKey', re: new RegExp(`(\\bdataNbOverrideKey\\s*=\\s*['"])${fromRe}(['"])`, 'g'), repl: `$1${toRepl}$2` },

      // resolveElementStyle(elements, 'contentCard', ...)
      { kind: 'resolveElementStyle', re: new RegExp(`(\\bresolveElementStyle\\(\\s*[^,]+,\\s*['"])${fromRe}(['"])`, 'g'), repl: `$1${toRepl}$2` },

      // resolveRoleElementStyle(..., elements, 'key', ...)
      { kind: 'resolveRoleElementStyle', re: new RegExp(`(\\bresolveRoleElementStyle\\([\\s\\S]{0,120}?,\\s*[^,]+,\\s*['"])${fromRe}(['"])`, 'g'), repl: `$1${toRepl}$2` },

      // selectOverrideElement('contentCard')
      { kind: 'selectOverrideElement', re: new RegExp(`(\\bselectOverrideElement\\(\\s*['"])${fromRe}(['"])`, 'g'), repl: `$1${toRepl}$2` },

      // setOverrideElement(blockId, 'contentCard')
      { kind: 'setOverrideElement', re: new RegExp(`(\\bsetOverrideElement\\(\\s*[^,]+,\\s*['"])${fromRe}(['"])`, 'g'), repl: `$1${toRepl}$2` },
    ]

    for (const p of patterns) {
      let m
      while ((m = p.re.exec(out)) !== null) {
        changes.push({ from, to, kind: p.kind, index: m.index })
        // continue scanning; replacement happens after we collected matches? We'll just replace eagerly.
        // Reset lastIndex because we mutate string.
        break
      }
      if (changes.length) {
        const next = out.replace(p.re, p.repl)
        if (next !== out) out = next
      }
    }
  }

  return { out, changed: out !== src }
}

function main() {
  if (!fs.existsSync(BLOCKS_DIR)) {
    console.error(`[codemod-canonical-override-keys] Missing blocks dir: ${BLOCKS_DIR}`)
    process.exit(1)
  }

  const aliasMap = loadAliasMap()
  const write = hasFlag('write')
  const only = getArgValue('only')
  const onlySet = only ? new Set(String(only).split(',').map((s) => s.trim()).filter(Boolean)) : null

  const editorFiles = walk(BLOCKS_DIR).filter((p) => p.endsWith(path.sep + 'Editor.tsx'))

  const touched = []
  for (const fp of editorFiles) {
    const blockId = fp.split(path.sep).slice(-2, -1)[0]
    if (onlySet && !onlySet.has(blockId)) continue

    const src = fs.readFileSync(fp, 'utf8')
    const res = applyReplacements(src, aliasMap)
    if (!res.changed) continue

    touched.push(path.relative(ROOT, fp).replaceAll('\\', '/'))

    if (write) {
      fs.writeFileSync(fp, res.out, 'utf8')
    }
  }

  if (!touched.length) {
    console.log('[codemod-canonical-override-keys] OK: nothing to change')
    process.exit(0)
  }

  if (write) {
    console.log(`[codemod-canonical-override-keys] ✅ updated files: ${touched.length}`)
  } else {
    console.log(`[codemod-canonical-override-keys] (dry-run) would update files: ${touched.length}`)
    console.log('Run with --write to apply.')
  }

  for (const f of touched.slice(0, 60)) {
    console.log(`- ${f}`)
  }
  if (touched.length > 60) console.log(`… +${touched.length - 60} more`)
}

main()
