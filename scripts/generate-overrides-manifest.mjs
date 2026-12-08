#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import * as ts from 'typescript'

const ROOT = process.cwd()

const REGISTRY_PATH = path.join(ROOT, 'frontend/src/overrides/blockOverridesRegistry.ts')
const BLOCKS_DIR = path.join(ROOT, 'frontend/src/blocks')
const OUT_PATH = path.join(ROOT, 'frontend/src/core/generatedOverridesManifest.json')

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

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true })
}

function parseArgs(argv) {
  const res = {
    only: null,
    pretty: true,
    silent: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--only') {
      res.only = String(argv[i + 1] || '').trim() || null
      i++
    } else if (a === '--min') {
      res.pretty = false
    } else if (a === '--silent') {
      res.silent = true
    }
  }
  return res
}

function isStringLiteralLike(n) {
  return ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)
}

function getPropNameText(name) {
  if (!name) return null
  if (ts.isIdentifier(name)) return name.text
  if (ts.isStringLiteral(name)) return name.text
  if (ts.isNumericLiteral(name)) return name.text
  if (ts.isComputedPropertyName(name)) {
    const e = name.expression
    if (isStringLiteralLike(e)) return e.text
  }
  return null
}

function findFirstReturnObjectLiteral(fn) {
  if (!fn?.body) return null
  for (const st of fn.body.statements) {
    if (!ts.isReturnStatement(st) || !st.expression) continue
    const obj = unwrapToObjectLiteral(st.expression)
    if (obj) return obj
  }
  return null
}

function unwrapToObjectLiteral(expr) {
  /** @type {ts.Expression | null} */
  let e = expr || null
  while (e) {
    if (ts.isObjectLiteralExpression(e)) return e
    if (ts.isAsExpression(e) || ts.isTypeAssertionExpression(e)) {
      e = e.expression
      continue
    }
    if (ts.isParenthesizedExpression(e)) {
      e = e.expression
      continue
    }
    if (ts.isNonNullExpression(e)) {
      e = e.expression
      continue
    }
    return null
  }
  return null
}

function unwrapToArrayLiteral(expr) {
  /** @type {ts.Expression | null} */
  let e = expr || null
  while (e) {
    if (ts.isArrayLiteralExpression(e)) return e
    if (ts.isAsExpression(e) || ts.isTypeAssertionExpression(e)) {
      e = e.expression
      continue
    }
    if (ts.isParenthesizedExpression(e)) {
      e = e.expression
      continue
    }
    if (ts.isNonNullExpression(e)) {
      e = e.expression
      continue
    }
    return null
  }
  return null
}

function findFunctionDecl(sf, name) {
  let out = null
  sf.forEachChild((node) => {
    if (out) return
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) out = node
  })
  return out
}

function findVarObjectLiteral(sf, varName) {
  let out = null
  sf.forEachChild((node) => {
    if (out) return
    if (!ts.isVariableStatement(node)) return
    for (const d of node.declarationList.declarations) {
      if (ts.isIdentifier(d.name) && d.name.text === varName && d.initializer && ts.isObjectLiteralExpression(d.initializer)) {
        out = d.initializer
        return
      }
    }
  })
  return out
}

function extractStringArray(expr) {
  const arr = unwrapToArrayLiteral(expr)
  if (!arr) return null
  const out = []
  for (const el of arr.elements) {
    if (isStringLiteralLike(el)) out.push(String(el.text))
  }
  return out.length ? out : []
}

function extractStringArrayExpanded(expr, ctx, helpers) {
  if (!expr) return null

  // Unwrap casts/parens to allow `(keys as any)`
  if (ts.isAsExpression(expr) || ts.isTypeAssertionExpression(expr) || ts.isParenthesizedExpression(expr) || ts.isNonNullExpression(expr)) {
    // @ts-expect-error TS types not available in JS
    return extractStringArrayExpanded(expr.expression, ctx, helpers)
  }

  // Identifier referencing a known string[] (top-level const, param default, local const)
  if (ts.isIdentifier(expr)) {
    const key = expr.text
    if (ctx?.localStringArrays && Array.isArray(ctx.localStringArrays[key])) return ctx.localStringArrays[key]
    if (helpers?.topLevelStringArrays && Array.isArray(helpers.topLevelStringArrays[key])) return helpers.topLevelStringArrays[key]
    return null
  }

  const arr = unwrapToArrayLiteral(expr)
  if (!arr) return null

  const out = []
  for (const el of arr.elements) {
    if (isStringLiteralLike(el)) {
      out.push(String(el.text))
      continue
    }

    if (ts.isSpreadElement(el)) {
      const spread = extractStringArrayExpanded(el.expression, ctx, helpers)
      if (spread && spread.length) out.push(...spread)
      continue
    }
  }

  return out.length ? out : []
}

