import { useEffect } from 'react'
import { useEditorStore } from '@store/editorStore'
import { useAssetStore } from '@store/assetStore'
import { buildTokenCssVars, DEFAULT_TOKENS, listMissingTokensInTokensMode, resolveTokensFromGlobalDesign } from '@utils/designTokens'
import { parseAssetRef } from '@utils/assetRef'
import { getBundledDirForFamily, listBundledFontFamilies } from '@/generated/fontManifest'
import { BUILTIN_FONT_CATALOG } from '@utils/fontCatalog'

const TOKEN_VAR_KEYS: string[] = buildTokenCssVars(DEFAULT_TOKENS).map(([k]) => k)

const GLOBAL_DESIGN_CANONICAL_VAR_KEYS: string[] = [
  ...TOKEN_VAR_KEYS,
  '--nb-site-bg',
  '--heading-font',
  '--subheading-font',
  '--heading-weight',
  '--subheading-weight',
  '--heading-line-height',
  '--text-line-height',
  '--mobile-heading-scale',
  '--mobile-subheading-scale',
  '--button-radius',
  '--button-color',
  '--button-hover-color',
  '--button-text-color',
  '--button-text-font',
  '--mobile-button-scale',
  '--button-size-scale',
  '--button-glint-color',
  '--button-glint-duration',
  '--mobile-card-scale',
  '--surface-radius',
  '--media-radius',
  '--nb-border-width',
  '--nb-border-color',
  '--nb-shadow-scale',
  '--nb-shadow-alpha',
  '--nb-shadow-color',
  '--card-color',
  '--card-opacity',
  '--card-color-rgba',
  '--section-padding',
  '--block-gap',
  '--animation-speed',
  '--nb-reveal-distance',
  '--nb-reveal-duration',
  '--nb-reveal-stagger',
  '--nb-reveal-easing',
  '--nb-reveal-desktop-only',
]

const GLOBAL_DESIGN_ALIAS_VAR_KEYS: string[] = [
  // Button legacy duplicates
  '--button-bg',
  '--btn-bg',
  '--btn-hover-bg',
  // Radius legacy duplicates
  '--nb-radius-card',
  '--nb-radius-media',
]

function uniqStrings(list: string[]): string[] {
  return Array.from(new Set(list))
}

const GLOBAL_DESIGN_VAR_KEYS: string[] = uniqStrings([...GLOBAL_DESIGN_CANONICAL_VAR_KEYS, ...GLOBAL_DESIGN_ALIAS_VAR_KEYS])

const BUNDLED_FONT_FAMILIES = new Set(listBundledFontFamilies().map((s: string) => String(s || '').trim()).filter(Boolean))
const BUILTIN_FONT_FAMILIES = new Set(BUILTIN_FONT_CATALOG.map((s) => String(s || '').trim()).filter(Boolean))
const OFFLINE_ONLY_BUILD = import.meta.env.VITE_OFFLINE_ONLY === '1'

function upsertSelfHostedFontLink(dirName: string) {
  if (typeof document === 'undefined') return
  const dir = String(dirName || '').trim()
  if (!dir) return

  const id = `nb-self-hosted-font-${dir}`
  const href = `/assets/fonts/${encodeURIComponent(dir)}/__generated.css`

  const existing = document.getElementById(id) as HTMLLinkElement | null
  if (existing) return

  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)
}

function ensureSelfHostedFontFamilyLoaded(familyName: string | null) {
  const fam = String(familyName || '').trim()
  if (!fam) return
  if (fam.startsWith('var(')) return

  // NOTE: Some families are listed as "built-in" (shown in UI) but are still shipped as
  // self-hosted bundles under /assets/fonts/<dir>/... . We should load the bundle whenever
  // the family exists in the bundled manifest; otherwise we'll fall back to Inter on canvas.
  if (BUNDLED_FONT_FAMILIES.has(fam)) {
    const dir = getBundledDirForFamily(fam)
    if (!dir) return
    upsertSelfHostedFontLink(dir)
    return
  }

  // For families that are not bundled, assume they are either system fonts or loaded elsewhere.
  if (BUILTIN_FONT_FAMILIES.has(fam)) return
}

