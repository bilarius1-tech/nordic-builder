#!/usr/bin/env node

import fs from 'fs'
import path from 'path'
import process from 'process'
import chalk from 'chalk'
import * as ts from 'typescript'

const ROOT = process.cwd()

const KEYS_MANIFEST_PATH = path.join(ROOT, 'scripts/keys-manifest.v1.json')

let CANONICAL_OVERRIDE_KEYS_CONFIG_PATH = path.join(ROOT, 'scripts/canonical-override-keys.json')
let NEW_BLOCK_CHECKLIST_STATUS_PATH = path.join(ROOT, 'docs/checklists/NEW_BLOCK_CHECKLIST_STATUS.json')

let CANONICAL_SCHEMA_SECTION_KEYS = new Set(['background', 'content', 'media', 'links', 'other'])

// Reserved schema keys that must not be used as top-level field keys in schema.ts.
// These keys either collide with common internal conventions or create confusing/ambiguous APIs.
let RESERVED_TOP_LEVEL_SCHEMA_KEYS = new Set(['id', 'type', 'style', 'className'])

function readText(p) {
  return fs.readFileSync(p, 'utf8')
}

function createReadTextCached() {
  /** @type {Map<string, string>} */
  const cache = new Map()
  return {
    read(p) {
      if (cache.has(p)) return cache.get(p)
      const v = fs.readFileSync(p, 'utf8')
      cache.set(p, v)
      return v
    },
    invalidate(p) {
      cache.delete(p)
    },
  }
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
  const res = {
    strict: false,
    only: null,
    fix: false,
    ci: false,
    failOnWarn: false,
    maxWarnings: null,
    guardrailsStrict: false,
    progress: true,
    progressEvery: 25,
  }

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--strict') res.strict = true
    else if (a === '--guardrails-strict') res.guardrailsStrict = true
    else if (a === '--ci') {
      res.ci = true
      res.strict = true
    }
    else if (a === '--fix') res.fix = true
    else if (a === '--fail-on-warn') res.failOnWarn = true
    else if (a === '--max-warnings') {
      const raw = String(argv[i + 1] || '').trim()
      const n = Number(raw)
      res.maxWarnings = Number.isFinite(n) ? n : null
      i++
    }
    else if (a === '--only') {
      res.only = String(argv[i + 1] || '').trim() || null
      i++
    }
    else if (a === '--no-progress') res.progress = false
    else if (a === '--progress-every') {
      const raw = String(argv[i + 1] || '').trim()
      const n = Number(raw)
      res.progressEvery = Number.isFinite(n) && n > 0 ? Math.floor(n) : res.progressEvery
      i++
    }
  }

  return res
}

