import type { NbNodeOrList } from '../nodes/types'

// 🔥 NEW: Element-based типы
export * from './elements'

export interface Block {
  id: string
  type: string
  version: string
  data: Record<string, any>
  integrationMeta?: Record<string, any>
  contentMode?: 'manual' | 'binding'
  binding?: ContentBinding
  resolvedData?: Record<string, any>
  visible?: boolean // Видимость блока (по умолчанию true)
  visibility?: {
    desktop?: boolean
    mobile?: boolean
  } // Видимость по режимам (back-compat; legacy visible остаётся источником дефолта)
  anchor?: string // HTML id для якорных ссылок
  seo?: {
    title?: string
    description?: string
    noindex?: boolean
    nofollow?: boolean
  }
  savedAsTemplate?: boolean // Сохранен в избранное
  designOverrides?: Record<string, any> // Локальные переопределения дизайна (primaryColor, textColor)
  layout?: {
    contentWidth: number // Ширина содержимого (по умолчанию 1140)
    contentWidthUnit: 'px' | 'vw' | '%' // Единица измерения ширины
    paddingTop: number // Внутренний отступ сверху
    paddingRight: number // Внутренний отступ справа
    paddingBottom: number // Внутренний отступ снизу
    paddingLeft: number // Внутренний отступ слева
    minHeight?: number // Минимальная высота блока (desktop)
    heightUnit?: 'px' | 'vh' | 'auto' // Единица измерения высоты
    // Фон блока
    background?: {
      type: 'color' | 'image' | 'gradient' // Тип фона
      color?: string // Цвет фона
      image?: string // URL изображения
      imageFilter?: 'none' | 'darken' | 'lighten' // Затемнение/осветление
      imageOpacity?: number // Прозрачность изображения (0-100)
      gradient?: {
        angle: number // Угол градиента
        colorStart: string // Начальный цвет
        colorEnd: string // Конечный цвет
        startOpacity: number // Прозрачность начала (0-100)
        endOpacity: number // Прозрачность конца (0-100)
      }
    }
    // Мобильные настройки (опционально)
    mobile?: {
      minHeight?: number
      paddingTop?: number
      paddingBottom?: number
    }
  }
}

export interface Page {
  id: string
  name: string
  slug: string
  blocks: Block[]
  // Публикация страницы (draft=false по умолчанию)
  published?: boolean
  // Флаг адаптивной версии (на будущее)
  adaptive?: boolean
  seo?: {
    title?: string
    description?: string
    keywords?: string[]
    noindex?: boolean
    nofollow?: boolean
  }

  // Пользовательские вставки (на страницу)
  html?: {
    head?: string
    body?: string
  }
}

export interface GlobalDesignTokens {
  colors: {
    primary: string
    secondary: string
    accent: string
    background: string
    surface: string
    text: string
    textMuted: string
    border: string
  }
  typography: {
    fontBase: string
    fontHeading: string
    weightBase?: 300 | 400 | 500 | 600 | 700 | 800 | 900
    weightHeading?: 300 | 400 | 500 | 600 | 700 | 800 | 900
    baseSize: number
    scale: number
    // Optional mobile scale (used by canonical role vars via CSS media queries).
    // If not set, mobile falls back to desktop values.
    mobileBaseSize?: number
    mobileScale?: number
    lineHeight: number
    letterSpacing: string

    // Optional per-role px overrides.
    // If a role is not provided, it is derived from baseSize+scale.
    roleSizesPx?: Partial<Record<TypographyRoleId, number>>
    roleSizesMobilePx?: Partial<Record<TypographyRoleId, number>>
  }
  spacing: {
    xs: number
    sm: number
    md: number
    lg: number
    xl: number
    section: number
  }
  radii: {
    sm: number
    md: number
    lg: number
    xl: number
    full: number
  }
  components?: {
    button?: {
      variant?: string
      radius?: string
    }
    // Настройки карточек/поверхностей/медиа.
    // Важно: это НЕ legacy design system, а минимальные параметры,
    // которые транслируются в совместимые CSS vars (--surface-radius, --nb-border-width, ...).
    card?: {
      // Пресет радиуса, как в UI (none/small/medium/large/full).
      radius?: 'none' | 'small' | 'medium' | 'large' | 'full'
      // Отдельный радиус медиа. Если не задан — используется radius.
      mediaRadius?: 'none' | 'small' | 'medium' | 'large' | 'full'
      // 0..6 (px)
      borderWidthPx?: number
      // 0..2 (0 = none, 1 = default, 2 = stronger)
      shadowStrength?: number
      // 0..2 (множитель альфы тени). Если не задан — используется shadowStrength.
      shadowAlpha?: number
      // Цвет тени (например, #0F172A). Если не задан — дефолтный тёмный.
      shadowColor?: string
      // custom = фиксированный цвет, auto = currentColor + opacity, glass = как custom, но с backdrop blur.
      backgroundMode?: 'custom' | 'auto' | 'glass'
      // Если не задан — используется tokens.colors.surface.
      backgroundColor?: string
      // 0..100
      backgroundOpacityPct?: number
    }
  }
}

