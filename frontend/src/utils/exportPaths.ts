export function relPrefix(fromDir: string) {
  const cleaned = String(fromDir || '').replace(/^\/+|\/+$/g, '')
  if (!cleaned) return ''
  const depth = cleaned.split('/').filter(Boolean).length
  return '../'.repeat(depth)
}

export function sanitizeDir(slug: string) {
  const s = String(slug || '').trim()
  const cleaned = s
    .toLowerCase()
    .replace(/[^a-z0-9\-/]+/g, '-')
    .replace(/\/+$/g, '')
    .replace(/^\/+/, '')
    .replace(/-+/g, '-')
    .replace(/\/+/g, '/')
  return cleaned
}

export function stripQueryAndHash(u: string) {
  const s = String(u)
  const q = s.indexOf('?')
  const h = s.indexOf('#')
  const cut = [q, h]
    .filter((x) => x >= 0)
    .sort((a, b) => a - b)[0]
  return cut === undefined ? s : s.slice(0, cut)
}

export function isLikelyPublicFilePath(p: string) {
  const lower = String(p || '').toLowerCase()
  return /\.(png|jpe?g|webp|avif|gif|svg|ico|json|webmanifest|xml|txt|pdf)$/i.test(lower)
}

export function rewriteRootUrlsToRelative(
  html: string,
  pageDir: string,
  pagePathBySlug: Record<string, string>,
  linkToIndexHtml: boolean
) {
  const prefix = relPrefix(pageDir)
  const rootPrefix = prefix || './'

  // 1) Rewrite internal page links (/slug -> prefix + slug/)
  let out = String(html).replace(/\bhref=(['"])\/(?!assets\/)([^"']*)\1/gi, (m, q, raw) => {
    const href = `/${String(raw || '')}`
    const cut = (() => {
      const qi = href.indexOf('?')
      const hi = href.indexOf('#')
      const c = [qi, hi].filter((x) => x >= 0).sort((a, b) => a - b)[0]
      return c === undefined ? -1 : c
    })()
    const base = cut >= 0 ? href.slice(0, cut) : href
    const suffix = cut >= 0 ? href.slice(cut) : ''
    const clean = stripQueryAndHash(base)

    // Home
    if (clean === '/' || clean === '/index' || clean === '/index/') {
      return linkToIndexHtml ? `href=${q}${rootPrefix}index.html${suffix}${q}` : `href=${q}${rootPrefix}${suffix}${q}`
    }

    // Known page slug
    const key = clean.replace(/^\/+/, '').replace(/\/+$/g, '')
    if (key && pagePathBySlug[key]) {
      return `href=${q}${prefix}${pagePathBySlug[key]}${suffix}${q}`
    }

    // 2) If looks like a static file, make it relative file path
    if (clean.startsWith('/') && isLikelyPublicFilePath(clean)) {
      return `href=${q}${rootPrefix}${clean.slice(1)}${q}`
    }

    // fallback: keep absolute
    return m
  })

  // 3) Rewrite src="/file" and url(/file) (non-assets) to relative paths
  out = out
    .replace(/\bsrc=(['"])\/(?!assets\/)([^"']+)\1/gi, (_m, q, p) => {
      const clean = stripQueryAndHash(`/${String(p || '')}`)
      return `src=${q}${rootPrefix}${clean.slice(1)}${q}`
    })
    .replace(/\bdata-nb-lightbox-src=(['"])\/(?!assets\/)([^"']+)\1/gi, (_m, q, p) => {
      const clean = stripQueryAndHash(`/${String(p || '')}`)
      return `data-nb-lightbox-src=${q}${rootPrefix}${clean.slice(1)}${q}`
    })
    .replace(/\bdata-nb-lightbox-src=(['"])\/assets\/([^"']+)\1/gi, (_m, q, p) => {
      const clean = stripQueryAndHash(`/assets/${String(p || '')}`)
      return `data-nb-lightbox-src=${q}${rootPrefix}${clean.slice(1)}${q}`
    })
    .replace(/url\(\s*['"]?\/(?!assets\/)([^'")]+)['"]?\s*\)/gi, (_m, p) => {
      const clean = stripQueryAndHash(`/${String(p || '')}`)
      return `url(${rootPrefix}${clean.slice(1)})`
    })

  return out
}
