type HeroTypographyConfig = {
  titleDesktopPx?: number
  titleMobilePx?: number
  subtitleDesktopPx?: number
  subtitleMobilePx?: number
}

const MIN_VIEWPORT_PX = 360
const MAX_VIEWPORT_PX = 1280

function toFiniteNumber(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return undefined
}

export function clampPx(mobilePx: number, desktopPx: number, minViewportPx = MIN_VIEWPORT_PX, maxViewportPx = MAX_VIEWPORT_PX): string {
  const min = Math.min(mobilePx, desktopPx)
  const max = Math.max(mobilePx, desktopPx)

  if (minViewportPx === maxViewportPx || min === max) return `${max}px`

  const slope = ((max - min) / (maxViewportPx - minViewportPx)) * 100
  const intercept = min - (slope / 100) * minViewportPx

  const preferred = `calc(${intercept.toFixed(4)}px + ${slope.toFixed(4)}vw)`
  return `clamp(${min.toFixed(4)}px, ${preferred}, ${max.toFixed(4)}px)`
}

export function resolveHeroTypography(
  data: any,
  opts: {
    forceMobile?: boolean
    /**
     * When true, returns exact px for the active breakpoint (desktop/mobile)
     * instead of a fluid clamp(). If omitted, it auto-enables in the editor
     * when a [data-view-mode] attribute is detected in DOM.
     */
    discrete?: boolean
    fallbackTitle?: string
    fallbackSubtitle?: string
  } = {}
): { titleSize?: string; subtitleSize?: string } {
  const forceMobile = !!opts.forceMobile

  const discrete =
    typeof opts.discrete === 'boolean'
      ? opts.discrete
      : (typeof document !== 'undefined'
          ? !!(
              document.documentElement?.hasAttribute('data-view-mode') ||
              document.body?.hasAttribute('data-view-mode') ||
              document.querySelector?.('[data-view-mode]')
            )
          : false)
  const t: HeroTypographyConfig | undefined = data?.typography

  const titleDesktopPx = toFiniteNumber(t?.titleDesktopPx)
  const titleMobilePx = toFiniteNumber(t?.titleMobilePx)
  const subtitleDesktopPx = toFiniteNumber(t?.subtitleDesktopPx)
  const subtitleMobilePx = toFiniteNumber(t?.subtitleMobilePx)

  const resolvedTitleDesktopPx = titleDesktopPx ?? titleMobilePx
  const resolvedTitleMobilePx = titleMobilePx ?? titleDesktopPx

  const titleSize =
    resolvedTitleDesktopPx != null && resolvedTitleMobilePx != null
      ? forceMobile
        ? `${resolvedTitleMobilePx}px`
        : (discrete
            ? `${resolvedTitleDesktopPx}px`
            : (resolvedTitleDesktopPx === resolvedTitleMobilePx
                ? `${resolvedTitleDesktopPx}px`
                : clampPx(resolvedTitleMobilePx, resolvedTitleDesktopPx)))
      : opts.fallbackTitle

  const resolvedSubtitleDesktopPx = subtitleDesktopPx ?? subtitleMobilePx
  const resolvedSubtitleMobilePx = subtitleMobilePx ?? subtitleDesktopPx

  const subtitleSize =
    resolvedSubtitleDesktopPx != null && resolvedSubtitleMobilePx != null
      ? forceMobile
        ? `${resolvedSubtitleMobilePx}px`
        : (discrete
            ? `${resolvedSubtitleDesktopPx}px`
            : (resolvedSubtitleDesktopPx === resolvedSubtitleMobilePx
                ? `${resolvedSubtitleDesktopPx}px`
                : clampPx(resolvedSubtitleMobilePx, resolvedSubtitleDesktopPx)))
      : opts.fallbackSubtitle

  return { titleSize, subtitleSize }
}
