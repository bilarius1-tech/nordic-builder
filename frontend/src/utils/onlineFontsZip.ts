import JSZip from 'jszip'
import type { Project } from '@/types'
import { resolveTokensFromGlobalDesign } from '@utils/designTokens'
import { fontCacheGetBlob, fontCacheGetText, fontCachePutBlob, fontCachePutText } from '@utils/fontCacheDb'
import { listBundledFontFamilies } from '@/generated/fontManifest'

function extractFirstFontFamilyName(raw: unknown): string | null {
  const v = String(raw ?? '').trim()
  if (!v) return null
  if (v.startsWith('var(')) return null

  const first = v.split(',')[0]?.trim() ?? ''
  const unquoted = first.replace(/^['"]+|['"]+$/g, '').trim()
  return unquoted || null
}

function djb2Hex(s: string) {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i)
  return (h >>> 0).toString(16)
}

async function fetchText(url: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`)
  return await res.text()
}

async function fetchArrayBuffer(url: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`)
  return await res.arrayBuffer()
}

const OFFLINE_BUNDLED_FONTS = new Set(listBundledFontFamilies().map((s: string) => String(s || '').trim()).filter(Boolean))

function isBundledFontName(raw: string) {
  const s = String(raw || '').trim()
  return OFFLINE_BUNDLED_FONTS.has(s)
}

function collectCustomFontNames(project: Project): Set<string> {
  const gd: any = (project as any)?.globalDesign
  const fonts = Array.isArray(gd?.fonts) ? gd.fonts : []
  return new Set(fonts.map((f: any) => String(f?.name || '').trim()).filter(Boolean))
}

export function collectOnlineFontsFromGlobalDesign(project: Project): string[] {
  const gd: any = (project as any)?.globalDesign
  if (!gd) return []

  const customFontNames = collectCustomFontNames(project)
  const tokens = resolveTokensFromGlobalDesign(gd as any)

  const fontsToLoad: string[] = []
  const headingName = extractFirstFontFamilyName(tokens.typography.fontHeading)
  const baseName = extractFirstFontFamilyName(tokens.typography.fontBase)
  if (headingName && !fontsToLoad.includes(headingName)) fontsToLoad.push(headingName)
  if (baseName && !fontsToLoad.includes(baseName)) fontsToLoad.push(baseName)

  return fontsToLoad.filter((f) => !isBundledFontName(f) && !customFontNames.has(f))
}

export async function addOnlineFontsToZip(zip: JSZip, fonts: string[]) {
  if (!__NB_ENABLE_GOOGLE_FONTS__) return { cssPath: '' }
  const css2Origin = String(__NB_GOOGLE_FONTS_CSS2_ORIGIN__ || '').trim()
  const staticOrigin = String(__NB_GOOGLE_FONTS_STATIC_ORIGIN__ || '').trim()
  if (!css2Origin || !staticOrigin) return { cssPath: '' }

  const uniqueFonts = [...new Set((fonts || []).map((f) => String(f || '').trim()).filter(Boolean))]
  if (!uniqueFonts.length) return { cssPath: '' }

  const fontQuery = uniqueFonts.map((f) => `${f.replace(/ /g, '+')}:wght@300;400;500;600;700;800`).join('&family=')
  const url = `${css2Origin}/css2?family=${fontQuery}&display=swap&subset=cyrillic,cyrillic-ext,latin`

  let cssText = ''
  let fromCache = false
  try {
    cssText = await fetchText(url)
    await fontCachePutText(url, cssText)
  } catch {
    const cached = await fontCacheGetText(url)
    if (!cached) return { cssPath: '' }
    cssText = cached
    fromCache = true
  }

  const fontDir = 'fonts'
  const escapeRegExp = (s: string) => String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const rx = new RegExp(`url\\((${escapeRegExp(staticOrigin)}\\/[^)]+)\\)`, 'g')

  const downloads: Array<{ srcUrl: string; outName: string }> = []
  let m: RegExpExecArray | null
  while ((m = rx.exec(cssText))) {
    const srcUrl = String(m[1] || '').trim()
    if (!srcUrl) continue
    const extMatch = srcUrl.match(/\.(woff2|woff|ttf|otf)(?:\?|$)/i)
    const ext = (extMatch?.[1] || 'woff2').toLowerCase()
    const outName = `${djb2Hex(srcUrl)}.${ext}`
    downloads.push({ srcUrl, outName })
  }

  const seen = new Set<string>()
  for (const d of downloads) {
    if (seen.has(d.srcUrl)) continue
    seen.add(d.srcUrl)
    try {
      let buf: ArrayBuffer | null = null

      if (!fromCache) {
        try {
          buf = await fetchArrayBuffer(d.srcUrl)
          await fontCachePutBlob(d.srcUrl, new Blob([buf]))
        } catch {
          buf = null
        }
      }

      if (!buf) {
        const cachedBlob = await fontCacheGetBlob(d.srcUrl)
        if (cachedBlob) buf = await cachedBlob.arrayBuffer()
      }

      if (buf) zip.file(`${fontDir}/${d.outName}`, buf)
    } catch {
      // ignore
    }
  }

  let rewritten = cssText
  for (const d of downloads) {
    rewritten = rewritten.split(d.srcUrl).join(`./${d.outName}`)
  }
  zip.file(`${fontDir}/fonts.css`, rewritten)

  return { cssPath: `${fontDir}/fonts.css` }
}

export function stripOnlineFontsFromHtml(html: string) {
  let out = String(html || '')

  // Remove known injected link by id
  out = out.replace(/<link\b[^>]*\bid\s*=\s*(["'])nb-google-fonts\1[^>]*>\s*/gi, '')

  // Remove direct css2 links
  out = out.replace(/<link\b[^>]*href\s*=\s*(["'])https?:\/\/fonts\.googleapis\.com\/[^"']*\1[^>]*>\s*/gi, '')

  return out
}