export type TypographyRoleId = 'h0' | 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'caption'

export type GlobalDesignFontStyle = 'normal' | 'italic'

export type GlobalDesignFontWeight = 300 | 400 | 500 | 600 | 700 | 800 | 900

export interface GlobalDesignFont {
  id: string
  name: string
  assetRef: string
  weight?: GlobalDesignFontWeight
  style?: GlobalDesignFontStyle
  display?: 'swap' | 'block' | 'fallback' | 'optional'
}

export type StyleSlotRoleId =
  | 'h0'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'heading'
  | 'subheading'
  | 'body'
  | 'caption'
  | 'buttonPrimary'
  | 'buttonSecondary'

export interface StyleSlotTextOverrides {
  fontFamily?: string
  color?: string
  weight?: number
  // em
  letterSpacing?: number
  lineHeight?: number
}

export interface StyleSlotButtonOverrides {
  bgColor?: string
  textColor?: string
  borderColor?: string
  // px
  radius?: number
}

export interface StyleSlotRoleOverrides {
  text?: StyleSlotTextOverrides
  button?: StyleSlotButtonOverrides
}

export interface GlobalDesignStyleSlots {
  roles?: Partial<Record<StyleSlotRoleId, StyleSlotRoleOverrides>>
}

export interface GlobalDesign {
  version?: number
  tokens?: GlobalDesignTokens
  fonts?: GlobalDesignFont[]
  // Style-slots/roles: curated typography/button roles without arbitrary class names.
  styleSlots?: GlobalDesignStyleSlots
  // Настройки внешнего вида страницы целиком (публичный сайт/экспорт).
  // В редакторе фон канваса задаётся отдельно и не должен зависеть от этого.
  site?: {
    // legacy = оставить текущий фон из базовых стилей (без явного переопределения)
    backgroundMode?: 'legacy' | 'white' | 'custom'
    // Используется если backgroundMode === 'custom' (или если задано явно для совместимости)
    backgroundColor?: string

    // Разрешить (opt-in) загрузку онлайн-шрифтов в рантайме (редактор/preview).
    // Не влияет на офлайн-экспорт: экспортные режимы управляются отдельно.
    allowGoogleFontsRuntime?: boolean
  }
  effects?: {
    enableShadows: boolean // Тени для элементов
    enableRoundedCorners: boolean // Скругления углов
    animationSpeed: 'slow' | 'normal' | 'fast' // Скорость анимаций

    // Лёгкие transitions для поверхностей/плашек (бордер/тени/радиусы) внутри блоков.
    // По умолчанию включено (если поле отсутствует).
    enableSurfaceTransitions?: boolean

    // Hover-анимация для глобальных кнопок (.global-button)
    // Пустая строка/undefined = без анимации
    buttonAnimation?:
      | ''
      | 'hvr-grow'
      | 'hvr-shrink'
      | 'hvr-pulse'
      | 'hvr-pulse-grow'
      | 'hvr-bounce-in'
      | 'hvr-float'
      | 'hvr-sink'
      | 'hvr-bob'
      | 'hvr-wobble-horizontal'
      | 'nb-glint'

    // Шрифт текста кнопок (если задан, переопределяет typography.fontBase только для .global-button).
    buttonTextFont?: string

    // Глобальный размер кнопок (для .nb-cta / .btn), без правки блоков.
    // small/medium/large управляет CSS var --button-size-scale.
    buttonSize?: 'small' | 'medium' | 'large'

    // Конструктор размеров кнопок (пресеты small/medium/large).
    // Значения в пикселях и применяются к .nb-cta через CSS vars.
    // paddingX = «ширина» (отступы по бокам), paddingY = «высота» (отступы сверху/снизу).
    buttonSizeTiers?: {
      small?: { paddingX?: number; paddingY?: number }
      medium?: { paddingX?: number; paddingY?: number }
      large?: { paddingX?: number; paddingY?: number }
    }

    // Масштаб UI-элементов на мобилке (в процентах).
    // Управляет CSS vars --mobile-button-scale / --mobile-card-scale.
    mobileButtonScalePct?: number
    mobileCardScalePct?: number

    // Настройки эффекта "спокойный блик" (nb-glint)
    buttonGlintColor?: string
    // Длительность анимации блика (мс).
    buttonGlintDurationMs?: number

    // Появление блоков при прокрутке (для экспорта/предпросмотра без правки блоков)
    revealOnScroll?: boolean
    revealStyle?: 'none' | 'fade' | 'fade-up' | 'from-left' | 'from-right' | 'scale' | 'blur' | 'rotate'
    // Сдвиг (px) для fade-up / from-left / from-right. 0..60
    revealDistancePx?: number
    // Длительность анимации появления (ms). 200..2000
    revealDurationMs?: number
    // Задержка между блоками (ms). 0..300
    revealStaggerMs?: number
    // Кривая easing для появления.
    revealEasing?: string
    // Появление только на десктопе.
    revealDesktopOnly?: boolean
  }
}

