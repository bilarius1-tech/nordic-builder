#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { execSync } from 'node:child_process'

import { auditExport } from './audit-export.mjs'

const ROOT = process.cwd()

function exists(p) {
  try {
    fs.accessSync(p)
    return true
  } catch {
    return false
  }
}

function rmForce(p) {
  try {
    fs.rmSync(p, { recursive: true, force: true })
  } catch {
    // ignore
  }
}

function run(cmd) {
  execSync(cmd, { cwd: ROOT, stdio: 'inherit' })
}

function createAllowlistPredicate() {
  const allowedRootRelativeFetchPrefixes = [
    '__auth_api.php',
    '__admin_api.php',
    '__forms_api.php',
    '__telegram_webhook.php',
  ]

  const allowedRootRelativeHrefPrefixes = [
    'favicon',
    'apple-touch-icon',
    'android-chrome',
    'site.webmanifest',
    'safari-pinned-tab.svg',
  ]

  const allowedRootRelativeSrcExact = new Set(['scripts/export-runtime/site.js', 'export-runtime/site.js'])

  const extractPathFromAttr = (attr, match) => {
    const rx = new RegExp(`\\b${attr}\\s*=\\s*(["'])\\/(?!\\/)([^"']*)\\1`, 'i')
    const m = String(match || '').match(rx)
    return m ? String(m[2] || '') : null
  }

  const extractPathFromFetch = (match) => {
    const m = String(match || '').match(/\bfetch\(\s*(["'])\/(?!\/)([^"']*)\1/i)
    return m ? String(m[2] || '') : null
  }

  const extractPathFromNewUrl = (match) => {
    const m = String(match || '').match(/\bnew\s+URL\(\s*(["'])\/(?!\/)([^"']*)\1/i)
    return m ? String(m[2] || '') : null
  }

  return (issue) => {
    if (!issue || typeof issue !== 'object') return false

    if (issue.kind === 'root-relative-fetch') {
      const p = extractPathFromFetch(issue.match)
      if (!p) return false
      const base = p.split('?')[0]
      return allowedRootRelativeFetchPrefixes.includes(base)
    }

    if (issue.kind === 'root-relative-href') {
      const p = extractPathFromAttr('href', issue.match)
      if (!p) return false
      return allowedRootRelativeHrefPrefixes.some((prefix) => p.toLowerCase().startsWith(prefix))
    }

    if (issue.kind === 'root-relative-src') {
      const p = extractPathFromAttr('src', issue.match)
      if (!p) return false
      if (p === '...') return true
      return allowedRootRelativeSrcExact.has(p)
    }

    if (issue.kind === 'root-relative-new-url') {
      const p = extractPathFromNewUrl(issue.match)
      if (p == null) return false
      return p === ''
    }

    return false
  }
}

async function main() {
  const distDir = path.join(ROOT, 'dist')
  if (!exists(distDir)) {
    console.error('[smoke-export] dist/ не найден. Сначала выполните `npm run build` или `npm run build:check`.')
    process.exit(1)
  }

  const keep = process.argv.includes('--keep')
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nb-export-smoke-'))

  const zipPortable = path.join(tmp, 'site-portable.zip')
  const zipAny = path.join(tmp, 'site-any.zip')

  try {
    console.log('\n[smoke-export] export portable zip')
    run(`node scripts/export-site.mjs --out ${JSON.stringify(zipPortable)}`)

    console.log('\n[smoke-export] portable + strict audit (with allowlist)')
    const allow = createAllowlistPredicate()
    const resPortable = await auditExport({ inputPath: zipPortable, mode: 'portable', strict: true, allow })
    if (!resPortable.ok) process.exit(1)

    console.log('\n[smoke-export] export any-mode zip')
    run(`node scripts/export-site.mjs --out ${JSON.stringify(zipAny)}`)

    console.log('\n[smoke-export] any-mode audit (warn-only)')
    await auditExport({ inputPath: zipAny, mode: 'any', strict: false })

    console.log('\n[smoke-export] ✅ OK')
  } finally {
    if (!keep) rmForce(tmp)
    else console.log(`[smoke-export] kept artifacts in: ${tmp}`)
  }
}

main().catch((e) => {
  console.error('[smoke-export] failed:', e)
  process.exit(1)
})
