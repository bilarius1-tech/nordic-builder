import type { CSSProperties } from 'react'

export type CardSurfaceStyleOptions = {
  modeKey?: string
  radiusPresetKey?: string
  borderWidthPxKey?: string
  borderColorKey?: string
  shadowStrengthPctKey?: string
  shadowAlphaPctKey?: string
  shadowColorKey?: string
  backgroundModeKey?: string
  backgroundColorKey?: string
  backgroundOpacityPctKey?: string

  defaultBackgroundColor?: string
  defaultShadowColor?: string
}

export type CardSurfaceStyleResult = {
  cssVars: CSSProperties
  dataNbCardBg?: 'auto' | 'glass'
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''))
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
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

/**
 * Converts block schema fields (cardStyleMode + related keys) into local CSS vars.
 * This intentionally mirrors the Global Design vars contract used by .nb-card/.nb-surface.
 */
export function computeCardSurfaceStyle(d: any, options: CardSurfaceStyleOptions = {}): CardSurfaceStyleResult {
  const {
    modeKey = 'cardStyleMode',
    radiusPresetKey = 'cardSurfaceRadiusPreset',
    borderWidthPxKey = 'cardBorderWidthPx',
    borderColorKey = 'cardBorderColor',
    shadowStrengthPctKey = 'cardShadowStrengthPct',
    shadowAlphaPctKey = 'cardShadowAlphaPct',
    shadowColorKey = 'cardShadowColor',
    backgroundModeKey = 'cardBackgroundMode',
    backgroundColorKey = 'cardBackgroundColor',
    backgroundOpacityPctKey = 'cardBackgroundOpacityPct',

    defaultBackgroundColor = '#F8FAFC',
    defaultShadowColor = '#0F172A',
  } = options

  const mode = String(d?.[modeKey] || 'inherit')
  if (mode !== 'custom') return { cssVars: {} }

  const presetRadiusMap: Record<string, number> = { none: 0, small: 8, medium: 12, large: 16, full: 9999 }
  const radiusPreset = String(d?.[radiusPresetKey] || 'large')
  const surfaceRadius = presetRadiusMap[radiusPreset] ?? 16

  const borderWidthPx = Math.round(clampNumber(d?.[borderWidthPxKey], 1, 0, 6))
  const borderColorRaw = String(d?.[borderColorKey] ?? '').trim()

  const shadowStrength = clampNumber(d?.[shadowStrengthPctKey], 100, 0, 200) / 100
  const shadowAlpha = clampNumber(d?.[shadowAlphaPctKey], 100, 0, 200) / 100

  const shadowColorRaw = String(d?.[shadowColorKey] || defaultShadowColor).trim() || defaultShadowColor
  const shadowColorCss = hexToRgbaCssOpaque(shadowColorRaw) || hexToRgbaCssOpaque(defaultShadowColor) || 'rgba(15, 23, 42, 1)'

  const opacityPct = Math.round(clampNumber(d?.[backgroundOpacityPctKey], 100, 0, 100))

  const backgroundModeRaw = String(d?.[backgroundModeKey] || 'custom')
  const backgroundMode = backgroundModeRaw === 'auto' ? 'auto' : backgroundModeRaw === 'glass' ? 'glass' : 'custom'

  // In glass mode, cap opacity so blur stays noticeable by default.
  const effectiveOpacityPct = backgroundMode === 'glass' ? Math.min(opacityPct, 70) : opacityPct

  const cssVars: CSSProperties = {
    ['--surface-radius' as any]: `${surfaceRadius}px`,
    ['--nb-border-width' as any]: `${borderWidthPx}px`,
    ['--nb-shadow-scale' as any]: String(shadowStrength),
    ['--nb-shadow-alpha' as any]: String(shadowAlpha),
    ['--nb-shadow-color' as any]: shadowColorCss,
    ['--card-opacity' as any]: String(effectiveOpacityPct / 100),
  }

  // Border color: optional per-block override.
  // If omitted, CSS falls back to Global Design tokens (--color-border) via --nb-border-color.
  if (borderColorRaw) {
    ;(cssVars as any)['--nb-border-color'] = borderColorRaw
  }

  if (backgroundMode === 'custom' || backgroundMode === 'glass') {
    const bgColor = String(d?.[backgroundColorKey] || defaultBackgroundColor).trim() || defaultBackgroundColor
    ;(cssVars as any)['--card-color'] = bgColor
    const rgba = hexToRgbaCss(bgColor, effectiveOpacityPct)
    if (rgba) (cssVars as any)['--card-color-rgba'] = rgba
  }

  return {
    cssVars,
    dataNbCardBg: backgroundMode === 'auto' ? 'auto' : backgroundMode === 'glass' ? 'glass' : undefined,
  }
}