export interface Project {
  version: string
  projectName: string
  created: string
  modified: string
  theme?: ProjectTheme
  pages: Page[]
  settings?: ProjectSettings
  globalDesign?: GlobalDesign
  viewMode?: 'desktop' | 'mobile' // Режим просмотра
  favoriteBlocks?: FavoriteBlock[] // Избранные блоки-шаблоны
  _migrationVersion?: number // Версия миграции данных
}

export interface ProjectTheme {
  colors?: {
    primary?: string
    secondary?: string
    accent?: string
  }
  fonts?: {
    heading?: string
    body?: string
  }
}

// ============================================
// 🧩 Overlays (global layer)
// ============================================

export type OverlayAvailability = 'free' | 'paid'

export type OverlayTrigger =
  | { type: 'immediate' }
  | { type: 'firstVisit' }
  | { type: 'scrollPercent'; percent: number }

export type OverlayDevice = 'all' | 'mobile' | 'desktop'

export interface OverlayInstance {
  id: string
  type: string
  enabled: boolean
  availability?: OverlayAvailability
  device?: OverlayDevice
  zIndex?: number
  trigger?: OverlayTrigger
  data: Record<string, any>
}

// ============================================
// 🧾 Forms (project-level)
// ============================================

export type ProjectFormFieldType = 'text' | 'phone' | 'textarea' | 'checkbox' | 'select' | 'date'

export interface ProjectFormFieldOption {
  value: string
  label: string
}

export interface ProjectFormField {
  id: string
  type: ProjectFormFieldType
  name: string
  label: string
  required?: boolean
  placeholder?: string
  // Input mask (used for phone fields). Example: "+7 (999) 999-99-99".
  // Applied on the client in export runtime.
  mask?: string
  options?: ProjectFormFieldOption[] // for select
}

export interface ProjectForm {
  id: string
  title: string
  formKey: string
  // Phone inputs: optional mask pattern (e.g. "+7 (999) 999-99-99").
  // Applied on the client in export runtime; safe and does not affect server.
  phoneMask?: string

  // Legal consent (checkbox + text + optional policy link). Not sent to Telegram.
  consent?: {
    enabled?: boolean
    text?: string
    policyUrl?: string
    linkText?: string
  }
  fields: ProjectFormField[]
}

export interface ProjectSettings {
  // Глобальные настройки сайта (SEO/аналитика/верификации)
  siteTitle?: string
  siteDescription?: string
  siteKeywords?: string
  ogImage?: string

  // Entity layer (schema.org) for export/public head JSON-LD
  schemaOrg?: {
    // Minimal supported types for MVP entity layer
    type?: 'Organization' | 'LocalBusiness'
    name?: string
    // Can be nb-asset://... or URL; will be rewritten on export
    logo?: string
    telephone?: string
    email?: string
    sameAs?: string[]
    address?: {
      country?: string
      region?: string
      locality?: string
      streetAddress?: string
      postalCode?: string
    }
  }

