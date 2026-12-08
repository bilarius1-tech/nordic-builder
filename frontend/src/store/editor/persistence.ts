import type { Project } from '@/types'
import { ensureUniqueSlug, sanitizeSlugPath, slugFromTitle } from '@/utils/slug'
import { sanitizeProjectForSerialization } from '@/utils/projectSerialization'
import { DEFAULT_TOKENS } from '@/utils/designTokens'

// Константа для ключа localStorage
export const STORAGE_KEY = 'nordic-project'
const MIGRATION_BACKUP_KEY = 'nb:migration-backup'

// v4: миграция иконок (text-rich-02)
// v5: project-level forms (popup-lead-form -> settings.forms + overlay.data.formId)
// v6: drop legacy globalDesign (designMode/typography/buttons/components/spacing) -> tokens-only
export const MIGRATION_VERSION = 6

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

function normalizeTypographyRoleSizes(raw: unknown): Partial<Record<string, number>> {
  const src: any = isPlainObject(raw) ? raw : {}
  const out: Record<string, number> = {}

  const roleIds: string[] = ['h0', 'h1', 'h2', 'h3', 'h4', 'body', 'caption']
  for (const id of roleIds) {
    const v = normalizeFiniteNumber(src[id], NaN)
    if (!Number.isFinite(v)) continue
    out[id] = Math.round(Math.max(8, Math.min(200, v)))
  }

  return out
}

