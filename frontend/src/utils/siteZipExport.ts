import JSZip from 'jszip'
import { listAssets, getAssetBlob } from '@utils/assetDb'
import { guessExt } from '@utils/assetRef'
import type { Project } from '@/types'
import { useAssetStore } from '@store/assetStore'
import { buildOverlaysExportHtml } from '@/overlays/export'
import { siteRuntimeJs as siteRuntimeJsRuntime } from '@/runtime/siteRuntime'
import { sanitizeProjectForSerialization } from '@/utils/projectSerialization'
import { derivePageTitle, stripCrossorigin, stripHtmlToText, stripScripts } from '@/utils/exportHtml'
import { isLikelyPublicFilePath, relPrefix, rewriteRootUrlsToRelative, sanitizeDir, stripQueryAndHash } from '@/utils/exportPaths'
import { optimizeImageFile } from '@utils/optimizeImage'
import { normalizeVerificationCode } from '@utils/seoAssistant'
import { buildTokenCssVars, resolveTokensFromGlobalDesign } from '@utils/designTokens'
import { parseAssetRef } from '@utils/assetRef'
import { getBundledDirForFamily, listBundledFontFamilies } from '@/generated/fontManifest'

const OFFLINE_ONLY_BUILD = import.meta.env.VITE_OFFLINE_ONLY === '1'

export type SiteZipExportProgress = {
  step:
    | 'prepare'
    | 'preload-assets'
    | 'read-template'
    | 'copy-dist-assets'
    | 'copy-public-assets'
    | 'copy-project-assets'
    | 'render-pages'
    | 'write-seo-files'
    | 'zip'
    | 'done'
  percent: number
  message?: string
  details?: { current?: number; total?: number }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

function escapeHtml(s: unknown) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function setOrReplaceAttr(tag: string, attr: string, value: string) {
  const rx = new RegExp(`\\b${attr}\\s*=\\s*(["'])([\\s\\S]*?)\\1`, 'i')
  if (rx.test(tag)) return tag.replace(rx, `${attr}="${value}"`)
  // insert right after <img
  return tag.replace(/^<img\b/i, `<img ${attr}="${value}"`)
}

function ensureAttr(tag: string, attr: string, value: string) {
  const rx = new RegExp(`\\b${attr}\\s*=`, 'i')
  if (rx.test(tag)) return tag
  return tag.replace(/^<img\b/i, `<img ${attr}="${value}"`)
}

function setOrRemoveAttrOnHtmlTag(templateHtml: string, attr: string, value: string) {
  const v = String(value || '').trim()
  const rxTag = /<html\b[^>]*>/i
  if (!rxTag.test(templateHtml)) return templateHtml

  const rxAttr = new RegExp(`\\b${attr}\\s*=\\s*(["'])([\\s\\S]*?)\\1`, 'i')
  if (v) {
    const safe = escapeHtml(v)
    return String(templateHtml).replace(rxTag, (tag) => {
      if (rxAttr.test(tag)) return tag.replace(rxAttr, `${attr}="${safe}"`)
      return tag.replace(/<html\b/i, `<html ${attr}="${safe}"`)
    })
  }

  // remove attr if present
  return String(templateHtml).replace(rxTag, (tag) => {
    if (!rxAttr.test(tag)) return tag
    return tag.replace(new RegExp(`\\s+${attr}\\s*=\\s*(["'])([\\s\\S]*?)\\1`, 'i'), '')
  })
}

function extToMime(ext: string): string {
  const e = String(ext || '').toLowerCase()
  if (e === 'jpg' || e === 'jpeg') return 'image/jpeg'
  if (e === 'png') return 'image/png'
  if (e === 'webp') return 'image/webp'
  if (e === 'avif') return 'image/avif'
  return 'application/octet-stream'
}

function isRasterImageMime(mime: string) {
  const m = String(mime || '').toLowerCase()
  if (!m.startsWith('image/')) return false
  return m !== 'image/svg+xml' && m !== 'image/gif'
}

function isRasterImagePath(path: string) {
  const p = String(path || '').toLowerCase()
  return /\.(jpe?g|png|webp|avif)$/i.test(p)
}

async function supportsCanvasMime(mime: string): Promise<boolean> {
  try {
    const canvas: HTMLCanvasElement | OffscreenCanvas =
      typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(2, 2)
        : Object.assign(document.createElement('canvas'), { width: 2, height: 2 })

    const ctx = (canvas as any).getContext('2d') as CanvasRenderingContext2D | null
    if (!ctx) return false
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, 2, 2)

    const blob = await (async () => {
      if ('convertToBlob' in canvas && typeof (canvas as OffscreenCanvas).convertToBlob === 'function') {
        return await (canvas as OffscreenCanvas).convertToBlob({ type: mime, quality: 0.8 } as any)
      }
      const c = canvas as HTMLCanvasElement
      if (typeof c.toBlob !== 'function') return null
      return await new Promise<Blob | null>((resolve) => {
        try {
          c.toBlob((b) => resolve(b), mime, 0.8)
        } catch {
          resolve(null)
        }
      })
    })()

    if (!blob) return false
    return String(blob.type || '').toLowerCase() === String(mime || '').toLowerCase()
  } catch {
    return false
  }
}

type ResponsiveVariant = { w: number; zipPath: string }
type ResponsiveEntry = { width: number; height: number; webp: ResponsiveVariant[]; avif: ResponsiveVariant[] }

function buildSrcset(prefix: string, items: ResponsiveVariant[]) {
  return items
    .slice()
    .sort((a, b) => a.w - b.w)
    .map((v) => `${escapeHtml(prefix + v.zipPath)} ${v.w}w`)
    .join(', ')
}

