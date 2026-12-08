#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const BLOCKS_DIR = path.join(ROOT, 'frontend', 'src', 'blocks')

const IGNORE_DIRS = new Set([
  '_shared',
  'hero-base-template',
])

function walk(dir) {
  const out = []
  const items = fs.readdirSync(dir, { withFileTypes: true })
  for (const it of items) {
    const p = path.join(dir, it.name)
    if (it.isDirectory()) {
      if (it.name && (it.name.startsWith('.') || IGNORE_DIRS.has(it.name))) continue
      out.push(...walk(p))
    }
    else out.push(p)
  }
  return out
}

function rel(p) {
  return path.relative(ROOT, p).replaceAll('\\', '/')
}

function uniq(arr) {
  return Array.from(new Set(arr))
}

function schemaHasCardSurfacePreset(schemaSrc) {
  const src = String(schemaSrc || '')
  return /\bmakeCardSurfaceSchema\s*\(/.test(src) || /\bcardStyleMode\b/.test(src)
}

function editorUsesCardSurfaces(editorSrc) {
  const src = String(editorSrc || '')
  return (
    /\bnb-(?:surface|card)\b/.test(src) ||
    /--surface-radius\b/.test(src) ||
    /--nb-shadow-(?:scale|alpha|color)\b/.test(src) ||
    /--card-(?:color|opacity|color-rgba)\b/.test(src)
  )
}

function editorAppliesCardSurfacePreset(editorSrc) {
  const src = String(editorSrc || '')
  return /\bcomputeCardSurfaceStyle\s*\(/.test(src) || /\bdata-nb-card-bg\b/.test(src) || /cardSurface\.(?:cssVars|dataNbCardBg)\b/.test(src)
}

function main() {
  if (!fs.existsSync(BLOCKS_DIR)) {
    console.error(`[audit-block-schemas] Missing blocks dir: ${BLOCKS_DIR}`)
    process.exit(1)
  }

  const files = walk(BLOCKS_DIR).filter((p) => p.endsWith(path.sep + 'schema.ts'))

  const argv = process.argv.slice(2)
  const onlyIdx = argv.indexOf('--only')
  const only = onlyIdx !== -1 ? String(argv[onlyIdx + 1] || '').trim() : ''
  const all = argv.includes('--all')
  const maxItemsIdx = argv.indexOf('--max-items')
  const maxItems =
    maxItemsIdx !== -1 && Number.isFinite(Number(argv[maxItemsIdx + 1])) ? Number(argv[maxItemsIdx + 1]) : undefined

  const targetFiles = only
    ? files.filter((p) => {
        const relPath = rel(p)
        return relPath.startsWith(`frontend/src/blocks/${only}/`)
      })
    : files

  if (only && !targetFiles.length) {
    console.error(`[audit-block-schemas] Unknown blockId for --only: ${only}`)
    process.exit(2)
  }

  const report = {
    scanned: targetFiles.length,
    issues: {
      missingSectionSkinSchema: [],
      imageWithoutAlt: [],
      linkLooksLikeText: [],
      manualTextColorOverrides: [],
      missingTypographyDesktopMobile: [],
      missingCardSurfacePreset: [],
      cardSurfacePresetNotApplied: [],
    },
  }

  for (const file of targetFiles) {
    const src = fs.readFileSync(file, 'utf8')
    const fileRel = rel(file)

    const blockDir = path.dirname(file)
    const indexPath = path.join(blockDir, 'index.ts')
    const indexSrc = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : ''
    const isNodeBlock = /\bmakeNodeBlockEditor\b/.test(indexSrc)

    const editorPath = path.join(blockDir, 'Editor.tsx')
    const editorSrc = fs.existsSync(editorPath) ? fs.readFileSync(editorPath, 'utf8') : ''

    const hasSectionSkin = /makeSectionSkinSchema\s*\(/.test(src) || /makeSectionSkinTokensSchema\s*\(/.test(src)

    // 1) sectionSkin schema is our standard baseline.
    // Skip obvious special cases (pure utility schemas) by file naming: they still live under blocks, but are rare.
    if (!isNodeBlock && !hasSectionSkin) {
      report.issues.missingSectionSkinSchema.push(fileRel)
    }

    // 2) images without alt: heuristic for same-level keys.
    // Collect all keys that look like "foo: { type: 'image' ... }"
    // This will also match nested group/fields in some cases, but still useful as a migration hint.
    const imageKeyRe = /\b([A-Za-z0-9_]+)\s*:\s*\{[^{}]*?type\s*:\s*['"]image['"][^{}]*?\}/gms
    const imageKeys = []
    for (const m of src.matchAll(imageKeyRe)) {
      const k = String(m[1] || '').trim()
      if (k) imageKeys.push(k)
    }

    // For each image key, check if there is any ${key}Alt in the same file.
    // This matches our new standard and many existing blocks.
    const missingAlt = []
    for (const k of uniq(imageKeys)) {
      const altKey = `${k}Alt`
      const ok = new RegExp(`\\b${altKey}\\b`).test(src)
      if (!ok) missingAlt.push(k)
    }
    if (missingAlt.length) {
      report.issues.imageWithoutAlt.push({ file: fileRel, keys: missingAlt })
    }

    // 3) link-like fields that are likely plain text fields.
    // Heuristic: keys named like *Link/*Href/*Url but declared as type: text/textarea.
    // NOTE: We intentionally avoid label-based heuristics ("ссылка") because it creates false positives for *LinkText, secondary text, etc.
    const badLinks = []

    const ignoreLinkishKeyRe = /(?:LinkText|LinkLabel|LinkTitle|UrlText|HrefText|videoUrl|embedUrl|indexUrl|serverUrl|apiUrl)$/

    const keyLinkishRe = /\b([A-Za-z0-9_]*(?:Link|Href|Url))\s*:\s*\{[^{}]*?type\s*:\s*['"](text|textarea)['"][^{}]*?\}/gms
    for (const m of src.matchAll(keyLinkishRe)) {
      const key = String(m[1] || '').trim()
      if (!key) continue
      if (ignoreLinkishKeyRe.test(key)) continue
      badLinks.push(key)
    }

    if (badLinks.length) {
      report.issues.linkLooksLikeText.push({ file: fileRel, keys: uniq(badLinks) })
    }

    // 4) manual text color overrides outside makeSectionSkinSchema.
    // If schema defines useCustomTextColors/textColor/mutedTextColor itself AND doesn't spread makeSectionSkinSchema (rare but exists), flag.
    const hasManualOverrides = /\buseCustomTextColors\b/.test(src) && /\btextColor\b/.test(src) && /\bmutedTextColor\b/.test(src)
    if (hasManualOverrides && !/\.\.\.makeSectionSkinSchema\s*\(/.test(src)) {
      report.issues.manualTextColorOverrides.push(fileRel)
    }

    // 5) typography desktop/mobile contract.
    // Heuristic: if schema has a top-level title field (text/textarea/richtext), we expect typography controls.
    // This will over-report in some cases, but it's useful to drive migration across the whole library.
    const hasTitleField = /\btitle\s*:\s*\{[^{}]*?type\s*:\s*['"](?:text|textarea|richtext)['"][^{}]*?\}/gms.test(src)
    const hasTypographyGroup = /\btypography\s*:\s*\{[\s\S]*?type\s*:\s*['"]group['"][\s\S]*?titleDesktopPx[\s\S]*?titleMobilePx[\s\S]*?\}/gms.test(src)
    const hasTypographyPreset = /makeTypographyDesktopMobileSchema\s*\(/.test(src)
    if (hasTitleField && !hasTypographyGroup && !hasTypographyPreset) {
      report.issues.missingTypographyDesktopMobile.push(fileRel)
    }

    // 6) card/surface preset presence vs usage.
    // Goal: catch "есть nb-surface, а настроек нет" and "preset есть, но не применяется".
    // We intentionally keep it heuristic to avoid requiring explicit metadata.
    const usesSurfaces = editorUsesCardSurfaces(editorSrc)
    const hasCardPreset = schemaHasCardSurfacePreset(src)
    const appliesPreset = editorAppliesCardSurfacePreset(editorSrc)

    if (usesSurfaces && !hasCardPreset) {
      report.issues.missingCardSurfacePreset.push(fileRel)
    }
    if (hasCardPreset && editorSrc && !appliesPreset) {
      report.issues.cardSurfacePresetNotApplied.push(fileRel)
    }
  }

  // Print summary
  const fmtCount = (x) => (Array.isArray(x) ? x.length : 0)

  console.log('--- audit-block-schemas ---')
  console.log(`Scanned: ${report.scanned} schema.ts files`)
  console.log(`Missing makeSectionSkinSchema(): ${fmtCount(report.issues.missingSectionSkinSchema)}`)
  console.log(`Images without *Alt: ${fmtCount(report.issues.imageWithoutAlt)}`)
  console.log(`Link fields typed as text: ${fmtCount(report.issues.linkLooksLikeText)}`)
  console.log(`Manual text color overrides (non-standard): ${fmtCount(report.issues.manualTextColorOverrides)}`)
  console.log(`Missing typography (desktop/mobile): ${fmtCount(report.issues.missingTypographyDesktopMobile)}`)
  console.log(`Missing card surface preset: ${fmtCount(report.issues.missingCardSurfacePreset)}`)
  console.log(`Card surface preset not applied in Editor: ${fmtCount(report.issues.cardSurfacePresetNotApplied)}`)

  // Print details (trim to keep output readable)
  const MAX_ITEMS = all ? Number.POSITIVE_INFINITY : maxItems ?? 40

  function printList(title, items) {
    if (!items.length) return
    console.log('')
    console.log(title)
    for (const item of items.slice(0, MAX_ITEMS)) {
      console.log(typeof item === 'string' ? `- ${item}` : `- ${item.file}: ${item.keys.join(', ')}`)
    }
    if (items.length > MAX_ITEMS) console.log(`... +${items.length - MAX_ITEMS} more`)
  }

  printList('Missing makeSectionSkinSchema()', report.issues.missingSectionSkinSchema)
  printList('Images without *Alt', report.issues.imageWithoutAlt)
  printList('Link fields typed as text', report.issues.linkLooksLikeText)
  printList('Manual text color overrides (non-standard)', report.issues.manualTextColorOverrides)
  printList('Missing typography (desktop/mobile)', report.issues.missingTypographyDesktopMobile)
  printList('Missing card surface preset (nb-surface/nb-card used)', report.issues.missingCardSurfacePreset)
  printList('Card surface preset not applied in Editor', report.issues.cardSurfacePresetNotApplied)

  // Exit non-zero if running in CI mode
  const ci = process.argv.includes('--ci')
  if (ci) {
    const totalIssues =
      report.issues.missingSectionSkinSchema.length +
      report.issues.imageWithoutAlt.length +
      report.issues.linkLooksLikeText.length +
      report.issues.manualTextColorOverrides.length +
      report.issues.missingTypographyDesktopMobile.length +
      report.issues.missingCardSurfacePreset.length +
      report.issues.cardSurfacePresetNotApplied.length
    if (totalIssues > 0) process.exit(2)
  }
}

main()