function normalizeGlobalDesignTokensForStorage(rawTokens: any): any {
  const src: any = isPlainObject(rawTokens) ? rawTokens : {}

  const colorsIn: any = isPlainObject(src.colors) ? src.colors : {}
  const typographyIn: any = isPlainObject(src.typography) ? src.typography : {}
  const spacingIn: any = isPlainObject(src.spacing) ? src.spacing : {}
  const radiiIn: any = isPlainObject(src.radii) ? src.radii : {}
  const componentsIn: any = isPlainObject(src.components) ? src.components : {}
  const buttonIn: any = isPlainObject(componentsIn.button) ? componentsIn.button : {}

  return {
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
      mobileBaseSize: normalizeFiniteNumber((typographyIn as any).mobileBaseSize, (DEFAULT_TOKENS.typography as any).mobileBaseSize),
      mobileScale: normalizeFiniteNumber((typographyIn as any).mobileScale, (DEFAULT_TOKENS.typography as any).mobileScale),
      lineHeight: normalizeFiniteNumber(typographyIn.lineHeight, DEFAULT_TOKENS.typography.lineHeight),
      letterSpacing: normalizeNonEmptyString(typographyIn.letterSpacing, DEFAULT_TOKENS.typography.letterSpacing),
      roleSizesPx: normalizeTypographyRoleSizes((typographyIn as any).roleSizesPx),
      roleSizesMobilePx: normalizeTypographyRoleSizes((typographyIn as any).roleSizesMobilePx),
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
}

function repairGlobalDesignTokensInPlace(project: any): boolean {
  if (!project || typeof project !== 'object') return false
  const gd = project.globalDesign
  if (!gd || typeof gd !== 'object') return false

  const rawTokens = (gd as any).tokens
  const normalized = normalizeGlobalDesignTokensForStorage(rawTokens)

  let changed = false
  try {
    changed = JSON.stringify(rawTokens ?? null) !== JSON.stringify(normalized)
  } catch {
    changed = true
  }

  if (changed) {
    (gd as any).tokens = normalized
  }

  return changed
}

function parseSizeToPx(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const raw = String(value ?? '').trim()
  if (!raw) return fallback

  const match = raw.match(/^(-?\d+(?:\.\d+)?)(px|rem|em)?$/i)
  if (!match) return fallback

  const num = Number(match[1])
  if (!Number.isFinite(num)) return fallback

  const unit = String(match[2] || 'px').toLowerCase()
  if (unit === 'rem' || unit === 'em') return num * 16
  return num
}

function migrateGlobalDesignToTokensOnly(project: any): any {
  const p = project && typeof project === 'object' ? project : {}
  const gdRaw = p.globalDesign && typeof p.globalDesign === 'object' ? p.globalDesign : {}

  const nextTokens: any = {
    ...DEFAULT_TOKENS,
    ...(gdRaw.tokens && typeof gdRaw.tokens === 'object' ? gdRaw.tokens : {}),
  }
  nextTokens.colors = { ...DEFAULT_TOKENS.colors, ...(nextTokens.colors || {}) }
  nextTokens.typography = { ...DEFAULT_TOKENS.typography, ...(nextTokens.typography || {}) }
  nextTokens.spacing = { ...DEFAULT_TOKENS.spacing, ...(nextTokens.spacing || {}) }
  nextTokens.radii = { ...DEFAULT_TOKENS.radii, ...(nextTokens.radii || {}) }
  nextTokens.components = {
    ...(nextTokens.components || {}),
    button: {
      ...DEFAULT_TOKENS.components?.button,
      ...(nextTokens.components?.button || {}),
    },
  }

  const legacyTypography = gdRaw.typography && typeof gdRaw.typography === 'object' ? gdRaw.typography : null
  const legacyButtons = gdRaw.buttons && typeof gdRaw.buttons === 'object' ? gdRaw.buttons : null
  const legacyComponents = gdRaw.components && typeof gdRaw.components === 'object' ? gdRaw.components : null
  const legacySpacing = gdRaw.spacing && typeof gdRaw.spacing === 'object' ? gdRaw.spacing : null
  const legacySite = gdRaw.site && typeof gdRaw.site === 'object' ? gdRaw.site : null

  if (legacyTypography) {
    if (legacyTypography.headingFont) nextTokens.typography.fontHeading = String(legacyTypography.headingFont)
    if (legacyTypography.subheadingFont) nextTokens.typography.fontBase = String(legacyTypography.subheadingFont)
    if (typeof legacyTypography.headingWeight === 'number') nextTokens.typography.weightHeading = legacyTypography.headingWeight
    if (typeof legacyTypography.subheadingWeight === 'number') nextTokens.typography.weightBase = legacyTypography.subheadingWeight
    if (typeof legacyTypography.textLineHeight === 'number') nextTokens.typography.lineHeight = legacyTypography.textLineHeight
  }

  if (legacyButtons) {
    if (legacyButtons.primaryColor) nextTokens.colors.primary = String(legacyButtons.primaryColor)
    if (legacyButtons.primaryHoverColor) nextTokens.colors.accent = String(legacyButtons.primaryHoverColor)
    if (legacyButtons.borderRadius) {
      const map: Record<string, string> = { none: 'sm', small: 'sm', medium: 'md', large: 'lg', full: 'full' }
      const preset = String(legacyButtons.borderRadius)
      const tokenKey = map[preset] || 'md'
      nextTokens.components = nextTokens.components || {}
      nextTokens.components.button = nextTokens.components.button || {}
      nextTokens.components.button.radius = tokenKey
    }
  }

  if (legacyComponents) {
    if (legacyComponents.cardColor) nextTokens.colors.surface = String(legacyComponents.cardColor)
    if (legacyComponents.borderRadius) {
      const map: Record<string, number> = { none: 0, small: 8, medium: 12, large: 16, full: 999 }
      const mapped = map[String(legacyComponents.borderRadius)]
      if (typeof mapped === 'number') nextTokens.radii.lg = mapped
    }
  }

  if (legacySpacing) {
    if (legacySpacing.sectionPadding) {
      nextTokens.spacing.section = Math.round(parseSizeToPx(legacySpacing.sectionPadding, nextTokens.spacing.section))
    }
    if (legacySpacing.blockGap) {
      nextTokens.spacing.md = Math.round(parseSizeToPx(legacySpacing.blockGap, nextTokens.spacing.md))
    }
  }

  if (legacySite) {
    // Если раньше фон сайта был кастомным — перенесём в tokens.background.
    const mode = String(legacySite.backgroundMode || 'legacy')
    const color = String(legacySite.backgroundColor || '').trim()
    if (mode === 'custom' && color) nextTokens.colors.background = color
  }

  const nextGd: any = {
    version: typeof gdRaw.version === 'number' ? gdRaw.version : 1,
    tokens: nextTokens,
    fonts: Array.isArray(gdRaw.fonts) ? gdRaw.fonts : [],
    site: gdRaw.site && typeof gdRaw.site === 'object' ? gdRaw.site : undefined,
    effects: gdRaw.effects && typeof gdRaw.effects === 'object' ? gdRaw.effects : undefined,
  }

  // Полное удаление legacy-полей.
  delete nextGd.designMode
  delete nextGd.theme
  delete nextGd.typography
  delete nextGd.buttons
  delete nextGd.components
  delete nextGd.spacing

  return { ...p, globalDesign: nextGd }
}

function nbRandomId(prefix = ''): string {
  try {
    // Use crypto when available
    const g: any = globalThis as any
    const c = g?.crypto
    if (c?.getRandomValues) {
      const arr = new Uint8Array(10)
      c.getRandomValues(arr)
      const hex = Array.from(arr)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
      return `${prefix}${hex}`
    }
  } catch {
    // ignore
  }
  return `${prefix}${Math.random().toString(16).slice(2)}${Date.now().toString(16)}`
}

function migratePopupLeadFormsToProjectForms(project: any): any {
  const p = project && typeof project === 'object' ? project : {}
  if (!p.settings || typeof p.settings !== 'object') p.settings = {}

  const settings: any = p.settings
  const overlays = Array.isArray(settings.overlays) ? settings.overlays : []
  const existingForms = Array.isArray(settings.forms) ? settings.forms : []

  const formsById = new Map<string, any>()
  for (const f of existingForms) {
    const id = String(f?.id || '').trim()
    if (id) formsById.set(id, f)
  }

  let changed = false
  const nextOverlays = overlays.map((ov: any) => {
    if (!ov || String(ov.type || '') !== 'popup-lead-form') return ov
    const data = ov.data && typeof ov.data === 'object' ? { ...ov.data } : {}

    const formId = String(data.formId || '').trim()
    if (formId && formsById.has(formId)) return { ...ov, data }

    // Create a new project form derived from legacy overlay settings.
    const newFormId = nbRandomId('form_')
    const legacyFormKey = String(data.formKey || '').trim()
    const formKey = legacyFormKey || `lf_${nbRandomId('')}`

    const title = String(data.title || '').trim() || 'Форма заявки'
    const fields = [
      {
        id: nbRandomId('fld_'),
        type: 'text',
        name: 'name',
        label: String(data.nameLabel || 'Имя'),
        required: false,
        placeholder: '',
      },
      {
        id: nbRandomId('fld_'),
        type: 'phone',
        name: 'phone',
        label: String(data.phoneLabel || 'Телефон'),
        required: false,
        placeholder: '',
      },
      {
        id: nbRandomId('fld_'),
        type: 'textarea',
        name: 'message',
        label: String(data.messageLabel || 'Комментарий'),
        required: false,
        placeholder: '',
      },
    ]

    existingForms.push({ id: newFormId, title, formKey, fields })
    formsById.set(newFormId, existingForms[existingForms.length - 1])
    data.formId = newFormId
    changed = true
    return { ...ov, data }
  })

  if (!changed) return p
  settings.overlays = nextOverlays
  settings.forms = existingForms
  return { ...p, settings }
}

function migrateTextRich02Icons(data: any): any {
  const d = data && typeof data === 'object' ? { ...data } : {}
  if (!Array.isArray(d.cards)) return d

  const fallbackColor = '#2C5F2D'

  const normalizeStyle = (s: string) => {
    const v = String(s || '').trim()
    if (!v) return 'fas'
    if (v === 'fa-solid') return 'fas'
    if (v === 'fa-regular') return 'far'
    if (v === 'fa-brands') return 'fab'
    return v
  }

  d.cards = d.cards.map((card: any) => {
    const c = card && typeof card === 'object' ? { ...card } : {}
    const icon = c.icon

    if (typeof icon === 'string') {
      const raw = icon.trim()
      if (!raw) return { ...c, icon: { icon: '', style: 'fas', color: fallbackColor } }
      const parts = raw.split(/\s+/).filter(Boolean)
      const iconClass = parts.find((p) => p.startsWith('fa-')) || raw
      const styleRaw = parts.find(
        (p) => p === 'fas' || p === 'far' || p === 'fab' || p === 'fa-solid' || p === 'fa-regular' || p === 'fa-brands'
      )
      const style = normalizeStyle(styleRaw || 'fas')
      return { ...c, icon: { icon: iconClass, style, color: fallbackColor } }
    }

    if (icon && typeof icon === 'object') {
      const obj: any = icon
      const next = {
        icon: String(obj.icon || '').trim(),
        style: normalizeStyle(String(obj.style || 'fas')),
        color: String(obj.color || fallbackColor).trim() || fallbackColor,
      }
      return { ...c, icon: next }
    }

    return c
  })

  return d
}

export function saveToLocalStorage(project: Project) {
  try {
    const clean = sanitizeProjectForSerialization(project)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean))
  } catch (e) {
    console.error('Failed to save to localStorage:', e)
  }
}

