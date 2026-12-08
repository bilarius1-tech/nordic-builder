#!/usr/bin/env node
import path from 'path'
import fs from 'fs-extra'
import archiver from 'archiver'
import os from 'os'
import AdmZip from 'adm-zip'
import xss from 'xss'

import { auditExport } from './audit-export.mjs'
import { validateHeadingTag } from './export/utils.mjs'

// Модульная система экспортёров блоков
import { renderBlock as renderFromRegistry, registry } from './export/index.mjs'
// Загружаем все модули экспортёров напрямую для гарантии их регистрации
import './export/blocks/hero.mjs'
import './export/blocks/advantages.mjs'
import './export/blocks/steps.mjs'
import './export/blocks/faq.mjs'
import './export/blocks/text.mjs'
import './export/blocks/gallery.mjs'
import './export/blocks/products.mjs'
import './export/blocks/pricing.mjs'
import './export/blocks/features.mjs'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const distDir = path.join(root, 'dist')
const outDir = path.join(root, 'exports')
await fs.ensureDir(outDir)

async function maybeCopySelfHostedFonts({ distDirPath }) {
  const srcFontsDir = path.join(root, 'fonts')
  if (!(await fs.pathExists(srcFontsDir))) return false
  const dstFontsDir = path.join(distDirPath, 'assets', 'fonts')
  if (await fs.pathExists(dstFontsDir)) return true
  await fs.ensureDir(path.join(distDirPath, 'assets'))
  await fs.copy(srcFontsDir, dstFontsDir)
  return true
}

const ts = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
let outZip = path.join(outDir, `site-${ts}.zip`)

if (!(await fs.pathExists(distDir))) {
  console.error('❌ dist/ не найден. Сначала выполните `npm run build`.')
  process.exit(1)
}

function getArgValue(name, short) {
  const idxLong = process.argv.indexOf(`--${name}`)
  if (idxLong !== -1) return process.argv[idxLong + 1]
  if (short) {
    const idxShort = process.argv.indexOf(`-${short}`)
    if (idxShort !== -1) return process.argv[idxShort + 1]
  }
  return null
}

