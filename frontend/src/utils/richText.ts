import xss, { FilterXSS } from 'xss'

function escapeHtmlText(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const richTextFilter = new FilterXSS({
  whiteList: {
    p: [],
    h1: [],
    h2: [],
    h3: [],
    h4: [],
    h5: [],
    h6: [],
    br: [],
    strong: [],
    b: [],
    em: [],
    i: [],
    u: [],
    span: ['style'],
    font: ['color', 'style'],
    ul: [],
    ol: [],
    li: [],
    a: ['href', 'target', 'rel'],
  },
  stripIgnoreTag: true,
  stripIgnoreTagBody: ['script', 'style'],
  onTagAttr(tag, name, value) {
    if ((tag === 'span' || tag === 'font') && name === 'style') {
      const styleRaw = String(value || '')
      const colorMatch = styleRaw.match(/(^|;)\s*color\s*:\s*([^;]+)/i)
      const backgroundColorMatch = styleRaw.match(/(^|;)\s*background-color\s*:\s*([^;]+)/i)
      const fontFamilyMatch = styleRaw.match(/(^|;)\s*font-family\s*:\s*([^;]+)/i)
      const fontStyleMatch = styleRaw.match(/(^|;)\s*font-style\s*:\s*([^;]+)/i)
      const fontWeightMatch = styleRaw.match(/(^|;)\s*font-weight\s*:\s*([^;]+)/i)
      const textDecorationMatch = styleRaw.match(/(^|;)\s*text-decoration\s*:\s*([^;]+)/i)
      const textDecorationLineMatch = styleRaw.match(/(^|;)\s*text-decoration-line\s*:\s*([^;]+)/i)

      const parts: string[] = []

      if (colorMatch?.[2]) {
        const colorValue = String(colorMatch[2]).trim()
        const safeColor = /^(#[0-9a-f]{3,8}|rgba?\([^)]{1,64}\)|hsla?\([^)]{1,64}\)|[a-z]{3,20}|var\(--[a-z0-9-]+\))$/i.test(colorValue)
        if (safeColor) parts.push(`color:${escapeHtmlText(colorValue)}`)
      }

      if (backgroundColorMatch?.[2]) {
        const bgValue = String(backgroundColorMatch[2]).trim()
        const safeBg = /^(#[0-9a-f]{3,8}|rgba?\([^)]{1,64}\)|hsla?\([^)]{1,64}\)|[a-z]{3,20}|var\(--[a-z0-9-]+\))$/i.test(bgValue)
        if (safeBg) parts.push(`background-color:${escapeHtmlText(bgValue)}`)
      }

      if (fontFamilyMatch?.[2]) {
        const fontFamilyValue = String(fontFamilyMatch[2]).trim()
        const safeFontFamily =
          fontFamilyValue.length <= 160 &&
          /^(?:var\(--[a-z0-9-]+\)|[a-z0-9 _"'\-,]{1,80})(?:\s*,\s*(?:var\(--[a-z0-9-]+\)|[a-z0-9 _"'\-,]{1,80}))*$/i.test(
            fontFamilyValue,
          )
        if (safeFontFamily) parts.push(`font-family:${escapeHtmlText(fontFamilyValue)}`)
      }

      if (fontStyleMatch?.[2]) {
        const v = String(fontStyleMatch[2]).trim().toLowerCase()
        if (v === 'italic' || v === 'normal' || v === 'oblique') parts.push(`font-style:${escapeHtmlText(v)}`)
      }

      if (fontWeightMatch?.[2]) {
        const vRaw = String(fontWeightMatch[2]).trim().toLowerCase()
        if (vRaw === 'normal' || vRaw === 'bold' || vRaw === 'bolder' || vRaw === 'lighter') {
          parts.push(`font-weight:${escapeHtmlText(vRaw)}`)
        } else {
          const n = Number(vRaw)
          if (Number.isFinite(n) && n >= 100 && n <= 900 && n % 50 === 0) parts.push(`font-weight:${String(n)}`)
        }
      }

      // Underline is the main needed decoration; keep it minimal.
      const td = (textDecorationMatch?.[2] || textDecorationLineMatch?.[2])
      if (td) {
        const v = String(td).toLowerCase()
        if (v.includes('underline')) parts.push('text-decoration:underline')
        else if (v.includes('none')) parts.push('text-decoration:none')
      }

      if (parts.length === 0) return ''
      return `style="${parts.join(';')}"`
    }
    if (tag === 'font' && name === 'color') {
      const colorValue = String(value || '').trim()
      const safeColor = /^(#[0-9a-f]{3,8}|rgba?\([^)]{1,64}\)|hsla?\([^)]{1,64}\)|[a-z]{3,20}|var\(--[a-z0-9-]+\))$/i.test(colorValue)
      if (!safeColor) return ''
      return `color="${escapeHtmlText(colorValue)}"`
    }
    if (tag === 'a' && name === 'href') {
      const href = String(value || '').trim()
      // Block javascript: and other dangerous protocols
      if (/^\s*javascript:/i.test(href)) return ''
      return `href="${escapeHtmlText(href)}"`
    }
    if (tag === 'a' && (name === 'target' || name === 'rel')) {
      // We control these ourselves in onTag below.
      return ''
    }
    return undefined
  },
  onTag(tag, html) {
    if (tag === 'a') {
      const hrefMatch = html.match(/href\s*=\s*"([^"]*)"/i)
      const href = hrefMatch?.[1] ? String(hrefMatch[1]) : ''
      const isExternal = /^https?:\/\//i.test(href)
      const target = isExternal ? ' target="_blank"' : ''
      const rel = isExternal ? ' rel="nofollow noopener noreferrer"' : ''

      // Ensure <a ...> has safe rel/target when external
      if (html.startsWith('<a')) {
        const noTargetRel = html
          .replace(/\s+target\s*=\s*"[^"]*"/gi, '')
          .replace(/\s+rel\s*=\s*"[^"]*"/gi, '')
        return noTargetRel.replace('<a', `<a${target}${rel}`)
      }
    }

    return undefined
  },
})

export function sanitizeRichTextHtml(input: string): string {
  return richTextFilter.process(String(input ?? ''))
}

/**
 * Normalizes legacy plain-text (with \n\n paragraphs) into safe HTML.
 * If input already looks like HTML, it is just sanitized.
 */
export function ensureRichTextHtml(input: string): string {
  const raw = String(input ?? '').trim()
  if (!raw) return ''

  const looksLikeHtml = /<\s*\w+[\s>]/.test(raw)
  if (looksLikeHtml) return sanitizeRichTextHtml(raw)

  const escaped = escapeHtmlText(raw)
  const paragraphs = escaped
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/\n/g, '<br/>')}</p>`)
    .join('')

  return sanitizeRichTextHtml(paragraphs)
}

export function stripRichTextToPlainText(input: string): string {
  const html = ensureRichTextHtml(input)
  // Cheap fallback: strip tags. Good enough for search/indexing.
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
}

export default xss