export function normalizePages(project: any): any {
  if (!project?.pages || !Array.isArray(project.pages)) return project
  const pages = project.pages
  const slugs = pages.map((p: any) => p?.slug).filter(Boolean)
  const normalizeBlockBinding = (block: any) => {
    const next = block && typeof block === 'object' ? { ...block } : block
    if (!next || typeof next !== 'object') return next
    next.contentMode = next.contentMode === 'binding' ? 'binding' : 'manual'
    if (next.contentMode !== 'binding') {
      delete next.binding
    } else if (!next.binding || typeof next.binding !== 'object') {
      next.binding = {
        source: 'instant',
        entityType: 'news',
        query: { limit: 6, sort: 'date_desc' },
        emptyState: 'fallbackToManual',
        cache: { ttlSeconds: 60, staleWhileRevalidate: true },
      }
    }
    delete next.resolvedData
    return next
  }

  const normalized = pages.map((p: any, idx: number) => {
    const isHome = idx === 0
    const name = String(p?.name || (isHome ? 'Главная' : 'Страница')).trim() || (isHome ? 'Главная' : 'Страница')
    const rawSlug = isHome ? 'index' : p?.slug || slugFromTitle(name, { allowSlashes: true })
    const sanitized = isHome ? 'index' : sanitizeSlugPath(rawSlug, { allowSlashes: true })
    const unique = isHome ? 'index' : ensureUniqueSlug(sanitized || 'page', slugs, p?.slug)

    return {
      ...p,
      name,
      slug: unique,
      published: p?.published !== false,
      adaptive: p?.adaptive !== false,
      seo: {
        ...(p?.seo || {}),
      },
      html: {
        ...(p?.html || {}),
      },
      blocks: Array.isArray(p?.blocks) ? p.blocks.map(normalizeBlockBinding) : [],
    }
  })
  return { ...project, pages: normalized }
}