function extractFirstFontFamilyName(raw: unknown): string | null {
  const v = String(raw ?? '').trim()
  if (!v) return null
  if (v.startsWith('var(')) return null

  const first = v.split(',')[0]?.trim() ?? ''
  const unquoted = first.replace(/^['"]+|['"]+$/g, '').trim()
  return unquoted || null
}

function getGlobalDesignScopeElements(): HTMLElement[] {
  if (typeof document === 'undefined') return []
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-nb-canvas-root],[data-preview-frame]'))
  return els.filter(Boolean)
}

function uniqElements(list: Array<HTMLElement | null | undefined>): HTMLElement[] {
  const seen = new Set<HTMLElement>()
  const out: HTMLElement[] = []
  for (const el of list) {
    if (!el) continue
    if (seen.has(el)) continue
    seen.add(el)
    out.push(el)
  }
  return out
}

function clearGlobalDesignFromElement(el: HTMLElement) {
  try {
    for (const key of GLOBAL_DESIGN_VAR_KEYS) el.style.removeProperty(key)
    el.removeAttribute('data-button-animation')
    el.removeAttribute('data-nb-card-bg')
    el.removeAttribute('data-nb-surface-motion')
    el.removeAttribute('data-nb-reveal-enabled')
    el.removeAttribute('data-nb-reveal-desktop-only')
  } catch {
    // ignore
  }
}

function getSafeButtonAnimation(effects: any): string | null {
  try {
    const raw = String((effects as any)?.buttonAnimation ?? '').trim()
    const allowed = new Set([
      'hvr-grow',
      'hvr-shrink',
      'hvr-pulse',
      'hvr-pulse-grow',
      'hvr-bounce-in',
      'hvr-float',
      'hvr-sink',
      'hvr-bob',
      'hvr-wobble-horizontal',
      'nb-glint',
    ])
    if (raw && raw !== 'none' && allowed.has(raw)) return raw
  } catch {
    // ignore
  }
  return null
}

function normalizeFontFamilyCssValue(raw: unknown, fallback: string): string {
  const v = String(raw ?? '').trim()
  if (!v) return fallback

  // Если уже похоже на готовую font-family строку (список/var/кавычки) — используем как есть.
  if (v.includes(',') || v.startsWith('var(') || v.startsWith('"') || v.startsWith("'")) {
    return v
  }

  return `'${v}', sans-serif`
}

// Конвертация HEX в RGBA
function hexToRgba(hex: string, opacity: number): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) return hex
  const r = parseInt(result[1], 16)
  const g = parseInt(result[2], 16)
  const b = parseInt(result[3], 16)
  return `rgba(${r}, ${g}, ${b}, ${opacity / 100})`
}

