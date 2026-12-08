import fs from 'node:fs/promises'
import path from 'node:path'

const RUNTIME_PATH = path.resolve('scripts/export-runtime/site.js')

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

function assertValidBrowserRuntimeJs(code, sourcePath) {
  const src = String(code || '')
  assert(src.trim().length > 0, `Runtime is empty: ${sourcePath}`)

  try {
    // Fail-fast: ensure browser JS is syntactically valid.
    // eslint-disable-next-line no-new-func
    new Function(src)
  } catch (e) {
    const details = e && e.message ? e.message : String(e)
    throw new Error(`Invalid browser runtime JS (${sourcePath}): ${details}`)
  }
}

const code = await fs.readFile(RUNTIME_PATH, 'utf8')
assertValidBrowserRuntimeJs(code, RUNTIME_PATH)

// Lightweight sanity checks for expected features.
const requiredSnippets = [
  'function initMenus',
  'function initProductCardGalleries',
  'function initOverlays',
  'function initProductsCatalogFilters',
  'function initPricingCalculators',
]

for (const snippet of requiredSnippets) {
  assert(code.includes(snippet), `Runtime missing expected snippet: ${snippet}`)
}

console.log(`OK: runtime syntax + feature checks passed (${RUNTIME_PATH})`)
