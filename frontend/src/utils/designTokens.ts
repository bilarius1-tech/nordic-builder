import type { GlobalDesign, GlobalDesignTokens } from '@/types'

export const DEFAULT_TOKENS: GlobalDesignTokens = {
  colors: {
    primary: '#2C5F2D',
    secondary: '#97BC62',
    accent: '#F59E0B',
    background: '#FFFFFF',
    surface: '#F8FAFC',
    text: '#1A1A1A',
    textMuted: '#6B7280',
    border: '#E5E7EB'
  },
  typography: {
    fontBase: 'Inter',
    fontHeading: 'Inter',
    weightBase: 400,
    weightHeading: 700,
    baseSize: 16,
    scale: 1.25,
    mobileBaseSize: 16,
    mobileScale: 1.25,
    lineHeight: 1.5,
    letterSpacing: '0',
    roleSizesPx: {},
    roleSizesMobilePx: {},
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 32,
    xl: 64,
    section: 96
  },
  radii: {
    sm: 6,
    md: 12,
    lg: 20,
    xl: 32,
    full: 999
  },
  components: {
    button: {
      variant: 'solid',
      radius: 'md'
    }
  }
}

const TYPOGRAPHY_ROLE_IDS: ReadonlyArray<'h0' | 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'caption'> = [
  'h0',
  'h1',
  'h2',
  'h3',
  'h4',
  'body',
  'caption',
]

function hasTokenValue(value: unknown): boolean {
  return value !== undefined && value !== null && String(value).trim() !== ''
}

function getByPath(obj: any, path: string): unknown {
  const parts = path.split('.')
  let cur: any = obj
  for (const p of parts) {
    if (!cur || typeof cur !== 'object') return undefined
    cur = cur[p]
  }
  return cur
}

const REQUIRED_TOKEN_PATHS: string[] = [
  'colors.primary',
  'colors.secondary',
  'colors.accent',
  'colors.background',
  'colors.surface',
  'colors.text',
  'colors.textMuted',
  'colors.border',
  'typography.fontBase',
  'typography.fontHeading',
  'typography.weightBase',
  'typography.weightHeading',
  'typography.baseSize',
  'typography.scale',
  'typography.lineHeight',
  'typography.letterSpacing',
  'spacing.xs',
  'spacing.sm',
  'spacing.md',
  'spacing.lg',
  'spacing.xl',
  'spacing.section',
  'radii.sm',
  'radii.md',
  'radii.lg',
  'radii.xl',
  'radii.full',
  'components.button.variant',
  'components.button.radius'
]

export function listMissingTokensInTokensMode(globalDesign?: GlobalDesign): string[] {
  const rawTokens = globalDesign?.tokens
  return REQUIRED_TOKEN_PATHS.filter((path) => !hasTokenValue(getByPath(rawTokens, path)))
}

const WARNED_MISSING_TOKENS_KEYS = new Set<string>()

function warnMissingTokensOnce(globalDesign?: GlobalDesign): void {
  const missing = listMissingTokensInTokensMode(globalDesign)
  if (missing.length === 0) return

  const key = missing.join('|')
  if (WARNED_MISSING_TOKENS_KEYS.has(key)) return
  WARNED_MISSING_TOKENS_KEYS.add(key)

  console.warn(
    '[NB][tokens] В режиме “tokens” отсутствуют значения для токенов (будут использованы DEFAULT_TOKENS):',
    missing
  )
}

function normalizeFontFamilyCssValue(raw: unknown, fallback: string): string {
  const v = String(raw ?? '').trim()
  if (!v) return fallback
  if (v.includes(',') || v.startsWith('var(') || v.startsWith('"') || v.startsWith("'")) {
    return v
  }
  return `'${v}', sans-serif`
}

function isPlainObject(v: any): v is Record<string, any> {
  if (!v || typeof v !== 'object') return false
  const proto = Object.getPrototypeOf(v)
  return proto === Object.prototype || proto === null
}

function normalizeNonEmptyString(raw: unknown, fallback: string): string {
  const v = String(raw ?? '').trim()
  return v ? v : fallback
}

function normalizeFiniteNumber(raw: unknown, fallback?: number): number {
  if (typeof raw === 'string' && raw.trim() === '') {
    return fallback !== undefined ? fallback : 0
  }

  const n = typeof raw === 'number' ? raw : Number(raw)
  return Number.isFinite(n) ? n : (fallback !== undefined ? fallback : 0)
}

