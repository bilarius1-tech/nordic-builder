import { ASSET_REF_PREFIX } from '@/utils/assetRef'
import { useAssetStore } from '@/store/assetStore'

export type LinkKind = 'none' | 'external' | 'internal' | 'scroll' | 'phone' | 'email' | 'file' | 'popup' | 'custom'

export type LinkValue = {
  kind: LinkKind
  href?: string
  target?: '_self' | '_blank'
}

export type NormalizedLink = {
  kind: LinkKind
  href?: string
  target?: '_self' | '_blank'
  rel?: string
  popupId?: string
}

function extractPopupId(rawHref: string): string {
  const raw = String(rawHref || '').trim()
  if (!raw) return ''

  // Preferred format: #nb-popup:<id>
  const m = raw.match(/^#nb-popup:([A-Za-z0-9_-]+)$/)
  if (m) return String(m[1] || '').trim()

  // Tolerate: nb-popup:<id> or popup:<id>
  const m2 = raw.match(/^(?:nb-popup:|popup:)([A-Za-z0-9_-]+)$/)
  if (m2) return String(m2[1] || '').trim()

  return ''
}

function isLikelyEmail(raw: string): boolean {
  return raw.includes('@') && !raw.includes('/')
}

function normalizeInternalHref(href?: string): string {
  const raw = String(href || '').trim()
  if (!raw) return ''
  if (raw === '/index' || raw === 'index') return '/'
  return raw.startsWith('/') ? raw : `/${raw}`
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '')
  return digits
}

function sanitizeHref(rawHref: string): string {
  const raw = String(rawHref || '').trim()
  if (!raw) return ''

  // Forbid dangerous protocols in links
  if (/^\s*(?:javascript|vbscript|file):/i.test(raw)) return ''

  // Allow hash, absolute-path and query-only
  if (raw.startsWith('#') || raw.startsWith('/') || raw.startsWith('?')) return raw

  // Allow asset refs
  if (raw.startsWith(ASSET_REF_PREFIX)) return raw

  // Allow common safe protocols
  if (/^https?:\/\//i.test(raw)) return raw
  if (/^mailto:/i.test(raw)) return raw
  if (/^tel:/i.test(raw)) return raw

  // Everything else is treated as internal path
  return normalizeInternalHref(raw)
}

export function coerceLinkValue(value?: unknown): LinkValue {
  if (!value) return { kind: 'none' }

  if (typeof value === 'object') {
    const v = value as any
    if (v && typeof v.kind === 'string') {
      return {
        kind: (v.kind as LinkKind) || 'custom',
        href: typeof v.href === 'string' ? v.href : undefined,
        target: v.target === '_blank' ? '_blank' : v.target === '_self' ? '_self' : undefined,
      }
    }

    // Legacy shape used by some blocks: { href: string, target?: '_self'|'_blank' }
    // Convert it to the unified LinkValue contract.
    if (v && typeof v.href === 'string') {
      const base = coerceLinkValue(v.href)
      return {
        ...base,
        target: v.target === '_blank' ? '_blank' : v.target === '_self' ? '_self' : base.target,
      }
    }
  }

  const raw = String(value).trim()
  if (!raw) return { kind: 'none' }

  // Explicitly reject dangerous protocols (even when provided as a plain string)
  if (/^\s*(?:javascript|vbscript|file):/i.test(raw)) return { kind: 'none' }

  // Popup links (open overlay/popup by id)
  if (/^#nb-popup:/i.test(raw)) return { kind: 'popup', href: raw, target: '_self' }

  if (raw.startsWith('#')) return { kind: 'scroll', href: raw, target: '_self' }
  if (raw.startsWith(ASSET_REF_PREFIX)) return { kind: 'file', href: raw, target: '_blank' }

  if (/^mailto:/i.test(raw)) return { kind: 'email', href: raw, target: '_self' }
  if (/^tel:/i.test(raw)) return { kind: 'phone', href: raw, target: '_self' }
  if (/^https?:\/\//i.test(raw)) return { kind: 'external', href: raw, target: '_blank' }

  if (isLikelyEmail(raw)) return { kind: 'email', href: `mailto:${raw}`, target: '_self' }

  if (/^[+]?\d[\d\s()-]{6,}$/.test(raw)) {
    const digits = normalizePhone(raw)
    return { kind: 'phone', href: digits ? `tel:${digits}` : 'tel:', target: '_self' }
  }

  // Default: internal
  return { kind: 'internal', href: normalizeInternalHref(raw), target: '_self' }
}

export function normalizeLink(value?: unknown): NormalizedLink {
  const v = coerceLinkValue(value)

  if (!v || v.kind === 'none') return { kind: 'none' }

  if (v.kind === 'popup') {
    const pid = extractPopupId(String(v.href || ''))
    if (!pid) return { kind: 'none' }
    return { kind: 'popup', href: `#nb-popup:${pid}`, target: '_self', popupId: pid }
  }

  let rawHref = String(v.href || '').trim()

  // UX: when user explicitly chose "external" kind, tolerate domains without protocol.
  // Example: "t.me/xxx" -> "https://t.me/xxx".
  if (v.kind === 'external') {
    const r = rawHref
    const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(r)
    const isSpecial = r.startsWith('#') || r.startsWith('/') || r.startsWith('?') || r.startsWith(ASSET_REF_PREFIX)
    if (r && !hasScheme && !isSpecial) rawHref = `https://${r}`
  }

  const href = sanitizeHref(rawHref)
  if (!href) return { kind: 'none' }

  let target: '_self' | '_blank' | undefined = v.target

  if (!target) {
    if (v.kind === 'external' || v.kind === 'file') target = '_blank'
    else target = '_self'
  }

  const rel = target === '_blank' ? 'noopener noreferrer' : undefined

  // Editor UX: file picker returns nb-asset://<id>. In browser we can sometimes
  // resolve it to an objectURL if it is already registered in assetStore.
  // This keeps SSR/export behavior intact (no window on server).
  if (typeof window !== 'undefined' && href.startsWith(ASSET_REF_PREFIX)) {
    try {
      const id = href.slice(ASSET_REF_PREFIX.length).trim()
      const cached = id ? useAssetStore.getState().assetUrls[id] : ''
      if (cached) return { kind: v.kind, href: cached, target, rel }
    } catch {
      // ignore
    }
  }

  return { kind: v.kind, href, target, rel }
}

export function safeAnchorHref(value?: unknown, fallback = '#'): string {
  const n = normalizeLink(value)
  return n.href || fallback
}

export function normalizeInternalHrefForPicker(href?: string): string {
  return normalizeInternalHref(href)
}