function extractQuickOnCanvas(fieldInit) {
  const obj = unwrapToObjectLiteral(fieldInit)
  if (!obj) return false
  for (const p of obj.properties) {
    if (!ts.isPropertyAssignment(p)) continue
    const k = getPropNameText(p.name)
    if (k !== 'quickOnCanvas') continue
    if (p.initializer.kind === ts.SyntaxKind.TrueKeyword) return true
  }
  return false
}

function buildTopLevelObjectLiteralMap(sf) {
  /** @type {Map<string, ts.ObjectLiteralExpression>} */
  const map = new Map()
  sf.forEachChild((node) => {
    if (!ts.isVariableStatement(node)) return
    for (const d of node.declarationList.declarations) {
      if (!ts.isIdentifier(d.name)) continue
      const name = d.name.text
      if (!name) continue
      if (!d.initializer) continue
      const obj = unwrapToObjectLiteral(d.initializer)
      if (!obj) continue
      map.set(name, obj)
    }
  })
  return map
}

function buildTopLevelStringArrayMap(sf) {
  /** @type {Map<string, string[]>} */
  const map = new Map()
  sf.forEachChild((node) => {
    if (!ts.isVariableStatement(node)) return
    for (const d of node.declarationList.declarations) {
      if (!ts.isIdentifier(d.name)) continue
      const name = d.name.text
      if (!name) continue
      if (!d.initializer) continue
      const arr = extractStringArray(d.initializer)
      if (!arr) continue
      map.set(name, arr)
    }
  })
  return map
}

function collectLocalStringArraysFromFunction(fn, ctx, helpers, callExpr) {
  /** @type {Record<string, string[]>} */
  const out = Object.assign({}, (ctx?.localStringArrays || {}))

  // Parameter defaults
  for (let i = 0; i < (fn?.parameters?.length || 0); i++) {
    const p = fn.parameters[i]
    if (!ts.isIdentifier(p.name)) continue
    const name = p.name.text
    if (!name) continue
    const defArr = extractStringArrayExpanded(p.initializer, null, helpers)
    if (defArr) out[name] = defArr
  }

  // Call-site argument arrays override defaults
  if (callExpr?.arguments && fn?.parameters) {
    for (let i = 0; i < Math.min(callExpr.arguments.length, fn.parameters.length); i++) {
      const arg = callExpr.arguments[i]
      const p = fn.parameters[i]
      if (!ts.isIdentifier(p.name)) continue
      const name = p.name.text
      if (!name) continue
      const arr = extractStringArrayExpanded(arg, ctx, helpers)
      if (arr) out[name] = arr
    }
  }

  // Local const arrays inside function body
  if (fn?.body?.statements) {
    for (const st of fn.body.statements) {
      if (!ts.isVariableStatement(st)) continue
      for (const d of st.declarationList.declarations) {
        if (!ts.isIdentifier(d.name)) continue
        const name = d.name.text
        if (!name) continue
        const arr = extractStringArray(d.initializer)
        if (arr) out[name] = arr
      }
    }
  }

  return out
}

function extractFieldsFromFieldsObject(fieldsObj) {
  if (!fieldsObj || !ts.isObjectLiteralExpression(fieldsObj)) return null
  const out = {}
  for (const prop of fieldsObj.properties) {
    if (!ts.isPropertyAssignment(prop)) continue
    const key = getPropNameText(prop.name)
    if (!key) continue
    const quickOnCanvas = extractQuickOnCanvas(prop.initializer)
    out[key] = { quickOnCanvas }
  }
  return out
}