function normalizeRoleSizes(raw: unknown): Partial<Record<string, number>> {
  const src: any = isPlainObject(raw) ? raw : {}
  const out: Record<string, number> = {}

  for (const id of TYPOGRAPHY_ROLE_IDS) {
    const v = normalizeFiniteNumber(src[id], NaN)
    if (!Number.isFinite(v)) continue
    const clamped = Math.round(Math.max(8, Math.min(200, v)))
    out[id] = clamped
  }

  return out
}

function mergeDefaults(tokens?: Partial<GlobalDesignTokens>): GlobalDesignTokens {
  const src: any = isPlainObject(tokens) ? tokens : {}

  const colorsIn: any = isPlainObject(src.colors) ? src.colors : {}
  const typographyIn: any = isPlainObject(src.typography) ? src.typography : {}
  const spacingIn: any = isPlainObject(src.spacing) ? src.spacing : {}
  const radiiIn: any = isPlainObject(src.radii) ? src.radii : {}
  const componentsIn: any = isPlainObject(src.components) ? src.components : {}
  const buttonIn: any = isPlainObject(componentsIn.button) ? componentsIn.button : {}

  // Важно: пустые строки и нечисловые значения не должны "перебивать" DEFAULT_TOKENS.
  const next: GlobalDesignTokens = {
    colors: {
      ...DEFAULT_TOKENS.colors,
      ...colorsIn,
      primary: normalizeNonEmptyString(colorsIn.primary, DEFAULT_TOKENS.colors.primary),
      secondary: normalizeNonEmptyString(colorsIn.secondary, DEFAULT_TOKENS.colors.secondary),
      accent: normalizeNonEmptyString(colorsIn.accent, DEFAULT_TOKENS.colors.accent),
      background: normalizeNonEmptyString(colorsIn.background, DEFAULT_TOKENS.colors.background),
      surface: normalizeNonEmptyString(colorsIn.surface, DEFAULT_TOKENS.colors.surface),
      text: normalizeNonEmptyString(colorsIn.text, DEFAULT_TOKENS.colors.text),
      textMuted: normalizeNonEmptyString(colorsIn.textMuted, DEFAULT_TOKENS.colors.textMuted),
      border: normalizeNonEmptyString(colorsIn.border, DEFAULT_TOKENS.colors.border),
    },
    typography: {
      ...DEFAULT_TOKENS.typography,
      ...typographyIn,
      fontBase: normalizeNonEmptyString(typographyIn.fontBase, DEFAULT_TOKENS.typography.fontBase),
      fontHeading: normalizeNonEmptyString(typographyIn.fontHeading, DEFAULT_TOKENS.typography.fontHeading),
      weightBase: normalizeFiniteNumber(typographyIn.weightBase, DEFAULT_TOKENS.typography.weightBase),
      weightHeading: normalizeFiniteNumber(typographyIn.weightHeading, DEFAULT_TOKENS.typography.weightHeading),
      baseSize: normalizeFiniteNumber(typographyIn.baseSize, DEFAULT_TOKENS.typography.baseSize),
      scale: normalizeFiniteNumber(typographyIn.scale, DEFAULT_TOKENS.typography.scale),
      mobileBaseSize: normalizeFiniteNumber(typographyIn.mobileBaseSize, DEFAULT_TOKENS.typography.mobileBaseSize),
      mobileScale: normalizeFiniteNumber(typographyIn.mobileScale, DEFAULT_TOKENS.typography.mobileScale),
      lineHeight: normalizeFiniteNumber(typographyIn.lineHeight, DEFAULT_TOKENS.typography.lineHeight),
      letterSpacing: normalizeNonEmptyString(typographyIn.letterSpacing, DEFAULT_TOKENS.typography.letterSpacing),
      roleSizesPx: normalizeRoleSizes(typographyIn.roleSizesPx),
      roleSizesMobilePx: normalizeRoleSizes(typographyIn.roleSizesMobilePx),
    },
    spacing: {
      ...DEFAULT_TOKENS.spacing,
      ...spacingIn,
      xs: normalizeFiniteNumber(spacingIn.xs, DEFAULT_TOKENS.spacing.xs),
      sm: normalizeFiniteNumber(spacingIn.sm, DEFAULT_TOKENS.spacing.sm),
      md: normalizeFiniteNumber(spacingIn.md, DEFAULT_TOKENS.spacing.md),
      lg: normalizeFiniteNumber(spacingIn.lg, DEFAULT_TOKENS.spacing.lg),
      xl: normalizeFiniteNumber(spacingIn.xl, DEFAULT_TOKENS.spacing.xl),
      section: normalizeFiniteNumber(spacingIn.section, DEFAULT_TOKENS.spacing.section),
    },
    radii: {
      ...DEFAULT_TOKENS.radii,
      ...radiiIn,
      sm: normalizeFiniteNumber(radiiIn.sm, DEFAULT_TOKENS.radii.sm),
      md: normalizeFiniteNumber(radiiIn.md, DEFAULT_TOKENS.radii.md),
      lg: normalizeFiniteNumber(radiiIn.lg, DEFAULT_TOKENS.radii.lg),
      xl: normalizeFiniteNumber(radiiIn.xl, DEFAULT_TOKENS.radii.xl),
      full: normalizeFiniteNumber(radiiIn.full, DEFAULT_TOKENS.radii.full),
    },
    components: {
      ...componentsIn,
      button: {
        ...DEFAULT_TOKENS.components?.button,
        ...buttonIn,
        variant: normalizeNonEmptyString(buttonIn.variant, DEFAULT_TOKENS.components?.button?.variant || 'solid'),
        radius: normalizeNonEmptyString(buttonIn.radius, DEFAULT_TOKENS.components?.button?.radius || 'md'),
      },
    },
  }

  return next
}

