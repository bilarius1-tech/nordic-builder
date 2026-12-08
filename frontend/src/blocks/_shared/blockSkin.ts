import type React from 'react'

export function isDarkHexColor(input: string): boolean {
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

export type BlockSkin = {
  background: string
  tone: 'light' | 'dark'
  toneTitleClass: string
  toneMutedClass: string
  titleStyle?: React.CSSProperties
  mutedStyle?: React.CSSProperties
}

export function tokenColorVar(token: unknown): string {
  const t = String(token || '').trim()
  switch (t) {
    case 'primary':
      return 'var(--color-primary)'
    case 'secondary':
      return 'var(--color-secondary)'
    case 'accent':
      return 'var(--color-accent)'
    case 'surface':
      return 'var(--color-surface)'
    case 'text':
      return 'var(--color-text)'
    case 'background':
    default:
      return 'var(--color-background)'
  }
}

export function computeBlockSkinTokens(d: any): BlockSkin {
  function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
    const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''))
    if (!Number.isFinite(n)) return fallback
    return Math.max(min, Math.min(max, n))
  }

  const backgroundMode = String(d?.backgroundMode || 'token')

  const overlayEnabled = d?.sectionBgMediaOverlayEnabled !== false
  const overlayOpacity = clampNumber(d?.sectionBgMediaOverlayOpacity, 45, 0, 90)
  const overlayToken = String(d?.sectionBgMediaOverlayToken || '').trim()
  const overlayColorRaw = String(d?.sectionBgMediaOverlayColor || '').trim()
  const overlayColor = overlayColorRaw || (overlayToken ? tokenColorVar(overlayToken) : 'var(--color-text)')
  const overlayLayer = overlayEnabled && overlayOpacity > 0
    ? `linear-gradient(color-mix(in srgb, ${overlayColor} ${overlayOpacity}%, transparent), color-mix(in srgb, ${overlayColor} ${overlayOpacity}%, transparent))`
    : ''

  const gradientType = String(d?.gradientType || 'linear')
  const gradientAngle = clampNumber(d?.gradientAngle, 135, 0, 360)
  const gradientFromToken = String(d?.gradientFromToken || 'background').trim() || 'background'
  const gradientToToken = String(d?.gradientToToken || 'surface').trim() || 'surface'
  const gradientFromColorRaw = String(d?.gradientFromColor || '').trim()
  const gradientToColorRaw = String(d?.gradientToColor || '').trim()

  const solidBackgroundColorRaw = String(d?.solidBackgroundColor || '').trim()

  const sectionBgImage = String(d?.sectionBgImage || '').trim()
  const sectionBgImagePosition = String(d?.sectionBgImagePosition || 'center').trim() || 'center'

  const sectionBgVideoPoster = String(d?.sectionBgVideoPoster || '').trim()
  const sectionBgVideoPosterPosition = 'center'

  const hasVideoSrc = !!String(d?.sectionBgVideoSrc || '').trim()

  const background = (() => {
    switch (backgroundMode) {
      case 'solid': {
        return solidBackgroundColorRaw || tokenColorVar(d?.backgroundToken || 'background')
      }
      case 'gradient': {
        const from = gradientFromColorRaw || tokenColorVar(gradientFromToken)
        const to = gradientToColorRaw || tokenColorVar(gradientToToken)
        return gradientType === 'radial'
          ? `radial-gradient(circle at 30% 20%, ${from}, ${to})`
          : `linear-gradient(${gradientAngle}deg, ${from}, ${to})`
      }
      case 'image': {
        if (!sectionBgImage) return tokenColorVar(d?.backgroundToken || 'background')
        const urlLayer = `url(${sectionBgImage}) ${sectionBgImagePosition}/cover no-repeat`
        return overlayLayer ? `${overlayLayer}, ${urlLayer}` : urlLayer
      }
      case 'video': {
        // If we have a real video src, prefer transparent/overlay-only background
        // so the shared video render-layer can be visible.
        if (hasVideoSrc) return overlayLayer || 'transparent'

        // Otherwise keep safe poster/token fallback.
        if (!sectionBgVideoPoster) return tokenColorVar(d?.backgroundToken || 'background')
        const urlLayer = `url(${sectionBgVideoPoster}) ${sectionBgVideoPosterPosition}/cover no-repeat`
        return overlayLayer ? `${overlayLayer}, ${urlLayer}` : urlLayer
      }
      case 'token':
      default:
        return tokenColorVar(d?.backgroundToken || 'background')
    }
  })()
  const tone: 'light' | 'dark' = d?.tone === 'light' ? 'light' : 'dark'

  const useCustomTextColors = !!d?.useCustomTextColors
  const textColor = useCustomTextColors ? String(d?.textColor || '').trim() : ''
  const mutedTextColor = useCustomTextColors ? String(d?.mutedTextColor || '').trim() : ''

  const defaultTitleColor = tone === 'light' ? 'var(--color-background)' : 'var(--color-text)'
  const defaultMutedColor = tone === 'light'
    ? 'color-mix(in srgb, var(--color-background) 80%, transparent)'
    : 'var(--color-text-muted)'

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const titleStyle: React.CSSProperties | undefined = (textColor || defaultTitleColor)
    ? ({ color: textColor || defaultTitleColor } as React.CSSProperties)
    : undefined
  const mutedStyle: React.CSSProperties | undefined = mutedTextColor
    ? ({ color: mutedTextColor } as React.CSSProperties)
    : ({ color: defaultMutedColor } as React.CSSProperties)

  return { background, tone, toneTitleClass, toneMutedClass, titleStyle, mutedStyle }
}

