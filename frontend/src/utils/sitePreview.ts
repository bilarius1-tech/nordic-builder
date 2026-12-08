import JSZip from 'jszip'

const isExternalRef = (ref: string) => /^(?:https?:|mailto:|tel:|data:|blob:|#|javascript:)/i.test(ref)

const normalizePath = (p: string) => String(p || '').replace(/^\/+/, '').replace(/\/$/, '')

const resolvePath = (ref: string, basePath: string) => {
  try {
    const baseDir = basePath.replace(/[^/]+$/, '')
    const base = `https://preview.local/${baseDir}`
    const u = new URL(ref, base)
    return normalizePath(u.pathname)
  } catch {
    return ''
  }
}

const mapToBlob = (p: string, map: Record<string, string>) => {
  if (!p) return ''
  const direct = map[p]
  if (direct) return direct
  const withSlash = p.endsWith('/') ? p : `${p}/`
  if (map[withSlash]) return map[withSlash]
  const indexPath = `${withSlash}index.html`
  if (map[indexPath]) return map[indexPath]
  return ''
}

const rewriteAttrUrls = (html: string, attr: string, pagePath: string, map: Record<string, string>) => {
  const rx = new RegExp(`\\b${attr}=(['"])([^'"]+)\\1`, 'gi')
  return html.replace(rx, (m, q, raw) => {
    const ref = String(raw || '').trim()
    if (!ref || isExternalRef(ref)) return m
    const p = resolvePath(ref, pagePath)
    const blob = mapToBlob(p, map)
    if (!blob) return m
    return `${attr}=${q}${blob}${q}`
  })
}

const rewriteCssUrls = (html: string, pagePath: string, map: Record<string, string>) => {
  return html.replace(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi, (m, raw) => {
    const ref = String(raw || '').trim()
    if (!ref || isExternalRef(ref)) return m
    const p = resolvePath(ref, pagePath)
    const blob = mapToBlob(p, map)
    if (!blob) return m
    return `url(${blob})`
  })
}

const rewriteSrcset = (html: string, pagePath: string, map: Record<string, string>) => {
  return html.replace(/\bsrcset=(['"])([^'"]+)\1/gi, (m, q, raw) => {
    const srcset = String(raw || '').trim()
    if (!srcset) return m
    const parts = srcset.split(',').map((p) => p.trim()).filter(Boolean)
    const next = parts.map((part) => {
      const seg = part.split(/\s+/)
      const ref = seg[0]
      if (!ref || isExternalRef(ref)) return part
      const p = resolvePath(ref, pagePath)
      const blob = mapToBlob(p, map)
      if (!blob) return part
      seg[0] = blob
      return seg.join(' ')
    })
    return `srcset=${q}${next.join(', ')}${q}`
  })
}

function rewriteHtmlForPreview(html: string, pagePath: string, map: Record<string, string>) {
  let out = String(html || '')
  out = rewriteAttrUrls(out, 'href', pagePath, map)
  out = rewriteAttrUrls(out, 'src', pagePath, map)
  out = rewriteAttrUrls(out, 'data-nb-lightbox-src', pagePath, map)
  out = rewriteSrcset(out, pagePath, map)
  out = rewriteCssUrls(out, pagePath, map)
  return out
}

export async function openPreviewFromZipBlob(blob: Blob, entryPath = 'index.html') {
  const zip = await JSZip.loadAsync(blob)
  const files = Object.keys(zip.files).filter((k) => !zip.files[k].dir)

  const blobUrlByPath: Record<string, string> = {}

  // First pass: non-HTML files
  for (const path of files) {
    if (path.toLowerCase().endsWith('.html')) continue
    const file = zip.file(path)
    if (!file) continue
    const data = await file.async('blob')
    blobUrlByPath[normalizePath(path)] = URL.createObjectURL(data)
  }

  // Second pass: HTML with rewritten links
  for (const path of files) {
    if (!path.toLowerCase().endsWith('.html')) continue
    const file = zip.file(path)
    if (!file) continue
    const html = await file.async('text')
    const rewritten = rewriteHtmlForPreview(html, normalizePath(path), blobUrlByPath)
    const htmlBlob = new Blob([rewritten], { type: 'text/html' })
    blobUrlByPath[normalizePath(path)] = URL.createObjectURL(htmlBlob)
  }

  const entryKey = normalizePath(entryPath) || 'index.html'
  const url = blobUrlByPath[entryKey] || blobUrlByPath['index.html'] || Object.values(blobUrlByPath)[0]
  if (!url) throw new Error('preview_no_entry')

  window.open(url, '_blank', 'noopener,noreferrer')
}
