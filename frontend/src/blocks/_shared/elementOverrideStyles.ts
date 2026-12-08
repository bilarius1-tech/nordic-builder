import type { CSSProperties } from 'react'

export type ElementOverridesMap = Record<string, Record<string, any>>

export type ResolveElementStyleKind = 'text' | 'button' | 'surface'

export function getElementOverridesMap(rawOverrides: unknown): ElementOverridesMap {
  const raw = rawOverrides && typeof rawOverrides === 'object' ? (rawOverrides as any) : {}
  const elements = raw?.elements
  return elements && typeof elements === 'object' ? (elements as ElementOverridesMap) : {}
}

function mergeElementOverridesMaps(desktop: ElementOverridesMap, mobile: ElementOverridesMap): ElementOverridesMap {
  const out: ElementOverridesMap = { ...(desktop || {}) }
  for (const elementKey of Object.keys(mobile || {})) {
    const mobileElement: any = (mobile as any)[elementKey]
    if (!mobileElement || typeof mobileElement !== 'object') {
      // Treat null/non-object as "reset".
      delete (out as any)[elementKey]
      continue
    }
    const desktopElement: any = (desktop as any)?.[elementKey]
    const merged: Record<string, any> = { ...(desktopElement && typeof desktopElement === 'object' ? desktopElement : {}) }
    for (const [k, v] of Object.entries(mobileElement)) {
      if (v === null) delete merged[k]
      else merged[k] = v
    }
    out[elementKey] = merged
  }
  return out
}

/**
 * View-aware element overrides.
 * - Desktop: data.overrides.elements
 * - Mobile: merge(desktop, data.overrides.elementsMobile)
 */
export function getElementOverridesMapByView(rawOverrides: unknown, viewMode?: string): ElementOverridesMap {
  const desktop = getElementOverridesMap(rawOverrides)
  if (String(viewMode || '').trim() !== 'mobile') return desktop

  const raw = rawOverrides && typeof rawOverrides === 'object' ? (rawOverrides as any) : {}
  const mobile = raw?.elementsMobile
  const mobileMap = mobile && typeof mobile === 'object' ? (mobile as ElementOverridesMap) : {}

  if (!mobileMap || typeof mobileMap !== 'object') return desktop
  return mergeElementOverridesMaps(desktop, mobileMap)
}

export function toFiniteNumber(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return undefined
    const n = Number(trimmed)
    return Number.isFinite(n) ? n : undefined
  }
  return undefined
}

function clampOpacityPct(value: unknown): number | undefined {
  const n = toFiniteNumber(value)
  if (n === undefined) return undefined
  if (n < 0) return 0
  if (n > 100) return 100
  return n
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const raw = String(hex || '').trim()
  const m = raw.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
  if (!m) return null
  const h = m[1]
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  if (![r, g, b].every((x) => Number.isFinite(x))) return null
  return { r, g, b }
}

function parseRgbFunc(color: string): { r: number; g: number; b: number } | null {
  const raw = String(color || '').trim()
  const m = raw.match(/^rgba?\(\s*([0-9]{1,3})\s*,\s*([0-9]{1,3})\s*,\s*([0-9]{1,3})(?:\s*,\s*([0-9.]+)\s*)?\)$/i)
  if (!m) return null
  const r = Number(m[1])
  const g = Number(m[2])
  const b = Number(m[3])
  if (![r, g, b].every((x) => Number.isFinite(x) && x >= 0 && x <= 255)) return null
  return { r, g, b }
}