export function computeBlockSkinAuto(d: any): BlockSkin {
  if (!d || typeof d !== 'object') return computeBlockSkin(d)

  const hasOwn = (key: string) => Object.prototype.hasOwnProperty.call(d as any, key)
  const backgroundMode = String((d as any)?.backgroundMode || '').trim()

  // Token-skin model may exist even without `backgroundToken` now.
  // We detect it by token-scheme field names or stored legacy token mode.
  const looksLikeTokenSkin =
    !!String((d as any)?.backgroundToken || '').trim() ||
    hasOwn('gradientFromColor') ||
    hasOwn('gradientToColor') ||
    backgroundMode === 'token'

  if (looksLikeTokenSkin) return computeBlockSkinTokens(d)

  return computeBlockSkin(d)
}

export function computeBlockSkin(d: any): BlockSkin {
  const token = d && typeof d === 'object' ? String((d as any).backgroundToken || '').trim() : ''
  if (token) return computeBlockSkinTokens(d)

  function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
    const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''))
    if (!Number.isFinite(n)) return fallback
    return Math.max(min, Math.min(max, n))
  }

  const backgroundMode = String(d?.backgroundMode || 'legacy')
  const solidBackgroundColor = String(d?.solidBackgroundColor || 'var(--color-background)').trim() || 'var(--color-background)'

  const backgroundPreset = String(d?.backgroundPreset || 'light')
  const backgroundColor = String(d?.backgroundColor || 'var(--color-background)').trim() || 'var(--color-background)'
  const autoTone = d?.autoTone !== false

  const gradientType = String(d?.gradientType || 'linear')
  const gradientFrom = String(d?.gradientFrom || 'var(--color-background)').trim() || 'var(--color-background)'
  const gradientTo = String(d?.gradientTo || 'var(--color-surface)').trim() || 'var(--color-surface)'
  const angle = clampNumber(d?.gradientAngle, 135, 0, 360)

  const sectionBgImage = String(d?.sectionBgImage || '').trim()
  const sectionBgImagePosition = String(d?.sectionBgImagePosition || 'center').trim() || 'center'

  const sectionBgVideoPoster = String(d?.sectionBgVideoPoster || '').trim()
  const sectionBgVideoPosterPosition = 'center'

  const hasVideoSrc = !!String(d?.sectionBgVideoSrc || '').trim()

  const overlayEnabled = d?.sectionBgMediaOverlayEnabled !== false
  const overlayColor = String(d?.sectionBgMediaOverlayColor || 'var(--color-text)').trim() || 'var(--color-text)'
  const overlayOpacity = clampNumber(d?.sectionBgMediaOverlayOpacity, 45, 0, 90)
  const overlayLayer = overlayEnabled && overlayOpacity > 0
    ? `linear-gradient(color-mix(in srgb, ${overlayColor} ${overlayOpacity}%, transparent), color-mix(in srgb, ${overlayColor} ${overlayOpacity}%, transparent))`
    : ''

  const background = (() => {
    // Unified (fundamental) background modes. Default mode is 'legacy', so existing blocks are unaffected.
    switch (backgroundMode) {
      case 'solid':
        return solidBackgroundColor
      case 'gradient':
        return gradientType === 'radial'
          ? `radial-gradient(circle at 30% 20%, ${gradientFrom}, ${gradientTo})`
          : `linear-gradient(${angle}deg, ${gradientFrom}, ${gradientTo})`
      case 'image': {
        if (!sectionBgImage) return 'transparent'
        const urlLayer = `url(${sectionBgImage}) ${sectionBgImagePosition}/cover no-repeat`
        return overlayLayer ? `${overlayLayer}, ${urlLayer}` : urlLayer
      }
      case 'video': {
        // When a real video src exists, keep background transparent/overlay-only
        // and rely on the shared media layer (<video> render).
        if (hasVideoSrc) return overlayLayer || 'transparent'

        // Fallback: poster only (safe for any block).
        if (!sectionBgVideoPoster) return 'transparent'
        const urlLayer = `url(${sectionBgVideoPoster}) ${sectionBgVideoPosterPosition}/cover no-repeat`
        return overlayLayer ? `${overlayLayer}, ${urlLayer}` : urlLayer
      }
      case 'legacy':
      default:
        break
    }

    switch (backgroundPreset) {
      case 'transparent':
        return 'transparent'
      case 'dark':
        return 'var(--color-text)'
      case 'gradient':
        return gradientType === 'radial'
          ? `radial-gradient(circle at 30% 20%, ${gradientFrom}, ${gradientTo})`
          : `linear-gradient(${angle}deg, ${gradientFrom}, ${gradientTo})`
      case 'custom':
        return backgroundColor
      case 'light':
      default:
        return 'var(--color-background)'
    }
  })()

  const tone: 'light' | 'dark' = (() => {
    if (backgroundMode === 'gradient' || backgroundMode === 'image' || backgroundMode === 'video') return d?.tone === 'light' ? 'light' : 'dark'
    if (backgroundPreset === 'gradient') return d?.tone === 'light' ? 'light' : 'dark'
    if (!autoTone) return d?.tone === 'light' ? 'light' : 'dark'
    if (backgroundPreset === 'dark') return 'light'
    if (backgroundMode === 'solid') return isDarkHexColor(background) ? 'light' : 'dark'
    if (backgroundPreset === 'custom') return isDarkHexColor(background) ? 'light' : 'dark'
    if (backgroundPreset === 'transparent') return d?.tone === 'light' ? 'light' : 'dark'
    return 'dark'
  })()

  const useCustomTextColors = !!d?.useCustomTextColors
  const textColor = useCustomTextColors ? String(d?.textColor || '').trim() : ''
  const mutedTextColor = useCustomTextColors ? String(d?.mutedTextColor || '').trim() : ''

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const titleStyle = textColor ? ({ color: textColor } as React.CSSProperties) : undefined
  const mutedStyle = mutedTextColor
    ? ({ color: mutedTextColor } as React.CSSProperties)
    : (textColor ? ({ color: textColor, opacity: 0.85 } as React.CSSProperties) : undefined)

  return { background, tone, toneTitleClass, toneMutedClass, titleStyle, mutedStyle }
}