function extractFieldsFromElementDef(elementObj) {
  if (!elementObj || !ts.isObjectLiteralExpression(elementObj)) return null
  for (const prop of elementObj.properties) {
    if (!ts.isPropertyAssignment(prop)) continue
    const k = getPropNameText(prop.name)
    if (k !== 'fields') continue
    return extractFieldsFromFieldsObject(prop.initializer)
  }
  return null
}

function findFieldKeysFromCommonTextFields(sf) {
  const fn = findFunctionDecl(sf, 'commonTextFields')
  const obj = findFirstReturnObjectLiteral(fn)
  return obj ? Object.keys(extractFieldsFromFieldsObject(obj) || {}) : []
}

function findFactoryFields(sf, factoryName) {
  const fn = findFunctionDecl(sf, factoryName)
  const obj = findFirstReturnObjectLiteral(fn)
  if (!obj) return null
  // factory return object has fields: { ... }
  for (const p of obj.properties) {
    if (!ts.isPropertyAssignment(p)) continue
    const k = getPropNameText(p.name)
    if (k !== 'fields') continue
    return extractFieldsFromFieldsObject(p.initializer)
  }
  return null
}

function parseCommonHeroElements(sf) {
  const fn = findFunctionDecl(sf, 'commonHeroElements')
  const obj = findFirstReturnObjectLiteral(fn)
  if (!obj) return {}

  const elements = {}
  for (const prop of obj.properties) {
    if (!ts.isPropertyAssignment(prop)) continue
    const key = getPropNameText(prop.name)
    if (!key) continue
    const fields = extractFieldsFromElementDef(prop.initializer)
    if (!fields) continue

    let kind = 'unknown'
    if (/button/i.test(key)) kind = 'button'
    else kind = 'text'

    elements[key] = { kind, fields }
  }

  return elements
}

function callIdentName(expr) {
  if (!expr || !ts.isCallExpression(expr)) return null
  const callee = expr.expression
  if (ts.isIdentifier(callee)) return callee.text
  return null
}

function resolveElementsSource(sf, expr, helpers, visitedFnNames, ctx) {
  if (!expr) return {}

  // Inline object literal
  if (ts.isObjectLiteralExpression(expr)) return parseElementsExpr(sf, expr, helpers, visitedFnNames, ctx)

  // Identifier referencing a top-level const object literal
  if (ts.isIdentifier(expr)) {
    const obj = helpers.topLevelObjectLiterals?.get(expr.text)
    if (obj) return parseElementsExpr(sf, obj, helpers, visitedFnNames, ctx)
    return {}
  }

  // CallExpression without args: commonHeaderTextElements()
  if (ts.isCallExpression(expr)) {
    const name = callIdentName(expr)
    if (!name) return {}
    if (name === 'commonHeroElements') return { ...helpers.commonHeroElements }

    // pickElements([...], source)
    if (name === 'pickElements') {
      const [keysArg, sourceArg] = expr.arguments || []
      const keys = extractStringArrayExpanded(keysArg, ctx, helpers) || []
      const source = resolveElementsSource(sf, sourceArg, helpers, visitedFnNames, ctx)
      const out = {}
      for (const k of keys) {
        if (source[k]) out[k] = source[k]
      }
      return out
    }

    // Resolve helper function returning object literal (supports args when we can evaluate string[] params)
    if (visitedFnNames?.has(name)) return {}
    visitedFnNames?.add(name)
    const fn = findFunctionDecl(sf, name)
    const obj = findFirstReturnObjectLiteral(fn)
    if (!obj) return {}

    const localStringArrays = collectLocalStringArraysFromFunction(fn, ctx, helpers, expr)
    const childCtx = { localStringArrays }
    return parseElementsExpr(sf, obj, helpers, visitedFnNames, childCtx)
  }

  return {}
}