function hasFlag(name, short) {
  if (process.argv.includes(`--${name}`)) return true
  if (short && process.argv.includes(`-${short}`)) return true
  return false
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function stripQueryHash(u) {
  const raw = String(u || '')
  const idxQ = raw.indexOf('?')
  const idxH = raw.indexOf('#')
  const cut = idxQ === -1 ? idxH : idxH === -1 ? idxQ : Math.min(idxQ, idxH)
  return cut === -1 ? raw : raw.slice(0, cut)
}

function ensureAttrInTag(tag, attr, value) {
  const rx = new RegExp(`\\b${attr}\\s*=`, 'i')
  if (rx.test(tag)) return tag
  return String(tag).replace(/^<img\b/i, `<img ${attr}=\"${escapeHtml(value)}\"`)
}

function setOrReplaceAttrInTag(tag, attr, value) {
  const rx = new RegExp(`\\b${attr}\\s*=\\s*(["'])([\\s\\S]*?)\\1`, 'i')
  const val = escapeHtml(value)
  if (rx.test(tag)) return String(tag).replace(rx, `${attr}=\"${val}\"`)
  return String(tag).replace(/^<img\b/i, `<img ${attr}=\"${val}\"`)
}

function hasAttr(tag, attr) {
  return new RegExp(`\\b${attr}\\s*=`, 'i').test(String(tag))
}

function isLocalImgSrc(src) {
  const s = String(src || '').trim()
  if (!s) return false
  if (/^(https?:)?\/\//i.test(s)) return false
  if (/^data:/i.test(s)) return false
  if (/^blob:/i.test(s)) return false
  return true
}

function isRasterExt(p) {
  const ext = path.extname(String(p || '').toLowerCase())
  return ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.webp' || ext === '.gif'
}

function isResponsiveRasterExt(p) {
  const ext = path.extname(String(p || '').toLowerCase())
  // GIF пропускаем (не хотим превращать анимацию в статичную картинку)
  return ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.webp'
}

function resolveImgFsPath({ distDirPath, htmlFilePath, src }) {
  const raw = stripQueryHash(String(src || '').trim())
  if (!raw) return null
  const fromDir = path.dirname(htmlFilePath)
  if (raw.startsWith('/')) return path.join(distDirPath, raw.replace(/^\/+/, ''))
  return path.resolve(fromDir, raw)
}

function urlForVariant({ htmlFilePath, variantFsPath, distDirPath, originalSrc }) {
  const src = String(originalSrc || '').trim()
  if (src.startsWith('/')) {
    const relFromDist = normalizeSlashes(path.relative(distDirPath, variantFsPath))
    return '/' + relFromDist.replace(/^\/+/, '')
  }

  const rel = normalizeSlashes(path.relative(path.dirname(htmlFilePath), variantFsPath))
  return rel.startsWith('.') ? rel : `./${rel}`
}

async function safeReadUtf8(filePath) {
  try {
    return await fs.readFile(filePath, 'utf8')
  } catch {
    return null
  }
}

function assertValidBrowserRuntimeJs(code, sourcePath) {
  const s = String(code || '')
  if (!s.trim()) return
  try {
    // eslint-disable-next-line no-new-func
    new Function(`${s}\n//# sourceURL=${String(sourcePath || 'site.js')}`)
  } catch (e) {
    const msg = e && typeof e === 'object' && 'message' in e ? String(e.message) : String(e)
    throw new Error(`Nordic Builder export: site.js contains a syntax error (${sourcePath}): ${msg}`)
  }
}

async function listFilesRecursive(dirPath) {
  const out = []
  const entries = await fs.readdir(dirPath, { withFileTypes: true })
  for (const e of entries) {
    const full = path.join(dirPath, e.name)
    if (e.isDirectory()) {
      out.push(...(await listFilesRecursive(full)))
    } else {
      out.push(full)
    }
  }
  return out
}

function tryReplaceRootDivContent(html, innerHtml) {
  const s = String(html || '')
  const m = s.match(/<div\b[^>]*\bid=("|')root\1[^>]*>/i)
  if (!m || m.index == null) return { html: s, replaced: false }

  const openStart = m.index
  const openTag = m[0]
  const openEnd = openStart + openTag.length

  const rx = /<\/?div\b[^>]*>/gi
  rx.lastIndex = openEnd

  let depth = 1
  while (true) {
    const t = rx.exec(s)
    if (!t) return { html: s, replaced: false }
    const token = t[0]
    if (/^<div\b/i.test(token)) depth++
    else if (/^<\/div\b/i.test(token)) depth--

    if (depth === 0) {
      const closeStart = t.index
      const next = s.slice(0, openEnd) + `\n${String(innerHtml || '')}\n` + s.slice(closeStart)
      return { html: next, replaced: true }
    }
  }
}

async function removeNonProjectHtmlRoutes({ distDirPath, allowedHtmlRelPaths }) {
  const allowed = new Set(Array.isArray(allowedHtmlRelPaths) ? allowedHtmlRelPaths : [...(allowedHtmlRelPaths || [])])
  // Always keep root index.html if present.
  allowed.add('index.html')

  const files = await listFilesRecursive(distDirPath)
  const htmlFiles = files.filter((fp) => path.extname(fp).toLowerCase() === '.html')

  for (const fp of htmlFiles) {
    const rel = normalizeSlashes(path.relative(distDirPath, fp))
    if (allowed.has(rel)) continue
    await fs.remove(fp)
  }

  // Cleanup: remove empty directories left behind (so ZIP doesn't contain empty platform routes).
  const pruneEmptyDirs = async (dirPath, isRoot = false) => {
    let entries
    try {
      entries = await fs.readdir(dirPath, { withFileTypes: true })
    } catch {
      return false
    }

    for (const e of entries) {
      if (!e.isDirectory()) continue
      await pruneEmptyDirs(path.join(dirPath, e.name), false)
    }

    // Re-check after pruning children.
    try {
      const after = await fs.readdir(dirPath)
      if (!isRoot && after.length === 0) {
        await fs.rmdir(dirPath)
        return true
      }
    } catch {
      // ignore
    }
    return false
  }

  await pruneEmptyDirs(distDirPath, true)
}

async function moveRootImagesToMedia({ distDirPath }) {
  const mediaDir = path.join(distDirPath, 'media')
  await fs.ensureDir(mediaDir)

  const entries = await fs.readdir(distDirPath, { withFileTypes: true })
  const moved = []

  for (const e of entries) {
    if (!e.isFile()) continue
    const name = e.name
    const lower = name.toLowerCase()
    if (lower === 'index.html' || lower === 'robots.txt' || lower === 'sitemap.xml') continue
    if (lower.startsWith('favicon')) continue
    if (!isRasterExt(name)) continue

    const from = path.join(distDirPath, name)
    let to = path.join(mediaDir, name)

    if (await fs.pathExists(to)) {
      const stem = path.basename(name, path.extname(name))
      const ext = path.extname(name)
      let n = 2
      while (await fs.pathExists(to)) {
        to = path.join(mediaDir, `${stem}-${n}${ext}`)
        n++
      }
    }

    await fs.move(from, to)
    moved.push({ fromName: name, toName: path.basename(to) })
  }

  if (moved.length === 0) return

  // Rewrite references across dist text files
  const files = await listFilesRecursive(distDirPath)
  const textExt = new Set(['.html', '.css', '.js', '.mjs', '.json', '.txt', '.xml'])
  for (const fp of files) {
    const ext = path.extname(fp).toLowerCase()
    if (!textExt.has(ext)) continue
    const raw = await safeReadUtf8(fp)
    if (raw == null) continue

    let next = raw
    for (const m of moved) {
      const fromUrl = `/${m.fromName}`
      const toFs = path.join(mediaDir, m.toName)
      const rel = normalizeSlashes(path.relative(path.dirname(fp), toFs))
      const toUrl = rel.startsWith('.') ? rel : `./${rel}`
      // conservative-ish: quoted and url() usages
      next = next
        .replace(new RegExp(`(["'\\(])${fromUrl.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}(?=["'\\)#?])`, 'g'), `$1${toUrl}`)
        .replace(new RegExp(`url\\(\\s*${fromUrl.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}\\s*\\)`, 'g'), `url(${toUrl})`)
    }

    if (next !== raw) {
      await fs.writeFile(fp, next, 'utf8')
    }
  }
}

async function makeDistPortable({ distDirPath }) {
  // Make the exported dist usable via file:// by:
  // 1) removing crossorigin (can block local CSS/fonts)
  // 2) rewriting root-absolute URLs (/assets/...) to relative (assets/...)
  const files = await listFilesRecursive(distDirPath)
  const htmlFiles = files.filter((fp) => path.extname(fp).toLowerCase() === '.html')

  for (const fp of htmlFiles) {
    const raw = await safeReadUtf8(fp)
    if (raw == null) continue

    let next = raw

    // remove crossorigin from local file context
    next = next.replace(/\scrossorigin(?:=("[^"]*"|'[^']*'|[^\s>]+))?/gi, '')

    // rewrite href/src that start from /
    next = next.replace(/\b(href|src)=("|')\/(?!\/)([^"']+)\2/gi, (_m, attr, q, url) => {
      return `${attr}=${q}${url}${q}`
    })

    // rewrite url(/...) in inline styles
    next = next.replace(/url\(\s*\/(?!\/)([^\)\s]+)\s*\)/gi, (_m, url) => `url(${url})`)

    if (next !== raw) await fs.writeFile(fp, next, 'utf8')
  }

  // Rewrite url(/assets/...) and url(/fonts/...) in emitted CSS to relative.
  const cssFiles = files.filter((fp) => path.extname(fp).toLowerCase() === '.css')
  for (const fp of cssFiles) {
    const raw = await safeReadUtf8(fp)
    if (raw == null) continue

    const cssDir = path.dirname(fp)

    const assetsDirFs = path.join(distDirPath, 'assets')
    const assetsRel = normalizeSlashes(path.relative(cssDir, assetsDirFs))
    const assetsBase = assetsRel ? (assetsRel.startsWith('.') ? assetsRel : `./${assetsRel}`) : '.'

    const fontsDirFs = path.join(distDirPath, 'fonts')
    const fontsRel = normalizeSlashes(path.relative(cssDir, fontsDirFs))
    const fontsBase = fontsRel ? (fontsRel.startsWith('.') ? fontsRel : `./${fontsRel}`) : '.'

    let next = raw
    next = next.replace(/url\(\s*\/assets\//g, `url(${assetsBase}/`)
    next = next.replace(/url\(\s*\/fonts\//g, `url(${fontsBase}/`)

    if (next !== raw) await fs.writeFile(fp, next, 'utf8')
  }
}

function isLikelyLocalUrlRef(ref) {
  const s = String(ref || '').trim()
  if (!s) return false
  if (s.startsWith('#')) return false
  if (s.startsWith('//')) return false
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return false
  return true
}

function normalizeAndResolveRef({ ref, fromFilePath, distDirPath }) {
  const raw = stripQueryHash(String(ref || '').trim())
  if (!isLikelyLocalUrlRef(raw)) return null

  const abs = raw.startsWith('/')
    ? path.join(distDirPath, raw.replace(/^\/+/, ''))
    : path.resolve(path.dirname(fromFilePath), raw)

  const rel = path.relative(distDirPath, abs)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null
  return abs
}

function extractLocalRefsFromText({ content, ext }) {
  const s = String(content || '')
  const out = []

  // HTML attrs
  if (ext === '.html') {
    const rxAttr = /\b(?:src|href)\s*=\s*(["'])([^"']+)\1/gi
    for (const m of s.matchAll(rxAttr)) out.push(m[2])
    const rxSrcset = /\bsrcset\s*=\s*(["'])([^"']+)\1/gi
    for (const m of s.matchAll(rxSrcset)) {
      const raw = String(m[2] || '')
      // split: url [space] size,
      for (const part of raw.split(',')) {
        const u = part.trim().split(/\s+/)[0]
        if (u) out.push(u)
      }
    }
  }

  // CSS url(...)
  if (ext === '.css') {
    const rxUrl = /url\(\s*(["']?)([^"')\s]+)\1\s*\)/gi
    for (const m of s.matchAll(rxUrl)) out.push(m[2])
  }

  // JS imports + asset URLs
  if (ext === '.js' || ext === '.mjs') {
    const rxImportFrom = /\bimport\s+[\s\S]*?\sfrom\s*(["'])([^"']+)\1/g
    for (const m of s.matchAll(rxImportFrom)) out.push(m[2])
    const rxImportBare = /\bimport\s*(["'])([^"']+)\1/g
    for (const m of s.matchAll(rxImportBare)) out.push(m[2])
    const rxImportDyn = /\bimport\(\s*(["'])([^"']+)\1\s*\)/g
    for (const m of s.matchAll(rxImportDyn)) out.push(m[2])
    const rxNewUrl = /new\s+URL\(\s*(["'])([^"']+)\1\s*,\s*import\.meta\.url\s*\)/g
    for (const m of s.matchAll(rxNewUrl)) out.push(m[2])

    // Vite/Rollup often keeps chunk urls in string arrays (e.g. __vite__mapDeps).
    // Be conservative: only collect strings that clearly look like local paths.
    const rxLikelyPath = /(["'])((?:\/?assets\/|\.{1,2}\/)[^"']+?\.(?:js|mjs|css|json|png|jpe?g|webp|gif|svg|woff2?|ttf|otf))(?:[?#][^"']*)?\1/gi
    for (const m of s.matchAll(rxLikelyPath)) out.push(m[2])
  }

  return out
}

async function pruneUnusedDistAssets({ distDirPath }) {
  const assetsDir = path.join(distDirPath, 'assets')
  if (!(await fs.pathExists(assetsDir))) return { removed: 0, kept: 0 }

  const files = await listFilesRecursive(distDirPath)
  const seedFiles = files.filter((fp) => {
    const ext = path.extname(fp).toLowerCase()
    return ext === '.html'
  })

  const scanned = new Set()
  const keep = new Set()
  const queue = [...seedFiles]
  for (const f of seedFiles) keep.add(f)

  const scanableExt = new Set(['.html', '.css', '.js', '.mjs'])

  while (queue.length) {
    const fp = queue.pop()
    if (!fp || scanned.has(fp)) continue
    scanned.add(fp)

    const ext = path.extname(fp).toLowerCase()
    if (!scanableExt.has(ext)) continue

    const raw = await safeReadUtf8(fp)
    if (raw == null) continue

    const refs = extractLocalRefsFromText({ content: raw, ext })
    for (const ref of refs) {
      const abs = normalizeAndResolveRef({ ref, fromFilePath: fp, distDirPath })
      if (!abs) continue
      try {
        const st = await fs.stat(abs)
        if (!st.isFile()) continue
      } catch {
        continue
      }
      if (keep.has(abs)) continue
      keep.add(abs)
      if (scanableExt.has(path.extname(abs).toLowerCase())) queue.push(abs)
    }
  }

  // Delete only unused build artifacts (JS/CSS/maps). Keep other assets intact.
  const pruneExt = new Set(['.js', '.css', '.map', '.mjs'])
  const assetFiles = (await listFilesRecursive(assetsDir)).filter((fp) => pruneExt.has(path.extname(fp).toLowerCase()))

  let removed = 0
  for (const fp of assetFiles) {
    if (keep.has(fp)) continue
    await fs.remove(fp)
    removed++
  }

  return { removed, kept: keep.size }
}

function guessSizesForImgTag(tag) {
  const t = String(tag || '')

  const getAttr = (name) => {
    const m = t.match(new RegExp(`\\b${name}\\s*=\\s*(["'])([^"']*)\\1`, 'i'))
    return m?.[2] ? String(m[2]) : ''
  }

  const role = getAttr('data-nb-img-role')
  const grid = getAttr('data-nb-catalog-grid')
  const colsRaw = getAttr('data-nb-cols')
  const cols = colsRaw ? Number(colsRaw) : NaN

  // Main image on product page blocks
  if (role === 'product-main') {
    return '(max-width: 1023px) 100vw, 50vw'
  }

  if (role === 'product-cover') {
    const c = Number.isFinite(cols) ? Math.max(1, Math.min(6, Math.round(cols))) : NaN
    if (grid === 'mobile') {
      if (c >= 2) return '(max-width: 767px) 50vw, 50vw'
      return '(max-width: 767px) 100vw, 100vw'
    }
    if (grid === 'desktop') {
      if (c === 1) return '(max-width: 767px) 100vw, 100vw'
      if (c === 2) return '(max-width: 767px) 100vw, 50vw'
      if (c === 3) return '(max-width: 767px) 100vw, 33vw'
      if (c === 4) return '(max-width: 767px) 100vw, 25vw'
      if (c === 5) return '(max-width: 767px) 100vw, 20vw'
      if (c === 6) return '(max-width: 767px) 100vw, 16vw'
      return '(max-width: 767px) 100vw, 33vw'
    }
    // generic product cover fallback
    return '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px'
  }

  // cover images in cards
  if (/object-cover/.test(t)) {
    return '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px'
  }
  return '(max-width: 640px) 100vw, 1140px'
}

function addLcpHintToHeroImage(html) {
  const s = String(html || '')
  // If user/dev already hinted, keep as-is.
  if (/\bdata-nb-lcp\s*=\s*(["'])1\1/i.test(s)) return s

  // Find the first <section> that looks like a hero block.
  const rxSectionOpen = /<section\b[^>]*>/gi
  let m
  while ((m = rxSectionOpen.exec(s))) {
    const openTag = m[0]
    const classMatch = openTag.match(/\bclass\s*=\s*(["'])([^"']*)\1/i)
    const cls = classMatch?.[2] ? String(classMatch[2]) : ''
    if (!/(^|\s)nb-hero-|\bhero\b|\bhero-/.test(cls)) continue

    const startIdx = m.index + openTag.length
    const closeIdx = s.indexOf('</section>', startIdx)
    if (closeIdx === -1) return s

    const inner = s.slice(startIdx, closeIdx)
    const imgMatch = inner.match(/<img\b[^>]*>/i)
    if (!imgMatch) return s

    const imgTag = imgMatch[0]
    if (/\bdata-nb-lcp\s*=\s*(["'])1\1/i.test(imgTag)) return s

    const hinted = imgTag.replace(/<img\b/i, '<img data-nb-lcp="1"')
    const innerIdx = inner.indexOf(imgTag)
    if (innerIdx === -1) return s

    return s.slice(0, startIdx + innerIdx) + hinted + s.slice(startIdx + innerIdx + imgTag.length)
  }
  return s
}

function extractFirstHeroBackgroundImageSrc(html) {
  const s = String(html || '')
  const rxSectionOpen = /<section\b[^>]*>/gi
  let m
  while ((m = rxSectionOpen.exec(s))) {
    const openTag = m[0]
    const classMatch = openTag.match(/\bclass\s*=\s*(["'])([^"']*)\1/i)
    const cls = classMatch?.[2] ? String(classMatch[2]) : ''
    if (!/(^|\s)nb-hero-|\bhero\b|\bhero-/.test(cls)) continue

    const styleMatch = openTag.match(/\bstyle\s*=\s*(["'])([^"']*)\1/i)
    const style = styleMatch?.[2] ? String(styleMatch[2]) : ''
    if (!style) return ''

    // Find first url(...) in inline style.
    const urlMatch = style.match(/url\(([^)]+)\)/i)
    if (!urlMatch?.[1]) return ''
    const raw = String(urlMatch[1]).trim().replace(/^['"]|['"]$/g, '')
    return raw
  }
  return ''
}

async function enhanceHtmlImages({ html, htmlFilePath, distDirPath, sharpLib, cache }) {
  if (!sharpLib) return { html, lcp: null }

  // Make hero blocks explicitly win LCP selection.
  html = addLcpHintToHeroImage(html)

  const heroBgSrc = extractFirstHeroBackgroundImageSrc(html)

  let lcp = null
  const candidates = []

  // First pass: build candidates with metadata and variants
  const imgTags = String(html).match(/<img\b[^>]*>/gi) || []
  for (const tag of imgTags) {
    const srcMatch = String(tag).match(/\bsrc\s*=\s*(["'])([^"']+)\1/i)
    const src = srcMatch?.[2] ? String(srcMatch[2]).trim() : ''
    if (!isLocalImgSrc(src)) continue

    const fsPath = resolveImgFsPath({ distDirPath, htmlFilePath, src })
    if (!fsPath) continue
    const cleanFsPath = fsPath
    if (!(await fs.pathExists(cleanFsPath))) continue
    if (!isResponsiveRasterExt(cleanFsPath)) continue

    let meta
    try {
      meta = await sharpLib(cleanFsPath).metadata()
    } catch {
      continue
    }

    const width = Number(meta?.width || 0)
    const height = Number(meta?.height || 0)
    if (!width || !height) continue

    const area = width * height
    candidates.push({ tag, src, fsPath: cleanFsPath, width, height, area })
  }

  // pick LCP-ish: score candidates (prefer explicit hints, then early+large, avoid tiny/avatars/icons)
  const scoreCandidate = (c, idx) => {
    const tag = String(c?.tag || '')
    const getAttr = (name) => {
      const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*(["'])([^"']*)\\1`, 'i'))
      return m?.[2] ? String(m[2]) : ''
    }

    const cls = getAttr('class')
    const role = getAttr('data-nb-img-role')
    const lcpHint = getAttr('data-nb-lcp') === '1'

    // hard avoid tiny icons
    if (c.width < 180 || c.height < 180) return -1e9
    if (/rounded-full/.test(cls) || /avatar/i.test(cls) || /icon/i.test(cls)) return -1e9

    let score = 0
    if (lcpHint) score += 1e9

    // earlier is better
    score += 5000 / Math.max(1, idx + 1)

    // larger is better (but cap)
    score += Math.min(c.area, 6000000) / 4000
    if (c.width >= 1200) score += 120
    if (c.width >= 900) score += 60

    // deprioritize catalog thumbnails when page has a hero
    if (role === 'product-cover') score -= 120

    // prefer cover-like images a bit
    if (/object-cover/.test(tag)) score += 10

    return score
  }

  // If hero uses background-image and it's local, treat it as a strong LCP candidate.
  if (heroBgSrc && isLocalImgSrc(heroBgSrc)) {
    const fsPath = resolveImgFsPath({ distDirPath, htmlFilePath, src: heroBgSrc })
    if (fsPath && (await fs.pathExists(fsPath)) && isResponsiveRasterExt(fsPath)) {
      try {
        const meta = await sharpLib(fsPath).metadata()
        const width = Number(meta?.width || 0)
        const height = Number(meta?.height || 0)
        if (width && height) {
          lcp = { tag: '', src: heroBgSrc, fsPath, width, height, area: width * height }
        }
      } catch {
        // ignore
      }
    }
  }

  if (!lcp && candidates.length) {
    let best = candidates[0]
    let bestScore = scoreCandidate(best, 0)
    for (let i = 1; i < candidates.length; i++) {
      const s = scoreCandidate(candidates[i], i)
      if (s > bestScore) {
        bestScore = s
        best = candidates[i]
      }
    }
    lcp = best
  }

  const widthsWanted = [320, 480, 640, 960, 1280, 1600]

  function buildKey(p) {
    return normalizeSlashes(p)
  }

  async function ensureVariants(c) {
    const inputKey = buildKey(c.fsPath)
    if (cache.has(inputKey)) return cache.get(inputKey)

    const parent = path.dirname(c.fsPath)
    const stem = path.basename(c.fsPath, path.extname(c.fsPath))
    const outDir = path.join(parent, 'r')
    await fs.ensureDir(outDir)

    const out = []
    for (const w of widthsWanted) {
      if (w > c.width) continue
      const outFsPath = path.join(outDir, `${stem}-w${w}.webp`)
      if (!(await fs.pathExists(outFsPath))) {
        try {
          await sharpLib(c.fsPath).resize({ width: w }).webp({ quality: 80 }).toFile(outFsPath)
        } catch {
          // ignore single size failure
          continue
        }
      }
      const url = urlForVariant({ htmlFilePath, variantFsPath: outFsPath, distDirPath, originalSrc: c.src })
      out.push({ url, w })
    }

    cache.set(inputKey, out)
    return out
  }

  // Second pass: rewrite tags
  let outHtml = String(html).replace(/<img\b[^>]*>/gi, (tag) => {
    const srcMatch = String(tag).match(/\bsrc\s*=\s*(["'])([^"']+)\1/i)
    const src = srcMatch?.[2] ? String(srcMatch[2]).trim() : ''
    let next = String(tag)

    next = ensureAttrInTag(next, 'decoding', 'async')

    // loading/fetchpriority: only for chosen LCP
    if (lcp && src && src === lcp.src) {
      next = setOrReplaceAttrInTag(next, 'loading', 'eager')
      next = ensureAttrInTag(next, 'fetchpriority', 'high')
    } else {
      if (!hasAttr(next, 'loading')) next = ensureAttrInTag(next, 'loading', 'lazy')
    }

    return next
  })

  // Now inject srcset/sizes/width/height with async needs: do a second async-friendly replace
  // We do it by rebuilding with a loop to allow awaits.
  const parts = []
  let lastIdx = 0
  const rxImg = /<img\b[^>]*>/gi
  let m
  while ((m = rxImg.exec(outHtml))) {
    const tag = m[0]
    parts.push(outHtml.slice(lastIdx, m.index))
    lastIdx = m.index + tag.length

    const srcMatch = String(tag).match(/\bsrc\s*=\s*(["'])([^"']+)\1/i)
    const src = srcMatch?.[2] ? String(srcMatch[2]).trim() : ''
    if (!isLocalImgSrc(src)) {
      parts.push(tag)
      continue
    }

    const c = candidates.find((x) => x.src === src)
    if (!c) {
      parts.push(tag)
      continue
    }

    const variants = await ensureVariants(c)
    let next = String(tag)

    if (variants.length > 0) {
      const srcset = variants.map((v) => `${v.url} ${v.w}w`).join(', ')
      next = setOrReplaceAttrInTag(next, 'srcset', srcset)
      if (!hasAttr(next, 'sizes')) {
        next = ensureAttrInTag(next, 'sizes', guessSizesForImgTag(next))
      }
    }

    if (!hasAttr(next, 'width')) next = ensureAttrInTag(next, 'width', String(c.width))
    if (!hasAttr(next, 'height')) next = ensureAttrInTag(next, 'height', String(c.height))

    parts.push(next)
  }
  parts.push(outHtml.slice(lastIdx))
  outHtml = parts.join('')

  // Preload for LCP with imagesrcset/imagesizes
  if (lcp) {
    const variants = await ensureVariants(lcp)
    const bestHref = variants.find((v) => v.w === 960)?.url || variants.find((v) => v.w === 640)?.url || lcp.src
    const srcset = variants.length ? variants.map((v) => `${v.url} ${v.w}w`).join(', ') : ''
    const sizes = lcp.tag ? guessSizesForImgTag(lcp.tag) : '(max-width: 640px) 100vw, 100vw'

    const escapedForRe = String(bestHref || '').replace(/[.*+?^${}()|[\[\]\\]]/g, '\\$&')
    const already = new RegExp(`<link\\b[^>]*rel=["']preload["'][^>]*\\bhref=["']${escapedForRe}["'][^>]*>`, 'i')
    if (!already.test(outHtml)) {
      const extraAttrs = [
        srcset ? ` imagesrcset=\"${escapeHtml(srcset)}\"` : '',
        srcset ? ` imagesizes=\"${escapeHtml(sizes)}\"` : '',
      ].join('')
      outHtml = outHtml.replace(
        /<\/head>/i,
        `<link rel=\"preload\" as=\"image\" href=\"${escapeHtml(bestHref)}\"${extraAttrs} />\n</head>`
      )
    }
  }

  return { html: outHtml, lcp }
}

function pickFirstString(...values) {
  for (const value of values) {
    const str = typeof value === 'string' ? value.trim() : ''
    if (str) return str
  }
  return ''
}

const richTextFilter = new xss.FilterXSS({
  whiteList: {
    p: [],
    br: [],
    strong: [],
    b: [],
    em: [],
    i: [],
    u: [],
    ul: [],
    ol: [],
    li: [],
    a: ['href', 'target', 'rel'],
  },
  stripIgnoreTag: true,
  stripIgnoreTagBody: ['script', 'style'],
  onTagAttr(tag, name, value) {
    if (tag === 'a' && name === 'href') {
      const href = String(value || '').trim()
      if (/^\s*javascript:/i.test(href)) return ''
      return `href=\"${escapeHtml(href)}\"`
    }
    if (tag === 'a' && (name === 'target' || name === 'rel')) {
      return ''
    }
    return undefined
  },
  onTag(tag, html) {
    if (tag !== 'a') return undefined

    const hrefMatch = html.match(/href\s*=\s*\"([^\"]*)\"/i)
    const href = hrefMatch?.[1] ? String(hrefMatch[1]) : ''
    const isExternal = /^https?:\/\//i.test(href)
    const target = isExternal ? ' target=\"_blank\"' : ''
    const rel = isExternal ? ' rel=\"nofollow noopener noreferrer\"' : ''

    if (html.startsWith('<a')) {
      const noTargetRel = html
        .replace(/\s+target\s*=\s*\"[^\"]*\"/gi, '')
        .replace(/\s+rel\s*=\s*\"[^\"]*\"/gi, '')
      return noTargetRel.replace('<a', `<a${target}${rel}`)
    }

    return undefined
  },
})

function sanitizeRichTextHtml(input) {
  return richTextFilter.process(String(input ?? ''))
}

function ensureRichTextHtml(input) {
  const raw = String(input ?? '').trim()
  if (!raw) return ''

  const looksLikeHtml = /<\s*\w+[\s>]/.test(raw)
  if (looksLikeHtml) return sanitizeRichTextHtml(raw)

  const escaped = escapeHtml(raw)
  const paragraphs = escaped
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/\n/g, '<br/>')}</p>`)
    .join('')

  return sanitizeRichTextHtml(paragraphs)
}

function normalizeSlashes(p) {
  return String(p || '').replace(/\\/g, '/')
}

function safeExt(ext) {
  const e = String(ext || '').toLowerCase()
  if (/^\.[a-z0-9]{1,10}$/.test(e)) return e
  return ''
}

function guessExtFromMimeAndName({ mime, name }) {
  const n = String(name || '')
  const dot = n.lastIndexOf('.')
  if (dot > 0 && dot < n.length - 1) {
    const ext = safeExt(n.slice(dot))
    if (ext) return ext
  }

  const m = String(mime || '').toLowerCase()
  if (m === 'image/jpeg') return '.jpg'
  if (m === 'image/png') return '.png'
  if (m === 'image/webp') return '.webp'
  if (m === 'image/gif') return '.gif'
  if (m === 'image/svg+xml') return '.svg'
  if (m === 'application/pdf') return '.pdf'
  if (m === 'application/zip') return '.zip'
  if (m === 'text/plain') return '.txt'
  return ''
}

async function loadProjectInput(projectPath) {
  const lower = String(projectPath || '').toLowerCase()
  if (!lower.endsWith('.zip')) {
    const raw = await fs.readFile(projectPath, 'utf8')
    return { project: JSON.parse(raw), assets: null }
  }

  const zip = new AdmZip(projectPath)
  const entries = zip.getEntries()

  let manifest = null
  try {
    const manifestEntry = entries.find((e) => e.entryName === 'assets/manifest.json')
    if (manifestEntry) manifest = JSON.parse(manifestEntry.getData().toString('utf8'))
  } catch {
    manifest = null
  }

  const preferredProjectFile = String(manifest?.projectFileName || '').trim()
  const projectEntry =
    (preferredProjectFile && entries.find((e) => e.entryName === preferredProjectFile)) ||
    entries.find((e) => e.entryName === 'project.nordic') ||
    entries.find((e) => e.entryName.toLowerCase().endsWith('.nordic'))

  if (!projectEntry) {
    throw new Error('В .zip не найден файл проекта *.nordic')
  }

  const project = JSON.parse(projectEntry.getData().toString('utf8'))

  const filesById = new Map()
  if (Array.isArray(manifest?.files)) {
    for (const f of manifest.files) {
      if (!f?.id) continue
      filesById.set(String(f.id), {
        id: String(f.id),
        fileName: String(f.fileName || ''),
        name: String(f.name || ''),
        mime: String(f.mime || ''),
        kind: String(f.kind || ''),
      })
    }
  }

  const getAsset = (assetId) => {
    const id = String(assetId || '')
    if (!id) return null

    const meta = filesById.get(id) || null
    const entryName = meta?.fileName ? `assets/${meta.fileName}` : null
    const entry =
      (entryName && entries.find((e) => e.entryName === entryName)) ||
      entries.find((e) => e.entryName.startsWith(`assets/${id}.`)) ||
      entries.find((e) => e.entryName === `assets/${id}`)
    if (!entry) return null

    const buffer = entry.getData()
    const fileName = meta?.fileName || path.basename(entry.entryName)
    const mime = meta?.mime || ''
    const name = meta?.name || fileName
    return { buffer, fileName, mime, name }
  }

  return { project, assets: { getAsset } }
}

function buildMetaTag({ name, content }) {
  const c = String(content || '').trim()
  if (!c) return ''
  return `<meta name="${escapeHtml(name)}" content="${escapeHtml(c)}" />`
}

function buildMetaProperty({ property, content }) {
  const c = String(content || '').trim()
  if (!c) return ''
  return `<meta property="${escapeHtml(property)}" content="${escapeHtml(c)}" />`
}

function buildAnalytics(settings) {
  const head = []
  const body = []

  const metrikaId = String(settings?.yandexMetrikaId || '').trim()
  const gaId = String(settings?.googleAnalyticsId || '').trim()

  if (gaId) {
    head.push(
      `<script async src="https://www.googletagmanager.com/gtag/js?id=${escapeHtml(gaId)}"></script>`,
      `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${escapeHtml(gaId)}');</script>`
    )
  }

  if (metrikaId) {
    head.push(
      `<script>(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(${escapeHtml(metrikaId)},"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:true});</script>`
    )
    body.push(
      `<noscript><div><img src="https://mc.yandex.ru/watch/${escapeHtml(metrikaId)}" style="position:absolute; left:-9999px;" alt="" /></div></noscript>`
    )
  }

  return { head: head.filter(Boolean).join('\n'), body: body.filter(Boolean).join('\n') }
}

function buildGoogleFontsLink(project) {
  // Default: no dependency on Google Fonts.
  // Opt-in (for legacy/compat): set NB_ALLOW_GOOGLE_FONTS=1.
  if (String(process.env.NB_ALLOW_GOOGLE_FONTS || '') !== '1') return ''

  const gd = project?.globalDesign
  const typography = gd?.typography || {}
  const buttons = gd?.buttons || {}

  const BUNDLED_FONTS = new Set([
    'Oswald',
    'Roboto',
    'Inter',
    'Playfair Display',
    'Merriweather',
    'Cormorant',
    'Literata',

    // Extra bundled fonts (self-hosted)
    'PT Sans Narrow',
    'Play',
    'Fira Sans Condensed',
    'Fira Sans Extra Condensed',
    'Great Vibes',
    'Unbounded',
    'Advent Pro',
    'Montserrat Alternates',
    'Montserrat',
    'Amatic SC',
    'Yanone Kaffeesatz',
    'Russo One',
    'Alumni Sans',
    'Philosopher',
    'Playfair Display SC',
    'Sofia Sans Condensed',
    'Poiret One',
    'Dela Gothic One',
    'Cuprum',
    'Science Gothic',
    'Noto Serif Display',
    'Cormorant Infant',
    'Cormorant Unicase',
    'Oranienbaum',
  ])

  const customFonts = Array.isArray(gd?.fonts) ? gd.fonts : []
  const customFontNames = new Set(customFonts.map((f) => String(f?.name || '').trim()).filter(Boolean))

  const extractFirstFamily = (raw) => {
    const v = String(raw ?? '').trim()
    if (!v) return ''
    // If it's a var(...) expression or complex value, we can't resolve it here.
    if (v.startsWith('var(')) return ''
    // Take the first family in a list and strip quotes.
    const first = v.split(',')[0]?.trim() || ''
    return first.replace(/^['"]|['"]$/g, '').trim()
  }

  const requested = [typography.headingFont, typography.subheadingFont, buttons.textFont]
    .map(extractFirstFamily)
    .filter(Boolean)

  const uniqueFonts = [...new Set(requested)]
    .filter((name) => !BUNDLED_FONTS.has(name))
    .filter((name) => !customFontNames.has(name))

  if (uniqueFonts.length === 0) return ''

  const fontQuery = uniqueFonts.map((f) => f.replace(/ /g, '+')).join('&family=')
  return `<link id="google-fonts" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${escapeHtml(fontQuery)}&display=swap&subset=cyrillic,cyrillic-ext,latin" />`
}

function stripGoogleFontsFromHtml(html) {
  let out = String(html || '')

  // Remove Google Fonts CSS links (fonts.googleapis.com)
  out = out.replace(/\s*<link\b[^>]*\bhref\s*=\s*(["'])https?:\/\/fonts\.googleapis\.com\/[^"']*\1[^>]*>\s*/gi, '\n')

  // Remove preconnect/dns-prefetch to Google Fonts domains
  out = out.replace(
    /\s*<link\b[^>]*\brel\s*=\s*(["'])(?:preconnect|dns-prefetch)\1[^>]*\bhref\s*=\s*(["'])https?:\/\/fonts\.(?:gstatic|googleapis)\.com\/?[^"']*\2[^>]*>\s*/gi,
    '\n'
  )

  // Remove @import of Google Fonts if it ever appears
  out = out.replace(/@import\s+url\(\s*(["'])https?:\/\/fonts\.googleapis\.com\/[^"']*\1\s*\)\s*;?/gi, '')

  return out
}

function buildGlobalDesignStyle(project) {
  const gd = project?.globalDesign
  if (!gd) return ''
  const typography = gd.typography || {}
  const buttons = gd.buttons || {}
  const spacing = gd.spacing || {}
  const effects = gd.effects || {}
  const components = gd.components || {}

  const radiusMap = {
    none: '0',
    small: '4px',
    medium: '8px',
    large: '12px',
    full: '9999px',
  }

  const mobileHeadingScale = typeof typography.mobileHeadingScale === 'number' ? typography.mobileHeadingScale : 0.8
  const mobileSubheadingScale = typeof typography.mobileSubheadingScale === 'number' ? typography.mobileSubheadingScale : 0.9
  const mobileButtonScale = typeof buttons.mobileButtonScale === 'number' ? buttons.mobileButtonScale : 0.95
  const mobileCardScale = typeof components.mobileCardScale === 'number' ? components.mobileCardScale : 0.95
  const speedMap = { slow: '0.5s', normal: '0.3s', fast: '0.15s' }
  const animationSpeed = speedMap[effects.animationSpeed] || '0.3s'
  const revealStyle = String(effects.revealStyle || '').trim()
  const revealDistancePx = typeof effects.revealDistancePx === 'number' ? effects.revealDistancePx : undefined
  const safeRevealDistancePx = revealDistancePx != null && Number.isFinite(revealDistancePx)
    ? Math.max(0, Math.min(60, Math.round(Number(revealDistancePx) || 0)))
    : undefined

  const vars = {
    '--heading-font': typography.headingFont ? `'${typography.headingFont}', sans-serif` : undefined,
    '--heading-color': typography.headingColor,
    '--subheading-font': typography.subheadingFont ? `'${typography.subheadingFont}', sans-serif` : undefined,
    '--subheading-color': typography.subheadingColor,
    '--mobile-heading-scale': String(mobileHeadingScale),
    '--mobile-subheading-scale': String(mobileSubheadingScale),
    '--button-radius': radiusMap[buttons.borderRadius] || '8px',
    '--button-color': buttons.primaryColor,
    '--button-hover-color': buttons.primaryHoverColor,
    '--button-text-color': buttons.textColor || '#FFFFFF',
    '--button-text-font': buttons.textFont ? `'${buttons.textFont}', sans-serif` : undefined,
    '--mobile-button-scale': String(mobileButtonScale),
    '--mobile-card-scale': String(mobileCardScale),
    '--button-bg': buttons.primaryColor,
    '--btn-bg': buttons.primaryColor,
    '--btn-hover-bg': buttons.primaryHoverColor,
    '--section-padding': spacing.sectionPadding,
    '--block-gap': spacing.blockGap,
    '--animation-speed': animationSpeed,
    '--nb-reveal-style': revealStyle && revealStyle !== 'none' ? revealStyle : undefined,
    '--nb-reveal-distance': safeRevealDistancePx != null ? `${safeRevealDistancePx}px` : undefined,
  }

  const css = Object.entries(vars)
    .filter(([, v]) => v !== undefined && String(v).trim() !== '')
    .map(([k, v]) => `${k}: ${String(v).trim()};`)
    .join(' ')

  if (!css) return ''
  return `<style>:root{${css}}</style>`
}

function sanitizeSlugToDir(slugRaw) {
  const s = String(slugRaw || '').trim()
  if (!s || s === 'index') return ''
  const cleaned = s
    .replace(/^\/+/, '')
    .replace(/\.\.(\/|\\)/g, '')
    .replace(/[^a-zA-Z0-9\/_-]+/g, '-')
    .replace(/\/+$/g, '')
  return cleaned
}

function normalizeLink(link) {
  if (!link) return {}
  if (typeof link === 'string') {
    const raw = link.trim()
    if (!raw) return {}
    const target = raw.startsWith('http') ? '_blank' : '_self'
    return { href: raw, target }
  }
  const v = link
  if (!v?.href || v.kind === 'none') return {}
  return { href: v.href, target: v.target }
}

function styleObjToString(styleObj) {
  if (!styleObj) return ''
  const pairs = Object.entries(styleObj)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([k, v]) => {
      const key = k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)
      return `${key}:${String(v)}`
    })
  return pairs.length ? pairs.join(';') : ''
}

function hero01BgStyle(d) {
  if (d?.backgroundType === 'image' && d?.backgroundImage) {
    const opacity = Math.max(0, Math.min(100, parseInt(d.imageOverlayOpacity || '40', 10)))
    const overlay = d.imageOverlay ? `linear-gradient(rgba(0,0,0,${opacity / 100}), rgba(0,0,0,${opacity / 100}))` : ''
    const bg = overlay ? `${overlay}, url(${d.backgroundImage})` : `url(${d.backgroundImage})`
    return { backgroundImage: bg, backgroundSize: 'cover', backgroundPosition: 'center' }
  }
  if (d?.backgroundType === 'color') {
    return { backgroundColor: d.backgroundColor || '#F6F7F5' }
  }
  return { backgroundImage: `linear-gradient(135deg, ${d.gradientStart || '#F6F7F5'}, ${d.gradientEnd || '#E7ECE8'})` }
}

function hero02BgStyle(d) {
  if (d?.backgroundType === 'image' && d?.backgroundImage) {
    const opacity = Math.max(0, Math.min(100, parseInt(d.imageOverlayOpacity || '55', 10)))
    return {
      backgroundImage: `linear-gradient(rgba(7, 12, 20, ${opacity / 100}), rgba(7, 12, 20, ${opacity / 100})), url(${d.backgroundImage})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    }
  }
  if (d?.backgroundType === 'color') {
    return { backgroundColor: d.backgroundColor || '#0B1220' }
  }
  return { backgroundImage: `linear-gradient(135deg, ${d.gradientStart || '#0B1220'}, ${d.gradientEnd || '#1E293B'})` }
}

function renderHero01(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const highlights = Array.isArray(d.highlights) ? d.highlights : []

  const tag = validateHeadingTag(d.titleTag, 'h1')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const { href, target } = normalizeLink(d.buttonLink)
  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const kicker = d.kicker
    ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>`
    : ''

  const metaLine = d.metaLine ? `<div class="mt-4 text-sm text-slate">${escapeHtml(d.metaLine)}</div>` : ''

  const subtitle = d.subtitle
    ? `<p class="nb-h2 mt-5 text-slate max-w-[52ch]" style="--nb-font-size:clamp(1rem, 1.3vw, 1.125rem);line-height:1.6">${escapeHtml(d.subtitle)}</p>`
    : ''

  const button = d.showButton && href
    ? `<div class="mt-8 flex items-center gap-3"><a href="${escapeHtml(href)}" target="${escapeHtml(target || '_self')}"${target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta inline-flex items-center rounded-xl bg-[var(--button-bg,#2C5F2D)] text-white hover:bg-[var(--btn-hover-bg,#254f25)] transition" style="font-family:var(--button-text-font)">${escapeHtml(d.buttonText || 'Читать выпуск')}<span class="ml-3 opacity-80">→</span></a></div>`
    : ''

  const highlightsHtml = d.showHighlights && highlights.length > 0
    ? `<div class="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">${highlights.slice(0, 6).map((h, idx) => {
        const hl = h || {}
        const l = normalizeLink(hl.link)
        const content = `<div class="nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic"><div class="text-slate" style="font-size:calc(0.75rem * var(--card-scale, 1))">${escapeHtml(String(idx + 1).padStart(2, '0'))}</div><div class="mt-1 font-semibold text-night" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(hl.title || 'Хайлайт')}</div>${hl.text ? `<div class="mt-1 text-slate leading-relaxed" style="font-size:calc(0.75rem * var(--card-scale, 1))">${escapeHtml(hl.text)}</div>` : ''}</div>`
        if (l.href) {
          return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''}>${content}</a>`
        }
        return `<div>${content}</div>`
      }).join('')}</div>`
    : ''

  const coverImg = d.coverImage
    ? `<img src="${escapeHtml(d.coverImage)}" alt="${escapeHtml(d.coverAlt || '')}" class="w-full h-full object-cover" loading="lazy" />`
    : `<div class="w-full h-full"></div>`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="md:py-6">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div class="lg:col-span-6">
          ${kicker}
          <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(2rem, 3.8vw, 3.75rem);line-height:1.05;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
          ${metaLine}
          ${subtitle}
          ${button}
          ${highlightsHtml}
        </div>
        <div class="lg:col-span-6">
          <div class="relative">
            <div class="absolute -inset-4 bg-white/50 blur-2xl rounded-[2.5rem]"></div>
            <div class="relative rounded-[2rem] overflow-hidden border border-light-gray shadow-nordic-lg bg-white">
              <div class="aspect-[7/8] bg-light-gray">${coverImg}</div>
              <div class="p-4 border-t border-light-gray bg-white">
                <div class="text-xs text-slate">Обложка</div>
                <div class="text-sm font-medium text-night truncate">${escapeHtml(d.title || '')}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderHero02(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const tag = validateHeadingTag(d.titleTag, 'h1')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const cta = normalizeLink(d.ctaLink)
  const secondary = normalizeLink(d.secondaryLink)

  const sectionStyle = styleObjToString({
    ...hero02BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const tagChip = d.tag
    ? `<div class="nb-chip inline-flex items-center gap-2 rounded-full bg-white/10 text-white tracking-[0.18em] uppercase backdrop-blur border border-white/10"><span class="w-1.5 h-1.5 rounded-full bg-pine"></span>${escapeHtml(d.tag)}</div>`
    : ''

  const subtitle = d.subtitle
    ? `<p class="nb-h2 mt-5 text-white/85" style="--nb-font-size:clamp(1rem, 1.4vw, 1.25rem);line-height:1.65">${escapeHtml(d.subtitle)}</p>`
    : ''

  const authorDate = `<div class="mt-6 flex flex-wrap items-center gap-3 text-white/70">${d.author ? `<span class="nb-chip rounded-full bg-white/10 border border-white/10">${escapeHtml(d.author)}</span>` : ''}${d.date ? `<span class="nb-chip rounded-full bg-white/10 border border-white/10">${escapeHtml(d.date)}</span>` : ''}</div>`

  const ctaBtn = cta.href
    ? `<a href="${escapeHtml(cta.href)}" target="${escapeHtml(cta.target || '_self')}"${cta.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta inline-flex items-center rounded-xl bg-white text-night hover:bg-white/90 transition" style="font-family:var(--button-text-font)">${escapeHtml(d.ctaText || 'Смотреть')}<span class="ml-3">→</span></a>`
    : ''

  const secondaryBtn = d.showSecondary && secondary.href
    ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center px-1 py-2 text-white/90 hover:text-white transition"><span class="border-b border-white/30 hover:border-white/70">${escapeHtml(d.secondaryText || 'Подробнее')}</span></a>`
    : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="max-w-2xl">
      ${tagChip}
      <${tag} class="nb-h1 mt-6 text-white font-bold" style="--nb-font-size:clamp(2.25rem, 4.2vw, 4rem);line-height:1.03;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${subtitle}
      ${authorDate}
      <div class="mt-10 flex flex-wrap items-center gap-4">${ctaBtn}${secondaryBtn}</div>
      <div class="mt-12 text-xs text-white/60">Чистый журнальный стиль: контраст + стекло + воздух</div>
    </div>
  </div>
</section>`.trim()
}

function renderHero03(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const align = d.align === 'left' ? 'left' : 'center'
  const stats = Array.isArray(d.stats) ? d.stats : []

  const tag = validateHeadingTag(d.titleTag, 'h1')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const sectionStyle = styleObjToString({
    backgroundColor: '#ffffff',
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const subtitle = d.subtitle
    ? `<p class="${align === 'center' ? 'nb-h2 mt-4 text-slate max-w-[62ch] mx-auto' : 'nb-h2 mt-4 text-slate max-w-[62ch]'}" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>`
    : ''

  const statsHtml = stats.length > 0
    ? `<div class="${align === 'center' ? 'mt-8 flex flex-wrap justify-center gap-3' : 'mt-8 flex flex-wrap gap-3'}">${stats.slice(0, 6).map((s) => {
        const label = s?.label || 'Факт'
        const value = s?.value || ''
        return `<div class="nb-chip rounded-full border border-light-gray bg-light-gray/30"><span class="text-slate mr-2">${escapeHtml(label)}</span><span class="font-semibold text-night">${escapeHtml(value)}</span></div>`
      }).join('')}</div>`
    : ''

  const img = d.leadImage
    ? `<img src="${escapeHtml(d.leadImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />`
    : `<div class="w-full h-full"></div>`

  const caption = d.caption
    ? `<div class="px-5 py-4 bg-white border-t border-light-gray"><div class="text-xs text-slate">${escapeHtml(d.caption)}</div></div>`
    : ''

  return `
<section${anchorAttr} class="bg-white" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="${align === 'center' ? 'text-center' : 'text-left'}">
      <${tag} class="nb-h1 font-bold text-night" style="--nb-font-size:clamp(2rem, 3.4vw, 3.25rem);line-height:1.08;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${subtitle}
      ${statsHtml}
    </div>
    <div class="mt-10">
      <div class="rounded-[1.75rem] overflow-hidden border border-light-gray shadow-nordic bg-light-gray">
        <div class="aspect-video">${img}</div>
        ${caption}
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderHero04(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h1')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const kicker = d.kicker
    ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>`
    : ''

  const subtitle = d.subtitle
    ? `<p class="nb-h2 mt-4 text-slate max-w-[64ch]" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>`
    : ''

  const itemsHtml = items.length
    ? `<div class="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3">${items.slice(0, 6).map((it) => {
        const hasIcon = !!String(it?.icon?.icon || '').trim()
        const icon = it?.iconImage
          ? `<img src="${escapeHtml(it.iconImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />`
          : hasIcon
            ? `<span style="font-size:18px;line-height:1">${iconHtml(it.icon, accent)}</span>`
            : `<div class="w-full h-full" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, ${escapeHtml(accent)}06)"></div>`

        const title = escapeHtml(it?.title || 'Пункт')
        const text = it?.text ? `<div class="mt-1 text-slate leading-relaxed" style="font-size:0.875rem">${escapeHtml(it.text)}</div>` : ''

        return `<div class="rounded-2xl border border-light-gray bg-light-gray/30 p-4"><div class="flex items-start gap-3"><div class="w-11 h-11 rounded-xl bg-white border border-black/5 flex items-center justify-center overflow-hidden">${icon}</div><div class="min-w-0"><div class="nb-strong text-night">${title}</div>${text}</div></div></div>`
      }).join('')}</div>`
    : ''

  const primaryBtn = d.showPrimary && primary.href
    ? `<a href="${escapeHtml(primary.href)}" target="${escapeHtml(primary.target || '_self')}"${primary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta global-button inline-flex items-center">${escapeHtml(d.primaryText || 'Скачать')}<span class="ml-3">→</span></a>`
    : ''

  const secondaryBtn = d.showSecondary && secondary.href
    ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center px-1 py-2 text-night hover:text-night/80 transition"><span class="border-b border-black/20 hover:border-black/50">${escapeHtml(d.secondaryText || 'Подробнее')}</span></a>`
    : ''

  const caption = d.imageCaption
    ? `<div class="rounded-xl bg-white/85 backdrop-blur border border-white/40 px-3 py-2 text-xs text-slate">${escapeHtml(d.imageCaption)}</div>`
    : ''

  const img = d.mainImage
    ? `<img src="${escapeHtml(d.mainImage)}" alt="${escapeHtml(d.mainImageAlt || '')}" class="w-full h-full object-cover min-h-[420px]" loading="lazy" />`
    : `<div class="h-full min-h-[420px]"></div>`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="md:py-6">
      <div class="p-2 rounded-[2rem] bg-white/30 border border-white/30">
        <div class="rounded-[1.75rem] overflow-hidden border border-light-gray shadow-nordic-lg bg-white">
          <div class="grid grid-cols-1 lg:grid-cols-12">
            <div class="lg:col-span-5 order-2">
              <div class="relative h-full bg-light-gray">
                <div class="absolute inset-0" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, transparent 55%)"></div>
                ${img}
                ${caption ? `<div class="absolute left-6 bottom-6 right-6">${caption}</div>` : ''}
              </div>
            </div>
            <div class="lg:col-span-7 order-1 p-8">
              <div class="flex items-center gap-3">
                <div class="h-[3px] w-12 rounded-full" style="background-color:${escapeHtml(accent)}"></div>
                ${kicker}
              </div>
              <${tag} class="nb-h1 mt-4 text-night" style="--nb-font-size:clamp(2rem, 3.4vw, 3.25rem);line-height:1.06;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
              ${subtitle}
              ${itemsHtml}
              <div class="mt-8 flex flex-wrap items-center gap-4">${primaryBtn}${secondaryBtn}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderHero05(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h1')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 90
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 90
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const sectionStyle = styleObjToString({
    ...hero02BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const kicker = d.kicker
    ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>`
    : ''

  const subtitle = d.subtitle
    ? `<p class="nb-h2 mt-4 text-slate text-center mx-auto max-w-[64ch]" style="--nb-font-size:clamp(1rem, 1.1vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>`
    : ''

  const primaryBtn = d.showPrimary && primary.href
    ? `<a href="${escapeHtml(primary.href)}" target="${escapeHtml(primary.target || '_self')}"${primary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta global-button inline-flex items-center justify-center">${escapeHtml(d.primaryText || 'Открыть')}<span class="ml-3">→</span></a>`
    : ''

  const secondaryBtn = d.showSecondary && secondary.href
    ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center px-1 py-2 text-night hover:text-night/80 transition"><span class="border-b border-black/20 hover:border-black/50">${escapeHtml(d.secondaryText || 'Подробнее')}</span></a>`
    : ''

  const itemsHtml = items.length
    ? `<div class="mt-9 grid grid-cols-2 lg:grid-cols-4 gap-3">${items.slice(0, 8).map((it) => {
        const hasIcon = !!String(it?.icon?.icon || '').trim()
        const icon = it?.iconImage
          ? `<img src="${escapeHtml(it.iconImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />`
          : hasIcon
            ? `<span style="font-size:18px;line-height:1">${iconHtml(it.icon, accent)}</span>`
            : `<div class="w-full h-full" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, ${escapeHtml(accent)}06)"></div>`

        const title = escapeHtml(it?.title || 'Фича')
        const text = escapeHtml(it?.text || '')

        return `<div class="rounded-2xl border border-black/5 bg-white/70 px-4 py-4"><div class="flex items-start gap-3"><div class="w-10 h-10 rounded-xl overflow-hidden border border-black/5 bg-light-gray flex items-center justify-center">${icon}</div><div class="min-w-0"><div class="nb-strong text-night">${title}</div><div class="mt-1 text-slate" style="font-size:0.8125rem;line-height:1.35">${text}</div></div></div></div>`
      }).join('')}</div>`
    : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto w-full max-w-3xl">
      <div class="rounded-[1.75rem] bg-white/85 backdrop-blur border border-white/20 shadow-nordic-lg overflow-hidden">
        <div class="p-10">
          <div class="flex items-center justify-center gap-3">
            <div class="h-[3px] w-10 rounded-full" style="background-color:${escapeHtml(accent)}"></div>
            ${kicker}
          </div>
          <${tag} class="nb-h1 mt-5 text-night text-center" style="--nb-font-size:clamp(2rem, 3.2vw, 3.25rem);line-height:1.08;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
          ${subtitle}
          <div class="mt-8 flex flex-wrap items-center justify-center gap-4">${primaryBtn}${secondaryBtn}</div>
          ${itemsHtml}
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderHero06(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const cards = Array.isArray(d.cards) ? d.cards : []

  const tag = validateHeadingTag(d.titleTag, 'h1')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 90
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 90
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const sectionStyle = styleObjToString({
    ...hero02BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const accent = String(d.accentColor || '#2563EB').trim() || '#2563EB'
  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const kicker = d.kicker
    ? `<div class="text-xs tracking-[0.24em] uppercase text-white/80">${escapeHtml(d.kicker)}</div>`
    : ''

  const subtitle = d.subtitle
    ? `<p class="nb-h2 mt-4 text-white/80 max-w-[62ch]" style="--nb-font-size:clamp(1rem, 1.1vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>`
    : ''

  const cardsHtml = cards.length
    ? `<div class="mt-8 grid grid-cols-1 md:grid-cols-3 gap-3">${cards.slice(0, 6).map((c) => {
        const hasIcon = !!String(c?.icon?.icon || '').trim()
        const icon = c?.iconImage
          ? `<img src="${escapeHtml(c.iconImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />`
          : hasIcon
            ? `<span style="font-size:18px;line-height:1">${iconHtml(c.icon, accent)}</span>`
            : `<div class="w-full h-full" style="background:linear-gradient(135deg, ${escapeHtml(accent)}55, ${escapeHtml(accent)}11)"></div>`

        const title = escapeHtml(c?.title || 'Фича')
        const text = escapeHtml(c?.text || '')

        return `<div class="rounded-2xl bg-white/10 border border-white/15 backdrop-blur px-4 py-4"><div class="flex items-start gap-3"><div class="w-10 h-10 rounded-xl overflow-hidden bg-white/10 border border-white/10 flex items-center justify-center">${icon}</div><div class="min-w-0"><div class="nb-strong text-white">${title}</div><div class="mt-1 text-white/75" style="font-size:0.8125rem;line-height:1.35">${text}</div></div></div></div>`
      }).join('')}</div>`
    : ''

  const primaryBtn = d.showPrimary && primary.href
    ? `<a href="${escapeHtml(primary.href)}" target="${escapeHtml(primary.target || '_self')}"${primary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta global-button inline-flex items-center justify-center">${escapeHtml(d.primaryText || 'Скачать шаблон')}<span class="ml-3">→</span></a>`
    : ''

  const secondaryBtn = d.showSecondary && secondary.href
    ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center px-1 py-2 text-white hover:text-white/85 transition"><span class="border-b border-white/30 hover:border-white/60">${escapeHtml(d.secondaryText || 'Посмотреть примеры')}</span></a>`
    : ''

  const photo = d.photo
    ? `<img src="${escapeHtml(d.photo)}" alt="" class="w-full h-[360px] object-cover" loading="lazy" />`
    : ''

  const caption = d.photoCaption
    ? `<div class="absolute left-5 right-5 bottom-5"><div class="text-white/90" style="font-size:0.875rem;letter-spacing:0.01em">${escapeHtml(d.photoCaption)}</div></div>`
    : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div class="lg:col-span-7">
        <div class="inline-flex items-center gap-3">
          <div class="h-[10px] w-[10px] rounded-full" style="background-color:${escapeHtml(accent)}"></div>
          ${kicker}
        </div>
        <${tag} class="nb-h1 mt-5 text-white" style="--nb-font-size:clamp(2.1rem, 3.6vw, 3.6rem);line-height:1.05;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
        ${subtitle}
        ${cardsHtml}
        <div class="mt-9 flex flex-wrap items-center gap-4">${primaryBtn}${secondaryBtn}</div>
      </div>
      <div class="lg:col-span-5">
        <div class="rounded-[1.75rem] overflow-hidden border border-white/15 shadow-nordic-lg bg-white/5">
          <div class="relative">
            ${photo}
            <div class="absolute inset-0" style="background:linear-gradient(180deg, rgba(0,0,0,0.05), rgba(0,0,0,0.45))"></div>
            ${caption}
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderHero07(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h1')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 86
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 86
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const accent = String(d.accentColor || '#2563EB').trim() || '#2563EB'
  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const kicker = d.kicker
    ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>`
    : ''

  const subtitle = d.subtitle
    ? `<p class="nb-h2 mt-4 text-slate max-w-[64ch]" style="--nb-font-size:clamp(1rem, 1.15vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>`
    : ''

  const itemsHtml = items.length
    ? `<div class="mt-8 space-y-3">${items.slice(0, 6).map((it) => {
        const hasIcon = !!String(it?.icon?.icon || '').trim()
        const icon = it?.iconImage
          ? `<img src="${escapeHtml(it.iconImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />`
          : hasIcon
            ? `<span style="font-size:18px;line-height:1">${iconHtml(it.icon, accent)}</span>`
            : `<div class="w-full h-full" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, ${escapeHtml(accent)}06)"></div>`

        const title = escapeHtml(it?.title || 'Пункт')
        const text = it?.text ? `<div class="mt-1 text-slate leading-relaxed" style="font-size:0.875rem">${escapeHtml(it.text)}</div>` : ''

        return `<div class="rounded-2xl border border-light-gray bg-light-gray/25 px-5 py-4"><div class="flex items-start gap-4"><div class="w-10 h-10 rounded-xl bg-white border border-black/5 flex items-center justify-center overflow-hidden">${icon}</div><div class="min-w-0"><div class="nb-strong text-night">${title}</div>${text}</div></div></div>`
      }).join('')}</div>`
    : ''

  const primaryBtn = d.showPrimary && primary.href
    ? `<a href="${escapeHtml(primary.href)}" target="${escapeHtml(primary.target || '_self')}"${primary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta global-button inline-flex items-center justify-center">${escapeHtml(d.primaryText || 'Начать')}<span class="ml-3">→</span></a>`
    : ''

  const secondaryBtn = d.showSecondary && secondary.href
    ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center px-1 py-2 text-night hover:text-night/80 transition"><span class="border-b border-black/20 hover:border-black/50">${escapeHtml(d.secondaryText || 'Смотреть примеры')}</span></a>`
    : ''

  const caption = d.imageCaption
    ? `<div class="rounded-xl bg-white/85 backdrop-blur border border-white/40 px-3 py-2 text-xs text-slate">${escapeHtml(d.imageCaption)}</div>`
    : ''

  const img = d.mainImage
    ? `<img src="${escapeHtml(d.mainImage)}" alt="${escapeHtml(d.mainImageAlt || '')}" class="w-full h-full object-cover min-h-[460px]" loading="lazy" />`
    : `<div class="h-full min-h-[460px]"></div>`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="rounded-[2rem] p-2 bg-white/30 border border-white/30">
      <div class="rounded-[1.75rem] bg-white border border-light-gray shadow-nordic-lg overflow-hidden">
        <div class="grid grid-cols-1 lg:grid-cols-12">
          <div class="lg:col-span-7 order-1 p-8">
            <div class="flex items-center gap-3">
              <div class="h-[3px] w-12 rounded-full" style="background-color:${escapeHtml(accent)}"></div>
              ${kicker}
            </div>
            <${tag} class="nb-h1 mt-4 text-night" style="--nb-font-size:clamp(2.05rem, 3.3vw, 3.25rem);line-height:1.06;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
            ${subtitle}
            ${itemsHtml}
            <div class="mt-8 flex flex-wrap items-center gap-4">${primaryBtn}${secondaryBtn}</div>
          </div>
          <div class="lg:col-span-5 order-2">
            <div class="relative h-full bg-light-gray">
              <div class="absolute inset-0" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, transparent 55%)"></div>
              ${img}
              ${caption ? `<div class="absolute left-6 bottom-6 right-6">${caption}</div>` : ''}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderHero08(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h1')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 92
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 92
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const sectionStyle = styleObjToString({
    ...hero02BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const kicker = d.kicker
    ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>`
    : ''

  const subtitle = d.subtitle
    ? `<p class="nb-h2 mt-4 text-slate text-center mx-auto max-w-[64ch]" style="--nb-font-size:clamp(1rem, 1.1vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>`
    : ''

  const cover = d.coverImage
    ? `
      <div class="relative">
        <img src="${escapeHtml(d.coverImage)}" alt="${escapeHtml(d.coverImageAlt || '')}" class="w-full h-[280px] object-cover" loading="lazy" />
        <div class="absolute inset-0" style="background:linear-gradient(180deg, rgba(0,0,0,0.10), rgba(0,0,0,0.30))"></div>
        <div class="absolute left-6 bottom-6">
          <div class="inline-flex items-center gap-2 rounded-full bg-white/85 border border-white/40 px-3 py-1.5 text-xs text-slate">
            <span class="inline-block w-2 h-2 rounded-full" style="background-color:${escapeHtml(accent)}"></span>
            <span>Фото · ${escapeHtml(String(d.coverImage || '').trim() || '—')}</span>
          </div>
        </div>
      </div>
    `.trim()
    : ''

  const primaryBtn = d.showPrimary && primary.href
    ? `<a href="${escapeHtml(primary.href)}" target="${escapeHtml(primary.target || '_self')}"${primary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta global-button inline-flex items-center justify-center">${escapeHtml(d.primaryText || 'Открыть')}<span class="ml-3">→</span></a>`
    : ''

  const secondaryBtn = d.showSecondary && secondary.href
    ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center px-1 py-2 text-night hover:text-night/80 transition"><span class="border-b border-black/20 hover:border-black/50">${escapeHtml(d.secondaryText || 'Подробнее')}</span></a>`
    : ''

  const itemsHtml = items.length
    ? `<div class="mt-9 grid grid-cols-2 lg:grid-cols-4 gap-3">${items.slice(0, 8).map((it) => {
        const hasIcon = !!String(it?.icon?.icon || '').trim()
        const icon = it?.iconImage
          ? `<img src="${escapeHtml(it.iconImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />`
          : hasIcon
            ? `<span style="font-size:18px;line-height:1">${iconHtml(it.icon, accent)}</span>`
            : `<div class="w-full h-full" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, ${escapeHtml(accent)}06)"></div>`

        const title = escapeHtml(it?.title || 'Фича')
        const text = escapeHtml(it?.text || '')

        return `<div class="rounded-2xl border border-black/5 bg-white/70 px-4 py-4"><div class="flex items-start gap-3"><div class="w-10 h-10 rounded-xl overflow-hidden border border-black/5 bg-light-gray flex items-center justify-center">${icon}</div><div class="min-w-0"><div class="nb-strong text-night">${title}</div><div class="mt-1 text-slate" style="font-size:0.8125rem;line-height:1.35">${text}</div></div></div></div>`
      }).join('')}</div>`
    : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto w-full max-w-4xl">
      <div class="rounded-[1.75rem] bg-white/85 backdrop-blur border border-white/20 shadow-nordic-lg overflow-hidden">
        ${cover}
        <div class="p-10">
          <div class="flex items-center justify-center gap-3">
            <div class="h-[3px] w-10 rounded-full" style="background-color:${escapeHtml(accent)}"></div>
            ${kicker}
          </div>
          <${tag} class="nb-h1 mt-5 text-night text-center" style="--nb-font-size:clamp(2rem, 3.1vw, 3.25rem);line-height:1.08;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
          ${subtitle}
          <div class="mt-8 flex flex-wrap items-center justify-center gap-4">${primaryBtn}${secondaryBtn}</div>
          ${itemsHtml}
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderHero09(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const features = Array.isArray(d.features) ? d.features : []

  const tag = validateHeadingTag(d.titleTag, 'h1')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 90
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 90
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const kicker = d.kicker
    ? `<div class="text-xs tracking-[0.24em] uppercase text-slate">${escapeHtml(d.kicker)}</div>`
    : ''

  const subtitle = d.subtitle
    ? `<p class="nb-h2 mt-4 text-slate max-w-[62ch]" style="--nb-font-size:clamp(1rem, 1.1vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>`
    : ''

  const photo = d.photo
    ? `<img src="${escapeHtml(d.photo)}" alt="${escapeHtml(d.photoAlt || '')}" class="w-full h-[360px] object-cover" loading="lazy" />`
    : ''

  const photoCaption = d.photoCaption
    ? `<div class="absolute left-5 right-5 bottom-5"><div class="rounded-xl bg-white/85 backdrop-blur border border-white/40 px-3 py-2 text-xs text-slate">${escapeHtml(d.photoCaption)}</div></div>`
    : ''

  const featuresHtml = features.length
    ? `<div class="mt-8 grid grid-cols-1 md:grid-cols-3 gap-3">${features.slice(0, 6).map((f) => {
        const hasIcon = !!String(f?.icon?.icon || '').trim()
        const icon = f?.iconImage
          ? `<img src="${escapeHtml(f.iconImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />`
          : hasIcon
            ? `<span style="font-size:18px;line-height:1">${iconHtml(f.icon, accent)}</span>`
            : `<div class="w-full h-full" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, ${escapeHtml(accent)}06)"></div>`

        const title = escapeHtml(f?.title || 'Фича')
        const text = escapeHtml(f?.text || '')

        return `<div class="rounded-2xl bg-white border border-light-gray shadow-nordic px-4 py-4"><div class="flex items-start gap-3"><div class="w-10 h-10 rounded-xl overflow-hidden bg-light-gray border border-black/5 flex items-center justify-center">${icon}</div><div class="min-w-0"><div class="nb-strong text-night">${title}</div><div class="mt-1 text-slate" style="font-size:0.8125rem;line-height:1.35">${text}</div></div></div></div>`
      }).join('')}</div>`
    : ''

  const primaryBtn = d.showPrimary && primary.href
    ? `<a href="${escapeHtml(primary.href)}" target="${escapeHtml(primary.target || '_self')}"${primary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta global-button inline-flex items-center justify-center">${escapeHtml(d.primaryText || 'Собрать')}<span class="ml-3">→</span></a>`
    : ''

  const secondaryBtn = d.showSecondary && secondary.href
    ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center px-1 py-2 text-night hover:text-night/80 transition"><span class="border-b border-black/20 hover:border-black/50">${escapeHtml(d.secondaryText || 'Подробнее')}</span></a>`
    : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div class="lg:col-span-5">
        <div class="rounded-[1.75rem] overflow-hidden border border-light-gray shadow-nordic-lg bg-white">
          <div class="relative">
            ${photo}
            <div class="absolute inset-0" style="background:linear-gradient(180deg, rgba(0,0,0,0.03), rgba(0,0,0,0.25))"></div>
            ${photoCaption}
          </div>
        </div>
      </div>
      <div class="lg:col-span-7">
        <div class="inline-flex items-center gap-3">
          <div class="h-[10px] w-[10px] rounded-full" style="background-color:${escapeHtml(accent)}"></div>
          ${kicker}
        </div>
        <${tag} class="nb-h1 mt-5 text-night" style="--nb-font-size:clamp(2.05rem, 3.2vw, 3.35rem);line-height:1.06;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
        ${subtitle}
        ${featuresHtml}
        <div class="mt-9 flex flex-wrap items-center gap-4">${primaryBtn}${secondaryBtn}</div>
      </div>
    </div>
  </div>
</section>`.trim()
}

function iconHtml(iconValue, fallbackColor) {
  const icon = String(iconValue?.icon || '').trim()
  if (!icon) return `<span class="text-slate">—</span>`
  const style = String(iconValue?.style || 'fas').trim() || 'fas'
  const color = String(iconValue?.color || fallbackColor || '#2C5F2D').trim() || (fallbackColor || '#2C5F2D')
  return `<i class="${escapeHtml(style)} ${escapeHtml(icon)}" style="color:${escapeHtml(color)}"></i>`
}

function renderAdvantages01(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const accent = String(d.accentColor || '#2C5F2D')
  const cols = ['2', '3', '4'].includes(String(d.columns)) ? String(d.columns) : '3'
  const gridClass = cols === '2' ? 'grid-cols-1 sm:grid-cols-2' : cols === '4' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
  const isGlass = d.cardStyle !== 'solid'
  const cardBase = isGlass
    ? 'nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic'
    : 'nb-card rounded-2xl bg-white border border-light-gray shadow-nordic'

  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(1.75rem, 2.6vw, 2.5rem);line-height:1.12;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7;max-width:62ch">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const cards = items.length
    ? `<div class="mt-10 grid ${gridClass} gap-4">${items.slice(0, 12).map((it, idx) => {
        const item = it || {}
        const l = normalizeLink(item.link)
        const badge = item.badge
          ? `<div class="nb-chip inline-flex items-center rounded-full bg-light-gray/40 border border-light-gray text-slate">${escapeHtml(item.badge)}</div>`
          : ''

        const content = `
          <div class="${cardBase}">
            <div class="flex items-start gap-3">
              <div class="w-11 h-11 rounded-xl bg-white/60 border border-light-gray flex items-center justify-center" style="box-shadow:0 1px 0 rgba(0,0,0,0.02)">
                ${iconHtml(item.icon, accent)}
              </div>
              <div class="flex-1 min-w-0">
                ${badge}
                <div class="mt-2 font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
                ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
              </div>
            </div>
          </div>
        `.trim()
        if (l.href) {
          return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${content}</a>`
        }
        return `<div>${content}</div>`
      }).join('')}</div>`
    : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    ${header}
    ${cards}
  </div>
</section>`.trim()
}

function renderAdvantages02(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined
  const split = d.layoutStyle !== 'full'

  const accent = String(d.accentColor || '#2C5F2D')
  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const left = `
    <div class="${split ? 'lg:col-span-5' : ''}">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(1.75rem, 2.6vw, 2.4rem);line-height:1.14;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const rows = items.slice(0, 12).map((it, idx) => {
    const item = it || {}
    const l = normalizeLink(item.link)
    const divider = d.showDividers && idx !== items.length - 1 ? `<div class="h-px bg-light-gray"></div>` : ''
    const row = `
      <div class="px-5 py-4">
        <div class="flex items-start gap-4">
          <div class="w-10 h-10 rounded-xl bg-white border border-light-gray flex items-center justify-center">
            ${iconHtml(item.icon, accent)}
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-baseline justify-between gap-3">
              <div class="font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
              ${item.meta ? `<div class="text-xs text-slate" style="letter-spacing:0.06em">${escapeHtml(item.meta)}</div>` : ''}
            </div>
            ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
          </div>
        </div>
      </div>
    `.trim()

    const wrapped = l.href
      ? `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block hover:bg-light-gray/30 transition">${row}</a>`
      : `<div>${row}</div>`
    return `<div>${wrapped}${divider}</div>`
  })

  const right = `
    <div class="${split ? 'lg:col-span-7' : 'mt-8'}">
      <div class="rounded-3xl border border-light-gray bg-white/70 backdrop-blur shadow-nordic overflow-hidden">
        ${rows.join('')}
      </div>
    </div>
  `.trim()

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="${split ? 'grid grid-cols-1 lg:grid-cols-12 gap-10 items-start' : 'max-w-3xl'}">
      ${left}
      ${right}
    </div>
  </div>
</section>`.trim()
}

function renderAdvantages03(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const accent = String(d.accentColor || '#2C5F2D')
  const lineColor = String(d.lineColor || '#E5E7EB')
  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(1.75rem, 2.6vw, 2.4rem);line-height:1.14;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const cards = items.slice(0, 12).map((it, idx) => {
    const item = it || {}
    const l = normalizeLink(item.link)
    const card = `
      <div class="nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
        <div class="flex items-start gap-4">
          <div class="w-10 h-10 rounded-xl bg-white border border-light-gray flex items-center justify-center">
            ${iconHtml(item.icon, accent)}
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-baseline justify-between gap-3">
              <div class="font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
              ${item.label ? `<div class="text-xs text-slate" style="letter-spacing:0.14em">${escapeHtml(item.label)}</div>` : ''}
            </div>
            ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
          </div>
        </div>
      </div>
    `.trim()
    const wrapped = l.href
      ? `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${card}</a>`
      : card
    return `
      <div class="relative pl-8 sm:pl-10">
        <div class="absolute left-3 sm:left-4 top-6 w-3 h-3 rounded-full" style="background-color:${escapeHtml(accent)}"></div>
        ${wrapped}
      </div>
    `.trim()
  })

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    ${header}
    ${items.length ? `
      <div class="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div class="lg:col-span-1 hidden lg:block"></div>
        <div class="lg:col-span-11">
          <div class="relative">
            <div class="absolute left-4 sm:left-5 top-0 bottom-0 w-px" style="background-color:${escapeHtml(lineColor)}"></div>
            <div class="space-y-4">${cards.join('')}</div>
          </div>
        </div>
      </div>
    ` : ''}
  </div>
</section>`.trim()
}

function renderAdvantages04(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const items = Array.isArray(d.items) ? d.items : []
  const featured = items[0]
  const rest = items.slice(1)

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const accent = String(d.accentColor || '#2C5F2D')
  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(1.75rem, 2.6vw, 2.4rem);line-height:1.14;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const featuredCardClass = d.featuredStyle === 'solid'
    ? 'nb-card rounded-3xl bg-white border border-light-gray shadow-nordic'
    : 'rounded-3xl overflow-hidden border border-light-gray shadow-nordic bg-light-gray'

  const featuredHtml = featured ? (() => {
    const l = normalizeLink(featured.link)
    const img = d.featuredStyle !== 'solid'
      ? `<div class="aspect-[4/3]" style="background-image:linear-gradient(135deg, rgba(44,95,45,0.18), rgba(231,236,232,0.65))"></div>`
      : ''
    const badge = featured.badge && d.featuredStyle === 'solid'
      ? `<div class="px-6 pt-6"><div class="nb-chip inline-flex items-center rounded-full bg-light-gray/40 border border-light-gray text-slate">${escapeHtml(featured.badge)}</div></div>`
      : ''
    const icon = iconHtml(featured.icon, accent)
    const body = `
      <div class="${featuredCardClass}">
        ${img}
        <div class="${d.featuredStyle === 'solid' ? '' : 'px-6 py-6'}">
          ${badge}
          <div class="${d.featuredStyle === 'solid' ? 'px-6 pb-6' : ''}">
            <div class="flex items-start gap-4">
              <div class="w-11 h-11 rounded-xl bg-white border border-light-gray flex items-center justify-center">${icon}</div>
              <div class="flex-1 min-w-0">
                <div class="font-semibold text-night" style="font-size:calc(1.125rem * var(--card-scale, 1))">${escapeHtml(featured.title || '')}</div>
                ${featured.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.925rem * var(--card-scale, 1))">${escapeHtml(featured.text)}</div>` : ''}
              </div>
            </div>
          </div>
        </div>
      </div>
    `.trim()
    if (l.href) {
      return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${body}</a>`
    }
    return body
  })() : ''

  const grid = rest.slice(0, 8).map((it, idx) => {
    const item = it || {}
    const l = normalizeLink(item.link)
    const badge = item.badge
      ? `<div class="nb-chip inline-flex items-center rounded-full bg-light-gray/40 border border-light-gray text-slate">${escapeHtml(item.badge)}</div>`
      : ''
    const card = `
      <div class="nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 rounded-xl bg-white border border-light-gray flex items-center justify-center">${iconHtml(item.icon, accent)}</div>
          <div class="flex-1 min-w-0">
            ${badge}
            <div class="mt-2 font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
            ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
          </div>
        </div>
      </div>
    `.trim()
    if (l.href) {
      return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${card}</a>`
    }
    return `<div>${card}</div>`
  })

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    ${header}
    <div class="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
      ${featured ? `<div class="lg:col-span-6">${featuredHtml}</div>` : ''}
      <div class="${featured ? 'lg:col-span-6' : 'lg:col-span-12'}">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${grid.join('')}</div>
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderAdvantages05(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const accent = String(d.accentColor || '#2C5F2D')
  const cols = ['2', '3', '4'].includes(String(d.columns)) ? String(d.columns) : '4'
  const gridClass = cols === '2' ? 'grid-cols-1 sm:grid-cols-2' : cols === '3' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'

  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(1.75rem, 2.6vw, 2.4rem);line-height:1.14;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const tiles = items.length
    ? `<div class="mt-10 grid ${gridClass} gap-4">${items.slice(0, 12).map((it, idx) => {
        const item = it || {}
        const l = normalizeLink(item.link)
        const tile = `
          <div class="nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
            <div class="flex items-start justify-between gap-4">
              <div class="w-11 h-11 rounded-xl bg-white border border-light-gray flex items-center justify-center">${iconHtml(item.icon, accent)}</div>
              ${item.badge ? `<div class="text-xs text-slate" style="letter-spacing:0.16em">${escapeHtml(item.badge)}</div>` : ''}
            </div>
            <div class="mt-3 font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
            ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
          </div>
        `.trim()
        if (l.href) {
          return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${tile}</a>`
        }
        return `<div>${tile}</div>`
      }).join('')}</div>`
    : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    ${header}
    ${tiles}
  </div>
</section>`.trim()
}

function renderAdvantages06(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const accent = String(d.accentColor || '#2C5F2D')
  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const quoteBlock = (d.quote || d.quoteAuthor)
    ? `
      <div class="mt-8 rounded-3xl border border-light-gray bg-white/70 backdrop-blur shadow-nordic px-6 py-6">
        ${d.quote ? `<div class="text-night" style="font-size:calc(1rem * var(--card-scale, 1));line-height:1.65">${escapeHtml(d.quote)}</div>` : ''}
        ${d.quoteAuthor ? `<div class="mt-4 text-xs text-slate" style="letter-spacing:0.16em">— ${escapeHtml(d.quoteAuthor)}</div>` : ''}
        <div class="mt-5 h-px" style="background-color:rgba(0,0,0,0.06)"></div>
        <div class="mt-4 flex items-center gap-2 text-xs text-slate">
          <span class="inline-block w-2 h-2 rounded-full" style="background-color:${escapeHtml(accent)}"></span>
          <span>Акцент можно менять в настройках</span>
        </div>
      </div>
    `.trim()
    : ''

  const headerLeft = `
    <div class="lg:col-span-5">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(1.75rem, 2.6vw, 2.4rem);line-height:1.14;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''}
      ${quoteBlock}
    </div>
  `.trim()

  const cards = items.slice(0, 12).map((it, idx) => {
    const item = it || {}
    const l = normalizeLink(item.link)
    const card = `
      <div class="nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 rounded-xl bg-white border border-light-gray flex items-center justify-center">${iconHtml(item.icon, accent)}</div>
          <div class="flex-1 min-w-0">
            <div class="font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
            ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
          </div>
        </div>
      </div>
    `.trim()
    if (l.href) {
      return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${card}</a>`
    }
    return `<div>${card}</div>`
  })

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      ${headerLeft}
      <div class="lg:col-span-7">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${cards.join('')}</div>
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderHeadingMagazine(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const tone = d.tone === 'light' ? 'light' : 'dark'
  const toneClass = tone === 'light' ? 'text-white' : 'text-night'
  const subToneClass = tone === 'light' ? 'text-white/85' : 'text-slate'
  const align = d.align === 'center' ? 'center' : 'left'
  const alignClass = align === 'center' ? 'text-center' : 'text-left'
  const accent = (d.accentColor || '#2C5F2D').trim()
  const variant = String(d.variant || '01').padStart(2, '0')

  const kicker = d.kicker ? `<div class="${toneClass} text-xs tracking-[0.22em] uppercase">${escapeHtml(d.kicker)}</div>` : ''
  const title = `<${tag} class="${toneClass} nb-h1 leading-[1.05]">${escapeHtml(d.title || '')}</${tag}>`
  const subtitle = d.subtitle ? `<div class="${subToneClass} nb-body mt-3 leading-relaxed ${align === 'center' ? 'mx-auto max-w-2xl' : 'max-w-2xl'}">${escapeHtml(d.subtitle)}</div>` : ''
  const divider = d.showDivider
    ? `<div class="${align === 'center' ? 'mt-6 flex justify-center' : 'mt-6'}"><div class="h-px w-24" style="background-color:${tone === 'light' ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.12)'}"></div></div>`
    : ''

  const body = (() => {
    if (variant === '02') {
      return `${kicker}<div class="mt-3">${title}<div class="mt-4 flex justify-center"><div class="h-px w-40" style="background-color:${tone === 'light' ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.10)'}"></div></div>${subtitle}</div>`
    }
    if (variant === '03') {
      const num = escapeHtml(String(d.number || '01').padStart(2, '0'))
      const numStyle = `color:${tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.06)'}`
      const numPos = align === 'center' ? 'left:50%;transform:translateX(-50%);' : 'left:0;'
      return `<div class="relative"><div class="absolute -top-6 text-[72px] sm:text-[96px] font-black tracking-tight select-none" style="${numStyle};${numPos}">${num}</div><div class="relative">${kicker}<div class="mt-2">${title}</div>${subtitle}${divider}</div></div>`
    }
    if (variant === '04') {
      return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end"><div class="lg:col-span-7">${kicker}<div class="mt-2">${title}</div></div><div class="lg:col-span-5">${subtitle}</div></div>`
    }
    if (variant === '05') {
      const badge = escapeHtml(d.badge || 'СЕЙЧАС')
      const badgeStyle = tone === 'light'
        ? 'background-color:rgba(255,255,255,0.14);border-color:rgba(255,255,255,0.25);color:#fff;'
        : ''
      const badgeHtml = `<div class="${align === 'center' ? 'flex justify-center' : ''}"><div class="inline-flex items-center rounded-full border border-light-gray bg-white/70 backdrop-blur px-3 py-1 text-[11px] tracking-[0.18em] uppercase text-night" style="${badgeStyle}">${badge}</div></div>`
      return `${badgeHtml}<div class="mt-4">${title}</div>${subtitle}${divider}`
    }
    if (variant === '06') {
      return `${kicker}<div class="mt-2">${title}</div><div class="${align === 'center' ? 'mt-4 flex justify-center' : 'mt-4'}"><div class="h-1 w-16 rounded-full" style="background-color:${escapeHtml(accent)}"></div></div>${subtitle}`
    }
    if (variant === '07') {
      const qStyle = `color:${escapeHtml(accent)};opacity:${tone === 'light' ? '0.9' : '0.8'}`
      const q = `<div class="${align === 'center' ? 'flex justify-center' : ''}"><div class="text-5xl leading-none select-none" style="${qStyle}">“</div></div>`
      return `<div class="relative">${q}<div class="mt-2">${kicker}${title}${subtitle}${divider}</div></div>`
    }
    if (variant === '08') {
      const barStyle = `background-color:${escapeHtml(accent)};height:56px;opacity:${tone === 'light' ? '0.9' : '0.85'}`
      return `<div class="${align === 'center' ? 'mx-auto max-w-3xl' : 'max-w-3xl'}"><div class="flex items-start gap-4"><div class="w-1 rounded-full" style="${barStyle}"></div><div class="flex-1">${kicker}<div class="mt-2">${title}</div>${subtitle}</div></div></div>`
    }
    if (variant === '09') {
      const pillStyle = tone === 'light'
        ? 'background-color:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.25);'
        : 'background-color:rgba(44,95,45,0.10);border:1px solid rgba(44,95,45,0.22);'
      const pill = `<div class="${align === 'center' ? 'flex justify-center' : ''}"><div class="inline-flex items-center rounded-full px-3 py-1 text-xs ${toneClass} nb-strong" style="${pillStyle}">${escapeHtml(d.kicker || 'РАЗДЕЛ')}</div></div>`
      return `${pill}<div class="mt-4">${title}</div>${subtitle}${divider}`
    }
    if (variant === '10') {
      return `<div class="${align === 'center' ? 'mx-auto max-w-3xl' : 'max-w-3xl'}">${title}${subtitle}</div>`
    }
    return `${kicker}<div class="mt-2">${title}</div>${subtitle}${divider}`
  })()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;`
  return `
<section${anchorAttr} class="bg-white" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="${alignClass}">${body}</div>
  </div>
</section>`.trim()
}

function hexIsDark(input) {
  const m = String(input || '').match(/#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})/)
  if (!m) return false
  const hex = m[0].replace('#', '')
  const norm = hex.length === 3
    ? hex.split('').map((ch) => ch + ch).join('')
    : hex.length === 8
      ? hex.slice(0, 6)
      : hex

  const r = parseInt(norm.slice(0, 2), 16) / 255
  const g = parseInt(norm.slice(2, 4), 16) / 255
  const b = parseInt(norm.slice(4, 6), 16) / 255
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luminance < 0.55
}

function computeTextBlockSkin(d) {
  const backgroundPreset = String(d?.backgroundPreset || 'light')
  const backgroundColor = String(d?.backgroundColor || '#FFFFFF').trim() || '#FFFFFF'
  const autoTone = d?.autoTone !== false

  const background = (() => {
    switch (backgroundPreset) {
      case 'transparent':
        return 'transparent'
      case 'dark':
        return '#0B1220'
      case 'accent':
        return String(d?.accentColor || '#0E3B2E').trim() || '#0E3B2E'
      case 'custom':
        return backgroundColor
      case 'light':
      default:
        return '#FFFFFF'
    }
  })()

  const tone = (() => {
    if (!autoTone) return d?.tone === 'light' ? 'light' : 'dark'
    if (backgroundPreset === 'dark') return 'light'
    if (backgroundPreset === 'custom') return hexIsDark(background) ? 'light' : 'dark'
    if (backgroundPreset === 'accent') return hexIsDark(background) ? 'light' : 'dark'
    if (backgroundPreset === 'transparent') return d?.tone === 'light' ? 'light' : 'dark'
    return 'dark'
  })()

  const useCustomTextColors = !!d?.useCustomTextColors
  const textColor = useCustomTextColors ? String(d?.textColor || '').trim() : ''
  const mutedTextColor = useCustomTextColors ? String(d?.mutedTextColor || '').trim() : ''

  return { background, tone, textColor, mutedTextColor }
}

function renderTextMagazine01(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const maxWidth = (() => {
    switch (String(d.maxWidth || 'narrow')) {
      case 'wide':
        return '1140px'
      case 'normal':
        return '860px'
      case 'narrow':
      default:
        return '720px'
    }
  })()

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const showRule = d.showRule !== false
  const dropCap = d.dropCap !== false

  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const dropCapStyle = dropCap
    ? (tone === 'light' ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-black first-letter:text-white' : 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-black first-letter:text-night')
    : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <article class="mx-auto" style="max-width:${escapeHtml(maxWidth)}">
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.lead ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.lead)}</div>` : ''}
      ${showRule ? `<div class="mt-6"><div class="h-px w-28" style="background-color:${escapeHtml(accent)}"></div></div>` : ''}
      <div class="${toneMutedClass} nb-body mt-6 leading-relaxed ${dropCapStyle}" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.body || '')}</div>
    </article>
  </div>
</section>`.trim()
}

function renderTextRich01(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const maxWidth = (() => {
    switch (String(d.maxWidth || 'wide')) {
      case 'narrow':
        return '720px'
      case 'normal':
        return '860px'
      case 'wide':
      default:
        return '1140px'
    }
  })()

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const dropCap = d.dropCap !== false
  const dropCapStyle = dropCap
    ? (tone === 'light'
      ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-black first-letter:text-white'
      : 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-black first-letter:text-night')
    : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  const rubrics = Array.isArray(d.rubrics) ? d.rubrics : []
  const rubricsHtml = d.showRubricsNav !== false && rubrics.length > 0
    ? `<div class="flex gap-6">
        ${rubrics.map((r, idx) => {
          const label = String(r?.label || '').trim() || `Рубрика ${idx + 1}`
          const href = String(r?.href || '#')
          const color = idx === 0 ? `color:${escapeHtml(accent)};` : ''
          const cls = idx === 0 ? 'text-night' : toneMutedClass
          return `<a href="${escapeHtml(href)}" class="text-xs tracking-[0.22em] uppercase whitespace-nowrap ${cls}" style="${color}">${escapeHtml(label)}</a>`
        }).join('')}
      </div>`
    : ''

  const coverSrc = String(d.coverImage || '').trim()
  const coverHtml = coverSrc
    ? `<div class="bg-light-gray overflow-hidden nb-media shadow-nordic">
        <img src="${escapeHtml(coverSrc)}" alt="${escapeHtml(d.title || '')}" class="w-full h-auto object-cover" loading="lazy" />
      </div>
      ${d.coverCaption ? `<div class="${toneMutedClass} text-xs mt-3" style="${mutedStyle}">${escapeHtml(d.coverCaption)}</div>` : ''}`
    : ''

  const inlineSrc = String(d.inlineImage || '').trim()
  const inlineHtml = (d.showInlineImage !== false && inlineSrc)
    ? `<div class="mt-8">
        <div class="bg-light-gray overflow-hidden nb-media shadow-nordic">
          <img src="${escapeHtml(inlineSrc)}" alt="" class="w-full h-auto object-cover" loading="lazy" />
        </div>
        ${d.inlineCaption ? `<div class="${toneMutedClass} text-xs mt-3" style="${mutedStyle}">${escapeHtml(d.inlineCaption)}</div>` : ''}
      </div>`
    : ''

  const pullQuoteHtml = (d.showPullQuote !== false && d.pullQuote)
    ? `<div class="mt-8 nb-surface border border-light-gray bg-white/70 p-6 shadow-nordic">
        <div class="${toneTitleClass} nb-h2 text-lg leading-relaxed" style="${titleStyle};white-space:pre-line">${escapeHtml(d.pullQuote)}</div>
        ${d.pullQuoteAuthor ? `<div class="${toneMutedClass} text-xs mt-3" style="${mutedStyle}">${escapeHtml(d.pullQuoteAuthor)}</div>` : ''}
      </div>`
    : ''

  const author = d.author || null
  const authorHtml = (d.showAuthor !== false && author)
    ? `<div class="mt-10 nb-surface border border-light-gray bg-white/70 p-6 shadow-nordic">
        <div class="flex gap-5 items-start">
          ${author?.avatar ? `<img src="${escapeHtml(author.avatar)}" alt="${escapeHtml(author?.name || '')}" class="w-14 h-14 rounded-full object-cover" loading="lazy" />` : `<div class="w-14 h-14 rounded-full bg-light-gray"></div>`}
          <div class="min-w-0">
            ${author?.name ? `<div class="${toneTitleClass} nb-strong" style="${titleStyle}">${escapeHtml(author.name)}</div>` : ''}
            ${author?.role ? `<div class="${toneMutedClass} text-xs mt-1" style="${mutedStyle}">${escapeHtml(author.role)}</div>` : ''}
            ${author?.bio ? `<div class="${toneMutedClass} nb-body mt-3 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(author.bio)}</div>` : ''}
          </div>
        </div>
      </div>`
    : ''

  const bodyHtml = ensureRichTextHtml(d.body || '')

  const desktopColumnCount = (() => {
    const n = parseInt(String(d.columnsDesktop || '2'), 10)
    return Number.isFinite(n) ? Math.min(3, Math.max(1, n)) : 2
  })()
  const mobileColumnCount = (() => {
    const n = parseInt(String(d.columnsMobile || '1'), 10)
    return Number.isFinite(n) ? Math.min(2, Math.max(1, n)) : 1
  })()

  const columnsStyleTag = `
<style>
  .nb-body-rich-01 .nb-columns { column-count:${desktopColumnCount}; column-gap:2.75rem; }
  @media (max-width: 640px) { .nb-body-rich-01 .nb-columns { column-count:${mobileColumnCount}; } }
</style>
  `.trim()

  const metaHtml = d.showMeta !== false
    ? `<div class="mt-6 flex items-center justify-between gap-4">
        <div class="${toneMutedClass} text-xs" style="${mutedStyle}">${escapeHtml(d.metaLeft || '')}</div>
        <div class="${toneMutedClass} text-xs" style="${mutedStyle}">${escapeHtml(d.metaRight || '')}</div>
      </div>`
    : ''

  return `
<section${anchorAttr} class="nb-body-rich-01" style="${sectionStyle}">
  ${columnsStyleTag}
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <article class="mx-auto" style="max-width:${escapeHtml(maxWidth)}">
      ${rubricsHtml}
      ${d.kicker ? `<div class="${toneMutedClass} mt-6 text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.lead ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.lead)}</div>` : ''}
      ${metaHtml}
      ${coverHtml ? `<div class="mt-10">${coverHtml}</div>` : ''}
      <div class="${toneMutedClass} nb-body mt-8 leading-relaxed ${dropCapStyle} nb-richtext nb-columns" style="${mutedStyle}">${bodyHtml}</div>
      ${pullQuoteHtml}
      ${inlineHtml}
      ${authorHtml}
    </article>
  </div>
</section>
  `.trim()
}

function renderTextRich02(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const surfaceClass = tone === 'light'
    ? 'border-white/15 bg-white/5'
    : 'border-black/10 bg-white/50'

  const maxWidth = (() => {
    switch (String(d.maxWidth || 'wide')) {
      case 'narrow':
        return '720px'
      case 'normal':
        return '860px'
      case 'wide':
      default:
        return '1140px'
    }
  })()

  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const useCustomTextColors = !!d?.useCustomTextColors
  const accentColor = useCustomTextColors ? String(d?.accentColor || '').trim() : ''
  const accentStyle = accentColor ? `color:${escapeHtml(accentColor)};` : ''
  const iconFallbackColor = accentColor || '#2C5F2D'

  const title = String(d.title || '')
  const introHtml = ensureRichTextHtml(d.intro || '')
  const bodyHtml = ensureRichTextHtml(d.body || '')

  const showRubricMenu = d.showRubricMenu !== false
  const stickyMenu = d.stickyMenu !== false
  const menuTitle = String(d.menuTitle || 'Рубрики')
  const menuItems = Array.isArray(d.menuItems) ? d.menuItems : []

  const showCards = d.showCards !== false
  const cards = Array.isArray(d.cards) ? d.cards : []

  const showFooterAuthor = d.showFooterAuthor !== false
  const authorName = String(d.authorName || '')
  const authorNoteHtml = ensureRichTextHtml(d.authorNote || '')
  const authorAvatar = String(d.authorAvatar || '').trim()

  const bodyColumns = (() => {
    const n = parseInt(String(d.columnsDesktop || '2'), 10)
    if (!Number.isFinite(n) || n <= 1) return 'column-count:1;'
    return `column-count:${Math.min(Math.max(n, 1), 3)};`
  })()
  const bodyColumnStyle = `${bodyColumns}column-gap:2.25rem;column-rule:${tone === 'light' ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0,0,0,0.08)'};`

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  const cardsHtml = (showCards && cards.length > 0)
    ? `<div class="mt-8 grid gap-4 sm:grid-cols-3">
        ${cards.map((card) => {
          const rawIcon = card?.icon
          const iconValue = typeof rawIcon === 'string'
            ? { icon: rawIcon, style: 'fas', color: iconFallbackColor }
            : rawIcon
          const cTitle = escapeHtml(String(card?.title || ''))
          const cText = escapeHtml(String(card?.text || '')).replace(/\n/g, '<br/>')
          return `<div class="nb-surface rounded-[var(--nb-radius-card)] border ${surfaceClass} backdrop-blur px-4 py-4">
              <div class="flex items-start gap-3">
                ${iconValue ? `<div class="h-9 w-9 rounded-lg border ${surfaceClass} flex items-center justify-center">${iconHtml(iconValue, iconFallbackColor)}</div>` : ''}
                <div class="min-w-0">
                  <div class="${toneTitleClass} nb-h1 text-sm" style="${titleStyle}">${cTitle}</div>
                  <div class="${toneMutedClass} nb-body text-sm mt-1" style="${mutedStyle};white-space:normal">${cText}</div>
                </div>
              </div>
            </div>`
        }).join('')}
      </div>`
    : ''

  const menuHtml = (showRubricMenu && menuItems.length > 0)
    ? `<aside class="hidden lg:block lg:col-span-3 ${stickyMenu ? 'lg:sticky lg:top-24 self-start' : ''}">
        <div class="nb-surface rounded-[var(--nb-radius-card)] border ${surfaceClass} backdrop-blur px-4 py-4">
          <div class="${toneMutedClass} nb-h1 text-xs tracking-[0.18em] uppercase" style="${mutedStyle}">${escapeHtml(menuTitle)}</div>
          <nav class="mt-3">
            <ul class="space-y-2">
              ${menuItems.map((item) => {
                const label = String(item?.label || '').trim()
                if (!label) return ''
                const href = String(item?.href || '#').trim() || '#'
                return `<li><a href="${escapeHtml(href)}" class="${toneTitleClass} nb-body text-sm hover:underline" style="${accentStyle}">${escapeHtml(label)}</a></li>`
              }).join('')}
            </ul>
          </nav>
        </div>
      </aside>`
    : ''

  const authorHtml = showFooterAuthor
    ? `<footer class="mt-12 nb-surface rounded-[var(--nb-radius-card)] border ${surfaceClass} backdrop-blur px-5 py-5">
        <div class="flex items-center gap-4">
          ${authorAvatar ? `<img src="${escapeHtml(authorAvatar)}" alt="" class="nb-media h-12 w-12 rounded-full object-cover border border-black/10" loading="lazy" />` : ''}
          <div class="min-w-0">
            ${authorName ? `<div class="${toneTitleClass} nb-h1 text-sm" style="${titleStyle}">${escapeHtml(authorName)}</div>` : ''}
            ${authorNoteHtml ? `<div class="${toneMutedClass} nb-body nb-richtext text-sm mt-1" style="${mutedStyle}">${authorNoteHtml}</div>` : ''}
          </div>
        </div>
      </footer>`
    : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto" style="max-width:${escapeHtml(maxWidth)}">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        ${menuHtml}

        <div class="${showRubricMenu && menuItems.length > 0 ? 'lg:col-span-9' : 'lg:col-span-12'}">
          <header>
            <h2 class="${toneTitleClass} nb-h1 text-3xl sm:text-4xl leading-tight" style="${titleStyle}">${escapeHtml(title).replace(/\n/g, '<br/>')}</h2>
            ${introHtml ? `<div class="${toneMutedClass} nb-body nb-richtext mt-3 text-base sm:text-lg" style="${mutedStyle}">${introHtml}</div>` : ''}
          </header>

          ${cardsHtml}

          ${bodyHtml ? `<div class="mt-10"><div class="${toneTitleClass} nb-body nb-richtext text-[15px] leading-7" style="${mutedStyle};${bodyColumnStyle}">${bodyHtml}</div></div>` : ''}

          ${authorHtml}
        </div>
      </div>
    </div>
  </div>
</section>
  `.trim()
}

function renderTextRich03(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const surfaceClass = tone === 'light'
    ? 'border-white/15 bg-white/5'
    : 'border-black/10 bg-white/40'

  const maxWidth = (() => {
    switch (String(d.maxWidth || 'wide')) {
      case 'narrow':
        return '720px'
      case 'normal':
        return '860px'
      case 'wide':
      default:
        return '1140px'
    }
  })()

  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const useCustomTextColors = !!d?.useCustomTextColors
  const accentColor = useCustomTextColors ? String(d?.accentColor || '').trim() : ''
  const accentStyle = accentColor ? `color:${escapeHtml(accentColor)};` : ''

  const kicker = String(d.kicker || '')
  const title = String(d.title || '')
  const subtitleHtml = ensureRichTextHtml(d.subtitle || '')

  const showRubricsRow = d.showRubricsRow !== false
  const rubrics = Array.isArray(d.rubrics) ? d.rubrics : []

  const showPhotoCollage = d.showPhotoCollage !== false
  const photo1 = String(d.photo1 || '').trim()
  const photo2 = String(d.photo2 || '').trim()
  const photo3 = String(d.photo3 || '').trim()

  const leadNoteTitle = String(d.leadNoteTitle || '')
  const leadNoteTextHtml = ensureRichTextHtml(d.leadNoteText || '')
  const bodyHtml = ensureRichTextHtml(d.body || '')

  const showAside = d.showAside !== false
  const asideTitle = String(d.asideTitle || '')
  const asideTextHtml = ensureRichTextHtml(d.asideText || '')

  const showFooterAuthor = d.showFooterAuthor !== false
  const authorName = String(d.authorName || '')
  const authorNoteHtml = ensureRichTextHtml(d.authorNote || '')
  const authorAvatar = String(d.authorAvatar || '').trim()

  const isCentered = String(d.layout || 'magazine') === 'centered'
  const columnsDesktop = parseInt(String(d.columnsDesktop || '3'), 10)
  const columnsMobile = parseInt(String(d.columnsMobile || '1'), 10)
  const desktopColumnCount = Number.isFinite(columnsDesktop) ? Math.min(3, Math.max(1, columnsDesktop)) : 3
  const mobileColumnCount = Number.isFinite(columnsMobile) ? Math.min(2, Math.max(1, columnsMobile)) : 1

  const bodyColumnRule = desktopColumnCount > 1
    ? `column-rule:${tone === 'light' ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0,0,0,0.08)'};`
    : ''

  const columnsStyleTag = `
<style>
  .nb-body-rich-03 .nb-columns { column-count:${desktopColumnCount}; column-gap:2.25rem; }
  @media (max-width: 640px) { .nb-body-rich-03 .nb-columns { column-count:${mobileColumnCount}; } }
</style>
  `.trim()

  const borderClass = tone === 'light' ? 'border-white/15' : 'border-black/10'

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  const rubricsHtml = (showRubricsRow && rubrics.length > 0)
    ? `<div class="mt-6 flex flex-wrap gap-2">
        ${rubrics.map((r) => {
          const label = String(r?.label || '').trim()
          if (!label) return ''
          const href = String(r?.href || '#').trim() || '#'
          return `<a href="${escapeHtml(href)}" class="nb-body text-sm px-3 py-1 rounded-full border ${surfaceClass} backdrop-blur hover:bg-white/10" style="${accentStyle}">${escapeHtml(label)}</a>`
        }).join('')}
      </div>`
    : ''

  const photosHtml = showPhotoCollage
    ? `<div class="mt-10 grid grid-cols-12 gap-3">
        <div class="col-span-12 sm:col-span-7">
          ${photo1 ? `<img src="${escapeHtml(photo1)}" alt="" class="nb-media w-full h-[260px] sm:h-[360px] object-cover rounded-[var(--nb-radius-media)] border ${borderClass}" loading="lazy" />` : ''}
        </div>
        <div class="col-span-12 sm:col-span-5 grid grid-cols-2 gap-3">
          ${photo2 ? `<img src="${escapeHtml(photo2)}" alt="" class="nb-media w-full h-[128px] sm:h-[174px] object-cover rounded-[var(--nb-radius-media)] border ${borderClass}" loading="lazy" />` : ''}
          ${photo3 ? `<img src="${escapeHtml(photo3)}" alt="" class="nb-media w-full h-[128px] sm:h-[174px] object-cover rounded-[var(--nb-radius-media)] border ${borderClass}" loading="lazy" />` : ''}
        </div>
      </div>`
    : ''

  const asideHtml = (!isCentered && showAside)
    ? `<aside class="hidden lg:block lg:col-span-4">
        <div class="nb-surface rounded-[var(--nb-radius-card)] border ${surfaceClass} backdrop-blur px-5 py-5 lg:sticky lg:top-24">
          ${asideTitle ? `<div class="${toneMutedClass} nb-h1 text-sm" style="${mutedStyle}">${escapeHtml(asideTitle)}</div>` : ''}
          ${asideTextHtml ? `<div class="${toneTitleClass} nb-body nb-richtext mt-2 text-sm leading-6" style="${mutedStyle}">${asideTextHtml}</div>` : ''}
        </div>
      </aside>`
    : ''

  const authorHtml = showFooterAuthor
    ? `<footer class="mt-12 nb-surface rounded-[var(--nb-radius-card)] border ${surfaceClass} backdrop-blur px-5 py-5">
        <div class="flex items-center gap-4">
          ${authorAvatar ? `<img src="${escapeHtml(authorAvatar)}" alt="" class="nb-media h-12 w-12 rounded-full object-cover border ${borderClass}" loading="lazy" />` : ''}
          <div class="min-w-0">
            ${authorName ? `<div class="${toneTitleClass} nb-h1 text-sm" style="${titleStyle}">${escapeHtml(authorName)}</div>` : ''}
            ${authorNoteHtml ? `<div class="${toneMutedClass} nb-body nb-richtext text-sm mt-1" style="${mutedStyle}">${authorNoteHtml}</div>` : ''}
          </div>
        </div>
      </footer>`
    : ''

  return `
<section${anchorAttr} class="nb-body-rich-03" style="${sectionStyle}">
  ${columnsStyleTag}
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto" style="max-width:${escapeHtml(maxWidth)}">
      <header class="max-w-4xl">
        ${kicker ? `<div class="${toneMutedClass} nb-h2 text-xs sm:text-sm tracking-[0.18em] uppercase" style="${mutedStyle}">${escapeHtml(kicker)}</div>` : ''}
        <h2 class="${toneTitleClass} nb-h1 text-3xl sm:text-5xl leading-[1.05] mt-3" style="${titleStyle}">${escapeHtml(title).replace(/\n/g, '<br/>')}</h2>
        ${subtitleHtml ? `<div class="${toneMutedClass} nb-body nb-richtext mt-4 text-base sm:text-lg" style="${mutedStyle}">${subtitleHtml}</div>` : ''}
        ${rubricsHtml}
      </header>

      ${photosHtml}

      <div class="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div class="${isCentered ? 'lg:col-span-12' : 'lg:col-span-8'}">
          <div class="nb-surface rounded-[var(--nb-radius-card)] border ${surfaceClass} backdrop-blur px-5 py-5">
            ${leadNoteTitle ? `<div class="${toneMutedClass} nb-h1 text-sm" style="${mutedStyle}">${escapeHtml(leadNoteTitle)}</div>` : ''}
            ${leadNoteTextHtml ? `<div class="${toneTitleClass} nb-body nb-richtext mt-2 text-sm leading-6" style="${mutedStyle}">${leadNoteTextHtml}</div>` : ''}
          </div>

          ${bodyHtml ? `<div class="mt-8"><div class="${toneTitleClass} nb-body nb-richtext nb-columns text-[15px] leading-7" style="${mutedStyle};${bodyColumnRule}">${bodyHtml}</div></div>` : ''}

          ${authorHtml}
        </div>

        ${asideHtml}
      </div>
    </div>
  </div>
</section>
  `.trim()
}

function renderTextMagazine02(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const variant = String(d.layoutVariant || 'imageRight')
  const imageFirst = variant === 'imageLeft'
  const stacked = variant === 'stacked'

  const aspect = String(d.imageAspect || '4/5')
  const aspectStyle = aspect === '16/9'
    ? 'aspect-ratio:16/9;'
    : aspect === '3/2'
      ? 'aspect-ratio:3/2;'
      : 'aspect-ratio:4/5;'

  const roundedClass = d.imageRounded === false ? '' : 'rounded-2xl'
  const shadowClass = d.imageShadow === false ? '' : 'shadow-nordic'
  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const showDivider = d.showDivider !== false

  const img = d.image
    ? `<img src="${escapeHtml(d.image)}" alt="${escapeHtml(d.title || '')}" style="width:100%;height:100%;object-fit:cover;${aspectStyle}" loading="lazy" />`
    : `<div style="width:100%;height:100%;${aspectStyle}" class="bg-light-gray"></div>`

  const imageHtml = `
    <div>
      <div class="bg-light-gray overflow-hidden ${roundedClass} ${shadowClass}">${img}</div>
      ${(d.caption || d.credit) ? `<div class="mt-3 text-xs ${toneMutedClass}" style="${mutedStyle}">${d.caption ? escapeHtml(d.caption) : ''}${d.caption && d.credit ? '<span class="mx-2 opacity-50">•</span>' : ''}${d.credit ? escapeHtml(d.credit) : ''}</div>` : ''}
    </div>
  `.trim()

  const textHtml = `
    <div>
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.lead ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.lead)}</div>` : ''}
      ${showDivider ? `<div class="mt-5"><div class="h-px w-20" style="background-color:${escapeHtml(accent)}"></div></div>` : ''}
      <div class="${toneMutedClass} nb-body mt-6 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.body || '')}</div>
    </div>
  `.trim()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  if (stacked) {
    return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="max-w-5xl mx-auto">
      ${imageHtml}
      <div class="mt-8">${textHtml}</div>
    </div>
  </div>
</section>`.trim()
  }

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div class="lg:col-span-5 ${imageFirst ? 'order-1' : 'order-2'}">${imageHtml}</div>
      <div class="lg:col-span-7 ${imageFirst ? 'order-2' : 'order-1'}">${textHtml}</div>
    </div>
  </div>
</section>`.trim()
}

function renderTextMagazine03(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const columns = String(d.columns || '2')
  const colCount = columns === '3' ? 3 : columns === '1' ? 1 : 2
  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const showRule = d.showRule !== false
  const showPullQuote = d.showPullQuote !== false

  const quoteCard = showPullQuote
    ? `
      <div class="hidden md:block md:col-span-4">
        <div class="sticky top-6 rounded-2xl border border-light-gray p-6 shadow-nordic" style="${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:#fff;'}">
          <div class="text-4xl leading-none" style="color:${escapeHtml(accent)};opacity:${tone === 'light' ? '0.9' : '0.85'}">“</div>
          <div class="${toneTitleClass} text-xl leading-snug mt-2" style="${titleStyle};white-space:pre-line">${escapeHtml(d.pullQuote || '')}</div>
          ${d.pullQuoteAuthor ? `<div class="${toneMutedClass} text-sm mt-4" style="${mutedStyle}">${escapeHtml(d.pullQuoteAuthor)}</div>` : ''}
        </div>
      </div>
    `.trim()
    : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto max-w-5xl">
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.lead ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed max-w-3xl" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.lead)}</div>` : ''}
      ${showRule ? `<div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>` : ''}

      <div class="mt-8 grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
        <div class="md:col-span-8">
          <div class="${toneMutedClass} nb-body leading-relaxed" style="${mutedStyle};white-space:pre-line;column-count:${colCount};column-gap:2.5rem;">${escapeHtml(d.body || '')}</div>
        </div>
        ${quoteCard}
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderTextMagazine04(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const showFacts = d.showFacts !== false
  const showCallout = d.showCallout !== false
  const facts = Array.isArray(d.facts) ? d.facts : []

  const factsHtml = showFacts
    ? `
      <aside class="lg:col-span-4">
        <div class="rounded-2xl border border-light-gray p-6 shadow-nordic" style="${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:#fff;'}">
          <div class="${toneTitleClass} text-sm tracking-[0.18em] uppercase" style="${titleStyle}">Факты</div>
          <div class="mt-5" style="display:flex;flex-direction:column;gap:1.25rem;">
            ${facts.map((f) => {
              const label = escapeHtml(f?.label || '')
              const value = escapeHtml(f?.value || '')
              const text = escapeHtml(f?.text || '')
              return `
                <div style="border-top:${tone === 'light' ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(148,163,184,0.35)'};padding-top:1rem;">
                  <div class="${toneMutedClass} text-xs uppercase tracking-[0.18em]" style="${mutedStyle}">${label}</div>
                  <div class="${toneTitleClass} text-2xl mt-1" style="${titleStyle}">${value}</div>
                  ${text ? `<div class="${toneMutedClass} text-sm mt-2" style="${mutedStyle}">${text}</div>` : ''}
                </div>
              `.trim()
            }).join('')}
          </div>
        </div>
      </aside>
    `.trim()
    : ''

  const calloutHtml = showCallout
    ? `
      <div class="mt-10 rounded-2xl border border-light-gray p-6" style="${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:#F8FAFC;'}">
        <div class="${toneTitleClass} nb-strong" style="${titleStyle}">${escapeHtml(d.calloutTitle || '')}</div>
        <div class="${toneMutedClass} mt-2 text-sm leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.calloutText || '')}</div>
      </div>
    `.trim()
    : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto max-w-6xl">
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.intro ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed max-w-3xl" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.intro)}</div>` : ''}
      <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>

      <div class="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div class="${showFacts ? 'lg:col-span-8' : 'lg:col-span-12'}">
          <div class="${toneMutedClass} nb-body leading-relaxed" style="${mutedStyle};white-space:pre-line;column-count:3;column-gap:2.5rem;">${escapeHtml(d.body || '')}</div>
          ${calloutHtml}
        </div>
        ${factsHtml}
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderTextMagazine05(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const showAvatar = d.showAvatar !== false
  const showNumbering = d.showNumbering !== false
  const qa = Array.isArray(d.qa) ? d.qa : []

  const avatarHtml = showAvatar
    ? `
      <aside class="md:col-span-4">
        <div class="rounded-2xl border border-light-gray p-6 shadow-nordic" style="${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:#fff;'}">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 rounded-full overflow-hidden bg-light-gray" style="flex-shrink:0;">
              ${d.avatar ? `<img src="${escapeHtml(d.avatar)}" alt="${escapeHtml(d.personName || '')}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:rgba(100,116,139,0.8);">👤</div>`}
            </div>
            <div style="min-width:0;">
              <div class="${toneTitleClass} nb-strong" style="${titleStyle};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(d.personName || '')}</div>
              <div class="${toneMutedClass} text-sm mt-1" style="${mutedStyle};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(d.personRole || '')}</div>
            </div>
          </div>
        </div>
      </aside>
    `.trim()
    : ''

  const qaHtml = qa.map((it, idx) => {
    const q = escapeHtml(it?.question || '')
    const a = escapeHtml(it?.answer || '')
    return `
      <div class="rounded-2xl border border-light-gray p-6" style="${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:rgba(248,250,252,0.8);'}">
        <div style="display:flex;align-items:flex-start;gap:1rem;">
          ${showNumbering ? `<div style="width:36px;height:36px;border-radius:9999px;display:flex;align-items:center;justify-content:center;font-weight:600;border:1px solid ${tone === 'light' ? 'rgba(255,255,255,0.22)' : 'rgba(44,95,45,0.18)'};background:${tone === 'light' ? 'rgba(255,255,255,0.16)' : 'rgba(44,95,45,0.10)'};color:${tone === 'light' ? '#fff' : '#0B1220'};flex-shrink:0;">${idx + 1}</div>` : ''}
          <div style="min-width:0;">
            <div class="${toneTitleClass} text-lg nb-strong" style="${titleStyle}">${q}</div>
            <div class="${toneMutedClass} mt-3 leading-relaxed" style="${mutedStyle};white-space:pre-line">${a}</div>
          </div>
        </div>
      </div>
    `.trim()
  }).join('\n')

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto max-w-5xl">
      <div class="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div class="${showAvatar ? 'md:col-span-8' : 'md:col-span-12'}">
          ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
          <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
          ${d.intro ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.intro)}</div>` : ''}
          <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
        </div>
        ${avatarHtml}
      </div>

      <div class="mt-10" style="display:flex;flex-direction:column;gap:1.75rem;">
        ${qaHtml}
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderTextMagazine06(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const notes = Array.isArray(d.notes) ? d.notes : []
  const asidePosition = String(d.asidePosition || 'right')
  const sticky = d.stickyAside !== false
  const noteStyle = String(d.noteStyle || 'border')

  const noteCardBase = (() => {
    if (noteStyle === 'fill') return `${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:#F8FAFC;'}border:1px solid #E2E8F0;border-radius:16px;padding:20px;`
    if (noteStyle === 'minimal') return 'padding:8px;'
    return `${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:#fff;'}border:1px solid #E2E8F0;border-radius:16px;padding:20px;box-shadow:0 12px 30px rgba(2,6,23,0.06);`
  })()

  const noteHtml = notes.map((n) => {
    const icon = n?.icon || {}
    const iconClass = `${escapeHtml(icon.style || 'fas')} ${escapeHtml(icon.icon || 'fa-leaf')}`
    const iconColor = escapeHtml(icon.color || accent)
    return `
      <div style="${noteCardBase}">
        <div style="display:flex;align-items:flex-start;gap:12px;">
          <div style="margin-top:2px;font-size:18px;"><i class="${iconClass}" style="color:${iconColor}"></i></div>
          <div style="min-width:0;">
            <div class="${toneTitleClass} text-sm nb-strong" style="${titleStyle}">${escapeHtml(n?.title || '')}</div>
            <div class="${toneMutedClass} text-sm mt-2 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(n?.text || '')}</div>
          </div>
        </div>
      </div>
    `.trim()
  }).join('\n')

  const Aside = `
    <aside style="${sticky ? 'position:sticky;top:24px;' : ''}">
      <div style="display:flex;flex-direction:column;gap:16px;">${noteHtml}</div>
    </aside>
  `.trim()

  const Main = `
    <div>
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
      <div class="${toneMutedClass} nb-body mt-8 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.body || '')}</div>
    </div>
  `.trim()

  const leftAside = asidePosition === 'left'
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      ${leftAside ? `<div class="lg:col-span-4">${Aside}</div>` : ''}
      <div class="lg:col-span-8">${Main}</div>
      ${!leftAside ? `<div class="lg:col-span-4">${Aside}</div>` : ''}
    </div>
  </div>
</section>`.trim()
}

function domSafeId(input) {
  const s = String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '')
  return s || 'id'
}

function renderFaqDetailsList({
  blockKey,
  items,
  openMode,
  openFirst,
  tone,
  toneTitleClass,
  toneMutedClass,
  titleStyle,
  mutedStyle,
  accent,
  variant,
}) {
  const list = Array.isArray(items) ? items : []
  const isLight = tone === 'light'
  const cardBase = (() => {
    if (variant === 'dark') return `border:1px solid rgba(255,255,255,0.15);background:rgba(255,255,255,0.10);`
    return `border:1px solid #E2E8F0;background:#fff;`
  })()

  const mode = String(openMode || 'single')
  const groupName = `faq-${domSafeId(blockKey || 'group')}`

  if (mode === 'single') {
    const css = `
<style>
  .nb-faq-radio{position:absolute;opacity:0;pointer-events:none;}
  .nb-faq-label{list-style:none;cursor:pointer;padding:16px 20px;display:flex;align-items:flex-start;gap:16px;}
  .nb-faq-panel{display:none;padding:0 20px 16px 39px;white-space:pre-line;}
  .nb-faq-radio:checked + .nb-faq-label + .nb-faq-panel{display:block;}
  .nb-faq-icon{transition:transform 150ms ease;}
  .nb-faq-radio:checked + .nb-faq-label .nb-faq-icon{transform:rotate(180deg);}
</style>
    `.trim()

    const html = list
      .map((it, idx) => {
        const q = escapeHtml(it?.question || '')
        const a = escapeHtml(it?.answer || '')
        const checkedAttr = openFirst && idx === 0 ? ' checked' : ''
        const inputId = `${groupName}-${idx}`
        const iconStyle = isLight ? 'color:#fff;opacity:0.85;' : 'color:#0B1220;opacity:0.55;'
        return `
<div class="rounded-2xl shadow-nordic" style="${cardBase}position:relative;">
  <input class="nb-faq-radio" type="radio" name="${escapeHtml(groupName)}" id="${escapeHtml(inputId)}"${checkedAttr} />
  <label class="nb-faq-label" for="${escapeHtml(inputId)}" role="button" tabindex="0">
    <div style="width:3px;height:18px;border-radius:9999px;background:${escapeHtml(accent)};margin-top:4px;flex-shrink:0;"></div>
    <div style="min-width:0;flex:1;">
      <div class="${toneTitleClass} nb-strong" style="${titleStyle}">${q}</div>
    </div>
    <div class="nb-faq-icon" style="margin-top:2px;${iconStyle}"><i class="fas fa-chevron-down"></i></div>
  </label>
  <div class="nb-faq-panel ${toneMutedClass}" style="${mutedStyle}">${a}</div>
</div>
        `.trim()
      })
      .join('\n')

    return `${css}\n${html}`
  }

  return list
    .map((it, idx) => {
      const q = escapeHtml(it?.question || '')
      const a = escapeHtml(it?.answer || '')
      const openAttr = openFirst && idx === 0 ? ' open' : ''
      const icon = isLight ? 'color:#fff;opacity:0.85;' : 'color:#0B1220;opacity:0.55;'
      return `
<details${openAttr} class="rounded-2xl shadow-nordic" style="${cardBase}">
  <summary style="list-style:none;cursor:pointer;padding:16px 20px;display:flex;align-items:flex-start;gap:16px;">
    <div style="width:3px;height:18px;border-radius:9999px;background:${escapeHtml(accent)};margin-top:4px;flex-shrink:0;"></div>
    <div style="min-width:0;flex:1;">
      <div class="${toneTitleClass} nb-strong" style="${titleStyle}">${q}</div>
    </div>
    <div style="margin-top:2px;${icon}"><i class="fas fa-chevron-down"></i></div>
  </summary>
  <div class="${toneMutedClass}" style="${mutedStyle};padding:0 20px 16px 39px;white-space:pre-line;">${a}</div>
</details>
      `.trim()
    })
    .join('\n')
}

function renderFaqMagazine01(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const openMode = String(d.openMode || 'single')
  const openFirst = d.openFirst !== false

  const items = Array.isArray(d.items) ? d.items : []
  const listHtml = renderFaqDetailsList({
    blockKey: block?.id || block?.__exportKey || block?.anchor || block?.type || 'faq-magazine-01',
    items,
    openMode,
    openFirst,
    tone,
    toneTitleClass,
    toneMutedClass,
    titleStyle,
    mutedStyle,
    accent,
    variant: tone === 'light' ? 'dark' : 'light',
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto max-w-5xl">
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
      <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
      <div class="mt-10" style="display:flex;flex-direction:column;gap:12px;">${listHtml}</div>
    </div>
  </div>
</section>`.trim()
}

function renderFaqMagazine02(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const openMode = String(d.openMode || 'single')
  const openFirst = d.openFirst !== false
  const items = Array.isArray(d.items) ? d.items : []

  const listHtml = renderFaqDetailsList({
    blockKey: block?.id || block?.__exportKey || block?.anchor || block?.type || 'faq-magazine-02',
    items,
    openMode,
    openFirst,
    tone,
    toneTitleClass,
    toneMutedClass,
    titleStyle,
    mutedStyle,
    accent,
    variant: tone === 'light' ? 'dark' : 'light',
  })

  const imgSrc = d.image ? escapeHtml(d.image) : ''
  const imagePosition = String(d.imagePosition || 'right')
  const imageFirst = imagePosition === 'left'

  const imageAspect = (() => {
    const v = String(d.imageAspect || '4/5')
    if (v === '3/2') return 'aspect-[3/2]'
    if (v === '16/9') return 'aspect-video'
    return 'aspect-[4/5]'
  })()
  const rounded = d.imageRounded !== false
  const shadow = d.imageShadow !== false

  const imageHtml = `
    <div>
      <div class="${imageAspect} bg-light-gray overflow-hidden ${rounded ? 'rounded-2xl' : ''} ${shadow ? 'shadow-nordic' : ''}">
        ${imgSrc ? `<img src="${imgSrc}" alt="${escapeHtml(d.title || '')}" class="w-full h-full object-cover" loading="lazy" />` : ''}
      </div>
      ${d.imageCaption ? `<div class="${toneMutedClass} text-xs mt-3" style="${mutedStyle}">${escapeHtml(d.imageCaption)}</div>` : ''}
    </div>
  `.trim()

  const textHtml = `
    <div>
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
      <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
      <div class="mt-8" style="display:flex;flex-direction:column;gap:12px;">${listHtml}</div>
    </div>
  `.trim()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div class="lg:col-span-5 ${imageFirst ? 'order-1' : 'order-2'}">${imageHtml}</div>
      <div class="lg:col-span-7 ${imageFirst ? 'order-2' : 'order-1'}">${textHtml}</div>
    </div>
  </div>
</section>`.trim()
}

function renderFaqMagazine03(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const openMode = String(d.openMode || 'multiple')
  const openFirst = !!d.openFirst
  const items = Array.isArray(d.items) ? d.items : []

  const listHtml = renderFaqDetailsList({
    blockKey: block?.id || block?.__exportKey || block?.anchor || block?.type || 'faq-magazine-03',
    items,
    openMode,
    openFirst,
    tone,
    toneTitleClass,
    toneMutedClass,
    titleStyle,
    mutedStyle,
    accent,
    variant: tone === 'light' ? 'dark' : 'light',
  })

  const showImage = d.showImage !== false
  const imgSrc = showImage && d.image ? escapeHtml(d.image) : ''
  const imageAspect = (() => {
    const v = String(d.imageAspect || '16/9')
    if (v === '3/2') return 'aspect-[3/2]'
    if (v === '4/5') return 'aspect-[4/5]'
    return 'aspect-video'
  })()

  const columnsDesktop = String(d.columnsDesktop || '2')
  const colsClass = columnsDesktop === '1' ? 'lg:grid-cols-1' : 'lg:grid-cols-2'

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto max-w-6xl">
      ${imgSrc ? `<div class="w-full ${imageAspect} rounded-3xl overflow-hidden bg-light-gray shadow-nordic"><img src="${imgSrc}" alt="${escapeHtml(d.title || '')}" class="w-full h-full object-cover" loading="lazy" /></div>` : ''}
      <div class="${imgSrc ? 'mt-10' : ''}">
        ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
        <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
        ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed max-w-3xl" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
        <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
        <div class="mt-10 grid grid-cols-1 ${colsClass}" style="gap:12px;">${listHtml}</div>
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderFaqMagazine04(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 90
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 90
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#7DD3FC').trim() || '#7DD3FC'
  const openMode = String(d.openMode || 'single')
  const openFirst = d.openFirst !== false
  const items = Array.isArray(d.items) ? d.items : []

  const listHtml = renderFaqDetailsList({
    blockKey: block?.id || block?.__exportKey || block?.anchor || block?.type || 'faq-magazine-04',
    items,
    openMode,
    openFirst,
    tone,
    toneTitleClass,
    toneMutedClass,
    titleStyle,
    mutedStyle,
    accent,
    variant: 'dark',
  })

  const bgImg = d.backgroundImage ? escapeHtml(d.backgroundImage) : ''
  const overlayStrength = String(d.overlayStrength || 'medium')
  const overlayOpacity = overlayStrength === 'none' ? 0 : overlayStrength === 'soft' ? 0.25 : overlayStrength === 'strong' ? 0.6 : 0.42

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `position:relative;overflow:hidden;padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  ${bgImg ? `<div style="position:absolute;inset:0;background-image:url('${bgImg}');background-size:cover;background-position:center;"></div>` : ''}
  <div style="position:absolute;inset:0;background:#0B1220;opacity:${overlayOpacity};"></div>
  <div style="position:relative;z-index:1;">
    <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
      <div class="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div class="lg:col-span-5">
          ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
          <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
          ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
          <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)};opacity:0.9"></div></div>
        </div>
        <div class="lg:col-span-7" style="display:flex;flex-direction:column;gap:12px;">${listHtml}</div>
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderFaqMagazine05(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const openMode = String(d.openMode || 'single')
  const openFirst = d.openFirst !== false
  const items = Array.isArray(d.items) ? d.items : []

  const listHtml = renderFaqDetailsList({
    blockKey: block?.id || block?.__exportKey || block?.anchor || block?.type || 'faq-magazine-05',
    items,
    openMode,
    openFirst,
    tone,
    toneTitleClass,
    toneMutedClass,
    titleStyle,
    mutedStyle,
    accent,
    variant: tone === 'light' ? 'dark' : 'light',
  })

  const asideImg = d.asideImage ? escapeHtml(d.asideImage) : ''
  const asidePosition = String(d.asidePosition || 'left')
  const sticky = d.stickyAside !== false
  const leftAside = asidePosition === 'left'

  const asideHtml = `
    <aside style="${sticky ? 'position:sticky;top:24px;' : ''}">
      <div class="rounded-3xl shadow-nordic" style="border:1px solid ${tone === 'light' ? 'rgba(255,255,255,0.15)' : '#E2E8F0'};${tone === 'light' ? 'background:rgba(255,255,255,0.10);' : 'background:#fff;'}overflow:hidden;">
        ${asideImg ? `<div class="aspect-[4/3] bg-light-gray"><img src="${asideImg}" alt="" class="w-full h-full object-cover" loading="lazy" /></div>` : ''}
        <div style="padding:24px;">
          <div class="${toneTitleClass} nb-strong text-lg" style="${titleStyle}">${escapeHtml(d.asideTitle || '')}</div>
          <div class="${toneMutedClass} mt-3 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.asideBody || '')}</div>
          <div class="mt-5"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
        </div>
      </div>
    </aside>
  `.trim()

  const mainHtml = `
    <div>
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
      <div class="mt-10" style="display:flex;flex-direction:column;gap:12px;">${listHtml}</div>
    </div>
  `.trim()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      ${leftAside ? `<div class="lg:col-span-4">${asideHtml}</div>` : ''}
      <div class="lg:col-span-8">${mainHtml}</div>
      ${!leftAside ? `<div class="lg:col-span-4">${asideHtml}</div>` : ''}
    </div>
  </div>
</section>`.trim()
}

function renderFaqMagazine06(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const openMode = String(d.openMode || 'multiple')
  const openFirst = d.openFirst !== false
  const items = Array.isArray(d.items) ? d.items : []

  const listHtml = renderFaqDetailsList({
    blockKey: block?.id || block?.__exportKey || block?.anchor || block?.type || 'faq-magazine-06',
    items,
    openMode,
    openFirst,
    tone,
    toneTitleClass,
    toneMutedClass,
    titleStyle,
    mutedStyle,
    accent,
    variant: tone === 'light' ? 'dark' : 'light',
  })

  const showMedia = d.showMedia !== false
  const mediaLayout = String(d.mediaLayout || 'strip')
  const rounded = d.mediaRounded !== false
  const m1 = d.media1 ? escapeHtml(d.media1) : ''
  const m2 = d.media2 ? escapeHtml(d.media2) : ''
  const m3 = d.media3 ? escapeHtml(d.media3) : ''

  const wrapCls = rounded ? 'rounded-2xl' : ''

  const mediaHtml = !showMedia
    ? ''
    : (mediaLayout === 'grid'
      ? `
        <div class="grid grid-cols-2 gap-4">
          <div class="aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m1 ? `<img src="${m1}" alt="" class="w-full h-full object-cover" loading="lazy" />` : ''}</div>
          <div class="aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m2 ? `<img src="${m2}" alt="" class="w-full h-full object-cover" loading="lazy" />` : ''}</div>
          <div class="col-span-2 aspect-video bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m3 ? `<img src="${m3}" alt="" class="w-full h-full object-cover" loading="lazy" />` : ''}</div>
        </div>
      `.trim()
      : `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m1 ? `<img src="${m1}" alt="" class="w-full h-full object-cover" loading="lazy" />` : ''}</div>
          <div class="aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m2 ? `<img src="${m2}" alt="" class="w-full h-full object-cover" loading="lazy" />` : ''}</div>
          <div class="aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m3 ? `<img src="${m3}" alt="" class="w-full h-full object-cover" loading="lazy" />` : ''}</div>
        </div>
      `.trim())

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto max-w-6xl">
      ${mediaHtml}
      <div class="${mediaHtml ? 'mt-10' : ''}">
        ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
        <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
        ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed max-w-3xl" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
        <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
        <div class="mt-10" style="display:flex;flex-direction:column;gap:12px;">${listHtml}</div>
        ${d.footnote ? `<div class="${toneMutedClass} text-xs mt-8 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.footnote)}</div>` : ''}
      </div>
    </div>
  </div>
</section>`.trim()
}

function renderStepsMagazine(block, forcedVariant) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const variant = String(forcedVariant || d.layoutStyle || '01')
  const items = Array.isArray(d.items) ? d.items : []
  const showNumbers = d.showNumbers !== false
  const enableReveal = d.enableReveal !== false
  const revealStagger = d.revealStagger !== false

  const cardBase = (() => {
    if (tone === 'light') return 'border:1px solid rgba(255,255,255,0.15);background:rgba(255,255,255,0.10);'
    return 'border:1px solid #E2E8F0;background:#fff;'
  })()

  const revealCss = enableReveal
    ? `
<style>
  .nb-steps-img{transition:transform 300ms ease;will-change:transform;}
  .nb-steps-imgWrap:hover .nb-steps-img{transform:scale(1.05);}

  @media (prefers-reduced-motion: reduce){
    .nb-reveal{opacity:1!important;transform:none!important;animation:none!important;}
  }

  /* Scroll-driven reveal (без JS). В браузерах без поддержки будет без анимации. */
  @supports (animation-timeline: view()){
    @keyframes nbReveal{to{opacity:1;transform:none;}}
    .nb-reveal{opacity:0;transform:translateY(12px);animation:nbReveal 600ms ease forwards;animation-timeline:view();animation-range: entry 12% cover 30%;}
    .nb-reveal[data-stagger]{animation-delay:calc(var(--i, 0) * 90ms);}
  }
</style>
    `.trim()
    : `
<style>
  .nb-steps-img{transition:transform 300ms ease;will-change:transform;}
  .nb-steps-imgWrap:hover .nb-steps-img{transform:scale(1.05);}
</style>
    `.trim()

  const revealClass = enableReveal ? 'nb-reveal' : ''
  const staggerAttr = enableReveal && revealStagger ? ' data-stagger="1"' : ''

  const headerHtml = `
    <div class="mx-auto max-w-6xl ${revealClass}">
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed max-w-3xl" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
      <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
    </div>
  `.trim()

  const renderIcon = (icon) => {
    const style = escapeHtml(icon?.style || 'fas')
    const name = escapeHtml(icon?.icon || 'fa-check')
    const color = escapeHtml(icon?.color || accent)
    return `<i class="${style} ${name}" style="color:${color}"></i>`
  }

  const renderItemCard = (it, idx) => {
    const item = it || {}
    const label = escapeHtml(item.label || '')
    const title = escapeHtml(item.title || '')
    const text = escapeHtml(item.text || '')
    const img = item.image ? escapeHtml(item.image) : ''
    const l = normalizeLink(item.link)

    const num = showNumbers ? `<div style="width:36px;height:36px;border-radius:9999px;display:flex;align-items:center;justify-content:center;font-weight:600;border:1px solid ${tone === 'light' ? 'rgba(255,255,255,0.22)' : 'rgba(44,95,45,0.18)'};background:${tone === 'light' ? 'rgba(255,255,255,0.16)' : 'rgba(44,95,45,0.10)'};color:${tone === 'light' ? '#fff' : '#0B1220'};flex-shrink:0;">${idx + 1}</div>` : ''

    const iconHtml = item.icon ? `<div style="width:36px;height:36px;border-radius:9999px;display:flex;align-items:center;justify-content:center;${tone === 'light' ? 'background:rgba(255,255,255,0.14);' : 'background:rgba(2,6,23,0.04);'}border:1px solid ${tone === 'light' ? 'rgba(255,255,255,0.18)' : 'rgba(148,163,184,0.35)'};flex-shrink:0;">${renderIcon(item.icon)}</div>` : ''

    const mediaHtml = img
      ? `
        <div class="nb-steps-imgWrap rounded-2xl overflow-hidden bg-light-gray shadow-nordic" style="aspect-ratio:4/3;">
          <img class="nb-steps-img" src="${img}" alt="${title}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />
        </div>
      `.trim()
      : ''

    const content = `
      <div class="rounded-2xl shadow-nordic" style="${cardBase}padding:20px;">
        ${mediaHtml ? `<div>${mediaHtml}</div>` : ''}
        <div style="display:flex;align-items:flex-start;gap:12px;${mediaHtml ? 'margin-top:14px;' : ''}">
          ${iconHtml || num}
          <div style="min-width:0;flex:1;">
            ${label ? `<div class="${toneMutedClass} text-xs uppercase tracking-[0.18em]" style="${mutedStyle}">${label}</div>` : ''}
            <div class="${toneTitleClass} text-lg nb-strong mt-2" style="${titleStyle}">${title}</div>
            ${text ? `<div class="${toneMutedClass} text-sm mt-3 leading-relaxed" style="${mutedStyle};white-space:pre-line">${text}</div>` : ''}
            ${l.href ? `<div class="mt-4"><a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="text-sm font-semibold" style="color:${escapeHtml(accent)}">Подробнее →</a></div>` : ''}
          </div>
        </div>
      </div>
    `.trim()

    const wrapAttrs = enableReveal
      ? ` class="${revealClass}"${staggerAttr} style="--i:${idx};"`
      : ''

    return `<div${wrapAttrs}>${content}</div>`
  }

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  if (variant === '02') {
    const hero = d.heroImage ? escapeHtml(d.heroImage) : ''
    const heroHtml = hero
      ? `<div class="nb-steps-imgWrap rounded-3xl overflow-hidden bg-light-gray shadow-nordic" style="aspect-ratio:4/5;"><img class="nb-steps-img" src="${hero}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" /></div>`
      : ''
    const timeline = items.map((it, idx) => renderItemCard(it, idx)).join('\n')
    return `
<section${anchorAttr} style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div class="lg:col-span-4">
        ${headerHtml}
        ${heroHtml ? `<div class="mt-8">${heroHtml}</div>` : ''}
      </div>
      <div class="lg:col-span-8" style="display:flex;flex-direction:column;gap:14px;">${timeline}</div>
    </div>
  </div>
</section>
    `.trim()
  }

  if (variant === '03') {
    const rows = items.map((it, idx) => {
      const item = it || {}
      const img = item.image ? escapeHtml(item.image) : ''
      const reverse = idx % 2 === 1

      const media = img
        ? `<div class="nb-steps-imgWrap rounded-3xl overflow-hidden bg-light-gray shadow-nordic" style="aspect-ratio:4/3;"><img class="nb-steps-img" src="${img}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" /></div>`
        : `<div class="rounded-3xl bg-light-gray" style="aspect-ratio:4/3;"></div>`

      const text = renderItemCard({ ...item, image: '' }, idx)
      const rowClass = `grid grid-cols-1 lg:grid-cols-12 gap-10 items-start${enableReveal ? ` ${revealClass}` : ''}`
      const rowAttrs = enableReveal ? `${staggerAttr} style="--i:${idx};"` : ''
      return `
        <div class="${rowClass}"${rowAttrs}>
          <div class="lg:col-span-6 ${reverse ? 'order-2' : 'order-1'}">${media}</div>
          <div class="lg:col-span-6 ${reverse ? 'order-1' : 'order-2'}">${text}</div>
        </div>
      `.trim()
    }).join('\n')

    return `
<section${anchorAttr} style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    ${headerHtml}
    <div class="mt-10" style="display:flex;flex-direction:column;gap:24px;">${rows}</div>
  </div>
</section>
    `.trim()
  }

  if (variant === '04') {
    const list = items.map((it, idx) => {
      const item = it || {}
      const wrapAttrs = enableReveal ? ` class="${revealClass}"${staggerAttr} style="--i:${idx};"` : ''
      const node = `
        <div style="display:flex;gap:16px;align-items:flex-start;">
          <div style="display:flex;flex-direction:column;align-items:center;gap:10px;flex-shrink:0;">
            <div style="width:12px;height:12px;border-radius:9999px;background:${escapeHtml(accent)};"></div>
            <div style="width:2px;flex:1;background:${tone === 'light' ? 'rgba(255,255,255,0.18)' : 'rgba(148,163,184,0.35)'}"></div>
          </div>
          <div style="flex:1;min-width:0;">${renderItemCard(item, idx)}</div>
        </div>
      `.trim()
      return `<div${wrapAttrs}>${node}</div>`
    }).join('\n')

    return `
<section${anchorAttr} style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    ${headerHtml}
    <div class="mt-10" style="display:flex;flex-direction:column;gap:18px;">${list}</div>
  </div>
</section>
    `.trim()
  }

  if (variant === '05') {
    const hero = d.heroImage ? escapeHtml(d.heroImage) : ''
    const imagePos = String(d.heroImagePosition || 'right')
    const imageFirst = imagePos === 'left'
    const heroHtml = hero
      ? `<div class="nb-steps-imgWrap rounded-3xl overflow-hidden bg-light-gray shadow-nordic" style="aspect-ratio:4/5;"><img class="nb-steps-img" src="${hero}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" /></div>`
      : ''
    const list = items.map((it, idx) => renderItemCard(it, idx)).join('\n')
    return `
<section${anchorAttr} style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div class="lg:col-span-6 ${imageFirst ? 'order-1' : 'order-2'}">${heroHtml}</div>
      <div class="lg:col-span-6 ${imageFirst ? 'order-2' : 'order-1'}">
        ${headerHtml}
        <div class="mt-10" style="display:flex;flex-direction:column;gap:14px;">${list}</div>
      </div>
    </div>
  </div>
</section>
    `.trim()
  }

  if (variant === '06') {
    const showTopMedia = d.showTopMedia !== false
    const mediaLayout = String(d.mediaLayout || 'strip')
    const rounded = d.mediaRounded !== false
    const m1 = d.media1 ? escapeHtml(d.media1) : ''
    const m2 = d.media2 ? escapeHtml(d.media2) : ''
    const m3 = d.media3 ? escapeHtml(d.media3) : ''
    const wrapCls = rounded ? 'rounded-2xl' : ''

    const topMedia = !showTopMedia
      ? ''
      : (mediaLayout === 'grid'
        ? `
          <div class="grid grid-cols-2 gap-4">
            <div class="nb-steps-imgWrap aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m1 ? `<img class="nb-steps-img" src="${m1}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : ''}</div>
            <div class="nb-steps-imgWrap aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m2 ? `<img class="nb-steps-img" src="${m2}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : ''}</div>
            <div class="nb-steps-imgWrap col-span-2 aspect-video bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m3 ? `<img class="nb-steps-img" src="${m3}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : ''}</div>
          </div>
        `.trim()
        : `
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="nb-steps-imgWrap aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m1 ? `<img class="nb-steps-img" src="${m1}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : ''}</div>
            <div class="nb-steps-imgWrap aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m2 ? `<img class="nb-steps-img" src="${m2}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : ''}</div>
            <div class="nb-steps-imgWrap aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m3 ? `<img class="nb-steps-img" src="${m3}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : ''}</div>
          </div>
        `.trim())

    const cards = items.map((it, idx) => renderItemCard(it, idx)).join('\n')

    return `
<section${anchorAttr} style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto max-w-6xl">
      ${topMedia}
      <div class="${topMedia ? 'mt-10' : ''}">${headerHtml}</div>
      <div class="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" style="gap:14px;">${cards}</div>
    </div>
  </div>
</section>
    `.trim()
  }

  // 01 (default): grid cards
  const cards = items.map((it, idx) => renderItemCard(it, idx)).join('\n')
  return `
<section${anchorAttr} style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    ${headerHtml}
    <div class="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" style="gap:14px;">${cards}</div>
  </div>
</section>
  `.trim()
}

function renderBlock(block) {
  if (block?.visible === false) return ''
  
  // Сначала пробуем модульный registry
  const registryHtml = renderFromRegistry(block)
  if (registryHtml !== null) {
    return registryHtml
  }
  
  // Fallback на legacy switch (будет удалён по мере миграции)
  switch (block?.type) {
    // NOTE: Все блоки мигрированы в /scripts/export/blocks/
    // - Hero (01-09) → hero.mjs
    // - Advantages (01-06) → advantages.mjs
    // - Steps (01-06) → steps.mjs
    // - FAQ (01-06) → faq.mjs
    // - Text (magazine, rich, accent) → text.mjs
    // - Gallery (01-04) → gallery.mjs
    // - Products (card, catalog) → products.mjs
    // - Pricing (cards, table, calculator) → pricing.mjs
    // - Heading-magazine → misc.mjs
    default:
      return ''
  }
}

function pickHref(link) {
  if (!link) return ''
  if (typeof link === 'string') return link.trim()
  const href = String(link?.href || '').trim()
  return href
}

function pickTarget(link) {
  if (!link) return ''
  if (typeof link === 'string') return /^https?:\/\//i.test(link.trim()) ? '_blank' : ''
  const t = String(link?.target || '').trim()
  if (t === '_blank') return '_blank'
  return ''
}

function clampInt(value, min, max, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  const i = Math.round(n)
  return Math.max(min, Math.min(max, i))
}

function normalizeHrefForExport(link) {
  if (!link) return ''
  if (typeof link === 'string') return link.trim()

  const href = String(link?.href || '').trim()
  if (!href || String(link?.kind || '') === 'none') return ''

  const kind = String(link?.kind || '')
  if (kind === 'phone') {
    const raw = href.replace(/^tel:/i, '').replace(/\s+/g, '').trim()
    return raw ? `tel:${raw}` : ''
  }
  if (kind === 'email') {
    const raw = href.replace(/^mailto:/i, '').trim()
    return raw ? `mailto:${raw}` : ''
  }
  if (kind === 'scroll') {
    const raw = href.replace(/^#/, '').trim()
    return raw ? `#${raw}` : ''
  }

  if (kind === 'popup') {
    const m = href.match(/^#nb-popup:([A-Za-z0-9_-]+)$/)
    if (m) return `#nb-popup:${m[1]}`
    const m2 = href.match(/^(?:nb-popup:|popup:)([A-Za-z0-9_-]+)$/)
    return m2 ? `#nb-popup:${m2[1]}` : ''
  }

  return href
}

function normalizeTargetForExport(link) {
  const t = pickTarget(link)
  if (t === '_blank') return '_blank'
  const href = pickHref(link)
  return /^https?:\/\//i.test(href) ? '_blank' : ''
}

function formatLabel(format) {
  switch (String(format || 'other')) {
    case 'book':
      return 'Книга'
    case 'course':
      return 'Курс'
    case 'file':
      return 'Файл'
    case 'consultation':
      return 'Консультация'
    case 'subscription':
      return 'Подписка'
    case 'other':
    default:
      return 'Другое'
  }
}

function badgeClasses(kind, size) {
  const s = String(size || 'md')
  const sizeCls = s === 'lg'
    ? 'px-3 py-1.5 text-xs'
    : s === 'sm'
      ? 'px-2 py-0.5 text-[10px]'
      : 'px-2.5 py-1 text-[11px]'

  const k = String(kind || 'none')
  const colorCls = (() => {
    if (k === 'new') return 'bg-red-500/10 text-red-700 border border-red-500/20'
    if (k === 'popular') return 'bg-emerald-500/12 text-emerald-800 border border-emerald-500/25'
    if (k === 'sale') return 'bg-yellow-500/15 text-yellow-900 border border-yellow-500/25'
    return 'bg-black/5 text-slate border border-black/10'
  })()

  return `${sizeCls} ${colorCls}`
}

function aspectRatioStyle(ratio) {
  const r = String(ratio || '4:3')
  if (r === '1:1') return 'aspect-ratio:1/1;'
  if (r === '3:4') return 'aspect-ratio:3/4;'
  if (r === '16:9') return 'aspect-ratio:16/9;'
  return 'aspect-ratio:4/3;'
}

function hoverClass(hover) {
  switch (String(hover || 'none')) {
    case 'lift':
      return 'transition will-change-transform hover:-translate-y-1 hover:shadow-lg'
    case 'glow':
      return 'transition hover:shadow-[0_10px_40px_rgba(0,0,0,0.12)]'
    case 'none':
    default:
      return ''
  }
}

function lineClampStyle(lines) {
  const n = clampInt(lines, 0, 6, 2)
  if (!n) return ''
  return `display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${n};overflow:hidden;`
}

function coerceFeatures(features, fallbackAttributes) {
  const list = Array.isArray(features) ? features : []
  const fromNew = list
    .map((x) => (typeof x === 'string' ? x : x?.text))
    .map((t) => String(t || '').trim())
    .filter(Boolean)

  if (fromNew.length) return fromNew

  const attrs = Array.isArray(fallbackAttributes) ? fallbackAttributes : []
  return attrs
    .map((a) => {
      const k = String(a?.key || '').trim()
      const v = String(a?.value || '').trim()
      if (k && v) return `${k}: ${v}`
      return k || v
    })
    .map((t) => String(t || '').trim())
    .filter(Boolean)
}

function renderFeaturesList(items, toneMutedClass, mutedStyle) {
  const arr = Array.isArray(items) ? items : []
  const textItems = arr.map((t) => String(t || '').trim()).filter(Boolean).slice(0, 6)
  if (!textItems.length) return ''

  return `
    <ul class="mt-3 space-y-1 ${toneMutedClass}" style="${mutedStyle}">
      ${textItems
        .map(
          (t) =>
            `<li class="text-sm flex gap-2"><span class="mt-[7px] w-1.5 h-1.5 rounded-full bg-black/25"></span><span>${escapeHtml(t)}</span></li>`,
        )
        .join('')}
    </ul>
  `.trim()
}

function renderCtaButton({ label, link, secondary }) {
  const text = String(label || '').trim()
  if (!text) return ''
  const href = normalizeHrefForExport(link)
  if (!href) return ''
  const target = normalizeTargetForExport(link)
  const rel = target === '_blank' ? ' rel="nofollow noopener noreferrer"' : ''
  const targetAttr = target ? ` target="${escapeHtml(target)}"` : ''
  const cls = secondary ? 'global-button global-button--secondary nb-cta' : 'global-button nb-cta'
  return `<a class="${cls}" href="${escapeHtml(href)}"${targetAttr}${rel}>${escapeHtml(text)}</a>`
}

function renderFormat({ format, formatIcon, showFormatIcon, toneMutedClass, mutedStyle }) {
  const f = String(format || 'other')
  const iconOk = showFormatIcon !== false && !!String(formatIcon?.icon || '').trim()
  const visible = iconOk || f !== 'other'
  if (!visible) return ''

  const iconHtml = iconOk
    ? `<i class="${escapeHtml(formatIcon?.style || 'fas')} ${escapeHtml(formatIcon?.icon || 'fa-tag')}" style="color:${escapeHtml(formatIcon?.color || 'currentColor')}"></i>`
    : ''

  return `
    <div class="inline-flex items-center gap-2 ${toneMutedClass}" style="${mutedStyle}">
      ${iconHtml}
      <span class="text-xs">${escapeHtml(formatLabel(f))}</span>
    </div>
  `.trim()
}

function renderProductCard01(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 48
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 24
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 48
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 24

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const cardLayout = String(d.layout || 'vertical')
  const coverRatio = String(d.coverRatio || '4:3')
  const hover = String(d.hover || 'none')
  const titleLines = clampInt(d.titleLines, 0, 6, 2)
  const subtitleLines = clampInt(d.subtitleLines, 0, 6, 2)

  const showCover = d.showCover !== false
  const showBadge = d.showBadge !== false
  const showPrice = d.showPrice !== false
  const showOldPrice = d.showOldPrice !== false
  const showFeatures = d.showFeatures !== false
  const showSecondaryButton = d.showSecondaryButton !== false
  const showFormatIcon = d.showFormatIcon !== false
  const badgeSize = String(d.badgeSize || 'md')

  const titleRaw = String(d.title || '').trim() || 'Товар'
  const subtitleRaw = String(d.subtitle || '').trim()

  const imgFromNew = String(d.image || '').trim()
  const galleryRaw = Array.isArray(d.gallery) ? d.gallery : []
  const gallery = galleryRaw.map((it) => ({ image: String(it?.image || '').trim(), alt: String(it?.alt || '').trim() })).filter((it) => !!it.image)
  const img = imgFromNew || gallery[0]?.image || ''
  const imgAlt = String(d.imageAlt || '').trim() || gallery[0]?.alt || titleRaw

  const badgeKind = String(d.badgeKind || '').trim() || (String(d.badgeTone || '').trim() === 'new'
    ? 'new'
    : (String(d.badgeTone || '').trim() === 'sale'
      ? 'sale'
      : (String(d.badgeTone || '').trim() === 'hit' ? 'popular' : 'none'))
  )

  const badgeText = String(d.badgeText || '').trim()
  const badgeNumber = String(d.badgeNumber || '').trim()

  const format = d.format
  const formatIcon = d.formatIcon
  const formatHtml = renderFormat({ format, formatIcon, showFormatIcon, toneMutedClass, mutedStyle })

  const currency = String(d.currency || '').trim().toUpperCase() || 'RUB'
  const toNumber = (raw) => {
    const s = String(raw || '').trim();
    if (!s) return null;
    const cleaned = s.replace(/[^0-9.,\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleaned) return null;
    const token = (cleaned.split(' ')[0] || '').trim();
    if (!token) return null;
    const normalized = token.replace(/\s/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '');
    const n = parseFloat(normalized);
    return Number.isFinite(n) ? n : null;
  }

  const formatMoney = (n) => {
    try {
      return new Intl.NumberFormat('ru-RU', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n)
    } catch {
      const s = String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
      return `${s} ${currency}`
    }
  }

  const priceTextRaw = String(d.priceText || '').trim() || (String(d.priceMode || '') === 'onRequest'
    ? 'По запросу'
    : (String(d.priceMode || '') === 'free' ? 'Бесплатно' : String(d.price || '').trim()))
  const priceValueNum = (typeof d.priceValue === 'number' && Number.isFinite(d.priceValue))
    ? d.priceValue
    : (toNumber(d.priceValue) ?? (priceTextRaw ? toNumber(priceTextRaw) : null))
  const priceText = priceTextRaw ? priceTextRaw : (typeof priceValueNum === 'number' ? formatMoney(priceValueNum) : '')

  const oldPriceTextRaw = String(d.oldPriceText || '').trim() || String(d.oldPrice || '').trim()
  const oldPriceValueNum = (typeof d.oldPriceValue === 'number' && Number.isFinite(d.oldPriceValue))
    ? d.oldPriceValue
    : (toNumber(d.oldPriceValue) ?? (oldPriceTextRaw ? toNumber(oldPriceTextRaw) : null))
  const oldPriceText = oldPriceTextRaw ? oldPriceTextRaw : (typeof oldPriceValueNum === 'number' ? formatMoney(oldPriceValueNum) : '')

  const discountPercentRaw = toNumber(d.discountPercent)
  const discountPercent = (typeof discountPercentRaw === 'number' && Number.isFinite(discountPercentRaw) && discountPercentRaw > 0)
    ? Math.max(1, Math.min(99, Math.round(discountPercentRaw)))
    : ((typeof priceValueNum === 'number' && typeof oldPriceValueNum === 'number' && oldPriceValueNum > 0 && oldPriceValueNum > priceValueNum)
      ? Math.max(1, Math.min(99, Math.round((1 - priceValueNum / oldPriceValueNum) * 100)))
      : null)

  const badgeVisible = showBadge && badgeKind !== 'none' && !!badgeText
  const badgeSuffix = badgeKind === 'sale'
    ? (badgeNumber ? ` ${badgeNumber}` : (discountPercent ? ` -${discountPercent}%` : ''))
    : ''
  const badgeHtml = badgeVisible
    ? `<div class="mb-2"><span class="inline-flex items-center rounded-full ${badgeClasses(badgeKind, badgeSize)}">${escapeHtml(badgeText)}${escapeHtml(badgeSuffix)}</span></div>`
    : ''

  const buttons = Array.isArray(d.buttons) ? d.buttons : []
  const primaryLabel = String(d.primaryLabel || '').trim() || String(buttons?.[0]?.label || '').trim() || 'Написать в Telegram'
  const primaryLink = d.primaryLink || buttons?.[0]?.link
  const secondaryLabel = String(d.secondaryLabel || '').trim() || String(buttons?.[1]?.label || '').trim() || 'Позвонить'
  const secondaryLink = d.secondaryLink || buttons?.[1]?.link

  const primaryBtn = renderCtaButton({ label: primaryLabel, link: primaryLink, secondary: false })
  const secondaryBtn = showSecondaryButton ? renderCtaButton({ label: secondaryLabel, link: secondaryLink, secondary: true }) : ''

  const availabilityUrl = availabilityToSchemaUrl(d.availability)
  const hrefForSchema = (() => {
    const href = normalizeHrefForExport(primaryLink)
    if (!href || href.startsWith('#')) return ''
    return absolutizeUrlMaybe(href)
  })()
  const imageForSchema = (() => {
    const u = String(img || '').trim()
    if (!u) return ''
    if (/^https?:\/\//i.test(u)) return u
    if (EXPORT_BASE_URL && u.startsWith('/')) return absolutizeUrlMaybe(u)
    return ''
  })()
  const schemaHtml = buildProductJsonLd({
    title: titleRaw,
    description: subtitleRaw,
    url: hrefForSchema,
    imageUrl: imageForSchema,
    price: (typeof priceValueNum === 'number' && Number.isFinite(priceValueNum)) ? priceValueNum : null,
    currency,
    availabilityUrl,
  })

  const features = coerceFeatures(d.features, d.attributes)
  const featuresHtml = showFeatures ? renderFeaturesList(features, toneMutedClass, mutedStyle) : ''

  const coverHtml = showCover
    ? `
      <div class="nb-media bg-black/5">
        <div style="${aspectRatioStyle(coverRatio)}">
          ${img
            ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(imgAlt)}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />`
            : `<div class="w-full h-full flex items-center justify-center ${toneMutedClass}" style="${mutedStyle}">Обложка</div>`}
        </div>
      </div>
    `.trim()
    : ''

  const titleHtml = `<div class="nb-strong ${toneTitleClass}" style="${titleStyle}${lineClampStyle(titleLines)}">${escapeHtml(titleRaw)}</div>`
  const subtitleVisible = subtitleLines > 0 && !!subtitleRaw
  const subtitleHtml = subtitleVisible
    ? `<div class="nb-body text-sm mt-1 ${toneMutedClass}" style="${mutedStyle}${lineClampStyle(subtitleLines)}">${escapeHtml(subtitleRaw)}</div>`
    : ''

  const priceHtml = showPrice && priceText
    ? `
      <div>
        <div class="nb-strong ${toneTitleClass}" style="${titleStyle}">${escapeHtml(priceText)}</div>
        ${showOldPrice && oldPriceText ? `<div class="nb-body text-sm line-through ${toneMutedClass}" style="${mutedStyle}">${escapeHtml(oldPriceText)}</div>` : ''}
      </div>
    `.trim()
    : ''

  const buttonsHtml = primaryBtn || secondaryBtn
    ? `<div class="mt-4 flex flex-wrap" style="gap:10px;">${primaryBtn}${secondaryBtn}</div>`
    : ''

  const contentHtml = `
    ${badgeHtml}
    <div class="flex items-start justify-between gap-3">
      <div style="min-width:0;flex:1;">${titleHtml}${subtitleHtml}</div>
      ${formatHtml ? `<div style="flex-shrink:0;">${formatHtml}</div>` : ''}
    </div>
    ${featuresHtml}
    <div class="mt-4">
      <div class="flex items-end justify-between gap-3">${priceHtml}</div>
      ${buttonsHtml}
    </div>
  `.trim()

  const cardCls = [
    'nb-card nb-surface border border-black/10 bg-white/70 backdrop-blur shadow-nordic',
    hoverClass(hover),
  ].filter(Boolean).join(' ')

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `background:${escapeHtml(background)};padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;`

  if (cardLayout === 'horizontal') {
    return `
<section${anchorAttr} class="product-card-01" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <article class="${cardCls}">
      ${schemaHtml}
      <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div class="md:col-span-5">${coverHtml}</div>
        <div class="md:col-span-7"><div class="mt-4">${contentHtml}</div></div>
      </div>
    </article>
  </div>
</section>
    `.trim()
  }

  return `
<section${anchorAttr} class="product-card-01" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <article class="${cardCls}">
      ${schemaHtml}
      ${coverHtml}
      <div class="mt-4">${contentHtml}</div>
    </article>
  </div>
</section>
  `.trim()
}

function renderProductsCatalog01(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 64
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 24
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 64
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 24

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const title = escapeHtml(String(d.title || ''))
  const subtitle = escapeHtml(String(d.subtitle || ''))

  const columns = clampInt(d.columnsDesktop, 1, 6, 3)
  const columnsMobile = clampInt(d.columnsMobile, 1, 2, 1)
  const gapPx = clampInt(d.gap, 8, 48, 16)

  const equalHeight = d.equalHeight !== false

  const filterMode = String(d.filterMode || 'none')
  const chips = Array.isArray(d.chips) ? d.chips : []

  const controlsEnabled = d.controlsEnabled === true
  const controlsSearchEnabled = controlsEnabled && d.controlsSearchEnabled !== false
  const controlsSearchPlaceholder = String(d.controlsSearchPlaceholder || 'Поиск…')
  const controlsSearchInSubtitle = d.controlsSearchInSubtitle !== false
  const controlsPriceEnabled = controlsEnabled && d.controlsPriceEnabled === true
  const controlsPriceLabel = String(d.controlsPriceLabel || 'Цена')
  const controlsBadgesEnabled = controlsEnabled && d.controlsBadgesEnabled === true
  const controlsBadgesIncludeNone = d.controlsBadgesIncludeNone === true
  const controlsSticky = controlsEnabled && d.controlsSticky !== false

  const sortingEnabled = d.sortingEnabled !== false
  const sortingDefault = String(d.sortingDefault || 'none')

  const paginationEnabled = d.paginationEnabled === true
  const paginationPageSize = clampInt(d.paginationPageSize, 1, 200, 9)
  const paginationInitialCount = clampInt(d.paginationInitialCount, 1, 200, paginationPageSize)
  const paginationMoreLabel = String(d.paginationMoreLabel || 'Показать ещё')

  const cardLayout = String(d.cardLayout || 'vertical')
  const cardCoverRatio = String(d.cardCoverRatio || '4:3')
  const cardHover = String(d.cardHover || 'none')
  const cardTitleLines = clampInt(d.cardTitleLines, 0, 6, 2)
  const cardSubtitleLines = clampInt(d.cardSubtitleLines, 0, 6, 2)
  const cardShowCover = d.cardShowCover !== false
  const cardShowBadge = d.cardShowBadge !== false
  const cardShowPrice = d.cardShowPrice !== false
  const cardShowOldPrice = d.cardShowOldPrice !== false
  const cardShowFeatures = d.cardShowFeatures !== false
  const cardShowSecondaryButton = d.cardShowSecondaryButton !== false
  const cardShowFormatIcon = d.cardShowFormatIcon !== false
  const cardBadgeSize = String(d.cardBadgeSize || 'md')

  const products = Array.isArray(d.products) ? d.products : []

  const schemaItems = []

  const catalogId = escapeHtml(String(block?.id || block?.anchor || 'nb-catalog'))
  const chipsVisible = filterMode !== 'none' && chips.length > 0

  const chipClsOn = 'inline-flex items-center rounded-full px-3 py-1 text-xs border border-black/15 bg-black/10 text-night'
  const chipClsOff = 'inline-flex items-center rounded-full px-3 py-1 text-xs border border-black/10 bg-white/60 text-slate hover:bg-white/80'

  const chipsHtml = chipsVisible
    ? `
      <div class="flex items-center gap-2 overflow-x-auto max-w-full" style="-webkit-overflow-scrolling:touch;">
        <button type="button" data-chip="1" data-value="__all__" data-cls-on="${escapeHtml(chipClsOn)}" data-cls-off="${escapeHtml(chipClsOff)}" aria-pressed="true" class="${chipClsOn}">Все</button>
        ${chips
          .map((c, idx) => {
            const label = String(c?.label || '').trim()
            const value = String(c?.value || '').trim()
            if (!label || !value) return ''
            return `<button type="button" data-chip="1" data-value="${escapeHtml(value)}" data-cls-on="${escapeHtml(chipClsOn)}" data-cls-off="${escapeHtml(chipClsOff)}" aria-pressed="false" class="${chipClsOff}">${escapeHtml(label)}</button>`
          })
          .filter(Boolean)
          .join('')}
      </div>
    `.trim()
    : ''

  const sortHtml = sortingEnabled
    ? `
      <div class="ml-auto flex items-center gap-2" style="min-width:220px;">
        <div class="text-xs text-slate">Сортировка</div>
        <select data-nb-catalog-sort="1" data-nb-catalog-sort-default="${escapeHtml(sortingDefault)}" class="h-9 px-3 border border-black/10 bg-white/70 text-night" style="border-radius:12px;">
          <option value="none" ${sortingDefault === 'none' ? 'selected' : ''}>Без сортировки</option>
          <option value="priceAsc" ${sortingDefault === 'priceAsc' ? 'selected' : ''}>Цена: ↑</option>
          <option value="priceDesc" ${sortingDefault === 'priceDesc' ? 'selected' : ''}>Цена: ↓</option>
          <option value="newFirst" ${sortingDefault === 'newFirst' ? 'selected' : ''}>Новинки</option>
          <option value="popularFirst" ${sortingDefault === 'popularFirst' ? 'selected' : ''}>Популярное</option>
          <option value="saleFirst" ${sortingDefault === 'saleFirst' ? 'selected' : ''}>Скидка</option>
        </select>
      </div>
    `.trim()
    : ''

  const controlsPanelHtml = controlsEnabled
    ? `
      <div class="hidden md:block mt-3" data-nb-catalog-controls="1" data-nb-catalog-panel="1">
        <div class="flex flex-wrap items-end" style="gap:12px;">
          ${controlsSearchEnabled
            ? `
              <div style="min-width:220px;flex:1;">
                <div class="text-xs text-slate mb-1">Поиск</div>
                <input type="search" data-nb-catalog-search="1" placeholder="${escapeHtml(controlsSearchPlaceholder)}" class="w-full h-10 px-3 border border-black/10 bg-white/70 text-night" style="border-radius:12px;" />
                <div data-nb-catalog-search-in-subtitle="${controlsSearchInSubtitle ? '1' : '0'}" style="display:none"></div>
              </div>
            `.trim()
            : ''}

          ${controlsPriceEnabled
            ? `
              <div style="min-width:220px;">
                <div class="text-xs text-slate mb-1">${escapeHtml(controlsPriceLabel)}</div>
                <div class="flex items-center" style="gap:8px;">
                  <input type="number" inputmode="numeric" data-nb-catalog-price-min="1" placeholder="от" class="w-28 h-10 px-3 border border-black/10 bg-white/70 text-night" style="border-radius:12px;" />
                  <input type="number" inputmode="numeric" data-nb-catalog-price-max="1" placeholder="до" class="w-28 h-10 px-3 border border-black/10 bg-white/70 text-night" style="border-radius:12px;" />
                </div>
                <div class="text-[11px] text-slate mt-1">Фильтрует только товары с числовой ценой.</div>
              </div>
            `.trim()
            : ''}

          ${controlsBadgesEnabled
            ? `
              <div style="min-width:240px;">
                <div class="text-xs text-slate mb-1">Бейджи</div>
                <div class="flex flex-wrap" style="gap:8px;">
                  ${(controlsBadgesIncludeNone ? [{ key: 'none', label: 'Без бейджа' }] : [])
                    .concat([
                      { key: 'new', label: 'Новинки' },
                      { key: 'popular', label: 'Популярное' },
                      { key: 'sale', label: 'Скидка' },
                    ])
                    .map((b) => {
                      return `<button type="button" data-nb-catalog-badge="1" data-value="${escapeHtml(b.key)}" data-cls-on="${escapeHtml(chipClsOn)}" data-cls-off="${escapeHtml(chipClsOff)}" aria-pressed="false" class="${chipClsOff}">${escapeHtml(b.label)}</button>`
                    })
                    .join('')}
                </div>
              </div>
            `.trim()
            : ''}

          ${(controlsSearchEnabled || controlsPriceEnabled || controlsBadgesEnabled)
            ? `<div style="margin-left:auto;"><button type="button" data-nb-catalog-reset="1" class="h-10 px-4 border border-black/10 bg-white/60 text-slate hover:bg-white/80" style="border-radius:12px;">Сбросить</button></div>`
            : ''}

          <div class="w-full text-xs text-slate" data-nb-catalog-count="1">Найдено: <span data-nb-catalog-count-value="1">${products.length}</span>${paginationEnabled ? ` <span style="margin-left:8px;">Показано: <span data-nb-catalog-shown-value="1">${Math.min(paginationInitialCount, products.length)}</span></span>` : ''}</div>
        </div>
      </div>
    `.trim()
    : ''

  const barHtml = (chipsVisible || controlsEnabled || sortingEnabled || paginationEnabled)
    ? `
      <div class="mt-5">
        <div class="${controlsSticky ? 'sticky top-3 z-20 ' : ''}rounded-2xl border border-black/10 bg-white/60 backdrop-blur px-3 py-3" data-nb-catalog-bar="1">
          <div class="flex flex-wrap items-center" style="gap:8px;">
            ${chipsHtml}
            ${controlsEnabled ? `<button type="button" data-nb-catalog-controls-toggle="1" class="ml-auto md:hidden h-9 px-3 border border-black/10 bg-white/60 text-slate hover:bg-white/80" style="border-radius:12px;">Фильтры</button>` : ''}
            ${sortHtml}
          </div>
          ${controlsPanelHtml}
          ${!controlsEnabled ? `<div class="mt-3 w-full text-xs text-slate" data-nb-catalog-count="1">Найдено: <span data-nb-catalog-count-value="1">${products.length}</span>${paginationEnabled ? ` <span style="margin-left:8px;">Показано: <span data-nb-catalog-shown-value="1">${Math.min(paginationInitialCount, products.length)}</span></span>` : ''}</div>` : ''}
        </div>
      </div>
    `.trim()
    : ''

  const cards = products.map((p, idx) => {
    const titleRaw = String(p?.title || '').trim() || `Продукт ${idx + 1}`
    const subtitleRaw = String(p?.subtitle || '').trim()

    const imgFromNew = String(p?.image || '').trim()
    const galleryRaw = Array.isArray(p?.gallery) ? p.gallery : []
    const gallery = galleryRaw.map((it) => ({ image: String(it?.image || '').trim(), alt: String(it?.alt || '').trim() })).filter((it) => !!it.image)
    const img = imgFromNew || gallery[0]?.image || ''
    const imgAlt = String(p?.imageAlt || '').trim() || gallery[0]?.alt || titleRaw

    const badgeKind = String(p?.badgeKind || '').trim() || (String(p?.badgeTone || '').trim() === 'new'
      ? 'new'
      : (String(p?.badgeTone || '').trim() === 'sale'
        ? 'sale'
        : (String(p?.badgeTone || '').trim() === 'hit' ? 'popular' : 'none'))
    )

    const badgeText = String(p?.badgeText || '').trim()
    const badgeNumber = String(p?.badgeNumber || '').trim()

    const formatHtml = renderFormat({
      format: p?.format,
      formatIcon: p?.formatIcon,
      showFormatIcon: cardShowFormatIcon,
      toneMutedClass,
      mutedStyle,
    })

    const currency = String(p?.currency || '').trim().toUpperCase() || 'RUB'

    const toNumber = (raw) => {
      const s = String(raw || '').trim();
      if (!s) return null;
      const cleaned = s.replace(/[^0-9.,\s]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!cleaned) return null;
      const token = (cleaned.split(' ')[0] || '').trim();
      if (!token) return null;
      const normalized = token.replace(/\s/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '');
      const n = parseFloat(normalized);
      return Number.isFinite(n) ? n : null;
    }

    const formatMoney = (n) => {
      try {
        return new Intl.NumberFormat('ru-RU', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n)
      } catch {
        const s = String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
        return `${s} ${currency}`
      }
    }

    const variantsRaw = Array.isArray(p?.variants) ? p.variants : []
    const variantPrices = variantsRaw
      .map((v) => toNumber(v?.priceValue))
      .filter((n) => typeof n === 'number' && Number.isFinite(n))
    const variantMinPrice = variantPrices.length ? Math.min.apply(null, variantPrices) : null

    const priceTextRaw = String(p?.priceText || '').trim() || (String(p?.priceMode || '') === 'onRequest'
      ? 'По запросу'
      : (String(p?.priceMode || '') === 'free' ? 'Бесплатно' : String(p?.price || '').trim()))

    const priceValueNum = (typeof p?.priceValue === 'number' && Number.isFinite(p.priceValue))
      ? p.priceValue
      : (toNumber(p?.priceValue) ?? (priceTextRaw ? toNumber(priceTextRaw) : null) ?? variantMinPrice)
    const priceValue = (typeof priceValueNum === 'number' && Number.isFinite(priceValueNum)) ? String(priceValueNum) : ''

    const priceText = priceTextRaw
      ? priceTextRaw
      : (typeof priceValueNum === 'number' ? formatMoney(priceValueNum) : (typeof variantMinPrice === 'number' ? `от ${formatMoney(variantMinPrice)}` : ''))

    const oldPriceTextRaw = String(p?.oldPriceText || '').trim() || String(p?.oldPrice || '').trim()
    const oldPriceValueNum = (typeof p?.oldPriceValue === 'number' && Number.isFinite(p.oldPriceValue))
      ? p.oldPriceValue
      : (toNumber(p?.oldPriceValue) ?? (oldPriceTextRaw ? toNumber(oldPriceTextRaw) : null))
    const oldPriceText = oldPriceTextRaw ? oldPriceTextRaw : (typeof oldPriceValueNum === 'number' ? formatMoney(oldPriceValueNum) : '')

    const discountPercentRaw = toNumber(p?.discountPercent)
    const discountPercent = (typeof discountPercentRaw === 'number' && Number.isFinite(discountPercentRaw) && discountPercentRaw > 0)
      ? Math.max(1, Math.min(99, Math.round(discountPercentRaw)))
      : ((typeof priceValueNum === 'number' && typeof oldPriceValueNum === 'number' && oldPriceValueNum > 0 && oldPriceValueNum > priceValueNum)
        ? Math.max(1, Math.min(99, Math.round((1 - priceValueNum / oldPriceValueNum) * 100)))
        : null)

    const badgeVisible = cardShowBadge && badgeKind !== 'none' && !!badgeText
    const badgeSuffix = badgeKind === 'sale'
      ? (badgeNumber ? ` ${badgeNumber}` : (discountPercent ? ` -${discountPercent}%` : ''))
      : ''
    const badgeHtml = badgeVisible
      ? `<div class="mb-2"><span class="inline-flex items-center rounded-full ${badgeClasses(badgeKind, cardBadgeSize)}">${escapeHtml(badgeText)}${escapeHtml(badgeSuffix)}</span></div>`
      : ''

    const buttons = Array.isArray(p?.buttons) ? p.buttons : []
    const primaryLabel = String(p?.primaryLabel || '').trim() || String(buttons?.[0]?.label || '').trim() || 'Написать в Telegram'
    const primaryLink = p?.primaryLink || buttons?.[0]?.link
    const secondaryLabel = String(p?.secondaryLabel || '').trim() || String(buttons?.[1]?.label || '').trim() || 'Позвонить'
    const secondaryLink = p?.secondaryLink || buttons?.[1]?.link

    const primaryBtn = renderCtaButton({ label: primaryLabel, link: primaryLink, secondary: false })
    const secondaryBtn = cardShowSecondaryButton ? renderCtaButton({ label: secondaryLabel, link: secondaryLink, secondary: true }) : ''

    const features = coerceFeatures(p?.features, p?.attributes)
    const featuresHtml = cardShowFeatures ? renderFeaturesList(features, toneMutedClass, mutedStyle) : ''

    const coverHtml = cardShowCover
      ? `
        <div class="nb-media bg-black/5">
          <div style="${aspectRatioStyle(cardCoverRatio)}">
            ${img
              ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(imgAlt)}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />`
              : `<div class="w-full h-full flex items-center justify-center ${toneMutedClass}" style="${mutedStyle}">Обложка</div>`}
          </div>
        </div>
      `.trim()
      : ''

    const titleHtml = `<div class="nb-strong ${toneTitleClass}" style="${titleStyle}${lineClampStyle(cardTitleLines)}">${escapeHtml(titleRaw)}</div>`
    const subtitleVisible = cardSubtitleLines > 0 && !!subtitleRaw
    const subtitleHtml = subtitleVisible
      ? `<div class="nb-body text-sm mt-1 ${toneMutedClass}" style="${mutedStyle}${lineClampStyle(cardSubtitleLines)}">${escapeHtml(subtitleRaw)}</div>`
      : ''

    const priceHtml = cardShowPrice && priceText
      ? `
        <div>
          <div class="nb-strong ${toneTitleClass}" style="${titleStyle}">${escapeHtml(priceText)}</div>
          ${cardShowOldPrice && oldPriceText ? `<div class="nb-body text-sm line-through ${toneMutedClass}" style="${mutedStyle}">${escapeHtml(oldPriceText)}</div>` : ''}
        </div>
      `.trim()
      : ''

    const buttonsHtml = primaryBtn || secondaryBtn
      ? `<div class="mt-4 flex flex-wrap" style="gap:10px;">${primaryBtn}${secondaryBtn}</div>`
      : ''

    const contentHtml = `
      ${badgeHtml}
      <div class="flex items-start justify-between gap-3">
        <div style="min-width:0;flex:1;">${titleHtml}${subtitleHtml}</div>
        ${formatHtml ? `<div style="flex-shrink:0;">${formatHtml}</div>` : ''}
      </div>
      ${featuresHtml}
      <div class="${equalHeight ? 'mt-auto pt-4' : 'mt-4'}">
        <div class="flex items-end justify-between gap-3">${priceHtml}</div>
        ${buttonsHtml}
      </div>
    `.trim()

    const cardCls = [
      'nb-card nb-surface border border-black/10 bg-white/70 backdrop-blur shadow-nordic',
      hoverClass(cardHover),
      equalHeight ? 'h-full' : '',
    ].filter(Boolean).join(' ')

    const dataFormat = escapeHtml(String(p?.format || ''))
    const dataBadge = escapeHtml(String(badgeKind || ''))
    const dataTitle = escapeHtml(titleRaw)
    const dataSubtitle = escapeHtml(subtitleRaw)
    const dataPriceText = escapeHtml(String(priceText || ''))
    const dataOldPriceText = escapeHtml(String(oldPriceText || ''))
    const oldPriceValue = (typeof oldPriceValueNum === 'number' && Number.isFinite(oldPriceValueNum)) ? String(oldPriceValueNum) : ''
    const dataOldPriceValue = escapeHtml(oldPriceValue)

    const availabilityUrl = availabilityToSchemaUrl(p?.availability)
    const hrefForSchema = (() => {
      const href = normalizeHrefForExport(primaryLink)
      if (!href || href.startsWith('#')) return ''
      return absolutizeUrlMaybe(href)
    })()
    const imageForSchema = (() => {
      const u = String(img || '').trim()
      if (!u) return ''
      if (/^https?:\/\//i.test(u)) return u
      if (EXPORT_BASE_URL && u.startsWith('/')) return absolutizeUrlMaybe(u)
      return ''
    })()
    const priceForSchema = (typeof priceValueNum === 'number' && Number.isFinite(priceValueNum)) ? priceValueNum : null
    const curForSchema = String(currency || '').trim().toUpperCase()

    schemaItems.push({
      name: titleRaw,
      description: subtitleRaw || undefined,
      url: hrefForSchema || undefined,
      image: imageForSchema ? [imageForSchema] : undefined,
      offers: {
        '@type': 'Offer',
        ...(curForSchema ? { priceCurrency: curForSchema } : null),
        ...(priceForSchema != null ? { price: priceForSchema } : null),
        availability: availabilityUrl || undefined,
        url: hrefForSchema || undefined,
      },
    })

    if (cardLayout === 'horizontal') {
      return `
<article class="${cardCls}" data-product-card="1" data-format="${dataFormat}" data-badge="${dataBadge}" data-title="${dataTitle}" data-subtitle="${dataSubtitle}" data-price="${escapeHtml(priceValue)}" data-price-text="${dataPriceText}" data-old-price="${dataOldPriceValue}" data-old-price-text="${dataOldPriceText}">
  <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
    <div class="md:col-span-5">${coverHtml}</div>
    <div class="md:col-span-7"><div class="mt-4 ${equalHeight ? 'flex flex-col h-full' : ''}">${contentHtml}</div></div>
  </div>
</article>
      `.trim()
    }

    return `
<article class="${cardCls}" data-product-card="1" data-format="${dataFormat}" data-badge="${dataBadge}" data-title="${dataTitle}" data-subtitle="${dataSubtitle}" data-price="${escapeHtml(priceValue)}" data-price-text="${dataPriceText}" data-old-price="${dataOldPriceValue}" data-old-price-text="${dataOldPriceText}">
  ${coverHtml}
  <div class="mt-4 ${equalHeight ? 'flex flex-col h-full' : ''}">${contentHtml}</div>
</article>
    `.trim()
  }).join('\n')

  const schemaListJsonLd = (() => {
    if (!schemaItems.length) return ''
    const node = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      itemListElement: schemaItems.map((it, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Product',
          name: it.name,
          description: it.description,
          url: it.url,
          image: it.image,
          offers: it.offers,
        },
      })),
    }
    const json = safeJsonStringify(node)
    return json ? `<script type=\"application/ld+json\">${json}</script>` : ''
  })()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `background:${escapeHtml(background)};padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;`

  return `
<section${anchorAttr} class="products-catalog-01" data-nb-catalog="1" data-mode="${escapeHtml(filterMode)}" data-nb-catalog-id="${catalogId}" data-nb-catalog-pagination="${paginationEnabled ? '1' : '0'}" data-nb-catalog-page-size="${paginationPageSize}" data-nb-catalog-initial="${paginationInitialCount}" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    ${schemaListJsonLd}
    <div class="max-w-3xl">
      <h2 class="nb-h1 ${toneTitleClass}" style="${titleStyle}--nb-font-size:clamp(1.6rem,2.4vw,2.4rem);line-height:1.1;letter-spacing:-0.02em;">${title}</h2>
      ${subtitle ? `<p class="nb-h2 mt-3 ${toneMutedClass}" style="${mutedStyle}--nb-font-size:clamp(1rem,1.15vw,1.15rem);line-height:1.6;">${subtitle}</p>` : ''}
    </div>
    ${barHtml}
    <div class="mt-8 hidden md:grid" data-nb-catalog-grid="desktop" style="grid-template-columns:repeat(${columns},minmax(0,1fr));gap:${gapPx}px;">
      ${cards}
    </div>
    <div class="mt-8 grid md:hidden" data-nb-catalog-grid="mobile" style="grid-template-columns:repeat(${columnsMobile},minmax(0,1fr));gap:${gapPx}px;">
      ${cards}
    </div>

    <div class="mt-6 rounded-2xl border border-black/10 bg-white/60 p-4 text-slate" style="border-radius:16px;display:none;" data-nb-catalog-empty="1">
      <div class="text-sm text-night">Ничего не найдено</div>
      <div class="text-xs mt-1">Попробуйте изменить запрос или сбросить фильтры.</div>
      <div class="mt-3"><button type="button" data-nb-catalog-empty-reset="1" class="h-10 px-4 border border-black/10 bg-white/60 text-slate hover:bg-white/80" style="border-radius:12px;">Сбросить</button></div>
    </div>

    ${paginationEnabled ? `
      <div class="mt-8 flex justify-center">
        <button type="button" data-nb-catalog-more="1" class="h-11 px-6 border border-black/10 bg-white/70 text-night hover:bg-white" style="border-radius:14px;display:${products.length > paginationInitialCount ? '' : 'none'};">${escapeHtml(paginationMoreLabel)}</button>
      </div>
    `.trim() : ''}
  </div>
</section>
  `.trim()
}

function buildProductsCatalogFiltersModuleScript() {
  return `
<script type="module">
(() => {
  const parsePrice = (raw) => {
    const s = String(raw || '').trim();
    if (!s) return null;
    const cleaned = s.replace(/[^0-9.,\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleaned) return null;
    const token = (cleaned.split(' ')[0] || '').trim();
    if (!token) return null;
    const normalized = token.replace(/\s/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '');
    const n = parseFloat(normalized);
    return Number.isFinite(n) ? n : null;
  };

  const safeKey = (raw) => {
    const s = String(raw || '').toLowerCase().replace(/[^a-z0-9_\-]+/g, '_').slice(0, 48);
    return s || 'catalog';
  };

  const getCatalogId = (section) => {
    const raw = section.getAttribute('data-nb-catalog-id') || section.getAttribute('id') || 'catalog';
    return safeKey(raw);
  };

  const initCatalog = (section) => {
    if (!section || section.__nbCatalogInited) return;
    section.__nbCatalogInited = true;

    const mode = (section.getAttribute('data-mode') || 'none');
    const chipBtns = Array.from(section.querySelectorAll('[data-chip][data-value]'));

    const searchInput = section.querySelector('[data-nb-catalog-search]');
    const minInput = section.querySelector('[data-nb-catalog-price-min]');
    const maxInput = section.querySelector('[data-nb-catalog-price-max]');
    const badgeBtns = Array.from(section.querySelectorAll('[data-nb-catalog-badge][data-value]'));
    const resetBtn = section.querySelector('[data-nb-catalog-reset]');
    const sortSelect = section.querySelector('[data-nb-catalog-sort]');

    const moreBtn = section.querySelector('[data-nb-catalog-more]');
    const emptyEl = section.querySelector('[data-nb-catalog-empty]');
    const emptyReset = section.querySelector('[data-nb-catalog-empty-reset]');
    const countEl = section.querySelector('[data-nb-catalog-count-value]');
    const shownEl = section.querySelector('[data-nb-catalog-shown-value]');

    const mobileToggle = section.querySelector('[data-nb-catalog-controls-toggle]');
    const mobilePanel = section.querySelector('[data-nb-catalog-panel]');

    const catalogId = getCatalogId(section);
    const paramName = (k) => 'nbc_' + catalogId + '_' + k;
    const getParam = (k) => {
      try {
        const p = new URLSearchParams(window.location.search || '');
        return p.get(paramName(k));
      } catch (_) {
        return null;
      }
    };

    const paginationOn = String(section.getAttribute('data-nb-catalog-pagination') || '0') === '1';
    const pageSize = (() => {
      const n = parseInt(String(section.getAttribute('data-nb-catalog-page-size') || '9'), 10);
      return Number.isFinite(n) && n > 0 ? n : 9;
    })();
    const initialCount = (() => {
      const n = parseInt(String(section.getAttribute('data-nb-catalog-initial') || String(pageSize)), 10);
      return Number.isFinite(n) && n > 0 ? n : pageSize;
    })();

    let activeChip = '__all__';
    let visibleCount = initialCount;

    const setChipActive = (btn, isOn) => {
      if (!btn) return;
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      const clsOn = btn.getAttribute('data-cls-on');
      const clsOff = btn.getAttribute('data-cls-off');
      if (clsOn && clsOff) btn.className = isOn ? clsOn : clsOff;
    };

    const setAllChip = (value) => {
      activeChip = value || '__all__';
      chipBtns.forEach((b) => setChipActive(b, String(b.getAttribute('data-value') || '__all__') === activeChip));
    };

    const setToggle = (btn, isOn) => {
      if (!btn) return;
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      const clsOn = btn.getAttribute('data-cls-on');
      const clsOff = btn.getAttribute('data-cls-off');
      if (clsOn && clsOff) btn.className = isOn ? clsOn : clsOff;
    };

    const readBadges = () => {
      if (!badgeBtns.length) return null;
      const set = {};
      let any = false;
      badgeBtns.forEach((b) => {
        const k = String(b.getAttribute('data-value') || '');
        if (!k) return;
        const on = String(b.getAttribute('aria-pressed') || '') === 'true';
        if (on) {
          set[k] = true;
          any = true;
        }
      });
      return any ? set : null;
    };

    const readExtra = () => {
      const q = searchInput ? String(searchInput.value || '').trim().toLowerCase() : '';
      const minRaw = minInput ? String(minInput.value || '').trim() : '';
      const maxRaw = maxInput ? String(maxInput.value || '').trim() : '';
      const min = minRaw !== '' ? parseFloat(minRaw) : null;
      const max = maxRaw !== '' ? parseFloat(maxRaw) : null;
      const hasMin = min != null && Number.isFinite(min);
      const hasMax = max != null && Number.isFinite(max);
      const sort = sortSelect ? String(sortSelect.value || 'none') : 'none';
      return {
        q,
        min: hasMin ? min : null,
        max: hasMax ? max : null,
        badges: readBadges(),
        sort,
      };
    };

    const isMatch = (card, chipValue, extra) => {
      const key = mode === 'badge' ? (card.getAttribute('data-badge') || '') : (card.getAttribute('data-format') || '');
      let ok = (chipValue === '__all__' || key === chipValue);

      if (ok && extra.q) {
        const t = String(card.getAttribute('data-title') || '');
        const s = String(card.getAttribute('data-subtitle') || '');
        const hay = (t + ' ' + s).toLowerCase();
        if (hay.indexOf(extra.q) === -1) ok = false;
      }

      if (ok && extra.badges) {
        const b = String(card.getAttribute('data-badge') || 'none');
        if (!extra.badges[b]) ok = false;
      }

      if (ok && (extra.min != null || extra.max != null)) {
        const pvRaw = String(card.getAttribute('data-price') || '').trim();
        const pv = pvRaw ? parseFloat(pvRaw) : NaN;
        const price = Number.isFinite(pv) ? pv : parsePrice(card.getAttribute('data-price-text') || '');
        if (price == null) {
          ok = false;
        } else {
          if (extra.min != null && price < extra.min) ok = false;
          if (extra.max != null && price > extra.max) ok = false;
        }
      }

      return ok;
    };

    const sortList = (cards, sortMode) => {
      const mode = String(sortMode || 'none');
      if (mode === 'none') return cards;

      const list = cards.slice();
      list.forEach((c, i) => {
        if (c && c.__nbOrigIdx == null) c.__nbOrigIdx = i;
      });

      const priceOf = (c) => {
        const pvRaw = String(c.getAttribute('data-price') || '').trim();
        const pv = pvRaw ? parseFloat(pvRaw) : NaN;
        if (Number.isFinite(pv)) return pv;
        return parsePrice(c.getAttribute('data-price-text') || '');
      };

      const isSale = (c) => {
        const b = String(c.getAttribute('data-badge') || '');
        if (b === 'sale') return true;
        const old = String(c.getAttribute('data-old-price') || '').trim();
        if (old && Number.isFinite(parseFloat(old))) return true;
        const oldText = String(c.getAttribute('data-old-price-text') || '').trim();
        return !!oldText;
      };

      const isNew = (c) => String(c.getAttribute('data-badge') || '') === 'new';
      const isPopular = (c) => String(c.getAttribute('data-badge') || '') === 'popular';

      list.sort((a, b) => {
        const ai = a.__nbOrigIdx || 0;
        const bi = b.__nbOrigIdx || 0;

        if (mode === 'priceAsc' || mode === 'priceDesc') {
          const ap = priceOf(a);
          const bp = priceOf(b);
          const aHas = ap != null && Number.isFinite(ap);
          const bHas = bp != null && Number.isFinite(bp);
          if (aHas && bHas) return mode === 'priceAsc' ? ap - bp : bp - ap;
          if (aHas !== bHas) return aHas ? -1 : 1;
          return ai - bi;
        }

        if (mode === 'newFirst') {
          const an = isNew(a);
          const bn = isNew(b);
          if (an !== bn) return an ? -1 : 1;
          return ai - bi;
        }

        if (mode === 'popularFirst') {
          const an = isPopular(a);
          const bn = isPopular(b);
          if (an !== bn) return an ? -1 : 1;
          return ai - bi;
        }

        if (mode === 'saleFirst') {
          const an = isSale(a);
          const bn = isSale(b);
          if (an !== bn) return an ? -1 : 1;
          return ai - bi;
        }

        return ai - bi;
      });
      return list;
    };

    const updateUrl = (extra) => {
      try {
        const p = new URLSearchParams(window.location.search || '');
        const set = (k, v) => {
          const name = paramName(k);
          if (v == null || v === '' || v === '__all__') p.delete(name);
          else p.set(name, String(v));
        };
        set('chip', activeChip);
        set('q', extra.q || '');
        set('min', extra.min != null ? String(extra.min) : '');
        set('max', extra.max != null ? String(extra.max) : '');
        set('sort', extra.sort && extra.sort !== 'none' ? extra.sort : '');
        if (extra.badges) set('badges', Object.keys(extra.badges).join(','));
        else set('badges', '');
        if (paginationOn) set('shown', String(visibleCount));
        else set('shown', '');
        const qs = p.toString();
        const next = window.location.pathname + (qs ? '?' + qs : '') + (window.location.hash || '');
        if (window.history && window.history.replaceState) window.history.replaceState(null, '', next);
      } catch (_) {}
    };

    const applyAll = () => {
      const extra = readExtra();
      const grids = Array.from(section.querySelectorAll('[data-nb-catalog-grid]'));
      const allCards = Array.from(section.querySelectorAll('[data-product-card]'));

      // Determine matches based on the first grid (desktop if exists)
      const desktopGrid = section.querySelector('[data-nb-catalog-grid="desktop"]') || grids[0] || null;
      const baseCards = desktopGrid ? Array.from(desktopGrid.querySelectorAll('[data-product-card]')) : allCards;
      const baseMatches = baseCards.filter((c) => isMatch(c, activeChip, extra));
      const total = baseMatches.length;

      // Sorting per grid
      grids.forEach((grid) => {
        const cards = Array.from(grid.querySelectorAll('[data-product-card]'));
        const matches = cards.filter((c) => isMatch(c, activeChip, extra));
        const sorted = sortList(matches, extra.sort);
        sorted.forEach((c) => {
          try { grid.appendChild(c); } catch (_) {}
        });

        // Apply filtering + pagination
        const matchSet = new Set(matches);
        let shown = 0;
        cards.forEach((c) => {
          const ok = matchSet.has(c);
          let show = ok;
          if (show && paginationOn) {
            if (shown >= visibleCount) show = false;
          }
          c.style.display = show ? '' : 'none';
          if (show) shown++;
        });
      });

      const shownNow = paginationOn ? Math.min(total, visibleCount) : total;
      if (countEl) countEl.textContent = String(total);
      if (shownEl) shownEl.textContent = String(shownNow);

      if (emptyEl) emptyEl.style.display = total ? 'none' : '';
      if (moreBtn) moreBtn.style.display = (paginationOn && total > visibleCount) ? '' : 'none';

      updateUrl(extra);
    };

    // Restore URL state
    const chipFromUrl = getParam('chip');
    if (chipFromUrl && chipBtns.length) {
      setAllChip(String(chipFromUrl));
    } else {
      setAllChip('__all__');
    }

    const qFromUrl = getParam('q');
    if (qFromUrl != null && searchInput) searchInput.value = String(qFromUrl);
    const minFromUrl = getParam('min');
    if (minFromUrl != null && minInput) minInput.value = String(minFromUrl);
    const maxFromUrl = getParam('max');
    if (maxFromUrl != null && maxInput) maxInput.value = String(maxFromUrl);
    const sortFromUrl = getParam('sort');
    if (sortFromUrl != null && sortSelect) sortSelect.value = String(sortFromUrl || 'none');

    const badgesFromUrl = getParam('badges');
    if (badgesFromUrl && badgeBtns.length) {
      const set = {};
      String(badgesFromUrl).split(',').map((s) => String(s || '').trim()).filter(Boolean).forEach((k) => { set[k] = true; });
      badgeBtns.forEach((b) => {
        const k = String(b.getAttribute('data-value') || '');
        setToggle(b, !!set[k]);
      });
    }

    const shownFromUrl = getParam('shown');
    const shownN = shownFromUrl != null ? parseInt(String(shownFromUrl), 10) : NaN;
    if (paginationOn && Number.isFinite(shownN) && shownN > 0) visibleCount = shownN;

    // Events
    chipBtns.forEach((b) => {
      b.addEventListener('click', (e) => {
        e.preventDefault();
        visibleCount = initialCount;
        setAllChip(b.getAttribute('data-value') || '__all__');
        applyAll();
      });
    });

    if (searchInput) searchInput.addEventListener('input', () => { visibleCount = initialCount; applyAll(); });
    if (minInput) minInput.addEventListener('input', () => { visibleCount = initialCount; applyAll(); });
    if (maxInput) maxInput.addEventListener('input', () => { visibleCount = initialCount; applyAll(); });

    if (badgeBtns.length) {
      badgeBtns.forEach((b) => {
        b.addEventListener('click', (e) => {
          e.preventDefault();
          visibleCount = initialCount;
          const isOn = String(b.getAttribute('aria-pressed') || '') === 'true';
          setToggle(b, !isOn);
          applyAll();
        });
      });
    }

    if (sortSelect) sortSelect.addEventListener('change', () => { visibleCount = initialCount; applyAll(); });

    if (resetBtn) {
      resetBtn.addEventListener('click', (e) => {
        e.preventDefault();
        visibleCount = initialCount;
        if (searchInput) searchInput.value = '';
        if (minInput) minInput.value = '';
        if (maxInput) maxInput.value = '';
        if (sortSelect) {
          const def = String(sortSelect.getAttribute('data-nb-catalog-sort-default') || 'none');
          sortSelect.value = def || 'none';
        }
        if (badgeBtns.length) badgeBtns.forEach((b) => setToggle(b, false));
        setAllChip('__all__');
        applyAll();
      });
    }

    if (emptyReset && resetBtn) {
      emptyReset.addEventListener('click', (e) => {
        e.preventDefault();
        try { resetBtn.click(); } catch (_) {}
      });
    }

    if (moreBtn && paginationOn) {
      moreBtn.addEventListener('click', (e) => {
        e.preventDefault();
        visibleCount = visibleCount + pageSize;
        applyAll();
      });
    }

    if (mobileToggle && mobilePanel) {
      mobileToggle.addEventListener('click', (e) => {
        e.preventDefault();
        const isHidden = mobilePanel.classList.contains('hidden');
        if (isHidden) mobilePanel.classList.remove('hidden');
        else mobilePanel.classList.add('hidden');
      });
    }

    applyAll();
  };

  const initAll = () => {
    document.querySelectorAll('section[data-nb-catalog][data-mode]').forEach(initCatalog);
  };

  initAll();

  const mo = new MutationObserver(() => initAll());
  mo.observe(document.documentElement, { childList: true, subtree: true });
})();
</script>
  `.trim()
}

function renderTextAccent01(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 96
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 24
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 96
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 24

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const titleTag = escapeHtml(String(d.titleTag || 'h2'))
  const mobileTextSize = escapeHtml(String(d.mobileTextSize || '30px'))

  const enableReveal = d.enableReveal !== false
  const revealStagger = d.revealStagger !== false

  const items = Array.isArray(d.items) ? d.items : []
  const cardsHtml = items.map((it, idx) => {
    const label = escapeHtml(String(it?.label || String(idx + 1).padStart(2, '0')))
    const text = escapeHtml(String(it?.text || ''))
    const staggerAttr = enableReveal && revealStagger ? ' data-stagger="1"' : ''
    const revealClass = enableReveal ? 'nb-reveal' : ''
    return `
      <div class="${revealClass}"${staggerAttr} style="--i:${idx};padding:14px 14px;border-radius:14px;border:1px solid ${tone === 'light' ? 'rgba(255,255,255,0.16)' : '#E2E8F0'};background:${tone === 'light' ? 'rgba(255,255,255,0.08)' : '#fff'};">
        <div style="display:flex;gap:12px;align-items:baseline;">
          <div class="${toneMutedClass}" style="${mutedStyle}width:36px;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;opacity:0.9;">${label}</div>
          <div class="${toneTitleClass}" style="${titleStyle}font-weight:600;font-size:clamp(18px, 1.7vw, 22px);line-height:1.08;">${text}</div>
        </div>
      </div>
    `.trim()
  }).join('\n')

  const revealCss = enableReveal
    ? `
<style>
  @media (prefers-reduced-motion: reduce){
    .nb-reveal{opacity:1!important;transform:none!important;filter:none!important;animation:none!important;}
  }
  @supports (animation-timeline: view()){
    @keyframes nbRevealUp{to{opacity:1;transform:none;filter:none;}}
    .nb-reveal{opacity:0;transform:translateY(12px);filter:blur(5px);animation:nbRevealUp 650ms cubic-bezier(.2,.7,.2,1) forwards;animation-timeline:view();animation-range: entry 12% cover 32%;}
    .nb-reveal[data-stagger]{animation-delay:calc(var(--i, 0) * 80ms);}
  }
  @media (max-width: 640px){
    .nb-body-accent-01 .nb-h1{font-size:${mobileTextSize} !important;}
  }
</style>
    `.trim()
    : `
<style>
  @media (max-width: 640px){
    .nb-body-accent-01 .nb-h1{font-size:${mobileTextSize} !important;}
  }
</style>
    `.trim()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  const revealClass = enableReveal ? 'nb-reveal' : ''
  const staggerAttr = enableReveal && revealStagger ? ' data-stagger="1"' : ''

  return `
<section${anchorAttr} class="nb-body-accent-01" style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="relative mx-auto max-w-6xl">
      <div aria-hidden style="position:absolute;top:-40px;right:-40px;width:340px;height:340px;border-radius:9999px;background:radial-gradient(closest-side, ${escapeHtml(accent)}33, transparent 70%);"></div>

      <div class="grid grid-cols-1 lg:grid-cols-12" style="gap:26px;position:relative;">
        <div class="lg:col-span-7">
          ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase ${revealClass}" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
          <${titleTag} class="${toneTitleClass} nb-h1 mt-4 leading-[1.02] ${revealClass}" style="${titleStyle}font-size:clamp(40px, 4.6vw, 72px);letter-spacing:-0.02em;">${escapeHtml(String(d.title || ''))}</${titleTag}>
          ${d.lead ? `<div class="${toneMutedClass} mt-6 leading-relaxed ${revealClass}" style="${mutedStyle}max-width:680px;font-size:clamp(14px, 1.35vw, 18px);white-space:pre-line">${escapeHtml(d.lead)}</div>` : ''}
          <div class="mt-10 ${revealClass}" style="display:flex;align-items:center;gap:14px;">
            <div class="h-px" style="width:120px;background-color:${escapeHtml(accent)};opacity:0.95;"></div>
            <div class="h-px" style="flex:1;background-color:${tone === 'light' ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.12)'};"></div>
          </div>
        </div>

        <div class="lg:col-span-5">
          <div class="${revealClass}"${staggerAttr} style="border-radius:18px;border:1px solid ${tone === 'light' ? 'rgba(255,255,255,0.18)' : 'rgba(148,163,184,0.35)'};background:${tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.92)'};box-shadow:${tone === 'light' ? '0 20px 80px rgba(0,0,0,0.20)' : '0 22px 70px rgba(2,6,23,0.10)'};overflow:hidden;">
            <div style="padding:18px;">
              <div aria-hidden style="height:6;border-radius:999px;background:linear-gradient(90deg, ${escapeHtml(accent)}, ${escapeHtml(accent)}55);"></div>
              <div class="mt-5" style="display:flex;flex-direction:column;gap:14px;">${cardsHtml}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
  `.trim()
}

function renderTextAccent02(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 96
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 24
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 96
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 24

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const titleTag = escapeHtml(String(d.titleTag || 'h2'))
  const mobileTextSize = escapeHtml(String(d.mobileTextSize || '28px'))

  const enableReveal = d.enableReveal !== false
  const revealStagger = d.revealStagger !== false
  const revealClass = enableReveal ? 'nb-reveal' : ''
  const staggerAttr = enableReveal && revealStagger ? ' data-stagger="1"' : ''

  const borderColor = tone === 'light' ? 'rgba(255,255,255,0.18)' : 'rgba(148,163,184,0.40)'

  const revealCss = enableReveal
    ? `
<style>
  @media (prefers-reduced-motion: reduce){
    .nb-reveal{opacity:1!important;transform:none!important;filter:none!important;animation:none!important;}
  }
  @supports (animation-timeline: view()){
    @keyframes nbRevealUp{to{opacity:1;transform:none;filter:none;}}
    .nb-reveal{opacity:0;transform:translateY(14px);filter:blur(6px);animation:nbRevealUp 720ms cubic-bezier(.2,.7,.2,1) forwards;animation-timeline:view();animation-range: entry 10% cover 35%;}
    .nb-reveal[data-stagger]{animation-delay:calc(var(--i, 0) * 90ms);}
  }
  @media (max-width: 640px){
    .nb-body-accent-02 .nb-big{font-size:${mobileTextSize} !important;}
  }
</style>
    `.trim()
    : `
<style>
  @media (max-width: 640px){
    .nb-body-accent-02 .nb-big{font-size:${mobileTextSize} !important;}
  }
</style>
    `.trim()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} class="nb-body-accent-02" style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="mx-auto max-w-6xl">
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase ${revealClass}" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <${titleTag} class="${toneTitleClass} nb-h1 mt-3 leading-[1.05] ${revealClass}" style="${titleStyle}">${escapeHtml(String(d.title || ''))}</${titleTag}>

      <div class="mt-8 grid grid-cols-1 lg:grid-cols-12" style="gap:18px;">
        <div class="lg:col-span-8 ${revealClass}"${staggerAttr} style="--i:0;">
          <div style="border-radius:22px;border:1px solid ${borderColor};background:${tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.92)'};box-shadow:${tone === 'light' ? '0 18px 70px rgba(0,0,0,0.22)' : '0 24px 80px rgba(2,6,23,0.10)'};padding:22px;">
            <div aria-hidden style="width:56px;height:56px;border-radius:9999px;background:radial-gradient(closest-side, ${escapeHtml(accent)}55, transparent 70%);margin-bottom:12px;"></div>
            <div class="${toneTitleClass} nb-big" style="${titleStyle}font-size:clamp(34px, 3.6vw, 56px);letter-spacing:-0.02em;font-weight:650;line-height:1.04;white-space:pre-line">${escapeHtml(String(d.primary || ''))}</div>
          </div>
        </div>

        <div class="lg:col-span-4 lg:self-end ${revealClass}"${staggerAttr} style="--i:1;">
          <div style="border-radius:20px;border:1px solid ${borderColor};background:${tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(2,6,23,0.03)'};padding:18px;">
            <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px;">
              <div class="h-px" style="width:26px;background-color:${escapeHtml(accent)};opacity:0.95;"></div>
              <div class="h-px" style="flex:1;background-color:${borderColor};opacity:0.9;"></div>
            </div>
            <div class="${toneTitleClass} nb-big" style="${titleStyle}font-size:clamp(20px, 2.0vw, 30px);font-weight:600;line-height:1.06;white-space:pre-line">${escapeHtml(String(d.secondary || ''))}</div>
          </div>
        </div>

        ${d.note ? `<div class="lg:col-span-12 ${revealClass}"${staggerAttr} style="--i:2;margin-top:6px;"><div class="${toneMutedClass}" style="${mutedStyle}max-width:840px;white-space:pre-line">${escapeHtml(d.note)}</div></div>` : ''}
      </div>

      <div class="mt-10" style="display:flex;align-items:center;gap:14px;">
        <div class="h-px" style="width:120px;background-color:${escapeHtml(accent)};opacity:0.95;"></div>
        <div class="h-px" style="flex:1;background-color:${borderColor};opacity:0.9;"></div>
      </div>
    </div>
  </div>
</section>
  `.trim()
}

function renderTextAccent03(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 96
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 24
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 96
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 24

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const titleTag = escapeHtml(String(d.titleTag || 'h2'))
  const mobileTextSize = escapeHtml(String(d.mobileTextSize || '32px'))
  const mobileBackdrop = String(d.mobileBackdrop || 'fade')
  const mobileBackdropClass = mobileBackdrop === 'hide'
    ? 'nb-mob-backdrop-hide'
    : (mobileBackdrop === 'show' ? 'nb-mob-backdrop-show' : 'nb-mob-backdrop-fade')

  const enableReveal = d.enableReveal !== false
  const revealStagger = d.revealStagger !== false
  const revealClass = enableReveal ? 'nb-reveal' : ''
  const staggerAttr = enableReveal && revealStagger ? ' data-stagger="1"' : ''

  const marquee = d.marquee !== false
  const marqueeText = escapeHtml(String(d.marqueeText || '').trim())

  const borderColor = tone === 'light' ? 'rgba(255,255,255,0.18)' : 'rgba(148,163,184,0.40)'

  const chips = Array.isArray(d.chips) ? d.chips : []
  const chipsHtml = chips.map((c, idx) => {
    const text = escapeHtml(String(c?.text || ''))
    return `<div class="${revealClass}"${staggerAttr} style="--i:${idx + 2};border-radius:9999px;border:1px solid ${borderColor};background:${tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.90)'};padding:9px 12px;">
      <div class="${toneTitleClass}" style="${titleStyle}font-size:13px;letter-spacing:0.02em;opacity:0.98;">${text}</div>
    </div>`.trim()
  }).join('\n')

  const revealCss = `
<style>
  @media (prefers-reduced-motion: reduce){
    .nb-reveal{opacity:1!important;transform:none!important;filter:none!important;animation:none!important;}
    .nb-marquee{animation:none!important;}
  }
  @supports (animation-timeline: view()){
    @keyframes nbRevealUp{to{opacity:1;transform:none;filter:none;}}
    .nb-reveal{opacity:0;transform:translateY(12px);filter:blur(5px);animation:nbRevealUp 680ms cubic-bezier(.2,.7,.2,1) forwards;animation-timeline:view();animation-range: entry 12% cover 34%;}
    .nb-reveal[data-stagger]{animation-delay:calc(var(--i, 0) * 80ms);}
  }
  @keyframes nbMarquee{from{transform:translateX(0);}to{transform:translateX(-50%);}}
  .nb-marquee{animation:nbMarquee 18s linear infinite;will-change:transform;}
  @media (max-width: 640px){
    .nb-body-accent-03 .nb-main{font-size:${mobileTextSize} !important;}
    .nb-body-accent-03.nb-mob-backdrop-hide .nb-backdrop{display:none !important;}
    .nb-body-accent-03.nb-mob-backdrop-fade .nb-backdrop{opacity:0.35 !important; top:-28px !important; font-size:clamp(56px, 13vw, 110px) !important;}
  }
</style>
  `.trim()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  const backdropWord = escapeHtml(String(d.backdropWord || ''))

  return `
<section${anchorAttr} class="nb-body-accent-03 ${mobileBackdropClass}" style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="relative mx-auto max-w-6xl" style="position:relative;">
      <div aria-hidden style="position:absolute;inset:0;background:${tone === 'light' ? 'radial-gradient(900px 420px at 70% 20%, rgba(255,255,255,0.16), transparent 60%)' : 'radial-gradient(900px 420px at 70% 20%, rgba(2,6,23,0.10), transparent 60%)'};"></div>

      <div aria-hidden class="nb-backdrop" style="position:absolute;top:-56px;left:0;right:0;font-size:clamp(64px, 9.5vw, 140px);line-height:1;letter-spacing:0.06em;text-transform:uppercase;font-weight:800;color:transparent;-webkit-text-stroke:1px ${tone === 'light' ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.12)'};opacity:0.85;user-select:none;white-space:nowrap;overflow:hidden;">${backdropWord}</div>

      <div style="position:relative;">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:18px;">
          <div>
            ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase ${revealClass}" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
            <${titleTag} class="${toneTitleClass} nb-h1 mt-3 leading-[1.05] ${revealClass}" style="${titleStyle}">${escapeHtml(String(d.title || ''))}</${titleTag}>
          </div>
          <div aria-hidden class="hidden md:block ${revealClass}"${staggerAttr} style="--i:1;width:220px;height:1px;background-color:${escapeHtml(accent)};opacity:0.95;margin-top:20px;"></div>
        </div>

        <div class="mt-10 grid grid-cols-1 lg:grid-cols-12" style="gap:22px;">
          <div class="lg:col-span-8 ${revealClass}"${staggerAttr} style="--i:0;">
            <div class="${toneTitleClass} nb-main" style="${titleStyle}font-size:clamp(40px, 4.2vw, 68px);letter-spacing:-0.02em;font-weight:650;line-height:1.02;white-space:pre-line">${escapeHtml(String(d.main || ''))}</div>
          </div>
          <div class="lg:col-span-4 ${revealClass}"${staggerAttr} style="--i:1;">
            <div style="border-radius:18px;border:1px solid ${borderColor};background:${tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(2,6,23,0.03)'};padding:18px;">
              <div class="${toneMutedClass}" style="${mutedStyle}font-size:clamp(14px, 1.1vw, 16px);line-height:1.6;white-space:pre-line">${escapeHtml(String(d.sub || ''))}</div>
            </div>
          </div>
        </div>

        ${chipsHtml ? `<div class="mt-10" style="display:flex;flex-wrap:wrap;gap:10px;">${chipsHtml}</div>` : ''}

        ${marquee && marqueeText ? `
          <div class="mt-12 overflow-hidden" style="border-top:1px solid ${borderColor};padding-top:14px;opacity:${tone === 'light' ? '0.85' : '0.75'};">
            <div style="white-space:nowrap;display:flex;">
              <div class="nb-marquee" style="display:inline-flex;gap:18px;">
                <div class="${toneMutedClass}" style="${mutedStyle}font-size:12px;letter-spacing:0.22em;text-transform:uppercase;">${marqueeText}</div>
                <div class="${toneMutedClass}" style="${mutedStyle}font-size:12px;letter-spacing:0.22em;text-transform:uppercase;">${marqueeText}</div>
              </div>
            </div>
          </div>
        `.trim() : ''}
      </div>
    </div>
  </div>
</section>
  `.trim()
}

function extractLinkTagsFromHead(html) {
  const m = String(html).match(/<head>([\s\S]*?)<\/head>/i)
  if (!m) return ''
  const inner = m[1] || ''
  const linksRaw = inner.match(/<link\b[^>]*>/gi) || []
  // Keep only links that make sense for static export.
  // Drop modulepreload (it points to app JS chunks we remove).
  const links = linksRaw.filter((tag) => {
    const t = String(tag)
    if (/\brel\s*=\s*(["'])modulepreload\1/i.test(t)) return false
    if (/\brel\s*=\s*(["'])preload\1/i.test(t) && /\bas\s*=\s*(["'])script\1/i.test(t)) return false
    return true
  })
  const metas = inner.match(/<meta\b[^>]*charset[^>]*>/gi) || []
  const viewport = inner.match(/<meta\b[^>]*name=["']viewport["'][^>]*>/gi) || []
  return [...metas, ...viewport, ...links].join('\n')
}

function stripAllScripts(html) {
  return String(html).replace(/<script\b[\s\S]*?<\/script>/gi, '')
}

function decodeHtmlEntities(input) {
  return String(input || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

function stripHtmlToText(html) {
  const raw = String(html || '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
  return decodeHtmlEntities(raw).replace(/\s+/g, ' ').trim()
}

function derivePageTitle(page) {
  const seoTitle = String(page?.seo?.title || '').trim()
  if (seoTitle) return seoTitle
  const explicit = String(page?.title || page?.name || '').trim()
  if (explicit) return explicit
  const slugRaw = String(page?.slug || '').trim().replace(/^\/+|\/+$/g, '')
  if (!slugRaw) return 'Главная'
  const human = slugRaw.replace(/[-_]+/g, ' ').trim()
  return human ? human.charAt(0).toUpperCase() + human.slice(1) : 'Страница'
}

function safeJsonStringify(obj) {
  try {
    return JSON.stringify(obj).replace(/</g, '\\u003c')
  } catch {
    return ''
  }
}

let EXPORT_BASE_URL = ''

function availabilityToSchemaUrl(v) {
  const key = String(v || '').trim()
  if (key === 'InStock' || key === 'OutOfStock' || key === 'PreOrder') return `https://schema.org/${key}`
  return ''
}

function absolutizeUrlMaybe(url) {
  const raw = String(url || '').trim()
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) return raw
  if (EXPORT_BASE_URL && raw.startsWith('/')) {
    try {
      return new URL(raw, `${EXPORT_BASE_URL}/`).toString()
    } catch {
      return raw
    }
  }
  return raw
}

function buildProductJsonLd({ title, description, url, imageUrl, price, currency, availabilityUrl }) {
  const name = String(title || '').trim()
  if (!name) return ''

  const cur = String(currency || '').trim().toUpperCase() || ''
  const priceNum = typeof price === 'number' && Number.isFinite(price) ? price : null

  // Для SEO хотим JSON-LD даже без цены (например "По запросу").
  // В этом случае просто не добавляем поле price.

  const offers = {
    '@type': 'Offer',
    ...(cur ? { priceCurrency: cur } : null),
    ...(priceNum != null ? { price: priceNum } : null),
    ...(availabilityUrl ? { availability: availabilityUrl } : null),
    ...(url ? { url } : null),
  }

  const node = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    description: String(description || '').trim() || undefined,
    url: url || undefined,
    image: imageUrl ? [imageUrl] : undefined,
    offers,
  }

  const json = safeJsonStringify(node)
  return json ? `<script type="application/ld+json">${json}</script>` : ''
}

function buildJsonLd({ baseUrl, canonicalUrl, title, description, language, siteName, extraGraph = [] }) {
  const canonical = String(canonicalUrl || '').trim()
  if (!canonical) return ''

  const base = String(baseUrl || '').trim().replace(/\/+$/g, '')
  const lang = String(language || 'ru').trim() || 'ru'
  const name = String(siteName || '').trim()

  const graph = []
  if (base) {
    graph.push({
      '@type': 'WebSite',
      '@id': `${base}/#website`,
      url: `${base}/`,
      name: name || undefined,
      inLanguage: lang,
    })
  }

  graph.push({
    '@type': 'WebPage',
    '@id': `${canonical}#webpage`,
    url: canonical,
    name: String(title || '').trim() || undefined,
    description: String(description || '').trim() || undefined,
    inLanguage: lang,
    isPartOf: base ? { '@id': `${base}/#website` } : undefined,
  })

  if (Array.isArray(extraGraph) && extraGraph.length) {
    for (const node of extraGraph) {
      if (node && typeof node === 'object') graph.push(node)
    }
  }

  const json = safeJsonStringify({ '@context': 'https://schema.org', '@graph': graph })
  if (!json) return ''
  return `<script type="application/ld+json">${json}</script>`
}

function buildFaqPageGraph({ canonicalUrl, language, questions }) {
  const canonical = String(canonicalUrl || '').trim()
  if (!canonical) return null

  const lang = String(language || 'ru').trim() || 'ru'

  const safeQuestions = (questions || [])
    .map((q) => ({
      question: pickFirstString(q?.question),
      answer: pickFirstString(q?.answer),
    }))
    .filter((q) => q.question && q.answer)
    .slice(0, 50)

  if (!safeQuestions.length) return null

  return {
    '@type': 'FAQPage',
    '@id': `${canonical}#faq`,
    url: canonical,
    inLanguage: lang,
    mainEntityOfPage: { '@id': `${canonical}#webpage` },
    mainEntity: safeQuestions.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  }
}

function buildArticleGraph({ canonicalUrl, baseUrl, language, title, description, data }) {
  const canonical = String(canonicalUrl || '').trim()
  if (!canonical) return null

  const lang = String(language || 'ru').trim() || 'ru'
  if (!data || typeof data !== 'object') return null

  const headline = pickFirstString(data.title, data.heading, title)
  if (!headline) return null

  const richBodyHtml = ensureRichTextHtml(pickFirstString(data.body, data.intro, data.subtitle, data.authorNote, ''))
  const articleBody = stripHtmlToText(sanitizeRichTextHtml(richBodyHtml))

  const authorName = pickFirstString(data?.author?.name, data?.authorName, data?.authorDisplayName, data?.byline)

  const rawImageUrl = pickFirstString(
    data?.coverImage,
    data?.image,
    data?.heroImage,
    data?.photo,
    data?.photo1,
    data?.photo2,
    data?.photo3
  )

  let imageUrl = rawImageUrl
  if (rawImageUrl && baseUrl && /^\//.test(rawImageUrl)) {
    try {
      imageUrl = new URL(rawImageUrl, baseUrl).toString()
    } catch {
      imageUrl = rawImageUrl
    }
  }

  const node = {
    '@type': 'Article',
    '@id': `${canonical}#article`,
    url: canonical,
    inLanguage: lang,
    mainEntityOfPage: { '@id': `${canonical}#webpage` },
    headline,
    description: pickFirstString(description, articleBody.slice(0, 240)),
  }

  if (authorName) {
    node.author = { '@type': 'Person', name: authorName }
  }
  if (imageUrl) {
    node.image = [imageUrl]
  }
  if (articleBody) {
    node.articleBody = articleBody
  }

  return node
}

function buildPageHeadExtras({ project, page, canonicalUrl, baseUrl }) {
  function escapeAttr(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  function safeEncodeConfig(obj) {
    try {
      return encodeURIComponent(JSON.stringify(obj || {}))
    } catch (_e) {
      return encodeURIComponent('{}')
    }
  }

  function overlayRootAttrs({ id, type, encodedConfig }) {
    return (
      `data-nb-overlay="1" ` +
      `data-nb-overlay-id="${escapeAttr(id)}" ` +
      `data-nb-overlay-type="${escapeAttr(type)}" ` +
      `data-nb-overlay-config="${escapeAttr(encodedConfig)}"`
    )
  }

  function nl2br(s) {
    const t = String(s == null ? '' : s).trim()
    if (!t) return ''
    return escapeAttr(t).replace(/\n/g, '<br/>')
  }

  function buildOverlaysExportHtmlForProject(project) {
    const settings = (project && project.settings) || {}
    const overlays = Array.isArray(settings.overlays) ? settings.overlays : []
    if (!overlays.length) return ''

    const out = []

    for (const ov of overlays) {
      if (!ov || ov.enabled === false) continue
      const id = String(ov.id || '').trim()
      const type = String(ov.type || '').trim()
      if (!id || !type) continue

      const data = ov.data || {}
      const config = {
        ...(data || {}),
        __overlayId: id,
        __overlayType: type,
        __version: String(data?.consentVersion || data?.version || 'v1'),
      }

      const encoded = safeEncodeConfig(config)
      const rootAttrs = overlayRootAttrs({ id, type, encodedConfig: encoded })

      if (type === 'popup-modal') {
        const maxWidth = String(data?.maxWidth || '520')
        const backdropOpacity = String(data?.backdropOpacity || '0.55')

        const title = nl2br(data?.title)
        const text = nl2br(data?.text)

        const primaryLabel = escapeAttr(String(data?.primaryLabel || 'Открыть'))
        const secondaryLabel = escapeAttr(String(data?.secondaryLabel || 'Закрыть'))

        const primaryHref = normalizeHrefForExport(data?.primaryLink)
        const primaryTarget = normalizeTargetForExport(data?.primaryLink) || '_self'
        const secondaryHref = normalizeHrefForExport(data?.secondaryLink)
        const secondaryTarget = normalizeTargetForExport(data?.secondaryLink) || '_self'

        const embedUrl = String(data?.embedUrl || '').trim()
        const iframe = embedUrl
          ? `<div class="mt-3" style="border-radius:14px;overflow:hidden;border:1px solid rgba(0,0,0,.08);">\n  <iframe src="${escapeAttr(embedUrl)}" style="width:100%;height:520px;border:0;" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>\n</div>`
          : ''

        out.push(
          `\n<div ${rootAttrs} class="hidden fixed inset-0 z-[9998]" data-nb-popup="1">\n` +
            `  <div data-nb-popup-backdrop="1" class="absolute inset-0" style="background:rgba(0,0,0,${escapeAttr(backdropOpacity)});"></div>\n` +
            `  <div class="absolute inset-0 flex items-center justify-center p-4">\n` +
            `    <div class="relative w-full" style="max-width:${escapeAttr(maxWidth)}px;">\n` +
            `      <div class="rounded-2xl bg-white" style="box-shadow:0 18px 60px rgba(0,0,0,.28);border:1px solid rgba(0,0,0,.08);">\n` +
            `        <button type="button" data-nb-popup-close="1" aria-label="Закрыть" class="absolute right-3 top-3" style="width:36px;height:36px;border-radius:10px;border:1px solid rgba(0,0,0,.12);background:rgba(255,255,255,.9);">✕</button>\n` +
            `        <div class="p-5">\n` +
            (title ? `          <div class="text-night" style="font:700 18px/1.25 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;">${title}</div>\n` : '') +
            (text ? `          <div class="mt-2 text-slate" style="font:400 14px/1.55 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;">${text}</div>\n` : '') +
            (iframe ? `          ${iframe}\n` : '') +
            `          <div class="mt-4 flex flex-wrap gap-2">\n` +
            (primaryHref ? `            <a href="${escapeAttr(primaryHref)}" target="${escapeAttr(primaryTarget)}" rel="${primaryTarget === '_blank' ? 'noopener noreferrer' : ''}" class="nb-popup-btn nb-popup-btn--primary">${primaryLabel}</a>\n` : '') +
            (secondaryHref ? `            <a href="${escapeAttr(secondaryHref)}" target="${escapeAttr(secondaryTarget)}" rel="${secondaryTarget === '_blank' ? 'noopener noreferrer' : ''}" class="nb-popup-btn nb-popup-btn--secondary">${secondaryLabel}</a>\n` : '') +
            `          </div>\n` +
            `        </div>\n` +
            `      </div>\n` +
            `      <style>\n` +
            `        [data-nb-overlay-type="popup-modal"] .nb-popup-btn{display:inline-flex;align-items:center;justify-content:center;height:44px;padding:0 16px;border-radius:14px;text-decoration:none;font:600 14px/1 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;}\n` +
            `        [data-nb-overlay-type="popup-modal"] .nb-popup-btn--primary{background:var(--button-bg,#2C5F2D);color:var(--button-color,#fff);}\n` +
            `        [data-nb-overlay-type="popup-modal"] .nb-popup-btn--secondary{background:rgba(2,6,23,.06);color:#0B1220;border:1px solid rgba(0,0,0,.10);}\n` +
            `      </style>\n` +
            `    </div>\n` +
            `  </div>\n` +
            `</div>\n`
        )
        continue
      }

      if (type === 'sticky-cta') {
        const bg = String(data?.bg || '#ffffff')
        const border = String(data?.border || 'rgba(0,0,0,.10)')

        const phoneLabel = escapeAttr(String(data?.phoneLabel || 'Позвонить'))
        const waLabel = escapeAttr(String(data?.whatsappLabel || 'WhatsApp'))
        const bookLabel = escapeAttr(String(data?.bookLabel || 'Записаться'))

        const phoneHref = normalizeHrefForExport(data?.phoneLink)
        const waHref = normalizeHrefForExport(data?.whatsappLink)
        const waTarget = normalizeTargetForExport(data?.whatsappLink) || '_self'
        const bookHref = normalizeHrefForExport(data?.bookLink)

        const closeBtn = data?.closeable === false
          ? ''
          : `<button type="button" data-nb-sticky-close="1" aria-label="Закрыть" style="width:36px;height:36px;border-radius:12px;border:1px solid rgba(0,0,0,.10);background:rgba(255,255,255,.8);">✕</button>`

        out.push(
          `\n<div ${rootAttrs} class="hidden fixed left-0 right-0 bottom-0 z-[9997]" data-nb-sticky-cta="1">\n` +
            `  <div class="px-3 pb-3 pt-2" style="background:${escapeAttr(bg)};border-top:1px solid ${escapeAttr(border)};backdrop-filter:blur(10px);">\n` +
            `    <div style="max-width:1100px;margin:0 auto;display:flex;align-items:center;gap:10px;flex-wrap:wrap;">\n` +
            (phoneHref ? `      <a href="${escapeAttr(phoneHref)}" class="nb-sticky-btn nb-sticky-btn--phone">${phoneLabel}</a>\n` : '') +
            (waHref ? `      <a href="${escapeAttr(waHref)}" target="${escapeAttr(waTarget)}" rel="${waTarget === '_blank' ? 'noopener noreferrer' : ''}" class="nb-sticky-btn nb-sticky-btn--wa">${waLabel}</a>\n` : '') +
            (bookHref ? `      <a href="${escapeAttr(bookHref)}" class="nb-sticky-btn nb-sticky-btn--book">${bookLabel}</a>\n` : '') +
            `      <div style="margin-left:auto;display:flex;align-items:center;gap:10px;">${closeBtn}</div>\n` +
            `    </div>\n` +
            `  </div>\n` +
            `  <style>\n` +
            `    [data-nb-overlay-type="sticky-cta"] .nb-sticky-btn{height:44px;padding:0 14px;border-radius:14px;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;font:600 14px/1 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;border:1px solid rgba(0,0,0,.08)}\n` +
            `    [data-nb-overlay-type="sticky-cta"] .nb-sticky-btn--phone{background:#0B1220;color:#fff;border-color:rgba(11,18,32,.2)}\n` +
            `    [data-nb-overlay-type="sticky-cta"] .nb-sticky-btn--wa{background:#25D366;color:#fff;border-color:rgba(37,211,102,.3)}\n` +
            `    [data-nb-overlay-type="sticky-cta"] .nb-sticky-btn--book{background:var(--button-bg,#2C5F2D);color:var(--button-color,#fff);border-color:rgba(44,95,45,.25)}\n` +
            `  </style>\n` +
            `</div>\n`
        )
        continue
      }

      // Unknown overlays are ignored in Node static export for now.
    }

    if (!out.length) return ''
    return `\n<div data-nb-overlays-root="1">\n${out.join('\n')}\n</div>\n`
  }
  const settings = project?.settings || {}
  const pageSeo = page?.seo || {}

  const language = String(settings.language || 'ru').trim() || 'ru'

  const siteTitleBase = String(settings.siteTitle || project?.projectName || 'Nordic Builder').trim()
  const slugRaw = String(page?.slug || '').trim().replace(/^\/+|\/+$/g, '')

  let derivedTitle = String(pageSeo.title || '').trim()
  if (!derivedTitle) derivedTitle = String(page?.title || page?.name || '').trim()
  if (!derivedTitle) {
    const blocks = Array.isArray(page?.blocks) ? page.blocks : []
    for (const block of blocks) {
      if (!block || typeof block !== 'object') continue
      if (String(block.type || '') === 'products-catalog-01') {
        const h = String(block?.data?.title || '').trim()
        if (h) {
          derivedTitle = h
          break
        }
      }
    }
  }
  if (!derivedTitle && slugRaw && slugRaw !== 'index') {
    const human = slugRaw.replace(/[-_]+/g, ' ').trim()
    derivedTitle = human ? (human.charAt(0).toUpperCase() + human.slice(1)) : ''
  }

  const title = String(
    pageSeo.title || (derivedTitle ? (siteTitleBase && derivedTitle !== siteTitleBase ? `${derivedTitle} — ${siteTitleBase}` : derivedTitle) : siteTitleBase)
  ).trim()
  const description = String(pageSeo.description || settings.siteDescription || '').trim()
  const keywords = Array.isArray(pageSeo.keywords)
    ? pageSeo.keywords.filter(Boolean).join(', ')
    : String(settings.siteKeywords || '').trim()

  const noindex = !!(pageSeo.noindex ?? settings.noindex)
  const nofollow = !!(pageSeo.nofollow ?? settings.nofollow)
  const robots = `${noindex ? 'noindex' : 'index'},${nofollow ? 'nofollow' : 'follow'}`

  const analytics = buildAnalytics(settings)

  const canonical = String(canonicalUrl || '').trim()
  const canonicalTag = canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}" />` : ''

  const twitterCard = settings.ogImage ? 'summary_large_image' : 'summary'

  const blocks = Array.isArray(page?.blocks) ? page.blocks : []
  const faqQuestions = []
  let articleCandidateData = null

  for (const block of blocks) {
    if (!block || typeof block !== 'object') continue
    const blockType = String(block.type ?? '')
    const data = block.data ?? {}

    if (blockType.startsWith('faq-magazine-')) {
      const items = Array.isArray(data.items) ? data.items : []
      for (const item of items) {
        faqQuestions.push({
          question: pickFirstString(item?.question),
          answer: stripHtmlToText(sanitizeRichTextHtml(ensureRichTextHtml(pickFirstString(item?.answer)))),
        })
      }
    }

    if (!articleCandidateData && blockType.startsWith('text-rich-')) {
      articleCandidateData = data
    }
  }

  const extraGraph = []
  const faqGraph = buildFaqPageGraph({ canonicalUrl: canonical, language, questions: faqQuestions })
  if (faqGraph) extraGraph.push(faqGraph)

  const articleGraph = buildArticleGraph({
    canonicalUrl: canonical,
    baseUrl,
    language,
    title,
    description,
    data: articleCandidateData,
  })
  if (articleGraph) extraGraph.push(articleGraph)

  const jsonLd = buildJsonLd({
    baseUrl,
    canonicalUrl: canonical,
    title,
    description,
    language,
    siteName: String(settings.siteTitle || project?.projectName || '').trim(),
    extraGraph,
  })

  const headExtras = [
    title ? `<title>${escapeHtml(title)}</title>` : '',
    buildMetaTag({ name: 'description', content: description }),
    buildMetaTag({ name: 'keywords', content: keywords }),
    buildMetaTag({ name: 'robots', content: robots }),
    buildMetaTag({ name: 'yandex-verification', content: settings.yandexWebmasterVerification || '' }),
    buildMetaTag({ name: 'google-site-verification', content: settings.googleSiteVerification || '' }),
    buildMetaProperty({ property: 'og:title', content: title }),
    buildMetaProperty({ property: 'og:description', content: description }),
    buildMetaProperty({ property: 'og:type', content: 'website' }),
    buildMetaProperty({ property: 'og:image', content: settings.ogImage || '' }),
    buildMetaProperty({ property: 'og:url', content: canonical }),
    buildMetaTag({ name: 'twitter:card', content: twitterCard }),
    buildMetaTag({ name: 'twitter:title', content: title }),
    buildMetaTag({ name: 'twitter:description', content: description }),
    buildMetaTag({ name: 'twitter:image', content: settings.ogImage || '' }),
    buildMetaTag({ name: 'twitter:url', content: canonical }),
    canonicalTag,
    jsonLd,
    buildGoogleFontsLink(project),
    buildGlobalDesignStyle(project),
    analytics.head,
    String(settings?.customHtml?.head || ''),
    String(page?.html?.head || ''),
  ]
    .filter(Boolean)
    .join('\n')

  const overlaysHtml = buildOverlaysExportHtmlForProject(project)
  const bodyExtras = [analytics.body, overlaysHtml, String(settings?.customHtml?.body || ''), String(page?.html?.body || '')]
    .filter(Boolean)
    .join('\n')
  return { headExtras, bodyExtras }
}

async function generateStaticSite({ distDirPath, projectPath, siteUrl }) {
  let project
  try {
    const loaded = await loadProjectInput(projectPath)
    project = loaded.project
    generateStaticSite._assets = loaded.assets
  } catch (e) {
    console.error('❌ Не удалось прочитать/распарсить файл проекта (ожидаю JSON):', projectPath)
    throw e
  }

  const assets = generateStaticSite._assets || null
  const emittedAssets = new Map() // fileName -> true
  const missingAssets = new Set()

  const pages = Array.isArray(project?.pages) ? project.pages : []
  if (pages.length === 0) {
    console.warn('⚠️ В проекте нет pages[] — статический экспорт пропущен')
    return false
  }

  const indexHtmlPath = path.join(distDirPath, 'index.html')
  if (!(await fs.pathExists(indexHtmlPath))) {
    console.warn('⚠️ index.html не найден в dist/ — статический экспорт пропущен')
    return false
  }

  const baseTemplate = await fs.readFile(indexHtmlPath, 'utf8')
  const headLinks = extractLinkTagsFromHead(baseTemplate)
  const runtimeSourcePath = path.join(root, 'scripts', 'export-runtime', 'site.js')
  const runtimeJs = (await safeReadUtf8(runtimeSourcePath)) || ''

  // Fail fast: один SyntaxError в runtime ломает весь статический экспорт (меню/аккордеоны и т.п.).
  if (runtimeJs) assertValidBrowserRuntimeJs(runtimeJs, runtimeSourcePath)

  const normalizedPages = pages
    .map((p, i) => ({
      page: p,
      dir: sanitizeSlugToDir(p.slug || (i === 0 ? 'index' : `page-${i + 1}`)),
      idx: i,
    }))
    .filter(({ page }) => page?.published !== false)

  const exportedPageDirs = new Set(normalizedPages.map((p) => String(p.dir || '')).filter(Boolean))

  // Project export should not include the platform/public site routes (help/blog/landing pages).
  // Keep only directories that correspond to project pages.
  const allowedHtml = new Set(['index.html'])
  for (const dir of exportedPageDirs) {
    allowedHtml.add(`${String(dir).replace(/^\/+/, '').replace(/\/+$/g, '')}/index.html`)
  }
  await removeNonProjectHtmlRoutes({ distDirPath, allowedHtmlRelPaths: allowedHtml })

  const unsupported = new Map()
  const searchIndex = []

  const baseUrl = String(siteUrl || project?.settings?.siteUrl || '').trim().replace(/\/+$/g, '')
  EXPORT_BASE_URL = baseUrl

  const toRelUrl = (fromDirFs, toFs) => {
    const rel = normalizeSlashes(path.relative(fromDirFs, toFs))
    return rel.startsWith('.') ? rel : `./${rel}`
  }

  const rewriteRootRelativeStaticUrls = ({ html, outPath }) => {
    const pageDirFs = path.dirname(outPath)

    const assetsDirFs = path.join(distDirPath, 'assets')
    const assetsBase = toRelUrl(pageDirFs, assetsDirFs).replace(/\/+$/g, '')
    const assetsPrefix = `${assetsBase}/`

    let next = String(html || '')
    // Rewrite /assets/... to relative so file:// works (and so audits are meaningful).
    next = next.replace(/\b(href|src)\s*=\s*(["'])\/assets\//gi, `$1=$2${assetsPrefix}`)

    // Rewrite /favicon.* to relative (favicon lives in dist root).
    next = next.replace(/\bhref\s*=\s*(["'])\/(favicon[^"']*)\1/gi, (_m, q, name) => {
      const target = path.join(distDirPath, String(name))
      const rel = toRelUrl(pageDirFs, target)
      return `href=${q}${rel}${q}`
    })

    return next
  }

  const rewriteCssRootAssetUrls = async () => {
    const assetsDir = path.join(distDirPath, 'assets')
    if (!(await fs.pathExists(assetsDir))) return
    const files = await listFilesRecursive(assetsDir)
    const cssFiles = files.filter((p) => path.extname(p).toLowerCase() === '.css')
    for (const fp of cssFiles) {
      const raw = await safeReadUtf8(fp)
      if (raw == null) continue
      // CSS files live inside /assets, so url(/assets/font.woff2) should become url(./font.woff2)
      let next = raw.replace(/url\(\s*\/assets\//g, 'url(./')
      // Self-hosted fonts live in dist root (/fonts), so from /assets we need ../fonts
      next = next.replace(/url\(\s*\/fonts\//g, 'url(../fonts/')
      if (next !== raw) await fs.writeFile(fp, next, 'utf8')
    }
  }

  const pruneStaticDistAssets = async () => {
    const assetsDir = path.join(distDirPath, 'assets')
    if (!(await fs.pathExists(assetsDir))) return
    const entries = await fs.readdir(assetsDir, { withFileTypes: true })
    for (const e of entries) {
      if (!e.isFile()) continue
      const ext = path.extname(e.name).toLowerCase()
      if (ext === '.js' || ext === '.mjs' || ext === '.map') {
        await fs.remove(path.join(assetsDir, e.name))
      }
    }
  }

  for (const { page, dir } of normalizedPages) {
    const blocks = Array.isArray(page?.blocks) ? page.blocks : []
    const rendered = []
    for (let blockIdx = 0; blockIdx < blocks.length; blockIdx++) {
      const b = blocks[blockIdx]
      if (b?.visible === false) continue
      const htmlPart = renderBlock({
        ...(b && typeof b === 'object' ? b : {}),
        __exportKey: `${dir || 'index'}-${blockIdx}`,
      })
      if (htmlPart) {
        rendered.push(htmlPart)
      } else if (b?.type) {
        unsupported.set(b.type, (unsupported.get(b.type) || 0) + 1)
      }
    }
    const bodyHtml = rendered.join('\n')

    const text = stripHtmlToText(bodyHtml)
    if (text) {
      const url = dir ? `/${dir}/` : '/'
      searchIndex.push({
        id: String(page?.id || dir || 'index'),
        title: derivePageTitle(page),
        url,
        text,
      })
    }
    const canonicalUrl = baseUrl ? (dir ? `${baseUrl}/${dir}/` : `${baseUrl}/`) : ''
    const { headExtras, bodyExtras } = buildPageHeadExtras({ project, page, canonicalUrl, baseUrl })
    const lang = String(project?.settings?.language || 'ru').trim() || 'ru'

    let html = baseTemplate

    html = html.replace(/<html\b[^>]*>/i, (m) => {
      if (/\blang=/.test(m)) return m.replace(/\blang=["'][^"']*["']/, `lang=\"${escapeHtml(lang)}\"`)
      return m.replace(/<html/i, `<html lang=\"${escapeHtml(lang)}\"`)
    })

    html = stripAllScripts(html)

    html = html.replace(/<head>([\s\S]*?)<\/head>/i, () => {
      const base = [
        '<meta charset="UTF-8" />',
        '<meta name="viewport" content="width=device-width, initial-scale=1" />',
        headLinks,
        headExtras,
      ]
        .filter(Boolean)
        .join('\n')
      return `<head>\n${base}\n</head>`
    })

    const replaced = tryReplaceRootDivContent(html, bodyHtml)
    html = replaced.html

    if (!replaced.replaced) {
      // Fallback: insert root container if template doesn't have it.
      html = html.replace(/<body\b[^>]*>/i, (m) => `${m}\n<div id="root">\n${bodyHtml}\n</div>\n`)
    }

    if (bodyExtras) {
      html = html.replace(/<\/body>/i, `${bodyExtras}\n</body>`)
    }

    if (runtimeJs) {
      const runtimeSrc = dir ? '../site.js' : './site.js'
      if (!/\bsrc=["'][^"']*site\.js["']/.test(html)) {
        html = html.replace(/<\/body>/i, `<script defer src="${runtimeSrc}"></script>\n</body>`)
      }
    }

    // Интерактивность для products-catalog-01 (чипы фильтров) — ставим module-скрипт в конец body.
    html = html.replace(/<\/body>/i, `${buildProductsCatalogFiltersModuleScript()}\n</body>`)

    const outPath = dir ? path.join(distDirPath, dir, 'index.html') : path.join(distDirPath, 'index.html')

    // Rewrite obvious internal page links from /slug/... to relative paths.
    // Leaves unknown absolute links (e.g. /api, /local) as-is so audit can catch them.
    html = String(html).replace(/\bhref\s*=\s*(["'])\/(?!\/)([^"']*)\1/gi, (_m, q, raw) => {
      const input = String(raw || '')
      if (input.startsWith('assets/') || input.startsWith('media/') || input.startsWith('favicon')) return _m

      const split = input.split(/([?#])/)
      const pathPart = String(split[0] || '')
      const suffix = split.length > 1 ? input.slice(pathPart.length) : ''

      const clean = pathPart.replace(/^\/+/, '').replace(/\/+$/g, '')

      // Home
      if (!clean) {
        const relHome = toRelUrl(path.dirname(outPath), distDirPath).replace(/\/+$/g, '') + '/'
        return `href=${q}${relHome}${suffix}${q}`
      }

      if (!exportedPageDirs.has(clean)) return _m

      const targetDirFs = path.join(distDirPath, clean)
      const rel = toRelUrl(path.dirname(outPath), targetDirFs).replace(/\/+$/g, '') + '/'
      return `href=${q}${rel}${suffix}${q}`
    })

    html = rewriteRootRelativeStaticUrls({ html, outPath })

    // Hard guarantee: by default static export should not contain any traces of Google Fonts.
    if (String(process.env.NB_ALLOW_GOOGLE_FONTS || '') !== '1') {
      html = stripGoogleFontsFromHtml(html)
    }

    if (assets?.getAsset) {
      const relFromDir = path.dirname(outPath)
      const ids = new Set()
      const rx = /nb-asset:\/\/([0-9a-fA-F-]{36})/g
      html.replace(rx, (_m, id) => {
        ids.add(String(id))
        return _m
      })

      if (ids.size > 0) {
        const map = new Map()

        await fs.ensureDir(path.join(distDirPath, 'assets'))
        for (const id of ids) {
          const rec = assets.getAsset(id)
          if (!rec?.buffer) {
            missingAssets.add(id)
            continue
          }

          const ext = safeExt(path.extname(rec.fileName)) || guessExtFromMimeAndName(rec) || '.bin'
          const fileName = `${id}${safeExt(ext) || '.bin'}`
          const outAssetPath = path.join(distDirPath, 'assets', fileName)
          if (!emittedAssets.has(fileName)) {
            await fs.writeFile(outAssetPath, rec.buffer)
            emittedAssets.set(fileName, true)
          }

          const rel = normalizeSlashes(path.relative(relFromDir, outAssetPath))
          map.set(id, rel.startsWith('.') ? rel : `./${rel}`)
        }

        html = html.replace(rx, (m, id) => map.get(String(id)) || m)
      }
    }

    await fs.ensureDir(path.dirname(outPath))
    await fs.writeFile(outPath, html, 'utf8')
  }

  if (runtimeJs) {
    await fs.writeFile(path.join(distDirPath, 'site.js'), runtimeJs, 'utf8')
  }

  if (searchIndex.length) {
    const indexPayload = {
      version: 1,
      generatedAt: new Date().toISOString(),
      pages: searchIndex,
    }
    await fs.writeFile(path.join(distDirPath, 'search-index.json'), JSON.stringify(indexPayload, null, 2), 'utf8')
  }

  // Organize root-level public images into /media to avoid clutter and keep URLs stable.
  await moveRootImagesToMedia({ distDirPath })

  // Make CSS portable (remove /assets/... root-absolute urls)
  await rewriteCssRootAssetUrls()

  // Remove Vite app JS chunks from /assets for static export ZIPs.
  // They are not used by exported pages (we inject site.js runtime) and they contain root-relative fetches.
  await pruneStaticDistAssets()

  // Smart image enhancements for all exported HTML (srcset/sizes + width/height + LCP preload)
  let sharpLib = null
  try {
    const sharpMod = await import('sharp')
    sharpLib = sharpMod?.default || sharpMod
  } catch {
    sharpLib = null
  }

  if (!sharpLib) {
    console.warn('⚠️ sharp не установлен — srcset/ресайз пропущены. Установите `npm i -D sharp` для улучшений PageSpeed.')
  } else {
    const files = await listFilesRecursive(distDirPath)
    const htmlFiles = files.filter((p) => path.extname(p).toLowerCase() === '.html')
    const cache = new Map() // inputFsPath -> variants
    for (const fp of htmlFiles) {
      const raw = await safeReadUtf8(fp)
      if (raw == null) continue
      const enhanced = await enhanceHtmlImages({ html: raw, htmlFilePath: fp, distDirPath, sharpLib, cache })
      if (enhanced?.html && enhanced.html !== raw) {
        await fs.writeFile(fp, enhanced.html, 'utf8')
      }
    }
  }

  if (assets?.getAsset && missingAssets.size > 0) {
    console.warn(
      `⚠️ Статический экспорт: не найдены некоторые assets из nb-asset:// (${missingAssets.size}). ` +
        'Убедитесь, что вы передали проект как .nordic.zip (проект + медиа).'
    )
  }

  if (unsupported.size > 0) {
    const list = [...unsupported.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([t, n]) => `${t} (${n})`)
      .join(', ')
    console.warn(`⚠️ Статический экспорт: есть неподдерживаемые типы блоков, они не попали в HTML: ${list}`)
  }

  if (baseUrl) {
    const urls = normalizedPages
      .filter(({ page }) => !(page?.seo?.noindex))
      .map(({ page, dir }) => {
        const loc = dir ? `${baseUrl}/${dir}/` : `${baseUrl}/`
        const rawLastmod = page?.modified || project?.modified
        const lastmod = rawLastmod ? new Date(rawLastmod).toISOString().slice(0, 10) : undefined
        return { loc, lastmod }
      })
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map((u) => `  <url><loc>${escapeHtml(u.loc)}</loc>${u.lastmod ? `<lastmod>${escapeHtml(u.lastmod)}</lastmod>` : ''}</url>`),
      '</urlset>',
      '',
    ].join('\n')
    await fs.writeFile(path.join(distDirPath, 'sitemap.xml'), xml, 'utf8')
  }

  const settings = project?.settings || {}
  const disallowAll = !!settings.noindex
  const robotsLines = [
    'User-agent: *',
    disallowAll ? 'Disallow: /' : 'Allow: /',
  ]
  if (baseUrl && !disallowAll) robotsLines.push(`Sitemap: ${baseUrl}/sitemap.xml`)
  const robotsTxt = `${robotsLines.join('\n')}\n`
  await fs.writeFile(path.join(distDirPath, 'robots.txt'), robotsTxt, 'utf8')

  return true
}

async function injectHeadFromProject({ distDirPath, projectPath }) {
  let project
  try {
    const loaded = await loadProjectInput(projectPath)
    project = loaded.project
  } catch (e) {
    console.error('❌ Не удалось прочитать/распарсить файл проекта (ожидаю JSON):', projectPath)
    throw e
  }
  const settings = project?.settings || {}
  const firstPage = Array.isArray(project?.pages) ? (project.pages[0] || null) : null
  const pageSeo = firstPage?.seo || {}

  const title = (pageSeo.title || settings.siteTitle || project?.projectName || 'Nordic Builder').trim()
  const description = (pageSeo.description || settings.siteDescription || '').trim()
  const keywords = Array.isArray(pageSeo.keywords)
    ? pageSeo.keywords.filter(Boolean).join(', ')
    : (settings.siteKeywords || '')

  const noindex = !!(pageSeo.noindex ?? settings.noindex)
  const nofollow = !!(pageSeo.nofollow ?? settings.nofollow)
  const robots = `${noindex ? 'noindex' : 'index'},${nofollow ? 'nofollow' : 'follow'}`

  const analytics = buildAnalytics(settings)

  const baseUrl = String(settings.siteUrl || '').trim().replace(/\/+$/g, '')
  const language = String(settings.language || 'ru').trim() || 'ru'
  const canonical = baseUrl ? `${baseUrl}/` : ''
  const twitterCard = settings.ogImage ? 'summary_large_image' : 'summary'
  const jsonLd = buildJsonLd({
    baseUrl,
    canonicalUrl: canonical,
    title,
    description,
    language,
    siteName: String(settings.siteTitle || project?.projectName || '').trim(),
  })

  const headExtras = [
    title ? `<title>${escapeHtml(title)}</title>` : '',
    buildMetaTag({ name: 'description', content: description }),
    buildMetaTag({ name: 'keywords', content: String(keywords || '').trim() }),
    buildMetaTag({ name: 'robots', content: robots }),
    buildMetaTag({ name: 'yandex-verification', content: settings.yandexWebmasterVerification || '' }),
    buildMetaTag({ name: 'google-site-verification', content: settings.googleSiteVerification || '' }),
    buildMetaProperty({ property: 'og:title', content: title }),
    buildMetaProperty({ property: 'og:description', content: description }),
    buildMetaProperty({ property: 'og:type', content: 'website' }),
    buildMetaProperty({ property: 'og:image', content: settings.ogImage || '' }),
    buildMetaProperty({ property: 'og:url', content: canonical }),
    canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}" />` : '',
    buildMetaTag({ name: 'twitter:card', content: twitterCard }),
    buildMetaTag({ name: 'twitter:title', content: title }),
    buildMetaTag({ name: 'twitter:description', content: description }),
    buildMetaTag({ name: 'twitter:image', content: settings.ogImage || '' }),
    buildMetaTag({ name: 'twitter:url', content: canonical }),
    jsonLd,
    analytics.head,
  ]
    .filter(Boolean)
    .join('\n')

  const indexHtmlPath = path.join(distDirPath, 'index.html')
  if (!(await fs.pathExists(indexHtmlPath))) {
    console.warn('⚠️ index.html не найден в dist/ — пропускаю инжект head')
    return
  }

  const html = await fs.readFile(indexHtmlPath, 'utf8')
  const updated = html.replace(/<head>([\s\S]*?)<\/head>/i, (m, inner) => {
    // Удаляем старый title/meta description если они есть, чтобы не дублировать.
    const cleaned = String(inner)
      .replace(/<title>[\s\S]*?<\/title>/gi, '')
      .replace(/<meta\s+name=["']description["'][^>]*>/gi, '')
      .replace(/<meta\s+name=["']keywords["'][^>]*>/gi, '')
      .replace(/<meta\s+name=["']robots["'][^>]*>/gi, '')
      .replace(/<meta\s+name=["']yandex-verification["'][^>]*>/gi, '')
      .replace(/<meta\s+name=["']google-site-verification["'][^>]*>/gi, '')
      .replace(/<meta\s+property=["']og:[^"']+["'][^>]*>/gi, '')

    return `<head>${cleaned}\n${headExtras}\n</head>`
  })

  await fs.writeFile(indexHtmlPath, updated, 'utf8')

  if (analytics.body) {
    const withBody = (await fs.readFile(indexHtmlPath, 'utf8')).replace(/<\/body>/i, `${analytics.body}\n</body>`)
    await fs.writeFile(indexHtmlPath, withBody, 'utf8')
  }

  // Project export should not include the platform prerender content inside #root.
  // If JS fails to load (e.g. file://), users should not see Nordic Builder marketing text.
  try {
    const raw = await fs.readFile(indexHtmlPath, 'utf8')
    const replaced = tryReplaceRootDivContent(raw, '')
    if (replaced.replaced && replaced.html !== raw) {
      await fs.writeFile(indexHtmlPath, replaced.html, 'utf8')
    }
  } catch {
    // ignore
  }

  return true
}

const projectArg = getArgValue('project', 'p')
const projectPath = projectArg ? path.resolve(process.cwd(), projectArg) : null
const isStatic = hasFlag('static', 's')
const siteUrl = getArgValue('site-url')
const outArg = getArgValue('out', 'o')
const auditFlag = hasFlag('audit')
const auditStrict = hasFlag('audit-strict')
const auditMode = (getArgValue('audit-mode') || 'portable').trim() || 'portable'
if (outArg) outZip = path.resolve(process.cwd(), outArg)
let sourceDirForZip = distDir

if (projectPath) {
  if (!(await fs.pathExists(projectPath))) {
    console.error(`❌ Файл проекта не найден: ${projectPath}`)
    process.exit(1)
  }

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'nordic-export-'))
  const tmpDist = path.join(tmpDir, 'dist')
  await fs.copy(distDir, tmpDist)
  await maybeCopySelfHostedFonts({ distDirPath: tmpDist })
  if (isStatic) {
    const did = await generateStaticSite({ distDirPath: tmpDist, projectPath, siteUrl })
    if (did) console.log('🧱 Сгенерировал статический сайт из проекта:', projectPath)
  } else {
    await injectHeadFromProject({ distDirPath: tmpDist, projectPath })
    console.log('🧠 Инжектнул SEO/аналитику из проекта:', projectPath)

    // Non-static export: keep only the app shell; do not ship platform/public routes.
    await removeNonProjectHtmlRoutes({ distDirPath: tmpDist, allowedHtmlRelPaths: ['index.html'] })
  }

  // Put the project template into the root of the exported ZIP so it can be re-imported for edits.
  try {
    const rawProject = await fs.readFile(projectPath, 'utf8')
    // If it's JSON, normalize as pretty JSON. If not, keep raw.
    let outText = rawProject
    try {
      const obj = JSON.parse(rawProject)
      outText = JSON.stringify(obj, null, 2)
    } catch {
      // ignore
    }
    await fs.writeFile(path.join(tmpDist, 'nordic-template.json'), outText, 'utf8')
  } catch {
    // ignore template export errors
  }

  await pruneUnusedDistAssets({ distDirPath: tmpDist })

  sourceDirForZip = tmpDist
} else {
  console.log('ℹ️ Экспортирую просто dist/. Чтобы инжектить SEO/аналитику, передайте проект:')
  console.log('   npm run export:site -- --project path/to/project.nordic')
  console.log('   (SEO-экспорт) npm run export:site -- --project path/to/project.nordic --static --site-url https://example.com')

  // Still make the ZIP portable for file:// preview.
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'nordic-export-'))
  const tmpDist = path.join(tmpDir, 'dist')
  await fs.copy(distDir, tmpDist)
  await maybeCopySelfHostedFonts({ distDirPath: tmpDist })
  await pruneUnusedDistAssets({ distDirPath: tmpDist })
  await makeDistPortable({ distDirPath: tmpDist })
  sourceDirForZip = tmpDist
}

console.log('📦 Создаю архив:', outZip)
const output = fs.createWriteStream(outZip)
const archive = archiver('zip', { zlib: { level: 9 } })

const done = new Promise((resolve, reject) => {
  output.on('close', resolve)
  output.on('error', reject)
  archive.on('warning', (err) => { if (err.code !== 'ENOENT') reject(err) })
  archive.on('error', reject)
})

archive.pipe(output)
archive.directory(sourceDirForZip, false)
await archive.finalize()
await done

console.log(`✅ Готово: ${(archive.pointer() / 1024 / 1024).toFixed(2)} MB, файл: ${outZip}`)

if (auditFlag) {
  const res = await auditExport({ inputPath: outZip, mode: auditMode === 'any' ? 'any' : 'portable', strict: auditStrict })
  if (!res.ok) process.exit(1)
}