  // Глобальные вставки кода (применяются ко всем страницам при экспорте)
  customHtml?: {
    head?: string
    body?: string
    // Performance: if enabled, <script> tags from customHtml will be executed after window.load + idle.
    // Non-JS script types (e.g. application/ld+json) are not deferred.
    // Individual scripts can opt-out with data-nb-no-defer.
    deferScripts?: boolean
  }

  // База URL сайта (для canonical/sitemap в static export)
  siteUrl?: string

  // Экспорт: режим ссылок для ZIP
  // portable: /slug/index.html (работает в file:// и при размещении в подпапке)
  // pretty: /slug/ (нужен сервер, который отдаёт index.html по папке)
  exportMode?: 'portable' | 'pretty'

  // Язык сайта
  language?: string

  // Вебмастеры
  yandexWebmasterVerification?: string
  googleSiteVerification?: string

  // Аналитика
  yandexMetrikaId?: string
  googleAnalyticsId?: string

  // Роботы
  noindex?: boolean
  nofollow?: boolean

  // Оверлеи (глобальные элементы поверх страниц)
  overlays?: OverlayInstance[]

  // Формы проекта (глобальные, используются блоками/оверлеями)
  forms?: ProjectForm[]

  // Фавикон (генерация при экспорте)
  favicon?: {
    enabled?: boolean
    // 1-2 символа (обычно первая буква названия сайта)
    text?: string
    // Цвет фона и текста
    bgColor?: string
    textColor?: string
    // Визуальная форма
    shape?: 'rounded' | 'circle' | 'square'
  }

  [key: string]: any
}

// Избранный блок-шаблон
export interface FavoriteBlock {
  id: string
  name: string // Название шаблона
  type: string
  data: Record<string, any>
  contentMode?: 'manual' | 'binding'
  binding?: ContentBinding
  thumbnail?: string // Base64 скриншот
  createdAt: string
}

// Состояние для истории
export interface HistoryState {
  project: Project
  timestamp: number
}

export interface BlockMeta {
  id: string
  name: string
  category: BlockCategory
  premium: boolean
  description: string
  version: string
  tags?: string[]
  preview?: string

  // Admin-driven badges (optional)
  isNew?: boolean
  isPaid?: boolean
  isPopular?: boolean
}

export type BlockCategory = 
  | 'hero'
  | 'menu'
  | 'about'
  | 'advantages'
  | 'features'
  | 'grids'
  | 'steps'
  | 'team'
  | 'partners'
  | 'testimonials'
  | 'text'
  | 'page'
  | 'gallery'
  | 'sliders'
  | 'media'
  | 'code'
  | 'shop'
  | 'pricing'
  | 'divider'
  | 'form'
  | 'faq'
  | 'contacts'
  | 'footer'
  | 'custom'

export interface BlockSchema {
  [key: string]: SchemaField
}

export interface SchemaField {
  type: 'text' | 'textarea' | 'richtext' | 'image' | 'file' | 'select' | 'boolean' | 'color' | 'spacing' | 'repeater' | 'object' | 'link' | 'group' | 'icon' | 'number' | 'projectForm'
  label: string
  /**
   * UI grouping hint for schema-driven settings panels.
   * Examples: 'background' | 'content' | 'links' | 'other'
   */
  section?: string

  /**
   * Which PropertiesPanel tab should show this field.
    * - 'content': texts, structure, links, background/media/visuals
    * - 'layout': geometry (width/height/padding) and presets
   *
   * If omitted, the UI may infer from `section`.
   */
  tab?: 'content' | 'layout'

  /**
   * Accordion group title inside a tab (e.g. 'Заголовок', 'Кнопка #1').
   * If omitted, the UI falls back to grouping by `section`.
   */
  group?: string

  /**
   * Optional sorting hint (lower first) within the same group.
   */
  order?: number

  /**
   * Optional sorting hint (lower first) for groups.
   */
  groupOrder?: number

  /**
   * Progressive disclosure: mark field as "advanced" to hide it by default.
   * The UI can show advanced fields via a per-group toggle ("Показать ещё").
   */
  advanced?: boolean