function parseElementsExpr(sf, elementsExpr, helpers, visitedFnNames = new Set(), ctx = null) {
  // Returns map: elementKey -> { kind, fields }
  if (!elementsExpr) return {}

  // elements: commonHeroElements()
  if (ts.isCallExpression(elementsExpr)) {
    return resolveElementsSource(sf, elementsExpr, helpers, visitedFnNames, ctx)
  }

  if (!ts.isObjectLiteralExpression(elementsExpr)) return {}

  const out = {}

  for (const prop of elementsExpr.properties) {
    if (ts.isSpreadAssignment(prop)) {
      const e = prop.expression
      const resolved = resolveElementsSource(sf, e, helpers, visitedFnNames, ctx)
      if (resolved && typeof resolved === 'object') Object.assign(out, resolved)
      continue
    }

    if (ts.isPropertyAssignment(prop)) {
      const key = getPropNameText(prop.name)
      if (!key) continue

      // description: makeTextElement(...)
      if (ts.isCallExpression(prop.initializer)) {
        const name = callIdentName(prop.initializer)
        if (name === 'makeTextElement') {
          out[key] = { kind: 'text', fields: helpers.textFactoryFields }
          continue
        }
        if (name === 'makeButtonElement') {
          out[key] = { kind: 'button', fields: helpers.buttonFactoryFields }
          continue
        }
        if (name === 'makeSurfaceElement') {
          out[key] = { kind: 'surface', fields: helpers.surfaceFactoryFields }
          continue
        }
        if (name === 'makeMediaSurfaceElement') {
          out[key] = { kind: 'surface', fields: helpers.mediaSurfaceFactoryFields || helpers.surfaceFactoryFields }
          continue
        }
      }

      // inline object element
      if (ts.isObjectLiteralExpression(prop.initializer)) {
        const fields = extractFieldsFromElementDef(prop.initializer)
        if (fields) {
          let kind = 'unknown'
          if (/button/i.test(key)) kind = 'button'
          else kind = 'text'
          out[key] = { kind, fields }
        }
      }
    }
  }

  return out
}

function parseEntryFunction(sf, fnName, entryCallExpr, helpers) {
  const fn = findFunctionDecl(sf, fnName)
  const obj = findFirstReturnObjectLiteral(fn)
  if (!obj) return null

  const localStringArrays = collectLocalStringArraysFromFunction(fn, null, helpers, entryCallExpr)
  const ctx = { localStringArrays }

  let order = []
  let elementsExpr = null

  for (const p of obj.properties) {
    if (!ts.isPropertyAssignment(p)) continue
    const k = getPropNameText(p.name)
    if (k === 'order') order = extractStringArrayExpanded(p.initializer, ctx, helpers) || []
    if (k === 'elements') elementsExpr = p.initializer
  }

  const elementsResolved = parseElementsExpr(sf, elementsExpr, helpers, new Set(), ctx)

  // If order is dynamic and we couldn't resolve it, fall back to resolved element keys.
  if (!order.length && elementsResolved && typeof elementsResolved === 'object') {
    order = Object.keys(elementsResolved)
  }

  const elements = {}
  for (const k of order) {
    if (elementsResolved[k]) elements[k] = elementsResolved[k]
    else elements[k] = { kind: 'unknown', fields: {} }
  }

  return { order, elements }
}

