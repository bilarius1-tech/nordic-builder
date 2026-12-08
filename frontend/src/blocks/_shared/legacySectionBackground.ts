type AnyRecord = Record<string, any>

function hasOwn(obj: AnyRecord, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key)
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''))
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

/**
 * Some legacy hero blocks stored background settings in ad-hoc fields like:
 * - backgroundType: 'gradient' | 'color' | 'image' | ...
 * - gradientStart/gradientEnd
 * - backgroundImage
 * - imageOverlay/imageOverlayOpacity
 *
 * New blocks use unified section skin fields from makeSectionSkinSchema (backgroundMode, solidBackgroundColor, gradientFrom/To, sectionBgImage, etc).
 *
 * This helper keeps old blocks rendering the same while allowing unified sidebar controls to take effect
 * once the unified fields are actually present in data.
 */
export function withLegacySectionBackgroundAsSkinData(data: any): any {
  if (!data || typeof data !== 'object') return data
  const d = data as AnyRecord

  // If any unified/background-token fields are explicitly present in stored data,
  // we assume the user is using the new system and we must not override it.
  const hasUnifiedFields =
    hasOwn(d, 'backgroundToken') ||
    hasOwn(d, 'backgroundMode') ||
    hasOwn(d, 'backgroundPreset') ||
    hasOwn(d, 'solidBackgroundColor') ||
    hasOwn(d, 'gradientFrom') ||
    hasOwn(d, 'gradientTo') ||
    hasOwn(d, 'gradientAngle') ||
    hasOwn(d, 'sectionBgImage') ||
    hasOwn(d, 'sectionBgVideoPoster') ||
    hasOwn(d, 'sectionBgMediaOverlayEnabled') ||
    hasOwn(d, 'sectionBgMediaOverlayOpacity') ||
    hasOwn(d, 'sectionBgMediaOverlayColor')

  if (hasUnifiedFields) return d

  const backgroundType = String(d.backgroundType || '').trim()
  if (!backgroundType) return d

  const next: AnyRecord = { ...d }

  if (backgroundType === 'image') {
    const legacyImage = String(d.backgroundImage || '').trim()
    if (!legacyImage) return d

    next.backgroundMode = 'image'
    next.sectionBgImage = legacyImage

    if (hasOwn(d, 'imageOverlay')) {
      next.sectionBgMediaOverlayEnabled = d.imageOverlay !== false
    }

    if (hasOwn(d, 'imageOverlayOpacity')) {
      // legacy UI typically stored 0..100 (as string)
      const opacity = clampNumber(d.imageOverlayOpacity, 45, 0, 90)
      next.sectionBgMediaOverlayOpacity = opacity
    }

    if (!hasOwn(next, 'sectionBgMediaOverlayColor')) {
      next.sectionBgMediaOverlayColor = 'var(--color-text)'
    }

    return next
  }

  if (backgroundType === 'color' || backgroundType === 'solid') {
    next.backgroundMode = 'solid'
    next.solidBackgroundColor = String(d.backgroundColor || 'var(--color-background)').trim() || 'var(--color-background)'
    return next
  }

  if (backgroundType === 'gradient' || backgroundType === 'slider') {
    next.backgroundMode = 'gradient'
    if (hasOwn(d, 'gradientAngle')) {
      next.gradientAngle = clampNumber(d.gradientAngle, 135, 0, 360)
    }
    if (hasOwn(d, 'gradientStart')) {
      next.gradientFrom = String(d.gradientStart || '').trim()
    }
    if (hasOwn(d, 'gradientEnd')) {
      next.gradientTo = String(d.gradientEnd || '').trim()
    }
    return next
  }

  if (backgroundType === 'video') {
    // Legacy "video" in some blocks didn't actually render <video>.
    // Keep it visually dark rather than pretending video mode works.
    next.backgroundMode = 'solid'
    next.solidBackgroundColor = 'var(--color-text)'
    return next
  }

  return d
}