// Загрузка из localStorage
export function loadFromLocalStorage(): Project | null {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    if (!data) {
      console.log('📦 localStorage пуст - будет создан новый проект')
      return null
    }

    const project = JSON.parse(data)
    console.log('📦 Загружен проект из localStorage:', project.projectName)

    const currentVersion = project._migrationVersion || 0

    if (currentVersion < MIGRATION_VERSION) {
      console.warn(`🔄 Миграция данных v${currentVersion} → v${MIGRATION_VERSION}`)

      // Safety net: сохраняем исходный JSON до миграции (разово).
      // IndexedDB здесь не используем (sync init). Импортируем в snapshots DB уже в UI-слое.
      try {
        const payload = {
          createdAt: Date.now(),
          from: currentVersion,
          to: MIGRATION_VERSION,
          projectJson: data,
          note: 'auto-backup before migration',
        }

        const raw = localStorage.getItem(MIGRATION_BACKUP_KEY)
        let list: any[] = []
        if (raw) {
          try {
            const parsed = JSON.parse(raw)
            if (Array.isArray(parsed)) list = parsed
            else if (parsed && typeof parsed === 'object') list = [parsed]
          } catch {
            list = []
          }
        }

        const already = list.some(
          (x) =>
            x &&
            typeof x === 'object' &&
            x.from === payload.from &&
            x.to === payload.to &&
            typeof x.projectJson === 'string' &&
            x.projectJson === payload.projectJson
        )

        if (!already) {
          // Держим небольшой буфер, чтобы не раздувать localStorage.
          const MAX_BACKUPS = 5
          const next = [...list, payload].slice(-MAX_BACKUPS)
          localStorage.setItem(MIGRATION_BACKUP_KEY, JSON.stringify(next))
        }
      } catch {
        // ignore
      }

      if (project.pages) {
        project.pages = project.pages.map((page: any) => ({
          ...page,
          blocks: page.blocks.map((block: any) => {
            const isElementBased = !!(block as any).elements || !!(block.data && block.data.elements)

            let layout = block.layout
            if (!layout) {
              layout = {
                contentWidth: 1140,
                contentWidthUnit: 'px',
                padding: [80, 20, 80, 20],
                minHeight: undefined,
                background: { type: 'color', color: '#ffffff' },
              }
            } else {
              const { paddingTop, paddingRight, paddingBottom, paddingLeft, heightUnit: _heightUnit, ...rest } = layout
              layout = {
                ...rest,
                contentWidth: layout.contentWidth || 1140,
                contentWidthUnit: layout.contentWidthUnit || 'px',
                padding: layout.padding || [paddingTop || 80, paddingRight || 20, paddingBottom || 80, paddingLeft || 20],
                background: layout.background || { type: 'color', color: '#ffffff' },
              }
            }

            let data =
              isElementBased
                ? block.data
                : (() => {
                    const clean = { ...block.data }
                    delete clean.backgroundColor
                    delete clean.minHeight
                    delete clean.designOverrides
                    return clean
                  })()

            if (!isElementBased && block.type === 'text-rich-02') {
              data = migrateTextRich02Icons(data)
            }

            return {
              ...block,
              data,
              layout,
              designOverrides: block.designOverrides || {},
            }
          }),
        }))

        // v5: migrate legacy popup-lead-form overlays into project-level forms
        try {
          const next = migratePopupLeadFormsToProjectForms(project)
          ;(project as any).settings = (next as any).settings
        } catch {
          // ignore
        }

        // v6: globalDesign tokens-only
        try {
          const next = migrateGlobalDesignToTokensOnly(project)
          ;(project as any).globalDesign = (next as any).globalDesign
        } catch {
          // ignore
        }

        project._migrationVersion = MIGRATION_VERSION
        saveToLocalStorage(project)
        console.log('✅ Миграция завершена (element-based корректно сохранены)')
      }
    } else {
      console.log(`✅ Проект актуален (версия ${currentVersion})`)
    }

    // Self-heal: даже если миграция не запускалась, токены могли сохраниться частично/с пустыми строками.
    // Заполним дефолтами и сохраним, чтобы убрать предупреждение и стабилизировать применение шрифтов/цветов.
    try {
      if (repairGlobalDesignTokensInPlace(project)) {
        saveToLocalStorage(project)
      }
    } catch {
      // ignore
    }

    return project
  } catch (e) {
    console.error('❌ Failed to load from localStorage:', e)
    return null
  }
}

export const initialProject = loadFromLocalStorage()
export const normalizedInitialProject = initialProject ? normalizePages(initialProject) : initialProject