// Хук для применения глобальных стилей
export function useGlobalDesign() {
  const project = useEditorStore(state => state.project)
  const updateGlobalDesign = useEditorStore(state => state.updateGlobalDesign)
  const assetUrls = useAssetStore(state => state.assetUrls)
  const assetMeta = useAssetStore(state => state.assetMeta)
  const registerFromDb = useAssetStore(state => state.registerFromDb)

  useEffect(() => {
    const docEl = typeof document !== 'undefined' ? (document.documentElement as unknown as HTMLElement) : null
    const scopeEls = getGlobalDesignScopeElements()

    const clearEverywhere = () => {
      const all = uniqElements([docEl, ...scopeEls])
      for (const el of all) clearGlobalDesignFromElement(el)
    }

    if (!project?.globalDesign) {
      clearEverywhere()
      return
    }

    const globalDesign = project.globalDesign

    const applyTo = (targets: HTMLElement[]) => {
      const setVar = (key: string, value: string) => {
        for (const el of targets) el.style.setProperty(key, value)
      }
      const removeVar = (key: string) => {
        for (const el of targets) el.style.removeProperty(key)
      }
      const setAttr = (key: string, value: string) => {
        for (const el of targets) el.setAttribute(key, value)
      }
      const removeAttr = (key: string) => {
        for (const el of targets) el.removeAttribute(key)
      }

      const effects: any = (globalDesign as any)?.effects || {}
      const site: any = (globalDesign as any)?.site || {}

      // Custom fonts: inject @font-face from assets DB
      const customFonts = Array.isArray((project.globalDesign as any)?.fonts) ? (project.globalDesign as any).fonts : []
      const customFontCss: string[] = []

      const escapeCssString = (value: string) => String(value || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"')

      const guessFontFormat = (name?: string, mime?: string) => {
        const n = String(name || '').toLowerCase()
        const m = String(mime || '').toLowerCase()
        if (n.endsWith('.woff2') || m === 'font/woff2') return 'woff2'
        if (n.endsWith('.woff') || m === 'font/woff' || m === 'application/font-woff') return 'woff'
        if (n.endsWith('.ttf') || m === 'font/ttf' || m === 'application/x-font-ttf') return 'truetype'
        if (n.endsWith('.otf') || m === 'font/otf' || m === 'application/x-font-opentype') return 'opentype'
        return ''
      }

      for (const font of customFonts) {
        const ref = String((font as any)?.assetRef || '').trim()
        const fontName = String((font as any)?.name || '').trim()
        if (!ref || !fontName) continue
        const id = parseAssetRef(ref)
        if (!id) continue
        registerFromDb(id)
        const url = assetUrls[id]
        if (!url) continue
        const meta = assetMeta[id]
        const format = guessFontFormat(meta?.name, meta?.mime)
        const weight = typeof (font as any)?.weight === 'number' ? (font as any).weight : 400
        const style = String((font as any)?.style || 'normal') === 'italic' ? 'italic' : 'normal'
        const display = String((font as any)?.display || 'swap') || 'swap'
        customFontCss.push(
          `@font-face{font-family:"${escapeCssString(fontName)}";src:url("${url}")${format ? ` format("${format}")` : ''};font-weight:${weight};font-style:${style};font-display:${display};}`
        )
      }

      const fontStyleId = 'nb-custom-fonts'
      if (customFontCss.length) {
        let styleEl = document.getElementById(fontStyleId) as HTMLStyleElement | null
        if (!styleEl) {
          styleEl = document.createElement('style')
          styleEl.id = fontStyleId
          document.head.appendChild(styleEl)
        }
        styleEl.textContent = customFontCss.join('')
      } else {
        const styleEl = document.getElementById(fontStyleId)
        if (styleEl) styleEl.remove()
      }

      const resolvedTokens = resolveTokensFromGlobalDesign(globalDesign)

      // Self-heal incomplete token sets (empty strings / missing required fields).
      // This makes the project data consistent and removes the warning in GlobalDesignModal.
      try {
        const missing = listMissingTokensInTokensMode(globalDesign)
        if (missing.length > 0) {
          updateGlobalDesign({ tokens: resolvedTokens })
        }
      } catch {
        // ignore
      }

      // Lazy-load self-hosted fonts only for the families that are actually selected in tokens.
      // This avoids parsing/loading hundreds of @font-face rules upfront.
      try {
        ensureSelfHostedFontFamilyLoaded(extractFirstFontFamilyName(resolvedTokens.typography.fontHeading))
        ensureSelfHostedFontFamilyLoaded(extractFirstFontFamilyName(resolvedTokens.typography.fontBase))

        const buttonFontOverride = String(((globalDesign as any)?.effects as any)?.buttonTextFont || '').trim()
        if (buttonFontOverride) {
          ensureSelfHostedFontFamilyLoaded(extractFirstFontFamilyName(buttonFontOverride))
        }
      } catch {
        // ignore
      }

      // Tokens -> CSS vars
      for (const [key, value] of buildTokenCssVars(resolvedTokens)) {
        const v = String(value || '').trim()
        if (!v) removeVar(key)
        else setVar(key, v)
      }

      // Site background (applies via .nb-page)
      const bgMode = String(site.backgroundMode || 'legacy')
      const bgColorRaw = String(site.backgroundColor || '').trim()
      if (bgMode === 'white') {
        setVar('--nb-site-bg', '#FFFFFF')
      } else if (bgMode === 'custom' && bgColorRaw) {
        setVar('--nb-site-bg', bgColorRaw)
      } else {
        removeVar('--nb-site-bg')
      }

      // Optional runtime online fonts loading (explicit opt-in)
      // In offline-only build we exclude this code from the bundle.
      if (!OFFLINE_ONLY_BUILD) {
        try {
          void import('@utils/onlineFontsRuntime').then((mod) => {
            try {
              mod.applyOnlineFontsRuntime({
                globalDesign,
                resolvedTokens,
                customFonts,
                bundledFontFamilies: BUNDLED_FONT_FAMILIES,
                builtinFontFamilies: BUILTIN_FONT_FAMILIES,
              })
            } catch {
              // ignore
            }
          })
        } catch {
          // ignore
        }
      }

      // Compatibility vars used by older blocks
      const tokenRadiusMap: Record<string, number> = {
        none: 0,
        sm: resolvedTokens.radii.sm,
        md: resolvedTokens.radii.md,
        lg: resolvedTokens.radii.lg,
        xl: resolvedTokens.radii.xl,
        full: resolvedTokens.radii.full,
      }
      const tokenButtonRadiusKey = String(resolvedTokens.components?.button?.radius || 'md')
      const tokenButtonRadius = tokenRadiusMap[tokenButtonRadiusKey] ?? resolvedTokens.radii.md
      const cardCfgRaw: any = (resolvedTokens as any)?.components?.card
      const hasCardCfg = !!cardCfgRaw && typeof cardCfgRaw === 'object' && Object.keys(cardCfgRaw).length > 0

      const cardRadiusPreset = String(cardCfgRaw?.radius || 'large') as 'none' | 'small' | 'medium' | 'large' | 'full'
      const presetRadiusMap: Record<string, number> = { none: 0, small: 8, medium: 12, large: 16, full: 9999 }
      const surfaceRadius = hasCardCfg ? (presetRadiusMap[cardRadiusPreset] ?? 16) : resolvedTokens.radii.lg

      const mediaRadiusPreset = String(cardCfgRaw?.mediaRadius || '')
      const mediaRadius =
        hasCardCfg && mediaRadiusPreset
          ? (presetRadiusMap[mediaRadiusPreset] ?? surfaceRadius)
          : surfaceRadius

      const borderWidthPx = Math.round(
        Math.max(0, Math.min(6, Number.isFinite(Number(cardCfgRaw?.borderWidthPx)) ? Number(cardCfgRaw?.borderWidthPx) : 1))
      )
      const shadowStrength = Math.max(
        0,
        Math.min(2, Number.isFinite(Number(cardCfgRaw?.shadowStrength)) ? Number(cardCfgRaw?.shadowStrength) : 1)
      )
      const shadowAlpha = Math.max(
        0,
        Math.min(2, Number.isFinite(Number(cardCfgRaw?.shadowAlpha)) ? Number(cardCfgRaw?.shadowAlpha) : shadowStrength)
      )
      const cardBgModeRaw = String(cardCfgRaw?.backgroundMode || 'custom')
      const cardBgMode = cardBgModeRaw === 'auto' ? 'auto' : cardBgModeRaw === 'glass' ? 'glass' : 'custom'
      const opacityPct = Math.round(
        Math.max(0, Math.min(100, Number.isFinite(Number(cardCfgRaw?.backgroundOpacityPct)) ? Number(cardCfgRaw?.backgroundOpacityPct) : 100))
      )
      const bgColor = String(cardCfgRaw?.backgroundColor || '').trim() || resolvedTokens.colors.surface
      const shadowColorRaw = String(cardCfgRaw?.shadowColor || '').trim() || '#0F172A'
      const shadowColorCss = hexToRgba(shadowColorRaw, 100)

      setVar('--heading-font', normalizeFontFamilyCssValue(resolvedTokens.typography.fontHeading, "'Inter', sans-serif"))
      setVar('--subheading-font', normalizeFontFamilyCssValue(resolvedTokens.typography.fontBase, "'Inter', sans-serif"))
      if (typeof resolvedTokens.typography.weightHeading === 'number') setVar('--heading-weight', String(resolvedTokens.typography.weightHeading))
      if (typeof resolvedTokens.typography.weightBase === 'number') setVar('--subheading-weight', String(resolvedTokens.typography.weightBase))

      setVar('--heading-line-height', String(resolvedTokens.typography.lineHeight))
      setVar('--text-line-height', String(resolvedTokens.typography.lineHeight))
      setVar('--mobile-heading-scale', '0.8')
      setVar('--mobile-subheading-scale', '0.9')

      setVar('--button-radius', `${tokenButtonRadius}px`)
      setVar('--button-color', resolvedTokens.colors.primary)
      setVar('--button-hover-color', resolvedTokens.colors.accent)
      setVar('--button-text-color', resolvedTokens.colors.background)
      const buttonTextFontOverride = String((effects as any)?.buttonTextFont || '').trim()
      const effectiveButtonTextFont = buttonTextFontOverride || resolvedTokens.typography.fontBase
      setVar('--button-text-font', normalizeFontFamilyCssValue(effectiveButtonTextFont, "'Inter', sans-serif"))
      const safeButtonAnimation = getSafeButtonAnimation(effects)
      if (safeButtonAnimation) setAttr('data-button-animation', safeButtonAnimation)
      else removeAttr('data-button-animation')

      // Button size preset (small/medium/large) is configured via Global Design effects.
      // Legacy scale var is kept for backward-compatible styles (.btn and older blocks).
      const buttonSize = String((effects as any)?.buttonSize || 'medium')
      const buttonSizeScale = buttonSize === 'small' ? 0.9 : buttonSize === 'large' ? 1.1 : 1
      setVar('--button-size-scale', String(buttonSizeScale))

      // Button constructor (S/M/L) for .nb-cta: paddingX/paddingY in px.
      // We expose both tier vars and the active vars used by .nb-cta.
      const defaultTier = {
        small: { paddingX: 16, paddingY: 8 },
        medium: { paddingX: 24, paddingY: 12 },
        large: { paddingX: 32, paddingY: 16 },
      }
      const tierRaw = (effects as any)?.buttonSizeTiers
      const readTier = (key: 'small' | 'medium' | 'large') => {
        const src = tierRaw && typeof tierRaw === 'object' ? (tierRaw as any)[key] : null
        const padX = Number(src?.paddingX)
        const padY = Number(src?.paddingY)
        return {
          paddingX: Math.round(Math.max(0, Math.min(96, Number.isFinite(padX) ? padX : defaultTier[key].paddingX))),
          paddingY: Math.round(Math.max(0, Math.min(64, Number.isFinite(padY) ? padY : defaultTier[key].paddingY))),
        }
      }
      const tierSmall = readTier('small')
      const tierMedium = readTier('medium')
      const tierLarge = readTier('large')
      setVar('--nb-cta-padding-x-sm', `${tierSmall.paddingX}px`)
      setVar('--nb-cta-padding-y-sm', `${tierSmall.paddingY}px`)
      setVar('--nb-cta-padding-x-md', `${tierMedium.paddingX}px`)
      setVar('--nb-cta-padding-y-md', `${tierMedium.paddingY}px`)
      setVar('--nb-cta-padding-x-lg', `${tierLarge.paddingX}px`)
      setVar('--nb-cta-padding-y-lg', `${tierLarge.paddingY}px`)

      // Font sizes are currently fixed per tier (not part of the constructor UI yet).
      setVar('--nb-cta-font-size-sm', '14px')
      setVar('--nb-cta-font-size-md', '16px')
      setVar('--nb-cta-font-size-lg', '18px')

      const safeButtonSize = buttonSize === 'small' || buttonSize === 'large' ? buttonSize : 'medium'
      const tierKey = safeButtonSize === 'small' ? 'sm' : safeButtonSize === 'large' ? 'lg' : 'md'
      setVar('--nb-cta-padding-x', `var(--nb-cta-padding-x-${tierKey})`)
      setVar('--nb-cta-padding-y', `var(--nb-cta-padding-y-${tierKey})`)
      setVar('--nb-cta-font-size', `var(--nb-cta-font-size-${tierKey})`)

      const mobileButtonScalePctRaw = (effects as any)?.mobileButtonScalePct
      const mobileButtonScalePct = Number.isFinite(Number(mobileButtonScalePctRaw)) ? Number(mobileButtonScalePctRaw) : 100
      const mobileButtonScale = Math.max(60, Math.min(120, Math.round(mobileButtonScalePct))) / 100
      setVar('--mobile-button-scale', String(mobileButtonScale))

      const mobileCardScalePctRaw = (effects as any)?.mobileCardScalePct
      const mobileCardScalePct = Number.isFinite(Number(mobileCardScalePctRaw)) ? Number(mobileCardScalePctRaw) : 100
      const mobileCardScale = Math.max(60, Math.min(120, Math.round(mobileCardScalePct))) / 100
      setVar('--mobile-card-scale', String(mobileCardScale))

      // Glint effect variables (used when buttonAnimation === 'nb-glint').
      const glintColor = String((effects as any)?.buttonGlintColor || '#FFFFFF').trim() || '#FFFFFF'
      const glintDurationMsRaw = (effects as any)?.buttonGlintDurationMs
      const glintDurationMs = Number.isFinite(Number(glintDurationMsRaw)) ? Number(glintDurationMsRaw) : 900
      const safeGlintDurationMs = Math.max(200, Math.min(3000, Math.round(glintDurationMs)))
      setVar('--button-glint-color', glintColor)
      setVar('--button-glint-duration', `${safeGlintDurationMs}ms`)

      setVar('--surface-radius', `${surfaceRadius}px`)
      setVar('--media-radius', `${mediaRadius}px`)
      setVar('--nb-radius-card', 'var(--surface-radius)')
      setVar('--nb-radius-media', 'var(--media-radius)')
      setVar('--nb-border-width', `${borderWidthPx}px`)
      setVar('--nb-border-color', resolvedTokens.colors.border)
      setVar('--nb-shadow-scale', String(shadowStrength))
      setVar('--nb-shadow-alpha', String(shadowAlpha))
      setVar('--nb-shadow-color', shadowColorCss)

      const effectiveOpacityPct = cardBgMode === 'glass' ? Math.min(opacityPct, 70) : opacityPct

      setVar('--card-color', bgColor)
      setVar('--card-opacity', String(effectiveOpacityPct / 100))
      setVar('--card-color-rgba', hexToRgba(bgColor, effectiveOpacityPct))
      if (cardBgMode === 'auto') setAttr('data-nb-card-bg', 'auto')
      else if (cardBgMode === 'glass') setAttr('data-nb-card-bg', 'glass')
      else removeAttr('data-nb-card-bg')

      // Canonical button vars are `--button-color` / `--button-hover-color`.
      // Keep legacy duplicates in sync via aliases.
      setVar('--button-bg', 'var(--button-color)')
      setVar('--btn-bg', 'var(--button-color)')
      setVar('--btn-hover-bg', 'var(--button-hover-color)')

      setVar('--section-padding', `${resolvedTokens.spacing.section}px`)
      setVar('--block-gap', `${resolvedTokens.spacing.md}px`)

    // Обновляем скорость анимации
    if (effects) {
      const speedMap = { slow: '0.5s', normal: '0.3s', fast: '0.15s' }
      const speedKey = String((effects as any).animationSpeed || 'normal') as keyof typeof speedMap
      setVar('--animation-speed', speedMap[speedKey] || '0.3s')

      // Лёгкие transitions для плашек/бордеров/теней (управляется отдельным флагом)
      const surfaceMotionEnabled = (effects as any).enableSurfaceTransitions !== false
      if (surfaceMotionEnabled) setAttr('data-nb-surface-motion', '1')
      else removeAttr('data-nb-surface-motion')

      // Глобальная дистанция reveal-анимации (px)
      const distPx = typeof (effects as any).revealDistancePx === 'number' ? (effects as any).revealDistancePx : undefined
      if (distPx != null) {
        const d = Math.max(0, Math.min(60, Math.round(Number(distPx) || 0)))
        setVar('--nb-reveal-distance', `${d}px`)
      }

      // Длительность reveal-анимации (ms)
      const durationMs = typeof (effects as any).revealDurationMs === 'number' ? (effects as any).revealDurationMs : undefined
      if (durationMs != null) {
        const d = Math.max(200, Math.min(2000, Math.round(Number(durationMs) || 700)))
        setVar('--nb-reveal-duration', `${d}ms`)
      }

      // Ступень reveal-анимации (ms)
      const staggerMs = typeof (effects as any).revealStaggerMs === 'number' ? (effects as any).revealStaggerMs : undefined
      if (staggerMs != null) {
        const s = Math.max(0, Math.min(300, Math.round(Number(staggerMs) || 0)))
        setVar('--nb-reveal-stagger', `${s}ms`)
      }

      // Кривая easing для reveal-анимации
      const easing = String((effects as any).revealEasing || '').trim()
      if (easing) {
        setVar('--nb-reveal-easing', easing)
      }

      // Только десктоп: 1/0
      const desktopOnly = (effects as any).revealDesktopOnly === true
      setVar('--nb-reveal-desktop-only', desktopOnly ? '1' : '0')

      const revealOnScroll = (effects as any).revealOnScroll === true
      const revealStyle = String((effects as any).revealStyle || 'fade-up')
      const revealEnabled = revealOnScroll && revealStyle !== 'none'
      if (revealEnabled) setAttr('data-nb-reveal-enabled', '1')
      else removeAttr('data-nb-reveal-enabled')
      if (desktopOnly) setAttr('data-nb-reveal-desktop-only', '1')
      else removeAttr('data-nb-reveal-desktop-only')

      // Если тени отключены глобально — гасим их, не ломая классы.
      if ((effects as any).enableShadows === false) {
        setVar('--nb-shadow-scale', '0')
        setVar('--nb-shadow-alpha', '0')
      }
    }

      // end applyTo
    }

    // Если есть canvas scope — применяем туда и чистим documentElement.
    // Если scope появится позже (например, при переходе на /editor), переносим через observer.
    const run = () => {
      const currentScope = getGlobalDesignScopeElements()
      if (currentScope.length > 0) {
        applyTo(currentScope)
        // Важно: токены (CSS vars) держим только на canvas scope, чтобы не влиять на UI редактора.
        // Но флаг hover-анимации кнопок полезно держать на documentElement, т.к. часть UI/оверлеев может жить вне scope.
        if (docEl) {
          clearGlobalDesignFromElement(docEl)
          const safeButtonAnimation = getSafeButtonAnimation((globalDesign as any)?.effects)
          if (safeButtonAnimation) docEl.setAttribute('data-button-animation', safeButtonAnimation)
          else docEl.removeAttribute('data-button-animation')
        }
        return { movedToScope: true }
      }
      if (docEl) applyTo([docEl])
      return { movedToScope: false }
    }

    let observer: MutationObserver | null = null
    try {
      observer = new MutationObserver(() => {
        const nextScope = getGlobalDesignScopeElements()
        if (nextScope.length > 0) {
          applyTo(nextScope)
          if (docEl) {
            clearGlobalDesignFromElement(docEl)
            const safeButtonAnimation = getSafeButtonAnimation((globalDesign as any)?.effects)
            if (safeButtonAnimation) docEl.setAttribute('data-button-animation', safeButtonAnimation)
            else docEl.removeAttribute('data-button-animation')
          }
          return
        }

        if (docEl) applyTo([docEl])
      })
      if (typeof document !== 'undefined' && document.body) {
        observer.observe(document.body, { childList: true, subtree: true })
      }
    } catch {
      // ignore
    }

    run()

    return () => {
      try {
        if (observer) observer.disconnect()
      } catch {
        // ignore
      }
    }

    // Для офлайн-экспорта и автономности используем self-hosted шрифты.
  }, [project?.globalDesign, assetUrls, assetMeta, registerFromDb])
}
