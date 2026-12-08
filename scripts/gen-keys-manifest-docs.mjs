#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const ROOT = process.cwd()

const MANIFEST_PATH = path.join(ROOT, 'scripts/keys-manifest.v1.json')
const CANONICAL_OVERRIDE_KEYS_PATH_DEFAULT = path.join(ROOT, 'scripts/canonical-override-keys.json')

function readJson(p) {
  const raw = fs.readFileSync(p, 'utf8')
  return JSON.parse(raw)
}

function isNonEmptyString(x) {
  return typeof x === 'string' && x.trim().length > 0
}

function resolveMaybeRel(p, fallbackAbs) {
  if (isNonEmptyString(p)) {
    return path.isAbsolute(p) ? p : path.join(ROOT, p)
  }
  return fallbackAbs
}

function normalizeStringArray(arr) {
  if (!Array.isArray(arr)) return []
  return arr.map((x) => String(x || '').trim()).filter(Boolean)
}

function mdEscapeInline(s) {
  return String(s || '').replaceAll('`', '\\`')
}

function mdList(items) {
  if (!items.length) return '- (пусто)\n'
  return items.map((x) => `- \`${mdEscapeInline(x)}\``).join('\n') + '\n'
}

function mdTableRows(pairs) {
  if (!pairs.length) return '| (пусто) | (пусто) |\n'
  return pairs
    .map(([a, b]) => `| \`${mdEscapeInline(a)}\` | ${b ? `\`${mdEscapeInline(b)}\`` : ''} |`)
    .join('\n')
}

function renderDoc({ keysManifest, overrideKeysCfg, outRelPath }) {
  const schema = keysManifest?.schema && typeof keysManifest.schema === 'object' ? keysManifest.schema : {}
  const overrides = keysManifest?.overrides && typeof keysManifest.overrides === 'object' ? keysManifest.overrides : {}

  const allowedTabs = normalizeStringArray(schema.allowedTabs)
  const allowedSections = normalizeStringArray(schema.allowedSections)
  const reservedTopLevelKeys = normalizeStringArray(schema.reservedTopLevelKeys)

  const canonicalKeys = normalizeStringArray(overrideKeysCfg?.canonicalKeys)
  const legacyAliases = overrideKeysCfg?.legacyAliases && typeof overrideKeysCfg.legacyAliases === 'object' ? overrideKeysCfg.legacyAliases : {}
  const discouragedKeys =
    overrideKeysCfg?.discouragedKeys && typeof overrideKeysCfg.discouragedKeys === 'object' ? overrideKeysCfg.discouragedKeys : {}

  const legacyAliasRows = Object.entries(legacyAliases)
    .map(([from, v]) => {
      const to = v && typeof v === 'object' ? String(v.to || '').trim() : ''
      return [from, to]
    })
    .filter(([from, to]) => from && to)
    .sort((a, b) => a[0].localeCompare(b[0]))

  const discouragedRows = Object.entries(discouragedKeys)
    .map(([k, reason]) => [k, String(reason || '').trim()])
    .filter(([k]) => k)
    .sort((a, b) => a[0].localeCompare(b[0]))

  const lines = []

  lines.push('# Keys Manifest v1')
  lines.push('')
  lines.push('Этот документ **автогенерируется** из манифеста ключей и используется как единая справка про ключевые контракты:')
  lines.push('- допустимые `tab/section` в schema')
  lines.push('- зарезервированные top-level ключи schema')
  lines.push('- канонические `override keys` (on-canvas overrides)')
  lines.push('')
  lines.push('Источники правды:')
  lines.push(`- \`scripts/keys-manifest.v1.json\``)
  lines.push(`- \`${path.relative(ROOT, resolveMaybeRel(overrides.canonicalOverrideKeysConfigPath, CANONICAL_OVERRIDE_KEYS_PATH_DEFAULT)).replaceAll('\\\\', '/')}\``)
  lines.push('')
  lines.push('Как обновить:')
  lines.push(`- \`npm run gen:keys-manifest-docs\``)
  lines.push('')

  lines.push('## Schema')
  lines.push('')
  lines.push('### Allowed tabs')
  lines.push('')
  lines.push(mdList(allowedTabs).trimEnd())
  lines.push('')
  lines.push('### Allowed sections')
  lines.push('')
  lines.push(mdList(allowedSections).trimEnd())
  lines.push('')
  lines.push('### Reserved top-level schema keys')
  lines.push('')
  lines.push(mdList(reservedTopLevelKeys).trimEnd())
  lines.push('')

  lines.push('## Overrides (canonical override keys)')
  lines.push('')
  lines.push('### Canonical keys')
  lines.push('')
  lines.push(mdList(canonicalKeys).trimEnd())
  lines.push('')

  lines.push('### Legacy aliases')
  lines.push('')
  lines.push('| alias | to |')
  lines.push('|---|---|')
  lines.push(mdTableRows(legacyAliasRows))
  lines.push('')

  lines.push('### Discouraged keys')
  lines.push('')
  lines.push('| key | reason |')
  lines.push('|---|---|')
  lines.push(
    discouragedRows.length
      ? discouragedRows.map(([k, reason]) => `| \`${mdEscapeInline(k)}\` | ${reason ? mdEscapeInline(reason) : ''} |`).join('\n')
      : '| (пусто) | (пусто) |'
  )
  lines.push('')

  lines.push('---')
  lines.push('')
  lines.push(`Generated: ${new Date().toISOString()}`)
  lines.push(`Output: \`${mdEscapeInline(outRelPath)}\``)
  lines.push('')

  return lines.join('\n')
}

function main() {
  const keysManifest = readJson(MANIFEST_PATH)

  const outRel =
    keysManifest?.docs && typeof keysManifest.docs === 'object' && isNonEmptyString(keysManifest.docs.generatedDocPath)
      ? String(keysManifest.docs.generatedDocPath).trim()
      : 'docs/specs/KEYS_MANIFEST_V1.md'

  const outAbs = path.join(ROOT, outRel)

  const canonicalOverrideKeysAbs = resolveMaybeRel(
    keysManifest?.overrides?.canonicalOverrideKeysConfigPath,
    CANONICAL_OVERRIDE_KEYS_PATH_DEFAULT
  )

  const overrideKeysCfg = readJson(canonicalOverrideKeysAbs)

  const next = renderDoc({ keysManifest, overrideKeysCfg, outRelPath: outRel })

  fs.mkdirSync(path.dirname(outAbs), { recursive: true })
  fs.writeFileSync(outAbs, next, 'utf8')

  console.log(`[gen-keys-manifest-docs] Wrote ${outRel}`)
}

main()