  /**
   * Mark as a "frequent" field eligible for on-canvas quick-edit popovers.
   * If omitted, the UI may fall back to a heuristic (e.g. first N fields).
   */
  quickOnCanvas?: boolean
  default?: any
  options?: Array<{ label: string; value: any }> | 'dynamic'
  fields?: BlockSchema

  // 🔥 Conditional Fields (магические поля!)
  showIf?: (data: any) => boolean // Показать поле только если условие true
  disabledIf?: (data: any) => boolean // Отключить поле если условие true

  // 🔥 Dynamic Options (для select)
  loadOptions?: (ctx?: { rootData?: any; fieldKey?: string }) => Promise<Array<{ label: string; value: any }>>

  // 🔥 Validation
  required?: boolean
  validation?: (value: any) => string | null // Возвращает ошибку или null

  // 🔥 Smart Suggestions / UI hints
  description?: string
  placeholder?: string
  suggestions?: string[] // Список предложений для автодополнения
  rows?: number // Для textarea
  maxLength?: number // Для textarea/text

  // 🔥 Metadata (для умных подсказок)
  recommendedSize?: string // Для image: "1920x1080"
  aspectRatio?: number // Для image: 16/9
  maxFileSize?: number // Для image: 2 * 1024 * 1024 (2MB)
  min?: number // Для slider
  max?: number // Для slider
  step?: number // Для slider
  unit?: string // Для number: "px", "%", "em"
}

// ============================================
// 🧱 BlockDefinition (для новой архитектуры)
// ============================================

export interface BlockRenderProps {
  data: Record<string, any>
  blockId?: string
  block?: Block
  resolvedData?: Record<string, any>
  bindingState?: ContentBindingState

  // Export/editor can pass the whole project (useful for global registries like settings.forms).
  project?: Project

  // Editor-only props (Canvas injects these)
  layout?: Record<string, any>
  onUpdate?: (newData: any) => void
  isSelected?: boolean
  viewMode?: string
}

export interface BlockDefinition {
  id: string
  name: string
  category: BlockCategory
  description: string
  icon: string
  version?: string
  /**
   * Quality gates for validation/CI.
   * Use `qualityGate: 'new'` for newly created blocks to enforce stricter rules (layout, DS, etc.)
   * without breaking legacy blocks.
   */
  qualityGate?: 'new' | 'legacy'
  premium?: boolean
  isPremium?: boolean
  tags?: string[]
  screenshot?: string
  preview?: string
  
  schema?: BlockSchema
  contentBinding?: BlockContentBindingDefinition
  
  getDefaultData: () => any

  /**
   * Вторая дорожка (MVP): блок может вернуть дерево примитивов.
   * Старые блоки продолжают использовать Editor.
   */
  toNodes?: (props: BlockRenderProps) => NbNodeOrList
  
  Editor: React.ComponentType<BlockRenderProps>
  Preview?: React.ComponentType<BlockRenderProps>
}

export type ContentBindingSource = 'instant'

export type ContentBindingSort = 'date_desc' | 'date_asc' | 'manual' | 'popular'

export type ContentBindingEmptyState = 'hideBlock' | 'showPlaceholder' | 'fallbackToManual'

export type ContentBindingMappingPreset = 'newsGrid' | 'articlesList' | 'catalogCards' | 'teamGrid'

export interface ContentBindingQuery {
  categoryIds?: string[]
  contentTypeId?: string
  limit?: number
  sort?: ContentBindingSort
  featuredOnly?: boolean
  filters?: Record<string, any>
}

export interface ContentBindingMapping {
  preset: ContentBindingMappingPreset
  fields?: Record<string, string>
}

export interface ContentBindingCache {
  ttlSeconds?: number
  staleWhileRevalidate?: boolean
}

export interface ContentBinding {
  source: ContentBindingSource
  entityType: string
  query?: ContentBindingQuery
  mapping?: ContentBindingMapping
  emptyState?: ContentBindingEmptyState
  cache?: ContentBindingCache
}

export interface ContentBindingState {
  status: 'manual' | 'loading' | 'resolved' | 'empty' | 'error'
  source?: ContentBindingSource
  entityType?: string
  itemCount?: number
  message?: string
}

export interface BlockContentBindingDefinition {
  supported?: boolean
  defaultEntityType?: string
  entityTypes?: string[]
  mappingPreset?: ContentBindingMappingPreset
  supportsManualFallback?: boolean
}
