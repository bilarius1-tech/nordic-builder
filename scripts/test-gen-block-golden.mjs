#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'

const ROOT = process.cwd()

function kebabSafe(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function nowId() {
  const d = new Date()
  const stamp = [
    d.getUTCFullYear(),
    String(d.getUTCMonth() + 1).padStart(2, '0'),
    String(d.getUTCDate()).padStart(2, '0'),
    String(d.getUTCHours()).padStart(2, '0'),
    String(d.getUTCMinutes()).padStart(2, '0'),
    String(d.getUTCSeconds()).padStart(2, '0'),
  ].join('')
  const rnd = Math.random().toString(36).slice(2, 8)
  return `${stamp}-${rnd}`
}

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

function rmForce(p) {
  try {
    fs.rmSync(p, { recursive: true, force: true })
  } catch {
    // ignore
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

function assertNotMatches(text, regex, ctx) {
  if (regex.test(text)) {
    throw new Error(`${ctx}: найдено запрещённое совпадение: ${regex}`)
  }
}

function assertIncludes(text, needle, ctx) {
  if (!text.includes(needle)) {
    throw new Error(`${ctx}: не найдено ожидаемое: ${needle}`)
  }
}

function runCase({ name, template, elements, expect }) {
  const id = kebabSafe(`tmp-gen-golden-${nowId()}-${name}`)
  const blockDir = path.join(ROOT, 'frontend/src/blocks', id)
  const svgPreview = path.join(ROOT, 'fotos/screenshots', `${id}.svg`)

  const cmd = [
    'node',
    'frontend/scripts/create-block/index.mjs',
    '--non-interactive',
    `--blockId=${id}`,
    `--blockName=${JSON.stringify(`TMP Golden: ${name}`)}`,
    '--category=custom',
    `--template=${template}`,
    `--elements=${elements.join(',')}`,
    '--no-regenRegistry',
  ].join(' ')

  const legacyReList = [
    /\bcontentCard\b/,
    /\bctaCard\b/,
    /\bitemCard\b/,
    /\bitemCta\b/,
    /\bshowCta\b/,
    /\bctaLabel\b/,
    /\bctaLink\b/,
    /\bshowSecondaryCta\b/,
    /\bctaSecondaryLabel\b/,
    /\bctaSecondaryLink\b/,
  ]

  try {
    console.log(`\n[golden] case: ${name}`)
    console.log(`[golden] generating: ${id}`)

    execSync(cmd, { cwd: ROOT, stdio: 'inherit' })

    assert(exists(blockDir), `[golden:${name}] папка блока не создана: ${blockDir}`)

    const editorPath = path.join(blockDir, 'Editor.tsx')
    const schemaPath = path.join(blockDir, 'schema.ts')
    const dataPath = path.join(blockDir, 'data.ts')

    assert(exists(editorPath), `[golden:${name}] не найден Editor.tsx`)
    assert(exists(schemaPath), `[golden:${name}] не найден schema.ts`)
    assert(exists(dataPath), `[golden:${name}] не найден data.ts`)

    const editorSrc = readText(editorPath)
    const schemaSrc = readText(schemaPath)
    const dataSrc = readText(dataPath)

    for (const re of legacyReList) {
      assertNotMatches(editorSrc, re, `[golden:${name}] Editor.tsx`)
      assertNotMatches(schemaSrc, re, `[golden:${name}] schema.ts`)
      assertNotMatches(dataSrc, re, `[golden:${name}] data.ts`)
    }

    // Generator should not use hero-only override key "description" anymore.
    assertNotMatches(editorSrc, /dataNbOverrideKey\s*=\s*['"]description['"]/i, `[golden:${name}] Editor.tsx`)
    assertNotMatches(editorSrc, /data-nb-override-key\s*=\s*['"]description['"]/i, `[golden:${name}] Editor.tsx`)

    // Always expected keys
    assertIncludes(editorSrc, 'data-nb-override-key="panel"', `[golden:${name}] Editor.tsx`)

    if (expect?.body) {
      assertIncludes(editorSrc, 'dataNbOverrideKey="body"', `[golden:${name}] Editor.tsx`)
    }

    if (template === 'hero') {
      assertIncludes(editorSrc, 'dataNbOverrideKey="title"', `[golden:${name}] Editor.tsx`)
      assertIncludes(editorSrc, 'dataNbOverrideKey="subtitle"', `[golden:${name}] Editor.tsx`)
      assertIncludes(editorSrc, 'miniToolbar', `[golden:${name}] Editor.tsx`)
    }

    if (expect?.cta) {
      assertIncludes(schemaSrc, 'showPrimary', `[golden:${name}] schema.ts`)
      assertIncludes(schemaSrc, 'primaryText', `[golden:${name}] schema.ts`)
      assertIncludes(schemaSrc, 'primaryLink', `[golden:${name}] schema.ts`)
      assertIncludes(schemaSrc, 'showSecondary', `[golden:${name}] schema.ts`)
      assertIncludes(schemaSrc, 'secondaryText', `[golden:${name}] schema.ts`)
      assertIncludes(schemaSrc, 'secondaryLink', `[golden:${name}] schema.ts`)

      assertIncludes(dataSrc, 'showPrimary', `[golden:${name}] data.ts`)
      assertIncludes(dataSrc, 'primaryText', `[golden:${name}] data.ts`)
      assertIncludes(dataSrc, 'primaryLink', `[golden:${name}] data.ts`)

      assertIncludes(editorSrc, 'data-nb-override-key="primaryButton"', `[golden:${name}] Editor.tsx`)
      assertIncludes(editorSrc, 'data-nb-override-key="secondaryButton"', `[golden:${name}] Editor.tsx`)
    } else {
      assertNotMatches(editorSrc, /data-nb-override-key\s*=\s*['"]primaryButton['"]/i, `[golden:${name}] Editor.tsx`)
      assertNotMatches(editorSrc, /data-nb-override-key\s*=\s*['"]secondaryButton['"]/i, `[golden:${name}] Editor.tsx`)
      assertNotMatches(schemaSrc, /\bshowPrimary\b/, `[golden:${name}] schema.ts`)
      assertNotMatches(schemaSrc, /\bprimaryText\b/, `[golden:${name}] schema.ts`)
      assertNotMatches(schemaSrc, /\bprimaryLink\b/, `[golden:${name}] schema.ts`)
    }

    if (expect?.items) {
      assertIncludes(schemaSrc, 'type: \'repeater\'', `[golden:${name}] schema.ts`)
      assertIncludes(schemaSrc, 'meta:', `[golden:${name}] schema.ts`)
      assertIncludes(editorSrc, 'data-nb-override-key="itemSurface"', `[golden:${name}] Editor.tsx`)
      assertIncludes(editorSrc, 'data-nb-override-key="itemButton"', `[golden:${name}] Editor.tsx`)
      assertIncludes(editorSrc, 'dataNbOverrideKey="itemMeta"', `[golden:${name}] Editor.tsx`)
    }

    if (expect?.media) {
      assertIncludes(schemaSrc, 'mediaImage', `[golden:${name}] schema.ts`)
      assertIncludes(schemaSrc, 'mediaImageAlt', `[golden:${name}] schema.ts`)
      assertIncludes(editorSrc, 'data-nb-media-path="mediaImage"', `[golden:${name}] Editor.tsx`)
    }

    console.log(`[golden] ✅ case OK: ${name}`)
  } finally {
    rmForce(blockDir)
    rmForce(svgPreview)
  }
}

function main() {
  console.log('[golden] gen:block golden test starting...')

  runCase({
    name: 'no-cta',
    template: 'text',
    elements: ['title', 'subtitle', 'body'],
    expect: { cta: false, items: false, media: false, body: true },
  })

  runCase({
    name: 'hero-cta-media',
    template: 'hero',
    elements: ['title', 'subtitle', 'body', 'media', 'cta'],
    expect: { cta: true, items: false, media: true, body: true },
  })

  runCase({
    name: 'cards-items-no-cta',
    template: 'cards',
    elements: ['title', 'subtitle', 'body', 'items'],
    expect: { cta: false, items: true, media: false, body: true },
  })

  runCase({
    name: 'text-only-body',
    template: 'text',
    elements: ['body'],
    expect: { cta: false, items: false, media: false, body: true },
  })

  runCase({
    name: 'cta-items-media',
    template: 'cards',
    elements: ['title', 'subtitle', 'body', 'items', 'media', 'cta'],
    expect: { cta: true, items: true, media: true, body: true },
  })

  console.log('\n[golden] ✅ all cases OK')
}

main()