export function resolveTokensFromGlobalDesign(globalDesign?: GlobalDesign): GlobalDesignTokens {
  const rawTokens = globalDesign?.tokens
  const tokens = mergeDefaults(rawTokens)
  warnMissingTokensOnce(globalDesign)

  return tokens
}

export function buildTokenCssVars(tokens: GlobalDesignTokens): Array<[string, string]> {
  const vars: Array<[string, string]> = []
  const colors = tokens.colors
  const typography = tokens.typography
  const spacing = tokens.spacing
  const radii = tokens.radii

  const safeBasePx = Number.isFinite(Number(typography.baseSize)) ? Math.max(10, Math.min(64, Number(typography.baseSize))) : 16
  const safeScale = Number.isFinite(Number(typography.scale)) ? Math.max(1.05, Math.min(1.8, Number(typography.scale))) : 1.25
  const safeMobileBasePx = Number.isFinite(Number((typography as any).mobileBaseSize))
    ? Math.max(10, Math.min(64, Number((typography as any).mobileBaseSize)))
    : safeBasePx
  const safeMobileScale = Number.isFinite(Number((typography as any).mobileScale))
    ? Math.max(1.05, Math.min(1.8, Number((typography as any).mobileScale)))
    : safeScale
  const pow = (v: number, exp: number) => {
    // Integer exponent only (stable + predictable for UX).
    let out = 1
    for (let i = 0; i < exp; i++) out *= v
    return out
  }

  const roleSizes: any = (typography as any).roleSizesPx
  const roleSizesMobile: any = (typography as any).roleSizesMobilePx
  const pickRoleSize = (roleId: string, fallbackPx: number, src: any) => {
    const v = typeof src?.[roleId] === 'number' ? src[roleId] : Number(src?.[roleId])
    if (!Number.isFinite(v)) return fallbackPx
    return Math.max(8, Math.min(200, Math.round(v)))
  }

  // Canonical typography role sizes (token-first).
  // These vars are meant to be used by .nb-h0/.nb-h1/.nb-h2/.nb-h3/.nb-h4/.nb-body/.nb-caption.
  // We intentionally keep them derived from baseSize+scale to avoid exploding the token surface.
  const h0PxBase = safeBasePx * pow(safeScale, 5)
  const h1PxBase = safeBasePx * pow(safeScale, 3)
  const h2PxBase = safeBasePx * pow(safeScale, 2)
  const h3PxBase = safeBasePx * pow(safeScale, 1)
  const h4PxBase = safeBasePx * pow(safeScale, 0)
  const bodyPxBase = safeBasePx
  const captionPxBase = safeBasePx / safeScale

  const h0Px = pickRoleSize('h0', h0PxBase, roleSizes)
  const h1Px = pickRoleSize('h1', h1PxBase, roleSizes)
  const h2Px = pickRoleSize('h2', h2PxBase, roleSizes)
  const h3Px = pickRoleSize('h3', h3PxBase, roleSizes)
  const h4Px = pickRoleSize('h4', h4PxBase, roleSizes)
  const bodyPx = pickRoleSize('body', bodyPxBase, roleSizes)
  const captionPx = pickRoleSize('caption', captionPxBase, roleSizes)

  const h0PxMobileBase = safeMobileBasePx * pow(safeMobileScale, 5)
  const h1PxMobileBase = safeMobileBasePx * pow(safeMobileScale, 3)
  const h2PxMobileBase = safeMobileBasePx * pow(safeMobileScale, 2)
  const h3PxMobileBase = safeMobileBasePx * pow(safeMobileScale, 1)
  const h4PxMobileBase = safeMobileBasePx * pow(safeMobileScale, 0)
  const bodyPxMobileBase = safeMobileBasePx
  const captionPxMobileBase = safeMobileBasePx / safeMobileScale

  const h0PxMobile = pickRoleSize('h0', h0PxMobileBase, roleSizesMobile)
  const h1PxMobile = pickRoleSize('h1', h1PxMobileBase, roleSizesMobile)
  const h2PxMobile = pickRoleSize('h2', h2PxMobileBase, roleSizesMobile)
  const h3PxMobile = pickRoleSize('h3', h3PxMobileBase, roleSizesMobile)
  const h4PxMobile = pickRoleSize('h4', h4PxMobileBase, roleSizesMobile)
  const bodyPxMobile = pickRoleSize('body', bodyPxMobileBase, roleSizesMobile)
  const captionPxMobile = pickRoleSize('caption', captionPxMobileBase, roleSizesMobile)

  vars.push(['--color-primary', colors.primary])
  vars.push(['--color-secondary', colors.secondary])
  vars.push(['--color-accent', colors.accent])
  vars.push(['--color-background', colors.background])
  vars.push(['--color-surface', colors.surface])
  vars.push(['--color-text', colors.text])
  vars.push(['--color-text-muted', colors.textMuted])
  vars.push(['--color-border', colors.border])

  vars.push(['--font-base', normalizeFontFamilyCssValue(typography.fontBase, "'Inter', sans-serif")])
  vars.push(['--font-heading', normalizeFontFamilyCssValue(typography.fontHeading, "'Inter', sans-serif")])
  if (typeof typography.weightBase === 'number') {
    vars.push(['--subheading-weight', String(typography.weightBase)])
  }
  if (typeof typography.weightHeading === 'number') {
    vars.push(['--heading-weight', String(typography.weightHeading)])
  }
  vars.push(['--font-base-size', `${typography.baseSize}px`])
  vars.push(['--font-scale', String(typography.scale)])
  // Compatibility: some older styles reference --line-height.
  // Canonical typography roles in index.css use --text-line-height.
  vars.push(['--line-height', String(typography.lineHeight)])
  vars.push(['--text-line-height', String(typography.lineHeight)])
  vars.push(['--letter-spacing', String(typography.letterSpacing)])

  vars.push(['--typo-h0-size', `${h0Px}px`])
  vars.push(['--typo-h1-size', `${h1Px}px`])
  vars.push(['--typo-h2-size', `${h2Px}px`])
  vars.push(['--typo-h3-size', `${h3Px}px`])
  vars.push(['--typo-h4-size', `${h4Px}px`])
  vars.push(['--typo-body-size', `${bodyPx}px`])
  vars.push(['--typo-caption-size', `${captionPx}px`])

  // Mobile typography vars (used via CSS media queries).
  vars.push(['--typo-h0-size-mobile', `${h0PxMobile}px`])
  vars.push(['--typo-h1-size-mobile', `${h1PxMobile}px`])
  vars.push(['--typo-h2-size-mobile', `${h2PxMobile}px`])
  vars.push(['--typo-h3-size-mobile', `${h3PxMobile}px`])
  vars.push(['--typo-h4-size-mobile', `${h4PxMobile}px`])
  vars.push(['--typo-body-size-mobile', `${bodyPxMobile}px`])
  vars.push(['--typo-caption-size-mobile', `${captionPxMobile}px`])

  vars.push(['--space-xs', `${spacing.xs}px`])
  vars.push(['--space-sm', `${spacing.sm}px`])
  vars.push(['--space-md', `${spacing.md}px`])
  vars.push(['--space-lg', `${spacing.lg}px`])
  vars.push(['--space-xl', `${spacing.xl}px`])
  vars.push(['--space-section', `${spacing.section}px`])

  vars.push(['--radius-sm', `${radii.sm}px`])
  vars.push(['--radius-md', `${radii.md}px`])
  vars.push(['--radius-lg', `${radii.lg}px`])
  vars.push(['--radius-xl', `${radii.xl}px`])
  vars.push(['--radius-full', `${radii.full}px`])

  return vars
}