function readJsonSafe(p) {
  try {
    const raw = readText(p)
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function resolveManifestPathMaybeRel(p, fallbackRel) {
  const raw = typeof p === 'string' ? p.trim() : ''
  const use = raw || fallbackRel
  if (!use) return null
  return path.isAbsolute(use) ? use : path.join(ROOT, use)
}

function loadKeysManifest() {
  const defaults = {
    schema: {
      allowedTabs: ['content', 'layout'],
      allowedSections: ['background', 'content', 'media', 'links', 'other'],
      reservedTopLevelKeys: ['id', 'type', 'style', 'className'],
    },
    overrides: {
      canonicalOverrideKeysConfigPath: 'scripts/canonical-override-keys.json',
    },
    checklists: {
      newBlockChecklistStatusPath: 'docs/checklists/NEW_BLOCK_CHECKLIST_STATUS.json',
    },
  }

  const raw = exists(KEYS_MANIFEST_PATH) ? readJsonSafe(KEYS_MANIFEST_PATH) : null
  if (!raw || typeof raw !== 'object') return defaults

  const schema = raw.schema && typeof raw.schema === 'object' ? raw.schema : {}
  const overrides = raw.overrides && typeof raw.overrides === 'object' ? raw.overrides : {}
  const checklists = raw.checklists && typeof raw.checklists === 'object' ? raw.checklists : {}

  return {
    schema: {
      allowedTabs: Array.isArray(schema.allowedTabs) ? schema.allowedTabs : defaults.schema.allowedTabs,
      allowedSections: Array.isArray(schema.allowedSections) ? schema.allowedSections : defaults.schema.allowedSections,
      reservedTopLevelKeys: Array.isArray(schema.reservedTopLevelKeys)
        ? schema.reservedTopLevelKeys
        : defaults.schema.reservedTopLevelKeys,
    },
    overrides: {
      canonicalOverrideKeysConfigPath:
        typeof overrides.canonicalOverrideKeysConfigPath === 'string'
          ? overrides.canonicalOverrideKeysConfigPath
          : defaults.overrides.canonicalOverrideKeysConfigPath,
    },
    checklists: {
      newBlockChecklistStatusPath:
        typeof checklists.newBlockChecklistStatusPath === 'string'
          ? checklists.newBlockChecklistStatusPath
          : defaults.checklists.newBlockChecklistStatusPath,
    },
  }
}

// Apply keys-manifest overrides (if present).
{
  const km = loadKeysManifest()

  const sections = (km.schema.allowedSections || []).map((x) => String(x || '').trim()).filter(Boolean)
  if (sections.length) CANONICAL_SCHEMA_SECTION_KEYS = new Set(sections)

  const reserved = (km.schema.reservedTopLevelKeys || []).map((x) => String(x || '').trim()).filter(Boolean)
  if (reserved.length) RESERVED_TOP_LEVEL_SCHEMA_KEYS = new Set(reserved)

  const overrideKeysCfgAbs = resolveManifestPathMaybeRel(
    km.overrides.canonicalOverrideKeysConfigPath,
    'scripts/canonical-override-keys.json'
  )
  if (overrideKeysCfgAbs) CANONICAL_OVERRIDE_KEYS_CONFIG_PATH = overrideKeysCfgAbs

  const checklistAbs = resolveManifestPathMaybeRel(
    km.checklists.newBlockChecklistStatusPath,
    'docs/checklists/NEW_BLOCK_CHECKLIST_STATUS.json'
  )
  if (checklistAbs) NEW_BLOCK_CHECKLIST_STATUS_PATH = checklistAbs
}

function loadCanonicalOverrideKeysConfig() {
  if (!exists(CANONICAL_OVERRIDE_KEYS_CONFIG_PATH)) return null
  const cfg = readJsonSafe(CANONICAL_OVERRIDE_KEYS_CONFIG_PATH)
  if (!cfg || typeof cfg !== 'object') return null
  return cfg
}

function loadNewBlockChecklistCompletedSet() {
  const raw = readJsonSafe(NEW_BLOCK_CHECKLIST_STATUS_PATH)
  if (!raw || typeof raw !== 'object') return new Set()

  const list = Array.isArray(raw.completedBlockIds) ? raw.completedBlockIds : []
  const out = new Set()
  for (const id of list) {
    const blockId = String(id || '').trim()
    if (blockId) out.add(blockId)
  }
  return out
}

function isSchemaTypedAsBlockSchema(src) {
  return (
    /\bBlockSchema\b/.test(src) &&
    (/\bexport\s+const\s+\w+\s*:\s*BlockSchema\s*=/.test(src) || /\bconst\s+\w+\s*:\s*BlockSchema\s*=/.test(src))
  )
}

function schemaFileDefinesObjectLiteral(schemaSrc) {
  // Если schema.ts просто реэкспортит/алиасит общую схему, не заставляем типизировать локальный файл.
  return /=\s*\{/.test(schemaSrc)
}

function ensureBlockSchemaImport(src) {
  if (/import\s+\{\s*BlockSchema\s*\}\s+from\s+['"]@\/types['"];?/.test(src)) return src

  const importLine = "import { BlockSchema } from '@/types'\n"
  const importRe = /^(import[^\n]*\n)+/m
  const m = src.match(importRe)
  if (m && m.index === 0) {
    return src.replace(importRe, (block) => `${block}${importLine}`)
  }

  return `${importLine}\n${src}`
}

function extractTailwindClassHits(src, regex) {
  const hits = []
  if (!src) return hits
  let m
  while ((m = regex.exec(src))) {
    hits.push(m[0])
  }
  return hits
}

function findDisallowedShadows(src) {
  if (!src) return []
  const hits = new Set()

  // Common Tailwind shadows + arbitrary shadows.
  for (const h of extractTailwindClassHits(src, /\bshadow-(?:sm|md|lg|xl|2xl|inner|none)\b/g)) hits.add(h)
  for (const h of extractTailwindClassHits(src, /\bshadow-\[[^\]]+\]\b/g)) hits.add(h)
  for (const h of extractTailwindClassHits(src, /\bdrop-shadow-(?:sm|md|lg|xl|2xl|none)\b/g)) hits.add(h)
  for (const h of extractTailwindClassHits(src, /\bdrop-shadow-\[[^\]]+\]\b/g)) hits.add(h)

  // Allow our design-system shadows.
  hits.delete('shadow-nordic')
  hits.delete('shadow-nordic-lg')

  return Array.from(hits)
}

function findDisallowedRounded(src) {
  if (!src) return []
  const hits = new Set()
  for (const h of extractTailwindClassHits(src, /\brounded(?:-[a-z0-9]+)?\b/g)) hits.add(h)
  for (const h of extractTailwindClassHits(src, /\brounded-\[[^\]]+\]\b/g)) hits.add(h)

  // We want new blocks to rely on nb-surface/nb-card/nb-media for rounding.
  // Still allow utility rounding on purely decorative tiny elements by keeping this as a warning by default.
  return Array.from(hits)
}

function editorHasAnchors(src) {
  return /<a\b/i.test(String(src || ''))
}

function editorUsesStopNavInEditor(src) {
  return /\bstopNavInEditor\b/.test(String(src || ''))
}

function editorHasTargetBlank(src) {
  const s = String(src || '')
  // Covers: target="_blank" and target={..."_blank"...}
  if (/\btarget\s*=\s*['"]_blank['"]/i.test(s)) return true
  if (/\btarget\s*=\s*\{[^}]*['_"]_blank['_"][^}]*\}/i.test(s)) return true
  return false
}

function editorHasRelAttribute(src) {
  return /\brel\s*=/.test(String(src || ''))
}

function editorMentionsSchemaKey(src, key) {
  const s = String(src || '')
  const k = String(key || '').trim()
  if (!k) return false

  const kRe = escapeRegExp(k)

  // Common patterns in blocks
  // - d.key (data)
  // - data.key / data?.key
  // - elements['key'] (element overrides)
  // - data-nb-override-key / dataNbOverrideKey
  const patterns = [
    new RegExp(`\\bd\\s*\\.\\s*${kRe}\\b`),
    new RegExp(`\\bd\\s*\\?\\.\\s*${kRe}\\b`),
    new RegExp(`\\bd\\s*\\[\\s*['\"]${kRe}['\"]\\s*\\]`),
    new RegExp(`\\bdata\\s*\\?\\.\\s*${kRe}\\b`),
    new RegExp(`\\bdata\\s*\\.\\s*${kRe}\\b`),
    new RegExp(`\\bdata\\s*\\[\\s*['\"]${kRe}['\"]\\s*\\]`),
    new RegExp(`\\belements\\s*\\[\\s*['\"]${kRe}['\"]\\s*\\]`),
    new RegExp(`\\bdata-nb-override-key\\s*=\\s*['\"]${kRe}['\"]`),
    new RegExp(`\\bdataNbOverrideKey\\s*=\\s*['\"]${kRe}['\"]`),

    // Destructuring patterns (best-effort, keeps false positives low)
    new RegExp(`\\{[\\s\\S]{0,600}\\b${kRe}\\b[\\s\\S]{0,600}\\}\\s*=\\s*(?:d|data)\\b`),
  ]

  return patterns.some((re) => re.test(s))
}

function extractSectionLiteralsFromSchema(schemaSrc) {
  const vals = []
  const re = /\bsection\s*:\s*['"]([A-Za-z0-9_-]+)['"]/g
  let m
  while ((m = re.exec(schemaSrc))) {
    const v = String(m[1] || '').trim()
    if (v) vals.push(v)
  }
  return vals
}

function getObjectLiteralPropString(obj, propName) {
  for (const p of obj.properties || []) {
    if (!ts.isPropertyAssignment(p)) continue
    const name = p.name
    const key = ts.isIdentifier(name) ? name.text : ts.isStringLiteral(name) ? name.text : null
    if (key !== propName) continue
    const init = p.initializer
    if (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) return init.text
  }
  return null
}

function getObjectLiteralPropNumber(obj, propName) {
  for (const p of obj.properties || []) {
    if (!ts.isPropertyAssignment(p)) continue
    const name = p.name
    const key = ts.isIdentifier(name) ? name.text : ts.isStringLiteral(name) ? name.text : null
    if (key !== propName) continue
    const init = p.initializer
    if (ts.isNumericLiteral(init)) return Number(init.text)
    if (ts.isPrefixUnaryExpression(init) && init.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(init.operand)) {
      return -Number(init.operand.text)
    }
  }
  return null
}

function parseTopLevelSchemaFieldsFromSource(schemaSrc) {
  const src = String(schemaSrc || '')
  const sf = ts.createSourceFile('schema.ts', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)

  /** @type {ts.ObjectLiteralExpression | null} */
  let schemaObj = null

  function isSchemaVarName(name) {
    return typeof name === 'string' && (name === 'schema' || /Schema$/.test(name))
  }

  function visit(node) {
    if (schemaObj) return
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isObjectLiteralExpression(node.initializer)) {
      const varName = ts.isIdentifier(node.name) ? node.name.text : null
      const hasBlockSchemaType = node.type && /\bBlockSchema\b/.test(node.type.getText(sf))
      if (hasBlockSchemaType || isSchemaVarName(varName)) {
        schemaObj = node.initializer
        return
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sf)
  if (!schemaObj) return []

  const fields = []
  for (const prop of schemaObj.properties) {
    if (!ts.isPropertyAssignment(prop)) continue
    const name = prop.name
    const key = ts.isIdentifier(name) ? name.text : ts.isStringLiteral(name) ? name.text : null
    if (!key) continue
    if (!ts.isObjectLiteralExpression(prop.initializer)) continue

    const obj = prop.initializer
    const typeLiteral = getObjectLiteralPropString(obj, 'type')
    if (!typeLiteral) continue

    fields.push({
      key,
      type: typeLiteral,
      section: getObjectLiteralPropString(obj, 'section'),
      order: getObjectLiteralPropNumber(obj, 'order'),
      defaultValue: getObjectLiteralPropString(obj, 'default'),
    })
  }

  return fields
}

function analyzeEditableTextJsx(src) {
  const s = String(src || '')
  if (!s) return { count: 0, missingMiniToolbar: 0, missingOverrideKey: 0, missingCommitHandler: 0, headingRoleCount: 0 }

  const sf = ts.createSourceFile('Editor.tsx', s, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

  let count = 0
  let missingMiniToolbar = 0
  let missingOverrideKey = 0
  let missingCommitHandler = 0
  let headingRoleCount = 0

  function getJsxTagName(tagNameNode) {
    if (!tagNameNode) return null
    if (ts.isIdentifier(tagNameNode)) return tagNameNode.text
    // Covers: Foo.Bar (rare for components we care about)
    if (ts.isPropertyAccessExpression(tagNameNode) && ts.isIdentifier(tagNameNode.name)) return tagNameNode.name.text
    return null
  }

  function collectAttrs(openingLike) {
    const attrs = {
      hasSpread: false,
      hasEnabled: false,
      enabledIsFalseLiteral: false,
      hasMiniToolbar: false,
      hasOverrideKey: false,
      hasOnCommit: false,
      hasOnCommitHtml: false,
    }

    const props = openingLike.attributes?.properties || []
    for (const p of props) {
      if (ts.isJsxSpreadAttribute(p)) {
        attrs.hasSpread = true
        continue
      }
      if (!ts.isJsxAttribute(p)) continue

      const name = p.name?.text
      if (!name) continue

      if (name === 'enabled') {
        attrs.hasEnabled = true
        // enabled={false} or enabled={true}
        const init = p.initializer
        if (init && ts.isJsxExpression(init) && init.expression && init.expression.kind === ts.SyntaxKind.FalseKeyword) {
          attrs.enabledIsFalseLiteral = true
        }
      }

      if (name === 'miniToolbar') attrs.hasMiniToolbar = true
      if (name === 'dataNbOverrideKey' || name === 'data-nb-override-key') attrs.hasOverrideKey = true
      if (name === 'onCommit') attrs.hasOnCommit = true
      if (name === 'onCommitHtml') attrs.hasOnCommitHtml = true
    }

    return attrs
  }

  function visit(node) {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const tagName = getJsxTagName(node.tagName)
      if (tagName === 'EditableText') {
        count++
        const a = collectAttrs(node)
        if (!a.hasMiniToolbar && !a.hasSpread) missingMiniToolbar++
        if (!a.hasOverrideKey && !a.hasSpread) missingOverrideKey++

        // Heuristic: headings (h0..h4) should be editable on-canvas.
        // Count EditableText instances that appear to use heading roles.
        const snippet = node.getText(sf)
        const usesHeadingRole =
          /\bgetStyleSlotRoleClassName\s*\(\s*['"]h[0-4]['"]\s*\)/.test(snippet) ||
          /\bresolveRoleElementStyle\s*\([\s\S]{0,240}['"]h[0-4]['"]/.test(snippet) ||
          /\bnb-h[0-4]\b/.test(snippet)
        if (usesHeadingRole) headingRoleCount++

        // Commit handler is required if the block opts into enabled editing.
        // Allow either onCommit or onCommitHtml.
        const shouldRequireCommit = a.hasEnabled && !a.enabledIsFalseLiteral
        const hasCommit = a.hasOnCommit || a.hasOnCommitHtml
        if (shouldRequireCommit && !hasCommit && !a.hasSpread) missingCommitHandler++
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sf)

  return { count, missingMiniToolbar, missingOverrideKey, missingCommitHandler, headingRoleCount }
}

function getPropertyNameText(nameNode) {
  if (!nameNode) return null
  if (ts.isIdentifier(nameNode)) return nameNode.text
  if (ts.isStringLiteral(nameNode)) return nameNode.text
  return null
}

function resolveTsImportToAbsFile(moduleName, fromFileAbs) {
  const mod = String(moduleName || '').trim()
  const fromAbs = String(fromFileAbs || '').trim()
  if (!mod || !fromAbs) return null

  let base = null
  if (mod.startsWith('@/')) {
    base = path.join(ROOT, 'frontend/src', mod.slice(2))
  } else if (mod.startsWith('./') || mod.startsWith('../')) {
    base = path.resolve(path.dirname(fromAbs), mod)
  }

  if (!base) return null

  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, 'index.ts'),
    path.join(base, 'index.tsx'),
  ]

  for (const c of candidates) {
    if (exists(c)) return c
  }

  return null
}

function parseTopLevelStringDefaultsFromDataSource(dataSrc) {
  const src = String(dataSrc || '')
  if (!src.trim()) return new Map()

  const sf = ts.createSourceFile('data.ts', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)

  /** @type {ts.ObjectLiteralExpression | null} */
  let obj = null

  function isPreferredVarName(name) {
    return typeof name === 'string' && /(Default|Data)$/.test(name)
  }

  function visit(node) {
    if (obj) return
    if (ts.isVariableStatement(node)) {
      const isExported = Array.isArray(node.modifiers)
        ? node.modifiers.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
        : false

      for (const decl of node.declarationList.declarations || []) {
        if (!ts.isVariableDeclaration(decl)) continue
        if (!decl.initializer || !ts.isObjectLiteralExpression(decl.initializer)) continue
        const varName = ts.isIdentifier(decl.name) ? decl.name.text : null
        if (isExported || isPreferredVarName(varName)) {
          obj = decl.initializer
          return
        }
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sf)
  if (!obj) return new Map()

  const out = new Map()
  for (const prop of obj.properties || []) {
    if (!ts.isPropertyAssignment(prop)) continue
    const key = getPropertyNameText(prop.name)
    if (!key) continue
    const init = prop.initializer
    if (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) {
      out.set(key, init.text)
    }
  }

  return out
}

function parseAllSchemaFieldTypesByKey(schemaSrc, schemaPath = null, io = null, visitedSchemaFiles = new Set()) {
  const src = String(schemaSrc || '')
  const sf = ts.createSourceFile(schemaPath ? path.basename(schemaPath) : 'schema.ts', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)

  if (schemaPath) {
    const abs = path.resolve(schemaPath)
    if (visitedSchemaFiles.has(abs)) return new Map()
    visitedSchemaFiles.add(abs)
  }

  /** @type {ts.ObjectLiteralExpression | null} */
  let schemaObj = null

  function isSchemaVarName(name) {
    return typeof name === 'string' && (name === 'schema' || /Schema$/.test(name))
  }

  function visit(node) {
    if (schemaObj) return
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isObjectLiteralExpression(node.initializer)) {
      const varName = ts.isIdentifier(node.name) ? node.name.text : null
      const hasBlockSchemaType = node.type && /\bBlockSchema\b/.test(node.type.getText(sf))
      if (hasBlockSchemaType || isSchemaVarName(varName)) {
        schemaObj = node.initializer
        return
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sf)
  if (!schemaObj) return new Map()

  /** @type {Map<string, Set<string>>} */
  const out = new Map()
  /** @type {Map<string, ts.ObjectLiteralExpression>} */
  const localObjectByIdentifier = new Map()
  /** @type {Map<string, string>} */
  const importedIdentifierToFile = new Map()

  function addType(key, type) {
    const k = String(key || '').trim()
    const t = String(type || '').trim()
    if (!k || !t) return
    if (!out.has(k)) out.set(k, new Set())
    out.get(k).add(t)
  }

  function mergeTypesMap(other) {
    if (!other || typeof other !== 'object') return
    for (const [k, types] of other.entries()) {
      if (!types || !types.size) continue
      for (const t of types) addType(k, t)
    }
  }

  for (const stmt of sf.statements || []) {
    if (ts.isVariableStatement(stmt)) {
      for (const decl of stmt.declarationList.declarations || []) {
        if (!ts.isVariableDeclaration(decl)) continue
        if (!ts.isIdentifier(decl.name)) continue
        const init = unwrapExpr(decl.initializer)
        if (init && ts.isObjectLiteralExpression(init)) {
          localObjectByIdentifier.set(decl.name.text, init)
        }
      }
    }

    if (schemaPath && ts.isImportDeclaration(stmt) && stmt.moduleSpecifier && ts.isStringLiteral(stmt.moduleSpecifier)) {
      const moduleName = stmt.moduleSpecifier.text
      const targetFile = resolveTsImportToAbsFile(moduleName, schemaPath)
      if (!targetFile || !stmt.importClause) continue

      if (stmt.importClause.name) {
        importedIdentifierToFile.set(stmt.importClause.name.text, targetFile)
      }
      const bindings = stmt.importClause.namedBindings
      if (bindings && ts.isNamedImports(bindings)) {
        for (const el of bindings.elements || []) {
          const localName = el.name?.text
          if (!localName) continue
          importedIdentifierToFile.set(localName, targetFile)
        }
      }
    }
  }

  function spreadCallAddsKnownIconTypes(expr) {
    const e = unwrapExpr(expr)
    if (!e || !ts.isCallExpression(e)) return false

    const callee = unwrapExpr(e.expression)
    let calleeName = null
    if (callee && ts.isIdentifier(callee)) calleeName = callee.text
    else if (callee && ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.name)) calleeName = callee.name.text
    if (!calleeName) return false

    const optionsArg = e.arguments?.[0]
    const optionsObj = optionsArg ? unwrapExpr(optionsArg) : null

    if (calleeName === 'makeBadgeSchema') {
      const iconKey = optionsObj && ts.isObjectLiteralExpression(optionsObj)
        ? (getObjectLiteralPropString(optionsObj, 'iconKey') || 'badgeIcon')
        : 'badgeIcon'
      addType(iconKey, 'icon')
      return true
    }

    if (calleeName === 'makeMetaRowSchema' || calleeName === 'makeIconTextItemsSchema') {
      addType('icon', 'icon')
      return true
    }

    return false
  }

  function walkObject(obj) {
    for (const prop of obj.properties || []) {
      if (ts.isSpreadAssignment(prop)) {
        const spreadExpr = unwrapExpr(prop.expression)
        if (!spreadExpr) continue

        if (spreadCallAddsKnownIconTypes(spreadExpr)) continue

        if (ts.isIdentifier(spreadExpr)) {
          const localObj = localObjectByIdentifier.get(spreadExpr.text)
          if (localObj) {
            walkObject(localObj)
            continue
          }

          const importedFile = importedIdentifierToFile.get(spreadExpr.text)
          if (importedFile) {
            const importedSrc = io && typeof io.read === 'function' ? io.read(importedFile) : readText(importedFile)
            const importedMap = parseAllSchemaFieldTypesByKey(importedSrc, importedFile, io, visitedSchemaFiles)
            mergeTypesMap(importedMap)
          }
        }

        continue
      }
      if (!ts.isPropertyAssignment(prop)) continue

      const key = getPropertyNameText(prop.name)
      const init = unwrapExpr(prop.initializer)
      if (!init || !ts.isObjectLiteralExpression(init)) continue

      const typeLiteral = getObjectLiteralPropString(init, 'type')
      if (key && typeLiteral) addType(key, typeLiteral)

      walkObject(init)
    }
  }

  walkObject(schemaObj)
  return out
}

function getJsxAttributeByName(openingEl, attrName) {
  for (const a of openingEl.attributes?.properties || []) {
    if (!ts.isJsxAttribute(a)) continue
    if (a.name?.text === attrName) return a
  }
  return null
}

function getJsxAttributeStringValue(attr) {
  if (!attr || !attr.initializer) return null
  const init = attr.initializer

  if (ts.isStringLiteral(init)) return init.text
  if (!ts.isJsxExpression(init) || !init.expression) return null

  const expr = unwrapExpr(init.expression)
  if (!expr) return null
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) return expr.text

  if (ts.isTemplateExpression(expr)) {
    let out = expr.head.text
    for (const span of expr.templateSpans || []) {
      out += '${}'
      out += span.literal.text
    }
    return out
  }

  return null
}

function extractLeafFieldKeyFromMediaPath(pathValue) {
  const parts = String(pathValue || '')
    .split('.')
    .map((x) => String(x || '').trim())
    .filter(Boolean)

  for (let i = parts.length - 1; i >= 0; i--) {
    const raw = parts[i]
    const token = raw
      .replace(/\$\{[^}]*\}/g, '')
      .replace(/\[[^\]]*\]/g, '')
      .trim()
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(token)) return token
  }

  return null
}

function extractIconMediaPathLeafKeys(editorSrc) {
  const src = String(editorSrc || '')
  if (!src.trim()) return []

  const sf = parseTsxSource(src, 'Editor.tsx')
  const keys = new Set()

  function visit(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const kindAttr = getJsxAttributeByName(node, 'data-nb-media-kind')
      const kind = getJsxAttributeStringValue(kindAttr)
      if (kind === 'icon') {
        const pathAttr = getJsxAttributeByName(node, 'data-nb-media-path')
        const pathValue = getJsxAttributeStringValue(pathAttr)
        const leaf = extractLeafFieldKeyFromMediaPath(pathValue)
        if (leaf) keys.add(leaf)
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sf)
  return Array.from(keys)
}

function isCoreContentKey(key) {
  return /^(title|subtitle|lead|kicker|metaLine|text|body|description|intro|updatedAt)$/i.test(String(key || ''))
}

function isBackgroundishKey(key) {
  return /^(bg|background|gradient|overlay|tone)\b/i.test(String(key || ''))
}

function isLinkishKey(key) {
  return /Link$/i.test(String(key || ''))
}

function schemaHasCardSurfacePreset(schemaSrc) {
  const src = String(schemaSrc || '')
  return /\bmakeCardSurfaceSchema\s*\(/.test(src) || /\bcardStyleMode\b/.test(src)
}

function extractLiteralDataNbMediaPaths(src) {
  const s = String(src || '')
  const out = []
  // Matches:
  // - data-nb-media-path="foo"
  // - data-nb-media-path='foo'
  // - data-nb-media-path={"foo"}
  // - data-nb-media-path={'foo'}
  const re = /\bdata-nb-media-path\s*=\s*(?:"([^"]+)"|'([^']+)'|\{\s*"([^"]+)"\s*\}|\{\s*'([^']+)'\s*\})/g
  let m
  while ((m = re.exec(s)) !== null) {
    const v = m[1] || m[2] || m[3] || m[4]
    const pathValue = String(v || '').trim()
    if (pathValue) out.push(pathValue)
  }
  return out
}

function parseTsxSource(src, fileName = 'Editor.tsx') {
  return ts.createSourceFile(fileName, String(src || ''), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
}

function unwrapExpr(expr) {
  let e = expr
  while (e) {
    if (ts.isParenthesizedExpression(e)) e = e.expression
    else if (ts.isAsExpression(e)) e = e.expression
    else if (ts.isTypeAssertionExpression(e)) e = e.expression
    else if (ts.isNonNullExpression(e)) e = e.expression
    else break
  }
  return e
}

function extractEditorSymbolNameFromIndex(indexSrc) {
  const s = String(indexSrc || '')
  // Common pattern: Editor: SomeEditor,
  const m = s.match(/\bEditor\s*:\s*([A-Za-z0-9_]+)/)
  return m ? String(m[1] || '').trim() || null : null
}

function collectReturnExpressionsFromComponent(sf, preferredNames = ['Editor']) {
  /** @type {ts.Expression[]} */
  const out = []

  function collectReturnsInBody(body) {
    function walk(node) {
      if (!node) return
      if (ts.isReturnStatement(node)) {
        if (node.expression) out.push(node.expression)
        return
      }
      // Don't descend into nested functions/components.
      if (
        ts.isFunctionDeclaration(node) ||
        ts.isFunctionExpression(node) ||
        ts.isArrowFunction(node) ||
        ts.isMethodDeclaration(node)
      ) {
        return
      }
      ts.forEachChild(node, walk)
    }
    ts.forEachChild(body, walk)
  }

  function isPreferredName(name) {
    return preferredNames.includes(String(name || ''))
  }

  function hasDefaultExportModifier(node) {
    const mods = node?.modifiers || []
    let hasExport = false
    let hasDefault = false
    for (const m of mods) {
      if (m.kind === ts.SyntaxKind.ExportKeyword) hasExport = true
      if (m.kind === ts.SyntaxKind.DefaultKeyword) hasDefault = true
    }
    return hasExport && hasDefault
  }

  /** @type {string | null} */
  let defaultExportIdentifier = null

  function visit(node) {
    if (ts.isExportAssignment(node) && !node.isExportEquals && node.expression) {
      const expr = unwrapExpr(node.expression)
      if (expr && ts.isIdentifier(expr)) defaultExportIdentifier = expr.text
    }

    if (ts.isFunctionDeclaration(node) && node.body) {
      if (isPreferredName(node.name?.text) || hasDefaultExportModifier(node)) {
        collectReturnsInBody(node.body)
        return
      }
    }

    if (ts.isFunctionDeclaration(node) && node.name?.text === 'Editor' && node.body) {
      collectReturnsInBody(node.body)
      return
    }

    if (ts.isVariableStatement(node)) {
      for (const decl of node.declarationList.declarations || []) {
        if (!ts.isIdentifier(decl.name)) continue
        if (!isPreferredName(decl.name.text)) continue
        const init = decl.initializer
        if (!init) continue
        if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) {
          if (init.body && ts.isBlock(init.body)) collectReturnsInBody(init.body)
        }
      }
    }

    ts.forEachChild(node, visit)
  }

  visit(sf)

  // If we still have nothing but there's `export default Foo`, try Foo.
  // Guard against infinite recursion if Foo doesn't exist.
  if (out.length === 0 && defaultExportIdentifier && !preferredNames.includes(defaultExportIdentifier)) {
    const extra = collectReturnExpressionsFromComponent(sf, [defaultExportIdentifier])
    for (const x of extra) out.push(x)
  }

  return out
}

function findVariableObjectLiteralInitializer(sf, name) {
  let found = null
  function visit(node) {
    if (found) return
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name && node.initializer) {
      const init = unwrapExpr(node.initializer)
      if (init && ts.isObjectLiteralExpression(init)) {
        found = init
        return
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return found
}

function extractJsxStyleObjectLiteral(sf, openingElement) {
  for (const a of openingElement.attributes?.properties || []) {
    if (!ts.isJsxAttribute(a)) continue
    if (a.name?.text !== 'style') continue
    const init = a.initializer
    if (!init || !ts.isJsxExpression(init) || !init.expression) return null
    const expr = unwrapExpr(init.expression)
    if (!expr) return null
    if (ts.isObjectLiteralExpression(expr)) return expr
    if (ts.isIdentifier(expr)) return findVariableObjectLiteralInitializer(sf, expr.text)
    return null
  }
  return null
}

function jsxStyleHasAnyPaddingKey(styleObj) {
  const keys = new Set(['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'padding'])
  for (const p of styleObj?.properties || []) {
    if (ts.isSpreadAssignment(p)) continue
    if (ts.isShorthandPropertyAssignment(p)) {
      if (keys.has(p.name.text)) return true
      continue
    }
    if (!ts.isPropertyAssignment(p)) continue
    const name = p.name
    const key = ts.isIdentifier(name) ? name.text : ts.isStringLiteral(name) ? name.text : null
    if (key && keys.has(key)) return true
  }
  return false
}

function srcDefinesPaddingVarsFromLayout(src) {
  const s = String(src || '')
  // Common patterns: const paddingTop = l.paddingTop ... OR const { paddingTop } = getLayoutValues(...)
  if (/\bgetLayoutValues\s*\(/.test(s)) return true
  const pairs = [
    ['paddingTop', 'paddingTop'],
    ['paddingRight', 'paddingRight'],
    ['paddingBottom', 'paddingBottom'],
    ['paddingLeft', 'paddingLeft'],
  ]
  for (const [v, key] of pairs) {
    const re = new RegExp(`\\b${v}\\b[\\s\\S]{0,120}\\b(?:l|layout)\\.${key}\\b`, 'm')
    if (re.test(s)) return true
  }
  return false
}

function analyzeRootJsx(expr) {
  const e = unwrapExpr(expr)
  if (!e) return { kind: 'unknown', node: null }
  if (ts.isJsxFragment(e)) return { kind: 'fragment', node: e }
  if (ts.isJsxElement(e)) return { kind: 'element', node: e.openingElement }
  if (ts.isJsxSelfClosingElement(e)) return { kind: 'element', node: e }
  if (ts.isConditionalExpression(e)) {
    return {
      kind: 'conditional',
      node: e,
      branches: [analyzeRootJsx(e.whenTrue), analyzeRootJsx(e.whenFalse)],
    }
  }
  return { kind: 'unknown', node: e }
}

function flattenRootAnalyses(analysis) {
  if (!analysis) return []
  if (analysis.kind === 'conditional' && Array.isArray(analysis.branches)) {
    return analysis.branches.flatMap(flattenRootAnalyses)
  }
  return [analysis]
}

function editorUsesCardSurfaces(editorSrc) {
  const src = String(editorSrc || '')
  // Heuristic: block relies on our surface/card foundation tokens.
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

function fixSchemaTyping(schemaPath) {
  const src = readText(schemaPath)
  if (isSchemaTypedAsBlockSchema(src)) return { changed: false, reason: 'already-typed' }
  if (!schemaFileDefinesObjectLiteral(src)) return { changed: false, reason: 'no-object-literal' }

  let next = ensureBlockSchemaImport(src)
  const before = next

  next = next
    .replace(/\bexport\s+const\s+(\w+Schema)\s*=\s*\{/, 'export const $1: BlockSchema = {')
    .replace(/\bexport\s+const\s+schema\s*=\s*\{/, 'export const schema: BlockSchema = {')
    .replace(/\bconst\s+(\w+Schema)\s*=\s*\{/, 'const $1: BlockSchema = {')
    .replace(/\bconst\s+schema\s*=\s*\{/, 'const schema: BlockSchema = {')

  if (next === before) return { changed: false, reason: 'no-schema-const-pattern' }

  fs.writeFileSync(schemaPath, next, 'utf8')
  return { changed: true, reason: 'patched' }
}

function parseRegistryLoaders(registrySrc) {
  const entries = []
  const re = /\s*'([^']+)'\s*:\s*async\s*\(\)\s*=>\s*\(await\s+import\('@\/blocks\/([^']+)'\)\)\.([A-Za-z0-9_]+)/g
  let m
  while ((m = re.exec(registrySrc)) !== null) {
    const blockId = m[1]
    const importId = m[2]
    const exportName = m[3]
    entries.push({ blockId, importId, exportName })
  }

  return entries
}

function hasUnguardedBrowserGlobals(src) {
  // Allow guarded usage like: typeof window !== 'undefined'
  // Use member/call patterns to avoid false positives on local variables (e.g. `const location = ...`).
  const hasBrowserGlobals =
    /\bwindow\s*\./.test(src) ||
    /\bdocument\s*\./.test(src) ||
    /\blocalStorage\s*\./.test(src) ||
    /\bsessionStorage\s*\./.test(src) ||
    /\bnavigator\s*\./.test(src) ||
    /\blocation\s*\./.test(src) ||
    /\bmatchMedia\s*\(/.test(src)
  if (!hasBrowserGlobals) return false

  const guarded = /typeof\s+window\s*!==\s*['"]undefined['"]|typeof\s+document\s*!==\s*['"]undefined['"]/g
  if (guarded.test(src)) return false

  return true
}

function extractStringField(indexSrc, fieldName) {
  const re = new RegExp(`\\b${fieldName}\\s*:\\s*['"]([^'"]+)['"]`)
  const m = indexSrc.match(re)
  return m ? String(m[1] || '').trim() : null
}

function extractStringArrayField(indexSrc, fieldName) {
  // Best-effort parse for patterns like: tags: ['a', 'b']
  // (We keep it permissive to avoid brittle AST parsing in this script.)
  const re = new RegExp(`\\b${fieldName}\\s*:\\s*\\[([\\s\\S]*?)\\]`, 'm')
  const m = indexSrc.match(re)
  if (!m) return null
  const inner = String(m[1] || '')
  const vals = []
  const rx = /['"]([^'"]+)['"]/g
  let mm
  while ((mm = rx.exec(inner)) !== null) {
    const v = String(mm[1] || '').trim()
    if (v) vals.push(v)
  }
  return vals.length ? vals : null
}

function extractOverrideKeys(src) {
  const s = String(src || '')
  const keys = new Set()

  const patterns = [
    /data-nb-override-key\s*=\s*['"]([^'"]+)['"]/g,
    /data-nb-override-key\s*=\s*\{\s*['"]([^'"]+)['"]\s*\}/g,
    /dataNbOverrideKey\s*=\s*['"]([^'"]+)['"]/g,
    /dataNbOverrideKey\s*=\s*\{\s*['"]([^'"]+)['"]\s*\}/g,
  ]

  for (const re of patterns) {
    let m
    while ((m = re.exec(s)) !== null) {
      const k = String(m[1] || '').trim()
      if (k) keys.add(k)
    }
  }

  return Array.from(keys)
}

function editorReadsOverrideButtonLink(src, buttonKey) {
  const s = String(src || '')
  // Accept any expression as long as normalizeLink(...) is called with something that references
  // "<buttonKey>" and ends up reading .link.
  const re = new RegExp(`normalizeLink\\([\\s\\S]{0,220}\\b${buttonKey}\\b[\\s\\S]{0,140}\\.link`, 'm')
  return re.test(s)
}

function isHttpUrl(s) {
  return /^https?:\/\//i.test(String(s || '').trim())
}

function resolvePublicFile(publicRoot, urlPath) {
  const raw = String(urlPath || '').trim()
  if (!raw) return null
  if (!raw.startsWith('/')) return null

  // Prevent path traversal and keep everything inside frontend/public.
  const rel = raw.replace(/^\/+/, '')
  const abs = path.join(publicRoot, rel)
  const normalizedPublic = path.resolve(publicRoot)
  const normalizedAbs = path.resolve(abs)
  if (!normalizedAbs.startsWith(normalizedPublic + path.sep) && normalizedAbs !== normalizedPublic) return null
  return normalizedAbs
}

function scanForJavascriptProtocol(filePath, fileSrc) {
  const re = /(^|[\s"'`(])javascript\s*:/i
  return re.test(fileSrc) ? filePath : null
}

function extractTopLevelImageKeys(schemaSrc) {
  // Heuristic: capture only top-level fields in schema.ts (usually indented by 2 spaces).
  // This avoids false positives for nested repeater fields like { fields: { image: { type:'image' } } }.
  const src = String(schemaSrc || '')
  const keys = new Set()
  const re = /^\s{2,4}([A-Za-z0-9_]+)\s*:\s*\{[^}]{0,450}\btype\s*:\s*['"]image['"]/gm
  let m
  while ((m = re.exec(src)) !== null) {
    const k = String(m[1] || '').trim()
    if (!k) continue
    keys.add(k)
  }
  return Array.from(keys)
}

function escapeRegExp(s) {
  return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function hasHardcodedColors(src) {
  const s = String(src || '')
  // Hardcoded literal colors that bypass tokens/presets.
  // We intentionally do NOT match `color-mix(...)` or `var(--color-...)`.
  if (/#[0-9a-fA-F]{3,8}\b/.test(s)) return true
  if (/\brgba?\s*\(/i.test(s)) return true
  if (/\bhsla?\s*\(/i.test(s)) return true
  // Tailwind arbitrary values, e.g. bg-[#fff]
  if (/(?:bg|text|border|from|to)-\[#/i.test(s)) return true
  return false
}

const KNOWN_CATEGORIES = new Set([
  'hero',
  'menu',
  'advantages',
  'features',
  'grids',
  'steps',
  'about',
  'team',
  'partners',
  'testimonials',
  'sliders',
  'text',
  'page',
  'gallery',
  'media',
  'code',
  'shop',
  'pricing',
  'divider',
  'form',
  'faq',
  'contacts',
  'footer',
  'custom',
])

const OVERRIDES_MANIFEST_PATH = path.join(ROOT, 'frontend/src/core/generatedOverridesManifest.json')

function readJson(p) {
  try {
    const raw = fs.readFileSync(p, 'utf8')
    return JSON.parse(String(raw || ''))
  } catch {
    return null
  }
}

function isRecord(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

function resolveSharedImports(editorSrc) {
  const paths = new Set()
  const re = /from\s+['"]@\/blocks\/_shared\/([^'"]+)['"]/g
  let m
  while ((m = re.exec(editorSrc)) !== null) {
    const rel = m[1]
    const base = path.join(ROOT, 'frontend/src/blocks/_shared', rel)
    const candidates = [`${base}.tsx`, `${base}.ts`, path.join(base, 'index.tsx'), path.join(base, 'index.ts')]
    for (const c of candidates) {
      if (exists(c)) {
        paths.add(c)
        break
      }
    }
  }
  return Array.from(paths)
}

function readSharedSources(editorSrc) {
  const files = resolveSharedImports(editorSrc)
  return files.map((file) => ({ file, src: readText(file) }))
}

function resolveReexportedEditorSource(editorAbsPath, editorSrc) {
  // Some blocks are thin wrappers that only re-export another block's Editor.
  // Our heuristics (design-system / inline-edit) should inspect the real implementation.
  const src = String(editorSrc || '')
  const m = src.match(/\bexport\s+\{[^}]+\}\s+from\s+['"]([^'"]+)['"];?/)
  const importPath = m ? String(m[1] || '').trim() : ''
  if (!importPath) return { path: editorAbsPath, src }

  // Resolve '@/...' to frontend/src/...
  let rel = null
  if (importPath.startsWith('@/')) rel = importPath.slice(2)
  else if (importPath.startsWith('./') || importPath.startsWith('../')) rel = path.join(path.dirname(path.relative(ROOT, editorAbsPath)), importPath)
  if (!rel) return { path: editorAbsPath, src }

  // Only follow re-exports to blocks editors to avoid scanning arbitrary modules.
  if (!/^(blocks\/|frontend\/src\/blocks\/)/.test(rel) && !/^blocks\//.test(rel)) return { path: editorAbsPath, src }

  const normalizedRel = rel.startsWith('frontend/src/') ? rel : path.join('frontend/src', rel)
  const baseAbs = path.join(ROOT, normalizedRel)
  const candidates = [baseAbs, `${baseAbs}.tsx`, `${baseAbs}.ts`]
  const target = candidates.find((p) => exists(p))
  if (!target) return { path: editorAbsPath, src }

  return { path: target, src: readText(target) }
}

function main() {
  const args = parseArgs(process.argv.slice(2))

  const canonicalCfg = loadCanonicalOverrideKeysConfig()
  const newBlockChecklistCompletedSet = loadNewBlockChecklistCompletedSet()
  const legacyAliases = canonicalCfg?.legacyAliases && typeof canonicalCfg.legacyAliases === 'object' ? canonicalCfg.legacyAliases : null
  const discouragedKeys = canonicalCfg?.discouragedKeys && typeof canonicalCfg.discouragedKeys === 'object' ? canonicalCfg.discouragedKeys : null

  const startedAt = Date.now()
  const io = createReadTextCached()

  const overridesManifest = exists(OVERRIDES_MANIFEST_PATH) ? readJson(OVERRIDES_MANIFEST_PATH) : null
  const manifestStandard = isRecord(overridesManifest?.standard) ? overridesManifest.standard : null
  const manifestBlocks = isRecord(overridesManifest?.blocks) ? overridesManifest.blocks : null
  const manifestRequiredElements = Array.isArray(manifestStandard?.requiredElements) ? manifestStandard.requiredElements : []
  const manifestRequiredQuickFieldsByKind = isRecord(manifestStandard?.requiredQuickFieldsByKind) ? manifestStandard.requiredQuickFieldsByKind : {}
  const manifestAllowedFieldsByKind = isRecord(manifestStandard?.allowedFieldsByKind) ? manifestStandard.allowedFieldsByKind : {}

  const generatedPath = path.join(ROOT, 'frontend/src/core/generatedBlockLoaders.ts')
  const registryPath = path.join(ROOT, 'frontend/src/core/BlockRegistry.ts')
  const sourcePath = exists(generatedPath) ? generatedPath : registryPath
  if (!exists(sourcePath)) {
    console.error(chalk.red(`Не найден registry source: ${sourcePath}`))
    process.exit(2)
  }

  const registrySrc = readText(sourcePath)
  const loaders = parseRegistryLoaders(registrySrc)

  if (!loaders.length) {
    console.error(chalk.red('Не удалось распарсить BLOCK_LOADERS из registry source'))
    process.exit(2)
  }

  const filtered = args.only ? loaders.filter((x) => x.blockId === args.only) : loaders
  if (args.only && !filtered.length) {
    console.error(chalk.red(`Блок ${args.only} не найден в BlockRegistry.ts`))
    process.exit(2)
  }

  const total = filtered.length
  console.log(chalk.cyan(`\n🧩 Validate blocks: ${total} шт.`))
  if (args.progress && !args.only && total > 1) {
    console.log(chalk.gray(`(прогресс: каждые ${args.progressEvery} блоков; выключить: --no-progress)`))
  }

  const errors = []
  const warnings = []
  const fixes = []

  // Vite настроен так, что publicDir = ../fotos (см. vite.config.ts).
  // Поэтому публичные превью/скриншоты должны лежать в fotos/...
  const publicRoot = path.join(ROOT, 'fotos')

  for (let idx = 0; idx < filtered.length; idx++) {
    const { blockId, importId, exportName } = filtered[idx]

    if (args.progress && total > 1) {
      const n = idx + 1
      const shouldLog = n === 1 || n === total || (args.progressEvery > 0 && n % args.progressEvery === 0)
      if (shouldLog) {
        const elapsedMs = Date.now() - startedAt
        const elapsedS = Math.round(elapsedMs / 100) / 10
        console.log(chalk.gray(`[${n}/${total}] ${blockId} (${elapsedS}s)`))
      }
    }

    const blockDir = path.join(ROOT, 'frontend/src/blocks', importId)
    const indexPath = path.join(blockDir, 'index.ts')
    const schemaPath = path.join(blockDir, 'schema.ts')
    const dataPath = path.join(blockDir, 'data.ts')
    const editorPath = path.join(blockDir, 'Editor.tsx')

    const ctx = `${blockId} (${exportName})`

    if (!exists(blockDir)) {
      errors.push(`${ctx}: нет папки ${path.relative(ROOT, blockDir)}`)
      continue
    }

    if (!exists(indexPath)) errors.push(`${ctx}: нет файла ${path.relative(ROOT, indexPath)}`)
    if (!exists(schemaPath)) errors.push(`${ctx}: нет файла ${path.relative(ROOT, schemaPath)}`)
    if (!exists(dataPath)) errors.push(`${ctx}: нет файла ${path.relative(ROOT, dataPath)}`)

    if (!exists(indexPath) || !exists(schemaPath)) continue

    const indexSrc = io.read(indexPath)
    const isNodeBlock = /\bmakeNodeBlockEditor\b/.test(indexSrc)

    if (!exists(editorPath) && !isNodeBlock) {
      errors.push(`${ctx}: нет файла ${path.relative(ROOT, editorPath)} (ожидаем Editor.tsx или makeNodeBlockEditor в index.ts)`)
    }

    const schemaSrc = io.read(schemaPath)
    const dataSrc = exists(dataPath) ? io.read(dataPath) : ''
    const rawEditorSrc = exists(editorPath) ? io.read(editorPath) : indexSrc
    const resolvedEditor = exists(editorPath) ? resolveReexportedEditorSource(editorPath, rawEditorSrc) : { path: editorPath, src: rawEditorSrc }
    const editorSrc = resolvedEditor.src
    const shared = exists(editorPath) ? readSharedSources(editorSrc) : []
    const editorAndSharedSrc = exists(editorPath) ? [editorSrc, ...shared.map((x) => x.src)].join('\n\n') : editorSrc

    if (args.fix) {
      // На данный момент фиксим только самое безопасное: типизацию schema.ts как BlockSchema.
      if (!isSchemaTypedAsBlockSchema(schemaSrc)) {
        const r = fixSchemaTyping(schemaPath)
        if (r.changed) {
          io.invalidate(schemaPath)
          fixes.push(`${ctx}: schema.ts → добавил типизацию BlockSchema`)
        }
      }
    }

    const schemaSrcAfterFix = args.fix ? io.read(schemaPath) : schemaSrc

    // Required BlockDefinition fields (sanity, growth-friendly)
    const idLiteral = extractStringField(indexSrc, 'id')
    if (!idLiteral) {
      errors.push(`${ctx}: нет поля id в BlockDefinition (ожидаем id: '...' )`)
    } else if (idLiteral !== blockId) {
      errors.push(`${ctx}: id в BlockDefinition = "${idLiteral}" (ожидаем "${blockId}" — совпадение с именем папки)`)
    }

    const nameLiteral = extractStringField(indexSrc, 'name')
    if (!nameLiteral) errors.push(`${ctx}: нет поля name в BlockDefinition`)

    const descriptionLiteral = extractStringField(indexSrc, 'description')
    if (!descriptionLiteral) errors.push(`${ctx}: нет поля description в BlockDefinition`)

    const iconLiteral = extractStringField(indexSrc, 'icon')
    if (!iconLiteral) errors.push(`${ctx}: нет поля icon в BlockDefinition`)

    const categoryLiteral = extractStringField(indexSrc, 'category')
    if (!categoryLiteral) {
      errors.push(`${ctx}: нет поля category в BlockDefinition`)
    } else if (!KNOWN_CATEGORIES.has(categoryLiteral)) {
      errors.push(`${ctx}: category="${categoryLiteral}" не входит в список допустимых категорий`)
    }

    // Preview/screenshot path validation (when local)
    const previewLiteral = extractStringField(indexSrc, 'preview')
    const screenshotLiteral = extractStringField(indexSrc, 'screenshot')
    const previewCandidate = previewLiteral || screenshotLiteral

    const qualityGateLiteral = extractStringField(indexSrc, 'qualityGate')
    const isQualityGateNew = qualityGateLiteral === 'new'

    const tagsLiteral = extractStringArrayField(indexSrc, 'tags') || []
    const isContractBlock = tagsLiteral.includes('contract')
    const guardrailsStrictForBlock = args.guardrailsStrict || isContractBlock

    // Heuristic: blocks generated by our generator start with an SVG placeholder preview.
    // We use it as a signal to enforce stricter “new block” rules without breaking legacy blocks.
    const isNewBlockPlaceholderPreview =
      typeof previewCandidate === 'string' &&
      !isHttpUrl(previewCandidate) &&
      previewCandidate.trim() === `/screenshots/${blockId}.svg`

    const isNewBlock = isQualityGateNew || isNewBlockPlaceholderPreview
    const topFields = parseTopLevelSchemaFieldsFromSource(schemaSrcAfterFix)
    const allFieldTypesByKey = parseAllSchemaFieldTypesByKey(schemaSrcAfterFix, schemaPath, io)
    const topLevelDataDefaults = parseTopLevelStringDefaultsFromDataSource(dataSrc)

    const iconMediaLeafKeys = extractIconMediaPathLeafKeys(editorAndSharedSrc)
    for (const fieldKey of iconMediaLeafKeys) {
      const types = allFieldTypesByKey.get(fieldKey)
      const hasIconType = !!types && types.has('icon')
      if (hasIconType) continue

      const knownTypes = types && types.size ? Array.from(types).sort().join(', ') : 'не найдено в schema'
      const msg = `${ctx}: поле "${fieldKey}" используется как data-nb-media-kind="icon", но в schema должно быть type: 'icon' (сейчас: ${knownTypes}). Иначе модалка иконок не сможет надежно применять color/size.`
      ;(args.strict && isNewBlock ? errors : warnings).push(msg)
    }

    const mediaTopFields = topFields.filter((f) => f.type === 'image' || f.type === 'file' || f.type === 'icon')
    for (const f of mediaTopFields) {
      const candidates = []
      if (typeof f.defaultValue === 'string' && f.defaultValue.trim()) {
        candidates.push({ source: 'schema.default', value: f.defaultValue.trim() })
      }
      const dataValue = topLevelDataDefaults.get(f.key)
      if (typeof dataValue === 'string' && dataValue.trim()) {
        candidates.push({ source: 'data.default', value: dataValue.trim() })
      }

      const seen = new Set()
      for (const c of candidates) {
        if (seen.has(c.value)) continue
        seen.add(c.value)
        if (isHttpUrl(c.value) || c.value.startsWith('data:')) continue
        if (!c.value.startsWith('/')) continue

        const resolved = resolvePublicFile(publicRoot, c.value)
        if (!resolved) {
          const msg = `${ctx}: ${c.source} для поля "${f.key}" содержит некорректный локальный путь "${c.value}" (ожидаем абсолютный путь внутри publicDir). См. docs/core/MEDIA_ASSET_CONTRACT.md`
          ;(args.strict && isNewBlock ? errors : warnings).push(msg)
          continue
        }
        if (!exists(resolved)) {
          const msg = `${ctx}: ${c.source} для поля "${f.key}" указывает на отсутствующий файл: ${path.relative(ROOT, resolved)} (из "${c.value}"). См. docs/core/MEDIA_ASSET_CONTRACT.md`
          ;(args.strict && isNewBlock ? errors : warnings).push(msg)
        }
      }
    }

    // NEW blocks: keep taxonomy consistent (category must match blockId prefix when the prefix is a known category)
    if (isNewBlock && categoryLiteral) {
      const idPrefix = String(blockId || '').split('-')[0]
      if (idPrefix && KNOWN_CATEGORIES.has(idPrefix) && categoryLiteral !== idPrefix) {
        const msg = `${ctx}: category="${categoryLiteral}" не совпадает с префиксом blockId "${idPrefix}". Для новых блоков используем правило: <category>-... (чтобы не было хаоса категорий).`
        ;(args.strict ? errors : warnings).push(msg)
      }
    }

    // NEW blocks: enforce canonical schema section keys (to keep PropertiesPanel stable)
    if (isNewBlock) {
      // NEW blocks: override keys should use canonical naming to keep UX predictable.
      // We intentionally enforce this only for NEW blocks so legacy blocks don't block development.
      const overrideKeys = extractOverrideKeys(editorAndSharedSrc)

      if (legacyAliases) {
        const legacyHits = overrideKeys.filter((k) => k && Object.prototype.hasOwnProperty.call(legacyAliases, k))
        if (legacyHits.length) {
          for (const k of legacyHits.sort()) {
            const rule = legacyAliases[k]
            const to = rule && typeof rule === 'object' ? String(rule.to || '').trim() : ''
            const reason = rule && typeof rule === 'object' ? String(rule.reason || '').trim() : ''
            const hint = to ? ` → используй "${to}"` : ''
            const why = reason ? ` (${reason})` : ''
            const msg = `${ctx}: новый блок использует legacy override key "${k}"${hint}.${why} [canonical-keys]`
            ;(args.strict ? errors : warnings).push(msg)
          }
        }
      }

      if (discouragedKeys) {
        const bad = overrideKeys.filter((k) => k && Object.prototype.hasOwnProperty.call(discouragedKeys, k))
        if (bad.length) {
          for (const k of bad.sort()) {
            const reason = String(discouragedKeys[k] || '').trim()
            const why = reason ? ` (${reason})` : ''
            const msg = `${ctx}: новый блок использует нежелательный override key "${k}".${why} [canonical-keys]`
            ;(args.strict ? errors : warnings).push(msg)
          }
        }
      }

      const sectionLiterals = extractSectionLiteralsFromSchema(schemaSrcAfterFix)
      const nonCanonical = Array.from(new Set(sectionLiterals.filter((s) => !CANONICAL_SCHEMA_SECTION_KEYS.has(s))))
      if (nonCanonical.length > 0) {
        const msg = `${ctx}: schema.ts содержит non-canonical section: ${nonCanonical.sort().join(', ')}. Для новых блоков используем только background/content/media/links/other.`
        ;(args.strict ? errors : warnings).push(msg)
      }

      // Checklist-like strict rules (new blocks): require `order` and correct sections for key field types.
      // We only analyze top-level object-literal fields (spreads/presets are ignored).
      const repeaterKeys = topFields.filter((f) => f.type === 'repeater').map((f) => f.key)

      const reservedKeyHits = topFields.filter((f) => RESERVED_TOP_LEVEL_SCHEMA_KEYS.has(f.key))
      if (reservedKeyHits.length) {
        const list = reservedKeyHits
          .map((f) => `"${f.key}"`)
          .sort()
          .join(', ')
        const msg = `${ctx}: schema.ts использует зарезервированные ключи на верхнем уровне: ${list}. Для новых блоков эти ключи запрещены — переименуйте поле (например, вместо "style" используйте "textStyle"/"buttonStyle", вместо "type" — "variant" и т.д.).`
        ;(args.strict ? errors : warnings).push(msg)
      }

      for (const f of topFields) {
        if (typeof f.order !== 'number' || !Number.isFinite(f.order)) {
          const msg = `${ctx}: schema.ts поле "${f.key}" (type: ${f.type}) должно иметь числовой order (минимальный стандарт для новых блоков)`
          ;(args.strict ? errors : warnings).push(msg)
        }

        // Naming convention: *Link keys must be real link fields and live under `links`.
        if (isLinkishKey(f.key)) {
          if (f.type !== 'link') {
            const msg = `${ctx}: schema.ts поле "${f.key}" оканчивается на "Link", поэтому обязано иметь type: 'link' (чеклист для новых блоков)`
            ;(args.strict ? errors : warnings).push(msg)
          }
          if (f.section !== 'links') {
            const msg = `${ctx}: schema.ts поле "${f.key}" оканчивается на "Link", поэтому обязано быть в section: 'links' (чеклист для новых блоков)`
            ;(args.strict ? errors : warnings).push(msg)
          }
        }

        // Enforce explicit sections where it matters (so docs-checklist doesn't get forgotten).
        // Links must always be in `links`.
        if (f.type === 'link') {
          if (f.section !== 'links') {
            const msg = `${ctx}: schema.ts поле "${f.key}" (type: link) должно быть в section: 'links' (иначе настройки ссылок теряются/расползаются)`
            ;(args.strict ? errors : warnings).push(msg)
          }
        }

        // Media fields must be in `media`, except obvious backgrounds.
        if (f.type === 'image' || f.type === 'file' || f.type === 'icon') {
          const expected = isBackgroundishKey(f.key) ? 'background' : 'media'
          if (f.section !== expected) {
            const msg = `${ctx}: schema.ts поле "${f.key}" (type: ${f.type}) должно быть в section: '${expected}' (для новых блоков)`
            ;(args.strict ? errors : warnings).push(msg)
          }
        }

        // Core content keys must land in `content`.
        if (isCoreContentKey(f.key)) {
          // Allow explicit non-content only for known exceptions (e.g., background-related or media alt).
          const isAlt = /Alt$/i.test(String(f.key || ''))
          if (!isAlt && f.section !== 'content') {
            const msg = `${ctx}: schema.ts поле "${f.key}" должно быть в section: 'content' (core content field для новых блоков)`
            ;(args.strict ? errors : warnings).push(msg)
          }
        }
      }

      // NEW blocks: guardrail for on-canvas media inside repeaters.
      // If a block uses data-nb-media-path="items.icon" (string literal) for a repeater, it won't be able
      // to address the correct item in the array, and media updates won't persist.
      // We only analyze literal strings; template literals like {`items.${idx}.icon`} are OK.
      if (repeaterKeys.length) {
        const mediaPaths = extractLiteralDataNbMediaPaths(editorAndSharedSrc)
        const bad = []
        for (const p of mediaPaths) {
          for (const k of repeaterKeys) {
            if (!p.startsWith(k + '.')) continue
            const rest = p.slice(k.length + 1)
            const first = rest.split('.')[0] || ''
            if (!/^\d+$/.test(first)) {
              bad.push(p)
            }
          }
        }

        if (bad.length) {
          const uniq = Array.from(new Set(bad))
          const msg = `${ctx}: найден data-nb-media-path без индекса для repeater (${uniq
            .slice(0, 6)
            .join(', ')}${uniq.length > 6 ? ` … ещё ${uniq.length - 6}` : ''}). Для массивов путь должен включать индекс (например: items.${'${idx}'}.icon). [guardrail]`
          ;(guardrailsStrictForBlock && args.strict && isNewBlockPlaceholderPreview ? errors : warnings).push(msg)
        }
      }
    }

    if (previewCandidate) {
      if (!isHttpUrl(previewCandidate)) {
        const resolved = resolvePublicFile(publicRoot, previewCandidate)
        if (!resolved) {
          const msg = `${ctx}: preview/screenshot="${previewCandidate}" — ожидаем абсолютный путь типа "/screenshots/${blockId}.jpg" или http(s) URL`
          warnings.push(msg)
        } else if (!exists(resolved)) {
          const msg = `${ctx}: preview/screenshot указывает на несуществующий файл: ${path.relative(ROOT, resolved)}`
          warnings.push(msg)
        }
      }
    } else {
      const fallback = path.join(publicRoot, 'screenshots', `${blockId}.jpg`)
      if (!exists(fallback)) {
        const msg = `${ctx}: нет preview/screenshot и нет fallback скриншота ${path.relative(ROOT, fallback)} (ожидаем /screenshots/${blockId}.jpg)`
        warnings.push(msg)
      }
    }

    // Security/sanity: forbid javascript: protocol in block sources (links)
    const jsProtoHits = []
    const filesToScan = [
      { file: indexPath, src: indexSrc },
      { file: schemaPath, src: schemaSrcAfterFix },
      { file: dataPath, src: dataSrc },
    ]
    for (const f of filesToScan) {
      if (!f?.src) continue
      const hit = scanForJavascriptProtocol(f.file, f.src)
      if (hit) jsProtoHits.push(path.relative(ROOT, hit))
    }
    if (jsProtoHits.length) {
      const msg = `${ctx}: найден "javascript:" (запрещено в ссылках): ${jsProtoHits.slice(0, 5).join(', ')}${jsProtoHits.length > 5 ? ` … ещё ${jsProtoHits.length - 5}` : ''}`
      ;(args.strict ? errors : warnings).push(msg)
    }

    if (!indexSrc.includes(`export const ${exportName}`)) {
      errors.push(`${ctx}: index.ts не экспортирует ${exportName}`)
    }

    if (!/\bgetDefaultData\s*:\s*\(\)\s*=>/.test(indexSrc)) {
      const msg = `${ctx}: нет getDefaultData() в BlockDefinition`
      ;(args.strict ? errors : warnings).push(msg)
    }

    if (!/\bschema\s*:\s*[^,\n}]+/.test(indexSrc)) {
      errors.push(`${ctx}: нет поля schema в BlockDefinition`)
    }

    if (!/\bEditor\s*:\s*[^,\n}]+/.test(indexSrc)) {
      errors.push(`${ctx}: нет поля Editor в BlockDefinition`)
    }

    if (schemaFileDefinesObjectLiteral(schemaSrcAfterFix)) {
      if (!/\bBlockSchema\b/.test(schemaSrcAfterFix) || !/:\s*BlockSchema\s*=/.test(schemaSrcAfterFix)) {
        const msg = `${ctx}: schema.ts не типизирована как BlockSchema (ожидаем "const ...: BlockSchema =")`
        ;(args.strict ? errors : warnings).push(msg)
      }
    }

    // SSR-safe heuristic
    if (hasUnguardedBrowserGlobals(editorSrc)) {
      const msg = `${ctx}: Editor.tsx содержит browser globals (window/document/localStorage/...) без явной проверки typeof ... !== 'undefined' (SSR-risk)`
      ;(args.strict ? errors : warnings).push(msg)
    }

    // Design-system heuristic
    const usesDesignSystem =
      isNodeBlock ||
      /computeBlockSkin\b/.test(editorAndSharedSrc) ||
      /\bnb-(surface|card|media|heading|cta|strong)\b/.test(editorAndSharedSrc) ||
      /global-button\b/.test(editorAndSharedSrc) ||
      /var\(--color-/.test(editorAndSharedSrc)

    if (!usesDesignSystem) {
      const msg = `${ctx}: похоже, блок не использует дизайн-систему (nb-* / computeBlockSkin / global-button)`
      ;(args.strict && isNewBlock ? errors : warnings).push(msg)
    }

    // NEW blocks: require using Style Slots (role presets) for typography/buttons.
    // This prevents regressions where nb-* classes are present but globalDesign.styleSlots has no effect.
    if (isNewBlock && !isNodeBlock && categoryLiteral !== 'code') {
      const usesStyleSlots =
        /\bresolveRoleElementStyle\s*\(/.test(editorAndSharedSrc) ||
        /\bbuildStyleSlotInlineStyle\s*\(/.test(editorAndSharedSrc)

      const hasTextOrButtons = /EditableText\b/.test(editorAndSharedSrc) || /global-button\b/.test(editorAndSharedSrc) || /\bnb-(heading|subheading|text|caption)\b/.test(editorAndSharedSrc)

      if (hasTextOrButtons && !usesStyleSlots) {
        const msg = `${ctx}: новый блок не использует пресеты ролей (Style Slots). Ожидаем resolveRoleElementStyle(...) (или buildStyleSlotInlineStyle(...)) для текста/кнопок, чтобы Global Design → «Роли» реально влиял на блок. [guardrail]`
        ;(guardrailsStrictForBlock && args.strict && isNewBlockPlaceholderPreview ? errors : warnings).push(msg)
      }
    }

    // NEW blocks: height + media editability guardrails.
    // Goal: ensure blocks are resizable (desktop/mobile) and media/icons are pickable on-canvas.
    if (isNewBlock && !isNodeBlock && categoryLiteral !== 'code') {
      const strictTargetedNewBlock = args.strict && args.only && args.only === blockId
      const isInteractiveById = /^slider-/.test(blockId)

      // 1) Require using layout.minHeight in JSX styles (so Canvas resize works).
      // NOTE: mobile/desktop split is handled by layout merging upstream; blocks should use layout.minHeight.
      const mentionsLayoutMinHeight =
        /\bprops\s*\.\s*layout\s*\.\s*minHeight\b/.test(editorAndSharedSrc) ||
        /\blayout\s*\.\s*minHeight\b/.test(editorAndSharedSrc) ||
        /\bl\s*\.\s*minHeight\b/.test(editorAndSharedSrc) ||
        /\bminHeightFromLayout\b/.test(editorAndSharedSrc)
      const hasMinHeightStyle = /\bminHeight\s*:\s*[^,}\n]+/.test(editorAndSharedSrc)
      if (!mentionsLayoutMinHeight || !hasMinHeightStyle) {
        const msg = `${ctx}: новый блок не использует props.layout.minHeight в стилях корневого контейнера. Это ломает «универсальную высоту» (resize на холсте) и растяжение фона/медиа. Ожидаем паттерн как в hero-video-01: minHeight: typeof layout.minHeight === 'number' ? layout.minHeight : undefined. [layout-min-height]`
        ;(strictTargetedNewBlock ? errors : warnings).push(msg)
      }

      // 2) Headings h0..h4 must be EditableText (not plain <h1> text).
      const usesHeadingRoles =
        /\bgetStyleSlotRoleClassName\s*\(\s*['"]h[0-4]['"]\s*\)/.test(editorAndSharedSrc) ||
        /\bresolveRoleElementStyle\s*\([\s\S]{0,240}['"]h[0-4]['"]/.test(editorAndSharedSrc)

      const editable = analyzeEditableTextJsx(editorAndSharedSrc)
      if (usesHeadingRoles && editable.headingRoleCount === 0) {
        const msg = `${ctx}: новый блок использует роли заголовков (h0–h4), но не найден EditableText с этими ролями. Заголовки должны быть редактируемыми на холсте (EditableText + miniToolbar + override key), иначе UX будет неоднородным. [editable-headings]`
        ;(strictTargetedNewBlock ? errors : warnings).push(msg)
      }

      // 3) Static media should be pickable on canvas via data-nb-media-kind/path.
      if (!isInteractiveById) {
        const hasImgOrVideo = /<img\b/.test(editorAndSharedSrc) || /<video\b/.test(editorAndSharedSrc)
        const hasAnyMediaPickerAttrs = /\bdata-nb-media-kind\s*=\s*['"](image|file|icon)['"]/.test(editorAndSharedSrc) && /\bdata-nb-media-path\b/.test(editorAndSharedSrc)

        if (hasImgOrVideo && !hasAnyMediaPickerAttrs) {
          const msg = `${ctx}: новый блок содержит медиа (<img>/<video>), но не найдено data-nb-media-kind + data-nb-media-path. Добавьте эти атрибуты на контейнер/элемент, чтобы работал click-to-pick (media gallery/file picker) на холсте. [media-click-to-pick]`
          ;(strictTargetedNewBlock ? errors : warnings).push(msg)
        }

        const schemaHasIcon = /\btype\s*:\s*['"]icon['"]/.test(schemaSrcAfterFix)
        const hasIconPickerAttrs = /\bdata-nb-media-kind\s*=\s*['"]icon['"]/.test(editorAndSharedSrc) && /\bdata-nb-media-path\b/.test(editorAndSharedSrc)
        if (schemaHasIcon && !hasIconPickerAttrs) {
          const msg = `${ctx}: schema содержит поле(я) icon, но в Editor.tsx не найдено data-nb-media-kind="icon" + data-nb-media-path. Иконки должны быть кликабельны и открывать icon picker на холсте. [icon-click-to-pick]`
          ;(strictTargetedNewBlock ? errors : warnings).push(msg)
        }
      }
    }

    // Inline edit heuristic
    // NOTE: code blocks typically expose an in-block editor UI (textarea) instead of EditableText.
    // Treat category="code" as inline-edit capable to avoid noisy warnings.
    const usesInlineEdit = isNodeBlock || categoryLiteral === 'code' || /EditableText\b/.test(editorAndSharedSrc)
    if (!usesInlineEdit) {
      const msg = `${ctx}: нет EditableText (inline-редактирования текста на холсте)`
      ;(args.strict && isNewBlock ? errors : warnings).push(msg)
    }

    // Editable foundation guardrail for all visual blocks.
    // Rule: any block that uses EditableText should keep a stable on-canvas UX
    // (miniToolbar + override keys, no raw contentEditable).
    if (!isNodeBlock && categoryLiteral !== 'code') {
      const strictTargetedEditableFoundation = args.strict && args.only && args.only === blockId

      const editable = analyzeEditableTextJsx(editorAndSharedSrc)
      if (editable.count > 0) {
        if (editable.missingMiniToolbar > 0) {
          const msg = `${ctx}: блок содержит EditableText без miniToolbar. Добавьте miniToolbar для единообразного on-canvas richtext UX. [editable-foundation]`
          ;(strictTargetedEditableFoundation ? errors : warnings).push(msg)
        }

        if (editable.missingOverrideKey > 0) {
          const msg = `${ctx}: блок содержит EditableText без dataNbOverrideKey/data-nb-override-key. On-canvas popover не сможет стабильно выбрать элемент. [editable-foundation]`
          ;(strictTargetedEditableFoundation ? errors : warnings).push(msg)
        }

        if (editable.missingCommitHandler > 0) {
          const msg = `${ctx}: найден EditableText с enabled=..., но без onCommit/onCommitHtml. Это ломает сохранение inline-редактирования (правки остаются только в DOM). Добавьте onCommit(...) (или onCommitHtml(...) для richText). [editable-foundation]`
          ;(strictTargetedEditableFoundation ? errors : warnings).push(msg)
        }
      }

      const hasRawContentEditable = /<\w+[\s\S]{0,400}\bcontentEditable\s*=/.test(editorAndSharedSrc)
      if (hasRawContentEditable) {
        const msg = `${ctx}: найден raw contentEditable. Используйте EditableText (richText + miniToolbar), чтобы не ломать SSR/санитизацию и on-canvas UX. [editable-foundation]`
        ;(strictTargetedEditableFoundation ? errors : warnings).push(msg)
      }
    }

    // Checklist: links safety in editor mode
    if (isNewBlock) {
      if (editorHasAnchors(editorAndSharedSrc) && !editorUsesStopNavInEditor(editorAndSharedSrc)) {
        const msg = `${ctx}: в Editor.tsx есть <a>, но не найден stopNavInEditor(...). В editor режиме навигацию нужно блокировать (чеклист нового блока).`
        ;(args.strict ? errors : warnings).push(msg)
      }

      if (editorHasTargetBlank(editorAndSharedSrc) && !editorHasRelAttribute(editorAndSharedSrc)) {
        const msg = `${ctx}: найден target="_blank", но не найден rel=... Для безопасности нужен rel="noopener noreferrer" (чеклист нового блока).`
        ;(args.strict ? errors : warnings).push(msg)
      }
    }

    // CONTRACT blocks: enforce standardized CTA keys + editable links on-canvas.
    // Goal: make it impossible to "accidentally" diverge from the agreed contract.
    if (isContractBlock) {
      const overrideKeys = extractOverrideKeys(editorAndSharedSrc)
      const buttonKeys = overrideKeys.filter((k) => /button/i.test(String(k)))
      const disallowedButtonKeys = buttonKeys.filter((k) => k !== 'primaryButton' && k !== 'secondaryButton')

      let expectsPrimaryButton = false
      let expectsSecondaryButton = false

      // Contract blocks: validate the overrides contract via generated manifest.
      // This ensures required elements/fields exist in registry and are quick-editable on canvas.
      if (!manifestBlocks) {
        errors.push(
          `${ctx}: contract: overrides manifest не найден/не читается: ${path.relative(ROOT, OVERRIDES_MANIFEST_PATH)}. Запустите: npm run gen:overrides-manifest`
        )
      } else {
        const mBlock = manifestBlocks[blockId]
        if (!mBlock) {
          errors.push(`${ctx}: contract: блок отсутствует в overrides manifest (${path.relative(ROOT, OVERRIDES_MANIFEST_PATH)}).`)
        } else if (mBlock?.error) {
          errors.push(`${ctx}: contract: overrides manifest содержит ошибку для блока: ${String(mBlock.error)}`)
        } else {
          const order = Array.isArray(mBlock?.order) ? mBlock.order : []
          const elements = isRecord(mBlock?.elements) ? mBlock.elements : {}

          expectsPrimaryButton = order.includes('primaryButton') || !!elements.primaryButton
          expectsSecondaryButton = order.includes('secondaryButton') || !!elements.secondaryButton

          // Required elements in registry
          const missingRequired = manifestRequiredElements.filter((k) => !order.includes(k) && !elements[k])
          if (missingRequired.length) {
            errors.push(`${ctx}: contract: в overrides registry нет обязательных элементов: ${missingRequired.join(', ')}.`)
          }

          // Editor must not use override keys outside registry order
          const allowedKeys = new Set(order)
          const extraEditorKeys = overrideKeys.filter((k) => k && !allowedKeys.has(k))
          if (extraEditorKeys.length) {
            errors.push(`${ctx}: contract: Editor использует override-ключи, которых нет в overrides registry order: ${extraEditorKeys.sort().join(', ')}.`)
          }

          // Required elements must be present on-canvas
          const missingOnCanvas = manifestRequiredElements.filter((k) => !overrideKeys.includes(k))
          if (missingOnCanvas.length) {
            errors.push(`${ctx}: contract: нет on-canvas override-ключей для обязательных элементов: ${missingOnCanvas.join(', ')}.`)
          }

          // Require standard quick fields and forbid unknown fields
          for (const elementKey of order) {
            const el = elements[elementKey]
            const kind = String(el?.kind || 'unknown')
            const fields = isRecord(el?.fields) ? el.fields : {}

            const allowedFields = Array.isArray(manifestAllowedFieldsByKind?.[kind]) ? manifestAllowedFieldsByKind[kind] : null
            if (allowedFields) {
              const extraFields = Object.keys(fields).filter((f) => !allowedFields.includes(f))
              if (extraFields.length) {
                errors.push(`${ctx}: contract: элемент "${elementKey}" (${kind}) содержит нестандартные поля overrides: ${extraFields.sort().join(', ')}.`)
              }
            }

            const requiredQuick = Array.isArray(manifestRequiredQuickFieldsByKind?.[kind]) ? manifestRequiredQuickFieldsByKind[kind] : []
            if (requiredQuick.length) {
              const missingFields = requiredQuick.filter((f) => !fields[f])
              if (missingFields.length) {
                errors.push(`${ctx}: contract: элемент "${elementKey}" (${kind}) не содержит обязательные поля: ${missingFields.join(', ')}.`)
              }
              const notQuick = requiredQuick.filter((f) => fields?.[f] && fields?.[f]?.quickOnCanvas !== true)
              if (notQuick.length) {
                errors.push(`${ctx}: contract: элемент "${elementKey}" (${kind}) обязательные поля не помечены quickOnCanvas: ${notQuick.join(', ')}.`)
              }
            }
          }
        }
      }

      // Contract blocks must have a corresponding overrides registry entry,
      // otherwise quick edits/on-canvas overrides will silently degrade.
      const overridesRegistryPath = path.join(ROOT, 'frontend/src/overrides/blockOverridesRegistry.ts')
      if (exists(overridesRegistryPath)) {
        const registrySrc = readText(overridesRegistryPath)
        const hasRegistryEntry = new RegExp(`['"]${escapeRegExp(blockId)}['"]\\s*:`).test(registrySrc)
        if (!hasRegistryEntry) {
          errors.push(
            `${ctx}: contract: нет записи для блока в overrides registry (frontend/src/overrides/blockOverridesRegistry.ts). Контракт требует стабильные быстрые правки.`
          )
        }
      }

      if (disallowedButtonKeys.length) {
        errors.push(
          `${ctx}: contract: найдены нестандартные override-ключи кнопок: ${disallowedButtonKeys.sort().join(', ')}. Стандарт: только primaryButton и secondaryButton.`
        )
      }

      if (expectsPrimaryButton) {
        const hasPrimaryOverrideKey = /data-nb-override-key\s*=\s*['"]primaryButton['"]/.test(editorAndSharedSrc)
        if (!hasPrimaryOverrideKey) {
          errors.push(`${ctx}: contract: не найден data-nb-override-key="primaryButton" на CTA (ожидаем on-canvas редактирование главной кнопки).`)
        }
        if (!editorReadsOverrideButtonLink(editorAndSharedSrc, 'primaryButton')) {
          errors.push(`${ctx}: contract: не найдено чтение override-ссылки для primaryButton через normalizeLink(...primaryButton...link...).`)
        }
      }

      if (expectsSecondaryButton) {
        const hasSecondaryOverrideKey = /data-nb-override-key\s*=\s*['"]secondaryButton['"]/.test(editorAndSharedSrc)
        if (!hasSecondaryOverrideKey) {
          errors.push(`${ctx}: contract: не найден data-nb-override-key="secondaryButton" на CTA (ожидаем on-canvas редактирование второй кнопки).`)
        }
        if (!editorReadsOverrideButtonLink(editorAndSharedSrc, 'secondaryButton')) {
          errors.push(`${ctx}: contract: не найдено чтение override-ссылки для secondaryButton через normalizeLink(...secondaryButton...link...).`)
        }
      }

      // Contract HERO blocks: enforce standard editable text keys on-canvas.
      // (We can reliably check this from Editor.tsx markup without importing TS registry.)
      if (categoryLiteral === 'hero') {
        const requiredTextKeys = ['title', 'subtitle']
        const missingRequiredTextKeys = requiredTextKeys.filter((k) => !overrideKeys.includes(k))
        if (missingRequiredTextKeys.length) {
          errors.push(
            `${ctx}: contract: для hero ожидаем data-nb-override-key для текста: ${missingRequiredTextKeys.join(', ')}. Это база для стандарта быстрых правок (размер/цвет).`
          )
        }

        const optionalTextKeys = ['kicker', 'body']
        const missingOptionalTextKeys = optionalTextKeys.filter((k) => !overrideKeys.includes(k))
        if (missingOptionalTextKeys.length) {
          const msg = `${ctx}: contract: (рекомендация) добавь data-nb-override-key для: ${missingOptionalTextKeys.join(', ')} — будет ближе к эталонному hero контракту.`
          ;(args.strict ? errors : warnings).push(msg)
        }
      }
    }

    // NEW blocks: CTA button must allow link editing on-canvas (prefer override link on the button element)
    if (isNewBlock) {
      const hasCtaLinkField = /\bctaLink\s*:\s*\{[^}]*\btype\s*:\s*'link'/.test(schemaSrcAfterFix)
      const usesPrimaryButtonOverrideKey = /data-nb-override-key\s*=\s*['"]primaryButton['"]/.test(editorAndSharedSrc)
      if (hasCtaLinkField && usesPrimaryButtonOverrideKey) {
        const hasOverrideLinkPattern = editorReadsOverrideButtonLink(editorAndSharedSrc, 'primaryButton')
        if (!hasOverrideLinkPattern) {
          const msg = `${ctx}: CTA есть (ctaLink + primaryButton), но не найдено чтение override-ссылки для primaryButton через normalizeLink(...primaryButton...link...). Для новых блоков CTA ссылку нужно уметь править через on-canvas overrides.`
          ;(args.strict ? errors : warnings).push(msg)
        }
      }
    }

    // NEW blocks: element overrides must support desktop/mobile split.
    // On-canvas popover writes to data.overrides.elements (desktop) and data.overrides.elementsMobile (mobile).
    // If block reads only getElementOverridesMap(...), mobile overrides won't apply in mobile preview.
    if (isNewBlock && !isNodeBlock) {
      const usesOverrides = /\bdata-nb-override-key\b/.test(editorAndSharedSrc) || /\bgetElementOverridesMap\s*\(/.test(editorAndSharedSrc)
      const usesResponsiveOverrides = /\bgetElementOverridesMapByView\s*\(/.test(editorAndSharedSrc)
      if (usesOverrides && !usesResponsiveOverrides) {
        const msg = `${ctx}: новый блок использует element overrides, но не найден getElementOverridesMapByView(..., props.viewMode). Иначе mobile overrides (data.overrides.elementsMobile) не будут применяться в mobile preview. [guardrail]`
        ;(guardrailsStrictForBlock && args.strict && isNewBlockPlaceholderPreview ? errors : warnings).push(msg)
      }
    }

    // NEW blocks: require ALT for top-level images (except backgrounds)
    if (isNewBlock) {
      const imageKeys = extractTopLevelImageKeys(schemaSrcAfterFix)
      const needsAlt = imageKeys.filter((k) => !/(^bg\b|background|overlay)/i.test(k))
      for (const k of needsAlt) {
        const altKey = `${k}Alt`
        const hasAltField = new RegExp(`\\b${altKey}\\s*:`).test(schemaSrcAfterFix)
        if (!hasAltField) {
          const msg = `${ctx}: image-поле "${k}" должно иметь текстовое поле "${altKey}" (ALT) в schema.ts (для новых блоков)`
          ;(args.strict ? errors : warnings).push(msg)
        }
      }
    }

    // NEW blocks: forbid hardcoded colors in block sources
    // Note: we intentionally exclude '@/blocks/_shared/*' imports from this check.
    // Shared design-system helpers may contain internal rgba()/hex fallbacks; new blocks should be
    // allowed to use them as long as the block itself doesn't hardcode colors.
    if (isNewBlock) {
      if (hasHardcodedColors(editorSrc)) {
        const msg = `${ctx}: найден хардкод цветов (#hex/rgb/hsl или Tailwind arbitrary). Для новых блоков используем токены (var(--color-*)), nb-* классы и global-button.`
        ;(args.strict ? errors : warnings).push(msg)
      }
    }

    // Layout ("Макет" tab) heuristic for new blocks
    // New blocks must respect content width presets and desktop/mobile height settings.
    if (!isNodeBlock && isNewBlock) {
      const usesLayout =
        /\bgetLayoutValues\s*\(/.test(editorAndSharedSrc) ||
        /\blayout\.(contentWidth|contentWidthUnit|minHeight|heightUnit|paddingTop|paddingBottom|paddingLeft|paddingRight|mobile)\b/.test(
          editorAndSharedSrc
        ) ||
        /\bl\.(contentWidth|contentWidthUnit|minHeight|heightUnit|paddingTop|paddingBottom|paddingLeft|paddingRight|mobile)\b/.test(editorAndSharedSrc)

      if (!usesLayout) {
        const msg = `${ctx}: новый блок не использует настройки вкладки «Макет» (contentWidth/minHeight/mobile). Ожидаем, что Editor применяет props.layout (или getLayoutValues).`
        ;(args.strict ? errors : warnings).push(msg)
      }
    }

    // Strict responsive contract (generator-created blocks):
    // 1) one root container (no Fragment at top-level)
    // 2) padding is applied on the root container via props.layout (so exported mobile overrides can work)
    if (!isNodeBlock && args.strict && isNewBlockPlaceholderPreview && exists(editorPath)) {
      try {
        const sf = parseTsxSource(editorSrc, path.relative(ROOT, editorPath))
        const editorSymbol = extractEditorSymbolNameFromIndex(indexSrc) || 'Editor'
        const returnExprs = collectReturnExpressionsFromComponent(sf, [editorSymbol, 'Editor'])
        const rootAnalyses = returnExprs.flatMap((x) => flattenRootAnalyses(analyzeRootJsx(x)))

        const hasFragmentRoot = rootAnalyses.some((a) => a.kind === 'fragment')
        if (hasFragmentRoot) {
          errors.push(
            `${ctx}: Editor.tsx возвращает JSX Fragment (<>...</>). Контракт новых блоков: один корневой контейнер (обычно <section>), иначе экспорт не сможет корректно применить mobile padding overrides.`
          )
        }

        const elementRoots = rootAnalyses.filter((a) => a.kind === 'element' && a.node)
        if (elementRoots.length === 0) {
          errors.push(
            `${ctx}: не удалось найти корневой JSX-элемент в return Editor.tsx для проверки padding. Контракт новых блоков: один корневой контейнер с padding из props.layout.`
          )
        } else {
          // We validate the last element-root (main render) to avoid early return null.
          const lastRoot = elementRoots[elementRoots.length - 1]
          const opening = lastRoot.node
          const styleObj = extractJsxStyleObjectLiteral(sf, opening)
          if (!styleObj) {
            errors.push(
              `${ctx}: у корневого контейнера в Editor.tsx не найден style={{...}} с padding*. Контракт новых блоков: padding секции задаётся на root из props.layout.paddingTop/Right/Bottom/Left (нужно для mobile overrides в экспорте).`
            )
          } else if (!jsxStyleHasAnyPaddingKey(styleObj)) {
            errors.push(
              `${ctx}: style корневого контейнера не содержит paddingTop/Right/Bottom/Left (или padding). Контракт новых блоков: padding секции задаётся на root из props.layout (важно для адаптивности и экспорта).`
            )
          } else if (!srcDefinesPaddingVarsFromLayout(editorAndSharedSrc)) {
            errors.push(
              `${ctx}: padding найден на root, но не видно, что он берётся из props.layout (или getLayoutValues). Для новых блоков это обязательно: mobile overrides в редакторе/экспорте должны работать предсказуемо.`
            )
          }
        }
      } catch (e) {
        errors.push(`${ctx}: не удалось распарсить Editor.tsx для проверки root/padding (ts-ast): ${String(e?.message || e)}`)
      }
    }

    // Extra guardrails: keep new blocks consistent with the design system.
    // To avoid breaking existing blocks, we escalate to strict errors only for blocks created by the generator
    // (identified by the placeholder preview SVG).
    if (isNewBlock) {
      const disallowedShadows = findDisallowedShadows(editorAndSharedSrc)
      if (disallowedShadows.length) {
        const msg = `${ctx}: в новом блоке найдены неунифицированные тени (${disallowedShadows
          .slice(0, 6)
          .join(', ')}${disallowedShadows.length > 6 ? ` … ещё ${disallowedShadows.length - 6}` : ''}). Используйте только shadow-nordic / shadow-nordic-lg. [guardrail]`
        ;(guardrailsStrictForBlock && args.strict && isNewBlockPlaceholderPreview ? errors : warnings).push(msg)
      }

      const disallowedRounded = findDisallowedRounded(editorAndSharedSrc)
      if (disallowedRounded.length) {
        const msg = `${ctx}: в новом блоке найдены rounded-* утилиты (${disallowedRounded
          .slice(0, 6)
          .join(', ')}${disallowedRounded.length > 6 ? ` … ещё ${disallowedRounded.length - 6}` : ''}). Для карточек/медиа/поверхностей используйте nb-surface/nb-card/nb-media (радиусы из Global Design). [guardrail]`
        ;(guardrailsStrictForBlock && args.strict && isNewBlockPlaceholderPreview ? errors : warnings).push(msg)
      }

      // Card surface preset guardrail: prevents "есть nb-surface, но нет настроек".
      // For existing blocks this would create too much churn, so we only escalate to errors for generator-created blocks.
      {
        const usesSurfaces = editorUsesCardSurfaces(editorSrc)
        const hasPreset = schemaHasCardSurfacePreset(schemaSrcAfterFix)
        const appliesPreset = editorAppliesCardSurfacePreset(editorSrc)

        if (usesSurfaces && !hasPreset) {
          const msg = `${ctx}: блок использует nb-surface/nb-card (поверхности/радиусы/тени), но в schema.ts нет общего preset «Плашки, бордюры и тени» (makeCardSurfaceSchema/cardStyleMode). Это создаёт UX-разнобой и забытые настройки. [guardrail]`
          ;(guardrailsStrictForBlock && args.strict && isNewBlockPlaceholderPreview ? errors : warnings).push(msg)
        }

        if (hasPreset && !appliesPreset) {
          const msg = `${ctx}: schema.ts содержит preset «Плашки, бордюры и тени», но Editor.tsx не применяет его (ожидаем computeCardSurfaceStyle(...) и прокидывание cssVars/data-nb-card-bg). Иначе настройка будет "мертвой". [guardrail]`
          ;(guardrailsStrictForBlock && args.strict && isNewBlockPlaceholderPreview ? errors : warnings).push(msg)
        }
      }

      if (/\bbackgroundColor\s*:/.test(editorAndSharedSrc)) {
        const msg = `${ctx}: в новом блоке найдено использование style.backgroundColor. Для фона секции и foundation используйте style.background (skin.background может быть градиентом/слоями). [guardrail]`
        ;(guardrailsStrictForBlock && args.strict && isNewBlockPlaceholderPreview ? errors : warnings).push(msg)
      }
    }

    // Existing blocks: soft guardrail (warning only) to drive migrations.
    // This is intentionally outside "isNewBlock" to catch regressions when editing old blocks.
    {
      const hasPreset = schemaHasCardSurfacePreset(schemaSrcAfterFix)
      const appliesPreset = editorAppliesCardSurfacePreset(editorAndSharedSrc)

      // For legacy blocks, missing preset is a migration topic and can be too noisy.
      // But having a preset in schema without applying it in Editor is a real bug ("мертвая настройка").
      if (hasPreset && !appliesPreset) {
        warnings.push(
          `${ctx}: schema.ts содержит preset «Плашки, бордюры и тени», но Editor.tsx не применяет его (computeCardSurfaceStyle + cssVars/data-nb-card-bg).`
        )
      }
    }

    // NEW blocks: generic "dead settings" guardrail.
    // If schema defines fields that are never referenced in Editor.tsx, users will see controls
    // that do nothing. We keep this as a warning by default to avoid breaking legacy blocks/CI,
    // but escalate to an error when doing a strict targeted check for a single block.
    if (isNewBlock && !/^tmp-gen-golden-/.test(String(blockId || ''))) {
      const unused = []
      for (const f of topFields) {
        if (!f?.key) continue
        if (!editorMentionsSchemaKey(editorAndSharedSrc, f.key)) unused.push(f.key)
      }
      if (unused.length) {
        const uniq = Array.from(new Set(unused)).sort()
        const msg = `${ctx}: schema.ts содержит «мёртвые настройки» (поля не используются в Editor.tsx): ${uniq
          .slice(0, 8)
          .join(', ')}${uniq.length > 8 ? ` … ещё ${uniq.length - 8}` : ''}. Удалите поля или начните их применять в разметке/логике. [dead-settings]`
        const strictTargeted = args.strict && args.only && args.only === blockId
        ;(strictTargeted ? errors : warnings).push(msg)
      }
    }

    if (isNewBlock && !newBlockChecklistCompletedSet.has(blockId)) {
      warnings.push(`${ctx}: чеклист нового блока: docs/checklists/NEW_BLOCK_CHECKLIST.md (после прохождения добавьте blockId в docs/checklists/NEW_BLOCK_CHECKLIST_STATUS.json -> completedBlockIds)`)
    }
  }

  if (fixes.length) {
    console.log(chalk.green(`\n🛠️  Автофикс (${fixes.length}):`))
    for (const f of fixes.slice(0, 50)) console.log(chalk.green(`- ${f}`))
    if (fixes.length > 50) console.log(chalk.green(`… ещё ${fixes.length - 50}`))
  }
  if (warnings.length) {
    console.log(chalk.yellow(`\n⚠️  Предупреждения (${warnings.length}):`))
    for (const w of warnings.slice(0, 50)) console.log(chalk.yellow(`- ${w}`))
    if (warnings.length > 50) console.log(chalk.yellow(`… ещё ${warnings.length - 50}`))
  }

  if (errors.length) {
    console.log(chalk.red(`\n❌ Ошибки (${errors.length}):`))
    for (const e of errors.slice(0, 50)) console.log(chalk.red(`- ${e}`))
    if (errors.length > 50) console.log(chalk.red(`… ещё ${errors.length - 50}`))
    process.exit(1)
  }

  const shouldFailOnWarnings = args.failOnWarn || (typeof args.maxWarnings === 'number' && warnings.length > args.maxWarnings)
  if (warnings.length && shouldFailOnWarnings) {
    const extra = args.failOnWarn
      ? ' (включён --fail-on-warn)'
      : ` (лимит --max-warnings ${args.maxWarnings})`
    console.log(chalk.red(`\n❌ CI: предупреждения считаются ошибкой${extra}`))
    process.exit(1)
  }

  console.log(chalk.green('\n✅ Валидация прошла без ошибок.'))
}

main()
