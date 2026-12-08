#!/usr/bin/env node
import fs from 'fs-extra'
import path from 'path'
import AdmZip from 'adm-zip'

function isZipPath(p) {
  return /\.zip$/i.test(String(p || ''))
}

function toPosix(p) {
  return String(p || '').split(path.sep).join('/')
}

function previewSnippet(s, idx, len = 160) {
  const start = Math.max(0, idx - 40)
  const end = Math.min(s.length, idx + len)
  return s.slice(start, end).replace(/\s+/g, ' ').trim()
}

function collectIssuesFromText({ filePath: fp, text, mode, allow }) {
  const issues = []

  // Portable-mode: forbid root-relative URLs like "/assets/..." in HTML/CSS/JS.
  // In "any" mode we still report them, but they may be acceptable when hosting at domain root.
  const forbidRootRelative = mode === 'portable'

  const push = (kind, rx, allowMatch = null) => {
    let m
    while ((m = rx.exec(text))) {
      const whole = m[0]
      if (allowMatch && allowMatch(whole, m)) continue
      const issue = { file: fp, kind, match: whole, index: m.index, snippet: previewSnippet(text, m.index) }
      if (typeof allow === 'function' && allow(issue)) continue
      issues.push(issue)
    }
  }

  // HTML attrs
  // NOTE: In portable mode we allow root-relative *href* for content links.
  // The export runtime resolves them relative to the exported site's root (based on site.js location).
  // But root-relative assets (e.g. /assets/...) must still be flagged.
  push(
    'root-relative-href',
    /\bhref\s*=\s*(["'])\/(?!\/)([^"']*)\1/gi,
    (_whole, m) => {
      if (mode !== 'portable') return false
      const p = String(m?.[2] || '')
      // Do NOT allow asset-ish hrefs; those break file:// and should be rewritten during export.
      if (/^(assets\/|media\/)/i.test(p)) return false
      if (/^favicon/i.test(p)) return false
      if (/^site\.js$/i.test(p)) return false
      if (/^search-index\.json$/i.test(p)) return false
      if (/^(robots\.txt|sitemap\.xml)$/i.test(p)) return false
      return true
    }
  )

  push('root-relative-src', /\bsrc\s*=\s*(["'])\/(?!\/)([^"']*)\1/gi)
  push('root-relative-poster', /\bposter\s*=\s*(["'])\/(?!\/)([^"']*)\1/gi)
  push('root-relative-action', /\baction\s*=\s*(["'])\/(?!\/)([^"']*)\1/gi)

  // CSS url(/...)
  push('root-relative-css-url', /url\(\s*\/(?!\/)/gi)

  // JS fetch('/...') or new URL('/...')
  // Only flags string-literal root-relative paths.
  push('root-relative-fetch', /\bfetch\(\s*(["'])\/(?!\/)([^"']*)\1/gi)
  push('root-relative-new-url', /\bnew\s+URL\(\s*(["'])\/(?!\/)([^"']*)\1/gi)

  // Special-case: allow protocol-relative URLs //example.com
  // Already excluded via (?!\/)

  // srcset contains multiple urls; catch tokens that start with '/'
  push(
    'root-relative-srcset',
    /\bsrcset\s*=\s*(["'])([^"']*)\1/gi,
    (_whole, m) => {
      const raw = String(m?.[2] || '')
      const parts = raw
        .split(',')
        .map((p) => p.trim().split(/\s+/)[0])
        .filter(Boolean)
      return !parts.some((u) => u.startsWith('/') && !u.startsWith('//'))
    }
  )

  if (!forbidRootRelative) {
    // In "any" mode we keep issues as warnings; caller decides strictness.
    return issues
  }

  // In portable mode, treat everything above as errors.
  return issues
}

async function listFilesRecursive(dirPath) {
  const out = []
  const entries = await fs.readdir(dirPath, { withFileTypes: true })
  for (const e of entries) {
    const full = path.join(dirPath, e.name)
    if (e.isDirectory()) out.push(...(await listFilesRecursive(full)))
    else out.push(full)
  }
  return out
}

async function readTextFileSafe(fp) {
  try {
    const buf = await fs.readFile(fp)
    // Heuristic: skip binary files with NULs
    if (buf.includes(0)) return null
    return buf.toString('utf8')
  } catch {
    return null
  }
}

async function auditDirectory(dirPath, mode, allow) {
  const files = await listFilesRecursive(dirPath)
  const candidates = files.filter((fp) => /\.(html|css|js|mjs|json|xml|txt)$/i.test(fp))

  const issues = []
  for (const fp of candidates) {
    const text = await readTextFileSafe(fp)
    if (text == null) continue
    issues.push(
      ...collectIssuesFromText({
        filePath: toPosix(path.relative(dirPath, fp)),
        text,
        mode,
        allow,
      })
    )
  }
  return issues
}

function auditZip(zipPath, mode, allow) {
  const zip = new AdmZip(zipPath)
  const entries = zip.getEntries()
  const issues = []

  for (const e of entries) {
    if (e.isDirectory) continue
    const name = String(e.entryName || '')
    if (!/\.(html|css|js|mjs|json|xml|txt)$/i.test(name)) continue

    let text
    try {
      const buf = e.getData()
      if (buf.includes(0)) continue
      text = buf.toString('utf8')
    } catch {
      continue
    }

    issues.push(...collectIssuesFromText({ filePath: name, text, mode, allow }))
  }

  return issues
}

export async function auditExport({ inputPath, mode = 'portable', strict = false, allow } = {}) {
  const p = String(inputPath || '').trim()
  if (!p) throw new Error('auditExport: inputPath is required')

  const abs = path.resolve(process.cwd(), p)
  const exists = await fs.pathExists(abs)
  if (!exists) throw new Error(`auditExport: not found: ${abs}`)

  const stat = await fs.stat(abs)
  const issues = stat.isDirectory()
    ? await auditDirectory(abs, mode, allow)
    : isZipPath(abs)
      ? auditZip(abs, mode, allow)
      : []

  const title = `\n🔎 Export audit (${mode}${strict ? ', strict' : ''}): ${p}\n`
  console.log(title)

  if (!issues.length) {
    console.log('✅ Не найдено root-relative ссылок и опасных паттернов.')
    return { ok: true, issues: [] }
  }

  const limit = 60
  const shown = issues.slice(0, limit)
  for (const it of shown) {
    console.log(`- ${it.kind}: ${it.file}`)
    console.log(`  ${it.snippet}`)
  }
  if (issues.length > limit) console.log(`… и ещё ${issues.length - limit} совпадений`)

  const ok = !strict
  console.log(ok ? '\n⚠️ Найдены потенциальные проблемы (warn-only).' : '\n❌ Найдены проблемы (strict).')
  return { ok, issues }
}

async function main() {
  const args = process.argv.slice(2)
  const input = args.find((a) => !a.startsWith('--'))
  const mode = (args.find((a) => a.startsWith('--mode=')) || '').split('=')[1] || 'portable'
  const strict = args.includes('--strict')

  if (!input) {
    console.log('Usage: node scripts/audit-export.mjs <path-to-zip-or-dir> [--mode=portable|any] [--strict]')
    process.exit(2)
  }

  const res = await auditExport({ inputPath: input, mode, strict })
  process.exit(res.ok ? 0 : 1)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error('audit-export failed:', e)
    process.exit(1)
  })
}
