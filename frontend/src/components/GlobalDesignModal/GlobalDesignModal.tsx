import { useState, useMemo, useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import { useEditorStore } from '@store/editorStore'
import type { GlobalDesignFont, StyleSlotRoleId, TypographyRoleId } from '@/types'
import NbIcon from '@components/UI/NbIcon'
import { addAssetFromFile } from '@utils/assetDb'
import { assetRef } from '@utils/assetRef'
import { v4 as uuidv4 } from 'uuid'
import { 
  PALETTE_PRESETS, 
  TYPOGRAPHY_PRESETS, 
  CARD_STYLE_PRESETS,
  STYLE_PRESETS
} from '@utils/designPresets'
import { buildTokenCssVars, DEFAULT_TOKENS, listMissingTokensInTokensMode, resolveTokensFromGlobalDesign } from '@utils/designTokens'
import { getBundledDirForFamily, getBundledWeightsForFamily, listBundledFontFamilies } from '@/generated/fontManifest'
import { BUILTIN_FONT_CATALOG } from '@utils/fontCatalog'

const DEFAULT_WEIGHT_OPTIONS: number[] = [300, 400, 500, 600, 700, 800, 900]

const REVEAL_STYLE_HINTS: Record<string, string> = {
  'fade-up': 'Плавное появление снизу с лёгким увеличением.',
  fade: 'Только прозрачность без движения.',
  'from-left': 'Появление слева (сдвиг по X).',
  'from-right': 'Появление справа (сдвиг по X).',
  scale: 'Плавное масштабирование без смещения.',
  blur: 'Появление с лёгким размитием.',
  rotate: 'Появление с небольшим поворотом.',
  none: 'Анимация отключена.'
}

const REVEAL_EASING_OPTIONS = [
  { value: 'cubic-bezier(0.2, 0.7, 0.2, 1)', label: 'Мягкая' },
  { value: 'ease-out', label: 'Ease-out' },
  { value: 'ease-in-out', label: 'Ease-in-out' },
  { value: 'cubic-bezier(0.16, 1, 0.3, 1)', label: 'Эластичная' },
  { value: 'cubic-bezier(0.4, 0, 0.2, 1)', label: 'Material' },
]

const STYLE_SLOT_ROLE_LABELS: Record<StyleSlotRoleId, string> = {
  h0: 'H0 (Hero)',
  h1: 'H1',
  h2: 'H2',
  h3: 'H3',
  h4: 'H4',
  heading: 'Заголовок (Heading)',
  subheading: 'Подзаголовок (Subheading)',
  body: 'Основной текст (Body)',
  caption: 'Подпись / мелкий текст (Caption)',
  buttonPrimary: 'Кнопка (Primary)',
  buttonSecondary: 'Кнопка (Secondary)',
}

const TYPOGRAPHY_ROLE_IDS: readonly TypographyRoleId[] = ['h0', 'h1', 'h2', 'h3', 'h4', 'body', 'caption']

const TYPOGRAPHY_ROLE_LABELS: Record<TypographyRoleId, string> = {
  h0: 'H0 (Hero)',
  h1: 'H1',
  h2: 'H2',
  h3: 'H3',
  h4: 'H4',
  body: 'Body',
  caption: 'Caption',
}

const STYLE_SLOT_TEXT_ROLES: readonly StyleSlotRoleId[] = ['heading', 'subheading', 'body', 'caption']
const STYLE_SLOT_BUTTON_ROLES: readonly StyleSlotRoleId[] = ['buttonPrimary', 'buttonSecondary']

function isEmptyObj(value: unknown): boolean {
  if (!value || typeof value !== 'object') return true
  for (const _k in value as any) return false
  return true
}

function cleanStyleSlotRoles(raw: any): Partial<Record<StyleSlotRoleId, any>> {
  const roles = raw && typeof raw === 'object' ? raw : {}
  const out: any = {}

  for (const roleId of [...STYLE_SLOT_TEXT_ROLES, ...STYLE_SLOT_BUTTON_ROLES]) {
    const role = roles[roleId]
    if (!role || typeof role !== 'object') continue

    const nextRole: any = {}

    const t = role.text && typeof role.text === 'object' ? role.text : null
    if (t) {
      const nextText: any = {}
      const fontFamily = String(t.fontFamily || '').trim()
      const color = String(t.color || '').trim()
      const weight = Number(t.weight)
      const letterSpacing = Number(t.letterSpacing)
      const lineHeight = Number(t.lineHeight)

      if (fontFamily) nextText.fontFamily = fontFamily
      if (color) nextText.color = color
      if (Number.isFinite(weight)) nextText.weight = weight
      if (Number.isFinite(letterSpacing)) nextText.letterSpacing = letterSpacing
      if (Number.isFinite(lineHeight)) nextText.lineHeight = lineHeight

      if (!isEmptyObj(nextText)) nextRole.text = nextText
    }

    const b = role.button && typeof role.button === 'object' ? role.button : null
    if (b) {
      const nextButton: any = {}
      const bgColor = String(b.bgColor || '').trim()
      const textColor = String(b.textColor || '').trim()
      const borderColor = String(b.borderColor || '').trim()
      const radius = Number(b.radius)

      if (bgColor) nextButton.bgColor = bgColor
      if (textColor) nextButton.textColor = textColor
      if (borderColor) nextButton.borderColor = borderColor
      if (Number.isFinite(radius)) nextButton.radius = radius

      if (!isEmptyObj(nextButton)) nextRole.button = nextButton
    }

    if (!isEmptyObj(nextRole)) out[roleId] = nextRole
  }

  return out
}

interface GlobalDesignModalProps {
  isOpen: boolean
  onClose: () => void
}

type FontWeight = 300 | 400 | 500 | 600 | 700 | 800 | 900
type TabId = 'presets' | 'tokens' | 'effects' | 'kit' | 'typography' | 'buttons' | 'cards'

const VISIBLE_GLOBAL_DESIGN_TABS: readonly TabId[] = ['presets', 'tokens', 'typography', 'effects', 'buttons', 'kit']
const DEFAULT_GLOBAL_DESIGN_TAB: TabId = 'presets'

function toFontWeight(value: string, fallback: FontWeight): FontWeight {
  const n = parseInt(value || '', 10)
  const allowed: FontWeight[] = [300, 400, 500, 600, 700, 800, 900]
  return (allowed as number[]).includes(n) ? (n as FontWeight) : fallback
}

function hexToRgba(hex: string, opacity: number): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) return hex
  const r = parseInt(result[1], 16)
  const g = parseInt(result[2], 16)
  const b = parseInt(result[3], 16)
  return `rgba(${r}, ${g}, ${b}, ${opacity / 100})`
}

