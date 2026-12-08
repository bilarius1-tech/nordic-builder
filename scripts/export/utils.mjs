/**
 * Общие утилиты для экспорта блоков в статический HTML
 */

import xss from 'xss'

// ====================================
// HTML / Text utilities
// ====================================

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function sanitizeHtml(html) {
  return xss(String(html || ''), {
    whiteList: {
      a: ['href', 'target', 'rel', 'class', 'style'],
      b: [], strong: [], i: [], em: [], u: [],
      br: [], p: ['class', 'style'],
      span: ['class', 'style'],
      div: ['class', 'style'],
      ul: ['class'], ol: ['class'], li: ['class'],
      h1: ['class', 'style'], h2: ['class', 'style'],
      h3: ['class', 'style'], h4: ['class', 'style'],
      h5: ['class', 'style'], h6: ['class', 'style'],
      blockquote: ['class', 'style'],
      img: ['src', 'alt', 'class', 'style', 'loading', 'width', 'height'],
    },
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style'],
  })
}

export function stripQueryHash(u) {
  const raw = String(u || '')
  const idxQ = raw.indexOf('?')
  const idxH = raw.indexOf('#')
  const cut = idxQ === -1 ? idxH : idxH === -1 ? idxQ : Math.min(idxQ, idxH)
  return cut === -1 ? raw : raw.slice(0, cut)
}

// ====================================
// Style utilities
// ====================================

export function styleObjToString(obj) {
  if (!obj || typeof obj !== 'object') return ''
  return Object.entries(obj)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => {
      const prop = k.replace(/([A-Z])/g, '-$1').toLowerCase()
      const val = typeof v === 'number' && !['opacity', 'zIndex', 'fontWeight', 'lineHeight'].includes(k)
        ? `${v}px`
        : v
      return `${prop}:${val}`
    })
    .join(';')
}

export function clampInt(value, min, max, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  const i = Math.round(n)
  return Math.max(min, Math.min(max, i))
}

// ====================================
// Link utilities
// ====================================

export function pickHref(link) {
  if (!link) return ''
  if (typeof link === 'string') return link.trim()
  const href = String(link?.href || '').trim()
  return href
}

export function pickTarget(link) {
  if (!link) return ''
  if (typeof link === 'string') return /^https?:\/\//i.test(link.trim()) ? '_blank' : ''
  const t = String(link?.target || '').trim()
  if (t === '_blank') return '_blank'
  return ''
}