function resolveZipPathFromHtmlSrc(src: string, pageDir: string): string {
  try {
    const base = `https://nb.local/${String(pageDir || '').replace(/^\/+/, '').replace(/\/+$/g, '')}/`
    const u = new URL(String(src || ''), base)
    return String(u.pathname || '').replace(/^\//, '')
  } catch {
    return String(src || '').replace(/^\.?\//, '').replace(/^\//, '')
  }
}

function addDimensionsIfMissing(tag: string, w: number, h: number) {
  let next = tag
  if (!/\bwidth\s*=\s*(["'])/i.test(next)) next = setOrReplaceAttr(next, 'width', String(Math.max(1, Math.round(w))))
  if (!/\bheight\s*=\s*(["'])/i.test(next)) next = setOrReplaceAttr(next, 'height', String(Math.max(1, Math.round(h))))
  return next
}

function upgradeImgsToResponsivePictures(html: string, pageDir: string, manifest: Map<string, ResponsiveEntry>) {
  const prefix = relPrefix(pageDir)
  return String(html).replace(/<img\b[^>]*>/gi, (tag) => {
    const srcMatch = tag.match(/\bsrc\s*=\s*(["'])([^"']+)\1/i)
    const src = srcMatch ? String(srcMatch[2] || '').trim() : ''
    if (!src || /^data:/i.test(src)) return tag

    const zipPath = resolveZipPathFromHtmlSrc(src, pageDir)
    const entry = manifest.get(zipPath)
    if (!entry) return tag

    let img = tag
    if (!/\bsizes\s*=\s*(["'])/i.test(img)) img = setOrReplaceAttr(img, 'sizes', '100vw')
    img = addDimensionsIfMissing(img, entry.width, entry.height)

    const sizesMatch = img.match(/\bsizes\s*=\s*(["'])([^"']+)\1/i)
    const sizes = sizesMatch ? String(sizesMatch[2] || '').trim() : '100vw'

    const avifSet = entry.avif.length ? buildSrcset(prefix, entry.avif) : ''
    const webpSet = entry.webp.length ? buildSrcset(prefix, entry.webp) : ''

    const parts: string[] = []
    if (avifSet) parts.push(`<source type="image/avif" srcset="${avifSet}" sizes="${escapeHtml(sizes)}">`)
    if (webpSet) parts.push(`<source type="image/webp" srcset="${webpSet}" sizes="${escapeHtml(sizes)}">`)

    if (!parts.length) return tag
    return `<picture>\n${parts.join('\n')}\n${img}\n</picture>`
  })
}

async function createResponsiveEntry(opts: {
  zip: JSZip
  blob: Blob
  fileName: string
  targetMaxSides: number[]
  qualityWebp?: number
  qualityAvif?: number
  avifSupported: boolean
}): Promise<ResponsiveEntry | null> {
  const { zip, blob, fileName, targetMaxSides, avifSupported } = opts
  if (!blob || !isRasterImageMime(blob.type) || !isRasterImagePath(fileName)) return null

  // Decode once to capture intrinsic dimensions (for width/height attrs)
  let bmp: ImageBitmap | null = null
  try {
    if (typeof createImageBitmap === 'function') bmp = await createImageBitmap(blob)
  } catch {
    bmp = null
  }
  const srcW = Math.max(1, bmp?.width || 0)
  const srcH = Math.max(1, bmp?.height || 0)
  try {
    bmp?.close?.()
  } catch {
    // ignore
  }

  const out: ResponsiveEntry = { width: srcW || 1, height: srcH || 1, webp: [], avif: [] }
  const base = String(fileName || '').replace(/\.[^.]+$/, '')

  for (const maxSide of targetMaxSides) {
    if (!Number.isFinite(maxSide) || maxSide <= 0) continue
    if (srcW && srcH && Math.max(srcW, srcH) <= maxSide) continue

    // WEBP
    try {
      const f = new File([blob], fileName, { type: blob.type || 'image/jpeg' })
      const webp = await optimizeImageFile(f, {
        mime: 'image/webp',
        quality: typeof opts.qualityWebp === 'number' ? opts.qualityWebp : 0.82,
        maxSide,
        keepPng: false,
      })
      if (webp && webp.type === 'image/webp') {
        const zipPath = `assets/img/${base}-ms${maxSide}.webp`
        zip.file(zipPath, webp)
        out.webp.push({ w: maxSide, zipPath })
      }
    } catch {
      // ignore
    }

    // AVIF
    if (avifSupported) {
      try {
        const f = new File([blob], fileName, { type: blob.type || 'image/jpeg' })
        const avif = await optimizeImageFile(f, {
          mime: 'image/avif',
          quality: typeof opts.qualityAvif === 'number' ? opts.qualityAvif : 0.58,
          maxSide,
          keepPng: false,
        })
        if (avif && avif.type === 'image/avif') {
          const zipPath = `assets/img/${base}-ms${maxSide}.avif`
          zip.file(zipPath, avif)
          out.avif.push({ w: maxSide, zipPath })
        }
      } catch {
        // ignore
      }
    }
  }

  if (!out.webp.length && !out.avif.length) return null
  return out
}

function optimizeImagesInExportHtml(html: string): { html: string; firstSrc: string } {
  let firstSrc = ''
  let firstSeen = false

  const out = String(html).replace(/<img\b[^>]*>/gi, (tag) => {
    const srcMatch = tag.match(/\bsrc\s*=\s*(["'])([^"']+)\1/i)
    const src = srcMatch ? String(srcMatch[2] || '').trim() : ''

    let next = tag
    next = ensureAttr(next, 'decoding', 'async')

    if (!firstSeen) {
      firstSeen = true
      if (src && !/^data:/i.test(src)) firstSrc = src
      next = setOrReplaceAttr(next, 'loading', 'eager')
      next = ensureAttr(next, 'fetchpriority', 'high')
    } else {
      next = ensureAttr(next, 'loading', 'lazy')
      next = ensureAttr(next, 'fetchpriority', 'low')
    }

    return next
  })

  return { html: out, firstSrc }
}

function optimizeIframesInExportHtml(html: string) {
  return String(html).replace(/<iframe\b[^>]*>/gi, (tag) => {
    let next = tag
    next = ensureAttr(next, 'loading', 'lazy')
    return next
  })
}

function injectImagePreloadToHead(html: string, href: string) {
  const h = String(href || '').trim()
  if (!h || /^data:/i.test(h)) return html
  // Не добавляем preload для внешних URL: это создаёт зависимость от внешнего хоста
  // и часто даёт предупреждения в консоли при импорте/просмотре.
  if (/^(https?:)?\/\//i.test(h)) return html
  if (/^nb-asset:\/\//i.test(h)) return html

  const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const marker = `rel="preload"`
  const already = new RegExp(`<link\\b[^>]*${marker}[^>]*\\bhref=["']${escapeRegExp(h)}["'][^>]*>`, 'i')
  if (already.test(html)) return html

  // If the first <img> is wrapped in <picture>, prefer preloading its best srcset (AVIF/WebP)
  try {
    const rxPicture = new RegExp(
      `<picture\\b[^>]*>[\\s\\S]*?<img\\b[^>]*\\bsrc\\s*=\\s*(["'])${escapeRegExp(h)}\\1[\\s\\S]*?<\\/picture>` ,
      'i'
    )
    const picMatch = String(html).match(rxPicture)
    const picHtml = picMatch ? picMatch[0] : ''
    if (picHtml) {
      const pickSource = (mime: string) => {
        const rx = new RegExp(
          `<source\\b[^>]*\\btype\\s*=\\s*(["'])${escapeRegExp(mime)}\\1[^>]*>`,
          'i'
        )
        const m = picHtml.match(rx)
        if (!m) return null
        const tag = m[0]
        const srcset = tag.match(/\\bsrcset\\s*=\\s*(["'])([^"']+)\\1/i)?.[2]?.trim() || ''
        const sizes = tag.match(/\\bsizes\\s*=\\s*(["'])([^"']+)\\1/i)?.[2]?.trim() || ''
        return { mime, srcset, sizes }
      }

      const best = pickSource('image/avif') || pickSource('image/webp')
      if (best && best.srcset) {
        // sizes fallback: try <img sizes>, else 100vw
        const imgSizes = picHtml.match(/<img\\b[^>]*\\bsizes\\s*=\\s*(["'])([^"']+)\\1/i)?.[2]?.trim() || ''
        const sizes = best.sizes || imgSizes || '100vw'
        const link = `<link rel="preload" as="image" href="${escapeHtml(h)}" imagesrcset="${escapeHtml(best.srcset)}" imagesizes="${escapeHtml(
          sizes
        )}" type="${escapeHtml(best.mime)}" />`
        return appendToHead(html, link)
      }
    }
  } catch {
    // ignore and fallback to simple preload
  }

  return appendToHead(html, `<link rel="preload" as="image" href="${escapeHtml(h)}" />`)
}

function injectStylesheetPreloadsToHead(html: string) {
  const tags = String(html).match(/<link\b[^>]*>/gi) || []
  const hrefs: string[] = []
  for (const t of tags) {
    if (!/\brel\s*=\s*(["'])stylesheet\1/i.test(t)) continue
    const href = t.match(/\bhref\s*=\s*(["'])([^"']+)\1/i)?.[2]?.trim() || ''
    if (!href) continue
    if (/^(https?:)?\/\//i.test(href) || /^data:/i.test(href)) continue
    hrefs.push(href)
  }

  const unique = [...new Set(hrefs)]
  if (!unique.length) return html

  const preloads: string[] = []
  for (const href of unique) {
    const esc = href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const already = new RegExp(`<link\b[^>]*\brel=["']preload["'][^>]*\bas=["']style["'][^>]*\bhref=["']${esc}["'][^>]*>`, 'i')
    if (already.test(html)) continue
    preloads.push(`<link rel="preload" as="style" href="${escapeHtml(href)}" />`)
  }

  if (!preloads.length) return html
  return appendToHead(html, preloads.join('\n'))
}

function injectCriticalCssToHead(html: string) {
  if (/\bid="nb-critical-css"/i.test(html)) return html

  // Минимальная критика для первого экрана: убираем дефолтные отступы и гарантируем фон/высоту.
  const css = `html,body{height:100%;}body{margin:0;}*,*::before,*::after{box-sizing:border-box;}img,video{max-width:100%;height:auto;}#root{min-height:100%;}.nb-page{background:var(--nb-site-bg,transparent);min-height:100vh;}`
  return appendToHead(html, `<style id="nb-critical-css">${css}</style>`)
}

async function stripOnlineFontsFromHtml(html: string) {
  // Keep the core export bundle free from online-fonts implementation.
  if (!__NB_ENABLE_GOOGLE_FONTS__) return String(html || '')
  const mod = await import('@utils/onlineFontsZip')
  return mod.stripOnlineFontsFromHtml(html)
}

function normalizeFontFamilyCssValue(raw: unknown, fallback: string): string {
  const v = String(raw ?? '').trim()
  if (!v) return fallback

  // Если уже похоже на готовую font-family строку (список/var/кавычки) — используем как есть.
  if (v.includes(',') || v.startsWith('var(') || v.startsWith('"') || v.startsWith("'")) {
    return v
  }

  return `'${v}', sans-serif`
}

function extractFirstFontFamilyName(raw: unknown): string | null {
  const v = String(raw ?? '').trim()
  if (!v) return null
  if (v.startsWith('var(')) return null

  const first = v.split(',')[0]?.trim() ?? ''
  const unquoted = first.replace(/^['"]+|['"]+$/g, '').trim()
  return unquoted || null
}

const OFFLINE_BUNDLED_FONTS = new Set(listBundledFontFamilies().map((s: string) => String(s || '').trim()).filter(Boolean))

function isBundledFontName(raw: string) {
  const s = String(raw || '').trim()
  return OFFLINE_BUNDLED_FONTS.has(s)
}

export type SiteZipFontMode = 'offline-only' | 'offline+online'

export type SiteZipFontsPreflight = {
  mode: SiteZipFontMode
  roles: Array<{
    role: 'heading' | 'subheading' | 'buttons'
    label: string
    raw: string
    familyName: string
    status: 'bundled' | 'online' | 'custom-or-unknown' | 'empty'
  }>
  onlineFontsNeeded: string[]
  bundledFonts: string[]
}

export function getSiteZipFontsPreflight(project: Project, mode: SiteZipFontMode): SiteZipFontsPreflight {
  const gd: any = (project as any)?.globalDesign
  const resolvedTokens = resolveTokensFromGlobalDesign(gd as any)

  const explicitHeadingRaw = String(gd?.tokens?.typography?.fontHeading || '').trim()
  const explicitBaseRaw = String(gd?.tokens?.typography?.fontBase || '').trim()

  const effectiveHeadingRaw = explicitHeadingRaw || String(resolvedTokens.typography.fontHeading || '').trim()
  const effectiveBaseRaw = explicitBaseRaw || String(resolvedTokens.typography.fontBase || '').trim()

  const items: SiteZipFontsPreflight['roles'] = [
    {
      role: 'heading',
      label: 'Заголовки',
      raw: effectiveHeadingRaw,
      familyName: extractFirstFontFamilyName(effectiveHeadingRaw) || '',
      status: 'empty',
    },
    {
      role: 'subheading',
      label: 'Подзаголовки',
      raw: effectiveBaseRaw,
      familyName: extractFirstFontFamilyName(effectiveBaseRaw) || '',
      status: 'empty',
    },
    {
      role: 'buttons',
      label: 'Кнопки',
      raw: effectiveBaseRaw,
      familyName: extractFirstFontFamilyName(effectiveBaseRaw) || '',
      status: 'empty',
    },
  ]

  for (const it of items) {
    const isExplicit = it.role === 'heading' ? !!explicitHeadingRaw : !!explicitBaseRaw

    // Если шрифт не задан явно (tokens), показываем effective значение, но бейдж оставляем "по умолч.".
    if (!isExplicit) {
      it.status = 'empty'
      continue
    }

    const rawTrim = String(it.raw || '').trim()
    if (!rawTrim) {
      it.status = 'empty'
      continue
    }

    if (!it.familyName) {
      it.status = 'custom-or-unknown'
      continue
    }

    if (isBundledFontName(it.familyName)) {
      it.status = 'bundled'
      continue
    }

    it.status = mode === 'offline-only' ? 'custom-or-unknown' : 'online'
  }

  const onlineFontsNeeded = mode === 'offline-only' ? [] : collectOnlineFontsFromGlobalDesign(project)
  const bundledFonts = items
    .filter((r) => r.status === 'bundled' && r.familyName)
    .map((r) => r.familyName)

  return {
    mode,
    roles: items,
    onlineFontsNeeded,
    bundledFonts: [...new Set(bundledFonts)].sort(),
  }
}

function cssEscapeValue(v: string) {
  // Minimal escape for CSS custom property values.
  return String(v).replace(/\*\//g, '*\\/').replace(/[\r\n]+/g, ' ')
}

function appendToHead(templateHtml: string, extraHead: string) {
  const add = String(extraHead || '').trim()
  if (!add) return templateHtml
  return String(templateHtml).replace(/<head>([\s\S]*?)<\/head>/i, (_m, inner) => {
    const base = String(inner || '').trim()
    const combined = [base, add].filter(Boolean).join('\n')
    return `<head>\n${combined}\n</head>`
  })
}

function buildGlobalDesignHeadSnippet(project: Project) {
  const gd: any = (project as any)?.globalDesign
  if (!gd) return { head: '', body: '' }

  const effects: any = gd.effects || {}
  const site: any = gd.site || {}

  const cssVars: Array<[string, string]> = []

  const resolvedTokens = resolveTokensFromGlobalDesign(gd as any)
  for (const [key, value] of buildTokenCssVars(resolvedTokens)) {
    if (!String(value || '').trim()) continue
    cssVars.push([key, value])
  }

  function hexToRgbaCss(hex: unknown, opacityPct: unknown): string {
    const h0 = String(hex || '').trim()
    if (!h0) return ''
    const pct = typeof opacityPct === 'number' ? opacityPct : opacityPct != null ? Number(opacityPct) : 100
    const a = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 100)) / 100
    let h = h0
    if (h[0] === '#') h = h.slice(1)
    if (h.length === 3) h = `${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return ''
    const r = parseInt(h.slice(0, 2), 16)
    const g = parseInt(h.slice(2, 4), 16)
    const b = parseInt(h.slice(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, ${a})`
  }

  function hexToRgbaCssOpaque(hex: unknown): string {
    return hexToRgbaCss(hex, 100)
  }

  // Site background (applies via .nb-page)
  const bgMode = String(site.backgroundMode || 'legacy')
  const bgColorRaw = String(site.backgroundColor || '').trim()
  if (bgMode === 'white') {
    cssVars.push(['--nb-site-bg', '#FFFFFF'])
  } else if (bgMode === 'custom' && bgColorRaw) {
    cssVars.push(['--nb-site-bg', bgColorRaw])
  }

  // Compatibility vars used by older blocks/export CSS
  const tokenRadiusMap: Record<string, number> = {
    none: 0,
    sm: resolvedTokens.radii.sm,
    md: resolvedTokens.radii.md,
    lg: resolvedTokens.radii.lg,
    xl: resolvedTokens.radii.xl,
    full: resolvedTokens.radii.full,
  }
  const tokenButtonRadiusKey = String(resolvedTokens.components?.button?.radius || 'md')
  const tokenButtonRadius = tokenRadiusMap[tokenButtonRadiusKey] ?? resolvedTokens.radii.md
  const cardCfgRaw: any = (resolvedTokens as any)?.components?.card
  const hasCardCfg = !!cardCfgRaw && typeof cardCfgRaw === 'object' && Object.keys(cardCfgRaw).length > 0

  const cardRadiusPreset = String(cardCfgRaw?.radius || 'large') as 'none' | 'small' | 'medium' | 'large' | 'full'
  const presetRadiusMap: Record<string, number> = { none: 0, small: 8, medium: 12, large: 16, full: 9999 }
  const surfaceRadius = hasCardCfg ? (presetRadiusMap[cardRadiusPreset] ?? 16) : resolvedTokens.radii.lg

  const mediaRadiusPreset = String(cardCfgRaw?.mediaRadius || '')
  const mediaRadius = hasCardCfg && mediaRadiusPreset ? (presetRadiusMap[mediaRadiusPreset] ?? surfaceRadius) : surfaceRadius

  const borderWidthPx = Math.round(
    Math.max(0, Math.min(6, Number.isFinite(Number(cardCfgRaw?.borderWidthPx)) ? Number(cardCfgRaw?.borderWidthPx) : 1))
  )
  const shadowStrength = Math.max(0, Math.min(2, Number.isFinite(Number(cardCfgRaw?.shadowStrength)) ? Number(cardCfgRaw?.shadowStrength) : 1))
  const shadowAlpha = Math.max(0, Math.min(2, Number.isFinite(Number(cardCfgRaw?.shadowAlpha)) ? Number(cardCfgRaw?.shadowAlpha) : shadowStrength))
  const cardBgModeRaw = String(cardCfgRaw?.backgroundMode || 'custom')
  const cardBgMode = cardBgModeRaw === 'auto' ? 'auto' : cardBgModeRaw === 'glass' ? 'glass' : 'custom'
  const opacityPct = Math.round(
    Math.max(0, Math.min(100, Number.isFinite(Number(cardCfgRaw?.backgroundOpacityPct)) ? Number(cardCfgRaw?.backgroundOpacityPct) : 100))
  )
  const bgColor = String(cardCfgRaw?.backgroundColor || '').trim() || resolvedTokens.colors.surface
  const shadowColorRaw = String(cardCfgRaw?.shadowColor || '').trim() || '#0F172A'
  const shadowColorCss = hexToRgbaCssOpaque(shadowColorRaw) || 'rgba(15, 23, 42, 1)'

  cssVars.push(['--heading-font', normalizeFontFamilyCssValue(resolvedTokens.typography.fontHeading, "'Inter', sans-serif")])
  cssVars.push(['--subheading-font', normalizeFontFamilyCssValue(resolvedTokens.typography.fontBase, "'Inter', sans-serif")])
  if (typeof resolvedTokens.typography.weightHeading === 'number') cssVars.push(['--heading-weight', String(resolvedTokens.typography.weightHeading)])
  if (typeof resolvedTokens.typography.weightBase === 'number') cssVars.push(['--subheading-weight', String(resolvedTokens.typography.weightBase)])

  cssVars.push(['--heading-line-height', String(resolvedTokens.typography.lineHeight)])
  cssVars.push(['--text-line-height', String(resolvedTokens.typography.lineHeight)])
  cssVars.push(['--mobile-heading-scale', '0.8'])
  cssVars.push(['--mobile-subheading-scale', '0.9'])

  cssVars.push(['--button-radius', `${tokenButtonRadius}px`])
  cssVars.push(['--button-color', resolvedTokens.colors.primary])
  cssVars.push(['--button-hover-color', resolvedTokens.colors.accent])
  cssVars.push(['--button-text-color', resolvedTokens.colors.background])
  cssVars.push(['--button-text-font', normalizeFontFamilyCssValue(resolvedTokens.typography.fontBase, "'Inter', sans-serif")])
  cssVars.push(['--mobile-button-scale', '1'])
  cssVars.push(['--button-size-scale', '1'])
  cssVars.push(['--mobile-card-scale', '1'])

  cssVars.push(['--surface-radius', `${surfaceRadius}px`])
  cssVars.push(['--media-radius', `${mediaRadius}px`])
  cssVars.push(['--nb-radius-card', 'var(--surface-radius)'])
  cssVars.push(['--nb-radius-media', 'var(--media-radius)'])
  cssVars.push(['--nb-border-width', `${borderWidthPx}px`])
  cssVars.push(['--nb-border-color', resolvedTokens.colors.border])
  cssVars.push(['--nb-shadow-scale', String(shadowStrength)])
  cssVars.push(['--nb-shadow-alpha', String(shadowAlpha)])
  cssVars.push(['--nb-shadow-color', shadowColorCss])

  const effectiveOpacityPct = cardBgMode === 'glass' ? Math.min(opacityPct, 70) : opacityPct

  cssVars.push(['--card-color', bgColor])
  cssVars.push(['--card-opacity', String(effectiveOpacityPct / 100)])
  const rgba = hexToRgbaCss(bgColor, effectiveOpacityPct)
  if (rgba) cssVars.push(['--card-color-rgba', rgba])

  cssVars.push(['--button-bg', 'var(--button-color)'])
  cssVars.push(['--btn-bg', 'var(--button-color)'])
  cssVars.push(['--btn-hover-bg', 'var(--button-hover-color)'])

  cssVars.push(['--section-padding', `${resolvedTokens.spacing.section}px`])
  cssVars.push(['--block-gap', `${resolvedTokens.spacing.md}px`])

  // Effects
  const speedMap = { slow: '0.5s', normal: '0.3s', fast: '0.15s' }
  const speedKey = String((effects as any).animationSpeed || 'normal') as keyof typeof speedMap
  cssVars.push(['--animation-speed', speedMap[speedKey] || '0.3s'])

  const distPx = typeof (effects as any).revealDistancePx === 'number' ? (effects as any).revealDistancePx : undefined
  if (distPx != null) {
    const d = Math.max(0, Math.min(60, Math.round(Number(distPx) || 0)))
    cssVars.push(['--nb-reveal-distance', `${d}px`])
  }

  const durationMs = typeof (effects as any).revealDurationMs === 'number' ? (effects as any).revealDurationMs : undefined
  if (durationMs != null) {
    const d = Math.max(200, Math.min(2000, Math.round(Number(durationMs) || 700)))
    cssVars.push(['--nb-reveal-duration', `${d}ms`])
  }

  const staggerMs = typeof (effects as any).revealStaggerMs === 'number' ? (effects as any).revealStaggerMs : undefined
  if (staggerMs != null) {
    const s = Math.max(0, Math.min(300, Math.round(Number(staggerMs) || 0)))
    cssVars.push(['--nb-reveal-stagger', `${s}ms`])
  }

  const easing = String((effects as any).revealEasing || '').trim()
  if (easing) cssVars.push(['--nb-reveal-easing', easing])

  const desktopOnly = (effects as any).revealDesktopOnly === true
  cssVars.push(['--nb-reveal-desktop-only', desktopOnly ? '1' : '0'])

  if ((effects as any).enableShadows === false) {
    cssVars.push(['--nb-shadow-scale', '0'])
    cssVars.push(['--nb-shadow-alpha', '0'])
  }

  const css = `:root{${cssVars
    .filter(([, v]) => String(v || '').trim())
    .map(([k, v]) => `${k}:${cssEscapeValue(v)};`)
    .join('')}}`

  const head = `<style id="nb-global-design">${css}</style>`

  const revealOnScroll = (effects as any).revealOnScroll === true
  const revealStyle = String((effects as any).revealStyle || 'fade-up')
  const revealEnabled = revealOnScroll && revealStyle !== 'none'
  const revealDesktopOnly = (effects as any).revealDesktopOnly === true

  const surfaceMotionEnabled = (effects as any).enableSurfaceTransitions !== false

  const buttonAnimationRaw = String((effects as any)?.buttonAnimation ?? '').trim()
  const allowedButtonAnimations = new Set([
    'hvr-grow',
    'hvr-shrink',
    'hvr-pulse',
    'hvr-pulse-grow',
    'hvr-bounce-in',
    'hvr-float',
    'hvr-sink',
    'hvr-bob',
    'hvr-wobble-horizontal',
  ])
  const buttonAnimation =
    buttonAnimationRaw && buttonAnimationRaw !== 'none' && allowedButtonAnimations.has(buttonAnimationRaw) ? buttonAnimationRaw : ''

  const body = `<script>(function(){try{var d=document.documentElement;${
    buttonAnimation
      ? `d.setAttribute('data-button-animation',${JSON.stringify(buttonAnimation)});`
      : "d.removeAttribute('data-button-animation');"
  }${
    cardBgMode === 'auto'
      ? "d.setAttribute('data-nb-card-bg','auto');"
      : cardBgMode === 'glass'
        ? "d.setAttribute('data-nb-card-bg','glass');"
        : "d.removeAttribute('data-nb-card-bg');"
  }${
    surfaceMotionEnabled ? "d.setAttribute('data-nb-surface-motion','1');" : "d.removeAttribute('data-nb-surface-motion');"
  }${
    revealEnabled ? "d.setAttribute('data-nb-reveal-enabled','1');" : "d.removeAttribute('data-nb-reveal-enabled');"
  }${
    revealDesktopOnly ? "d.setAttribute('data-nb-reveal-desktop-only','1');" : "d.removeAttribute('data-nb-reveal-desktop-only');"
  }}catch(e){}})();</script>`
  return { head, body }
}

type CustomFontExportEntry = {
  name: string
  assetRef: string
  weight?: number
  style?: string
  display?: string
}

function collectCustomFontsFromGlobalDesign(project: Project): CustomFontExportEntry[] {
  const gd: any = (project as any)?.globalDesign
  if (!gd) return []
  const fonts = Array.isArray(gd.fonts) ? gd.fonts : []
  const mapped: CustomFontExportEntry[] = fonts.map((f: any) => ({
    name: String(f?.name || '').trim(),
    assetRef: String(f?.assetRef || '').trim(),
    weight: typeof f?.weight === 'number' ? f.weight : undefined,
    style: String(f?.style || '').trim(),
    display: String(f?.display || '').trim(),
  }))
  return mapped.filter((f) => f.name && f.assetRef)
}

function guessFontFormatFromFileName(name: string) {
  const n = String(name || '').toLowerCase()
  if (n.endsWith('.woff2')) return 'woff2'
  if (n.endsWith('.woff')) return 'woff'
  if (n.endsWith('.ttf')) return 'truetype'
  if (n.endsWith('.otf')) return 'opentype'
  return ''
}

function escapeCssString(value: string) {
  return String(value || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

function buildCustomFontsCssForExport(project: Project, assetFileById: Record<string, string>, prefix: string) {
  const fonts = collectCustomFontsFromGlobalDesign(project)
  if (!fonts.length) return ''
  const parts: string[] = []
  for (const font of fonts) {
    const id = parseAssetRef(font.assetRef)
    if (!id) continue
    const fileName = assetFileById[id]
    if (!fileName) continue
    const format = guessFontFormatFromFileName(fileName)
    const src = `${prefix}assets/nb/${fileName}`
    const weight = typeof font.weight === 'number' ? font.weight : 400
    const style = font.style === 'italic' ? 'italic' : 'normal'
    const display = font.display || 'swap'
    parts.push(
      `@font-face{font-family:"${escapeCssString(font.name)}";src:url("${escapeCssString(src)}")${format ? ` format("${format}")` : ''};font-weight:${weight};font-style:${style};font-display:${display};}`
    )
  }
  return parts.join('')
}

function collectOnlineFontsFromGlobalDesign(project: Project) {
  const gd: any = (project as any)?.globalDesign
  if (!gd) return [] as string[]
  const customFonts = new Set(collectCustomFontsFromGlobalDesign(project).map((f: CustomFontExportEntry) => f.name))
  const tokens = resolveTokensFromGlobalDesign(gd as any)

  const fontsToLoad: string[] = []
  const tokenHeadingName = extractFirstFontFamilyName(tokens.typography.fontHeading)
  const tokenBaseName = extractFirstFontFamilyName(tokens.typography.fontBase)
  if (tokenHeadingName && !fontsToLoad.includes(tokenHeadingName)) fontsToLoad.push(tokenHeadingName)
  if (tokenBaseName && !fontsToLoad.includes(tokenBaseName)) fontsToLoad.push(tokenBaseName)

  // We only need online fonts for fonts that are not bundled locally.
  return fontsToLoad.filter((f) => !isBundledFontName(f) && !customFonts.has(f))
}

async function addOnlineFontsToZip(zip: JSZip, fonts: string[]) {
  if (!__NB_ENABLE_GOOGLE_FONTS__) return { cssPath: '' }
  const mod = await import('@utils/onlineFontsZip')
  return await mod.addOnlineFontsToZip(zip, fonts)
}

function inferAllowedFontSubsets(project: Project): Set<string> {
  const lang = String((project as any)?.settings?.language || 'ru').trim().toLowerCase()
  if (lang.startsWith('ru') || lang.startsWith('uk') || lang.startsWith('be') || lang.startsWith('kk')) {
    return new Set(['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext'])
  }
  if (lang.startsWith('en') || lang.startsWith('de') || lang.startsWith('fr') || lang.startsWith('es') || lang.startsWith('it')) {
    return new Set(['latin', 'latin-ext'])
  }
  // safe default
  return new Set(['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'])
}

function detectSubsetFromFontFileName(fileName: string): string | null {
  const n = String(fileName || '').toLowerCase()
  // Keep list in sync with generator naming.
  const known = [
    'cyrillic-ext',
    'latin-ext',
    'greek-ext',
    'cyrillic',
    'latin',
    'greek',
    'vietnamese',
    'symbols',
    'math',
  ]
  for (const subset of known) {
    if (n.includes(`-${subset}-`)) return subset
  }
  return null
}

function parseFontWeightFromFontFaceBlock(block: string): number | null {
  const weightMatch = String(block || '').match(/font-weight\s*:\s*([^;]+);/i)
  if (!weightMatch) return null
  const raw = String(weightMatch[1] || '').trim()
  const n = Number.parseInt(raw, 10)
  return Number.isFinite(n) ? n : null
}

function filterFontFaceCssByWeightsAndSubsets(cssText: string, allowedWeights: Set<number>, allowedSubsets: Set<string>): string {
  const blocks = String(cssText || '').match(/@font-face\s*\{[^}]*\}/g) || []
  const kept: string[] = []
  for (const b of blocks) {
    const w = parseFontWeightFromFontFaceBlock(b)
    if (w == null) continue
    if (!allowedWeights.has(w)) continue

    // Subset filtering based on url('./file') naming.
    // If subset can't be detected, keep to avoid accidental glyph loss.
    const file = String(b.match(/url\(\s*['"]?\.\/([^'")]+)['"]?\s*\)/i)?.[1] || '').trim()
    if (file) {
      const subset = detectSubsetFromFontFileName(file)
      if (subset && !allowedSubsets.has(subset)) continue
    }

    kept.push(b)
  }
  if (!kept.length) return ''
  return [
    '/* eslint-disable */',
    '/* AUTO-GENERATED (filtered) for export. */',
    ...kept,
    '',
  ].join('\n')
}

function collectBundledSelfHostedFontsFromGlobalDesign(project: Project): Map<string, Set<number>> {
  const gd: any = (project as any)?.globalDesign
  if (!gd) return new Map()
  const tokens = resolveTokensFromGlobalDesign(gd as any)

  const headingFamily = extractFirstFontFamilyName(tokens.typography.fontHeading)
  const baseFamily = extractFirstFontFamilyName(tokens.typography.fontBase)
  const headingWeight = typeof tokens.typography.weightHeading === 'number' ? tokens.typography.weightHeading : null
  const baseWeight = typeof tokens.typography.weightBase === 'number' ? tokens.typography.weightBase : null

  const out = new Map<string, Set<number>>()
  const add = (familyName: string | null, weight: number | null) => {
    const fam = String(familyName || '').trim()
    if (!fam) return
    if (!isBundledFontName(fam)) return
    const dir = getBundledDirForFamily(fam)
    if (!dir) return // not a self-hosted family served from /assets/fonts
    if (weight == null || !Number.isFinite(weight)) return

    const set = out.get(fam) || new Set<number>()
    set.add(weight)
    out.set(fam, set)
  }

  add(headingFamily, headingWeight)
  add(baseFamily, baseWeight)
  return out
}

async function addBundledSelfHostedFontsToZip(zip: JSZip, project: Project, report?: (msg: string) => void) {
  const famToWeights = collectBundledSelfHostedFontsFromGlobalDesign(project)
  const cssPaths: string[] = []
  const allowedSubsets = inferAllowedFontSubsets(project)

  for (const [familyName, weights] of famToWeights.entries()) {
    const dir = getBundledDirForFamily(familyName)
    if (!dir) continue

    const cssUrl = `/assets/fonts/${encodeURIComponent(dir)}/__generated.css`
    report?.(`Шрифт: ${familyName}`)

    let cssText = ''
    try {
      cssText = await fetchText(cssUrl)
    } catch {
      continue
    }

    const filteredCss = filterFontFaceCssByWeightsAndSubsets(cssText, weights, allowedSubsets)
    if (!filteredCss) continue

    const zipCssPath = `assets/fonts/${dir}/__generated.css`
    zip.file(zipCssPath, filteredCss)
    cssPaths.push(zipCssPath)

    // Collect referenced font files from url('./...') in CSS.
    const rx = /url\(\s*['"]?\.\/(.+?)['"]?\s*\)/g
    const files = new Set<string>()
    let m: RegExpExecArray | null
    while ((m = rx.exec(filteredCss))) {
      const ref = String(m[1] || '').trim()
      if (!ref) continue
      if (/^(data:|#)/i.test(ref)) continue
      files.add(ref)
    }

    for (const fileName of files) {
      try {
        const fileUrl = `/assets/fonts/${encodeURIComponent(dir)}/${fileName}`
        const buf = await fetchArrayBuffer(fileUrl)
        zip.file(`assets/fonts/${dir}/${fileName}`, buf)
      } catch {
        // ignore individual font file failures
      }
    }
  }

  return { cssPaths }
}

function stripMetaByName(html: string, name: string) {
  const n = String(name || '').replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')
  return String(html).replace(new RegExp(`<meta\\b[^>]*name=["']${n}["'][^>]*>`, 'gi'), '')
}

function stripMetaByProperty(html: string, property: string) {
  const p = String(property || '').replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')
  return String(html).replace(new RegExp(`<meta\\b[^>]*property=["']${p}["'][^>]*>`, 'gi'), '')
}

function stripLinkRel(html: string, rel: string) {
  const r = String(rel || '').replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')
  return String(html).replace(new RegExp(`<link\\b[^>]*rel=["']${r}["'][^>]*>`, 'gi'), '')
}

function metaTag(name: string, content: string) {
  const trimmed = String(content || '').trim()
  if (!trimmed) return ''
  return `<meta name="${escapeHtml(name)}" content="${escapeHtml(trimmed)}">`
}

function metaProp(property: string, content: string) {
  const trimmed = String(content || '').trim()
  if (!trimmed) return ''
  return `<meta property="${escapeHtml(property)}" content="${escapeHtml(trimmed)}">`
}

function linkRel(rel: string, href: string) {
  const trimmed = String(href || '').trim()
  if (!trimmed) return ''
  return `<link rel="${escapeHtml(rel)}" href="${escapeHtml(trimmed)}">`
}

type FaviconExportConfig = {
  text: string
  bgColor: string
  textColor: string
  shape: 'rounded' | 'circle' | 'square'
}

function normalizeFaviconConfig(project: Project): FaviconExportConfig | null {
  const settings: any = (project as any)?.settings || {}
  const fav: any = settings?.favicon || {}
  if (!fav || fav.enabled !== true) return null

  const siteTitle = String(settings.siteTitle || project.projectName || 'N').trim()
  const textRaw = String(fav.text || siteTitle.slice(0, 1) || 'N').trim()
  const text = (textRaw || 'N').slice(0, 2).toUpperCase()

  const bgColor = String(fav.bgColor || '#2C5F2D').trim() || '#2C5F2D'
  const textColor = String(fav.textColor || '#FFFFFF').trim() || '#FFFFFF'
  const shape = String(fav.shape || 'rounded')
  const safeShape: FaviconExportConfig['shape'] = shape === 'circle' || shape === 'square' || shape === 'rounded' ? (shape as any) : 'rounded'

  return { text, bgColor, textColor, shape: safeShape }
}

function buildFaviconSvg(cfg: FaviconExportConfig): string {
  const r = cfg.shape === 'circle' ? 50 : cfg.shape === 'square' ? 0 : 18
  const y = 56
  const fontSize = cfg.text.length > 1 ? 44 : 54
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">\n  <rect width="100" height="100" rx="${r}" ry="${r}" fill="${escapeHtml(cfg.bgColor)}" />\n  <text x="50" y="${y}" text-anchor="middle" dominant-baseline="middle" fill="${escapeHtml(cfg.textColor)}" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="${fontSize}">${escapeHtml(cfg.text)}</text>\n</svg>`
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, Math.min(w, h) / 2))
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

async function renderFaviconPng(cfg: FaviconExportConfig, size: number): Promise<Blob | null> {
  try {
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    if (cfg.shape === 'circle') {
      ctx.beginPath()
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
      ctx.closePath()
      ctx.fillStyle = cfg.bgColor
      ctx.fill()
    } else if (cfg.shape === 'square') {
      ctx.fillStyle = cfg.bgColor
      ctx.fillRect(0, 0, size, size)
    } else {
      ctx.fillStyle = cfg.bgColor
      drawRoundedRect(ctx, 0, 0, size, size, Math.round(size * 0.18))
      ctx.fill()
    }

    const fontSize = Math.round(size * (cfg.text.length > 1 ? 0.46 : 0.56))
    ctx.fillStyle = cfg.textColor
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `800 ${fontSize}px Inter, Arial, sans-serif`
    ctx.fillText(cfg.text, size / 2, size / 2 + Math.round(size * 0.03))

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'))
    return blob
  } catch {
    return null
  }
}

function buildFaviconHeadTags(cfg: FaviconExportConfig): string {
  const theme = escapeHtml(cfg.bgColor)
  return [
    `<link rel="icon" href="/favicon.ico" sizes="any">`,
    `<link rel="icon" type="image/svg+xml" href="/favicon.svg">`,
    `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">`,
    `<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">`,
    `<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">`,
    `<link rel="manifest" href="/site.webmanifest">`,
    `<meta name="theme-color" content="${theme}">`,
  ].join('\n')
}

function buildAnalytics(settings: any, includeAnalytics: boolean) {
  if (!includeAnalytics) return { head: '', body: '' }
  const ya = String(settings?.yandexMetrikaId || '').trim()
  const ga = String(settings?.googleAnalyticsId || '').trim()

  const sanitizeAnalyticsId = (raw: string) => {
    const v = String(raw || '').trim()
    if (!v) return ''
    if (!/^[A-Za-z0-9._-]+$/.test(v)) return ''
    return v
  }
  const gaId = sanitizeAnalyticsId(ga)

  const head: string[] = []
  const body: string[] = []

  if (gaId) {
    // Lazy GA: run after window.load + idle (similar to metrika strategy)
    head.push(
      `<script>(function(){
  var id=${JSON.stringify(gaId)};
  if(!id) return;
  window.__nbGaLoadedIds=window.__nbGaLoadedIds||{};
  if(window.__nbGaLoadedIds[id]) return;
  function load(){
    if(window.__nbGaLoadedIds[id]) return;
    window.__nbGaLoadedIds[id]=true;
    window.dataLayer=window.dataLayer||[];
    function gtag(){dataLayer.push(arguments);} 
    window.gtag=window.gtag||gtag;
    try{ gtag('js', new Date()); gtag('config', id); }catch(e){}
    try{
      for(var j=0;j<document.scripts.length;j++){
        if(document.scripts[j].src && document.scripts[j].src.indexOf('googletagmanager.com/gtag/js')!==-1) return;
      }
    }catch(e){}
    var s=document.createElement('script');
    s.async=true;
    s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);
    document.head.appendChild(s);
  }
  function schedule(){
    if("requestIdleCallback" in window){
      window.requestIdleCallback(function(){load();},{timeout:2000});
    } else {
      setTimeout(load,1);
    }
  }
  if(document.readyState==="complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
})();</script>`
    )
  }

  if (ya) {
    head.push(
      `<script>(function(){
  var id=${escapeHtml(ya)};
  if(!id) return;
  function load(){
    if(window.__nbYaMetrikaLoaded) return;
    window.__nbYaMetrikaLoaded=true;
    (function(m,e,t,r,i,k,a){
      m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
      m[i].l=1*new Date();
      for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}
      k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
    })(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");
    try{ window.ym(id,"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:true}); }catch(e){}
  }
  function schedule(){
    if("requestIdleCallback" in window){
      window.requestIdleCallback(function(){load();},{timeout:2000});
    } else {
      setTimeout(load,1);
    }
  }
  if(document.readyState==="complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
})();</script>`
    )
    body.push(
      `<noscript><div><img src="https://mc.yandex.ru/watch/${escapeHtml(ya)}" style="position:absolute;left:-9999px;" alt="" /></div></noscript>`
    )
  }

  return { head: head.filter(Boolean).join('\n'), body: body.filter(Boolean).join('\n') }
}

function safeJsonLdStringify(obj: any): string {
  try {
    return JSON.stringify(obj).replace(/</g, '\\u003c')
  } catch {
    return ''
  }
}

function buildExportJsonLd({
  project,
  page,
  canonicalUrl,
  title,
  description,
}: {
  project: Project
  page: any
  canonicalUrl: string
  title: string
  description: string
}) {
  const settings: any = (project as any)?.settings || {}
  const baseUrl = String(settings.siteUrl || '').trim().replace(/\/+$/g, '')
  if (!baseUrl) return null

  const siteTitle = String(settings.siteTitle || project.projectName || '').trim() || 'Website'
  const siteDescription = String(settings.siteDescription || '').trim()
  const lang = String(settings.language || 'ru').trim() || 'ru'

  const websiteId = `${baseUrl}/#website`
  const pageId = canonicalUrl ? `${canonicalUrl}#webpage` : undefined

  const orgRaw: any = (settings as any)?.schemaOrg || {}
  const orgType = String(orgRaw.type || '').trim() === 'LocalBusiness' ? 'LocalBusiness' : 'Organization'
  const orgName = String(orgRaw.name || '').trim() || siteTitle
  const orgLogo = String(orgRaw.logo || '').trim()
  const orgTelephone = String(orgRaw.telephone || '').trim()
  const orgEmail = String(orgRaw.email || '').trim()
  const orgSameAs = Array.isArray(orgRaw.sameAs)
    ? orgRaw.sameAs.map((s: any) => String(s || '').trim()).filter(Boolean)
    : String(orgRaw.sameAs || '')
        .split(/\s*,\s*/g)
        .map((s) => s.trim())
        .filter(Boolean)

  const addrRaw: any = orgRaw.address || {}
  const orgAddress: any = {
    '@type': 'PostalAddress',
    addressCountry: String(addrRaw.country || '').trim() || undefined,
    addressRegion: String(addrRaw.region || '').trim() || undefined,
    addressLocality: String(addrRaw.locality || '').trim() || undefined,
    streetAddress: String(addrRaw.streetAddress || '').trim() || undefined,
    postalCode: String(addrRaw.postalCode || '').trim() || undefined,
  }
  const hasAddress = Object.keys(orgAddress).some((k) => k !== '@type' && !!orgAddress[k])

  const orgId = orgName ? `${baseUrl}/#organization` : undefined

  const slug = String(page?.slug || 'index').trim()
  const isHome = slug === 'index' || slug === ''

  const graph: any[] = [
    ...(orgId
      ? [
          {
            '@type': orgType,
            '@id': orgId,
            url: baseUrl,
            name: orgName,
            logo: orgLogo || undefined,
            telephone: orgTelephone || undefined,
            email: orgEmail || undefined,
            sameAs: orgSameAs.length ? orgSameAs : undefined,
            address: hasAddress ? orgAddress : undefined,
          },
        ]
      : []),
    {
      '@type': 'WebSite',
      '@id': websiteId,
      url: baseUrl,
      name: siteTitle,
      description: siteDescription || undefined,
      inLanguage: lang,
      ...(orgId ? { publisher: { '@id': orgId } } : null),
    },
    {
      '@type': 'WebPage',
      ...(pageId ? { '@id': pageId } : null),
      url: canonicalUrl || undefined,
      name: title || undefined,
      description: description || undefined,
      isPartOf: { '@id': websiteId },
      inLanguage: lang,
      ...(orgId ? { publisher: { '@id': orgId } } : null),
    },
  ]

  if (!isHome && canonicalUrl) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Главная',
          item: `${baseUrl}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: String(page?.name || title || '').trim() || undefined,
          item: canonicalUrl,
        },
      ].filter(Boolean),
    })
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  }
}

function jsonLdScriptTag(obj: any): string {
  const json = safeJsonLdStringify(obj)
  if (!json) return ''
  return `<script type="application/ld+json">${json}</script>`
}

function buildHeadExtras({
  project,
  page,
  canonicalUrl,
  includeAnalytics,
}: {
  project: Project
  page: any
  canonicalUrl: string
  includeAnalytics: boolean
}) {
  const settings: any = (project as any)?.settings || {}
  const pageSeo: any = page?.seo || {}
  const deferCustomScripts = !!(settings as any)?.customHtml?.deferScripts

  type DeferredScript = {
    place: 'head' | 'body'
    src?: string
    code?: string
    attrs?: Record<string, string>
  }

  const parseAttrs = (rawAttrs: string): Record<string, string> => {
    const out: Record<string, string> = {}
    const s = String(rawAttrs || '')
    const rx = /([:\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g
    let m: RegExpExecArray | null
    while ((m = rx.exec(s))) {
      const k = String(m[1] || '').trim().toLowerCase()
      if (!k) continue
      const v = m[2] ?? m[3] ?? m[4] ?? ''
      out[k] = String(v)
    }
    return out
  }

  const extractScripts = (html: string, place: 'head' | 'body') => {
    const input = String(html || '')
    if (!deferCustomScripts || !input.trim()) return { html: input.trim(), scripts: [] as DeferredScript[] }
    const scripts: DeferredScript[] = []
    const outHtml = input.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (full, rawAttrs, rawCode) => {
      const attrs = parseAttrs(String(rawAttrs || ''))
      if ('data-nb-no-defer' in attrs) return full

      const type = String(attrs.type || '').trim().toLowerCase()
      if (
        type &&
        (type === 'application/ld+json' || type === 'application/json' || type === 'application/manifest+json')
      ) {
        return full
      }

      const src = String(attrs.src || '').trim()
      const code = String(rawCode || '').trim()
      const cleanedAttrs: Record<string, string> = { ...attrs }
      delete cleanedAttrs['data-nb-no-defer']
      delete cleanedAttrs.src

      if (!src && !code) return ''
      scripts.push({
        place,
        src: src || undefined,
        code: code || undefined,
        attrs: Object.keys(cleanedAttrs).length ? cleanedAttrs : undefined,
      })
      return ''
    })
    return { html: outHtml.trim(), scripts }
  }

  const buildDeferredLoader = (scripts: DeferredScript[]) => {
    if (!deferCustomScripts || !scripts.length) return ''
    const json = JSON.stringify(scripts).replace(/</g, '\\u003c')
    return `<script>(function(){
  var list=${json};
  if(!list||!list.length) return;
  window.__nbDeferredCustomScripts=window.__nbDeferredCustomScripts||{};
  var key='nb-export-custom-deferred';
  if(window.__nbDeferredCustomScripts[key]) return;
  window.__nbDeferredCustomScripts[key]=true;

  function applyAttrs(el, attrs){
    if(!attrs) return;
    for(var k in attrs){
      if(!Object.prototype.hasOwnProperty.call(attrs,k)) continue;
      if(k==='src') continue;
      var v=attrs[k];
      try{ if(v===null||v===undefined||v==='') el.setAttribute(k,''); else el.setAttribute(k,String(v)); }catch(e){}
    }
  }
  function injectOne(s, done){
    try{
      var el=document.createElement('script');
      var attrs=s&&s.attrs?s.attrs:null;
      if(attrs&&attrs.type) el.type=String(attrs.type);
      if(s&&s.src){
        el.src=String(s.src);
        if(!(attrs&&('async' in attrs))) el.async=false;
      }
      applyAttrs(el, attrs);
      if(s&&s.code){ el.text=String(s.code); }
      if(s&&s.src){ el.onload=function(){done&&done();}; el.onerror=function(){done&&done();}; }
      var target=(s&&s.place==='body')?document.body:document.head;
      if(!target) target=document.head;
      target.appendChild(el);
      if(!s||!s.src) done&&done();
    }catch(e){ done&&done(); }
  }
  function run(i){ if(i>=list.length) return; injectOne(list[i], function(){run(i+1);}); }
  function start(){ run(0); }
  function schedule(){
    if('requestIdleCallback' in window){ window.requestIdleCallback(function(){start();},{timeout:2000}); }
    else { setTimeout(start,1); }
  }
  if(document.readyState==='complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
})();</script>`
  }

  // Important: do not leak builder branding into exported metas by default.
  // If siteTitle is not configured, fallback to projectName/Website.
  const siteTitleBase = String(settings.siteTitle || project.projectName || 'Website').trim()
  const slugRaw = String(page?.slug || '').trim().replace(/^\/+|\/+$/g, '')

  let derivedTitle = String(pageSeo.title || '').trim()
  if (!derivedTitle) derivedTitle = String(page?.title || page?.name || '').trim()
  if (!derivedTitle) {
    const blocks = Array.isArray(page?.blocks) ? page.blocks : []
    for (const b of blocks) {
      if (!b || typeof b !== 'object') continue
      const t = String((b as any).type || '')
      if (t === 'products-catalog-01') {
        const h = String((b as any)?.data?.title || '').trim()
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

  const title = String(pageSeo.title || (derivedTitle ? (siteTitleBase && derivedTitle !== siteTitleBase ? `${derivedTitle} — ${siteTitleBase}` : derivedTitle) : siteTitleBase)).trim()
  const description = String(pageSeo.description || settings.siteDescription || '').trim()
  const keywords = Array.isArray(pageSeo.keywords) ? pageSeo.keywords.filter(Boolean).join(', ') : String(settings.siteKeywords || '').trim()

  const noindex = !!(pageSeo.noindex ?? settings.noindex)
  const nofollow = !!(pageSeo.nofollow ?? settings.nofollow)
  const robots = `${noindex ? 'noindex' : 'index'},${nofollow ? 'nofollow' : 'follow'}`

  const ogImage = String(settings.ogImage || '').trim()

  const tags: string[] = []
  // Generator meta should reflect the user's site, not the builder brand.
  tags.push(metaTag('generator', siteTitleBase || 'Website'))
  if (title) tags.push(`<title>${escapeHtml(title)}</title>`)
  tags.push(metaTag('description', description))
  tags.push(metaTag('keywords', keywords))
  tags.push(metaTag('robots', robots))
  tags.push(metaTag('yandex-verification', normalizeVerificationCode(String(settings.yandexWebmasterVerification || ''))))
  tags.push(metaTag('google-site-verification', normalizeVerificationCode(String(settings.googleSiteVerification || ''))))

  // OpenGraph
  tags.push(metaProp('og:title', title))
  tags.push(metaProp('og:description', description))
  tags.push(metaProp('og:type', 'website'))
  tags.push(metaProp('og:url', canonicalUrl))
  if (ogImage) tags.push(metaProp('og:image', ogImage))

  // Canonical
  if (canonicalUrl) tags.push(linkRel('canonical', canonicalUrl))

  // JSON-LD (schema.org) for crawlers
  const jsonLd = buildExportJsonLd({ project, page, canonicalUrl, title, description })
  if (jsonLd) tags.push(jsonLdScriptTag(jsonLd))

  // Favicon (generated on export)
  const favCfg = normalizeFaviconConfig(project)
  if (favCfg) tags.push(buildFaviconHeadTags(favCfg))

  // Global custom head (all pages)
  const globalHead = String((settings as any)?.customHtml?.head || '').trim()
  const globalHeadParts = extractScripts(globalHead, 'head')
  if (globalHeadParts.html) tags.push(globalHeadParts.html)

  // Custom per-page head
  const pageHtmlHead = String(page?.html?.head || '').trim()
  const pageHeadParts = extractScripts(pageHtmlHead, 'head')
  if (pageHeadParts.html) tags.push(pageHeadParts.html)

  // Global/page body HTML (scripts may be deferred)
  const globalBodyRaw = String((settings as any)?.customHtml?.body || '').trim()
  const pageBodyRaw = String(page?.html?.body || '').trim()
  const globalBodyParts = extractScripts(globalBodyRaw, 'body')
  const pageBodyParts = extractScripts(pageBodyRaw, 'body')

  // Analytics
  const analytics = buildAnalytics(settings, includeAnalytics)
  if (analytics.head) tags.push(analytics.head)

  // Deferred custom scripts loader (if enabled)
  const deferredLoader = buildDeferredLoader([
    ...globalHeadParts.scripts,
    ...pageHeadParts.scripts,
    ...globalBodyParts.scripts,
    ...pageBodyParts.scripts,
  ])
  if (deferredLoader) tags.push(deferredLoader)

  return {
    headHtml: tags.filter(Boolean).join('\n'),
    bodyHtml: [
      analytics.body,
      globalBodyParts.html,
      pageBodyParts.html,
    ]
      .filter(Boolean)
      .join('\n'),
  }
}

function injectHeadAndBody({ templateHtml, headHtml, bodyHtml }: { templateHtml: string; headHtml: string; bodyHtml: string }) {
  let html = String(templateHtml)

  // Clean potential duplicates from template
  html = stripLinkRel(html, 'canonical')
  html = stripLinkRel(html, 'icon')
  html = stripLinkRel(html, 'shortcut icon')
  html = stripLinkRel(html, 'apple-touch-icon')
  html = stripLinkRel(html, 'manifest')
  html = stripLinkRel(html, 'mask-icon')
  html = stripMetaByName(html, 'description')
  html = stripMetaByName(html, 'keywords')
  html = stripMetaByName(html, 'robots')
  html = stripMetaByName(html, 'generator')
  html = stripMetaByName(html, 'yandex-verification')
  html = stripMetaByName(html, 'google-site-verification')
  html = stripMetaByProperty(html, 'og:title')
  html = stripMetaByProperty(html, 'og:description')
  html = stripMetaByProperty(html, 'og:type')
  html = stripMetaByProperty(html, 'og:url')
  html = stripMetaByProperty(html, 'og:image')

  // Remove existing <title>
  html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, '')

  // Remove modulepreload links (not needed for static export, cause CORS issues with file://)
  html = html.replace(/<link\s+rel=["']modulepreload["'][^>]*>/gi, '')

  html = html.replace(/<head>([\s\S]*?)<\/head>/i, (_m, inner) => {
    const base = String(inner || '').trim()
    const combined = [base, headHtml].filter(Boolean).join('\n')
    return `<head>\n${combined}\n</head>`
  })

  if (bodyHtml) {
    html = html.replace(/<\/body>/i, `\n${bodyHtml}\n</body>`)
  }

  return html
}

function extractHeadAssets(html: string) {
  const m = String(html).match(/<head>([\s\S]*?)<\/head>/i)
  if (!m) return { headInner: '', assetUrls: [] as string[] }
  const inner = m[1] || ''

  const urls = new Set<string>()

  const maybeAdd = (value: string | undefined) => {
    const v = String(value || '').trim()
    if (!v) return
    // only collect local build assets (vite base may be /assets/ or assets/ or ./assets/)
    if (v.startsWith('/assets/')) return void urls.add(v)
    if (v.startsWith('assets/')) return void urls.add(v)
    if (v.startsWith('./assets/')) return void urls.add(v)
  }

  // CSS/links
  for (const tag of inner.match(/<link\b[^>]*>/gi) || []) {
    const href = (tag.match(/href=["']([^"']+)["']/i) || [])[1]
    maybeAdd(href)
  }

  // В ZIP для конечного пользователя не кладём JS бандл редактора.
  // Экспортируем статический HTML + CSS + медиа и добавляем небольшой site.js (см. ниже).

  return { headInner: inner, assetUrls: [...urls] }
}

function collectAssetIdsFromProject(project: Project) {
  const ids = new Set<string>()
  const rx = /nb-asset:\/\/([0-9a-fA-F-]{36})/g

  const walk = (v: any) => {
    if (!v) return
    if (typeof v === 'string') {
      let m
      while ((m = rx.exec(v))) ids.add(String(m[1]))
      return
    }
    if (Array.isArray(v)) {
      for (const it of v) walk(it)
      return
    }
    if (typeof v === 'object') {
      for (const k of Object.keys(v)) walk((v as any)[k])
    }
  }

  walk(project)
  return [...ids]
}

function collectPublicRootFilesFromProject(project: Project) {
  const files = new Set<string>()
  // Capture values like "/4.jpg" or "url(/bg.png)".
  const rx = /\/(?!assets\/)([^\s"')]+\.(?:png|jpe?g|webp|avif|gif|svg|ico|json|webmanifest|xml|txt|pdf))(?:\?[^\s"']*)?/gi

  const walk = (v: any) => {
    if (!v) return
    if (typeof v === 'string') {
      let m
      while ((m = rx.exec(v))) {
        const pathPart = `/${String(m[1] || '')}`
        if (isLikelyPublicFilePath(pathPart)) files.add(stripQueryAndHash(pathPart))
      }
      return
    }
    if (Array.isArray(v)) {
      for (const it of v) walk(it)
      return
    }
    if (typeof v === 'object') {
      for (const k of Object.keys(v)) walk((v as any)[k])
    }
  }

  walk(project)
  return [...files]
}

async function fetchText(url: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return await res.text()
}

async function fetchFirstOkText(urls: string[]) {
  let lastError: unknown
  for (const url of urls) {
    try {
      const text = await fetchText(url)
      return { url, text }
    } catch (e) {
      lastError = e
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Failed to fetch any template')
}

async function fetchArrayBuffer(url: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return await res.arrayBuffer()
}

function buildExportReadmeMd({ project, siteUrl }: { project: Project; siteUrl: string }) {
  const settings: any = (project as any)?.settings || {}
  const exportMode = String(settings.exportMode || 'portable')
  const title = String(settings.siteTitle || project.projectName || 'Сайт').trim() || 'Сайт'
  const base = String(siteUrl || settings.siteUrl || '').trim()

  const lines: string[] = []
  lines.push('# Экспорт сайта: как разместить на хостинге', '')
  lines.push(`**Проект:** ${title}`)
  if (base) lines.push(`**Site URL (для sitemap/canonical):** ${base}`)

  lines.push('', '## 1) Что внутри архива', '')
  lines.push('- `index.html` — главная страница')
  lines.push('- `<slug>/index.html` — внутренние страницы')
  lines.push('- `assets/` — стили/ресурсы сборки')
  lines.push('- `assets/nb/` — медиа из проекта (загруженные через медиатеку)')
  lines.push('- `site.js` — лёгкий runtime для интерактивов (меню/оверлеи/поиск и т.п.)')
  lines.push('- `search-index.json` — индекс для блока поиска (если есть на страницах)')
  lines.push('- `nordic-template.json` — файл проекта для обратного импорта в редактор')
  lines.push('- `404.html` — минималистичная страница «не найдено» (для настройки error_page на сервере)')

  lines.push('', '## 2) Как разместить на любом хостинге', '')
  lines.push('1. Разархивируйте ZIP локально.')
  lines.push('2. Загрузите **все файлы и папки** на хостинг (через FTP/панель/SSH).')
  lines.push('3. Сайт откроется по `index.html`.')

  lines.push('', '### 404 для несуществующих страниц', '')
  lines.push('В архиве есть `404.html`. Если настроить сервер на отдачу этой страницы при 404, пользователи не будут попадать на пустую/стандартную ошибку.')
  lines.push('')
  lines.push('**nginx:**')
  lines.push('```nginx')
  lines.push('error_page 404 /404.html;')
  lines.push('```')
  lines.push('')
  lines.push('**Apache (.htaccess):**')
  lines.push('```apache')
  lines.push('ErrorDocument 404 /404.html')
  lines.push('```')
  lines.push('')
  lines.push('**GitHub Pages:** `404.html` подхватывается автоматически.')

  lines.push('', '### Важно про подпапки')
  lines.push('Экспорт рассчитан на работу **в подпапке** и даже при открытии из файловой системы (режим portable).')
  lines.push('')
  lines.push(`Текущий режим ссылок: **${exportMode}**`)
  lines.push('- **portable**: ссылки вида `/slug/index.html` (работает в file:// и подпапках)')
  lines.push('- **pretty**: ссылки вида `/slug/` (нужен сервер, который отдаёт index.html из папки)')
  lines.push('')
  lines.push('Если вы размещаете сайт в подпапке (например, `https://example.com/site/`), просто загрузите архив в эту папку — всё будет работать.')

  lines.push('', '## 3) Мини-документация для разработчиков', '')
  lines.push('- Экспорт — статический сайт: на страницах нет React-редактора.')
  lines.push('- Интерактивность — через `site.js` и `data-nb-*` атрибуты в HTML.')
  lines.push('- Если вы добавляете кастомный JS, убедитесь что он не использует root-relative `/path` в file:// (или делайте пути относительными).')

  lines.push('', '## 4) Техподдержка', '')
  lines.push('- Max: https://max.ru/join/EmVxaadn5GxQNTErVmbyRKcQAZDNHjEhxcPQqSTR9wA')
  lines.push('- Telegram: https://t.me/nordic_builders')

  return lines.join('\n') + '\n'
}

function buildExportReadmeHtml({ project, siteUrl }: { project: Project; siteUrl: string }) {
  const settings: any = (project as any)?.settings || {}
  const exportMode = String(settings.exportMode || 'portable')
  const title = String(settings.siteTitle || project.projectName || 'Сайт').trim() || 'Сайт'
  const base = String(siteUrl || settings.siteUrl || '').trim()

  const modeLabel = exportMode === 'pretty' ? 'pretty (/slug/ — нужен сервер)' : 'portable (/slug/index.html — file:// и подпапки)'

  return `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Как разместить сайт — экспорт</title>
    <style>
      :root{color-scheme:light;}
      body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Inter,Arial,sans-serif;line-height:1.5;margin:0;background:#f6f7f8;color:#0f172a;}
      .wrap{max-width:920px;margin:0 auto;padding:28px 16px;}
      .card{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:18px 18px;margin:14px 0;}
      h1{font-size:22px;margin:0 0 10px;}
      h2{font-size:16px;margin:0 0 10px;}
      code{background:#f1f5f9;padding:2px 6px;border-radius:8px;}
      ul{margin:8px 0 0 18px;}
      a{color:#0f766e;text-decoration:none;}
      a:hover{text-decoration:underline;}
      .muted{color:#475569;font-size:13px;}
      .row{display:flex;gap:12px;flex-wrap:wrap;align-items:center;}
      .pill{display:inline-block;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:999px;padding:6px 10px;font-size:13px;}
      .support a{display:flex;gap:10px;align-items:center;padding:10px 12px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;}
      .support .ico{width:22px;height:22px;flex:0 0 auto;}
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="card">
        <h1>Экспорт сайта: как разместить на своём хостинге</h1>
        <div class="muted">Проект: <b>${escapeHtml(title)}</b>${base ? ` · Site URL: <b>${escapeHtml(base)}</b>` : ''}</div>
        <div class="row" style="margin-top:10px;">
          <span class="pill">Режим ссылок: <b>${escapeHtml(modeLabel)}</b></span>
          <span class="pill">Сайт работает из подпапки</span>
          <span class="pill">Сайт работает в file:// (portable)</span>
        </div>
      </div>

      <div class="card">
        <h2>1) Что внутри архива</h2>
        <ul>
          <li><code>index.html</code> — главная страница</li>
          <li><code>&lt;slug&gt;/index.html</code> — внутренние страницы</li>
          <li><code>assets/</code> — стили/ресурсы сборки</li>
          <li><code>assets/nb/</code> — медиа проекта (загруженные через медиатеку)</li>
          <li><code>site.js</code> — лёгкий runtime (меню/оверлеи/поиск и т.п.)</li>
          <li><code>404.html</code> — минималистичная 404‑страница (для настройки error_page на сервере)</li>
          <li><code>nordic-template.json</code> — файл проекта для обратного импорта</li>
        </ul>
      </div>

      <div class="card">
        <h2>2) Как разместить на любом хостинге</h2>
        <ol>
          <li>Разархивируйте ZIP локально.</li>
          <li>Загрузите <b>все</b> файлы и папки на хостинг (FTP/панель/SSH).</li>
          <li>Откройте сайт по <code>index.html</code>.</li>
        </ol>
        <p class="muted">
          Размещение в подпапке (например, <code>https://example.com/site/</code>) поддерживается: просто залейте всё содержимое архива в эту папку.
        </p>
        <p class="muted">
          Если вы выбрали режим <b>pretty</b>, сервер должен уметь отдавать <code>index.html</code> внутри папок (<code>/about/</code> → <code>/about/index.html</code>).
        </p>

        <h2 style="margin-top:16px;">404 для несуществующих страниц</h2>
        <p class="muted">
          В архиве есть <code>404.html</code>. Если настроить сервер на отдачу этой страницы при 404, пользователи не будут попадать на пустую/стандартную ошибку.
        </p>
        <div class="muted"><b>nginx:</b> <code>error_page 404 /404.html;</code></div>
        <div class="muted" style="margin-top:6px;"><b>Apache (.htaccess):</b> <code>ErrorDocument 404 /404.html</code></div>
        <div class="muted" style="margin-top:6px;"><b>GitHub Pages:</b> <code>404.html</code> подхватывается автоматически.</div>
      </div>

      <div class="card">
        <h2>3) Мини-документация для разработчиков</h2>
        <ul>
          <li>Экспорт — статический сайт: React-редактор на страницах не запускается.</li>
          <li>Интерактивность — через <code>site.js</code> и контракт <code>data-nb-*</code> в HTML.</li>
          <li>Избегайте root-relative путей вида <code>/path</code> в кастомном JS/CSS для file://; используйте относительные.</li>
        </ul>
      </div>

      <div class="card">
        <h2>Техподдержка</h2>
        <div class="support row">
          <a href="https://max.ru/join/EmVxaadn5GxQNTErVmbyRKcQAZDNHjEhxcPQqSTR9wA" target="_blank" rel="noreferrer">
            <svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="11" fill="#0f766e" />
              <text x="12" y="12.8" text-anchor="middle" dominant-baseline="middle" font-family="system-ui, -apple-system, Segoe UI, Roboto, Arial" font-weight="800" font-size="11" fill="#fff">M</text>
            </svg>
            <div>
              <div><b>Max</b></div>
              <div class="muted">Чат поддержки</div>
            </div>
          </a>
          <a href="https://t.me/nordic_builders" target="_blank" rel="noreferrer">
            <svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="11" fill="#0284c7" />
              <path d="M6.6 12.4l10.9-4.5c.6-.2 1.1.4.8 1L14.9 18c-.2.5-.8.6-1.1.2l-2.3-2.6-1.6 1.5c-.3.3-.8.1-.8-.3v-2.5l7.9-5.2-9 3.3c-.5.2-1-.1-1.3-.6-.2-.4.1-.9.6-1.1z" fill="#fff" />
            </svg>
            <div>
              <div><b>Telegram</b></div>
              <div class="muted">Канал/чат</div>
            </div>
          </a>
        </div>
      </div>

      <div class="muted" style="padding:8px 2px;">Сгенерировано конструктором.</div>
    </div>
  </body>
</html>`
}

function rewriteCssUrlsToRelative(css: string) {
  return String(css)
    .replace(/url\(\s*['"]?\/assets\//g, 'url(./')
    .replace(/url\(\s*['"]?assets\//g, 'url(./')
}

function tryReplaceRootDivContent(html: string, innerHtml: string) {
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

async function addDistAssetsToZip(zip: JSZip, distIndexHtml: string) {
  const { assetUrls } = extractHeadAssets(distIndexHtml)
  const fetched = new Set<string>()

  const base = new URL('/', window.location.href)
  const enqueue: string[] = assetUrls.map((ref) => new URL(ref, base).toString())

  while (enqueue.length) {
    const absUrl = enqueue.shift()!
    if (fetched.has(absUrl)) continue
    fetched.add(absUrl)

    const u = new URL(absUrl)
    // skip external assets
    if (u.origin !== base.origin) continue

    const pathInZip = u.pathname.replace(/^\//, '')
    if (!pathInZip || pathInZip.startsWith('..')) continue

    if (u.pathname.endsWith('.css')) {
      const cssText = await fetchText(absUrl)
      const rewritten = rewriteCssUrlsToRelative(cssText)
      zip.file(pathInZip, rewritten)

      // Pull referenced assets from CSS (resolved relative to the CSS file URL)
      const rx = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g
      let m
      while ((m = rx.exec(rewritten))) {
        const ref = String(m[1] || '').trim()
        if (!ref) continue
        // ignore data: and fragments
        if (/^(data:|#)/i.test(ref)) continue
        try {
          const next = new URL(ref, absUrl)
          if (next.origin === base.origin) enqueue.push(next.toString())
        } catch {
          // ignore
        }
      }
    } else {
      const buf = await fetchArrayBuffer(absUrl)
      zip.file(pathInZip, buf)
    }
  }
}

function buildAbsPageUrl({ baseUrl, dir, linkToIndexHtml }: { baseUrl: string; dir: string; linkToIndexHtml: boolean }) {
  const normalizedBase = String(baseUrl || '').trim().replace(/\/+$/g, '')
  if (!normalizedBase) return ''
  const prefix = dir ? `/${dir.replace(/^\/+/, '').replace(/\/+$/g, '')}/` : '/'
  return linkToIndexHtml ? `${normalizedBase}${prefix}index.html` : `${normalizedBase}${prefix}`
}

function buildSitemapXml({
  siteUrl,
  project,
  linkToIndexHtml,
}: {
  siteUrl: string
  project: Project
  linkToIndexHtml?: boolean
}) {
  const baseUrl = String(siteUrl || '').trim().replace(/\/+$/g, '')
  if (!baseUrl) return ''

  const useIndexHtml = !!linkToIndexHtml

  const pages = Array.isArray(project.pages) ? project.pages : []
  const urls = pages
    .filter((p: any) => (p as any)?.published !== false)
    .filter((p: any) => !(p as any)?.seo?.noindex)
    .map((p, idx) => {
      const dir = idx === 0 ? '' : sanitizeDir(String((p as any)?.slug || ''))
      const loc = buildAbsPageUrl({ baseUrl, dir, linkToIndexHtml: useIndexHtml })
      const rawLastmod = (p as any)?.modified || (project as any)?.modified
      const lastmod = rawLastmod ? new Date(rawLastmod).toISOString().slice(0, 10) : undefined
      return { loc, lastmod }
    })

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${escapeHtml(u.loc)}</loc>${u.lastmod ? `<lastmod>${escapeHtml(u.lastmod)}</lastmod>` : ''}</url>`),
    '</urlset>',
    '',
  ].join('\n')
}

function buildRobotsTxt({ siteUrl, project }: { siteUrl: string; project: Project }) {
  const settings = (project as any)?.settings || {}
  const disallowAll = !!settings.noindex
  const baseUrl = String(siteUrl || '').trim().replace(/\/+$/g, '')
  const robotsLines = ['User-agent: *', disallowAll ? 'Disallow: /' : 'Allow: /']
  if (baseUrl && !disallowAll) robotsLines.push(`Sitemap: ${baseUrl}/sitemap.xml`)
  return `${robotsLines.join('\n')}\n`
}

function buildLlmsTxt({
  siteUrl,
  project,
  linkToIndexHtml,
}: {
  siteUrl: string
  project: Project
  linkToIndexHtml?: boolean
}) {
  const baseUrl = String(siteUrl || '').trim().replace(/\/+$/g, '')
  if (!baseUrl) return ''

  const useIndexHtml = !!linkToIndexHtml

  const settings: any = (project as any)?.settings || {}
  const siteTitle = String(settings.siteTitle || project.projectName || '').trim() || 'Website'
  const siteDescription = String(settings.siteDescription || '').trim()
  const lang = String(settings.language || 'ru').trim() || 'ru'

  const pages = Array.isArray((project as any)?.pages) ? ((project as any).pages as any[]) : []
  const listed = pages
    .filter((p) => p && (p as any)?.published !== false)
    .filter((p) => !(p as any)?.seo?.noindex)
    .slice(0, 20)
    .map((p, idx) => {
      const dir = idx === 0 ? '' : sanitizeDir(String((p as any)?.slug || ''))
      const url = buildAbsPageUrl({ baseUrl, dir, linkToIndexHtml: useIndexHtml })
      const name = String((p as any)?.name || (p as any)?.seo?.title || dir || '').trim()
      return { url, name }
    })

  const lines: string[] = []
  lines.push('# llms.txt')
  lines.push(`# Site: ${siteTitle}`)
  if (siteDescription) lines.push(`# Description: ${siteDescription}`)
  lines.push(`# Language: ${lang}`)
  lines.push('')
  lines.push('SITEMAP:')
  lines.push(`${baseUrl}/sitemap.xml`)
  lines.push('')
  lines.push('PAGES:')
  for (const p of listed) {
    lines.push(p.name ? `- ${p.url} (${p.name})` : `- ${p.url}`)
  }
  lines.push('')
  lines.push('NOTES:')
  lines.push('- Prefer canonical URLs listed above.')
  lines.push('- This is a static export generated by Nordic Builder.')
  lines.push('')

  return `${lines.join('\n')}\n`
}

function mapObjectUrlsBackToAssetRefs(html: string, reverse: Record<string, string>) {
  let out = String(html)
  for (const [objUrl, id] of Object.entries(reverse)) {
    if (!objUrl || !id) continue
    out = out.split(objUrl).join(`nb-asset://${id}`)
  }
  return out
}

function rewriteNbAssetRefs(html: string, pageDir: string, assetFileById: Record<string, string>) {
  const prefix = relPrefix(pageDir)
  const out = String(html)
    // Raw refs: nb-asset://<uuid>
    .replace(/nb-asset:\/\/([0-9a-fA-F-]{36})/g, (_m, idRaw) => {
      const id = String(idRaw)
      const fileName = assetFileById[id]
      if (!fileName) return _m
      return `${prefix}assets/nb/${fileName}`
    })
    // URL-encoded refs (e.g. inside data-nb-overlay-config): nb-asset%3A%2F%2F<uuid>
    .replace(/nb-asset%3A%2F%2F([0-9a-fA-F-]{36})/gi, (_m, idRaw) => {
      const id = String(idRaw)
      const fileName = assetFileById[id]
      if (!fileName) return _m
      return encodeURIComponent(`${prefix}assets/nb/${fileName}`)
    })

  return out
}

function rewriteDistAssetPaths(html: string, pageDir: string) {
  const prefix = relPrefix(pageDir)
  const assetPrefix = prefix || './'
  // make /assets/... relative, to support opening from filesystem
  return String(html)
    .replace(/(href|src)=(['"])\/assets\//g, `$1=$2${assetPrefix}assets/`)
    .replace(/url\(\s*['"]?\/assets\//g, `url(${assetPrefix}assets/`)
}

function extractSameOriginRootUrlsFromHtml(html: string) {
  const urls = new Set<string>()
  const s = String(html)

  // src/href="/..."
  for (const m of s.matchAll(/\b(?:src|href)=(["'])(\/[^"']+)\1/gi)) {
    const u = String(m[2] || '').trim()
    if (!u) continue
    if (u.startsWith('/assets/')) continue
    if (u.startsWith('/editor')) continue
    if (u.startsWith('/__')) continue
    urls.add(u)
  }

  // inline styles: url(/...)
  for (const m of s.matchAll(/url\(\s*['"]?(\/[^'")]+)['"]?\s*\)/gi)) {
    const u = String(m[1] || '').trim()
    if (!u) continue
    if (u.startsWith('/assets/')) continue
    urls.add(u)
  }

  return [...urls]
}

async function siteRuntimeJs() {
  const bundled = siteRuntimeJsRuntime()

  // IMPORTANT:
  // `@/runtime/siteRuntime` is bundled by Vite. If the editor frontend wasn't rebuilt/reloaded,
  // the export may keep using a stale runtime string.
  // To make exports self-healing on a deployed server, we try to fetch the latest runtime
  // from same-origin, and fall back to the bundled one.
  let code = bundled
  const candidateUrls = ['/scripts/export-runtime/site.js', '/export-runtime/site.js']
  for (const path of candidateUrls) {
    try {
      const u = `${path}?v=${Date.now()}`
      const r = await fetch(u, { cache: 'no-store' })
      if (!r.ok) continue
      const text = await r.text()
      // Basic sanity check to avoid accidentally pulling unrelated HTML.
      if (text && text.indexOf('Nordic Builder static export runtime') >= 0) {
        code = text
        break
      }
    } catch {
      // ignore
    }
  }

  // Fail fast: если runtime содержит SyntaxError, экспорт будет "немым".
  // В браузере нет `node --check`, поэтому используем парсинг через Function.
  try {
    new Function(String(code))
  } catch (e: any) {
    const msg = e && typeof e === 'object' && 'message' in e ? String((e as any).message) : String(e)
    throw new Error(`Nordic Builder export: site.js contains a syntax error: ${msg}`)
  }

  return code
  /* Legacy inline runtime (moved to frontend/src/runtime/siteRuntime.ts). Kept for reference only.
  return `(() => {
  const by = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel))
  const findByDataAttr = (attr, value) => {
    const v = String(value || '')
    const nodes = by('[' + attr + ']')
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i] && nodes[i].getAttribute && nodes[i].getAttribute(attr) === v) return nodes[i]
    }
    return null
  }

  // 1) Reveal fallback (only for the classic reveal pair opacity-0 + translate-y-6)
  const revealFallback = () => {
    const nodes = by('[class]')
    nodes.forEach((el) => {
      // Only unhide elements that match our reveal-on-scroll pattern.
      // IMPORTANT: do NOT remove opacity-0 globally (menus use it to hide dropdowns).
      if (el.classList && el.classList.contains('opacity-0') && el.classList.contains('translate-y-6')) {
        el.classList.remove('opacity-0')
        el.classList.remove('translate-y-6')
      }
    })
  }

  // 2) Mobile menus (static toggle)
  const initMenus = () => {
    const closeAll = () => {
      by('[data-nb-menu-panel]').forEach((p) => {
        p.classList.add('hidden')
        p.setAttribute('aria-hidden', 'true')
      })
      by('[data-nb-menu-toggle]').forEach((b) => b.setAttribute('aria-expanded', 'false'))
    }

    const resolvePanel = (btn) => {
      const rawId = btn && btn.getAttribute ? (btn.getAttribute('data-nb-menu-toggle') || '') : ''
      const ariaId = btn && btn.getAttribute ? (btn.getAttribute('aria-controls') || '') : ''
      const id = rawId || (ariaId && ariaId.replace(/^nb-menu-/, '')) || ''
      if (id) {
        const byData = findByDataAttr('data-nb-menu-panel', id)
        if (byData) return byData
      }
      if (ariaId) {
        const byId = document.getElementById(ariaId)
        if (byId) return byId
      }
      if (id) {
        const byId = document.getElementById('nb-menu-' + id)
        if (byId) return byId
      }
      return null
    }

    // Bind direct click handlers to toggles (more reliable for file://)
    by('[data-nb-menu-toggle]').forEach((btn) => {
      if (!btn || btn.__nbMenuBound) return
      btn.__nbMenuBound = true

      btn.addEventListener('click', (e) => {
        e.preventDefault()
        const panel = resolvePanel(btn)
        if (!panel) return

        const isOpen = !panel.classList.contains('hidden')
        closeAll()
        if (!isOpen) {
          panel.classList.remove('hidden')
          panel.setAttribute('aria-hidden', 'false')
          btn.setAttribute('aria-expanded', 'true')
        }
      })
    })

    document.addEventListener('click', (e) => {
      const t = e.target
      const btn = t && t.closest ? t.closest('[data-nb-menu-toggle]') : null
      if (btn) {
        e.preventDefault()
        return
      }

      // Close menu on link click inside open panel
      const link = t && t.closest ? t.closest('[data-nb-menu-panel] a[href]') : null
      if (link) {
        closeAll()
        return
      }

      // Click outside any panel/toggle closes
      const insidePanel = t && t.closest ? t.closest('[data-nb-menu-panel]') : null
      const insideToggle = t && t.closest ? t.closest('[data-nb-menu-toggle]') : null
      if (!insidePanel && !insideToggle) {
        closeAll()
      }
    })
  }

  // 2.2) Accordions: aria-controls + hidden panels (FAQ etc.)
  const initAriaControlAccordions = () => {
    const buttons = by('button[aria-controls]')
    buttons.forEach((btn) => {
      if (!btn || btn.__nbAccBound) return
      btn.__nbAccBound = true

      const setChevron = (button, isOpen) => {
        const icon = button && button.querySelector ? button.querySelector('.fa-chevron-down, .fa-chevron-up') : null
        if (!icon || !icon.classList) return
        if (isOpen) {
          icon.classList.remove('fa-chevron-down')
          icon.classList.add('fa-chevron-up')
        } else {
          icon.classList.remove('fa-chevron-up')
          icon.classList.add('fa-chevron-down')
        }
      }

      const closeButton = (button) => {
        if (!button || !button.getAttribute) return
        const otherId = button.getAttribute('aria-controls') || ''
        if (!otherId) return
        const otherPanel = document.getElementById(otherId)
        try {
          button.setAttribute('aria-expanded', 'false')
        } catch (_) {}
        if (otherPanel) otherPanel.classList.add('hidden')
        setChevron(button, false)
      }

      btn.addEventListener('click', (e) => {
        e.preventDefault()
        const id = btn.getAttribute('aria-controls') || ''
        if (!id) return
        const panel = document.getElementById(id)
        if (!panel) return

        const expanded = String(btn.getAttribute('aria-expanded') || 'false') === 'true'
        const next = !expanded
        try {
          btn.setAttribute('aria-expanded', next ? 'true' : 'false')
        } catch (_) {}

        // Optional single-open behavior within a group
        if (next && btn.closest) {
          const group = btn.closest('[data-nb-accordion-group]')
          if (group && group.querySelectorAll) {
            const groupButtons = group.querySelectorAll('button[aria-controls]')
            Array.prototype.slice.call(groupButtons).forEach((b) => {
              if (b && b !== btn) closeButton(b)
            })
          }
        }

        if (next) panel.classList.remove('hidden')
        else panel.classList.add('hidden')

        setChevron(btn, next)
      })
    })
  }

  // 2.3) Pricing table mobile accordion: build missing panels from desktop table
  const initPricingTableMobileAccordions = () => {
    const getCssVar = (name) => {
      try {
        return (getComputedStyle(document.documentElement).getPropertyValue(name) || '').trim()
      } catch (_) {
        return ''
      }
    }

    const hexToRgb = (hex) => {
      let h = String(hex || '').trim()
      if (!h) return null
      if (h[0] === '#') h = h.slice(1)
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
      if (!/^[0-9a-fA-F]{6}$/.test(h)) return null
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
      }
    }

    const rgba = (hex, a) => {
      const rgb = hexToRgb(hex)
      if (!rgb) return ''
      const alpha = typeof a === 'number' ? a : 1
      return 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', ' + alpha + ')'
    }

    const getAccentColor = () => {
      return getCssVar('--button-color') || getCssVar('--button-bg') || getCssVar('--btn-bg') || '#2C5F2D'
    }

    const parsePricingTable = (table) => {
      try {
        const theadRow = table && table.querySelector ? table.querySelector('thead tr') : null
        if (!theadRow) return null
        const ths = theadRow.querySelectorAll ? theadRow.querySelectorAll('th') : []
        if (!ths || ths.length < 2) return null

        const plans = []
        for (let i = 1; i < ths.length; i++) {
          const th = ths[i]
          const nameEl = th && th.querySelector ? (th.querySelector('.text-sm.font-semibold') || th.querySelector('[class*="font-semibold"]')) : null
          const name = nameEl ? String(nameEl.textContent || '').trim() : ('Тариф ' + i)
          plans.push({ name })
        }

        const rows = []
        const tbody = table.querySelector && table.querySelector('tbody')
        if (!tbody) return { plans, rows }
        const trs = tbody.querySelectorAll ? tbody.querySelectorAll('tr') : []

        Array.prototype.slice.call(trs).forEach((tr) => {
          const tds = tr && tr.querySelectorAll ? tr.querySelectorAll('td') : []
          if (!tds || !tds.length) return

          if (tds.length === 1 && tds[0] && tds[0].getAttribute && tds[0].getAttribute('colspan')) {
            rows.push({ type: 'group', title: String(tds[0].textContent || '').trim() })
            return
          }

          if (tds.length < plans.length + 1) return

          const featureCell = tds[0]
          const titleEl = featureCell && featureCell.querySelector ? (featureCell.querySelector('.text-sm') || featureCell) : featureCell
          const featureTitle = String((titleEl && titleEl.textContent) || '').trim()
          const descEl = featureCell && featureCell.querySelector ? featureCell.querySelector('.text-xs') : null
          const desc = descEl ? String(descEl.textContent || '').trim() : ''

          const values = []
          for (let pi = 0; pi < plans.length; pi++) {
            const cell = tds[pi + 1]
            if (!cell) {
              values.push('')
              continue
            }
            const hasCheck = !!(cell.querySelector && cell.querySelector('.fa-check'))
            if (hasCheck) {
              values.push('✓')
              continue
            }
            values.push(String(cell.textContent || '').trim())
          }

          rows.push({ type: 'item', title: featureTitle, desc, values })
        })

        return { plans, rows }
      } catch (_) {
        return null
      }
    }

    const setChevron = (card, open) => {
      const btn = card && card.querySelector ? card.querySelector('button') : null
      if (!btn) return
      const icon = btn.querySelector && btn.querySelector('.fa-chevron-down, .fa-chevron-up')
      if (!icon || !icon.classList) return
      if (open) {
        icon.classList.remove('fa-chevron-down')
        icon.classList.add('fa-chevron-up')
      } else {
        icon.classList.remove('fa-chevron-up')
        icon.classList.add('fa-chevron-down')
      }
    }

    const closeCard = (card) => {
      setChevron(card, false)
      const panel = card && card.querySelector ? card.querySelector('.nb-pricing-panel') : null
      if (panel && panel.style) panel.style.display = 'none'
    }

    const buildPanelContent = (model, idx) => {
      const accent = getAccentColor()
      const badgeBg = rgba(accent, 0.12) || 'rgba(44, 95, 45, 0.12)'
      const badgeBorder = rgba(accent, 0.22) || 'rgba(44, 95, 45, 0.22)'

      const wrap = document.createElement('div')
      wrap.className = 'space-y-3'

      for (let i = 0; i < model.rows.length; i++) {
        const r = model.rows[i]
        if (r.type === 'group') {
          const g = document.createElement('div')
          g.className = 'pt-3'
          const gt = document.createElement('div')
          gt.className = 'text-xs font-semibold uppercase tracking-[0.18em] text-slate'
          gt.textContent = r.title || ''
          g.appendChild(gt)
          wrap.appendChild(g)
          continue
        }
        if (r.type !== 'item') continue

        const row = document.createElement('div')
        row.className = 'flex items-start justify-between gap-4 border-t border-black/10 pt-3'

        const left = document.createElement('div')
        const tt = document.createElement('div')
        tt.className = 'text-sm font-medium text-night'
        tt.textContent = r.title || ''
        left.appendChild(tt)
        if (r.desc) {
          const dd = document.createElement('div')
          dd.className = 'mt-1 text-xs text-slate'
          dd.textContent = r.desc
          left.appendChild(dd)
        }

        const right = document.createElement('div')
        right.className = 'shrink-0'

        const val = String((r.values && r.values[idx] != null) ? r.values[idx] : '').trim()
        if (val === '✓') {
          const checkSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5" /></svg>'
          right.innerHTML = '<span class="inline-flex items-center justify-center w-6 h-6 rounded-full border" style="background-color:' + badgeBg + ';border-color:' + badgeBorder + ';color:' + accent + '">' + checkSvg + '</span>'
        } else {
          const span = document.createElement('span')
          if (!val || val === '—' || val === '-') {
            span.className = 'text-slate'
            span.textContent = '—'
          } else {
            span.className = 'text-sm text-night'
            span.textContent = val
          }
          right.appendChild(span)
        }

        row.appendChild(left)
        row.appendChild(right)
        wrap.appendChild(row)
      }

      return wrap
    }

    const openCard = (card, model, idx) => {
      setChevron(card, true)

      let panel = card && card.querySelector ? card.querySelector('.nb-pricing-panel') : null
      if (!panel) {
        panel = document.createElement('div')
        panel.className = 'px-5 pb-5 nb-pricing-panel'
        panel.appendChild(buildPanelContent(model, idx))
        card.appendChild(panel)
        return
      }

      if (!panel.children || panel.children.length === 0) {
        panel.appendChild(buildPanelContent(model, idx))
      }
      panel.style.display = ''
    }

    const blocks = by('.nb-page [data-block-id]')
    blocks.forEach((block) => {
      const mobileList = block.querySelector && block.querySelector('.md\\\\:hidden .space-y-3')
      const desktopTable = block.querySelector && block.querySelector('.hidden.md\\\\:block table')
      if (!mobileList || !desktopTable) return

      // Newer pricing-table exports render full panels + aria-controls in HTML.
      // In that case, the generic accordion handler is enough.
      const hasAriaAcc = mobileList.querySelector && mobileList.querySelector('button[aria-controls]')
      if (hasAriaAcc) return

      const cards = mobileList.querySelectorAll ? mobileList.querySelectorAll('.nb-surface') : []
      if (!cards || !cards.length) return

      const model = parsePricingTable(desktopTable)
      if (!model || !model.plans || !model.plans.length) return

      const cardsArr = Array.prototype.slice.call(cards)
      cardsArr.forEach((card) => {
        const existing = card && card.querySelector ? (card.querySelector(':scope > div.px-5.pb-5') || card.querySelector(':scope > div[class*="px-5"][class*="pb-5"]')) : null
        if (existing && existing.classList && !existing.classList.contains('nb-pricing-panel')) {
          existing.classList.add('nb-pricing-panel')
        }
      })

      cardsArr.forEach((card, idx) => {
        const btn = card && card.querySelector ? card.querySelector('button') : null
        if (!btn || btn.__nbPricingBound) return
        btn.__nbPricingBound = true

        btn.addEventListener('click', (e) => {
          e.preventDefault()
          const panel = card.querySelector && card.querySelector('.nb-pricing-panel')
          const isOpen = !!(panel && (!panel.style || panel.style.display !== 'none'))

          cardsArr.forEach((other) => {
            if (other !== card) closeCard(other)
          })

          if (isOpen) {
            closeCard(card)
            return
          }

          openCard(card, model, idx)
        })
      })
    })
  }

  // 2.5) Products catalog chip filters (static)
  const initProductsCatalogFilters = () => {
    const catalogs = by('[data-nb-catalog][data-mode]')
    if (!catalogs.length) return

    const parsePrice = (raw) => {
      const s = String(raw || '').trim()
      if (!s) return null
      const cleaned = s.replace(/[^0-9.,\s]/g, ' ').replace(/\s+/g, ' ').trim()
      if (!cleaned) return null
      const token = (cleaned.split(' ')[0] || '').trim()
      if (!token) return null
      const normalized = token.replace(/\s/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '')
      const n = parseFloat(normalized)
      if (!isFinite(n)) return null
      return n
    }

    const setChipActive = (btn, active) => {
      if (!btn) return
      try {
        btn.setAttribute('aria-pressed', active ? 'true' : 'false')
      } catch (_) {}

      const clsOn = btn.getAttribute('data-cls-on')
      const clsOff = btn.getAttribute('data-cls-off')
      if (clsOn && clsOff) {
        btn.className = active ? clsOn : clsOff
      }
    }

    const safeKey = (raw) => String(raw || '').toLowerCase().replace(/[^a-z0-9_\-]+/g, '_').slice(0, 48) || 'catalog'

    const sortCards = (cards, sortMode) => {
      const mode = String(sortMode || 'none')
      if (mode === 'none') return cards
      const list = cards.slice()
      list.forEach((c, i) => {
        if (c && c.__nbOrigIdx == null) c.__nbOrigIdx = i
      })

      const priceOf = (c) => {
        const pvRaw = String(c.getAttribute('data-price') || '').trim()
        const pv = pvRaw ? parseFloat(pvRaw) : NaN
        if (isFinite(pv)) return pv
        return parsePrice(c.getAttribute('data-price-text') || '')
      }

      const isSale = (c) => {
        const b = String(c.getAttribute('data-badge') || '')
        if (b === 'sale') return true
        const old = String(c.getAttribute('data-old-price') || '').trim()
        if (old && isFinite(parseFloat(old))) return true
        const oldText = String(c.getAttribute('data-old-price-text') || '').trim()
        return !!oldText
      }

      const isNew = (c) => String(c.getAttribute('data-badge') || '') === 'new'
      const isPopular = (c) => String(c.getAttribute('data-badge') || '') === 'popular'

      list.sort((a, b) => {
        const ai = a.__nbOrigIdx || 0
        const bi = b.__nbOrigIdx || 0
        if (mode === 'priceAsc' || mode === 'priceDesc') {
          const ap = priceOf(a)
          const bp = priceOf(b)
          const aHas = ap != null && isFinite(ap)
          const bHas = bp != null && isFinite(bp)
          if (aHas && bHas) return mode === 'priceAsc' ? ap - bp : bp - ap
          if (aHas !== bHas) return aHas ? -1 : 1
          return ai - bi
        }
        if (mode === 'newFirst') {
          const an = isNew(a)
          const bn = isNew(b)
          if (an !== bn) return an ? -1 : 1
          return ai - bi
        }
        if (mode === 'popularFirst') {
          const an = isPopular(a)
          const bn = isPopular(b)
          if (an !== bn) return an ? -1 : 1
          return ai - bi
        }
        if (mode === 'saleFirst') {
          const an = isSale(a)
          const bn = isSale(b)
          if (an !== bn) return an ? -1 : 1
          return ai - bi
        }
        return ai - bi
      })
      return list
    }

    const applyAll = (root, mode, value, extra) => {
      const section = (root && root.closest && root.closest('section')) ? root.closest('section') : root
      const key = String(value || '')
      const q = String((extra && extra.query) || '').trim().toLowerCase()
      const min = extra && extra.min != null ? extra.min : null
      const max = extra && extra.max != null ? extra.max : null
      const badgeSet = extra && extra.badges ? extra.badges : null
      const sortMode = extra && extra.sort ? extra.sort : 'none'

      const isMatch = (card) => {
        const v = mode === 'badge' ? String(card.getAttribute('data-badge') || '') : String(card.getAttribute('data-format') || '')
        let ok = key === '__all__' || (key && v === key)

        if (ok && q) {
          const t = String(card.getAttribute('data-title') || '')
          const s = String(card.getAttribute('data-subtitle') || '')
          const hay = (t + ' ' + s).toLowerCase()
          if (hay.indexOf(q) === -1) ok = false
        }

        if (ok && badgeSet) {
          const b = String(card.getAttribute('data-badge') || 'none')
          if (!badgeSet[b]) ok = false
        }

        if (ok && (min != null || max != null)) {
          const pv = String(card.getAttribute('data-price') || '').trim()
          const n = pv ? parseFloat(pv) : NaN
          const price = isFinite(n) ? n : parsePrice(card.getAttribute('data-price-text') || '')
          if (price == null) {
            ok = false
          } else {
            if (min != null && price < min) ok = false
            if (max != null && price > max) ok = false
          }
        }

        return ok
      }

      const grids = by('[data-nb-catalog-grid]', section)
      const gridDesktop = section.querySelector && section.querySelector('[data-nb-catalog-grid="desktop"]')
      const baseGrid = gridDesktop || grids[0] || null
      const baseCards = baseGrid ? by('[data-product-card]', baseGrid) : by('[data-product-card]', section)
      const baseMatches = baseCards.filter((c) => isMatch(c))
      const total = baseMatches.length

      // Pagination
      const paginationOn = String(section.getAttribute('data-nb-catalog-pagination') || '0') === '1'
      const initial = parseInt(String(section.getAttribute('data-nb-catalog-initial') || '9'), 10)
      const pageSize = parseInt(String(section.getAttribute('data-nb-catalog-page-size') || '9'), 10)
      const shownParam = extra && extra.shown != null ? extra.shown : null
      const stored = section && section.__nbCatalogVisibleCount != null ? section.__nbCatalogVisibleCount : null
      let visibleCount = paginationOn
        ? (shownParam != null
          ? shownParam
          : (stored != null
            ? stored
            : (isFinite(initial) && initial > 0 ? initial : 9)))
        : 999999
      if (paginationOn && (!isFinite(visibleCount) || visibleCount <= 0)) {
        visibleCount = isFinite(initial) && initial > 0 ? initial : 9
      }

      // Sorting + filtering + pagination per grid (важно для desktop/mobile дубликатов)
      const gridsToApply = grids.length ? grids : [section]
      gridsToApply.forEach((grid) => {
        const cards = by('[data-product-card]', grid)
        const matches = cards.filter((c) => isMatch(c))

        if (matches.length) {
          const sorted = sortCards(matches, sortMode)
          sorted.forEach((c) => {
            try { grid.appendChild(c) } catch (_) {}
          })
        }

        const matchSet = new Set(matches)
        let shown = 0
        cards.forEach((card) => {
          const ok = matchSet.has(card)
          let show = ok
          if (show && paginationOn) {
            if (shown >= visibleCount) show = false
          }
          card.style.display = show ? '' : 'none'
          if (show) shown++
        })
      })

      const shownNow = paginationOn ? Math.min(total, visibleCount) : total

      const countEl = section.querySelector && section.querySelector('[data-nb-catalog-count-value]')
      if (countEl) countEl.textContent = String(total)
      const shownEl = section.querySelector && section.querySelector('[data-nb-catalog-shown-value]')
      if (shownEl) shownEl.textContent = String(shownNow)

      if (paginationOn) {
        try {
          section.__nbCatalogVisibleCount = visibleCount
        } catch (_) {}
      }

      const emptyEl = section.querySelector && section.querySelector('[data-nb-catalog-empty]')
      if (emptyEl) emptyEl.style.display = total ? 'none' : ''

      const moreBtn = section.querySelector && section.querySelector('[data-nb-catalog-more]')
      if (moreBtn) {
        moreBtn.style.display = (paginationOn && total > visibleCount) ? '' : 'none'
      }

      // URL state
      try {
        const idRaw = section.getAttribute('data-nb-catalog-id') || section.getAttribute('data-nb-catalog') || '1'
        const id = safeKey(idRaw)
        const p = new URLSearchParams(window.location.search || '')
        const set = (k, v) => {
          const name = 'nbc_' + id + '_' + k
          if (v == null || v === '' || v === '__all__') p.delete(name)
          else p.set(name, String(v))
        }

        set('chip', key)
        set('q', q || '')
        set('min', min != null ? String(min) : '')
        set('max', max != null ? String(max) : '')
        set('sort', sortMode && sortMode !== 'none' ? String(sortMode) : '')
        if (badgeSet) set('badges', Object.keys(badgeSet).join(','))
        else set('badges', '')
        if (paginationOn) set('shown', String(visibleCount))
        else set('shown', '')

        const qs = p.toString()
        const next = window.location.pathname + (qs ? '?' + qs : '') + (window.location.hash || '')
        if (window.history && window.history.replaceState) window.history.replaceState(null, '', next)
      } catch (_) {}
    }

    catalogs.forEach((root) => {
      const mode = String(root.getAttribute('data-mode') || 'none')
      const section = (root && root.closest && root.closest('section')) ? root.closest('section') : root
      const chips = by('[data-chip][data-value]', section)
      const hasChips = chips.length && (mode === 'format' || mode === 'badge')

      const searchInput = section.querySelector && section.querySelector('[data-nb-catalog-search]')
      const minInput = section.querySelector && section.querySelector('[data-nb-catalog-price-min]')
      const maxInput = section.querySelector && section.querySelector('[data-nb-catalog-price-max]')
      const badgeBtns = by('[data-nb-catalog-badge][data-value]', section)
      const resetBtn = section.querySelector && section.querySelector('[data-nb-catalog-reset]')
      const sortSelect = section.querySelector && section.querySelector('[data-nb-catalog-sort]')
      const moreBtn = section.querySelector && section.querySelector('[data-nb-catalog-more]')
      const emptyReset = section.querySelector && section.querySelector('[data-nb-catalog-empty-reset]')
      const mobileToggle = section.querySelector && section.querySelector('[data-nb-catalog-controls-toggle]')
      const mobilePanel = section.querySelector && section.querySelector('[data-nb-catalog-panel]')

      const idRaw = section.getAttribute && (section.getAttribute('data-nb-catalog-id') || section.getAttribute('data-nb-catalog') || '1')
      const id = safeKey(idRaw)
      const getParam = (k) => {
        try {
          const p = new URLSearchParams(window.location.search || '')
          return p.get('nbc_' + id + '_' + k)
        } catch (_) { return null }
      }

      const getInitialValue = () => {
        if (!hasChips) return '__all__'
        for (let i = 0; i < chips.length; i++) {
          if (String(chips[i].getAttribute('aria-pressed') || '') === 'true') return String(chips[i].getAttribute('data-value') || '__all__')
        }
        return '__all__'
      }

      const readExtra = () => {
        const query = searchInput && (searchInput.value != null) ? String(searchInput.value || '') : ''
        const minRaw = minInput && (minInput.value != null) ? String(minInput.value || '') : ''
        const maxRaw = maxInput && (maxInput.value != null) ? String(maxInput.value || '') : ''
        const min = minRaw !== '' ? parseFloat(minRaw) : null
        const max = maxRaw !== '' ? parseFloat(maxRaw) : null
        const hasMin = min != null && isFinite(min)
        const hasMax = max != null && isFinite(max)
        const badges = (() => {
          if (!badgeBtns.length) return null
          const set = {}
          let any = false
          for (let i = 0; i < badgeBtns.length; i++) {
            const k = String(badgeBtns[i].getAttribute('data-value') || '')
            if (!k) continue
            const on = String(badgeBtns[i].getAttribute('aria-pressed') || '') === 'true'
            if (on) {
              set[k] = true
              any = true
            }
          }
          return any ? set : null
        })()
        }
        return {
          query,
          min: hasMin ? min : null,
          max: hasMax ? max : null,
          badges,
          sort,
          shown: null,
        }
      }

      let activeValue = getInitialValue()

      // Restore from URL (if any)
      const chipFromUrl = getParam('chip')
      if (chipFromUrl && hasChips) {
        activeValue = String(chipFromUrl)
        chips.forEach((b) => setChipActive(b, String(b.getAttribute('data-value') || '') === activeValue))
      }
      const qFromUrl = getParam('q')
      if (qFromUrl != null && searchInput) searchInput.value = String(qFromUrl)
      const minFromUrl = getParam('min')
      if (minFromUrl != null && minInput) minInput.value = String(minFromUrl)
      const maxFromUrl = getParam('max')
      if (maxFromUrl != null && maxInput) maxInput.value = String(maxFromUrl)
      const sortFromUrl = getParam('sort')
      if (sortFromUrl != null && sortSelect) sortSelect.value = String(sortFromUrl || 'none')
      const badgesFromUrl = getParam('badges')
      if (badgesFromUrl && badgeBtns.length) {
        const set = {}
        String(badgesFromUrl).split(',').map((s) => String(s || '').trim()).filter(Boolean).forEach((k) => { set[k] = true })
        badgeBtns.forEach((b) => {
          const k = String(b.getAttribute('data-value') || '')
          setChipActive(b, !!set[k])
        })
      }
      const shownFromUrl = getParam('shown')
      const shownN = shownFromUrl != null ? parseInt(String(shownFromUrl), 10) : NaN
      const extra0 = readExtra()
      if (isFinite(shownN) && shownN > 0) {
        extra0.shown = shownN
        try { section.__nbCatalogVisibleCount = shownN } catch (_) {}
      }

      applyAll(section, (mode === 'format' || mode === 'badge') ? mode : 'format', activeValue, extra0)

      if (hasChips) {
        chips.forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.preventDefault()
            try { section.__nbCatalogVisibleCount = null } catch (_) {}
            const next = String(btn.getAttribute('data-value') || '__all__')
            activeValue = next
            chips.forEach((b) => setChipActive(b, String(b.getAttribute('data-value') || '') === activeValue))
            const extra = readExtra()
            extra.shown = null
            applyAll(section, mode, activeValue, extra)
          })
        })
      }

      if (searchInput) {
        searchInput.addEventListener('input', () => {
          try { section.__nbCatalogVisibleCount = null } catch (_) {}
          const extra = readExtra()
          extra.shown = null
          applyAll(section, (mode === 'format' || mode === 'badge') ? mode : 'format', activeValue, extra)
        })
      }
      if (minInput) {
        minInput.addEventListener('input', () => {
          try { section.__nbCatalogVisibleCount = null } catch (_) {}
          const extra = readExtra()
          extra.shown = null
          applyAll(section, (mode === 'format' || mode === 'badge') ? mode : 'format', activeValue, extra)
        })
      }
      if (maxInput) {
        maxInput.addEventListener('input', () => {
          try { section.__nbCatalogVisibleCount = null } catch (_) {}
          const extra = readExtra()
          extra.shown = null
          applyAll(section, (mode === 'format' || mode === 'badge') ? mode : 'format', activeValue, extra)
        })
      }

      if (badgeBtns.length) {
        badgeBtns.forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.preventDefault()
            try { section.__nbCatalogVisibleCount = null } catch (_) {}
            const isOn = String(btn.getAttribute('aria-pressed') || '') === 'true'
            setChipActive(btn, !isOn)
            const extra = readExtra()
            extra.shown = null
            applyAll(section, (mode === 'format' || mode === 'badge') ? mode : 'format', activeValue, extra)
          })
        })
      }

      if (sortSelect) {
        sortSelect.addEventListener('change', () => {
          try { section.__nbCatalogVisibleCount = null } catch (_) {}
          const extra = readExtra()
          extra.shown = null
          applyAll(section, (mode === 'format' || mode === 'badge') ? mode : 'format', activeValue, extra)
        })
      }

      if (moreBtn) {
        moreBtn.addEventListener('click', (e) => {
          e.preventDefault()
          const pageSize = parseInt(String(section.getAttribute('data-nb-catalog-page-size') || '9'), 10)
          const initial = parseInt(String(section.getAttribute('data-nb-catalog-initial') || '9'), 10)
          const stored = section && section.__nbCatalogVisibleCount != null ? section.__nbCatalogVisibleCount : null
          const currentShown = (stored != null && isFinite(stored))
            ? stored
            : (isFinite(initial) && initial > 0 ? initial : 9)
          const step = isFinite(pageSize) && pageSize > 0 ? pageSize : 9
          const nextShown = currentShown + step
          const extra = readExtra()
          extra.shown = nextShown
          applyAll(section, (mode === 'format' || mode === 'badge') ? mode : 'format', activeValue, extra)
        })
      }

      if (mobileToggle && mobilePanel) {
        mobileToggle.addEventListener('click', (e) => {
          e.preventDefault()
          const isHidden = mobilePanel.classList.contains('hidden')
          if (isHidden) mobilePanel.classList.remove('hidden')
          else mobilePanel.classList.add('hidden')
        })
      }

      if (emptyReset && resetBtn) {
        emptyReset.addEventListener('click', (e) => {
          e.preventDefault()
          try { resetBtn.click() } catch (_) {}
        })
      }

      if (resetBtn) {
        resetBtn.addEventListener('click', (e) => {
          e.preventDefault()
          try { section.__nbCatalogVisibleCount = null } catch (_) {}
          if (searchInput) searchInput.value = ''
          if (minInput) minInput.value = ''
          if (maxInput) maxInput.value = ''
          if (sortSelect) {
            const def = String(sortSelect.getAttribute('data-nb-catalog-sort-default') || 'none')
            sortSelect.value = def || 'none'
          }
          if (badgeBtns.length) {
            badgeBtns.forEach((b) => setChipActive(b, false))
          }
          activeValue = '__all__'
          if (hasChips) {
            chips.forEach((b) => setChipActive(b, String(b.getAttribute('data-value') || '') === '__all__'))
          }
          const extra = readExtra()
          extra.shown = null
          applyAll(section, (mode === 'format' || mode === 'badge') ? mode : 'format', activeValue, extra)
        })
      }
    })
  }

  // 3) Lightbox for galleries (static)
  const initLightbox = () => {
    let overlay = null
    let state = { items: [], index: 0 }

    const buildOverlay = () => {
      if (overlay) return overlay

      overlay = document.createElement('div')
      overlay.setAttribute('data-nb-lightbox-overlay', '1')
      overlay.style.position = 'fixed'
      overlay.style.left = '0'
      overlay.style.top = '0'
      overlay.style.right = '0'
      overlay.style.bottom = '0'
      overlay.style.zIndex = '9999'
      overlay.style.display = 'none'

      const backdrop = document.createElement('div')
      backdrop.style.position = 'absolute'
      backdrop.style.inset = '0'
      backdrop.style.background = 'rgba(0,0,0,0.72)'
      backdrop.style.backdropFilter = 'blur(6px)'
      backdrop.addEventListener('click', () => close())

      const panel = document.createElement('div')
      panel.style.position = 'relative'
      panel.style.width = 'min(980px, 92vw)'
      panel.style.maxHeight = '92vh'
      panel.style.margin = '4vh auto'
      panel.style.borderRadius = '16px'
      panel.style.overflow = 'hidden'
      panel.style.background = '#0B1220'
      panel.style.border = '1px solid rgba(255,255,255,0.12)'
      panel.style.boxShadow = '0 30px 80px rgba(0,0,0,0.35)'

      const top = document.createElement('div')
      top.style.position = 'absolute'
      top.style.right = '10px'
      top.style.top = '10px'
      top.style.zIndex = '2'

      const closeBtn = document.createElement('button')
      closeBtn.type = 'button'
      closeBtn.textContent = '×'
      closeBtn.setAttribute('aria-label', 'Закрыть')
      closeBtn.style.width = '40px'
      closeBtn.style.height = '40px'
      closeBtn.style.borderRadius = '999px'
      closeBtn.style.border = '1px solid rgba(255,255,255,0.15)'
      closeBtn.style.background = 'rgba(255,255,255,0.10)'
      closeBtn.style.color = '#fff'
      closeBtn.style.fontSize = '22px'
      closeBtn.style.cursor = 'pointer'
      closeBtn.addEventListener('click', () => close())
      top.appendChild(closeBtn)

      const imgWrap = document.createElement('div')
      imgWrap.style.background = '#000'
      const img = document.createElement('img')
      img.setAttribute('data-nb-lightbox-img', '1')
      img.style.width = '100%'
      img.style.height = '72vh'
      img.style.objectFit = 'contain'
      imgWrap.appendChild(img)

      const caption = document.createElement('div')
      caption.setAttribute('data-nb-lightbox-caption', '1')
      caption.style.padding = '16px 18px'
      caption.style.borderTop = '1px solid rgba(255,255,255,0.10)'
      caption.style.color = 'rgba(255,255,255,0.92)'
      caption.style.fontFamily = 'system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif'
      caption.style.fontSize = '14px'

      const capTitle = document.createElement('div')
      capTitle.setAttribute('data-nb-lightbox-cap-title', '1')
      capTitle.style.fontWeight = '700'
      const capSub = document.createElement('div')
      capSub.setAttribute('data-nb-lightbox-cap-sub', '1')
      capSub.style.marginTop = '4px'
      capSub.style.opacity = '0.75'

      caption.appendChild(capTitle)
      caption.appendChild(capSub)

      const navBtn = (dir) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.textContent = dir === 'prev' ? '‹' : '›'
        b.style.position = 'absolute'
        b.style.top = '50%'
        b.style.transform = 'translateY(-50%)'
        b.style.width = '44px'
        b.style.height = '44px'
        b.style.borderRadius = '999px'
        b.style.border = '1px solid rgba(255,255,255,0.15)'
        b.style.background = 'rgba(255,255,255,0.10)'
        b.style.color = '#fff'
        b.style.fontSize = '28px'
        b.style.cursor = 'pointer'
        b.style.zIndex = '2'
        b.style.left = dir === 'prev' ? '12px' : 'auto'
        b.style.right = dir === 'next' ? '12px' : 'auto'
        b.addEventListener('click', () => (dir === 'prev' ? prev() : next()))
        return b
      }

      const prevBtn = navBtn('prev')
      const nextBtn = navBtn('next')
      prevBtn.setAttribute('data-nb-lightbox-prev', '1')
      nextBtn.setAttribute('data-nb-lightbox-next', '1')

      panel.appendChild(top)
      panel.appendChild(prevBtn)
      panel.appendChild(nextBtn)
      panel.appendChild(imgWrap)
      panel.appendChild(caption)

      overlay.appendChild(backdrop)
      overlay.appendChild(panel)
      document.body.appendChild(overlay)

      return overlay
    }

    const render = () => {
      const o = buildOverlay()
      const img = o.querySelector('[data-nb-lightbox-img]')
      const t = o.querySelector('[data-nb-lightbox-cap-title]')
      const s = o.querySelector('[data-nb-lightbox-cap-sub]')
      const prevBtn = o.querySelector('[data-nb-lightbox-prev]')
      const nextBtn = o.querySelector('[data-nb-lightbox-next]')
      const item = state.items[state.index]
      if (!item) return
      img.src = item.src
      img.alt = item.alt || ''
      t.textContent = item.caption || ''
      s.textContent = item.subcaption || ''
      s.style.display = item.subcaption ? 'block' : 'none'
      prevBtn.style.display = state.items.length > 1 ? 'block' : 'none'
      nextBtn.style.display = state.items.length > 1 ? 'block' : 'none'
    }

    const open = (items, index) => {
      state.items = items
      state.index = Math.max(0, Math.min(items.length - 1, index || 0))
      const o = buildOverlay()
      o.style.display = 'block'
      document.body.style.overflow = 'hidden'
      render()
    }

    const close = () => {
      if (!overlay) return
      overlay.style.display = 'none'
      document.body.style.overflow = ''
    }

    const prev = () => {
      if (!state.items.length) return
      state.index = (state.index - 1 + state.items.length) % state.items.length
      render()
    }

    const next = () => {
      if (!state.items.length) return
      state.index = (state.index + 1) % state.items.length
      render()
    }

    document.addEventListener('keydown', (e) => {
      if (!overlay || overlay.style.display === 'none') return
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prev()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        next()
      }
    })

    document.addEventListener('click', (e) => {
      const t = e.target
      const tile = t && t.closest ? t.closest('[data-nb-lightbox-tile]') : null
      if (!tile) return

      e.preventDefault()

      const group = tile.getAttribute('data-nb-lightbox-group') || ''
      const idx = parseInt(tile.getAttribute('data-nb-lightbox-index') || '0', 10) || 0

      const tiles = by('[data-nb-lightbox-tile]').filter((el) => {
        try {
          return (el.getAttribute && el.getAttribute('data-nb-lightbox-group')) === String(group || '')
        } catch (_) {
          return false
        }
      })
      const items = tiles
        .map((el) => {
          const src = el.getAttribute('data-nb-lightbox-src')
          if (!src) return null
          return {
            src,
            alt: '',
            caption: el.getAttribute('data-nb-lightbox-caption') || '',
            subcaption: el.getAttribute('data-nb-lightbox-subcaption') || '',
          }
        })
        .filter(Boolean)

      if (!items.length) return
      open(items, idx)
    })
  }

  // 4) Overlays (cookie bar + floating socials)
  const initOverlays = () => {
    const parseConfig = (el) => {
      try {
        const raw = el && el.getAttribute ? (el.getAttribute('data-nb-overlay-config') || '') : ''
        if (!raw) return {}
        return JSON.parse(decodeURIComponent(String(raw)))
      } catch (_) {
        return {}
      }
    }

    const isMobile = () => {
      try {
        return window.matchMedia && window.matchMedia('(max-width: 767px)').matches
      } catch (_) {
        return false
      }
    }

    const shouldShowOnDevice = (cfg) => {
      const mobile = isMobile()
      const showOnMobile = cfg.showOnMobile !== false
      const showOnDesktop = cfg.showOnDesktop !== false
      if (mobile && !showOnMobile) return false
      if (!mobile && !showOnDesktop) return false
      return true
    }

    const show = (el) => {
      if (!el) return
      el.classList.remove('hidden')
    }
    const hide = (el) => {
      if (!el) return
      el.classList.add('hidden')
    }

    const isVisible = (el) => !!el && !el.classList.contains('hidden')

    const px = (n) => {
      const v = typeof n === 'number' && isFinite(n) ? n : 0
      return Math.max(0, Math.round(v))
    }

    const measureHeight = (el) => {
      try {
        if (!el || !isVisible(el)) return 0
        const r = el.getBoundingClientRect()
        return px(r && r.height)
      } catch {
        return 0
      }
    }

    const updateBottomStack = () => {
      try {
        const cookieEl = document.querySelector('[data-nb-overlay-type="cookie-bar"]')
        const stickyEl = document.querySelector('[data-nb-overlay-type="sticky-cta"]')

        const cookieH = measureHeight(cookieEl)
        const stickyH = measureHeight(stickyEl)

        // Cookie has higher priority and sits at bottom.
        // Sticky CTA should move above cookie when cookie is visible.
        if (stickyEl && stickyEl.style) {
          stickyEl.style.bottom = cookieH ? cookieH + 'px' : '0px'
        }

        const total = cookieH + stickyH
        if (document.documentElement && document.documentElement.style) {
          document.documentElement.style.setProperty('--nb-ov-bottom-stack', total + 'px')
        }
      } catch {
        // ignore
      }
    }

    const initCookieBar = (el) => {
      const cfg = parseConfig(el)
      if (!shouldShowOnDevice(cfg)) return hide(el)

      const version = String(cfg.consentVersion || cfg.__version || 'v1')
      const key = 'nb_cookie_consent_' + version

      try {
        if (localStorage.getItem(key)) return hide(el)
      } catch (_) {
        // ignore
      }

      const panel = el.querySelector('[data-nb-cookie-panel]')
      const btnOk = el.querySelector('[data-nb-cookie-ok]')
      const btnSettings = el.querySelector('[data-nb-cookie-settings]')
      const btnSave = el.querySelector('[data-nb-cookie-save]')
      const btnCancel = el.querySelector('[data-nb-cookie-cancel]')
      const cbAnalytics = el.querySelector('[data-nb-cookie-analytics]')
      const cbMarketing = el.querySelector('[data-nb-cookie-marketing]')

      if (cbAnalytics) cbAnalytics.checked = !!cfg.analyticsEnabledByDefault
      if (cbMarketing) cbMarketing.checked = !!cfg.marketingEnabledByDefault

      const persist = (payload) => {
        try {
          localStorage.setItem(key, JSON.stringify(payload || { v: version, ts: Date.now() }))
        } catch (_) {
          // ignore
        }
      }

      const closeAll = () => {
        hide(panel)
        hide(el)
        updateBottomStack()
      }

      const openPanel = () => {
        show(panel)
      }

      const togglePanel = () => {
        if (!panel) return
        const isOpen = !panel.classList.contains('hidden')
        if (isOpen) hide(panel)
        else show(panel)
      }

      show(el)
      updateBottomStack()

      if (btnOk) {
        btnOk.addEventListener('click', (e) => {
          e.preventDefault()
          persist({ v: version, ts: Date.now(), analytics: !!cfg.analyticsEnabledByDefault, marketing: !!cfg.marketingEnabledByDefault, mode: 'ok' })
          closeAll()
        })
      }

      if (btnSettings) {
        btnSettings.addEventListener('click', (e) => {
          e.preventDefault()
          togglePanel()
        })
      }

      if (btnCancel) {
        btnCancel.addEventListener('click', (e) => {
          e.preventDefault()
          hide(panel)
        })
      }

      if (btnSave) {
        btnSave.addEventListener('click', (e) => {
          e.preventDefault()
          persist({
            v: version,
            ts: Date.now(),
            analytics: !!(cbAnalytics && cbAnalytics.checked),
            marketing: !!(cbMarketing && cbMarketing.checked),
            mode: 'custom',
          })
          closeAll()
        })
      }

      // close panel by clicking outside panel area within cookie bar
      document.addEventListener('click', (e) => {
        const t = e.target
        if (!panel || panel.classList.contains('hidden')) return
        const inside = t && t.closest ? t.closest('[data-nb-cookie-panel], [data-nb-cookie-settings]') : null
        if (!inside) hide(panel)
      })

      // keep for future (if we add auto-open)
      void openPanel
    }

    const initFloatingSocial = (el) => {
      const cfg = parseConfig(el)
      if (!shouldShowOnDevice(cfg)) return hide(el)

      const mode = String(cfg.triggerMode || 'scroll')

      const pct = (() => {
        const raw = cfg.triggerPercent != null ? cfg.triggerPercent : cfg.triggerScrollPercent
        const n = parseFloat(String(raw != null ? raw : '20'))
        if (!isFinite(n)) return 20
        return Math.max(0, Math.min(100, n))
      })()

      const afterMs = (() => {
        const n = parseInt(String(cfg.triggerAfterMs || '0'), 10)
        return isFinite(n) && n > 0 ? n : 0
      })()

      // Bind all "scroll to top" buttons (supports multiple items).
      const btnUps = el.querySelectorAll ? el.querySelectorAll('[data-nb-social="up"]') : []
      if (btnUps && btnUps.length) {
        btnUps.forEach((btnUp: any) => {
          if (!btnUp || btnUp.__nbUpBound) return
          btnUp.__nbUpBound = true
          btnUp.addEventListener('click', (e) => {
            e.preventDefault()
            try {
              window.scrollTo({ top: 0, behavior: 'smooth' })
            } catch (_) {
              window.scrollTo(0, 0)
            }
          })
        })
      }

      // Trigger modes: immediate | time | scroll
      hide(el)
      if (mode === 'immediate') {
        show(el)
        return
      }

      if (mode === 'time' && afterMs > 0) {
        setTimeout(() => show(el), afterMs)
        return
      }

      let ticking = false
      const onScroll = () => {
        if (ticking) return
        ticking = true
        ;(window.requestAnimationFrame || setTimeout)(() => {
          ticking = false
          const doc = document.documentElement
          const scrollTop = window.scrollY || doc.scrollTop || 0
          const scrollHeight = Math.max(doc.scrollHeight || 0, document.body.scrollHeight || 0)
          const clientHeight = Math.max(doc.clientHeight || 0, window.innerHeight || 0)
          const denom = Math.max(1, scrollHeight - clientHeight)
          const curPct = (scrollTop / denom) * 100

          if (curPct >= pct) show(el)
          else hide(el)
        }, 16)
      }
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', onScroll)
      onScroll()
    }

    const initPopupModal = (el) => {
      const cfg = parseConfig(el)
      if (!shouldShowOnDevice(cfg)) return hide(el)

      const overlayId = String(el?.getAttribute?.('data-nb-overlay-id') || cfg.__overlayId || '').trim() || 'popup'
      const version = String(cfg.__version || cfg.version || 'v1')
      const autoOnce = cfg.autoOnce !== false
      const seenKey = `nb_popup_seen_${overlayId}_${version}`

      const closeBtn = el.querySelector?.('[data-nb-popup-close]')
      const backdrop = el.querySelector?.('[data-nb-popup-backdrop]')

      const lockScroll = () => {
        try {
          if (document?.documentElement) {
            if ((el as any).__nbPrevOverflow == null) (el as any).__nbPrevOverflow = document.documentElement.style.overflow || ''
            document.documentElement.style.overflow = 'hidden'
          }
        } catch {
          // ignore
        }
      }

      const unlockScroll = () => {
        try {
          if (document?.documentElement && (el as any).__nbPrevOverflow != null) {
            document.documentElement.style.overflow = String((el as any).__nbPrevOverflow || '')
          }
        } catch {
          // ignore
        }
      }

      const isOpen = () => !el.classList.contains('hidden')

      const open = (reason: string) => {
        show(el)
        lockScroll()
        try {
          el.setAttribute('data-nb-popup-open', '1')
          ;(el as any).__nbLastOpenReason = reason
        } catch {
          // ignore
        }
      }

      const close = () => {
        hide(el)
        unlockScroll()
        try {
          el.setAttribute('data-nb-popup-open', '0')
        } catch {
          // ignore
        }
      }

      if (!(el as any).__nbPopupBound) {
        ;(el as any).__nbPopupBound = true
        if (closeBtn) {
          closeBtn.addEventListener('click', (e) => {
            e.preventDefault()
            close()
          })
        }
        if (backdrop) {
          backdrop.addEventListener('click', (e) => {
            e.preventDefault()
            close()
          })
        }
        document.addEventListener('keydown', (e) => {
          if (e.key !== 'Escape') return
          if (!isOpen()) return
          e.preventDefault()
          close()
        })
      }

      const autoMs = (() => {
        const n = parseInt(String(cfg.autoOpenMs || '0'), 10)
        return isFinite(n) && n > 0 ? n : 0
      })()
      const autoScrollPct = (() => {
        const n = parseFloat(String(cfg.autoOpenScrollPercent || '0'))
        if (!isFinite(n)) return 0
        return Math.max(0, Math.min(100, n))
      })()

      const canAutoOpen = () => {
        if (!autoOnce) return true
        try {
          return !localStorage.getItem(seenKey)
        } catch {
          return true
        }
      }

      const markAutoSeen = () => {
        if (!autoOnce) return
        try {
          localStorage.setItem(seenKey, String(Date.now()))
        } catch {
          // ignore
        }
      }

      if (autoMs > 0 && !(el as any).__nbPopupAutoTimer) {
        ;(el as any).__nbPopupAutoTimer = true
        setTimeout(() => {
          if (!canAutoOpen()) return
          if (isOpen()) return
          markAutoSeen()
          open('timer')
        }, autoMs)
      }

      if (autoScrollPct > 0 && !(el as any).__nbPopupAutoScroll) {
        ;(el as any).__nbPopupAutoScroll = true
        let ticking = false
        const onScrollAuto = () => {
          if (ticking) return
          ticking = true
          ;(window.requestAnimationFrame || setTimeout)(() => {
            ticking = false
            if (!canAutoOpen()) return
            if (isOpen()) return
            const doc = document.documentElement
            const scrollTop = window.scrollY || doc.scrollTop || 0
            const scrollHeight = Math.max(doc.scrollHeight || 0, (document.body as any)?.scrollHeight || 0)
            const clientHeight = Math.max(doc.clientHeight || 0, window.innerHeight || 0)
            const denom = Math.max(1, scrollHeight - clientHeight)
            const curPct = (scrollTop / denom) * 100
            if (curPct >= autoScrollPct) {
              markAutoSeen()
              open('scroll')
            }
          }, 16)
        }
        window.addEventListener('scroll', onScrollAuto, { passive: true })
        window.addEventListener('resize', onScrollAuto)
        onScrollAuto()
      }

      const autoExitIntent = cfg.autoOpenExitIntent === true
      const autoExitPriority = (() => {
        const n = parseInt(String(cfg.autoOpenExitIntentPriority || '0'), 10)
        return isFinite(n) ? n : 0
      })()

      const ensureExitIntentGlobal = () => {
        if ((window as any).__nbExitIntentBound) return
        ;(window as any).__nbExitIntentBound = true

        let hasFinePointer = true
        try {
          hasFinePointer = !!window.matchMedia?.('(pointer: fine)')?.matches
        } catch {
          hasFinePointer = true
        }
        if (!hasFinePointer) return

        document.addEventListener('mouseout', (e: any) => {
          try {
            if ((window as any).__nbExitIntentFired) return

            const to: any = e?.relatedTarget || e?.toElement
            if (to) return

            const y = typeof e?.clientY === 'number' ? e.clientY : null
            if (y == null || y > 0) return

            const list: any[] = (window as any).__nbExitIntentCandidates
            if (!Array.isArray(list) || list.length === 0) return

            let best: any = null
            for (const c of list) {
              if (!c) continue
              try {
                if (c.isOpen?.()) continue
                if (c.canAutoOpen && !c.canAutoOpen()) continue
              } catch {
                continue
              }
              if (!best || (c.priority || 0) > (best.priority || 0)) best = c
            }
            if (!best?.open) return

            ;(window as any).__nbExitIntentFired = true
            try {
              best.markAutoSeen?.()
            } catch {
              // ignore
            }
            try {
              best.open('exit-intent')
            } catch {
              // ignore
            }
          } catch {
            // ignore
          }
        })
      }

      if (autoExitIntent && !(el as any).__nbPopupAutoExitIntent) {
        ;(el as any).__nbPopupAutoExitIntent = true
        if (!Array.isArray((window as any).__nbExitIntentCandidates)) (window as any).__nbExitIntentCandidates = []
        ;(window as any).__nbExitIntentCandidates.push({
          priority: autoExitPriority,
          open,
          isOpen,
          canAutoOpen,
          markAutoSeen,
        })
        ensureExitIntentGlobal()
      }

      ;(el as any).__nbPopupOpen = open
      ;(el as any).__nbPopupClose = close
    }

    const initPopupEmbed = (el) => initPopupModal(el)

    const bindLeadForm = (form: any, cfg: any) => {
      if (!form) return
      if ((form as any).__nbLeadBound) return
      ;(form as any).__nbLeadBound = true

      const statusEl = form.querySelector?.('[data-nb-lead-status]') as any
      const successEl = form.querySelector?.('[data-nb-lead-success]') as any
      const submitBtn = form.querySelector?.('button[type="submit"]') as any

      const setStatus = (t) => {
        try {
          if (statusEl) statusEl.textContent = String(t || '')
        } catch {
          // ignore
        }
      }

      const showSuccess = () => {
        try {
          if (successEl) successEl.classList.remove('hidden')
          const hideNodes = Array.from(form.querySelectorAll?.('.nb-lead-label, .nb-lead-consent') || [])
          hideNodes.forEach((n) => {
            try {
              ;(n as any).style.display = 'none'
            } catch {
              // ignore
            }
          })
          if (submitBtn) submitBtn.style.display = 'none'
        } catch {
          // ignore
        }
      }

      const sanitizePhoneMask = (raw: any): string => {
        const s0 = String(raw ?? '')
          .trim()
          .slice(0, 80)
        if (!s0) return ''
        const safe = s0.replace(/[^0-9#9+()\-\s]/g, '')
        const placeholders = (safe.match(/[9#]/g) || []).length
        if (placeholders < 3) return ''
        return safe
      }

      const formatDigitsByMask = (digitsRaw: any, maskRaw: any): string => {
        let digits = String(digitsRaw || '').replace(/\D+/g, '')
        const mask = String(maskRaw || '')
        if (!digits) return ''

        if (/^\s*\+\s*7/.test(mask)) {
          if (digits.length === 11 && (digits[0] === '7' || digits[0] === '8')) digits = digits.slice(1)
          if (digits.length > 10) digits = digits.slice(-10)
        }

        let out = ''
        let di = 0
        for (let i = 0; i < mask.length; i++) {
          const ch = mask[i]
          const isSlot = ch === '9' || ch === '#'
          if (isSlot) {
            if (di >= digits.length) break
            out += digits[di++]
          } else {
            if (digits.length > 0) out += ch
          }
        }
        return out
      }

      const bindPhoneMask = (maskRaw: any) => {
        const defaultMask = sanitizePhoneMask(maskRaw)
        let nodes: any[] = []
        try {
          nodes = Array.from(form.querySelectorAll?.('input[data-nb-phone], input[type="tel"], input[inputmode="tel"], input[autocomplete="tel"]') || [])
        } catch {
          nodes = []
        }
        for (const inp of nodes) {
          if (!inp) continue
          let rawInputMask = ''
          try {
            rawInputMask = String(inp.getAttribute?.('data-nb-mask') || '').trim()
          } catch {
            rawInputMask = ''
          }

          const mask = sanitizePhoneMask(rawInputMask) || defaultMask
          if (!mask) continue

          if ((inp as any).__nbMaskBound && String((inp as any).__nbMaskBound) === String(mask)) continue
          ;(inp as any).__nbMaskBound = String(mask)
          try {
            inp.maxLength = mask.length
          } catch {
            // ignore
          }

          const apply = () => {
            try {
              inp.value = formatDigitsByMask(String(inp.value || ''), mask)
            } catch {
              // ignore
            }
          }
          inp.addEventListener('input', apply)
          inp.addEventListener('blur', apply)
          apply()
        }
      }

      // Bind phone mask early (during input).
      // Note: even if form-level mask is empty, per-input data-nb-mask may exist.
      try {
        const pmInit = String(form.getAttribute?.('data-nb-phone-mask') || cfg.phoneMask || '').trim()
        bindPhoneMask(pmInit)
      } catch {
        // ignore
      }

      const disable = (v) => {
        try {
          if (submitBtn) submitBtn.disabled = !!v
        } catch {
          // ignore
        }
      }

      const val = (name) => {
        try {
          const el0 = form.querySelector?.(`[name="${CSS.escape(String(name))}"]`) as any
          return String(el0?.value || '').trim()
        } catch {
          return ''
        }
      }

      const collectFields = () => {
        const fields: Record<string, string> = {}
        const labels: Record<string, string> = {}
        let anyFilled = false

        let nodes: any[] = []
        try {
          nodes = Array.from(form.querySelectorAll?.('input[name], textarea[name], select[name]') || [])
        } catch {
          nodes = []
        }

        for (const el0 of nodes) {
          if (!el0?.getAttribute) continue
          const name = String(el0.getAttribute('name') || '').trim()
          if (!name || name === 'company') continue

          const isConsent = name === 'nb_consent' || !!el0.getAttribute('data-nb-consent')

          const tag = String(el0.tagName || '').toLowerCase()
          const type = String(el0.type || '').toLowerCase()

          if (tag === 'input' && (type === 'submit' || type === 'button' || type === 'hidden' || type === 'file')) continue

          if (isConsent) {
            const label0 = String(el0.getAttribute('data-nb-field-label') || '').trim() || 'Согласие'
            const isRequired0 = !!el0.required
            if (isRequired0) {
              const missing0 = !el0.checked
              if (missing0) return { fields, labels, anyFilled, firstMissing: { name, label: label0 } }
            }
            continue
          }

          const label = String(el0.getAttribute('data-nb-field-label') || '').trim()
          if (label) labels[name] = label

          let v = ''
          if (tag === 'input' && type === 'checkbox') {
            v = el0.checked ? String(el0.value && el0.value !== 'on' ? el0.value : 'Да') : ''
          } else if (tag === 'input' && type === 'radio') {
            if (!el0.checked) continue
            v = String(el0.value || '').trim()
          } else if (tag === 'select' && el0.multiple) {
            const selected: string[] = []
            const opts = Array.from(el0.options || [])
            for (const opt of opts) {
              if (opt?.selected) selected.push(String(opt.value || opt.text || '').trim())
            }
            v = selected.join(', ').trim()
          } else {
            v = String(el0.value || '').trim()
          }

          fields[name] = v
          if (v) anyFilled = true

          // Required validation (manual because we preventDefault)
          const isRequired = !!el0.required
          if (isRequired) {
            const missing = tag === 'input' && type === 'checkbox' ? !el0.checked : !String(v || '').trim()
            if (missing) {
              return { fields, labels, anyFilled, firstMissing: { name, label } }
            }
          }
        }

        return { fields, labels, anyFilled, firstMissing: null as any }
      }

      form.addEventListener('submit', async (e) => {
        e.preventDefault()

        const formKey = String(form.getAttribute?.('data-nb-form-key') || cfg.formKey || '').trim()
        let submitUrl = String(form.getAttribute?.('data-nb-form-url') || cfg.submitUrl || '').trim()
        if (submitUrl.includes('__forms_api.php')) {
          // Legacy endpoint migration (old exports/projects).
          try {
            const u = new URL(submitUrl)
            if (u.pathname.endsWith('/__forms_api.php') || u.pathname === '/__forms_api.php') {
              u.pathname = u.pathname.replace(/__forms_api\.php$/, '__auth_api.php')
              u.search = 'action=formSubmit'
              u.hash = ''
              submitUrl = u.toString()
            }
          } catch {
            submitUrl = submitUrl.replace(/__forms_api\.php(\?.*)?$/, '__auth_api.php?action=formSubmit')
          }
        }
        if (!formKey || !submitUrl) {
          setStatus('Форма не настроена')
          return
        }


        const hp = val('company')
        if (hp) {
          // Honeypot: pretend success, do not send.
          setStatus('')
          showSuccess()
          return
        }

        const collected = collectFields()
        if (collected?.firstMissing?.name) {
          const missingLabel = String(collected.firstMissing.label || collected.firstMissing.name || '').trim()
          setStatus(missingLabel ? `Заполните поле: ${missingLabel}` : 'Заполните обязательные поля')
          try {
            const elFocus = form.querySelector?.(`[name="${CSS.escape(String(collected.firstMissing.name))}"]`) as any
            elFocus?.focus?.()
          } catch {
            // ignore
          }
          return
        }

        if (!collected?.anyFilled) {
          setStatus('Заполните хотя бы одно поле')
          return
        }

        disable(true)
        setStatus('Отправляем…')

        try {
          const payload = {
            action: 'formSubmit',
            formKey,
            fields: collected?.fields || {},
            fieldLabels: collected?.labels || {},
            pageUrl: String(location?.href || ''),
            referrer: String(document?.referrer || ''),
          }

          const res = await fetch(submitUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })

          let json: any = null
          try {
            json = await res.json()
          } catch {
            json = null
          }

          if (!res.ok || !json?.ok) {
            const err = String(json?.error || `http_${res.status}`)
            if (res.status === 429 || err === 'rate_limited') {
              setStatus('Слишком часто. Попробуйте позже.')
            } else {
              setStatus('Не удалось отправить. Попробуйте позже.')
            }
            disable(false)
            return
          }

          setStatus('')
          showSuccess()

          // Lead accepted, but could be delivered to 0 Telegram subscribers.
          // This usually means the formKey is not connected to Telegram.
          if (typeof json?.sent === 'number' && json.sent <= 0) {
            setStatus('Заявка принята, но Telegram не подключен для этой формы.')
          }
        } catch {
          setStatus('Не удалось отправить. Проверьте интернет.')
          disable(false)
        }
      })
    }

    const initLeadForm = (el) => {
      const cfg = parseConfig(el)
      const form = el?.tagName === 'FORM' ? el : (el.querySelector?.('[data-nb-lead-form]') as any)
      if (!form) return
      bindLeadForm(form, cfg)
    }

    const initLeadFormsInRoot = (root: any) => {
      if (!root?.querySelectorAll) return
      const cfg = parseConfig(root)
      let forms: any[] = []
      try {
        forms = Array.from(root.querySelectorAll('[data-nb-lead-form]') || [])
      } catch {
        forms = []
      }
      for (const f of forms) bindLeadForm(f, cfg)
    }

    const initStickyCta = (el) => {
      const cfg = parseConfig(el)
      if (!shouldShowOnDevice(cfg)) return hide(el)

      const overlayId = String(el?.getAttribute?.('data-nb-overlay-id') || cfg.__overlayId || '').trim() || 'sticky'
      const closedKey = `nb_sticky_closed_${overlayId}`

      const closeBtn = el.querySelector?.('[data-nb-sticky-close]')

      const isClosed = () => {
        try {
          return !!localStorage.getItem(closedKey)
        } catch {
          return false
        }
      }

      const markClosed = () => {
        try {
          localStorage.setItem(closedKey, String(Date.now()))
        } catch {
          // ignore
        }
      }

      const open = (reason: string) => {
        if (isClosed()) return
        show(el)
        updateBottomStack()
        ;(el as any).__nbStickyReason = reason
      }

      const close = (reason: string) => {
        hide(el)
        updateBottomStack()
        ;(el as any).__nbStickyCloseReason = reason
        if (cfg.closeable !== false) markClosed()
      }

      if (!(el as any).__nbStickyBound) {
        ;(el as any).__nbStickyBound = true
        if (closeBtn) {
          closeBtn.addEventListener('click', (e) => {
            e.preventDefault()
            close('button')
          })
        }
      }

      const afterMs = (() => {
        const n = parseInt(String(cfg.triggerAfterMs || '0'), 10)
        return isFinite(n) && n > 0 ? n : 0
      })()
      const scrollPct = (() => {
        const n = parseFloat(String(cfg.triggerScrollPercent || '0'))
        if (!isFinite(n)) return 0
        return Math.max(0, Math.min(100, n))
      })()

      hide(el)
      updateBottomStack()
      if (isClosed()) return

      if (afterMs > 0 && !(el as any).__nbStickyTimer) {
        ;(el as any).__nbStickyTimer = true
        setTimeout(() => open('timer'), afterMs)
      }

      if (scrollPct > 0 && !(el as any).__nbStickyScroll) {
        ;(el as any).__nbStickyScroll = true
        let ticking = false
        const onScroll = () => {
          if (ticking) return
          ticking = true
          ;(window.requestAnimationFrame || setTimeout)(() => {
            ticking = false
            if (isClosed()) return
            const doc = document.documentElement
            const scrollTop = window.scrollY || doc.scrollTop || 0
            const scrollHeight = Math.max(doc.scrollHeight || 0, (document.body as any)?.scrollHeight || 0)
            const clientHeight = Math.max(doc.clientHeight || 0, window.innerHeight || 0)
            const denom = Math.max(1, scrollHeight - clientHeight)
            const curPct = (scrollTop / denom) * 100
            if (curPct >= scrollPct) open('scroll')
          }, 16)
        }
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', onScroll)
        onScroll()
      }
    }

    // Delegated links: href="#nb-popup:<id>" opens popup overlay
    if (!(document as any).__nbPopupDelegated) {
      ;(document as any).__nbPopupDelegated = true
      document.addEventListener('click', (e) => {
        const t: any = e.target
        if (!t || !t.closest) return

        const trigger = t.closest('[data-nb-overlay-open]')
        const findPopupById = (id0: string) => {
          if (!id0) return null
          const qEmbed = `[data-nb-overlay-id="${CSS.escape(id0)}"][data-nb-overlay-type="popup-embed"]`
          const qModal = `[data-nb-overlay-id="${CSS.escape(id0)}"][data-nb-overlay-type="popup-modal"]`
          const qLead = `[data-nb-overlay-id="${CSS.escape(id0)}"][data-nb-overlay-type="popup-lead-form"]`
          return (document.querySelector(qEmbed) || document.querySelector(qModal) || document.querySelector(qLead)) as any
        }

        if (trigger?.getAttribute) {
          const id0 = String(trigger.getAttribute('data-nb-overlay-open') || '').trim()
          if (id0) {
            const popup = findPopupById(id0)
            if (popup?.__nbPopupOpen) {
              e.preventDefault()
              popup.__nbPopupOpen('attr')
              return
            }
          }
        }

        const a = t.closest('a[href^="#nb-popup:"]')
        if (!a?.getAttribute) return
        const href = String(a.getAttribute('href') || '').trim()
        const m = href.match(/^#nb-popup:([A-Za-z0-9_-]+)$/)
        if (!m) return
        const id = String(m[1] || '').trim()
        if (!id) return
        const popup = findPopupById(id)
        if (!popup?.__nbPopupOpen) return
        e.preventDefault()
        popup.__nbPopupOpen('link')
      })
    }

    const nodes = by('[data-nb-overlay-type]')
    nodes.forEach((el) => {
      const type = el.getAttribute('data-nb-overlay-type')
      if (type === 'cookie-bar') initCookieBar(el)
      if (type === 'floating-social') initFloatingSocial(el)
      if (type === 'popup-modal') initPopupModal(el)
      if (type === 'popup-embed') initPopupEmbed(el)
      if (type === 'popup-lead-form') {
        initPopupModal(el)
        initLeadFormsInRoot(el)
      }
      if (type === 'sticky-cta') initStickyCta(el)
    })

    // Also bind lead forms placed directly in the page (blocks).
    initLeadFormsInRoot(document)

    // Initial + responsive updates
    updateBottomStack()
    window.addEventListener('resize', () => updateBottomStack())
  }

  // 2.6) Pricing calculator: checkboxes + qty -> total
  const initPricingCalculators = () => {
    const roots = by('[data-nb-pricing-calc]')
    if (!roots.length) return

    const parseNumber = (raw) => {
      const s = String(raw == null ? '' : raw).trim()
      if (!s) return 0
      const cleaned = s.replace(/[^0-9.,\-]/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '')
      const n = parseFloat(cleaned)
      return isFinite(n) ? n : 0
    }

    const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

    const fmtMoney = (n) => {
      const v = Math.round(n || 0)
      try {
        return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(v)
      } catch (_) {
        return String(v)
      }
    }

    const setBtnActive = (btn, active) => {
      if (!btn) return
      try {
        btn.setAttribute('aria-pressed', active ? 'true' : 'false')
      } catch (_) {}

      const clsOn = btn.getAttribute('data-cls-on')
      const clsOff = btn.getAttribute('data-cls-off')
      if (clsOn && clsOff) btn.className = active ? clsOn : clsOff

      // Переключаем inline стили (для активной кнопки периода)
      const styleOn = btn.getAttribute('data-style-on') || ''
      const styleOff = btn.getAttribute('data-style-off') || ''
      btn.style.cssText = active ? styleOn : styleOff
    }

    const recalc = (root) => {
      const currency = String(root.getAttribute('data-currency') || '₽')
      const period = String(root.getAttribute('data-period') || root.getAttribute('data-period-id') || 'oneTime')

      let total = 0

      const items = by('[data-nb-calc-item]', root)
      items.forEach((row) => {
        const id = String(row.getAttribute('data-nb-calc-item') || '').trim()
        if (!id) return

        const chk = root.querySelector('[data-nb-calc-check="' + id + '"]')
        const enabled = chk ? !!chk.checked : true

        const kind = String(row.getAttribute('data-kind') || '').trim()
        const qtyInput = root.querySelector('[data-nb-calc-qty="' + id + '"]')
        const hasQty = !!qtyInput || kind === 'qty'

        const unitPrice = (() => {
          const p = row.getAttribute('data-price-' + period)
          if (p != null && String(p).trim() !== '') return parseNumber(p)
          return parseNumber(row.getAttribute('data-price') || '0')
        })()

        const qty = hasQty ? clamp(parseNumber(qtyInput ? qtyInput.value : row.getAttribute('data-qty') || '1'), 0, 999999) : 1
        const line = enabled ? unitPrice * (hasQty ? qty : 1) : 0
        if (enabled) total += line

        const st = root.querySelector('[data-nb-calc-subtotal="' + id + '"]')
        if (st) st.textContent = enabled && line > 0 ? (fmtMoney(line) + ' ' + currency) : '—'

        const priceTextNode = row.querySelector('[data-nb-calc-price-text]')
        if (priceTextNode) {
          const pt = row.getAttribute('data-price-text-' + period)
          if (pt != null && String(pt).trim() !== '') {
            priceTextNode.textContent = String(pt)
          } else {
            priceTextNode.textContent = fmtMoney(unitPrice) + ' ' + currency
          }
        }
      })

      // Pricing cards/tables: обновляем текстовые цены в карточках планов
      const plans = by('[data-nb-calc-plan]', root)
      plans.forEach((plan) => {
        const priceTextEl = plan.querySelector('[data-nb-calc-price-text]')
        if (priceTextEl) {
          const pt = plan.getAttribute('data-price-text-' + period)
          if (pt != null && String(pt).trim() !== '') {
            priceTextEl.textContent = String(pt)
          }
        }
        const oldPriceEl = plan.querySelector('[data-nb-calc-old-price-text]')
        if (oldPriceEl) {
          const opt = plan.getAttribute('data-old-price-text-' + period)
          if (opt != null && String(opt).trim() !== '') {
            oldPriceEl.textContent = String(opt)
            oldPriceEl.style.display = ''
          } else {
            oldPriceEl.style.display = 'none'
          }
        }
      })

      const totalEl = root.querySelector('[data-nb-calc-total]')
      if (totalEl) totalEl.textContent = fmtMoney(total) + ' ' + currency
    }

    roots.forEach((root) => {
      if (!root || root.__nbCalcBound) return
      root.__nbCalcBound = true

      // bind qty +/-
      by('[data-nb-calc-inc]', root).forEach((btn) => {
        if (btn.__nbCalcIncBound) return
        btn.__nbCalcIncBound = true
        btn.addEventListener('click', (e) => {
          e.preventDefault()
          const id = btn.getAttribute('data-nb-calc-inc') || ''
          const input = root.querySelector('[data-nb-calc-qty="' + id + '"]')
          if (!input) return
          const row = root.querySelector('[data-nb-calc-item="' + id + '"]')
          const step = Math.max(1, parseNumber(row ? row.getAttribute('data-step') : '1'))
          const next = parseNumber(input.value) + step
          input.value = String(next)
          recalc(root)
        })
      })
      by('[data-nb-calc-dec]', root).forEach((btn) => {
        if (btn.__nbCalcDecBound) return
        btn.__nbCalcDecBound = true
        btn.addEventListener('click', (e) => {
          e.preventDefault()
          const id = btn.getAttribute('data-nb-calc-dec') || ''
          const input = root.querySelector('[data-nb-calc-qty="' + id + '"]')
          if (!input) return
          const row = root.querySelector('[data-nb-calc-item="' + id + '"]')
          const step = Math.max(1, parseNumber(row ? row.getAttribute('data-step') : '1'))
          const next = Math.max(0, parseNumber(input.value) - step)
          input.value = String(next)
          recalc(root)
        })
      })

      // bind inputs
      by('input', root).forEach((inp) => {
        if (inp.__nbCalcInputBound) return
        inp.__nbCalcInputBound = true
        inp.addEventListener('input', () => recalc(root))
        inp.addEventListener('change', () => recalc(root))
      })

      // period buttons
      const periodBtns = by('[data-nb-calc-period-btn]', root)
      periodBtns.forEach((btn) => {
        if (btn.__nbCalcPeriodBound) return
        btn.__nbCalcPeriodBound = true
        btn.addEventListener('click', (e) => {
          e.preventDefault()
          const pid = String(btn.getAttribute('data-nb-calc-period-btn') || '').trim()
          if (!pid) return
          root.setAttribute('data-period', pid)
          by('[data-nb-calc-period-btn]', root).forEach((b) => setBtnActive(b, b === btn))
          recalc(root)
        })

        const pid = String(btn.getAttribute('data-nb-calc-period-btn') || '').trim()
        const cur = String(root.getAttribute('data-period') || '')
        setBtnActive(btn, pid && cur && pid === cur)
      })

      // initial
      recalc(root)
    })
  }

  const initCounters = () => {
    const nodes = by('[data-nb-counter="true"], [data-nb-counter]')
    if (!nodes.length) return
    const prefersReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const formatNumber = (value, format, decimals) => {
      const safeDecimals = Math.max(0, Math.min(3, parseInt(decimals || '0', 10) || 0))
      if (format === 'compact') {
        return new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: safeDecimals }).format(value)
      }
      return new Intl.NumberFormat('ru-RU', { minimumFractionDigits: safeDecimals, maximumFractionDigits: safeDecimals }).format(value)
    }

    const animateEl = (el) => {
      const animateFlag = String(el.getAttribute('data-count-animate') || '')
      if (animateFlag === '0' || animateFlag === 'false') return
      const to = parseFloat(el.getAttribute('data-count-to') || '0') || 0
      const prefix = el.getAttribute('data-count-prefix') || ''
      const suffix = el.getAttribute('data-count-suffix') || ''
      const format = el.getAttribute('data-count-format') || 'default'
      const decimals = el.getAttribute('data-count-decimals') || '0'
      const duration = parseInt(el.getAttribute('data-count-duration') || '1200', 10) || 1200
      let start = null

      const tick = (now) => {
        if (!start) start = now
        const progress = Math.min(1, (now - start) / duration)
        const current = to * progress
        el.textContent = '' + prefix + formatNumber(current, format, decimals) + suffix
        if (progress < 1) requestAnimationFrame(tick)
      }

      requestAnimationFrame(tick)
    }

    nodes.forEach((el) => {
      if (el.getAttribute('data-nb-counter-animated') === 'true') return
      el.setAttribute('data-nb-counter-animated', 'true')
      if (prefersReduce) return
      animateEl(el)
    })
  }

  const boot = () => {
    revealFallback()
    initMenus()
    initAriaControlAccordions()
    initPricingTableMobileAccordions()
    initProductsCatalogFilters()
    initLightbox()
    initOverlays()
    initPricingCalculators()
    initCounters()
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true })
  } else {
    boot()
  }
*/
}

export async function exportSiteZipFromBrowser({
  project,
  siteUrl,
  renderPageHtml,
  onProgress,
  options,
}: {
  project: Project
  siteUrl?: string
  renderPageHtml: (pageId: string) => Promise<string>
  onProgress?: (p: SiteZipExportProgress) => void
  options?: {
    includeUnpublishedPages?: boolean
    includeAnalytics?: boolean
    fontMode?: SiteZipFontMode
  }
}) {
  const report = (p: SiteZipExportProgress) => {
    try {
      onProgress?.({ ...p, percent: Math.max(0, Math.min(100, Math.round(p.percent))) })
    } catch {
      // ignore
    }
  }

  report({ step: 'prepare', percent: 0, message: 'Подготовка…' })

  const includeUnpublishedPages = !!options?.includeUnpublishedPages
  const includeAnalytics = options?.includeAnalytics !== false
  const fontMode: SiteZipFontMode = OFFLINE_ONLY_BUILD
    ? 'offline-only'
    : options?.fontMode === 'offline-only'
      ? 'offline-only'
      : 'offline+online'

  // 1) preload all nb-asset refs into objectURLs (so renderers show images)
  const ids = collectAssetIdsFromProject(project)
  const usedIds = new Set(ids)
  const assetStore = useAssetStore.getState()

  report({
    step: 'preload-assets',
    percent: 5,
    message: ids.length ? `Подгружаю медиа: ${ids.length}` : 'Медиа в проекте не найдено',
    details: { current: 0, total: ids.length },
  })

  let loaded = 0
  for (const id of ids) {
    await assetStore.registerFromDb(id)
    loaded++
    if (loaded % 3 === 0 || loaded === ids.length) {
      const pct = 5 + (ids.length ? (loaded / ids.length) * 10 : 10)
      report({ step: 'preload-assets', percent: pct, message: 'Подгружаю медиа…', details: { current: loaded, total: ids.length } })
    }
  }
  // allow react renders to see updated store
  await sleep(50)

  // reverse map objectURL -> id (used to convert blob:... back to nb-asset://...)
  const reverse: Record<string, string> = {}
  for (const [id, url] of Object.entries(useAssetStore.getState().assetUrls || {})) {
    if (url) reverse[url] = id
  }

  // 2) read dist template and gather dist assets
  report({ step: 'read-template', percent: 18, message: 'Читаю шаблон сборки…' })
  const { text: distIndex } = await fetchFirstOkText(['/dist/index.html', '/index.html', '/'])

  const zip = new JSZip()

  report({ step: 'copy-dist-assets', percent: 22, message: 'Копирую CSS/JS из сборки…' })
  await addDistAssetsToZip(zip, distIndex)

  // Embed online fonts used by globalDesign into the ZIP (optional).
  report({ step: 'copy-dist-assets', percent: 24, message: 'Добавляю шрифты (офлайн)…' })
  let embeddedFonts: { cssPath: string } = { cssPath: '' }
  const onlineFontsDetected = fontMode === 'offline-only' ? [] : collectOnlineFontsFromGlobalDesign(project)

  // Add self-hosted bundled fonts selected in global design (heading/base) and only the needed weights.
  const bundledSelfHosted = await addBundledSelfHostedFontsToZip(zip, project, (msg) => {
    report({ step: 'copy-dist-assets', percent: 24, message: `Добавляю офлайн-шрифты… ${msg}` })
  })

  if (fontMode === 'offline-only') {
    if (onlineFontsDetected.length) {
      report({
        step: 'copy-dist-assets',
        percent: 24,
        message: '⚠️ Режим «только офлайн»: онлайн-шрифты не добавляются. Для 100% совпадения выберите офлайн-шрифты в пресетах.',
      })
    }
  } else {
    embeddedFonts = await addOnlineFontsToZip(zip, onlineFontsDetected)
    if (onlineFontsDetected.length && !embeddedFonts.cssPath) {
      report({
        step: 'copy-dist-assets',
        percent: 24,
        message: '⚠️ Онлайн-шрифты недоступны: в ZIP будут фолбэки. Выберите офлайн-шрифты в пресетах.',
      })
    }
  }

  // 2.5) Add our lightweight runtime script (static site helper)
  zip.file('site.js', await siteRuntimeJs())

  // 3) export project assets (IndexedDB) as physical files
  report({ step: 'copy-project-assets', percent: 35, message: 'Добавляю медиа проекта…' })
  const metas = (await listAssets()).filter((m) => usedIds.has(m.id))
  const assetFileById: Record<string, string> = {}
  const responsiveImages = new Map<string, ResponsiveEntry>()
  const avifSupported = await supportsCanvasMime('image/avif')
  let exportedAssets = 0
  for (const meta of metas) {
    const rec = await getAssetBlob(meta.id)
    if (!rec) continue
    const ext = guessExt({ mime: rec.mime, name: rec.name }) || 'bin'
    const fileName = `${rec.id}.${ext}`
    assetFileById[rec.id] = fileName
    const srcZipPath = `assets/nb/${fileName}`
    zip.file(srcZipPath, rec.blob)

    // Responsive variants for raster images (used in exported HTML via <picture>)
    try {
      const entry = await createResponsiveEntry({
        zip,
        blob: rec.blob,
        fileName,
        targetMaxSides: [480, 768, 1024, 1440, 1920],
        qualityWebp: 0.82,
        qualityAvif: 0.58,
        avifSupported,
      })
      if (entry) responsiveImages.set(srcZipPath, entry)
    } catch {
      // ignore image optimization issues
    }

    exportedAssets++
    if (exportedAssets % 3 === 0 || exportedAssets === metas.length) {
      const pct = 35 + (metas.length ? (exportedAssets / metas.length) * 15 : 15)
      report({
        step: 'copy-project-assets',
        percent: pct,
        message: 'Добавляю медиа проекта…',
        details: { current: exportedAssets, total: metas.length },
      })
    }
  }

  // 3.5) export public root assets referenced by project/template (e.g. /favicon.svg, /4.jpg)
  report({ step: 'copy-public-assets', percent: 52, message: 'Копирую картинки/иконки (публичные файлы)…' })
  const base = new URL('/', window.location.href)
  const publicUrls = new Set<string>()

  // From template head/body (favicon, icons, etc.)
  for (const u of extractSameOriginRootUrlsFromHtml(distIndex)) {
    const clean = stripQueryAndHash(u)
    if (isLikelyPublicFilePath(clean)) publicUrls.add(clean)
  }
  // From project content (simple heuristic)
  for (const u of collectPublicRootFilesFromProject(project)) publicUrls.add(u)

  const publicList = [...publicUrls]
  let copiedPublic = 0
  for (const u of publicList) {
    try {
      const abs = new URL(u, base).toString()
      const buf = await fetchArrayBuffer(abs)
      const outPath = stripQueryAndHash(u).replace(/^\//, '')
      if (outPath && !outPath.startsWith('..')) {
        zip.file(outPath, buf)

        // Responsive variants for raster public images (e.g. /1.jpg)
        try {
          if (isRasterImagePath(outPath)) {
            const ext = String(outPath).split('.').pop() || ''
            const mime = extToMime(ext)
            const blob = new Blob([buf], { type: mime })
            const entry = await createResponsiveEntry({
              zip,
              blob,
              fileName: outPath.replace(/\//g, '_'),
              targetMaxSides: [480, 768, 1024, 1440, 1920],
              qualityWebp: 0.82,
              qualityAvif: 0.58,
              avifSupported,
            })
            if (entry) responsiveImages.set(outPath, entry)
          }
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore missing public files
    }
    copiedPublic++
    if (copiedPublic % 5 === 0 || copiedPublic === publicList.length) {
      const pct = 52 + (publicList.length ? (copiedPublic / publicList.length) * 3 : 3)
      report({ step: 'copy-public-assets', percent: pct, message: 'Копирую публичные файлы…', details: { current: copiedPublic, total: publicList.length } })
    }
  }

  // 3.6) Custom favicon (generated) overrides default template icons
  const favCfg = normalizeFaviconConfig(project)
  if (favCfg) {
    report({ step: 'copy-public-assets', percent: 55, message: 'Генерирую фавикон…' })
    try {
      zip.file('favicon.svg', buildFaviconSvg(favCfg))

      const p32 = await renderFaviconPng(favCfg, 32)
      if (p32) {
        zip.file('favicon-32x32.png', p32)
        zip.file('favicon.ico', p32)
      }
      const p16 = await renderFaviconPng(favCfg, 16)
      if (p16) zip.file('favicon-16x16.png', p16)
      const p180 = await renderFaviconPng(favCfg, 180)
      if (p180) zip.file('apple-touch-icon.png', p180)
      const p192 = await renderFaviconPng(favCfg, 192)
      if (p192) zip.file('android-chrome-192x192.png', p192)
      const p512 = await renderFaviconPng(favCfg, 512)
      if (p512) zip.file('android-chrome-512x512.png', p512)

      const settings: any = (project as any)?.settings || {}
      const siteTitle = String(settings.siteTitle || project.projectName || 'Website').trim() || 'Website'
      const manifest = {
        name: siteTitle,
        short_name: siteTitle.slice(0, 12) || siteTitle,
        icons: [
          { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
        theme_color: favCfg.bgColor,
        background_color: favCfg.bgColor,
        display: 'standalone',
      }
      zip.file('site.webmanifest', JSON.stringify(manifest, null, 2))
    } catch {
      // ignore favicon generation issues; export should still succeed
    }
  }

  // 3.7) Export README + support icons
  report({ step: 'copy-public-assets', percent: 56, message: 'Добавляю инструкцию по размещению…' })
  try {
    zip.file('README.html', buildExportReadmeHtml({ project, siteUrl: String(siteUrl || '') }))
    zip.file('README.md', buildExportReadmeMd({ project, siteUrl: String(siteUrl || '') }))
  } catch {
    // ignore README generation failures
  }

  // 4) build pages
  report({ step: 'render-pages', percent: 55, message: 'Рендерю страницы…' })
  const pages = Array.isArray((project as any)?.pages) ? (project as any).pages : []
  const exportPages = includeUnpublishedPages ? pages : pages.filter((p: any) => p?.published !== false)

  // Force static render mode for blocks that normally rely on IntersectionObserver.
  // This prevents hidden (opacity-0) content in exported HTML.
  const prevExportFlag = (window as any).__NB_STATIC_EXPORT__
  ;(window as any).__NB_STATIC_EXPORT__ = true

  // Map slugs to output directories for internal link rewriting
  const settings: any = (project as any)?.settings || {}
  const exportMode = String(settings.exportMode || 'portable')
  const linkToIndexHtml = exportMode !== 'pretty'

  const pagePathBySlug: Record<string, string> = {}
  for (let i = 0; i < exportPages.length; i++) {
    const p = exportPages[i]
    const dir = i === 0 ? '' : sanitizeDir(String(p?.slug || ''))
    const key = String(p?.slug || '').trim().replace(/^\/+/, '').replace(/\/+$/g, '')
    if (i === 0) pagePathBySlug[''] = linkToIndexHtml ? 'index.html' : ''
    if (key) {
      pagePathBySlug[key] = linkToIndexHtml ? (dir ? `${dir}/index.html` : 'index.html') : (dir ? `${dir}/` : '')
    }
  }

  const searchIndex: Array<{ id: string; title: string; url: string; text: string }> = []

  try {
    const overlaysHtml = buildOverlaysExportHtml(project)
    const globalDesign = buildGlobalDesignHeadSnippet(project)

    // Make button hover animation work without relying on JS execution.
    // (CSS uses attribute selectors like [data-button-animation="..."] .global-button:hover)
    const effectsForExport: any = (project as any)?.globalDesign?.effects || {}
    const buttonAnimationRaw = String(effectsForExport?.buttonAnimation ?? '').trim()
    const allowedButtonAnimations = new Set([
      'hvr-grow',
      'hvr-shrink',
      'hvr-pulse',
      'hvr-pulse-grow',
      'hvr-bounce-in',
      'hvr-float',
      'hvr-sink',
      'hvr-bob',
      'hvr-wobble-horizontal',
    ])
    const safeButtonAnimation =
      buttonAnimationRaw && buttonAnimationRaw !== 'none' && allowedButtonAnimations.has(buttonAnimationRaw) ? buttonAnimationRaw : ''

    const surfaceMotionEnabled = (effectsForExport as any).enableSurfaceTransitions !== false
    for (let i = 0; i < exportPages.length; i++) {
      const p = exportPages[i]
      const pageDir = i === 0 ? '' : sanitizeDir(String(p.slug || `page-${i + 1}`))

    let bodyHtml = await renderPageHtml(String(p.id))
    bodyHtml = mapObjectUrlsBackToAssetRefs(bodyHtml, reverse)

    const text = stripHtmlToText(bodyHtml)
    if (text) {
      const url = pageDir
        ? `/${pageDir}/${linkToIndexHtml ? 'index.html' : ''}`.replace(/\/index\.html$/, '/index.html')
        : (linkToIndexHtml ? '/index.html' : '/')
      searchIndex.push({
        id: String(p?.id || pageDir || 'index'),
        title: derivePageTitle(p),
        url,
        text,
      })
    }

    // NOTE: public file URLs are exported above (project/template scan). We still rewrite them in HTML.

    // Use dist template, but strip scripts and inject body
    let html = stripScripts(distIndex)

    // Ensure export runtime flags are present even if JS is blocked/disabled.
    html = setOrRemoveAttrOnHtmlTag(html, 'data-button-animation', safeButtonAnimation)
    html = setOrRemoveAttrOnHtmlTag(html, 'data-nb-surface-motion', surfaceMotionEnabled ? '1' : '')

    // ensure root exists and inject
    // The dist template may already include a prerendered SEO fallback inside #root.
    // For exported pages we must fully replace it (and avoid duplicate #root).
    const replaced = tryReplaceRootDivContent(html, bodyHtml)
    html = replaced.html
    if (!replaced.replaced) {
      html = html.replace(/<body\b[^>]*>/i, (m) => `${m}\n<div id="root">\n${bodyHtml}\n</div>\n`)
    }

    // rewrite dist assets paths to relative and nb-asset refs
    html = rewriteDistAssetPaths(html, pageDir)
    html = rewriteNbAssetRefs(html, pageDir, assetFileById)

    // inject overlays (global layer) BEFORE rewriting root URLs
    if (overlaysHtml) {
      const rxBodyClose = /<\/body\s*>/i
      if (rxBodyClose.test(html)) html = html.replace(rxBodyClose, `\n${overlaysHtml}\n</body>`)
      else html = `${html}\n${overlaysHtml}\n`
    }

    // overlays are injected after the first rewrite pass, so re-run it
    html = rewriteNbAssetRefs(html, pageDir, assetFileById)

    // rewrite absolute root URLs (/file.jpg, /favicon.svg, and internal /slug links)
    html = rewriteRootUrlsToRelative(html, pageDir, pagePathBySlug, linkToIndexHtml)

    // make exported HTML максимально совместимым с открытием из файловой системы
    html = stripCrossorigin(html)

  // Responsive images: wrap <img> into <picture> with AVIF/WebP srcset when available
  html = upgradeImgsToResponsivePictures(html, pageDir, responsiveImages)

    // Add lightweight runtime script (static helper)
    const prefix = relPrefix(pageDir)
    const runtimeTag = `\n<script defer src="${escapeHtml(prefix)}site.js"></script>\n`
    const rxBodyClose2 = /<\/body\s*>/i
    if (rxBodyClose2.test(html)) html = html.replace(rxBodyClose2, `${runtimeTag}</body>`)
    else html = `${html}${runtimeTag}`

    // SEO/analytics/verification + custom head/body
    // settings already defined above
    const baseUrl = String(settings.siteUrl || '').trim().replace(/\/+$/g, '')
    const canonicalUrl = baseUrl
      ? linkToIndexHtml
        ? buildAbsPageUrl({ baseUrl, dir: pageDir, linkToIndexHtml: true })
        : buildAbsPageUrl({ baseUrl, dir: pageDir, linkToIndexHtml: false })
      : ''
    const extras = buildHeadExtras({ project, page: p, canonicalUrl, includeAnalytics })
    html = injectHeadAndBody({ templateHtml: html, headHtml: extras.headHtml, bodyHtml: extras.bodyHtml })

    // Head extras may contain nb-asset:// refs (og:image, logo in JSON-LD, etc.).
    // Rewrite them after injection so exported HTML references real files.
    html = rewriteNbAssetRefs(html, pageDir, assetFileById)

    // Apply global design styles + offline fonts (after head injections).
    const headParts: string[] = []
    if (embeddedFonts.cssPath) headParts.push(`<link rel="stylesheet" href="${escapeHtml(prefix + embeddedFonts.cssPath)}">`)

    for (const cssPath of bundledSelfHosted.cssPaths || []) {
      headParts.push(`<link rel="stylesheet" href="${escapeHtml(prefix + cssPath)}">`)
    }

    const customFontsCss = buildCustomFontsCssForExport(project, assetFileById, prefix)
    if (customFontsCss) headParts.push(`<style id="nb-custom-fonts">${customFontsCss}</style>`)
    if (globalDesign.head) headParts.push(globalDesign.head)
    if (headParts.length) html = appendToHead(html, headParts.join('\n'))

    // Apply global design runtime flags (e.g. data-button-animation)
    if (globalDesign.body) {
      const rxBodyClose3 = /<\/body\s*>/i
      if (rxBodyClose3.test(html)) html = html.replace(rxBodyClose3, `\n${globalDesign.body}\n</body>`)
      else html = `${html}\n${globalDesign.body}\n`
    }

    // page lang
    const lang = String((project as any)?.settings?.language || 'ru').trim() || 'ru'
    html = html.replace(/<html\b[^>]*>/i, (m) => {
      if (/\blang=/.test(m)) return m.replace(/\blang=["'][^"']*["']/, `lang="${escapeHtml(lang)}"`)
      return m.replace(/<html/i, `<html lang="${escapeHtml(lang)}"`)
    })

    // CSS performance: preload styles early + minimal critical CSS
    html = injectStylesheetPreloadsToHead(html)
    html = injectCriticalCssToHead(html)

    // Image performance (portable file:// safe): lazy by default, eager + preload for the first image.
    const optimized = optimizeImagesInExportHtml(html)
    html = optimized.html
    if (optimized.firstSrc) {
      html = injectImagePreloadToHead(html, optimized.firstSrc)
    }

    // Lazy-load embeds as well (e.g. YouTube iframes)
    html = optimizeIframesInExportHtml(html)

    // Hard guarantee: offline-only export should have zero traces of online fonts.
    if (fontMode === 'offline-only') {
      html = await stripOnlineFontsFromHtml(html)
    }

    const outPath = pageDir ? `${pageDir}/index.html` : 'index.html'
    zip.file(outPath, html)

    const pct = 55 + (exportPages.length ? ((i + 1) / exportPages.length) * 25 : 25)
      report({
        step: 'render-pages',
        percent: pct,
        message: `Рендерю страницы…`,
        details: { current: i + 1, total: exportPages.length },
      })
    }

    // 4.9) Add minimal 404.html (universal) so hosts can show a friendly page for missing URLs.
    try {
      const pageDir = ''
      const prefix = ''

      let html404 = stripScripts(distIndex)

      // Ensure export runtime flags are present even if JS is blocked/disabled.
      html404 = setOrRemoveAttrOnHtmlTag(html404, 'data-button-animation', safeButtonAnimation)
      html404 = setOrRemoveAttrOnHtmlTag(html404, 'data-nb-surface-motion', surfaceMotionEnabled ? '1' : '')

      // Avoid SEO confusion on 404 pages
      html404 = stripLinkRel(html404, 'canonical')
      html404 = stripMetaByProperty(html404, 'og:url')

      const homeHref = linkToIndexHtml ? './index.html' : './'
      const body404 = [
        '<div class="min-h-screen bg-snow flex items-center justify-center px-4">',
        '  <div class="w-full max-w-xl nb-surface border border-light-gray bg-white shadow-nordic p-8 text-center">',
        '    <div class="text-3xl nb-h1 text-night">404</div>',
        '    <div class="mt-2 text-night nb-strong">Страница не найдена</div>',
        '    <div class="mt-3 text-sm text-slate">Возможно, ссылка устарела или страница ещё не создана.</div>',
        `    <div class="mt-6"><a class="nb-cta global-button inline-flex items-center justify-center" href="${escapeHtml(homeHref)}">На главную</a></div>`,
        '  </div>',
        '</div>',
      ].join('\n')

      // Ensure root exists and inject 404 body
      const replaced404 = tryReplaceRootDivContent(html404, body404)
      html404 = replaced404.html
      if (!replaced404.replaced) {
        html404 = html404.replace(/<body\b[^>]*>/i, (m) => `${m}\n<div id="root">\n${body404}\n</div>\n`)
      }

      // Assets paths
      html404 = rewriteDistAssetPaths(html404, pageDir)
      html404 = rewriteNbAssetRefs(html404, pageDir, assetFileById)
      html404 = rewriteRootUrlsToRelative(html404, pageDir, pagePathBySlug, linkToIndexHtml)
      html404 = stripCrossorigin(html404)

      // Add lightweight runtime script
      const runtimeTag = `\n<script defer src="${escapeHtml(prefix)}site.js"></script>\n`
      const rxBodyClose2 = /<\/body\s*>/i
      if (rxBodyClose2.test(html404)) html404 = html404.replace(rxBodyClose2, `${runtimeTag}</body>`)
      else html404 = `${html404}${runtimeTag}`

      // Minimal head: noindex + title (keep icons/css from distIndex)
      html404 = appendToHead(
        html404,
        ['<meta name="robots" content="noindex,nofollow">', '<title>404 — Страница не найдена</title>'].join('\n')
      )

      // Apply global design styles + offline fonts (match regular pages)
      const headParts: string[] = []
      if (embeddedFonts.cssPath) headParts.push(`<link rel="stylesheet" href="${escapeHtml(prefix + embeddedFonts.cssPath)}">`)

      for (const cssPath of bundledSelfHosted.cssPaths || []) {
        headParts.push(`<link rel="stylesheet" href="${escapeHtml(prefix + cssPath)}">`)
      }

      const customFontsCss = buildCustomFontsCssForExport(project, assetFileById, prefix)
      if (customFontsCss) headParts.push(`<style id="nb-custom-fonts">${customFontsCss}</style>`)
      if (globalDesign.head) headParts.push(globalDesign.head)
      if (headParts.length) html404 = appendToHead(html404, headParts.join('\n'))

      if (globalDesign.body) {
        const rxBodyClose3 = /<\/body\s*>/i
        if (rxBodyClose3.test(html404)) html404 = html404.replace(rxBodyClose3, `\n${globalDesign.body}\n</body>`)
        else html404 = `${html404}\n${globalDesign.body}\n`
      }

      // Keep language consistent
      const lang = String((project as any)?.settings?.language || 'ru').trim() || 'ru'
      html404 = html404.replace(/<html\b[^>]*>/i, (m) => {
        if (/\blang=/.test(m)) return m.replace(/\blang=["'][^"']*["']/, `lang="${escapeHtml(lang)}"`)
        return m.replace(/<html/i, `<html lang="${escapeHtml(lang)}"`)
      })

      html404 = injectStylesheetPreloadsToHead(html404)
      html404 = injectCriticalCssToHead(html404)

      if (fontMode === 'offline-only') {
        html404 = await stripOnlineFontsFromHtml(html404)
      }

      zip.file('404.html', html404)
    } catch {
      // ignore 404 generation failures; export should still succeed
    }
  } finally {
    (window as any).__NB_STATIC_EXPORT__ = prevExportFlag
  }

  if (searchIndex.length) {
    const indexPayload = {
      version: 1,
      generatedAt: new Date().toISOString(),
      pages: searchIndex,
    }
    zip.file('search-index.json', JSON.stringify(indexPayload, null, 2))
  }

  // 5) Add nordic-template.json for re-import capability
  report({ step: 'write-seo-files', percent: 80, message: 'Добавляю файл проекта для импорта…' })
  const templateJson = JSON.stringify(sanitizeProjectForSerialization(project as any), null, 2)
  zip.file('nordic-template.json', templateJson)

  // 6) sitemap/robots
  report({ step: 'write-seo-files', percent: 82, message: 'Файлы SEO (robots/sitemap)…' })
  const baseUrl = String(siteUrl || (project as any)?.settings?.siteUrl || '').trim()
  if (baseUrl) {
    const sitemap = buildSitemapXml({ siteUrl: baseUrl, project, linkToIndexHtml })
    if (sitemap) zip.file('sitemap.xml', sitemap)
    zip.file('robots.txt', buildRobotsTxt({ siteUrl: baseUrl, project }))

    const llms = buildLlmsTxt({ siteUrl: baseUrl, project, linkToIndexHtml })
    if (llms) zip.file('llms.txt', llms)
  }

  report({ step: 'zip', percent: 90, message: 'Собираю ZIP…' })
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 9 } })
  report({ step: 'done', percent: 100, message: 'Готово' })
  return blob
}