export default function GlobalDesignModal({ isOpen, onClose }: GlobalDesignModalProps) {
  const { project, updateGlobalDesign } = useEditorStore()

  const OFFLINE_ONLY_BUILD = import.meta.env.VITE_OFFLINE_ONLY === '1'
  
  const [activeTab, setActiveTab] = useState<TabId>('presets')

  useEffect(() => {
    if (!VISIBLE_GLOBAL_DESIGN_TABS.includes(activeTab)) {
      setActiveTab(DEFAULT_GLOBAL_DESIGN_TAB)
    }
  }, [activeTab])

  const resolvedTokens = useMemo(() => resolveTokensFromGlobalDesign(project?.globalDesign), [project?.globalDesign])
  const missingTokens = useMemo(() => listMissingTokensInTokensMode(project?.globalDesign), [project?.globalDesign])

  const [styleSlotRoles, setStyleSlotRoles] = useState<Record<string, any>>(
    () => (((project as any)?.globalDesign as any)?.styleSlots?.roles as any) || {},
  )

  const setStyleSlotRoleField = (
    roleId: StyleSlotRoleId,
    kind: 'text' | 'button',
    field: string,
    value: any,
  ) => {
    setStyleSlotRoles((prev) => {
      const next = { ...(prev || {}) } as any
      const prevRole = (next as any)[roleId]
      const role = prevRole && typeof prevRole === 'object' ? { ...prevRole } : {}
      const prevKind = role[kind]
      const nextKind = prevKind && typeof prevKind === 'object' ? { ...prevKind } : {}
      nextKind[field] = value
      role[kind] = nextKind
      next[roleId] = role
      return next
    })
  }

  // Tokens
  const [tokenPrimary, setTokenPrimary] = useState(resolvedTokens.colors.primary)
  const [tokenSecondary, setTokenSecondary] = useState(resolvedTokens.colors.secondary)
  const [tokenAccent, setTokenAccent] = useState(resolvedTokens.colors.accent)
  const [tokenBackground, setTokenBackground] = useState(resolvedTokens.colors.background)
  const [tokenSurface, setTokenSurface] = useState(resolvedTokens.colors.surface)
  const [tokenText, setTokenText] = useState(resolvedTokens.colors.text)
  const [tokenTextMuted, setTokenTextMuted] = useState(resolvedTokens.colors.textMuted)
  const [tokenBorder, setTokenBorder] = useState(resolvedTokens.colors.border)

  const [tokenFontBase, setTokenFontBase] = useState(resolvedTokens.typography.fontBase)
  const [tokenFontHeading, setTokenFontHeading] = useState(resolvedTokens.typography.fontHeading)
  const [tokenHeadingWeight, setTokenHeadingWeight] = useState<FontWeight>(
    toFontWeight(String((resolvedTokens.typography as any)?.weightHeading ?? 700), 700)
  )
  const [tokenBaseWeight, setTokenBaseWeight] = useState<FontWeight>(
    toFontWeight(String((resolvedTokens.typography as any)?.weightBase ?? 400), 400)
  )
  const [tokenBaseSize, setTokenBaseSize] = useState(resolvedTokens.typography.baseSize)
  const [tokenScale, setTokenScale] = useState(resolvedTokens.typography.scale)
  const [tokenMobileBaseSize, setTokenMobileBaseSize] = useState<number>(
    Number((resolvedTokens.typography as any).mobileBaseSize) || resolvedTokens.typography.baseSize
  )
  const [tokenMobileScale, setTokenMobileScale] = useState<number>(
    Number((resolvedTokens.typography as any).mobileScale) || resolvedTokens.typography.scale
  )
  const [tokenLineHeight, setTokenLineHeight] = useState(resolvedTokens.typography.lineHeight)
  const [tokenLetterSpacing, setTokenLetterSpacing] = useState(resolvedTokens.typography.letterSpacing)

  const [tokenRoleSizesPx, setTokenRoleSizesPx] = useState<Record<TypographyRoleId, string>>(() => {
    const src: any = (resolvedTokens.typography as any).roleSizesPx
    const out: any = {}
    for (const id of TYPOGRAPHY_ROLE_IDS) out[id] = src && src[id] != null ? String(src[id]) : ''
    return out
  })

  const [tokenRoleSizesMobilePx, setTokenRoleSizesMobilePx] = useState<Record<TypographyRoleId, string>>(() => {
    const src: any = (resolvedTokens.typography as any).roleSizesMobilePx
    const out: any = {}
    for (const id of TYPOGRAPHY_ROLE_IDS) out[id] = src && src[id] != null ? String(src[id]) : ''
    return out
  })

  const [tokenSpaceXs, setTokenSpaceXs] = useState(resolvedTokens.spacing.xs)
  const [tokenSpaceSm, setTokenSpaceSm] = useState(resolvedTokens.spacing.sm)
  const [tokenSpaceMd, setTokenSpaceMd] = useState(resolvedTokens.spacing.md)
  const [tokenSpaceLg, setTokenSpaceLg] = useState(resolvedTokens.spacing.lg)
  const [tokenSpaceXl, setTokenSpaceXl] = useState(resolvedTokens.spacing.xl)
  const [tokenSpaceSection, setTokenSpaceSection] = useState(resolvedTokens.spacing.section)

  const [tokenRadiusSm, setTokenRadiusSm] = useState(resolvedTokens.radii.sm)
  const [tokenRadiusMd, setTokenRadiusMd] = useState(resolvedTokens.radii.md)
  const [tokenRadiusLg, setTokenRadiusLg] = useState(resolvedTokens.radii.lg)
  const [tokenRadiusXl, setTokenRadiusXl] = useState(resolvedTokens.radii.xl)
  const [tokenRadiusFull, setTokenRadiusFull] = useState(resolvedTokens.radii.full)

  const [tokenButtonVariant, setTokenButtonVariant] = useState(resolvedTokens.components?.button?.variant || 'solid')
  const [tokenButtonRadius, setTokenButtonRadius] = useState(resolvedTokens.components?.button?.radius || 'md')

  const [customFonts, setCustomFonts] = useState<GlobalDesignFont[]>(
    Array.isArray((project?.globalDesign as any)?.fonts) ? ((project?.globalDesign as any)?.fonts as GlobalDesignFont[]) : []
  )
  const [newFontName, setNewFontName] = useState('')
  const [newFontWeight, setNewFontWeight] = useState<GlobalDesignFont['weight']>(400)
  const [newFontItalic, setNewFontItalic] = useState(false)
  const [newFontFile, setNewFontFile] = useState<File | null>(null)
  const [isFontUploading, setIsFontUploading] = useState(false)
  const [fontFileInputKey, setFontFileInputKey] = useState(0)
  
  // Typography
  const [headingFont, setHeadingFont] = useState(resolvedTokens.typography.fontHeading || DEFAULT_TOKENS.typography.fontHeading)
  const [subheadingFont, setSubheadingFont] = useState(resolvedTokens.typography.fontBase || DEFAULT_TOKENS.typography.fontBase)
  const [, setHeadingWeight] = useState<FontWeight>(
    toFontWeight(String((resolvedTokens.typography as any)?.weightHeading ?? 700), 700)
  )
  const [, setSubheadingWeight] = useState<FontWeight>(
    toFontWeight(String((resolvedTokens.typography as any)?.weightBase ?? 400), 400)
  )
  const [, setHeadingLineHeight] = useState(
    Math.round((resolvedTokens.typography.lineHeight ?? DEFAULT_TOKENS.typography.lineHeight) * 100)
  )
  const [, setTextLineHeight] = useState(
    Math.round((resolvedTokens.typography.lineHeight ?? DEFAULT_TOKENS.typography.lineHeight) * 100)
  )
  
  // Buttons
  const [buttonRadius, setButtonRadius] = useState('medium')
  const [buttonSize, setButtonSize] = useState(() => {
    const raw = String(((project?.globalDesign as any)?.effects?.buttonSize ?? 'medium') as any)
    return raw === 'small' || raw === 'medium' || raw === 'large' ? raw : 'medium'
  })
  const [, setButtonColor] = useState(resolvedTokens.colors.primary || DEFAULT_TOKENS.colors.primary)
  const [, setButtonHoverColor] = useState(resolvedTokens.colors.accent || DEFAULT_TOKENS.colors.accent)
  const [, setButtonTextColor] = useState('#FFFFFF')
  const [buttonTextFont, setButtonTextFont] = useState(() => {
    const fromEffects = String(((project?.globalDesign as any)?.effects?.buttonTextFont ?? '') as any).trim()
    return fromEffects || resolvedTokens.typography.fontBase || DEFAULT_TOKENS.typography.fontBase
  })
  const [buttonAnimation, setButtonAnimation] = useState(() => {
    const v = String(((project?.globalDesign as any)?.effects?.buttonAnimation ?? '') as any).trim()
    if (!v || v === 'none') return ''
    return v
  })

  const lastNonGlintButtonAnimationRef = useRef<string>('')
  useEffect(() => {
    const v = String(buttonAnimation || '').trim()
    if (!v || v === 'none') {
      lastNonGlintButtonAnimationRef.current = ''
      return
    }
    if (v !== 'nb-glint') lastNonGlintButtonAnimationRef.current = v
  }, [buttonAnimation])
  const [buttonGlintColor, setButtonGlintColor] = useState(
    String(((project?.globalDesign as any)?.effects?.buttonGlintColor ?? '#FFFFFF') as any) || '#FFFFFF',
  )
  const [buttonGlintDurationMs, setButtonGlintDurationMs] = useState(() => {
    const raw = (project?.globalDesign as any)?.effects?.buttonGlintDurationMs
    const n = Number(raw)
    return Number.isFinite(n) ? n : 900
  })
  const [mobileButtonScalePct, setMobileButtonScalePct] = useState(
    (() => {
      const raw = (project?.globalDesign as any)?.effects?.mobileButtonScalePct
      const n = Number(raw)
      return Number.isFinite(n) ? Math.round(n) : 100
    })()
  )

  // Button size constructor (S/M/L): paddingX/paddingY in px.
  const [buttonTierSmPadX, setButtonTierSmPadX] = useState(() => {
    const raw = (project?.globalDesign as any)?.effects?.buttonSizeTiers?.small?.paddingX
    const n = Number(raw)
    return Number.isFinite(n) ? n : 16
  })
  const [buttonTierSmPadY, setButtonTierSmPadY] = useState(() => {
    const raw = (project?.globalDesign as any)?.effects?.buttonSizeTiers?.small?.paddingY
    const n = Number(raw)
    return Number.isFinite(n) ? n : 8
  })
  const [buttonTierMdPadX, setButtonTierMdPadX] = useState(() => {
    const raw = (project?.globalDesign as any)?.effects?.buttonSizeTiers?.medium?.paddingX
    const n = Number(raw)
    return Number.isFinite(n) ? n : 24
  })
  const [buttonTierMdPadY, setButtonTierMdPadY] = useState(() => {
    const raw = (project?.globalDesign as any)?.effects?.buttonSizeTiers?.medium?.paddingY
    const n = Number(raw)
    return Number.isFinite(n) ? n : 12
  })
  const [buttonTierLgPadX, setButtonTierLgPadX] = useState(() => {
    const raw = (project?.globalDesign as any)?.effects?.buttonSizeTiers?.large?.paddingX
    const n = Number(raw)
    return Number.isFinite(n) ? n : 32
  })
  const [buttonTierLgPadY, setButtonTierLgPadY] = useState(() => {
    const raw = (project?.globalDesign as any)?.effects?.buttonSizeTiers?.large?.paddingY
    const n = Number(raw)
    return Number.isFinite(n) ? n : 16
  })

  // Cards/Components
  const [mobileCardScalePct, setMobileCardScalePct] = useState(
    (() => {
      const raw = (project?.globalDesign as any)?.effects?.mobileCardScalePct
      const n = Number(raw)
      return Number.isFinite(n) ? Math.round(n) : 100
    })()
  )

  // Site background (public render/export only)
  const initialSiteMode = (((project?.globalDesign as any)?.site?.backgroundMode ?? 'legacy') as any) as
    | 'legacy'
    | 'white'
    | 'custom'
  const [siteBgMode, setSiteBgMode] = useState<'legacy' | 'white' | 'custom'>(initialSiteMode)
  const [siteBgColor, setSiteBgColor] = useState<string>(((project?.globalDesign as any)?.site?.backgroundColor ?? '#FFFFFF') as string)

  // Runtime online fonts (editor/preview) opt-in. Env-gated for safety.
  const isGoogleFontsRuntimeAvailable = !OFFLINE_ONLY_BUILD && import.meta.env.VITE_ALLOW_GOOGLE_FONTS === '1'
  const [allowGoogleFontsRuntime, setAllowGoogleFontsRuntime] = useState<boolean>(() => {
    if (OFFLINE_ONLY_BUILD) return false
    return ((project?.globalDesign as any)?.site?.allowGoogleFontsRuntime ?? false) === true
  })

  const [surfaceRadius, setSurfaceRadius] = useState(
    (((project?.globalDesign as any)?.tokens?.components?.card?.radius ?? 'large') as
      | 'none'
      | 'small'
      | 'medium'
      | 'large'
      | 'full')
  )
  const [mediaRadius, setMediaRadius] = useState(
    (((project?.globalDesign as any)?.tokens?.components?.card?.mediaRadius ?? '') as
      | ''
      | 'none'
      | 'small'
      | 'medium'
      | 'large'
      | 'full')
  )
  const [borderWidthPx, setBorderWidthPx] = useState(
    (() => {
      const raw = (project?.globalDesign as any)?.tokens?.components?.card?.borderWidthPx
      const n = Number(raw)
      return Number.isFinite(n) ? n : 1
    })()
  )
  const [shadowStrengthPct, setShadowStrengthPct] = useState(
    (() => {
      const raw = (project?.globalDesign as any)?.tokens?.components?.card?.shadowStrength
      const n = Number(raw)
      if (!Number.isFinite(n)) return 100
      return Math.round(n * 100)
    })()
  )
  const [shadowAlphaPct, setShadowAlphaPct] = useState(
    (() => {
      const raw = (project?.globalDesign as any)?.tokens?.components?.card?.shadowAlpha
      const n = Number(raw)
      if (!Number.isFinite(n)) return 100
      return Math.round(n * 100)
    })()
  )
  const [shadowColor, setShadowColor] = useState(
    String((project?.globalDesign as any)?.tokens?.components?.card?.shadowColor || '#0F172A')
  )
  const [cardColor, setCardColor] = useState(
    (String((project?.globalDesign as any)?.tokens?.components?.card?.backgroundColor || '').trim() ||
      (resolvedTokens.colors.surface || DEFAULT_TOKENS.colors.surface)) as string
  )
  const [cardBgMode, setCardBgMode] = useState<'custom' | 'auto' | 'glass'>(
    (() => {
      const raw = (((project?.globalDesign as any)?.tokens?.components?.card?.backgroundMode ?? 'custom') as any)
      return raw === 'auto' ? 'auto' : raw === 'glass' ? 'glass' : 'custom'
    })()
  )
  const [cardOpacity, setCardOpacity] = useState(
    (() => {
      const raw = (project?.globalDesign as any)?.tokens?.components?.card?.backgroundOpacityPct
      const n = Number(raw)
      return Math.round(Number.isFinite(n) ? n : 100)
    })()
  )

  // Effects
  const [animationSpeed, setAnimationSpeed] = useState<'slow' | 'normal' | 'fast'>(
    (((project?.globalDesign as any)?.effects?.animationSpeed ?? 'normal') as any) || 'normal'
  )
  const [enableShadows, setEnableShadows] = useState<boolean>(((project?.globalDesign as any)?.effects?.enableShadows ?? true) !== false)
  const [enableSurfaceTransitions, setEnableSurfaceTransitions] = useState<boolean>(
    ((project?.globalDesign as any)?.effects?.enableSurfaceTransitions ?? true) !== false
  )
  const [revealOnScroll, setRevealOnScroll] = useState<boolean>(((project?.globalDesign as any)?.effects?.revealOnScroll ?? false) === true)
  const [revealStyle, setRevealStyle] = useState<'none' | 'fade' | 'fade-up' | 'from-left' | 'from-right' | 'scale' | 'blur' | 'rotate'>(
    (((project?.globalDesign as any)?.effects?.revealStyle ?? 'fade-up') as any) || 'fade-up'
  )
  const [revealDistancePx, setRevealDistancePx] = useState<number>(
    Math.round((((project?.globalDesign as any)?.effects?.revealDistancePx ?? 16) as number) || 16)
  )
  const [revealDurationMs, setRevealDurationMs] = useState<number>(
    Math.round((((project?.globalDesign as any)?.effects?.revealDurationMs ?? 700) as number) || 700)
  )
  const [revealStaggerMs, setRevealStaggerMs] = useState<number>(
    Math.round((((project?.globalDesign as any)?.effects?.revealStaggerMs ?? 90) as number) || 90)
  )
  const [revealEasing, setRevealEasing] = useState<string>(
    String(((project?.globalDesign as any)?.effects?.revealEasing ?? 'cubic-bezier(0.2, 0.7, 0.2, 1)'))
  )
  const [revealDesktopOnly, setRevealDesktopOnly] = useState<boolean>(
    ((project?.globalDesign as any)?.effects?.revealDesktopOnly ?? true) === true
  )


  const fontOptions = useMemo(() => {
    const customNames = new Set((customFonts || []).map((f) => String(f.name || '').trim()).filter(Boolean))
    const bundled = new Set(listBundledFontFamilies())
    const catalog = Array.from(new Set((BUILTIN_FONT_CATALOG || []).map((x) => String(x || '').trim()).filter(Boolean)))

    const offline = Array.from(bundled)
      .filter((f) => !customNames.has(f))
      .sort((a, b) => a.localeCompare(b))

    const online = catalog
      .filter((f) => !bundled.has(f) && !customNames.has(f))
      .sort((a, b) => a.localeCompare(b))

    const used = [tokenFontHeading, tokenFontBase, headingFont, subheadingFont, buttonTextFont]
      .map((x) => String(x || '').trim())
      .filter(Boolean)

    const other = Array.from(new Set(used))
      .filter((f) => !customNames.has(f) && !bundled.has(f) && !online.includes(f))
      .sort((a, b) => a.localeCompare(b))

    return { custom: customFonts, offline, online, other, bundled, customNames }
  }, [customFonts, tokenFontHeading, tokenFontBase, headingFont, subheadingFont, buttonTextFont])

  const getFontSource = (familyRaw: string): 'custom' | 'offline' | 'online' | 'unknown' => {
    const family = String(familyRaw || '').trim()
    if (!family) return 'unknown'
    if (fontOptions.customNames?.has(family)) return 'custom'
    if (fontOptions.bundled?.has(family)) return 'offline'
    if (fontOptions.online?.includes(family)) return 'online'
    return 'unknown'
  }

  const getAvailableWeightsForFamily = (familyRaw: string): number[] | null => {
    const family = String(familyRaw ?? '').trim()
    if (!family) return null

    const fromCustom = (customFonts || [])
      .filter((f) => String(f?.name ?? '').trim() === family)
      .map((f) => Number(f?.weight))
      .filter((w) => Number.isFinite(w))

    if (fromCustom.length) {
      return Array.from(new Set(fromCustom)).sort((a, b) => a - b)
    }

    const fromBundled = getBundledWeightsForFamily(family)
    return fromBundled && fromBundled.length ? fromBundled : null
  }

  const buildWeightOptions = (family: string, selected: number): Array<{ value: number; label: string; missing: boolean }> => {
    const available = getAvailableWeightsForFamily(family)
    const base = available && available.length ? available : DEFAULT_WEIGHT_OPTIONS
    const set = new Set<number>(base)
    if (Number.isFinite(selected) && selected > 0 && !set.has(selected)) set.add(selected)
    const values = Array.from(set).sort((a, b) => a - b)
    return values.map((v) => ({ value: v, label: String(v), missing: !!available && !available.includes(v) }))
  }

  const renderWeightHint = (family: string, selected: number) => {
    const available = getAvailableWeightsForFamily(family)
    const source = getFontSource(family)
    if (source === 'online') {
      if (OFFLINE_ONLY_BUILD) {
        return <div className="mt-1 text-[11px] text-amber-700">Онлайн-шрифт: внешний источник. В сборке/экспорте будет fallback.</div>
      }
      return (
        <div className="mt-1 text-[11px] text-amber-700">
          Онлайн-шрифты: внешний сервис (доп. запросы/зависимость). Веса зависят от семейства — проверьте через{' '}
          <a href="/__typography-smoke" target="_blank" rel="noreferrer" className="underline">
            /__typography-smoke
          </a>
          . Для ZIP-экспорта выбирайте «Офлайн + онлайн fallback».
        </div>
      )
    }
    if (!available) {
      return (
        <div className="mt-1 text-[11px] text-amber-700">
          Этот шрифт не найден в офлайн-наборе. В сборке/экспорте будет fallback.
        </div>
      )
    }
    if (!available.includes(selected)) {
      return (
        <div className="mt-1 text-[11px] text-rose-700">
          В сборке нет веса {selected}. Доступно: {available.join(', ')}. Добавить: <span className="font-mono">npm run fonts:add-weights -- --family "{family}" --weights {selected}</span>
        </div>
      )
    }
    return (
      <div className="mt-1 text-[11px] text-slate-500">
        Доступные веса: {available.join(', ')}
      </div>
    )
  }

  const renderFontSourceHint = (family: string) => {
    const source = getFontSource(family)
    if (source === 'online') {
      if (OFFLINE_ONLY_BUILD) {
        return <div className="mt-1 text-[11px] text-amber-700">Источник: онлайн (внешняя зависимость). В сборке/экспорте возможен fallback.</div>
      }
      if (!isGoogleFontsRuntimeAvailable) {
        return (
          <div className="mt-1 text-[11px] text-amber-700">
            Источник: онлайн-шрифты (внешняя зависимость). В предпросмотре сейчас отключено админом (нужно{' '}
            <span className="font-mono">VITE_ALLOW_GOOGLE_FONTS=1</span> и deploy).
          </div>
        )
      }
      if (!allowGoogleFontsRuntime) {
        return (
          <div className="mt-1 text-[11px] text-amber-700">
            Источник: онлайн-шрифты (внешняя зависимость). Чтобы увидеть этот шрифт в редакторе, включите тумблер «Разрешить онлайн-шрифты в предпросмотре».
          </div>
        )
      }
      return <div className="mt-1 text-[11px] text-amber-700">Источник: онлайн-шрифты (внешняя зависимость, может замедлять загрузку).</div>
    }
    if (source === 'unknown') {
      return <div className="mt-1 text-[11px] text-amber-700">Источник: неизвестен (в сборке/экспорте возможен fallback).</div>
    }
    if (source === 'custom') {
      return <div className="mt-1 text-[11px] text-slate-500">Источник: мой шрифт (из проекта).</div>
    }
    return <div className="mt-1 text-[11px] text-slate-500">Источник: офлайн (встроено в сборку).</div>
  }

  // Применение комбо-пресета
  const applyStylePreset = (presetId: string) => {
    const preset = STYLE_PRESETS.find(p => p.id === presetId)
    if (!preset) return

    const palette = PALETTE_PRESETS.find(p => p.id === preset.palette)
    const typography = TYPOGRAPHY_PRESETS.find(t => t.id === preset.typography)
    const cardStyle = CARD_STYLE_PRESETS.find(c => c.id === preset.cardStyle)

    if (palette) {
      setButtonColor(palette.primary)
      setButtonHoverColor(palette.hover)
      setButtonTextColor(palette.text)
    }

    if (typography) {
      setHeadingFont(typography.headingFont)
      setSubheadingFont(typography.subheadingFont)
      if (typography.headingWeight) setHeadingWeight(typography.headingWeight as FontWeight)
      if (typography.subheadingWeight) setSubheadingWeight(typography.subheadingWeight as FontWeight)
      if (typography.headingLineHeight) setHeadingLineHeight(Math.round(typography.headingLineHeight * 100))
      if (typography.textLineHeight) setTextLineHeight(Math.round(typography.textLineHeight * 100))
    }

    if (cardStyle) {
      setCardBgMode('custom')
      setCardColor(cardStyle.cardColor)
      setCardOpacity(cardStyle.cardOpacity)
      setSurfaceRadius(cardStyle.borderRadius)
      setBorderWidthPx(cardStyle.borderWidthPx)
      setShadowStrengthPct(Math.round(cardStyle.shadowStrength * 100))
    }

    setButtonRadius(preset.buttonRadius)

    toast.success(`Стиль «${preset.name}» применён`)
  }

  const handleAddCustomFont = async () => {
    if (isFontUploading) return
    const name = String(newFontName || '').trim()
    if (!name) {
      toast.error('Введите название шрифта')
      return
    }
    if (!newFontFile) {
      toast.error('Выберите файл шрифта (.woff или .woff2)')
      return
    }
    const ext = String(newFontFile.name || '').toLowerCase()
    if (!ext.endsWith('.woff') && !ext.endsWith('.woff2') && !ext.endsWith('.ttf') && !ext.endsWith('.otf')) {
      toast.error('Поддерживаются .woff, .woff2, .ttf, .otf')
      return
    }

    setIsFontUploading(true)
    try {
      const meta = await addAssetFromFile(newFontFile, 'file')
      const font: GlobalDesignFont = {
        id: uuidv4(),
        name,
        assetRef: assetRef(meta.id),
        weight: newFontWeight || 400,
        style: newFontItalic ? 'italic' : 'normal',
        display: 'swap',
      }
      setCustomFonts((prev) => {
        const next = [...prev, font]
        // Важно: сохраняем сразу, чтобы шрифт появился на канвасе/в превью без общего "Сохранить".
        updateGlobalDesign({ fonts: next })
        return next
      })
      setNewFontName('')
      setNewFontWeight(400)
      setNewFontItalic(false)
      setNewFontFile(null)
      setFontFileInputKey((k) => k + 1)
      toast.success('Шрифт добавлен')
    } catch (e) {
      console.error('Failed to upload font', e)
      toast.error('Не удалось добавить шрифт')
    } finally {
      setIsFontUploading(false)
    }
  }

  const handleRemoveCustomFont = (fontId: string) => {
    const removed = customFonts.find((f) => f.id === fontId)
    setCustomFonts((prev) => {
      const next = prev.filter((f) => f.id !== fontId)
      updateGlobalDesign({ fonts: next })
      return next
    })

    // Если удалили выбранный шрифт — откатываем селекты на дефолты,
    // иначе <select value=...> может стать "пустым".
    const removedName = String(removed?.name || '').trim()
    if (removedName) {
      if (tokenFontHeading === removedName) setTokenFontHeading(DEFAULT_TOKENS.typography.fontHeading)
      if (tokenFontBase === removedName) setTokenFontBase(DEFAULT_TOKENS.typography.fontBase)
    }
  }

  // Сброс к заводским
  const resetToDefaults = () => {
    const t = DEFAULT_TOKENS
    setSiteBgMode('white')
    setSiteBgColor('#FFFFFF')
    setAllowGoogleFontsRuntime(false)

    setStyleSlotRoles({})

    // Legacy state variables may still exist in the file, but they are no longer persisted.
    setHeadingFont(t.typography.fontHeading)
    setSubheadingFont(t.typography.fontBase)
    setHeadingWeight(toFontWeight(String(t.typography.weightHeading ?? 700), 700))
    setSubheadingWeight(toFontWeight(String(t.typography.weightBase ?? 400), 400))
    setHeadingLineHeight(Math.round(t.typography.lineHeight * 100))
    setTextLineHeight(Math.round(t.typography.lineHeight * 100))

    setButtonRadius('medium')
    setButtonSize('medium')
    setButtonColor(t.colors.primary)
    setButtonHoverColor(t.colors.accent)
    setButtonTextColor('#FFFFFF')
    setButtonTextFont(t.typography.fontBase)
    setButtonAnimation('none')
    setButtonGlintColor('#FFFFFF')
    setButtonGlintDurationMs(900)
    setMobileButtonScalePct(100)

    setButtonTierSmPadX(16)
    setButtonTierSmPadY(8)
    setButtonTierMdPadX(24)
    setButtonTierMdPadY(12)
    setButtonTierLgPadX(32)
    setButtonTierLgPadY(16)

    setMobileCardScalePct(100)
    setSurfaceRadius('large')
    setMediaRadius('')
    setBorderWidthPx(1)
    setShadowStrengthPct(100)
    setShadowAlphaPct(100)
    setShadowColor('#0F172A')
    setCardColor(t.colors.surface)
    setCardBgMode('custom')
    setCardOpacity(100)

    setAnimationSpeed('normal')
    setEnableShadows(true)
    setRevealOnScroll(false)
    setRevealStyle('fade-up')
    setRevealDistancePx(16)
    setRevealDurationMs(700)
    setRevealStaggerMs(90)
    setRevealEasing('cubic-bezier(0.2, 0.7, 0.2, 1)')
    setRevealDesktopOnly(true)

    setTokenPrimary(t.colors.primary)
    setTokenSecondary(t.colors.secondary)
    setTokenAccent(t.colors.accent)
    setTokenBackground(t.colors.background)
    setTokenSurface(t.colors.surface)
    setTokenText(t.colors.text)
    setTokenTextMuted(t.colors.textMuted)
    setTokenBorder(t.colors.border)

    setTokenFontBase(t.typography.fontBase)
    setTokenFontHeading(t.typography.fontHeading)
    setTokenHeadingWeight(t.typography.weightHeading as FontWeight)
    setTokenBaseWeight(t.typography.weightBase as FontWeight)
    setTokenBaseSize(t.typography.baseSize)
    setTokenScale(t.typography.scale)
    setTokenMobileBaseSize(Number((t.typography as any).mobileBaseSize) || t.typography.baseSize)
    setTokenMobileScale(Number((t.typography as any).mobileScale) || t.typography.scale)
    setTokenLineHeight(t.typography.lineHeight)
    setTokenLetterSpacing(t.typography.letterSpacing)

    setTokenRoleSizesPx(() => {
      const out: any = {}
      for (const id of TYPOGRAPHY_ROLE_IDS) out[id] = ''
      return out
    })
    setTokenRoleSizesMobilePx(() => {
      const out: any = {}
      for (const id of TYPOGRAPHY_ROLE_IDS) out[id] = ''
      return out
    })

    setTokenSpaceXs(t.spacing.xs)
    setTokenSpaceSm(t.spacing.sm)
    setTokenSpaceMd(t.spacing.md)
    setTokenSpaceLg(t.spacing.lg)
    setTokenSpaceXl(t.spacing.xl)
    setTokenSpaceSection(t.spacing.section)

    setTokenRadiusSm(t.radii.sm)
    setTokenRadiusMd(t.radii.md)
    setTokenRadiusLg(t.radii.lg)
    setTokenRadiusXl(t.radii.xl)
    setTokenRadiusFull(t.radii.full)

    setTokenButtonVariant(t.components?.button?.variant || 'solid')
    setTokenButtonRadius(t.components?.button?.radius || 'md')
    setCustomFonts([])

    // Важно: пользователь ожидает, что “Сбросить” применится сразу ко всему проекту.
    // Поэтому сбрасываем не только локальное состояние формы, но и сохраняем в проект.
    updateGlobalDesign({
      tokens: {
        ...t,
        components: {
          ...(t.components || {}),
          button: {
            ...(t.components?.button || {}),
          },
          card: {
            radius: 'large',
            mediaRadius: undefined,
            borderWidthPx: 1,
            shadowStrength: 1,
            shadowAlpha: 1,
            shadowColor: '#0F172A',
            backgroundMode: 'custom',
            backgroundColor: t.colors.surface,
            backgroundOpacityPct: 100,
          },
        },
      } as any,
      styleSlots: {
        roles: {},
      } as any,
      site: {
        backgroundMode: 'white',
        backgroundColor: '#FFFFFF',
        allowGoogleFontsRuntime: false,
      } as any,
      fonts: [],
      effects: {
        animationSpeed: 'normal',
        buttonAnimation: '' as any,
        buttonTextFont: '' as any,
        buttonSize: 'medium' as any,
        buttonSizeTiers: {
          small: { paddingX: 16, paddingY: 8 },
          medium: { paddingX: 24, paddingY: 12 },
          large: { paddingX: 32, paddingY: 16 },
        },
        mobileButtonScalePct: 100,
        mobileCardScalePct: 100,
        buttonGlintColor: '#FFFFFF',
        buttonGlintDurationMs: 900,
        enableShadows: true,
        enableRoundedCorners: true,
        enableSurfaceTransitions: true,
        revealOnScroll: false,
        revealStyle: 'fade-up' as any,
        revealDistancePx: 16,
        revealDurationMs: 700,
        revealStaggerMs: 90,
        revealEasing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
        revealDesktopOnly: true,
      } as any,
    })

    toast.success('Глобальный дизайн сброшен к заводским')
  }

  const handleSave = () => {
    const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
    const toNumber = (value: unknown, fallback: number) => {
      if (typeof value === 'string' && value.trim() === '') return fallback
      const n = Number(value)
      return Number.isFinite(n) ? n : fallback
    }

    const cleanRoleSizes = (
      src: Record<TypographyRoleId, string>,
    ): Partial<Record<TypographyRoleId, number>> | undefined => {
      const out: Partial<Record<TypographyRoleId, number>> = {}
      for (const roleId of TYPOGRAPHY_ROLE_IDS) {
        const raw = String(src?.[roleId] ?? '').trim()
        if (!raw) continue
        const n = Number(raw)
        if (!Number.isFinite(n)) continue
        out[roleId] = Math.round(clamp(n, 8, 200))
      }
      return Object.keys(out).length > 0 ? out : undefined
    }
    const safeRevealDist = Math.round(clamp(Number(revealDistancePx) || 0, 0, 60))
    const safeRevealDurationMs = Math.round(clamp(Number(revealDurationMs) || 700, 200, 2000))
    const safeRevealStaggerMs = Math.round(clamp(Number(revealStaggerMs) || 0, 0, 300))
    const safeRevealEasing = String(revealEasing || '').trim() || 'cubic-bezier(0.2, 0.7, 0.2, 1)'

    const tokenTypography = {
      fontBase: String(tokenFontBase || '').trim() || DEFAULT_TOKENS.typography.fontBase,
      fontHeading: String(tokenFontHeading || '').trim() || DEFAULT_TOKENS.typography.fontHeading,
      weightBase: toFontWeight(String(tokenBaseWeight || ''), DEFAULT_TOKENS.typography.weightBase as FontWeight),
      weightHeading: toFontWeight(String(tokenHeadingWeight || ''), DEFAULT_TOKENS.typography.weightHeading as FontWeight),
      baseSize: Math.round(clamp(toNumber(tokenBaseSize, DEFAULT_TOKENS.typography.baseSize), 10, 48)),
      scale: clamp(toNumber(tokenScale, DEFAULT_TOKENS.typography.scale), 1.05, 1.8),
      mobileBaseSize: Math.round(
        clamp(
          toNumber(tokenMobileBaseSize, toNumber(tokenBaseSize, DEFAULT_TOKENS.typography.baseSize)),
          10,
          48,
        ),
      ),
      mobileScale: clamp(
        toNumber(tokenMobileScale, toNumber(tokenScale, DEFAULT_TOKENS.typography.scale)),
        1.05,
        1.8,
      ),
      lineHeight: clamp(toNumber(tokenLineHeight, DEFAULT_TOKENS.typography.lineHeight), 1, 2),
      letterSpacing: String(tokenLetterSpacing ?? DEFAULT_TOKENS.typography.letterSpacing),
      roleSizesPx: cleanRoleSizes(tokenRoleSizesPx),
      roleSizesMobilePx: cleanRoleSizes(tokenRoleSizesMobilePx),
    }

    const safeBorderWidthPx = Math.round(clamp(toNumber(borderWidthPx, 1), 0, 6))
    const safeShadowStrength = clamp(toNumber(shadowStrengthPct, 100) / 100, 0, 2)
    const safeShadowAlpha = clamp(toNumber(shadowAlphaPct, 100) / 100, 0, 2)
    const safeShadowColor = String(shadowColor || '').trim() || '#0F172A'
    const safeCardOpacityPct = Math.round(clamp(toNumber(cardOpacity, 100), 0, 100))
    const safeCardBgMode: 'custom' | 'auto' | 'glass' = cardBgMode === 'auto' ? 'auto' : cardBgMode === 'glass' ? 'glass' : 'custom'

    const buttonAnimationRaw = String(buttonAnimation || '').trim()
    const allowedButtonAnimations = new Set([
      '',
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
    const safeButtonAnimation = allowedButtonAnimations.has(buttonAnimationRaw) ? buttonAnimationRaw : ''

    const safeButtonSize = buttonSize === 'small' || buttonSize === 'large' ? buttonSize : 'medium'
    const safeMobileButtonScalePct = Math.round(clamp(Number(mobileButtonScalePct) || 100, 60, 120))
    const safeMobileCardScalePct = Math.round(clamp(Number(mobileCardScalePct) || 100, 60, 120))
    const safeGlintColor = String(buttonGlintColor || '').trim() || '#FFFFFF'
    const safeGlintDurationMs = Math.round(clamp(Number(buttonGlintDurationMs) || 900, 200, 3000))

    const safeButtonTier = (padX: unknown, padY: unknown, fallback: { paddingX: number; paddingY: number }) => {
      const x = Number(padX)
      const y = Number(padY)
      return {
        paddingX: Math.round(clamp(Number.isFinite(x) ? x : fallback.paddingX, 0, 96)),
        paddingY: Math.round(clamp(Number.isFinite(y) ? y : fallback.paddingY, 0, 64)),
      }
    }
    const safeButtonSizeTiers = {
      small: safeButtonTier(buttonTierSmPadX, buttonTierSmPadY, { paddingX: 16, paddingY: 8 }),
      medium: safeButtonTier(buttonTierMdPadX, buttonTierMdPadY, { paddingX: 24, paddingY: 12 }),
      large: safeButtonTier(buttonTierLgPadX, buttonTierLgPadY, { paddingX: 32, paddingY: 16 }),
    }

    const tokenSurfaceColor = String(tokenSurface || '').trim() || DEFAULT_TOKENS.colors.surface
    const rawCardColor = String(cardColor || '').trim()
    const cardBgColorCandidate = rawCardColor || tokenSurfaceColor
    const shouldPersistCardBgColor =
      safeCardBgMode !== 'auto' &&
      !!cardBgColorCandidate &&
      String(cardBgColorCandidate).trim().toLowerCase() !== tokenSurfaceColor.toLowerCase()

    const cleanedStyleSlotsRoles = cleanStyleSlotRoles(styleSlotRoles)

    updateGlobalDesign({
      tokens: {
        colors: {
          primary: String(tokenPrimary || '').trim() || DEFAULT_TOKENS.colors.primary,
          secondary: String(tokenSecondary || '').trim() || DEFAULT_TOKENS.colors.secondary,
          accent: String(tokenAccent || '').trim() || DEFAULT_TOKENS.colors.accent,
          background: String(tokenBackground || '').trim() || DEFAULT_TOKENS.colors.background,
          surface: String(tokenSurface || '').trim() || DEFAULT_TOKENS.colors.surface,
          text: String(tokenText || '').trim() || DEFAULT_TOKENS.colors.text,
          textMuted: String(tokenTextMuted || '').trim() || DEFAULT_TOKENS.colors.textMuted,
          border: String(tokenBorder || '').trim() || DEFAULT_TOKENS.colors.border,
        },
        typography: tokenTypography,
        spacing: {
          xs: Math.round(clamp(toNumber(tokenSpaceXs, DEFAULT_TOKENS.spacing.xs), 0, 64)),
          sm: Math.round(clamp(toNumber(tokenSpaceSm, DEFAULT_TOKENS.spacing.sm), 0, 128)),
          md: Math.round(clamp(toNumber(tokenSpaceMd, DEFAULT_TOKENS.spacing.md), 0, 256)),
          lg: Math.round(clamp(toNumber(tokenSpaceLg, DEFAULT_TOKENS.spacing.lg), 0, 384)),
          xl: Math.round(clamp(toNumber(tokenSpaceXl, DEFAULT_TOKENS.spacing.xl), 0, 512)),
          section: Math.round(clamp(toNumber(tokenSpaceSection, DEFAULT_TOKENS.spacing.section), 0, 512)),
        },
        radii: {
          sm: Math.round(clamp(toNumber(tokenRadiusSm, DEFAULT_TOKENS.radii.sm), 0, 64)),
          md: Math.round(clamp(toNumber(tokenRadiusMd, DEFAULT_TOKENS.radii.md), 0, 96)),
          lg: Math.round(clamp(toNumber(tokenRadiusLg, DEFAULT_TOKENS.radii.lg), 0, 128)),
          xl: Math.round(clamp(toNumber(tokenRadiusXl, DEFAULT_TOKENS.radii.xl), 0, 160)),
          full: Math.round(clamp(toNumber(tokenRadiusFull, DEFAULT_TOKENS.radii.full), 0, 999)),
        },
        components: {
          button: {
            variant: String(tokenButtonVariant || 'solid'),
            radius: String(tokenButtonRadius || 'md'),
          },
          card: {
            radius: surfaceRadius,
            mediaRadius: mediaRadius ? mediaRadius : undefined,
            borderWidthPx: safeBorderWidthPx,
            shadowStrength: safeShadowStrength,
            shadowAlpha: safeShadowAlpha,
            shadowColor: safeShadowColor,
            backgroundMode: safeCardBgMode,
            backgroundColor: shouldPersistCardBgColor ? cardBgColorCandidate : undefined,
            backgroundOpacityPct: safeCardOpacityPct,
          },
        },
      },
      styleSlots: {
        roles: cleanedStyleSlotsRoles as any,
      },
      site: {
        backgroundMode: siteBgMode,
        backgroundColor: siteBgMode === 'custom' ? String(siteBgColor || '').trim() : siteBgMode === 'white' ? '#FFFFFF' : undefined,
        allowGoogleFontsRuntime,
      },
      fonts: customFonts,
      effects: {
        animationSpeed,
        buttonAnimation: safeButtonAnimation as any,
        buttonTextFont: String(buttonTextFont || '').trim() as any,
        buttonSize: safeButtonSize as any,
        buttonSizeTiers: safeButtonSizeTiers as any,
        mobileButtonScalePct: safeMobileButtonScalePct,
        mobileCardScalePct: safeMobileCardScalePct,
        buttonGlintColor: safeGlintColor,
        buttonGlintDurationMs: safeGlintDurationMs,
        enableShadows,
        enableRoundedCorners: true,
        enableSurfaceTransitions,
        revealOnScroll,
        revealStyle,
        revealDistancePx: safeRevealDist,
        revealDurationMs: safeRevealDurationMs,
        revealStaggerMs: safeRevealStaggerMs,
        revealEasing: safeRevealEasing,
        revealDesktopOnly,
      },
    })

    toast.success('Настройки сохранены')
    onClose()
  }

  const previewStyles = useMemo(() => {
    const radiusMap: Record<string, number> = { none: 0, small: 8, medium: 12, large: 16, full: 9999 }
    const r = radiusMap[String(surfaceRadius)] ?? 16
    const mr = mediaRadius ? (radiusMap[String(mediaRadius)] ?? r) : r
    const bw = Math.max(0, Math.min(6, Number(borderWidthPx) || 0))
    const ss = Math.max(0, Math.min(2, (Number(shadowStrengthPct) || 0) / 100))
    const sa = Math.max(0, Math.min(2, (Number(shadowAlphaPct) || 0) / 100))
    const shadowA = Math.max(0, Math.min(1, 0.12 * sa))
    const shadow = `0 ${10 * ss}px ${25 * ss}px ${hexToRgba(shadowColor, Math.round(shadowA * 100))}`
    const cardBg = cardBgMode === 'auto' ? hexToRgba('#000000', cardOpacity) : hexToRgba(cardColor, cardOpacity)

    const btnRadiusMap: Record<string, string> = {
      none: '0',
      small: '4px',
      medium: '8px',
      large: '12px',
      full: '9999px',
    }

    return { r, mr, bw, shadow, cardBg, btnRadius: btnRadiusMap[buttonRadius] || '8px' }
  }, [surfaceRadius, mediaRadius, borderWidthPx, shadowStrengthPct, shadowAlphaPct, shadowColor, cardColor, cardBgMode, cardOpacity, buttonRadius])

  const normalizeFontFamily = (raw: string, fallback: string) => {
    const v = String(raw ?? '').trim()
    if (!v) return fallback
    if (v.includes(',') || v.startsWith('var(') || v.startsWith('"') || v.startsWith("'")) return v
    return `'${v}', sans-serif`
  }

  const [typographyCheck, setTypographyCheck] = useState<{
    headingOk: boolean | null
    baseOk: boolean | null
  }>({ headingOk: null, baseOk: null })

  useEffect(() => {
    let cancelled = false

    const ensureBundledSelfHostedCssLoaded = async (family: string) => {
      if (typeof document === 'undefined') return
      const dir = getBundledDirForFamily(family)
      if (!dir) return
      const id = `nb-self-hosted-font-${dir}`
      if (document.getElementById(id)) return

      const link = document.createElement('link')
      link.id = id
      link.rel = 'stylesheet'
      link.href = `/assets/fonts/${encodeURIComponent(dir)}/__generated.css`
      const loaded = new Promise<void>((resolve) => {
        link.onload = () => resolve()
        link.onerror = () => resolve()
      })
      try {
        document.head.appendChild(link)
      } catch {
        return
      }
      await Promise.race([loaded, new Promise<void>((resolve) => setTimeout(resolve, 5000))])
    }

    const cssFontString = (family: string, weight: number) => {
      const safeFamily = family.includes('"') ? family.replace(/"/g, '\\"') : family
      return `normal ${weight} 16px "${safeFamily}"`
    }

    const check = async () => {
      if (typeof document === 'undefined' || !document.fonts) {
        setTypographyCheck({ headingOk: true, baseOk: true })
        return
      }

      const headingFamily = String(tokenFontHeading ?? '').trim()
      const baseFamily = String(tokenFontBase ?? '').trim()
      const hW = Number(tokenHeadingWeight)
      const bW = Number(tokenBaseWeight)

      const doCheck = async (family: string, w: number) => {
        if (!family) return false
        try {
          await ensureBundledSelfHostedCssLoaded(family)
        } catch {
          // ignore
        }
        try {
          await document.fonts.load(cssFontString(family, w), 'АБВ abc 123')
        } catch {
          // ignore
        }
        try {
          return document.fonts.check(cssFontString(family, w), 'АБВ abc 123')
        } catch {
          return false
        }
      }

      const [headingOk, baseOk] = await Promise.all([doCheck(headingFamily, hW), doCheck(baseFamily, bW)])
      if (!cancelled) setTypographyCheck({ headingOk, baseOk })
    }

    void check()
    return () => {
      cancelled = true
    }
  }, [tokenFontHeading, tokenFontBase, tokenHeadingWeight, tokenBaseWeight])

  const previewResolvedTokens = useMemo(() => {
    const next = {
      tokens: {
        colors: {
          primary: String(tokenPrimary || '').trim() || DEFAULT_TOKENS.colors.primary,
          secondary: String(tokenSecondary || '').trim() || DEFAULT_TOKENS.colors.secondary,
          accent: String(tokenAccent || '').trim() || DEFAULT_TOKENS.colors.accent,
          background: String(tokenBackground || '').trim() || DEFAULT_TOKENS.colors.background,
          surface: String(tokenSurface || '').trim() || DEFAULT_TOKENS.colors.surface,
          text: String(tokenText || '').trim() || DEFAULT_TOKENS.colors.text,
          textMuted: String(tokenTextMuted || '').trim() || DEFAULT_TOKENS.colors.textMuted,
          border: String(tokenBorder || '').trim() || DEFAULT_TOKENS.colors.border,
        },
        typography: {
          fontBase: String(tokenFontBase || '').trim() || DEFAULT_TOKENS.typography.fontBase,
          fontHeading: String(tokenFontHeading || '').trim() || DEFAULT_TOKENS.typography.fontHeading,
          weightBase: tokenBaseWeight,
          weightHeading: tokenHeadingWeight,
          baseSize: Number(tokenBaseSize) || DEFAULT_TOKENS.typography.baseSize,
          scale: Number(tokenScale) || DEFAULT_TOKENS.typography.scale,
          mobileBaseSize: Number(tokenMobileBaseSize) || Number(tokenBaseSize) || DEFAULT_TOKENS.typography.baseSize,
          mobileScale: Number(tokenMobileScale) || Number(tokenScale) || DEFAULT_TOKENS.typography.scale,
          lineHeight: Number(tokenLineHeight) || DEFAULT_TOKENS.typography.lineHeight,
          letterSpacing: String(tokenLetterSpacing ?? DEFAULT_TOKENS.typography.letterSpacing),
          roleSizesPx: tokenRoleSizesPx,
          roleSizesMobilePx: tokenRoleSizesMobilePx,
        },
        spacing: {
          xs: Number(tokenSpaceXs) || DEFAULT_TOKENS.spacing.xs,
          sm: Number(tokenSpaceSm) || DEFAULT_TOKENS.spacing.sm,
          md: Number(tokenSpaceMd) || DEFAULT_TOKENS.spacing.md,
          lg: Number(tokenSpaceLg) || DEFAULT_TOKENS.spacing.lg,
          xl: Number(tokenSpaceXl) || DEFAULT_TOKENS.spacing.xl,
          section: Number(tokenSpaceSection) || DEFAULT_TOKENS.spacing.section,
        },
        radii: {
          sm: Number(tokenRadiusSm) || DEFAULT_TOKENS.radii.sm,
          md: Number(tokenRadiusMd) || DEFAULT_TOKENS.radii.md,
          lg: Number(tokenRadiusLg) || DEFAULT_TOKENS.radii.lg,
          xl: Number(tokenRadiusXl) || DEFAULT_TOKENS.radii.xl,
          full: Number(tokenRadiusFull) || DEFAULT_TOKENS.radii.full,
        },
        components: {
          button: {
            variant: String(tokenButtonVariant || '').trim() || 'solid',
            radius: String(tokenButtonRadius || '').trim() || 'md',
          },
          card: {
            radius: surfaceRadius as any,
            mediaRadius: mediaRadius ? (mediaRadius as any) : undefined,
            borderWidthPx: Number(borderWidthPx),
            shadowStrength: Number(shadowStrengthPct) / 100,
            shadowAlpha: Number(shadowAlphaPct) / 100,
            shadowColor: String(shadowColor || '').trim() || '#0F172A',
            backgroundMode: cardBgMode,
            backgroundColor: String(cardColor || '').trim() || undefined,
            backgroundOpacityPct: Number(cardOpacity),
          },
        },
      },
    }

    return resolveTokensFromGlobalDesign(next as any)
  }, [
    tokenPrimary,
    tokenSecondary,
    tokenAccent,
    tokenBackground,
    tokenSurface,
    tokenText,
    tokenTextMuted,
    tokenBorder,
    tokenFontBase,
    tokenFontHeading,
    tokenHeadingWeight,
    tokenBaseWeight,
    tokenBaseSize,
    tokenScale,
    tokenMobileBaseSize,
    tokenMobileScale,
    tokenLineHeight,
    tokenLetterSpacing,
    tokenRoleSizesPx,
    tokenRoleSizesMobilePx,
    tokenSpaceXs,
    tokenSpaceSm,
    tokenSpaceMd,
    tokenSpaceLg,
    tokenSpaceXl,
    tokenSpaceSection,
    tokenRadiusSm,
    tokenRadiusMd,
    tokenRadiusLg,
    tokenRadiusXl,
    tokenRadiusFull,
    tokenButtonVariant,
    tokenButtonRadius,
    surfaceRadius,
    mediaRadius,
    borderWidthPx,
    shadowStrengthPct,
    shadowAlphaPct,
    shadowColor,
    cardBgMode,
    cardColor,
    cardOpacity,
  ])

  const previewCssVars = useMemo(() => {
    const cssVars: Record<string, string> = {}

    for (const [k, v] of buildTokenCssVars(previewResolvedTokens)) {
      if (!String(v || '').trim()) continue
      cssVars[k] = String(v)
    }

    // Compatibility vars used by legacy typography/button/card styles.
    cssVars['--heading-font'] = 'var(--font-heading)'
    cssVars['--subheading-font'] = 'var(--font-base)'
    cssVars['--heading-weight'] = String((previewResolvedTokens.typography as any)?.weightHeading ?? 700)
    cssVars['--subheading-weight'] = String((previewResolvedTokens.typography as any)?.weightBase ?? 400)
    cssVars['--heading-line-height'] = String(previewResolvedTokens.typography.lineHeight)
    cssVars['--text-line-height'] = String(previewResolvedTokens.typography.lineHeight)

    const tokenRadiusMap: Record<string, number> = {
      none: 0,
      sm: previewResolvedTokens.radii.sm,
      md: previewResolvedTokens.radii.md,
      lg: previewResolvedTokens.radii.lg,
      xl: previewResolvedTokens.radii.xl,
      full: previewResolvedTokens.radii.full,
    }
    const btnRadiusKey = String(previewResolvedTokens.components?.button?.radius || 'md')
    const btnRadiusPx = tokenRadiusMap[btnRadiusKey] ?? previewResolvedTokens.radii.md
    cssVars['--button-radius'] = `${btnRadiusPx}px`
    cssVars['--button-color'] = previewResolvedTokens.colors.primary
    cssVars['--button-hover-color'] = previewResolvedTokens.colors.accent
    cssVars['--button-text-color'] = previewResolvedTokens.colors.background
    cssVars['--button-text-font'] = normalizeFontFamily(buttonTextFont, "'Inter', sans-serif")

    const presetRadiusMap: Record<string, number> = { none: 0, small: 8, medium: 12, large: 16, full: 9999 }
    const surfaceRadiusPx = presetRadiusMap[String(surfaceRadius || 'large')] ?? 16
    const mediaRadiusPx = mediaRadius ? (presetRadiusMap[String(mediaRadius)] ?? surfaceRadiusPx) : surfaceRadiusPx
    cssVars['--surface-radius'] = `${surfaceRadiusPx}px`
    cssVars['--media-radius'] = `${mediaRadiusPx}px`
    cssVars['--nb-radius-card'] = 'var(--surface-radius)'
    cssVars['--nb-radius-media'] = 'var(--media-radius)'

    const safeBorderWidthPx = Math.round(Math.max(0, Math.min(6, Number(borderWidthPx) || 1)))
    cssVars['--nb-border-width'] = `${safeBorderWidthPx}px`
    cssVars['--nb-border-color'] = previewResolvedTokens.colors.border

    const safeShadowStrength = Math.max(0, Math.min(2, (Number(shadowStrengthPct) || 0) / 100))
    const safeShadowAlpha = Math.max(0, Math.min(2, (Number(shadowAlphaPct) || 0) / 100))
    cssVars['--nb-shadow-scale'] = String(enableShadows ? safeShadowStrength : 0)
    cssVars['--nb-shadow-alpha'] = String(enableShadows ? safeShadowAlpha : 0)
    cssVars['--nb-shadow-color'] = hexToRgba(String(shadowColor || '#0F172A'), 100)

    const rawCardColor = String(cardColor || '').trim()
    const bgColor = rawCardColor || previewResolvedTokens.colors.surface
    const safeOpacityPct = Math.round(Math.max(0, Math.min(100, Number(cardOpacity) || 100)))
    const effectiveOpacityPct = cardBgMode === 'glass' ? Math.min(safeOpacityPct, 70) : safeOpacityPct
    cssVars['--card-color'] = bgColor
    cssVars['--card-opacity'] = String(effectiveOpacityPct / 100)
    cssVars['--card-color-rgba'] = hexToRgba(bgColor, effectiveOpacityPct)

    const speedMap: Record<string, string> = { slow: '0.5s', normal: '0.3s', fast: '0.15s' }
    cssVars['--animation-speed'] = speedMap[String(animationSpeed || 'normal')] || '0.3s'

    return cssVars as any
  }, [
    previewResolvedTokens,
    buttonTextFont,
    surfaceRadius,
    mediaRadius,
    borderWidthPx,
    shadowStrengthPct,
    shadowAlphaPct,
    shadowColor,
    enableShadows,
    cardBgMode,
    cardColor,
    cardOpacity,
    animationSpeed,
  ])

  // Ранний выход ПОСЛЕ всех хуков (правила React)
  if (!isOpen) return null

  const tabs: { id: TabId; label: string; icon: string }[] = [
    { id: 'presets', label: 'Стили', icon: 'fas fa-magic' },
    { id: 'tokens', label: 'Бренд', icon: 'fas fa-swatchbook' },
    { id: 'typography', label: 'Типографика', icon: 'fas fa-font' },
    { id: 'effects', label: 'Эффекты', icon: 'fas fa-bolt' },
    { id: 'buttons', label: 'Кнопки', icon: 'fas fa-hand-pointer' },
    { id: 'kit', label: 'UI kit', icon: 'fas fa-layer-group' },
  ]

  const activeTabLabel = tabs.find((t) => t.id === activeTab)?.label ?? tabs[0]?.label ?? ''

  const NavItem = ({ id, label, icon }: { id: TabId; label: string; icon: string }) => (
    <button
      type="button"
      onClick={() => setActiveTab(id)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${
        activeTab === id ? 'bg-light-gray text-night' : 'text-slate hover:bg-light-gray/60'
      }`}
    >
      <NbIcon icon={icon} className="w-5 h-5" />
      <span>{label}</span>
    </button>
  )

  return (
    <div className="fixed inset-0 z-[100000] flex">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white text-night w-full h-full overflow-hidden flex" onClick={(e) => e.stopPropagation()}>
        <aside className="w-72 border-r border-light-gray p-3 bg-white">
          <div className="px-3 py-2">
            <div className="text-sm font-semibold text-night">Глобальный дизайн</div>
            <div className="text-xs text-slate mt-1">Единый стиль проекта</div>
          </div>
          <div className="mt-2 space-y-1">
            {tabs.map((tab) => (
              <NavItem key={tab.id} id={tab.id} label={tab.label} icon={tab.icon} />
            ))}
          </div>
        </aside>

        <div className="flex-1 flex flex-col">
          <div className="sticky top-0 bg-white border-b border-light-gray px-6 py-4 flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-night">Глобальный дизайн</div>
              <div className="text-xs text-slate mt-1">Раздел: {activeTabLabel}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetToDefaults}
                className="px-3 py-2 rounded-lg border border-light-gray text-slate hover:text-night hover:bg-light-gray/60 transition"
              >
                Сбросить
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-lg border border-light-gray text-slate hover:text-night hover:bg-light-gray/60 transition"
              >
                Закрыть
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="p-6">

            {/* Tab: Tokens */}
            {activeTab === 'tokens' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
                      <NbIcon icon="swatch-book" className="text-emerald-500" size={20} />
                      Бренд‑система v1
                    </h3>
                    <p className="text-slate-600 text-sm mt-2">
                      Единый стиль сайта: шрифты, цвета, отступы и скругления. Изменения применяются ко всем блокам с tokens‑v1.
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                    Работает поверх токенов и виден сразу в превью.
                  </div>
                </div>

                {missingTokens.length > 0 && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <div className="font-semibold">Часть токенов не заполнена.</div>
                    <div className="mt-1 text-xs text-amber-800">
                      Для отсутствующих значений будут использованы дефолты из DEFAULT_TOKENS. Проверьте: {missingTokens.join(', ')}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6">
                  <div className="space-y-6">
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Типографика</h4>
                          <p className="text-xs text-slate-500 mt-1">Настройте базовый ритм текста и заголовков.</p>
                        </div>
                        <span className="text-[11px] text-slate-400">Превью</span>
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                        <label className="text-sm text-slate-700">
                          Шрифт заголовков
                          <select
                            value={tokenFontHeading}
                            onChange={(e) => setTokenFontHeading(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          >
                            {fontOptions.custom.length ? (
                              <optgroup label="Мои шрифты">
                                {fontOptions.custom.map((font) => (
                                  <option key={font.id} value={font.name} style={{ fontFamily: font.name }}>
                                    {font.name}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                            {fontOptions.offline.length ? (
                              <optgroup label="Офлайн (встроено)">
                                {fontOptions.offline.map((font) => (
                                  <option key={font} value={font} style={{ fontFamily: font }}>
                                    {font}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                            {!OFFLINE_ONLY_BUILD && fontOptions.online.length ? (
                              <optgroup label="Онлайн-шрифты (внешние)">
                                {fontOptions.online.map((font: string) => (
                                  <option key={font} value={font} style={{ fontFamily: font }}>
                                    {font}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                            {fontOptions.other.length ? (
                              <optgroup label="Прочие (без гарантии)">
                                {fontOptions.other.map((font) => (
                                  <option key={font} value={font} style={{ fontFamily: font }}>
                                    {font}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                          </select>
                          {renderFontSourceHint(tokenFontHeading)}
                        </label>

                        <label className="text-sm text-slate-700">
                          Шрифт основного текста
                          <select
                            value={tokenFontBase}
                            onChange={(e) => setTokenFontBase(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          >
                            {fontOptions.custom.length ? (
                              <optgroup label="Мои шрифты">
                                {fontOptions.custom.map((font) => (
                                  <option key={font.id} value={font.name} style={{ fontFamily: font.name }}>
                                    {font.name}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                            {fontOptions.offline.length ? (
                              <optgroup label="Офлайн (встроено)">
                                {fontOptions.offline.map((font) => (
                                  <option key={font} value={font} style={{ fontFamily: font }}>
                                    {font}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                            {!OFFLINE_ONLY_BUILD && fontOptions.online.length ? (
                              <optgroup label="Онлайн-шрифты (внешние)">
                                {fontOptions.online.map((font: string) => (
                                  <option key={font} value={font} style={{ fontFamily: font }}>
                                    {font}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                            {fontOptions.other.length ? (
                              <optgroup label="Прочие (без гарантии)">
                                {fontOptions.other.map((font) => (
                                  <option key={font} value={font} style={{ fontFamily: font }}>
                                    {font}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                          </select>
                          {renderFontSourceHint(tokenFontBase)}
                        </label>

                        {OFFLINE_ONLY_BUILD ? (
                          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                            <div className="text-sm font-medium text-slate-800">Онлайн-шрифты в предпросмотре</div>
                            <div className="text-xs text-slate-600 mt-1">Недоступно в offline-only сборке.</div>
                          </div>
                        ) : (
                          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                            <label className="flex items-start gap-3">
                              <input
                                type="checkbox"
                                className="mt-1"
                                checked={allowGoogleFontsRuntime}
                                disabled={!isGoogleFontsRuntimeAvailable}
                                onChange={(e) => setAllowGoogleFontsRuntime(e.target.checked)}
                              />
                              <div>
                                <div className="text-sm font-medium text-slate-800">Разрешить онлайн-шрифты в предпросмотре</div>
                                <div className="text-xs text-slate-600 mt-1">
                                  Если вы выбираете шрифты из группы <span className="font-medium">Онлайн-шрифты (внешние)</span>, редактор может подгрузить их из интернета,
                                  чтобы вы сразу увидели «как будет выглядеть».
                                </div>
                                <div className="text-xs text-slate-600 mt-1">
                                  Важно: это влияет только на <span className="font-medium">редактор/preview</span>. Экспорт «без зависимостей» по-прежнему будет без внешних шрифтов.
                                </div>
                                {!isGoogleFontsRuntimeAvailable ? (
                                  <div className="text-xs text-amber-700 mt-2">
                                    Сейчас опция недоступна на этом сервере. Нужна настройка для сборки: <span className="font-mono">VITE_ALLOW_GOOGLE_FONTS=1</span> и повторный deploy.
                                  </div>
                                ) : null}
                              </div>
                            </label>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3 mt-4">
                        <label className="text-sm text-slate-700">
                          Жирность заголовков
                          <select
                            value={tokenHeadingWeight}
                            onChange={(e) => setTokenHeadingWeight(toFontWeight(e.target.value, 700))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          >
                            {buildWeightOptions(tokenFontHeading, Number(tokenHeadingWeight)).map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}{o.missing ? ' (нет в сборке)' : ''}
                              </option>
                            ))}
                          </select>
                          {renderWeightHint(tokenFontHeading, Number(tokenHeadingWeight))}
                        </label>
                        <label className="text-sm text-slate-700">
                          Жирность текста
                          <select
                            value={tokenBaseWeight}
                            onChange={(e) => setTokenBaseWeight(toFontWeight(e.target.value, 400))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          >
                            {buildWeightOptions(tokenFontBase, Number(tokenBaseWeight)).map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}{o.missing ? ' (нет в сборке)' : ''}
                              </option>
                            ))}
                          </select>
                          {renderWeightHint(tokenFontBase, Number(tokenBaseWeight))}
                        </label>
                        <label className="text-sm text-slate-700">
                          Базовый размер (px)
                          <input
                            type="number"
                            min={10}
                            max={32}
                            value={tokenBaseSize}
                            onChange={(e) => setTokenBaseSize(Number(e.target.value))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-sm text-slate-700">
                          Масштаб заголовков
                          <input
                            type="number"
                            step={0.05}
                            min={1}
                            max={2}
                            value={tokenScale}
                            onChange={(e) => setTokenScale(Number(e.target.value))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-sm text-slate-700">
                          Межстрочный интервал
                          <input
                            type="number"
                            step={0.05}
                            min={1}
                            max={2}
                            value={tokenLineHeight}
                            onChange={(e) => setTokenLineHeight(Number(e.target.value))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-sm text-slate-700">
                          Межбуквенный интервал
                          <input
                            type="number"
                            step={0.01}
                            min={-0.2}
                            max={0.2}
                            value={tokenLetterSpacing}
                            onChange={(e) => setTokenLetterSpacing(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            placeholder="0"
                          />
                        </label>
                      </div>

                      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-semibold text-slate-700">Мои шрифты</p>
                            <p className="text-xs text-slate-500">Загрузите собственные файлы .woff или .woff2.</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                          <label className="text-sm text-slate-700">
                            Название шрифта
                            <input
                              type="text"
                              value={newFontName}
                              onChange={(e) => setNewFontName(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                              placeholder="Например, Montserrat Custom"
                            />
                          </label>
                          <label className="text-sm text-slate-700">
                            Файл шрифта
                            <input
                              key={fontFileInputKey}
                              type="file"
                              accept=".woff,.woff2,.ttf,.otf"
                              onChange={(e) => setNewFontFile(e.target.files?.[0] || null)}
                              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                            />
                          </label>
                          <label className="text-sm text-slate-700">
                            Насыщенность
                            <select
                              value={newFontWeight || 400}
                              onChange={(e) => setNewFontWeight(parseInt(e.target.value, 10) as GlobalDesignFont['weight'])}
                              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            >
                              <option value={400}>400 (Normal)</option>
                              <option value={500}>500 (Medium)</option>
                              <option value={600}>600 (SemiBold)</option>
                              <option value={700}>700 (Bold)</option>
                            </select>
                          </label>
                          <label className="flex items-center gap-2 text-sm text-slate-700 mt-6">
                            <input
                              type="checkbox"
                              checked={newFontItalic}
                              onChange={(e) => setNewFontItalic(e.target.checked)}
                              className="h-4 w-4 rounded border-slate-300"
                            />
                            Курсив (italic)
                          </label>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={handleAddCustomFont}
                            disabled={isFontUploading}
                            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm hover:bg-slate-800 disabled:opacity-50"
                          >
                            {isFontUploading ? 'Добавляю…' : 'Добавить шрифт'}
                          </button>
                          <span className="text-xs text-slate-500">Шрифты сохраняются в проекте и экспортируются.</span>
                        </div>

                        {customFonts.length ? (
                          <div className="mt-4 space-y-2">
                            {customFonts.map((font) => (
                              <div key={font.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2">
                                <div>
                                  <p className="text-sm font-semibold text-slate-800" style={{ fontFamily: font.name }}>
                                    {font.name}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    Вес {font.weight || 400}{font.style === 'italic' ? ', italic' : ''}
                                    {(tokenFontHeading === font.name || tokenFontBase === font.name) ? ' • используется' : ''}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCustomFont(font.id)}
                                  className="text-xs text-red-600 hover:text-red-700"
                                >
                                  Удалить
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-3 text-xs text-slate-500">Пока нет загруженных шрифтов.</p>
                        )}
                      </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Роли (Style Slots)</h4>
                          <p className="text-xs text-slate-500 mt-1">
                            Это пресеты ролей для текста и кнопок. Пустые поля = наследовать токены и стили блока.
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                          Приоритет: tokens/skin → роль → overrides
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-4">
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Текст</div>
                          <div className="mt-2 grid grid-cols-1 gap-3">
                            {STYLE_SLOT_TEXT_ROLES.map((roleId) => {
                              const role = (styleSlotRoles as any)?.[roleId] || {}
                              const t = (role as any)?.text || {}
                              return (
                                <div key={roleId} className="rounded-xl border border-slate-200 bg-slate-50/40 p-4">
                                  <div className="text-sm font-semibold text-slate-800">{STYLE_SLOT_ROLE_LABELS[roleId]}</div>
                                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <label className="text-sm text-slate-700">
                                      Цвет (CSS)
                                      <input
                                        type="text"
                                        value={String((t as any)?.color || '')}
                                        onChange={(e) => setStyleSlotRoleField(roleId, 'text', 'color', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                        placeholder="Напр. var(--color-text) или #0F172A"
                                      />
                                    </label>
                                    <label className="text-sm text-slate-700">
                                      Жирность
                                      <input
                                        type="number"
                                        min={100}
                                        max={900}
                                        step={50}
                                        value={String((t as any)?.weight ?? '')}
                                        onChange={(e) => setStyleSlotRoleField(roleId, 'text', 'weight', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                        placeholder=""
                                      />
                                    </label>
                                    <label className="text-sm text-slate-700">
                                      Межбуквенный интервал (em)
                                      <input
                                        type="number"
                                        min={-0.2}
                                        max={0.2}
                                        step={0.01}
                                        value={String((t as any)?.letterSpacing ?? '')}
                                        onChange={(e) => setStyleSlotRoleField(roleId, 'text', 'letterSpacing', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                        placeholder=""
                                      />
                                    </label>
                                    <label className="text-sm text-slate-700">
                                      Межстрочный интервал
                                      <input
                                        type="number"
                                        min={0.8}
                                        max={2}
                                        step={0.05}
                                        value={String((t as any)?.lineHeight ?? '')}
                                        onChange={(e) => setStyleSlotRoleField(roleId, 'text', 'lineHeight', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                        placeholder=""
                                      />
                                    </label>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-600 mb-4">Цвета</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <label className="text-sm text-slate-700">
                          Вторичный
                          <input type="color" value={tokenSecondary} onChange={(e) => setTokenSecondary(e.target.value)} className="mt-1 h-10 w-full" />
                        </label>
                        <label className="text-sm text-slate-700">
                          Фон
                          <input type="color" value={tokenBackground} onChange={(e) => setTokenBackground(e.target.value)} className="mt-1 h-10 w-full" />
                        </label>
                        <label className="text-sm text-slate-700">
                          Поверхность
                          <input type="color" value={tokenSurface} onChange={(e) => setTokenSurface(e.target.value)} className="mt-1 h-10 w-full" />
                        </label>
                        <label className="text-sm text-slate-700">
                          Текст
                          <input type="color" value={tokenText} onChange={(e) => setTokenText(e.target.value)} className="mt-1 h-10 w-full" />
                        </label>
                        <label className="text-sm text-slate-700">
                          Текст вторичный
                          <input type="color" value={tokenTextMuted} onChange={(e) => setTokenTextMuted(e.target.value)} className="mt-1 h-10 w-full" />
                        </label>
                        <label className="text-sm text-slate-700">
                          Границы
                          <input type="color" value={tokenBorder} onChange={(e) => setTokenBorder(e.target.value)} className="mt-1 h-10 w-full" />
                        </label>
                      </div>
                    </section>

                    {/* Настройки кнопок перенесены во вкладку «Кнопки» */}

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-600 mb-4">Плашки, бордюры и тени</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <label className="text-sm text-slate-700">
                          Радиус поверхностей
                          <select
                            value={surfaceRadius}
                            onChange={(e) => setSurfaceRadius(e.target.value as any)}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          >
                            <option value="none">Без скругления</option>
                            <option value="small">Небольшое</option>
                            <option value="medium">Среднее</option>
                            <option value="large">Большое</option>
                            <option value="full">Круглое</option>
                          </select>
                        </label>
                        <label className="text-sm text-slate-700">
                          Радиус медиа
                          <select
                            value={mediaRadius}
                            onChange={(e) => setMediaRadius(e.target.value as any)}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          >
                            <option value="">Как у поверхностей</option>
                            <option value="none">Без скругления</option>
                            <option value="small">Небольшое</option>
                            <option value="medium">Среднее</option>
                            <option value="large">Большое</option>
                            <option value="full">Круглое</option>
                          </select>
                        </label>
                        <label className="text-sm text-slate-700">
                          Толщина бордюра: {borderWidthPx}px
                          <input
                            type="range"
                            min={0}
                            max={6}
                            value={borderWidthPx}
                            onChange={(e) => setBorderWidthPx(parseInt(e.target.value))}
                            className="mt-1 w-full accent-emerald-500"
                          />
                        </label>
                        <label className="text-sm text-slate-700">
                          Сила тени: {shadowStrengthPct}%
                          <input
                            type="range"
                            min={0}
                            max={200}
                            step={5}
                            value={shadowStrengthPct}
                            onChange={(e) => setShadowStrengthPct(parseInt(e.target.value))}
                            className="mt-1 w-full accent-emerald-500"
                          />
                        </label>
                        <label className="text-sm text-slate-700">
                          Прозрачность тени: {shadowAlphaPct}%
                          <input
                            type="range"
                            min={0}
                            max={200}
                            step={5}
                            value={shadowAlphaPct}
                            onChange={(e) => setShadowAlphaPct(parseInt(e.target.value))}
                            className="mt-1 w-full accent-emerald-500"
                          />
                          <div className="text-xs text-slate-500 mt-1">100% — базовая прозрачность, 0% — без тени, выше 100% — усиление.</div>
                        </label>
                        <label className="text-sm text-slate-700">
                          Цвет тени
                          <div className="mt-1 flex gap-2">
                            <input
                              type="color"
                              value={shadowColor}
                              onChange={(e) => setShadowColor(e.target.value)}
                              className="w-12 h-10 rounded border border-slate-300 cursor-pointer"
                            />
                            <input
                              type="text"
                              value={shadowColor}
                              onChange={(e) => setShadowColor(e.target.value)}
                              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                            />
                          </div>
                        </label>
                        <label className="text-sm text-slate-700">
                          Прозрачность плашек: {cardOpacity}%
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={cardOpacity}
                            onChange={(e) => setCardOpacity(parseInt(e.target.value))}
                            className="mt-1 w-full accent-emerald-500"
                          />
                        </label>
                      </div>

                      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <div className="text-sm font-semibold text-slate-900">Фон плашек: режим</div>
                            <div className="text-xs text-slate-500 mt-1">
                              «Стекло» добавляет размытие фона (backdrop‑filter) для .nb-card/.nb-surface.
                            </div>
                          </div>
                          <label className="inline-flex items-center gap-2 text-sm">
                            <select
                              value={cardBgMode}
                              onChange={(e) => {
                                const nextMode = e.target.value as any
                                setCardBgMode(nextMode)
                                if (nextMode === 'glass') setCardOpacity((prev) => (prev > 70 ? 70 : prev))
                              }}
                              className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="custom">Цвет + прозрачность</option>
                              <option value="auto">Авто от текста</option>
                              <option value="glass">Стекло (blur)</option>
                            </select>
                          </label>
                        </div>

                        <div className="mt-3">
                          <label className="text-sm text-slate-700">
                            Цвет плашек
                            <div className="mt-1 flex gap-2">
                              <input
                                type="color"
                                value={cardColor}
                                onChange={(e) => setCardColor(e.target.value)}
                                disabled={cardBgMode === 'auto'}
                                className="w-12 h-10 rounded border border-slate-300 cursor-pointer"
                              />
                              <input
                                type="text"
                                value={cardColor}
                                onChange={(e) => setCardColor(e.target.value)}
                                disabled={cardBgMode === 'auto'}
                                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                              />
                            </div>
                          </label>
                          {cardBgMode === 'auto' ? (
                            <div className="text-xs text-slate-500 mt-1">В авто‑режиме цвет игнорируется.</div>
                          ) : cardBgMode === 'glass' ? (
                            <div className="text-xs text-slate-500 mt-1">Эффект заметен на фото/видео/градиенте под секцией.</div>
                          ) : null}
                        </div>
                      </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-600 mb-4">Отступы (px)</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <label className="text-sm text-slate-700">
                          XS
                          <input type="number" min={0} max={64} value={tokenSpaceXs} onChange={(e) => setTokenSpaceXs(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        </label>
                        <label className="text-sm text-slate-700">
                          SM
                          <input type="number" min={0} max={128} value={tokenSpaceSm} onChange={(e) => setTokenSpaceSm(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        </label>
                        <label className="text-sm text-slate-700">
                          MD
                          <input type="number" min={0} max={256} value={tokenSpaceMd} onChange={(e) => setTokenSpaceMd(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        </label>
                        <label className="text-sm text-slate-700">
                          LG
                          <input type="number" min={0} max={384} value={tokenSpaceLg} onChange={(e) => setTokenSpaceLg(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        </label>
                        <label className="text-sm text-slate-700">
                          XL
                          <input type="number" min={0} max={512} value={tokenSpaceXl} onChange={(e) => setTokenSpaceXl(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        </label>
                        <label className="text-sm text-slate-700">
                          Секция
                          <input type="number" min={0} max={512} value={tokenSpaceSection} onChange={(e) => setTokenSpaceSection(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        </label>
                      </div>
                    </section>
                  </div>

                  <div className="space-y-4 lg:sticky lg:top-6 lg:self-start lg:max-h-[calc(100vh-220px)] lg:overflow-y-auto pr-1">
                    <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-emerald-50 p-5 shadow-sm">
                      <p className="text-xs uppercase tracking-wide text-slate-500 mb-3">Превью типографики</p>
                      <div
                        style={{
                          fontFamily: normalizeFontFamily(tokenFontHeading, "'Inter', sans-serif"),
                          fontWeight: tokenHeadingWeight,
                          color: tokenText,
                        }}
                        className="text-3xl"
                      >
                        Большой заголовок
                      </div>
                      <div
                        className="mt-2 text-lg"
                        style={{
                          fontFamily: normalizeFontFamily(tokenFontHeading, "'Inter', sans-serif"),
                          fontWeight: tokenHeadingWeight,
                          lineHeight: tokenLineHeight,
                          color: tokenTextMuted,
                        }}
                      >
                        Подзаголовок и короткое сообщение
                      </div>
                      <p
                        className="mt-3 text-sm"
                        style={{
                          fontFamily: normalizeFontFamily(tokenFontBase, "'Inter', sans-serif"),
                          fontWeight: tokenBaseWeight,
                          lineHeight: tokenLineHeight,
                          letterSpacing: tokenLetterSpacing,
                          color: tokenText,
                        }}
                      >
                        Основной текст: лёгкий, читабельный, в нужном темпе.
                      </p>

                      <div className="mt-4 rounded-xl border border-slate-200 bg-white/60 px-3 py-2">
                        <div className="flex items-center justify-between gap-4">
                          <div className="text-[11px] text-slate-600">
                            Heading: <span className="font-semibold">{tokenFontHeading}</span> / {tokenHeadingWeight}
                          </div>
                          <div
                            className={`text-[11px] ${
                              typographyCheck.headingOk === null
                                ? 'text-slate-500'
                                : typographyCheck.headingOk
                                  ? 'text-emerald-700'
                                  : 'text-rose-700'
                            }`}
                          >
                            {typographyCheck.headingOk === null ? 'check…' : typographyCheck.headingOk ? 'ok' : 'missing'}
                          </div>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          Источник: {getFontSource(tokenFontHeading) === 'offline' ? 'офлайн' : getFontSource(tokenFontHeading) === 'online' ? 'онлайн' : getFontSource(tokenFontHeading) === 'custom' ? 'мой шрифт' : 'неизвестно'}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-4">
                          <div className="text-[11px] text-slate-600">
                            Base: <span className="font-semibold">{tokenFontBase}</span> / {tokenBaseWeight}
                          </div>
                          <div
                            className={`text-[11px] ${
                              typographyCheck.baseOk === null
                                ? 'text-slate-500'
                                : typographyCheck.baseOk
                                  ? 'text-emerald-700'
                                  : 'text-rose-700'
                            }`}
                          >
                            {typographyCheck.baseOk === null ? 'check…' : typographyCheck.baseOk ? 'ok' : 'missing'}
                          </div>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          Источник: {getFontSource(tokenFontBase) === 'offline' ? 'офлайн' : getFontSource(tokenFontBase) === 'online' ? 'онлайн' : getFontSource(tokenFontBase) === 'custom' ? 'мой шрифт' : 'неизвестно'}
                        </div>
                        <div className="mt-2 text-[11px] text-slate-500">
                          Диагностика: <a href="/__typography-smoke" target="_blank" rel="noreferrer" className="underline">/__typography-smoke</a>
                        </div>
                      </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <p className="text-xs uppercase tracking-wide text-slate-500 mb-3">Карточки, бордюры и тени</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div
                          className="p-4 border"
                          style={{
                            borderRadius: `${previewStyles.r}px`,
                            borderWidth: previewStyles.bw,
                            borderColor: tokenBorder,
                            boxShadow: previewStyles.shadow,
                            backgroundColor: previewStyles.cardBg,
                          }}
                        >
                          <div className="text-xs text-slate-500">Карточка</div>
                          <div className="text-sm font-semibold text-slate-900 mt-1">Поверхность</div>
                          <div className="text-xs text-slate-600 mt-1">Тень, фон и бордюр</div>
                        </div>
                        <div
                          className="p-4 border flex items-center justify-center"
                          style={{
                            borderRadius: `${previewStyles.r}px`,
                            borderWidth: previewStyles.bw,
                            borderColor: tokenBorder,
                            boxShadow: previewStyles.shadow,
                            backgroundColor: tokenSurface,
                          }}
                        >
                          <span className="text-xs text-slate-500">Пример медиа</span>
                        </div>
                      </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <p className="text-xs uppercase tracking-wide text-slate-500 mb-3">Шкала отступов</p>
                      <div className="space-y-2">
                        {([
                          { label: 'XS', value: tokenSpaceXs },
                          { label: 'SM', value: tokenSpaceSm },
                          { label: 'MD', value: tokenSpaceMd },
                          { label: 'LG', value: tokenSpaceLg },
                          { label: 'XL', value: tokenSpaceXl },
                          { label: 'Секция', value: tokenSpaceSection },
                        ] as const).map((item) => (
                          <div key={item.label} className="flex items-center gap-3">
                            <span className="w-16 text-xs text-slate-500">{item.label}</span>
                            <div className="flex-1 h-2 rounded-full bg-slate-100">
                              <div
                                className="h-2 rounded-full bg-emerald-400"
                                style={{ width: `${Math.min(100, (item.value / tokenSpaceSection) * 100 || 0)}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-500">{item.value}px</span>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Typography */}
            {activeTab === 'typography' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
                      <NbIcon icon="font" className="text-emerald-500" size={20} />
                      Типографика
                    </h3>
                    <p className="text-slate-600 text-sm mt-2">
                      Настройте шкалу размеров для H0–H4, Body и Caption. Пустые поля = используется расчёт от
                      <span className="font-mono"> baseSize</span> + <span className="font-mono">scale</span>.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    Приоритет: tokens → роль → overrides
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6">
                  <div className="space-y-6">
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Mobile шкала</h4>
                          <p className="text-xs text-slate-500 mt-1">Отдельные base/scale для мобильной типографики.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <label className="text-sm text-slate-700">
                          Mobile baseSize (px)
                          <input
                            type="number"
                            min={10}
                            max={48}
                            step={1}
                            value={String(tokenMobileBaseSize)}
                            onChange={(e) => setTokenMobileBaseSize(Number(e.target.value))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </label>

                        <label className="text-sm text-slate-700">
                          Mobile scale
                          <input
                            type="number"
                            min={1.05}
                            max={1.8}
                            step={0.01}
                            value={String(tokenMobileScale)}
                            onChange={(e) => setTokenMobileScale(Number(e.target.value))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </label>
                      </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Размеры ролей (px)</h4>
                          <p className="text-xs text-slate-500 mt-1">Опциональные оверрайды для desktop/mobile.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3">
                        <div className="grid grid-cols-[1fr_140px_140px] gap-3 text-[11px] uppercase tracking-wide text-slate-500">
                          <div>Роль</div>
                          <div>Desktop</div>
                          <div>Mobile</div>
                        </div>

                        {TYPOGRAPHY_ROLE_IDS.map((roleId) => (
                          <div key={roleId} className="grid grid-cols-[1fr_140px_140px] gap-3 items-center">
                            <div className="text-sm text-slate-800 font-medium">{TYPOGRAPHY_ROLE_LABELS[roleId]}</div>
                            <input
                              type="number"
                              min={8}
                              max={200}
                              step={1}
                              value={tokenRoleSizesPx[roleId]}
                              placeholder="auto"
                              onChange={(e) =>
                                setTokenRoleSizesPx((prev) => ({
                                  ...(prev || ({} as any)),
                                  [roleId]: e.target.value,
                                }))
                              }
                              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                            <input
                              type="number"
                              min={8}
                              max={200}
                              step={1}
                              value={tokenRoleSizesMobilePx[roleId]}
                              placeholder="auto"
                              onChange={(e) =>
                                setTokenRoleSizesMobilePx((prev) => ({
                                  ...(prev || ({} as any)),
                                  [roleId]: e.target.value,
                                }))
                              }
                              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 text-xs text-slate-500">
                        Подсказка: если хотите управлять только mobile — оставьте Desktop пустым.
                      </div>
                    </section>
                  </div>

                  <div className="space-y-6">
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="text-xs uppercase tracking-wide text-slate-500 mb-3">Превью</div>
                      <div className="rounded-xl border border-slate-200 bg-white p-4" style={previewCssVars as any}>
                        <div className="nb-h0" style={{ color: 'var(--color-text)' } as any}>
                          H0: Скандинавский hero
                        </div>
                        <div className="mt-2 nb-h1" style={{ color: 'var(--color-text)' } as any}>
                          H1: Заголовок страницы
                        </div>
                        <div className="mt-2 nb-h2" style={{ color: 'var(--color-text)' } as any}>
                          H2: Подзаголовок
                        </div>
                        <div className="mt-2 nb-h3" style={{ color: 'var(--color-text)' } as any}>
                          H3: Акцент
                        </div>
                        <div className="mt-2 nb-h4" style={{ color: 'var(--color-text)' } as any}>
                          H4: Мелкий заголовок
                        </div>
                        <div className="mt-3 nb-body" style={{ color: 'var(--color-text)' } as any}>
                          Body: Основной текст и ритм абзацев.
                        </div>
                        <div className="mt-2 nb-caption" style={{ color: 'var(--color-text-muted)' } as any}>
                          Caption: подпись, метки, вспомогательный текст.
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              </div>
            )}
            
            {/* Tab: Стили (комбо-пресеты) */}
            {activeTab === 'presets' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                    <NbIcon icon="wand" className="text-violet-500" size={18} />
                    Готовые стили
                  </h3>
                  <p className="text-slate-600 text-sm mb-4">
                    Выберите стиль для быстрой настройки типографики, цветов и карточек в один клик
                  </p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {STYLE_PRESETS.map(preset => {
                      const palette = PALETTE_PRESETS.find(p => p.id === preset.palette)
                      const typography = TYPOGRAPHY_PRESETS.find(t => t.id === preset.typography)
                      const cardStyle = CARD_STYLE_PRESETS.find(c => c.id === preset.cardStyle)
                      
                      return (
                        <button
                          key={preset.id}
                          onClick={() => applyStylePreset(preset.id)}
                          className="group relative bg-white border-2 border-slate-200 hover:border-violet-400 rounded-xl p-4 text-left transition-all hover:shadow-lg"
                        >
                          {/* Preview mini */}
                          <div 
                            className="h-20 rounded-lg mb-3 flex items-center justify-center overflow-hidden"
                            style={{ backgroundColor: cardStyle?.cardColor || '#fff' }}
                          >
                            <div 
                              className="px-3 py-1.5 rounded text-xs font-medium"
                              style={{ 
                                backgroundColor: palette?.primary,
                                color: palette?.text,
                                fontFamily: typography?.headingFont
                              }}
                            >
                              Кнопка
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 mb-1">
                            <NbIcon icon={preset.icon} size={16} className="text-slate-400 group-hover:text-violet-500 transition" />
                            <span className="font-semibold text-slate-900">{preset.name}</span>
                          </div>
                          <p className="text-xs text-slate-500">{preset.description}</p>
                          
                          {/* Color dot */}
                          <div 
                            className="absolute top-3 right-3 w-4 h-4 rounded-full border-2 border-white shadow"
                            style={{ backgroundColor: palette?.primary }}
                          />
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Отдельные палитры */}
                {/* Button-related previews moved to Tab: "Кнопки" */}
              </div>
            )}

            {/* Tab: Эффекты */}
            {activeTab === 'effects' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2 flex items-center gap-2">
                    <NbIcon icon="zap" className="text-amber-500" size={18} />
                    Эффекты
                  </h3>
                  <p className="text-slate-600 text-sm">
                    Настройки лёгких анимаций и поведения (без правки блоков).
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-slate-900">Появление блоков при прокрутке</div>
                      <div className="text-xs text-slate-500 mt-1">Работает в ZIP-экспорте и предпросмотре (site.js).</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setRevealOnScroll(true)
                          setRevealStyle('fade-up')
                          setRevealDistancePx(12)
                          setRevealDurationMs(600)
                          setRevealStaggerMs(0)
                          setRevealEasing('cubic-bezier(0.2, 0.7, 0.2, 1)')
                          setRevealDesktopOnly(false)
                          toast.success('Лёгкое появление применено')
                        }}
                        className="px-4 py-2 rounded-lg border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50 transition text-sm"
                      >
                        Лёгкое появление
                      </button>
                      <label className="inline-flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={revealOnScroll}
                          onChange={(e) => setRevealOnScroll(e.target.checked)}
                        />
                        Включить
                      </label>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">Стиль</div>
                      <select
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                        value={revealStyle}
                        onChange={(e) => setRevealStyle(e.target.value as any)}
                        disabled={!revealOnScroll}
                      >
                        <option value="fade-up">Fade + снизу</option>
                        <option value="fade">Только Fade</option>
                        <option value="from-left">Слева → центр</option>
                        <option value="from-right">Справа → центр</option>
                        <option value="scale">Лёгкий Scale</option>
                        <option value="blur">Blur → чётко</option>
                        <option value="rotate">Небольшой поворот</option>
                        <option value="none">Без анимации</option>
                      </select>
                      <div className="text-xs text-slate-500 mt-1">{REVEAL_STYLE_HINTS[revealStyle] || ''}</div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">Сдвиг (px)</div>
                      <input
                        className="w-full"
                        type="range"
                        min={0}
                        max={60}
                        value={revealDistancePx}
                        onChange={(e) => setRevealDistancePx(parseInt(e.target.value || '16', 10) || 0)}
                        disabled={!revealOnScroll || !['fade-up', 'from-left', 'from-right'].includes(revealStyle)}
                      />
                      <div className="text-xs text-slate-500">{revealDistancePx}px</div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">Скорость анимаций</div>
                      <select
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                        value={animationSpeed}
                        onChange={(e) => setAnimationSpeed(e.target.value as any)}
                      >
                        <option value="slow">Медленно</option>
                        <option value="normal">Нормально</option>
                        <option value="fast">Быстро</option>
                      </select>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">Длительность (ms)</div>
                      <input
                        className="w-full"
                        type="range"
                        min={200}
                        max={2000}
                        step={50}
                        value={revealDurationMs}
                        onChange={(e) => setRevealDurationMs(parseInt(e.target.value || '700', 10) || 700)}
                        disabled={!revealOnScroll}
                      />
                      <div className="text-xs text-slate-500">{revealDurationMs}ms</div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">Стаггер (ms)</div>
                      <input
                        className="w-full"
                        type="range"
                        min={0}
                        max={300}
                        step={10}
                        value={revealStaggerMs}
                        onChange={(e) => setRevealStaggerMs(parseInt(e.target.value || '0', 10) || 0)}
                        disabled={!revealOnScroll}
                      />
                      <div className="text-xs text-slate-500">{revealStaggerMs}ms</div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1">Кривая</div>
                      <select
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                        value={revealEasing}
                        onChange={(e) => setRevealEasing(e.target.value)}
                        disabled={!revealOnScroll}
                      >
                        {REVEAL_EASING_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900">Только десктоп</div>
                      <div className="text-xs text-slate-500 mt-1">На мобилке элементы появляются сразу без анимации.</div>
                    </div>
                    <label className="inline-flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={revealDesktopOnly}
                        onChange={(e) => setRevealDesktopOnly(e.target.checked)}
                        disabled={!revealOnScroll}
                      />
                      Включить
                    </label>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900">Тени</div>
                      <div className="text-xs text-slate-500 mt-1">Глобально гасит shadow-nordic/shadow-nordic-lg.</div>
                    </div>
                    <label className="inline-flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={enableShadows}
                        onChange={(e) => setEnableShadows(e.target.checked)}
                      />
                      Включить
                    </label>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900">Анимации поверхностей</div>
                      <div className="text-xs text-slate-500 mt-1">Плавные переходы для плашек/бордеров/теней (.nb-card/.nb-surface/.nb-chip).</div>
                    </div>
                    <label className="inline-flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={enableSurfaceTransitions}
                        onChange={(e) => setEnableSurfaceTransitions(e.target.checked)}
                      />
                      Включить
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: UI kit */}
            {activeTab === 'kit' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
                      <NbIcon icon="layer-group" className="text-emerald-500" size={20} />
                      UI kit (Preview)
                    </h3>
                    <p className="text-slate-600 text-sm mt-2">
                      Наглядная проверка токенов и глобальных ролей. Всё ниже рендерится на CSS Variables из текущих значений в модальном окне.
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                    Цель: быстро увидеть «сломанные» токены
                  </div>
                </div>

                <div
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                  style={previewCssVars as any}
                  data-nb-card-bg={cardBgMode === 'auto' ? 'auto' : cardBgMode === 'glass' ? 'glass' : undefined}
                  data-nb-surface-motion={enableSurfaceTransitions ? '1' : undefined}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <section className="rounded-2xl border border-light-gray bg-white p-5">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Типографика</div>
                      <div className="mt-4 space-y-3">
                        <div className="nb-h0" style={{ color: 'var(--color-text)' } as any}>
                          H0 — Большой hero заголовок
                        </div>
                        <div className="nb-h1" style={{ color: 'var(--color-text)' } as any}>
                          H1 — Заголовок секции
                        </div>
                        <div className="nb-h2" style={{ color: 'var(--color-text)' } as any}>
                          H2 — Подзаголовок / лид
                        </div>
                        <div className="nb-h3" style={{ color: 'var(--color-text)' } as any}>
                          H3 — Заголовок карточки
                        </div>
                        <div className="nb-body" style={{ color: 'var(--color-text)' } as any}>
                          Body — основной текст. Проверяем межстрочный интервал и читабельность длинных строк.
                        </div>
                        <div className="nb-caption" style={{ color: 'var(--color-text-muted)' } as any}>
                          Caption — подпись/пояснение. Цвет должен быть спокойнее, но читабельным.
                        </div>
                      </div>

                      <div className="mt-5 rounded-xl border border-light-gray bg-white p-3">
                        <div className="text-[11px] text-slate-500">Размеры (из токенов)</div>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                          <div>
                            <span className="font-semibold">H0:</span> <span style={{ color: 'var(--color-text-muted)' } as any}>var(--typo-h0-size)</span>
                          </div>
                          <div>
                            <span className="font-semibold">H1:</span> <span style={{ color: 'var(--color-text-muted)' } as any}>var(--typo-h1-size)</span>
                          </div>
                          <div>
                            <span className="font-semibold">H2:</span> <span style={{ color: 'var(--color-text-muted)' } as any}>var(--typo-h2-size)</span>
                          </div>
                          <div>
                            <span className="font-semibold">H3:</span> <span style={{ color: 'var(--color-text-muted)' } as any}>var(--typo-h3-size)</span>
                          </div>
                          <div>
                            <span className="font-semibold">Body:</span> <span style={{ color: 'var(--color-text-muted)' } as any}>var(--typo-body-size)</span>
                          </div>
                          <div>
                            <span className="font-semibold">Caption:</span> <span style={{ color: 'var(--color-text-muted)' } as any}>var(--typo-caption-size)</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 rounded-xl border border-light-gray bg-white p-3">
                        <div className="text-[11px] text-slate-500">Шрифты и веса</div>

                        <div className="mt-2">
                          <div className="text-[11px] text-slate-600">
                            <span className="font-semibold">Base:</span>{' '}
                            <span style={{ color: 'var(--color-text-muted)' } as any}>var(--font-base)</span>
                          </div>
                          <div className="mt-2 grid grid-cols-2 gap-2">
                            {[400, 500, 600, 700].map(w => (
                              <div
                                key={`base-${w}`}
                                className="rounded-lg border border-light-gray bg-white px-2 py-1.5"
                                style={{
                                  fontFamily: 'var(--font-base)',
                                  fontWeight: w,
                                  fontSize: 'var(--typo-body-size)',
                                  color: 'var(--color-text)',
                                } as any}
                              >
                                Aa — {w}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="mt-4">
                          <div className="text-[11px] text-slate-600">
                            <span className="font-semibold">Heading:</span>{' '}
                            <span style={{ color: 'var(--color-text-muted)' } as any}>var(--font-heading)</span>
                          </div>
                          <div className="mt-2 grid grid-cols-2 gap-2">
                            {[400, 600, 700, 800].map(w => (
                              <div
                                key={`heading-${w}`}
                                className="rounded-lg border border-light-gray bg-white px-2 py-1.5"
                                style={{
                                  fontFamily: 'var(--font-heading)',
                                  fontWeight: w,
                                  fontSize: 'var(--typo-h3-size)',
                                  lineHeight: '1.2',
                                  color: 'var(--color-text)',
                                } as any}
                              >
                                Заголовок — {w}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="rounded-2xl border border-light-gray bg-white p-5">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Компоненты</div>
                      <div className="mt-4 space-y-5">
                        <div>
                          <div className="text-sm font-semibold text-slate-800">Кнопки</div>
                          <div className="mt-3 flex flex-wrap gap-3 items-center">
                            <a href="#" className="global-button px-4 py-2 text-sm">
                              Small
                            </a>
                            <a href="#" className="global-button px-5 py-3">
                              Medium
                            </a>
                            <a href="#" className="global-button px-6 py-4 text-lg">
                              Large
                            </a>
                            <a href="#" className="global-button global-button--secondary px-5 py-3">
                              Secondary
                            </a>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-3 items-center">
                            <a href="#" className="global-button px-5 py-3 inline-flex items-center gap-2">
                              <NbIcon icon="fas fa-star" className="w-4 h-4" />
                              С иконкой
                            </a>
                            <span className="global-button px-5 py-3 opacity-60 pointer-events-none select-none">
                              Disabled
                            </span>
                            <span
                              className="global-button px-5 py-3 inline-flex items-center gap-2 select-none"
                              style={{ backgroundColor: 'var(--button-hover-color)' } as any}
                            >
                              Hover
                            </span>
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-semibold text-slate-800">Поля ввода</div>
                          <div className="mt-3 grid grid-cols-1 gap-3">
                            <input
                              value="Иван Петров"
                              readOnly
                              className="w-full rounded-xl px-3 py-2 text-sm"
                              style={{
                                borderWidth: '1px',
                                borderStyle: 'solid',
                                borderColor: 'var(--color-border)',
                                backgroundColor: 'var(--color-background)',
                                color: 'var(--color-text)',
                                fontFamily: 'var(--font-base)',
                              } as any}
                            />
                            <input
                              placeholder="Email"
                              className="w-full rounded-xl px-3 py-2 text-sm"
                              style={{
                                borderWidth: '1px',
                                borderStyle: 'solid',
                                borderColor: 'var(--color-border)',
                                backgroundColor: 'var(--color-background)',
                                color: 'var(--color-text)',
                                fontFamily: 'var(--font-base)',
                              } as any}
                            />

                            <input
                              placeholder="Disabled"
                              disabled
                              className="w-full rounded-xl px-3 py-2 text-sm opacity-60"
                              style={{
                                borderWidth: '1px',
                                borderStyle: 'solid',
                                borderColor: 'var(--color-border)',
                                backgroundColor: 'var(--color-background)',
                                color: 'var(--color-text)',
                                fontFamily: 'var(--font-base)',
                              } as any}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-semibold text-slate-800">Формы</div>
                          <div className="mt-3 grid grid-cols-1 gap-3">
                            <select
                              className="w-full rounded-xl px-3 py-2 text-sm"
                              style={{
                                borderWidth: '1px',
                                borderStyle: 'solid',
                                borderColor: 'var(--color-border)',
                                backgroundColor: 'var(--color-background)',
                                color: 'var(--color-text)',
                                fontFamily: 'var(--font-base)',
                              } as any}
                              defaultValue="ru"
                            >
                              <option value="ru">Русский</option>
                              <option value="en">English</option>
                            </select>

                            <textarea
                              className="w-full rounded-xl px-3 py-2 text-sm"
                              rows={3}
                              placeholder="Комментарий"
                              style={{
                                borderWidth: '1px',
                                borderStyle: 'solid',
                                borderColor: 'var(--color-border)',
                                backgroundColor: 'var(--color-background)',
                                color: 'var(--color-text)',
                                fontFamily: 'var(--font-base)',
                              } as any}
                            />

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <label
                                className="flex items-center gap-2 rounded-xl border border-light-gray bg-white px-3 py-2 text-sm"
                                style={{ color: 'var(--color-text)' } as any}
                              >
                                <input type="checkbox" defaultChecked style={{ accentColor: 'var(--button-color)' } as any} />
                                Чекбокс
                              </label>
                              <label
                                className="flex items-center gap-2 rounded-xl border border-light-gray bg-white px-3 py-2 text-sm"
                                style={{ color: 'var(--color-text)' } as any}
                              >
                                <input type="radio" name="kit-radio" defaultChecked style={{ accentColor: 'var(--button-color)' } as any} />
                                Радио
                              </label>
                            </div>
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-semibold text-slate-800">Ссылки</div>
                          <div className="mt-2 text-sm">
                            <a href="#" className="underline" style={{ color: 'var(--button-color)' } as any}>
                              Пример ссылки
                            </a>
                          </div>
                          <div className="mt-2 text-sm">
                            <a href="#" className="underline" style={{ color: 'var(--color-text-muted)' } as any}>
                              Вторичная ссылка (muted)
                            </a>
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-semibold text-slate-800">Иконки</div>
                          <div className="mt-3 grid grid-cols-2 gap-3">
                            <div className="flex items-center gap-3 rounded-xl border border-light-gray bg-white p-3">
                              <NbIcon icon="fas fa-bolt" className="text-slate-700" size={16} />
                              <div className="text-xs text-slate-600">16px</div>
                            </div>
                            <div className="flex items-center gap-3 rounded-xl border border-light-gray bg-white p-3">
                              <NbIcon icon="fas fa-bolt" className="text-slate-700" size={20} />
                              <div className="text-xs text-slate-600">20px</div>
                            </div>
                            <div className="flex items-center gap-3 rounded-xl border border-light-gray bg-white p-3">
                              <NbIcon icon="fas fa-bolt" className="text-slate-700" size={24} />
                              <div className="text-xs text-slate-600">24px</div>
                            </div>
                            <div className="flex items-center gap-3 rounded-xl border border-light-gray bg-white p-3">
                              <NbIcon icon="fas fa-bolt" className="text-slate-700" size={32} />
                              <div className="text-xs text-slate-600">32px</div>
                            </div>
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-semibold text-slate-800">Размеры (Spacing / Radii)</div>
                          <div className="mt-3 grid grid-cols-1 gap-3">
                            <div className="rounded-xl border border-light-gray bg-white p-3">
                              <div className="text-[11px] text-slate-500">Отступы: xs / sm / md / lg / xl</div>
                              <div className="mt-2 flex items-center gap-3">
                                <div className="h-3" style={{ width: 'var(--space-xs)', backgroundColor: 'var(--color-border)' } as any} />
                                <div className="h-3" style={{ width: 'var(--space-sm)', backgroundColor: 'var(--color-border)' } as any} />
                                <div className="h-3" style={{ width: 'var(--space-md)', backgroundColor: 'var(--color-border)' } as any} />
                                <div className="h-3" style={{ width: 'var(--space-lg)', backgroundColor: 'var(--color-border)' } as any} />
                                <div className="h-3" style={{ width: 'var(--space-xl)', backgroundColor: 'var(--color-border)' } as any} />
                              </div>
                            </div>

                            <div className="rounded-xl border border-light-gray bg-white p-3">
                              <div className="text-[11px] text-slate-500">Скругления: sm / md / lg / xl / full</div>
                              <div className="mt-2 flex items-center gap-3">
                                <div className="h-10 w-10 border" style={{ borderColor: 'var(--color-border)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--color-surface)' } as any} />
                                <div className="h-10 w-10 border" style={{ borderColor: 'var(--color-border)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--color-surface)' } as any} />
                                <div className="h-10 w-10 border" style={{ borderColor: 'var(--color-border)', borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--color-surface)' } as any} />
                                <div className="h-10 w-10 border" style={{ borderColor: 'var(--color-border)', borderRadius: 'var(--radius-xl)', backgroundColor: 'var(--color-surface)' } as any} />
                                <div className="h-10 w-10 border" style={{ borderColor: 'var(--color-border)', borderRadius: 'var(--radius-full)', backgroundColor: 'var(--color-surface)' } as any} />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-semibold text-slate-800">Таблица</div>
                          <div className="mt-3 overflow-hidden rounded-xl border border-light-gray">
                            <table
                              className="w-full text-sm"
                              style={{
                                borderCollapse: 'separate',
                                borderSpacing: 0,
                                fontFamily: 'var(--font-base)',
                                color: 'var(--color-text)',
                              } as any}
                            >
                              <thead>
                                <tr style={{ backgroundColor: 'var(--color-surface)' } as any}>
                                  <th className="px-3 py-2 text-left font-semibold" style={{ borderBottom: '1px solid var(--color-border)' } as any}>
                                    Параметр
                                  </th>
                                  <th className="px-3 py-2 text-left font-semibold" style={{ borderBottom: '1px solid var(--color-border)' } as any}>
                                    Значение
                                  </th>
                                  <th className="px-3 py-2 text-left font-semibold" style={{ borderBottom: '1px solid var(--color-border)' } as any}>
                                    Статус
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td className="px-3 py-2" style={{ borderBottom: '1px solid var(--color-border)' } as any}>
                                    Экспорт
                                  </td>
                                  <td className="px-3 py-2" style={{ borderBottom: '1px solid var(--color-border)' } as any}>
                                    ZIP
                                  </td>
                                  <td className="px-3 py-2" style={{ borderBottom: '1px solid var(--color-border)' } as any}>
                                    <span className="inline-flex items-center gap-1">
                                      <NbIcon icon="fas fa-circle-check" size={14} style={{ color: 'var(--color-success, var(--color-accent))' } as any} />
                                      OK
                                    </span>
                                  </td>
                                </tr>
                                <tr>
                                  <td className="px-3 py-2">SEO</td>
                                  <td className="px-3 py-2">Тайтлы</td>
                                  <td className="px-3 py-2">
                                    <span className="inline-flex items-center gap-1">
                                      <NbIcon icon="fas fa-circle-exclamation" size={14} style={{ color: 'var(--color-warning, var(--color-accent))' } as any} />
                                      Внимание
                                    </span>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-semibold text-slate-800">Уведомления</div>
                          <div className="mt-3 grid grid-cols-1 gap-3">
                            {[
                              {
                                title: 'Info',
                                text: 'Справочное сообщение. Должно быть заметным, но не агрессивным.',
                                color: 'var(--color-info, var(--color-accent))',
                                icon: 'fas fa-circle-info',
                              },
                              {
                                title: 'Success',
                                text: 'Действие выполнено. Хорошо читается на фоне surface.',
                                color: 'var(--color-success, var(--color-accent))',
                                icon: 'fas fa-circle-check',
                              },
                              {
                                title: 'Warning',
                                text: 'Есть нюанс. Не должен ломать контраст.',
                                color: 'var(--color-warning, var(--color-accent))',
                                icon: 'fas fa-triangle-exclamation',
                              },
                              {
                                title: 'Error',
                                text: 'Ошибка/критично. Токен danger появится позже — здесь fallback.',
                                color: 'var(--color-danger, var(--color-accent))',
                                icon: 'fas fa-circle-xmark',
                              },
                            ].map(item => (
                              <div
                                key={item.title}
                                className="rounded-xl border border-light-gray bg-white p-3"
                                style={{
                                  borderLeftWidth: '6px',
                                  borderLeftStyle: 'solid',
                                  borderLeftColor: item.color,
                                  color: 'var(--color-text)',
                                  backgroundColor: 'var(--color-surface)',
                                } as any}
                              >
                                <div className="flex items-start gap-2">
                                  <NbIcon icon={item.icon} size={16} style={{ color: item.color } as any} />
                                  <div>
                                    <div className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' } as any}>
                                      {item.title}
                                    </div>
                                    <div className="text-sm" style={{ color: 'var(--color-text-muted)' } as any}>
                                      {item.text}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-semibold text-slate-800">Подсказки</div>
                          <div className="mt-3 grid grid-cols-1 gap-3">
                            <div className="flex items-start justify-between gap-3 rounded-xl border border-light-gray bg-white p-3">
                              <div>
                                <div className="text-sm font-semibold" style={{ color: 'var(--color-text)' } as any}>
                                  Заголовок поля
                                </div>
                                <div className="text-sm" style={{ color: 'var(--color-text-muted)' } as any}>
                                  Короткое пояснение. А справа — иконка подсказки.
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <span
                                  className="inline-flex items-center justify-center rounded-full border"
                                  style={{
                                    width: 28,
                                    height: 28,
                                    borderColor: 'var(--color-border)',
                                    color: 'var(--color-text)',
                                    backgroundColor: 'var(--color-background)',
                                  } as any}
                                >
                                  ?
                                </span>
                              </div>
                            </div>

                            <div
                              className="rounded-xl border border-light-gray bg-white p-3"
                              style={{
                                color: 'var(--color-text)',
                                backgroundColor: 'var(--color-background)',
                              } as any}
                            >
                              <div className="text-xs font-semibold" style={{ color: 'var(--color-text-muted)' } as any}>
                                Tooltip / Hint
                              </div>
                              <div className="mt-1 text-sm">
                                Подсказка должна читаться и на светлом, и на тёмном фоне; контраст берём из токенов.
                              </div>
                            </div>
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-semibold text-slate-800">Карточки / поверхности</div>
                          <div className="mt-3 grid grid-cols-1 gap-3">
                            <div className="nb-card border shadow-nordic p-4">
                              <div className="nb-h3" style={{ color: 'var(--color-text)' } as any}>
                                Карточка
                              </div>
                              <div className="nb-body mt-2" style={{ color: 'var(--color-text)' } as any}>
                                Фон/радиус/бордер/тень должны подхватываться из Global Design.
                              </div>
                            </div>
                            <div className="nb-card border-2 shadow-nordic p-4">
                              <div className="nb-body" style={{ color: 'var(--color-text)' } as any}>
                                Border 2
                              </div>
                            </div>
                            <div className="nb-card border-4 shadow-nordic p-4">
                              <div className="nb-body" style={{ color: 'var(--color-text)' } as any}>
                                Border 4
                              </div>
                            </div>
                            <div className="nb-surface border shadow-nordic p-4">
                              <div className="nb-body" style={{ color: 'var(--color-text)' } as any}>
                                Surface — как panel/контейнер.
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Кнопки */}
            {activeTab === 'buttons' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="text-sm font-semibold text-slate-900">Кнопки</div>
                      <div className="text-xs text-slate-500 mt-1">Одна правда: цвет/радиус/размер/эффекты — здесь.</div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="text-sm font-semibold text-slate-900">Цвета</div>
                      <div className="text-xs text-slate-500 mt-1">«Спокойная» = базовый цвет, «Hover» = при наведении.</div>
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <label className="text-sm text-slate-700">
                          Спокойная
                          <input type="color" value={tokenPrimary} onChange={(e) => setTokenPrimary(e.target.value)} className="mt-1 h-10 w-full" />
                        </label>
                        <label className="text-sm text-slate-700">
                          Hover
                          <input type="color" value={tokenAccent} onChange={(e) => setTokenAccent(e.target.value)} className="mt-1 h-10 w-full" />
                        </label>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="text-sm font-semibold text-slate-900">Стиль</div>
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                        <label className="text-sm text-slate-700">
                          Вариант
                          <select
                            value={tokenButtonVariant}
                            onChange={(e) => setTokenButtonVariant(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          >
                            <option value="solid">Сплошная</option>
                            <option value="outline">Контурная</option>
                            <option value="ghost">Прозрачная</option>
                          </select>
                        </label>

                        <label className="text-sm text-slate-700">
                          Радиус
                          <select
                            value={tokenButtonRadius}
                            onChange={(e) => setTokenButtonRadius(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          >
                            <option value="none">0 (без скругления)</option>
                            <option value="sm">SM</option>
                            <option value="md">MD</option>
                            <option value="lg">LG</option>
                            <option value="full">Full</option>
                          </select>
                        </label>

                        <label className="text-sm text-slate-700 md:col-span-2">
                          Шрифт текста кнопок
                          <select
                            value={buttonTextFont}
                            onChange={(e) => setButtonTextFont(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          >
                            {fontOptions.custom.length ? (
                              <optgroup label="Мои шрифты">
                                {fontOptions.custom.map((font) => (
                                  <option key={font.id} value={font.name} style={{ fontFamily: font.name }}>
                                    {font.name}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                            {fontOptions.offline.length ? (
                              <optgroup label="Офлайн (встроено)">
                                {fontOptions.offline.map((font) => (
                                  <option key={font} value={font} style={{ fontFamily: font }}>
                                    {font}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                            {!OFFLINE_ONLY_BUILD && fontOptions.online.length ? (
                              <optgroup label="Онлайн-шрифты (внешние)">
                                {fontOptions.online.map((font: string) => (
                                  <option key={font} value={font} style={{ fontFamily: font }}>
                                    {font}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                            {fontOptions.other.length ? (
                              <optgroup label="Прочие (без гарантии)">
                                {fontOptions.other.map((font) => (
                                  <option key={font} value={font} style={{ fontFamily: font }}>
                                    {font}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                          </select>
                          {renderFontSourceHint(buttonTextFont)}
                        </label>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="text-sm font-semibold text-slate-900">Скругления (px)</div>
                      <div className="text-xs text-slate-500 mt-1">Значения для SM/MD/LG/XL/Full (используются в поле «Радиус»).</div>
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <label className="text-sm text-slate-700">
                          SM
                          <input
                            type="number"
                            min={0}
                            max={64}
                            value={tokenRadiusSm}
                            onChange={(e) => setTokenRadiusSm(Number(e.target.value))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-sm text-slate-700">
                          MD
                          <input
                            type="number"
                            min={0}
                            max={96}
                            value={tokenRadiusMd}
                            onChange={(e) => setTokenRadiusMd(Number(e.target.value))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-sm text-slate-700">
                          LG
                          <input
                            type="number"
                            min={0}
                            max={128}
                            value={tokenRadiusLg}
                            onChange={(e) => setTokenRadiusLg(Number(e.target.value))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-sm text-slate-700">
                          XL
                          <input
                            type="number"
                            min={0}
                            max={160}
                            value={tokenRadiusXl}
                            onChange={(e) => setTokenRadiusXl(Number(e.target.value))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-sm text-slate-700">
                          Full
                          <input
                            type="number"
                            min={0}
                            max={999}
                            value={tokenRadiusFull}
                            onChange={(e) => setTokenRadiusFull(Number(e.target.value))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <label className="block text-sm text-slate-700 mb-1.5">Размер по умолчанию</label>
                      <select
                        value={buttonSize}
                        onChange={(e) => setButtonSize(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      >
                        <option value="small">Small</option>
                        <option value="medium">Medium</option>
                        <option value="large">Large</option>
                      </select>
                      <div className="text-xs text-slate-500 mt-2">Можно переопределять размер у конкретной кнопки через on-canvas поповер.</div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="text-sm font-semibold text-slate-900">Конструктор размеров</div>
                      <div className="text-xs text-slate-500 mt-1">Padding (px): по бокам и сверху/снизу.</div>

                      <div className="mt-3 grid grid-cols-3 gap-3 text-xs text-slate-500">
                        <div></div>
                        <div>X</div>
                        <div>Y</div>
                      </div>

                      <div className="mt-2 space-y-3">
                        <div className="grid grid-cols-3 gap-3 items-center">
                          <div className="text-sm font-medium text-slate-700">Small</div>
                          <input
                            type="number"
                            min={0}
                            max={96}
                            value={buttonTierSmPadX}
                            onChange={(e) => setButtonTierSmPadX(parseInt(e.target.value || '0', 10))}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                          />
                          <input
                            type="number"
                            min={0}
                            max={64}
                            value={buttonTierSmPadY}
                            onChange={(e) => setButtonTierSmPadY(parseInt(e.target.value || '0', 10))}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-3 items-center">
                          <div className="text-sm font-medium text-slate-700">Medium</div>
                          <input
                            type="number"
                            min={0}
                            max={96}
                            value={buttonTierMdPadX}
                            onChange={(e) => setButtonTierMdPadX(parseInt(e.target.value || '0', 10))}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                          />
                          <input
                            type="number"
                            min={0}
                            max={64}
                            value={buttonTierMdPadY}
                            onChange={(e) => setButtonTierMdPadY(parseInt(e.target.value || '0', 10))}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-3 items-center">
                          <div className="text-sm font-medium text-slate-700">Large</div>
                          <input
                            type="number"
                            min={0}
                            max={96}
                            value={buttonTierLgPadX}
                            onChange={(e) => setButtonTierLgPadX(parseInt(e.target.value || '0', 10))}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                          />
                          <input
                            type="number"
                            min={0}
                            max={64}
                            value={buttonTierLgPadY}
                            onChange={(e) => setButtonTierLgPadY(parseInt(e.target.value || '0', 10))}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>
                    </div>

                    <details className="rounded-2xl border border-slate-200 bg-white p-4">
                      <summary className="cursor-pointer select-none">
                        <div className="text-sm font-semibold text-slate-900">Роли кнопок (Style Slots)</div>
                        <div className="text-xs text-slate-500 mt-1">Опционально: точечные CSS-оверрайды для ролей кнопок.</div>
                      </summary>

                      <div className="mt-3">
                        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                          <div className="text-xs font-semibold text-slate-700">Мануал + примеры</div>
                          <div className="mt-1 text-xs text-slate-600 space-y-1">
                            <div>• Пустые поля = наследовать токены/стили (ничего не ломаем).</div>
                            <div>
                              • «Фон/Текст/Граница» — любой CSS‑цвет: <span className="font-mono">#FFFFFF</span>, <span className="font-mono">rgb(...)</span>, <span className="font-mono">transparent</span>, <span className="font-mono">var(--button-color)</span>.
                            </div>
                            <div>• «Радиус (px)» — число в пикселях. Оставьте пустым, чтобы использовать «Радиус» из настроек кнопки выше.</div>
                            <div className="pt-1">
                              Примеры: фон <span className="font-mono">var(--button-color)</span>, граница <span className="font-mono">var(--button-color)</span>, текст <span className="font-mono">#fff</span>.
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-3">
                          {STYLE_SLOT_BUTTON_ROLES.map((roleId) => {
                            const role = (styleSlotRoles as any)?.[roleId] || {}
                            const b = (role as any)?.button || {}
                            return (
                              <div key={roleId} className="rounded-xl border border-slate-200 bg-slate-50/40 p-4">
                                <div className="text-sm font-semibold text-slate-800">{STYLE_SLOT_ROLE_LABELS[roleId]}</div>
                                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                                  <label className="text-sm text-slate-700">
                                    Фон (CSS)
                                    <input
                                      type="text"
                                      value={String((b as any)?.bgColor || '')}
                                      onChange={(e) => setStyleSlotRoleField(roleId, 'button', 'bgColor', e.target.value)}
                                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                      placeholder="Напр. var(--button-color) или #2C5F2D"
                                    />
                                  </label>
                                  <label className="text-sm text-slate-700">
                                    Текст (CSS)
                                    <input
                                      type="text"
                                      value={String((b as any)?.textColor || '')}
                                      onChange={(e) => setStyleSlotRoleField(roleId, 'button', 'textColor', e.target.value)}
                                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                      placeholder="Напр. var(--button-text-color) или #FFFFFF"
                                    />
                                  </label>
                                  <label className="text-sm text-slate-700">
                                    Граница (CSS)
                                    <input
                                      type="text"
                                      value={String((b as any)?.borderColor || '')}
                                      onChange={(e) => setStyleSlotRoleField(roleId, 'button', 'borderColor', e.target.value)}
                                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                      placeholder="Напр. var(--button-color)"
                                    />
                                  </label>
                                  <label className="text-sm text-slate-700">
                                    Радиус (px)
                                    <input
                                      type="number"
                                      min={0}
                                      max={64}
                                      step={1}
                                      value={String((b as any)?.radius ?? '')}
                                      onChange={(e) => setStyleSlotRoleField(roleId, 'button', 'radius', e.target.value)}
                                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                      placeholder=""
                                    />
                                  </label>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </details>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="text-sm font-semibold text-slate-900">Эффекты</div>

                      <label className="mt-3 flex items-start gap-3">
                        <input
                          type="checkbox"
                          className="mt-1"
                          checked={String(buttonAnimation || '').trim() === 'nb-glint'}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setButtonAnimation('nb-glint')
                            } else {
                              setButtonAnimation(lastNonGlintButtonAnimationRef.current || '')
                            }
                          }}
                        />
                        <div>
                          <div className="text-sm font-medium text-slate-800">Спокойный блик (в фоне)</div>
                          <div className="text-xs text-slate-500 mt-0.5">Идёт постоянно, hover не нужен.</div>
                        </div>
                      </label>

                      {String(buttonAnimation || '').trim() === 'nb-glint' ? (
                        <div className="mt-3 grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-sm text-slate-600 mb-1.5">Цвет блика</label>
                            <input
                              type="color"
                              value={buttonGlintColor}
                              onChange={(e) => setButtonGlintColor(e.target.value)}
                              className="h-10 w-full"
                            />
                          </div>
                          <div>
                            <label className="block text-sm text-slate-600 mb-1.5">
                              Длительность: {Math.round(Number(buttonGlintDurationMs) || 0)}ms
                            </label>
                            <input
                              type="range"
                              min={200}
                              max={3000}
                              step={50}
                              value={buttonGlintDurationMs}
                              onChange={(e) => setButtonGlintDurationMs(parseInt(e.target.value))}
                              className="w-full accent-emerald-500"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="mt-3">
                          <label className="block text-sm text-slate-700 mb-1.5">Анимация при наведении</label>
                          <select
                            value={String(buttonAnimation || '').trim() === 'none' ? '' : String(buttonAnimation || '').trim()}
                            onChange={(e) => setButtonAnimation(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                          >
                            <option value="">Без анимации</option>
                            <option value="hvr-grow">Увеличение</option>
                            <option value="hvr-shrink">Уменьшение</option>
                            <option value="hvr-pulse">Пульсация</option>
                            <option value="hvr-bounce-in">Прыжок</option>
                            <option value="hvr-float">Плавание</option>
                          </select>
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <label className="block text-sm text-slate-700 mb-1.5">Масштаб на мобилке</label>
                      <div className="text-xs text-slate-500 mb-2">{mobileButtonScalePct}%</div>
                      <input
                        type="range"
                        min={60}
                        max={120}
                        value={mobileButtonScalePct}
                        onChange={(e) => setMobileButtonScalePct(parseInt(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="lg:sticky lg:top-4 self-start order-first lg:order-none">
                    <div
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                      style={{
                        ...(previewCssVars as any),
                        '--button-glint-color': String(buttonGlintColor || '#FFFFFF'),
                        '--button-glint-duration': `${Math.max(200, Math.min(3000, Math.round(Number(buttonGlintDurationMs) || 900)))}ms`,
                        '--nb-cta-padding-x-sm': `${Number(buttonTierSmPadX) || 0}px`,
                        '--nb-cta-padding-y-sm': `${Number(buttonTierSmPadY) || 0}px`,
                        '--nb-cta-padding-x-md': `${Number(buttonTierMdPadX) || 0}px`,
                        '--nb-cta-padding-y-md': `${Number(buttonTierMdPadY) || 0}px`,
                        '--nb-cta-padding-x-lg': `${Number(buttonTierLgPadX) || 0}px`,
                        '--nb-cta-padding-y-lg': `${Number(buttonTierLgPadY) || 0}px`,
                      } as any}
                      data-button-animation={String(buttonAnimation || '').trim() === 'none' ? undefined : (String(buttonAnimation || '').trim() || undefined)}
                    >
                      <div className="text-xs text-slate-500">Превью обновляется сразу. Для nb-glint hover не нужен.</div>
                      <div className="mt-4 flex flex-col gap-3">
                        <div className="flex flex-wrap gap-3 items-center justify-center">
                          <a
                            href="#"
                            className="global-button nb-cta inline-flex items-center justify-center"
                            style={{
                              '--nb-cta-padding-x': 'var(--nb-cta-padding-x-sm)',
                              '--nb-cta-padding-y': 'var(--nb-cta-padding-y-sm)',
                              '--nb-cta-font-size': 'var(--nb-cta-font-size-sm)',
                            } as any}
                          >
                            Small
                          </a>
                          <a
                            href="#"
                            className="global-button nb-cta inline-flex items-center justify-center"
                            style={{
                              '--nb-cta-padding-x': 'var(--nb-cta-padding-x-md)',
                              '--nb-cta-padding-y': 'var(--nb-cta-padding-y-md)',
                              '--nb-cta-font-size': 'var(--nb-cta-font-size-md)',
                            } as any}
                          >
                            Medium
                          </a>
                          <a
                            href="#"
                            className="global-button nb-cta inline-flex items-center justify-center"
                            style={{
                              '--nb-cta-padding-x': 'var(--nb-cta-padding-x-lg)',
                              '--nb-cta-padding-y': 'var(--nb-cta-padding-y-lg)',
                              '--nb-cta-font-size': 'var(--nb-cta-font-size-lg)',
                            } as any}
                          >
                            Large
                          </a>
                        </div>
                        <div className="flex justify-center">
                          <a
                            href="#"
                            className="global-button global-button--secondary nb-cta inline-flex items-center justify-center"
                            style={{
                              '--nb-cta-padding-x': 'var(--nb-cta-padding-x-md)',
                              '--nb-cta-padding-y': 'var(--nb-cta-padding-y-md)',
                              '--nb-cta-font-size': 'var(--nb-cta-font-size-md)',
                            } as any}
                          >
                            Secondary
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Карточки */}
            {activeTab === 'cards' && (
              <div className="space-y-6">
                {/* Фон сайта (публичный рендер/экспорт) */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">Фон сайта</div>
                      <div className="text-xs text-slate-500 mt-1">
                        Применяется к предпросмотру/экспорту. Фон редактора не меняется.
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-slate-600 mb-1.5">Режим</label>
                      <select
                        value={siteBgMode}
                        onChange={(e) => setSiteBgMode(e.target.value as any)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      >
                        <option value="legacy">Как сейчас (по умолчанию)</option>
                        <option value="white">Белый</option>
                        <option value="custom">Свой цвет</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm text-slate-600 mb-1.5">Цвет</label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={siteBgColor}
                          onChange={(e) => setSiteBgColor(e.target.value)}
                          disabled={siteBgMode !== 'custom'}
                          className="w-12 h-10 rounded border border-slate-300 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={siteBgColor}
                          onChange={(e) => setSiteBgColor(e.target.value)}
                          disabled={siteBgMode !== 'custom'}
                          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                        />
                      </div>
                      {siteBgMode !== 'custom' ? (
                        <div className="text-xs text-slate-500 mt-1">Цвет доступен только в режиме «Свой цвет».</div>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Пресеты карточек */}
                <div>
                  <h4 className="text-sm font-semibold text-slate-700 mb-3">Быстрые пресеты</h4>
                  <div className="flex flex-wrap gap-2">
                    {CARD_STYLE_PRESETS.map(c => (
                      <button
                        key={c.id}
                        className="px-4 py-2 rounded-lg border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50 transition text-sm flex items-center gap-2"
                        onClick={() => {
                          setCardBgMode('custom')
                          setCardColor(c.cardColor)
                          setCardOpacity(c.cardOpacity)
                          setSurfaceRadius(c.borderRadius)
                          setBorderWidthPx(c.borderWidthPx)
                          setShadowStrengthPct(Math.round(c.shadowStrength * 100))
                          toast.success(`Стиль «${c.name}»`)
                        }}
                      >
                        <span 
                          className="w-6 h-6 rounded border border-slate-300"
                          style={{ 
                            backgroundColor: hexToRgba(c.cardColor, c.cardOpacity),
                            boxShadow: c.shadowStrength > 0 ? '0 2px 4px rgba(0,0,0,0.1)' : 'none'
                          }}
                        />
                        <span className="text-slate-700">{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  {/* Цвет и прозрачность */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-slate-900">Цвет и прозрачность</h4>

                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <div className="text-sm font-semibold text-slate-900">Фон плашек: режим</div>
                          <div className="text-xs text-slate-500 mt-1">
                            «Стекло» добавляет размытие фона (backdrop‑filter) для .nb-card/.nb-surface.
                          </div>
                        </div>
                        <label className="inline-flex items-center gap-2 text-sm">
                          <select
                            value={cardBgMode}
                            onChange={(e) => {
                              const nextMode = e.target.value as any
                              setCardBgMode(nextMode)
                              if (nextMode === 'glass') setCardOpacity((prev) => (prev > 70 ? 70 : prev))
                            }}
                            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="custom">Цвет + прозрачность</option>
                            <option value="auto">Авто от текста</option>
                            <option value="glass">Стекло (blur)</option>
                          </select>
                        </label>
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm text-slate-600 mb-1.5">Цвет карточек</label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={cardColor}
                          onChange={(e) => setCardColor(e.target.value)}
                          disabled={cardBgMode === 'auto'}
                          className="w-12 h-10 rounded border border-slate-300 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={cardColor}
                          onChange={(e) => setCardColor(e.target.value)}
                          disabled={cardBgMode === 'auto'}
                          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                        />
                      </div>
                      {cardBgMode === 'auto' ? (
                        <div className="text-xs text-slate-500 mt-1">В авто-режиме цвет игнорируется.</div>
                      ) : cardBgMode === 'glass' ? (
                        <div className="text-xs text-slate-500 mt-1">Эффект заметен на фото/видео/градиенте под секцией.</div>
                      ) : null}
                    </div>

                    <div>
                      <label className="block text-sm text-slate-600 mb-1.5">
                        Прозрачность: {cardOpacity}%
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={cardOpacity}
                        onChange={(e) => setCardOpacity(parseInt(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Форма */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-slate-900">Форма</h4>
                    
                    <div>
                      <label className="block text-sm text-slate-600 mb-1.5">Скругление</label>
                      <select
                        value={surfaceRadius}
                        onChange={(e) => setSurfaceRadius(e.target.value as any)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      >
                        <option value="none">Без скругления</option>
                        <option value="small">Небольшое</option>
                        <option value="medium">Среднее</option>
                        <option value="large">Большое</option>
                        <option value="full">Круглое</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm text-slate-600 mb-1.5">Скругление медиа</label>
                      <select
                        value={mediaRadius}
                        onChange={(e) => setMediaRadius(e.target.value as any)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      >
                        <option value="">Как у карточек</option>
                        <option value="none">Без скругления</option>
                        <option value="small">Небольшое</option>
                        <option value="medium">Среднее</option>
                        <option value="large">Большое</option>
                        <option value="full">Круглое</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm text-slate-600 mb-1.5">
                        Толщина бордюра: {borderWidthPx}px
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={6}
                        value={borderWidthPx}
                        onChange={(e) => setBorderWidthPx(parseInt(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-slate-600 mb-1.5">
                        Сила тени: {shadowStrengthPct}%
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={200}
                        step={5}
                        value={shadowStrengthPct}
                        onChange={(e) => setShadowStrengthPct(parseInt(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-slate-600 mb-1.5">
                        Прозрачность тени: {shadowAlphaPct}%
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={200}
                        step={5}
                        value={shadowAlphaPct}
                        onChange={(e) => setShadowAlphaPct(parseInt(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                      <div className="text-xs text-slate-500 mt-1">100% — базовая прозрачность, 0% — без тени, выше 100% — усиление.</div>
                    </div>

                    <div>
                      <label className="block text-sm text-slate-600 mb-1.5">Цвет тени</label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={shadowColor}
                          onChange={(e) => setShadowColor(e.target.value)}
                          className="w-12 h-10 rounded border border-slate-300 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={shadowColor}
                          onChange={(e) => setShadowColor(e.target.value)}
                          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Мобильный масштаб */}
                <div>
                  <label className="block text-sm text-slate-600 mb-1.5">
                    Масштаб на мобилке: {mobileCardScalePct}%
                  </label>
                  <input
                    type="range"
                    min={60}
                    max={120}
                    value={mobileCardScalePct}
                    onChange={(e) => setMobileCardScalePct(parseInt(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                </div>

                {/* Превью карточек */}
                <div className="bg-slate-100 rounded-xl p-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div
                      className="p-4 border"
                      style={{ 
                        borderRadius: previewStyles.r,
                        borderWidth: previewStyles.bw,
                        borderColor: '#e2e8f0',
                        boxShadow: previewStyles.shadow,
                        backgroundColor: previewStyles.cardBg
                      }}
                    >
                      <div className="text-xs text-slate-500">01</div>
                      <div className="font-semibold text-slate-900 mt-1">Карточка</div>
                      <div className="text-sm text-slate-600 mt-1">Описание внутри</div>
                    </div>
                    <div
                      className="p-4 border overflow-hidden flex items-center justify-center"
                      style={{ 
                        borderRadius: previewStyles.r,
                        borderWidth: previewStyles.bw,
                        borderColor: '#e2e8f0',
                        boxShadow: previewStyles.shadow,
                        backgroundColor: '#f1f5f9'
                      }}
                    >
                      <NbIcon icon="image" className="text-slate-400" size={40} />
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Footer */}
          <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex justify-between items-center">
            <p className="text-xs text-slate-500">
              <NbIcon icon="info" className="inline-block mr-1" size={14} />
              Изменения применятся ко всем блокам
            </p>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-5 py-2.5 text-slate-600 hover:text-slate-900 transition font-medium"
              >
                Отмена
              </button>
              <button
                onClick={handleSave}
                className="px-6 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-medium flex items-center gap-2"
              >
                <NbIcon icon="check" size={18} />
                Сохранить
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
