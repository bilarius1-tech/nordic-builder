import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT = path.resolve(__dirname, '..')

const DEFAULT_IN = path.join(ROOT, 'admin-data', 'admin-state.json')

function parseArgs(argv) {
  const out = { inFile: DEFAULT_IN, dryRun: false, publish: false }
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--dry-run') out.dryRun = true
    else if (a === '--publish') out.publish = true
    else if (a === '--in' && argv[i + 1]) {
      out.inFile = path.resolve(process.cwd(), argv[i + 1])
      i++
    }
  }
  return out
}

function isPlainObject(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v) && (v.constructor === Object || v.constructor == null)
}

function isLegacyHrefTargetObject(v) {
  if (!isPlainObject(v)) return false
  if (typeof v.kind === 'string') return false
  if (typeof v.href !== 'string') return false
  if (v.target !== undefined && v.target !== '_self' && v.target !== '_blank') return false
  const keys = Object.keys(v)
  return keys.length > 0 && keys.every((k) => k === 'href' || k === 'target')
}

function normalizeInternalHref(href) {
  const raw = String(href || '').trim()
  if (!raw) return ''
  if (raw === '/index' || raw === 'index') return '/'
  return raw.startsWith('/') ? raw : `/${raw}`
}

function isLikelyEmail(raw) {
  return raw.includes('@') && !raw.includes('/')
}

function normalizePhone(raw) {
  return String(raw || '').replace(/[^\d+]/g, '')
}

function coerceLinkValue(value) {
  const raw = String(value || '').trim()
  if (!raw) return { kind: 'none' }

  if (/^\s*(?:javascript|vbscript|file):/i.test(raw)) return { kind: 'none' }

  if (/^#nb-popup:/i.test(raw)) return { kind: 'popup', href: raw, target: '_self' }
  if (raw.startsWith('#')) return { kind: 'scroll', href: raw, target: '_self' }
  if (raw.startsWith('nb-asset://')) return { kind: 'file', href: raw, target: '_blank' }

  if (/^mailto:/i.test(raw)) return { kind: 'email', href: raw, target: '_self' }
  if (/^tel:/i.test(raw)) return { kind: 'phone', href: raw, target: '_self' }
  if (/^https?:\/\//i.test(raw)) return { kind: 'external', href: raw, target: '_blank' }

  if (isLikelyEmail(raw)) return { kind: 'email', href: `mailto:${raw}`, target: '_self' }

  if (/^[+]?\d[\d\s()-]{6,}$/.test(raw)) {
    const digits = normalizePhone(raw)
    return { kind: 'phone', href: digits ? `tel:${digits}` : 'tel:', target: '_self' }
  }

  return { kind: 'internal', href: normalizeInternalHref(raw), target: '_self' }
}

function migrateAny(value, stats) {
  if (Array.isArray(value)) {
    let changed = false
    const next = value.map((item) => {
      const migrated = migrateAny(item, stats)
      if (migrated !== item) changed = true
      return migrated
    })
    return changed ? next : value
  }

  if (isLegacyHrefTargetObject(value)) {
    const base = coerceLinkValue(value.href)
    stats.converted++
    return {
      kind: base.kind,
      href: base.href,
      target: value.target ?? base.target,
    }
  }

  if (isPlainObject(value)) {
    let changed = false
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      const migrated = migrateAny(v, stats)
      out[k] = migrated
      if (migrated !== v) changed = true
    }
    return changed ? out : value
  }

  return value
}

async function writeIfExists(filePath, jsonText) {
  try {
    const st = await fs.stat(path.dirname(filePath))
    if (!st.isDirectory()) return false
  } catch {
    return false
  }

  await fs.writeFile(filePath, jsonText, 'utf8')
  return true
}

async function main() {
  const args = parseArgs(process.argv)

  const raw = await fs.readFile(args.inFile, 'utf8')
  const parsed = JSON.parse(raw)

  const stats = { converted: 0 }
  const migrated = migrateAny(parsed, stats)

  if (stats.converted === 0) {
    console.log('[migrate-admin-state-links] No legacy links found.')
    return
  }

  const jsonText = JSON.stringify(migrated, null, 2) + '\n'

  if (args.dryRun) {
    console.log(`[migrate-admin-state-links] Would convert ${stats.converted} legacy link objects. (--dry-run)`)
    return
  }

  const backup = `${args.inFile}.bak-${new Date().toISOString().replace(/[:.]/g, '-')}`
  await fs.writeFile(backup, raw, 'utf8')
  await fs.writeFile(args.inFile, jsonText, 'utf8')

  console.log(`[migrate-admin-state-links] Converted ${stats.converted} legacy link objects.`)
  console.log(`[migrate-admin-state-links] Backup: ${path.relative(ROOT, backup)}`)
  console.log(`[migrate-admin-state-links] Updated: ${path.relative(ROOT, args.inFile)}`)

  if (args.publish) {
    const targets = [
      path.join(ROOT, 'dist', 'assets', 'nb-admin-state.json'),
      path.join(ROOT, 'assets', 'nb-admin-state.json'),
      path.join(ROOT, 'fotos', 'assets', 'nb-admin-state.json'),
    ]

    let published = 0
    for (const t of targets) {
      try {
        const ok = await writeIfExists(t, jsonText)
        if (ok) published++
      } catch {
        // ignore
      }
    }

    console.log(`[migrate-admin-state-links] Published copies updated: ${published}/${targets.length}`)
  }
}

main().catch((e) => {
  console.error('[migrate-admin-state-links] Failed:', e)
  process.exitCode = 1
})