export function normalizeLink(link) {
  if (!link) return { href: '', target: '' }
  if (typeof link === 'string') {
    const href = link.trim()
    return { href, target: /^https?:\/\//i.test(href) ? '_blank' : '' }
  }

  const href = String(link?.href || '').trim()
  if (!href || String(link?.kind || '') === 'none') return { href: '', target: '' }

  const kind = String(link?.kind || '')
  let finalHref = href
  
  if (kind === 'phone') {
    const raw = href.replace(/^tel:/i, '').replace(/\s+/g, '').trim()
    finalHref = raw ? `tel:${raw}` : ''
  } else if (kind === 'email') {
    const raw = href.replace(/^mailto:/i, '').trim()
    finalHref = raw ? `mailto:${raw}` : ''
  } else if (kind === 'scroll') {
    const raw = href.replace(/^#/, '').trim()
    finalHref = raw ? `#${raw}` : ''
  } else if (kind === 'popup') {
    // Preferred: #nb-popup:<id>
    const m = href.match(/^#nb-popup:([A-Za-z0-9_-]+)$/)
    if (m) finalHref = `#nb-popup:${m[1]}`
    else {
      const m2 = href.match(/^(?:nb-popup:|popup:)([A-Za-z0-9_-]+)$/)
      finalHref = m2 ? `#nb-popup:${m2[1]}` : ''
    }
  }

  const target = String(link?.target || '') === '_blank' || /^https?:\/\//i.test(href) ? '_blank' : ''
  return { href: finalHref, target }
}

export function renderLink(href, target, content, className = '') {
  if (!href) return content
  const cls = className ? ` class="${escapeHtml(className)}"` : ''
  const rel = target === '_blank' ? ' rel="noopener noreferrer"' : ''
  return `<a href="${escapeHtml(href)}" target="${escapeHtml(target || '_self')}"${rel}${cls}>${content}</a>`
}

// ====================================
// Layout utilities
// ====================================

export function getLayoutStyles(layout = {}) {
  const contentWidth = typeof layout.contentWidth === 'number' 
    ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` 
    : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  return { contentWidth, paddingTop, paddingRight, paddingBottom, paddingLeft, minHeight }
}

export function getSectionSkinClasses(skin) {
  if (!skin) return { bgClass: 'bg-white', textClass: 'text-night' }
  
  const bgMap = {
    'light': 'bg-white',
    'dark': 'bg-night',
    'accent': 'bg-pine',
    'transparent': 'bg-transparent',
    'custom': '',
  }
  
  const textMap = {
    'light': 'text-night',
    'dark': 'text-white',
    'accent': 'text-white',
    'transparent': 'text-night',
    'custom': '',
  }
  
  return {
    bgClass: bgMap[skin] || 'bg-white',
    textClass: textMap[skin] || 'text-night',
  }
}

export function getCustomBgStyle(skin, customBgColor) {
  if (skin === 'custom' && customBgColor) {
    return { backgroundColor: customBgColor }
  }
  return {}
}

// ====================================
// Image utilities
// ====================================

export function isLocalImgSrc(src) {
  const s = String(src || '').trim()
  if (!s) return false
  if (/^(https?:)?\/\//i.test(s)) return false
  if (/^data:/i.test(s)) return false
  if (/^blob:/i.test(s)) return false
  return true
}

export function isRasterExt(p) {
  const ext = String(p || '').toLowerCase().split('.').pop()
  return ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)
}

// ====================================
// Reveal animation utilities
// ====================================

export function getRevealClasses(reveal) {
  if (!reveal?.enabled) return ''
  
  const direction = reveal.direction || 'up'
  const directionMap = {
    'up': 'nb-reveal-up',
    'down': 'nb-reveal-down',
    'left': 'nb-reveal-left',
    'right': 'nb-reveal-right',
    'fade': 'nb-reveal-fade',
  }
  
  return `nb-reveal ${directionMap[direction] || 'nb-reveal-up'}`
}

export function getRevealStyle(reveal) {
  if (!reveal?.enabled) return ''
  
  const delay = reveal.delay || 0
  const duration = reveal.duration || 600
  
  let style = ''
  if (delay > 0) style += `--reveal-delay:${delay}ms;`
  if (duration !== 600) style += `--reveal-duration:${duration}ms;`
  
  return style
}

// ====================================
// Content width utilities
// ====================================

export function getContentWidthClass(width) {
  const widthMap = {
    'narrow': 'max-w-2xl',
    'normal': 'max-w-4xl', 
    'wide': 'max-w-6xl',
    'full': 'max-w-full',
  }
  return widthMap[width] || 'max-w-4xl'
}

// ====================================
// Tag validation
// ====================================

export function validateHeadingTag(tag, fallback = 'h2') {
  const allowed = ['div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']
  return allowed.includes(tag) ? tag : fallback
}

// ====================================
// Color utilities
// ====================================

export function hexIsDark(hex) {
  const h = String(hex || '').trim().replace('#', '')
  if (!/^[0-9a-fA-F]{3,6}$/.test(h)) return false
  const full = h.length === 3
    ? h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
    : h
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance < 0.5
}

/**
 * Вычисляет скин текстового блока на основе настроек
 * @param {Object} d - data блока
 * @returns {{ background: string, tone: 'light'|'dark', textColor: string, mutedTextColor: string }}
 */
export function computeTextBlockSkin(d) {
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

// ====================================
// Rich text HTML utilities
// ====================================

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
      // xss: returning an empty string here does not reliably remove the attribute
      // across FilterXSS versions; force a safe href instead.
      if (/^\s*javascript:/i.test(href)) return 'href="#"'
      return `href="${escapeHtml(href)}"`
    }
    if (tag === 'a' && (name === 'target' || name === 'rel')) {
      return ''
    }
    return undefined
  },
  onTag(tag, html) {
    if (tag !== 'a') return undefined
    const hrefMatch = html.match(/href\s*=\s*"([^"]*)"/i)
    const href = hrefMatch?.[1] ? String(hrefMatch[1]) : ''
    const isExternal = /^https?:\/\//i.test(href)
    // Only override the tag when we actually want to add target/rel.
    // If we return a string for internal links, we can accidentally bypass
    // onTagAttr sanitization (e.g. for javascript: href).
    if (!isExternal) return undefined
    const target = isExternal ? ' target="_blank"' : ''
    const rel = isExternal ? ' rel="nofollow noopener noreferrer"' : ''
    if (html.startsWith('<a')) {
      const noTargetRel = html
        .replace(/\s+target\s*=\s*"[^"]*"/gi, '')
        .replace(/\s+rel\s*=\s*"[^"]*"/gi, '')
      return noTargetRel.replace('<a', `<a${target}${rel}`)
    }
    return undefined
  },
})

export function sanitizeRichTextHtml(input) {
  return richTextFilter.process(String(input ?? ''))
}

/**
 * Конвертирует входной текст в валидный rich text HTML
 * Если вход уже HTML — санитизирует его
 * Если это plain text — оборачивает в параграфы
 */
export function ensureRichTextHtml(input) {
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