function listContractBlockIds({ only, silent }) {
  if (only) return [only]
  if (!exists(BLOCKS_DIR)) return []

  // Keep a tiny progress signal to avoid the “hang” feeling on slow FS.
  // Disabled via --silent.
  const out = []
  const ents = fs.readdirSync(BLOCKS_DIR, { withFileTypes: true })
  let i = 0
  for (const ent of ents) {
    i++
    if (!ent.isDirectory()) continue
    const dirName = ent.name
    if (!dirName || dirName.startsWith('_') || dirName.startsWith('.')) continue
    const indexPath = path.join(BLOCKS_DIR, dirName, 'index.ts')
    if (!exists(indexPath)) continue
    const src = readText(indexPath)
    if (/\btags\s*:\s*\[[\s\S]*?['"]contract['"][\s\S]*?\]/m.test(src)) out.push(dirName)

    // Print very sparse progress: once every 50 dirs.
    // (Do not reference args here; caller controls --silent.)
    if (!silent && i % 50 === 0) console.log(`[gen:overrides-manifest] Scanning blocks… ${i}/${ents.length}`)
  }
  return out
}

function main() {
  const args = parseArgs(process.argv.slice(2))

  if (!args.silent) {
    console.log('[gen:overrides-manifest] Start')
  }

  if (!exists(REGISTRY_PATH)) {
    console.error(`[gen:overrides-manifest] Not found: ${path.relative(ROOT, REGISTRY_PATH)}`)
    process.exit(2)
  }

  if (!args.silent && !args.only) {
    console.log('[gen:overrides-manifest] Scanning contract blocks…')
  }
  const contractBlockIds = listContractBlockIds({ only: args.only, silent: args.silent })
  if (!args.silent) {
    console.log(`[gen:overrides-manifest] Contract blocks: ${contractBlockIds.length}`)
  }

  const src = readText(REGISTRY_PATH)
  const sf = ts.createSourceFile(REGISTRY_PATH, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)

  const registryObj = findVarObjectLiteral(sf, 'blockOverridesRegistry')
  if (!registryObj) {
    console.error('[gen:overrides-manifest] Cannot find blockOverridesRegistry object')
    process.exit(2)
  }

  const topLevelObjectLiterals = buildTopLevelObjectLiteralMap(sf)

  const commonHeroElements = parseCommonHeroElements(sf)
  const textFieldKeys = findFieldKeysFromCommonTextFields(sf)

  const buttonFactoryFields = findFactoryFields(sf, 'makeButtonElement')
  const surfaceFactoryFields = findFactoryFields(sf, 'makeSurfaceElement')
  const mediaSurfaceFactoryFields = findFactoryFields(sf, 'makeMediaSurfaceElement')

  const textFactoryFields = {}
  for (const k of textFieldKeys) textFactoryFields[k] = { quickOnCanvas: true } // commonTextFields all marked quickOnCanvas in registry

  const helpers = {
    commonHeroElements,
    textFactoryFields,
    buttonFactoryFields: buttonFactoryFields || {},
    surfaceFactoryFields: surfaceFactoryFields || {},
    mediaSurfaceFactoryFields: mediaSurfaceFactoryFields || {},
    topLevelObjectLiterals,
    topLevelStringArrays: Object.fromEntries(buildTopLevelStringArrayMap(sf)),
  }

  const blocks = {}

  for (const prop of registryObj.properties) {
    if (!ts.isPropertyAssignment(prop)) continue
    const blockId = getPropNameText(prop.name)
    if (!blockId) continue
    if (!contractBlockIds.includes(blockId)) continue

    const init = prop.initializer
    const fnName = callIdentName(init)
    if (!fnName) {
      blocks[blockId] = { error: 'unsupported_registry_initializer' }
      continue
    }

    const entry = parseEntryFunction(sf, fnName, ts.isCallExpression(init) ? init : null, helpers)
    if (!entry) {
      blocks[blockId] = { error: `entry_function_not_found_or_unparsable:${fnName}` }
      continue
    }

    blocks[blockId] = {
      entryFn: fnName,
      order: entry.order,
      elements: entry.elements,
    }
  }

  const manifest = {
    version: 1,
    source: path.relative(ROOT, REGISTRY_PATH),
    contractOnly: true,
    contractBlocks: contractBlockIds,
    standard: {
      requiredElements: ['title', 'subtitle'],
      requiredQuickFieldsByKind: {
        text: ['fontSizePx', 'color'],
        button: ['link', 'bgColor', 'textColor'],
      },
      allowedFieldsByKind: {
        text: textFieldKeys,
        button: Object.keys(helpers.buttonFactoryFields || {}),
        surface: Array.from(
          new Set([
            ...Object.keys(helpers.surfaceFactoryFields || {}),
            ...Object.keys(helpers.mediaSurfaceFactoryFields || {}),
          ])
        ),
      },
    },
    blocks,
  }

  ensureDir(path.dirname(OUT_PATH))
  fs.writeFileSync(OUT_PATH, args.pretty ? JSON.stringify(manifest, null, 2) + '\n' : JSON.stringify(manifest), 'utf8')

  if (!args.silent) {
    const count = Object.keys(blocks).length
    console.log(`[gen:overrides-manifest] Wrote ${path.relative(ROOT, OUT_PATH)} (${count} contract blocks)`) 
  }
}

main()
