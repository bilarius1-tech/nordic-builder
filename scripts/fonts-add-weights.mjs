import fs from 'fs-extra'
import path from 'node:path'

const ROOT = process.cwd()

function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) continue
    const key = a.slice(2)
    const next = argv[i + 1]
    if (!next || next.startsWith('--')) {
      out[key] = true
      continue
    }
    out[key] = next
    i++
  }
  return out
}

function uniqSorted(nums) {
  return Array.from(new Set(nums)).sort((a, b) => a - b)
}

function findFamilyBlockRanges(css, family) {
  const comment = `/* ${family} */`
  const start = css.indexOf(comment)
  if (start === -1) return null

  // find the end of this family section: next "/* " comment or EOF
  const next = css.indexOf('\n/* ', start + comment.length)
  const end = next === -1 ? css.length : next
  return { start, end }
}

function parseExistingFaces(sectionCss, family) {
  const faces = []
  const blocks = sectionCss.match(/@font-face\s*\{[^}]*\}/g) || []
  for (const block of blocks) {
    const famMatch = block.match(/font-family\s*:\s*['"]([^'"]+)['"]/)
    if (!famMatch || famMatch[1].trim() !== family) continue

    const weightMatch = block.match(/font-weight\s*:\s*([^;]+);/)
    const srcMatch = block.match(/src\s*:\s*url\('\@fontsource\/([^/]+)\/files\/([^']+\.woff2)'\)\s*format\('woff2'\)\s*;/)
    const urMatch = block.match(/unicode-range\s*:\s*([^;]+);/)
    if (!weightMatch || !srcMatch || !urMatch) continue

    const pkg = srcMatch[1]
    const fileName = srcMatch[2]
    const unicodeRange = urMatch[1].trim()

    const fileRe = new RegExp(`^${pkg}-(.+?)-(\\d+)-([a-z]+)\\.woff2$`, 'i')
    const m = fileName.match(fileRe)
    if (!m) continue

    const subset = m[1]
    const weight = Number.parseInt(m[2], 10)
    const style = String(m[3] || 'normal')

    faces.push({ pkg, subset, weight, style, unicodeRange })
  }
  return faces
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const family = String(args.family || '').trim()
  const weightsRaw = String(args.weights || '').trim()
  const target = String(args.target || 'extra')

  if (!family) {
    console.error('Usage: node scripts/fonts-add-weights.mjs --family "Unbounded" --weights 300,500 [--target extra|core]')
    process.exit(1)
  }

  const weights = uniqSorted(
    weightsRaw
      .split(',')
      .map((x) => Number.parseInt(String(x).trim(), 10))
      .filter((n) => Number.isFinite(n))
  )

  if (!weights.length) {
    console.error('No weights provided. Example: --weights 300,500')
    process.exit(1)
  }

  const cssFile =
    target === 'core'
      ? path.join(ROOT, 'frontend/src/fonts.css')
      : path.join(ROOT, 'frontend/src/fonts.extra.generated.css')

  const cssExists = await fs.pathExists(cssFile)
  if (!cssExists) {
    console.error('CSS file not found:', cssFile)
    process.exit(1)
  }

  const css = await fs.readFile(cssFile, 'utf8')
  const range = findFamilyBlockRanges(css, family)
  if (!range) {
    console.error(`Family section not found in ${path.relative(ROOT, cssFile)}: /* ${family} */`)
    process.exit(1)
  }

  const section = css.slice(range.start, range.end)
  const faces = parseExistingFaces(section, family)
  if (!faces.length) {
    console.error(`No existing @font-face entries found for family ${family} in target file.`)
    process.exit(1)
  }

  const pkg = faces[0].pkg
  const subsetMeta = new Map()
  for (const f of faces) {
    const key = `${f.subset}::${f.style}`
    if (!subsetMeta.has(key)) subsetMeta.set(key, { subset: f.subset, style: f.style, unicodeRange: f.unicodeRange })
  }

  const existingKeys = new Set(faces.map((f) => `${f.subset}::${f.weight}::${f.style}`))

  const toAdd = []
  for (const w of weights) {
    for (const meta of subsetMeta.values()) {
      const key = `${meta.subset}::${w}::${meta.style}`
      if (existingKeys.has(key)) continue

      const fileName = `${pkg}-${meta.subset}-${w}-${meta.style}.woff2`
      const filePath = path.join(ROOT, `node_modules/@fontsource/${pkg}/files/${fileName}`)
      const exists = await fs.pathExists(filePath)
      if (!exists) {
        console.warn(`[fonts-add-weights] Missing file, skip: ${fileName}`)
        continue
      }

      toAdd.push({ pkg, subset: meta.subset, weight: w, style: meta.style, unicodeRange: meta.unicodeRange })
    }
  }

  if (!toAdd.length) {
    console.log('[fonts-add-weights] Nothing to add.')
    return
  }

  // Insert after the family comment line.
  const comment = `/* ${family} */`
  const commentPos = section.indexOf(comment)
  const insertPos = range.start + commentPos + comment.length

  const lines = toAdd
    .sort((a, b) => a.weight - b.weight || a.subset.localeCompare(b.subset))
    .map(
      (x) =>
        `\n@font-face { font-family: '${family}'; font-style: ${x.style}; font-weight: ${x.weight}; font-display: swap; src: url('@fontsource/${x.pkg}/files/${x.pkg}-${x.subset}-${x.weight}-${x.style}.woff2') format('woff2'); unicode-range: ${x.unicodeRange}; }`
    )
    .join('')

  const nextCss = css.slice(0, insertPos) + lines + css.slice(insertPos)
  await fs.writeFile(cssFile, nextCss, 'utf8')

  console.log(`[fonts-add-weights] Added ${toAdd.length} @font-face entries to ${path.relative(ROOT, cssFile)} for ${family}: ${weights.join(', ')}`)
}

main().catch((err) => {
  console.error('[fonts-add-weights] Failed:', err)
  process.exit(1)
})