function applyOpacityToColor(color: string, opacityPct: number | undefined): string {
  const raw = String(color || '').trim()
  if (!raw) return raw
  if (opacityPct === undefined) return raw

  const alpha = opacityPct / 100
  const hexRgb = hexToRgb(raw)
  if (hexRgb) return `rgba(${hexRgb.r}, ${hexRgb.g}, ${hexRgb.b}, ${alpha})`

  const rgb = parseRgbFunc(raw)
  if (rgb) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`

  // Unknown color format (var(...), hsl(...), gradients, etc). Keep as-is.
  return raw
}

export function buildTextOverrideStyle(overrides: unknown): CSSProperties {
  const o = overrides && typeof overrides === 'object' ? (overrides as any) : null
  if (!o) return {}

  const style: CSSProperties = {}

  const fontSizePx = toFiniteNumber(o.fontSizePx)
  if (fontSizePx !== undefined) {
    style.fontSize = `${fontSizePx}px`
    ;(style as any)['--nb-font-size'] = `${fontSizePx}px`
  }

  const paddingX = toFiniteNumber(o.paddingX)
  if (paddingX !== undefined) {
    style.paddingLeft = `${paddingX}px`
    style.paddingRight = `${paddingX}px`
  }

  const paddingY = toFiniteNumber(o.paddingY)
  if (paddingY !== undefined) {
    style.paddingTop = `${paddingY}px`
    style.paddingBottom = `${paddingY}px`
  }

  const align = String(o.align || '').trim()
  if (align === 'left' || align === 'center' || align === 'right' || align === 'justify') {
    style.textAlign = align as any
  }

  if (o.color) style.color = String(o.color)

  const weight = toFiniteNumber(o.weight)
  if (weight !== undefined) style.fontWeight = weight as any

  const letterSpacing = toFiniteNumber(o.letterSpacing)
  if (letterSpacing !== undefined) style.letterSpacing = `${letterSpacing}em`

  const lineHeight = toFiniteNumber(o.lineHeight)
  if (lineHeight !== undefined) style.lineHeight = lineHeight as any

  return style
}

export function buildButtonOverrideStyle(overrides: unknown, opts?: { borderFromBg?: boolean }): CSSProperties {
  const o = overrides && typeof overrides === 'object' ? (overrides as any) : null
  if (!o) return {}

  const style: CSSProperties = {}

  const size = String((o as any).size || '').trim()
  if (size === 'small') {
    ;(style as any)['--button-size-scale'] = '0.9'
    ;(style as any)['--nb-cta-padding-x'] = 'var(--nb-cta-padding-x-sm)'
    ;(style as any)['--nb-cta-padding-y'] = 'var(--nb-cta-padding-y-sm)'
    ;(style as any)['--nb-cta-font-size'] = 'var(--nb-cta-font-size-sm)'
  } else if (size === 'medium') {
    ;(style as any)['--button-size-scale'] = '1'
    ;(style as any)['--nb-cta-padding-x'] = 'var(--nb-cta-padding-x-md)'
    ;(style as any)['--nb-cta-padding-y'] = 'var(--nb-cta-padding-y-md)'
    ;(style as any)['--nb-cta-font-size'] = 'var(--nb-cta-font-size-md)'
  } else if (size === 'large') {
    ;(style as any)['--button-size-scale'] = '1.1'
    ;(style as any)['--nb-cta-padding-x'] = 'var(--nb-cta-padding-x-lg)'
    ;(style as any)['--nb-cta-padding-y'] = 'var(--nb-cta-padding-y-lg)'
    ;(style as any)['--nb-cta-font-size'] = 'var(--nb-cta-font-size-lg)'
  }

  const bgColorRaw = o.bgColor ? String(o.bgColor) : ''
  const bgOpacityPct = clampOpacityPct((o as any).bgOpacity)
  const bgColor = bgColorRaw ? applyOpacityToColor(bgColorRaw, bgOpacityPct) : ''
  const textColor = o.textColor ? String(o.textColor) : ''
  const borderColor = o.borderColor ? String(o.borderColor) : ''

  if (bgColor) style.backgroundColor = bgColor
  if (textColor) style.color = textColor

  if (borderColor) {
    style.borderColor = borderColor
  } else if (opts?.borderFromBg && bgColor) {
    style.borderColor = bgColor
  }

  const radius = toFiniteNumber(o.radius)
  if (radius !== undefined) style.borderRadius = `${radius}px`

  const paddingX = toFiniteNumber(o.paddingX)
  if (paddingX !== undefined) {
    style.paddingLeft = `${paddingX}px`
    style.paddingRight = `${paddingX}px`
  }

  const paddingY = toFiniteNumber(o.paddingY)
  if (paddingY !== undefined) {
    style.paddingTop = `${paddingY}px`
    style.paddingBottom = `${paddingY}px`
  }

  const fontSizePx = toFiniteNumber(o.fontSizePx)
  if (fontSizePx !== undefined) style.fontSize = `${fontSizePx}px`

  const weight = toFiniteNumber(o.weight)
  if (weight !== undefined) style.fontWeight = weight as any

  const letterSpacing = toFiniteNumber(o.letterSpacing)
  if (letterSpacing !== undefined) style.letterSpacing = `${letterSpacing}em`

  const lineHeight = toFiniteNumber(o.lineHeight)
  if (lineHeight !== undefined) style.lineHeight = lineHeight as any

  return style
}

export function buildSurfaceOverrideStyle(overrides: unknown): CSSProperties {
  const o = overrides && typeof overrides === 'object' ? (overrides as any) : null
  if (!o) return {}

  const style: CSSProperties = {}

  const bgColorRaw = o.bgColor ? String(o.bgColor) : ''
  const bgOpacityPct = clampOpacityPct((o as any).bgOpacity)
  const bgColor = bgColorRaw ? applyOpacityToColor(bgColorRaw, bgOpacityPct) : ''
  const borderColor = o.borderColor ? String(o.borderColor) : ''

  if (bgColor) style.backgroundColor = bgColor

  // Important: do NOT hardcode border width/style here.
  // Borders for .nb-card/.nb-surface must come from Global Design vars
  // and the element's own `border` class. Override may change only the color.
  if (borderColor) style.borderColor = borderColor

  const radius = toFiniteNumber(o.radius)
  if (radius !== undefined) style.borderRadius = `${radius}px`

  const shadow = String(o.shadow || '').trim()
  if (shadow === 'none') {
    style.boxShadow = 'none'
  } else if (shadow === 'nordic') {
    style.boxShadow =
      '0 calc(10px * var(--nb-shadow-scale, 1)) calc(25px * var(--nb-shadow-scale, 1)) rgba(15, 23, 42, calc(0.12 * var(--nb-shadow-alpha, 1)))'
  } else if (shadow === 'nordic-lg') {
    style.boxShadow =
      '0 calc(18px * var(--nb-shadow-scale, 1)) calc(45px * var(--nb-shadow-scale, 1)) rgba(15, 23, 42, calc(0.18 * var(--nb-shadow-alpha, 1)))'
  }

  const paddingX = toFiniteNumber(o.paddingX)
  if (paddingX !== undefined) {
    style.paddingLeft = `${paddingX}px`
    style.paddingRight = `${paddingX}px`
  }

  const paddingY = toFiniteNumber(o.paddingY)
  if (paddingY !== undefined) {
    style.paddingTop = `${paddingY}px`
    style.paddingBottom = `${paddingY}px`
  }

  // Media-only surface options (used by mediaSurface in overrides registry).
  // Implemented as CSS vars so they can affect either:
  // - the media element itself (<img>/<video>) when data-nb-override-key is on it
  // - or descendants when the override key is on a wrapper.
  const mediaFit = String((o as any).mediaFit || '').trim()
  if (mediaFit) {
    (style as any)['--nb-media-fit'] = mediaFit
  }

  const mediaOpacityPct = clampOpacityPct((o as any).mediaOpacity)
  if (mediaOpacityPct !== undefined) {
    (style as any)['--nb-media-alpha'] = String(mediaOpacityPct / 100)
  }

  const mediaOverlayColor = (o as any).mediaOverlayColor ? String((o as any).mediaOverlayColor) : ''
  const mediaOverlayOpacityPct = clampOpacityPct((o as any).mediaOverlayOpacity)
  if (mediaOverlayColor) {
    (style as any)['--nb-media-overlay-color'] = mediaOverlayColor
  }
  if (mediaOverlayOpacityPct !== undefined) {
    (style as any)['--nb-media-overlay-alpha'] = String(mediaOverlayOpacityPct / 100)
  }

  return style
}

function isEmptyStyle(style: CSSProperties): boolean {
  // Fast path without allocations.
  for (const _k in style) return false
  return true
}

/**
 * Resolves final inline style for a specific element.
 * Priority (2.2): base (block/schema/global via CSS vars) < element overrides.
 */
export function resolveElementStyle(
  elements: ElementOverridesMap | undefined,
  elementKey: string,
  kind: ResolveElementStyleKind,
  baseStyle?: CSSProperties,
  opts?: { borderFromBg?: boolean },
): CSSProperties {
  const elementOverrides = (elements && typeof elements === 'object' ? (elements as any)[elementKey] : undefined) || undefined

  const overrideStyle: CSSProperties =
    kind === 'text'
      ? buildTextOverrideStyle(elementOverrides)
      : kind === 'button'
        ? buildButtonOverrideStyle(elementOverrides, opts)
        : buildSurfaceOverrideStyle(elementOverrides)

  if (!baseStyle) return overrideStyle
  if (isEmptyStyle(overrideStyle)) return baseStyle
  return { ...baseStyle, ...overrideStyle }
}
