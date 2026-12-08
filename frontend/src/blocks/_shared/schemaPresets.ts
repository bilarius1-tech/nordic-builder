import type { BlockSchema } from '@/types'

type PanelTab = 'content' | 'layout'

type PresetMetaOptions = {
  tab?: PanelTab
  group?: string
  section?: string
  groupOrder?: number
  orderStart?: number
  orderStep?: number
}

function applyPresetMeta(schema: BlockSchema, meta: PresetMetaOptions = {}): BlockSchema {
  const {
    tab,
    group,
    section,
    groupOrder,
    orderStart = 10,
    orderStep = 10,
  } = meta

  const next: BlockSchema = {}
  let i = 0

  for (const [fieldKey, rawField] of Object.entries(schema)) {
    const field: any = { ...(rawField as any) }

    if (section && (field.section == null || String(field.section).trim() === '')) field.section = section as any
    if (tab) field.tab = tab
    if (group) field.group = group
    if (typeof groupOrder === 'number') field.groupOrder = groupOrder
    if (field.order == null) field.order = orderStart + i * orderStep
    i += 1

    ;(next as any)[fieldKey] = field
  }

  return next
}

export type ImageWithAltPresetOptions = {
  imageKey: string
  altKey?: string
  imageLabel: string
  altLabel?: string
  section?: string
  tab?: PanelTab
  group?: string
  groupOrder?: number
  orderStart?: number
  orderStep?: number
  defaultImage?: string
  defaultAlt?: string
  recommendedSize?: string
  aspectRatio?: number
  description?: string
  altDescription?: string
  altShowIfImageSelected?: boolean
}

export type BackgroundImagePresetOptions = {
  section?: string
  useKey?: string
  imageKey?: string
  altKey?: string
  overlayKey?: string
  overlayOpacityKey?: string
  useLabel?: string
  imageLabel?: string
  altLabel?: string
  overlayLabel?: string
  overlayOpacityLabel?: string
  recommendedSize?: string
  aspectRatio?: number
  tab?: PanelTab
  group?: string
  groupOrder?: number
  orderStart?: number
  orderStep?: number
}

export type TypographyDesktopMobilePresetOptions = {
  key?: string
  section?: string
  label?: string
  description?: string

  tab?: PanelTab
  group?: string
  groupOrder?: number
  order?: number

  titleLabel?: string
  subtitleLabel?: string
  includeSubtitle?: boolean

  titleDesktopDefault?: number
  titleMobileDefault?: number
  subtitleDesktopDefault?: number
  subtitleMobileDefault?: number
}

export type CardSurfacePresetOptions = {
  section?: string
  tab?: PanelTab
  group?: string
  groupOrder?: number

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

  modeLabel?: string
  radiusLabel?: string
  borderWidthLabel?: string
  borderColorLabel?: string
  shadowStrengthLabel?: string
  shadowAlphaLabel?: string
  shadowColorLabel?: string
  backgroundModeLabel?: string
  backgroundColorLabel?: string
  backgroundOpacityLabel?: string

  defaultBackgroundColor?: string
}

/**
 * Standard preset: per-block overrides for surfaces/cards
 * (radius/border/shadow/background) over Global Design tokens.
 */
export function makeCardSurfaceSchema(options: CardSurfacePresetOptions = {}): BlockSchema {
  const {
    section = 'background',
    tab = 'content',
    group = 'Плашки, бордюры и тени',
    groupOrder,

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

    modeLabel = 'Режим',
    radiusLabel = 'Радиус',
    borderWidthLabel = 'Толщина бордюра',
    borderColorLabel = 'Цвет бордюра',
    shadowStrengthLabel = 'Сила тени',
    shadowAlphaLabel = 'Прозрачность тени',
    shadowColorLabel = 'Цвет тени',
    backgroundModeLabel = 'Фон: режим',
    backgroundColorLabel = 'Фон: цвет',
    backgroundOpacityLabel = 'Фон: прозрачность',

    defaultBackgroundColor = '#F8FAFC',
  } = options

  const isCustom = (d: any) => String(d?.[modeKey] || 'inherit') === 'custom'

  return applyPresetMeta({
    [modeKey]: {
      type: 'select',
      label: modeLabel,
      default: 'inherit',
      options: [
        { label: 'Наследовать из глобального дизайна', value: 'inherit' },
        { label: 'Кастомно для этого блока', value: 'custom' },
      ],
      order: 10,
    } as any,
    [radiusPresetKey]: {
      type: 'select',
      label: radiusLabel,
      default: 'large',
      options: [
        { label: 'Без скругления', value: 'none' },
        { label: 'Small', value: 'small' },
        { label: 'Medium', value: 'medium' },
        { label: 'Large', value: 'large' },
        { label: 'Full', value: 'full' },
      ],
      showIf: isCustom,
      order: 20,
    } as any,
    [borderWidthPxKey]: {
      type: 'number',
      label: borderWidthLabel,
      unit: 'px',
      default: 1,
      min: 0,
      max: 6,
      step: 1,
      showIf: isCustom,
      order: 30,
    } as any,
    [borderColorKey]: {
      type: 'color',
      label: borderColorLabel,
      default: '#E2E8F0',
      showIf: isCustom,
      order: 35,
      description: 'Цвет линии бордюра. По умолчанию в режиме «Наследовать» берётся из Global Design → Цвета → Границы.',
    } as any,
    [shadowStrengthPctKey]: {
      type: 'number',
      label: shadowStrengthLabel,
      unit: '%',
      default: 100,
      min: 0,
      max: 200,
      step: 5,
      description: '0% — без тени, 100% — базовая сила, выше 100% — усиление.',
      showIf: isCustom,
      order: 40,
    } as any,
    [shadowAlphaPctKey]: {
      type: 'number',
      label: shadowAlphaLabel,
      unit: '%',
      default: 100,
      min: 0,
      max: 200,
      step: 5,
      description: '100% — базовая прозрачность, 0% — без тени, выше 100% — усиление.',
      showIf: isCustom,
      order: 50,
    } as any,
    [shadowColorKey]: {
      type: 'color',
      label: shadowColorLabel,
      default: '#0F172A',
      showIf: isCustom,
      order: 60,
    } as any,
    [backgroundModeKey]: {
      type: 'select',
      label: backgroundModeLabel,
      default: 'custom',
      options: [
        { label: 'Цвет + прозрачность', value: 'custom' },
        { label: 'Авто‑фон от цвета текста', value: 'auto' },
        { label: 'Стекло (blur)', value: 'glass' },
      ],
      showIf: isCustom,
      order: 70,
    } as any,
    [backgroundColorKey]: {
      type: 'color',
      label: backgroundColorLabel,
      default: defaultBackgroundColor,
      showIf: (d: any) => {
        if (!isCustom(d)) return false
        const m = String(d?.[backgroundModeKey] || 'custom')
        return m === 'custom' || m === 'glass'
      },
      order: 80,
    } as any,
    [backgroundOpacityPctKey]: {
      type: 'number',
      label: backgroundOpacityLabel,
      unit: '%',
      default: 100,
      min: 0,
      max: 100,
      step: 5,
      showIf: isCustom,
      order: 90,
    } as any,
  }, { tab, group, section, groupOrder })
}

/**
 * Standard preset: image + alt.
 *
 * Why two fields instead of a custom renderer?
 * - Works with the current SchemaBasedSettings contract (one field => one key).
 * - Makes the standard explicit in the schema and easy to audit.
 */
export function makeImageWithAltSchema(options: ImageWithAltPresetOptions): BlockSchema {
  const {
    imageKey,
    altKey = `${imageKey}Alt`,
    imageLabel,
    altLabel = 'ALT текст',
    section = 'media',
    tab,
    group,
    groupOrder,
    orderStart,
    orderStep,
    defaultImage,
    defaultAlt = '',
    recommendedSize,
    aspectRatio,
    description,
    altDescription,
    altShowIfImageSelected = true,
  } = options

  return applyPresetMeta({
    [imageKey]: {
      type: 'image',
      label: imageLabel,
      default: defaultImage,
      section: section as any,
      recommendedSize,
      aspectRatio,
      description,
    } as any,
    [altKey]: {
      type: 'text',
      label: altLabel,
      default: defaultAlt,
      section: section as any,
      description: altDescription,
      showIf: altShowIfImageSelected ? ((d: any) => !!String(d?.[imageKey] || '').trim()) : undefined,
    } as any,
  }, { tab, group, section, groupOrder, orderStart, orderStep })
}

/**
 * Optional standard background image controls.
 * Works well together with makeSectionSkinSchema() (color/gradient) and adds an image layer + overlay.
 */
export function makeBackgroundImageSchema(options: BackgroundImagePresetOptions = {}): BlockSchema {
  const {
    section = 'background',
    useKey = 'useBackgroundImage',
    imageKey = 'backgroundImage',
    altKey = 'backgroundImageAlt',
    overlayKey = 'backgroundImageOverlay',
    overlayOpacityKey = 'backgroundImageOverlayOpacity',
    useLabel = 'Использовать фоновое изображение',
    imageLabel = 'Фон: изображение',
    altLabel = 'ALT: фон',
    overlayLabel = 'Фон: затемнение',
    overlayOpacityLabel = 'Фон: интенсивность',
    recommendedSize = '1920x1080',
    aspectRatio = 16 / 9,
    tab,
    group,
    groupOrder,
    orderStart,
    orderStep,
  } = options

  return applyPresetMeta({
    [useKey]: {
      type: 'boolean',
      label: useLabel,
      default: false,
      section: section as any,
    } as any,
    [imageKey]: {
      type: 'image',
      label: imageLabel,
      recommendedSize,
      aspectRatio,
      section: section as any,
      showIf: (d: any) => !!d?.[useKey],
    } as any,
    [altKey]: {
      type: 'text',
      label: altLabel,
      default: '',
      description: 'Для доступности. Если фон декоративный — оставьте пустым.',
      section: section as any,
      showIf: (d: any) => !!d?.[useKey] && !!String(d?.[imageKey] || '').trim(),
    } as any,
    [overlayKey]: {
      type: 'boolean',
      label: overlayLabel,
      default: true,
      section: section as any,
      showIf: (d: any) => !!d?.[useKey] && !!String(d?.[imageKey] || '').trim(),
    } as any,
    [overlayOpacityKey]: {
      type: 'select',
      label: overlayOpacityLabel,
      default: '40',
      section: section as any,
      options: [
        { label: 'Лёгкое 20%', value: '20' },
        { label: 'Среднее 40%', value: '40' },
        { label: 'Сильное 60%', value: '60' },
      ],
      showIf: (d: any) => !!d?.[useKey] && !!String(d?.[imageKey] || '').trim() && !!d?.[overlayKey],
      disabledIf: (d: any) => !d?.[overlayKey],
    } as any,
  }, { tab, group, section, groupOrder, orderStart, orderStep })
}

/**
 * Standard preset: desktop/mobile font sizes.
 *
 * Contract:
 * - Stores values in data.typography.{titleDesktopPx,titleMobilePx,subtitleDesktopPx,subtitleMobilePx}
 * - Blocks apply them via resolveHeroTypography() and set only --nb-font-size.
 */
export function makeTypographyDesktopMobileSchema(options: TypographyDesktopMobilePresetOptions = {}): BlockSchema {
  const {
    key = 'typography',
    section = 'content',
    label = 'Типографика (desktop/mobile)',
    description = 'Размеры задаются в px. Блок задаёт только --nb-font-size; масштаб берётся из глобального дизайна.',

    tab,
    group,
    groupOrder,
    order,

    titleLabel = 'Заголовок',
    subtitleLabel = 'Подзаголовок',
    includeSubtitle = true,

    titleDesktopDefault = 44,
    titleMobileDefault = 30,
    subtitleDesktopDefault = 20,
    subtitleMobileDefault = 18,
  } = options

  return {
    [key]: {
      type: 'group',
      label,
      section: section as any,
      description,
      ...(tab ? { tab } : {}),
      ...(group ? { group } : {}),
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      ...(typeof order === 'number' ? { order } : {}),
      fields: {
        titleDesktopPx: { type: 'number', label: `${titleLabel} — desktop`, default: titleDesktopDefault, min: 18, max: 160, step: 1, unit: 'px' },
        titleMobilePx: { type: 'number', label: `${titleLabel} — mobile`, default: titleMobileDefault, min: 16, max: 140, step: 1, unit: 'px' },
        ...(includeSubtitle
          ? {
            subtitleDesktopPx: { type: 'number', label: `${subtitleLabel} — desktop`, default: subtitleDesktopDefault, min: 10, max: 96, step: 1, unit: 'px' },
            subtitleMobilePx: { type: 'number', label: `${subtitleLabel} — mobile`, default: subtitleMobileDefault, min: 10, max: 80, step: 1, unit: 'px' },
          }
          : {}),
      },
    },
  }
}

export type HeadingPresetOptions = {
  key?: string
  label?: string
  defaultText?: string
  rows?: number
  required?: boolean
  section?: string
  tab?: PanelTab
  group?: string
  groupOrder?: number
  order?: number
}

export function makeHeadingSchema(options: HeadingPresetOptions = {}): BlockSchema {
  const {
    key = 'title',
    label = 'Заголовок',
    defaultText = '',
    rows = 3,
    required = false,
    section = 'content',
    tab = 'content',
    group = 'Заголовок',
    groupOrder,
    order = 10,
  } = options

  return {
    [key]: {
      type: 'textarea',
      label,
      default: defaultText,
      rows,
      required,
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order,
    } as any,
  }
}

export type HeadingEntityPresetOptions = {
  // Content
  titleKey?: string
  titleLabel?: string
  titleDefaultText?: string
  titleRows?: number
  titleRequired?: boolean
  titleSection?: string

  // Layout / typography
  typographyKey?: string
  typographySection?: string
  typographyLabel?: string
  typographyDescription?: string

  typographyTitleLabel?: string
  typographySubtitleLabel?: string
  typographyIncludeSubtitle?: boolean

  titleDesktopDefault?: number
  titleMobileDefault?: number
  subtitleDesktopDefault?: number
  subtitleMobileDefault?: number

  // Entity meta
  group?: string
  groupOrder?: number
  orderTitle?: number
  orderTypography?: number
}

export type SeoTitleTagPresetOptions = {
  key?: string
  label?: string
  defaultTag?: 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  description?: string
  section?: string
  tab?: PanelTab
  group?: string
  groupOrder?: number
  order?: number
}

export const SEO_TITLE_TAG_OPTIONS: Array<{ label: string; value: string }> = [
  { label: 'div', value: 'div' },
  { label: 'h1', value: 'h1' },
  { label: 'h2', value: 'h2' },
  { label: 'h3', value: 'h3' },
  { label: 'h4', value: 'h4' },
  { label: 'h5', value: 'h5' },
  { label: 'h6', value: 'h6' },
]

export function makeSeoTitleTagSchema(options: SeoTitleTagPresetOptions = {}): BlockSchema {
  const {
    key = 'titleTag',
    label = 'SEO: тег заголовка',
    defaultTag = 'h2',
    description = 'Меняет семантический тег (h1–h6/div). На дизайн обычно не влияет, если блок использует .nb-h1.',
    section = 'content',
    tab,
    group,
    groupOrder,
    order = 15,
  } = options

  return {
    [key]: {
      type: 'select',
      label,
      default: defaultTag,
      description,
      section: section as any,
      ...(tab ? { tab } : {}),
      ...(group ? { group } : {}),
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      ...(typeof order === 'number' ? { order } : {}),
      options: SEO_TITLE_TAG_OPTIONS,
    } as any,
  }
}

/**
 * Composite entity preset: Heading text (content tab) + heading typography (layout tab)
 * but in the SAME entity group. Works together with SchemaBasedSettings
 * includeRelatedFromOtherTabInSameGroup.
 */
export function makeHeadingEntitySchema(options: HeadingEntityPresetOptions = {}): BlockSchema {
  const {
    titleKey = 'title',
    titleLabel = 'Заголовок',
    titleDefaultText = '',
    titleRows = 3,
    titleRequired = false,
    titleSection = 'content',

    typographyKey = 'typography',
    typographySection = 'typography',
    typographyLabel = 'Типографика (desktop/mobile)',
    typographyDescription,

    typographyTitleLabel = 'Заголовок',
    typographySubtitleLabel = 'Подзаголовок',
    typographyIncludeSubtitle = true,

    titleDesktopDefault,
    titleMobileDefault,
    subtitleDesktopDefault,
    subtitleMobileDefault,

    group = 'Заголовок',
    groupOrder = 30,
    orderTitle = 10,
    orderTypography = 20,
  } = options

  return {
    ...makeHeadingSchema({
      key: titleKey,
      label: titleLabel,
      defaultText: titleDefaultText,
      rows: titleRows,
      required: titleRequired,
      section: titleSection,
      tab: 'content',
      group,
      groupOrder,
      order: orderTitle,
    }),
    ...makeTypographyDesktopMobileSchema({
      key: typographyKey,
      section: typographySection,
      label: typographyLabel,
      ...(typographyDescription ? { description: typographyDescription } : {}),
      tab: 'layout',
      group,
      groupOrder,
      order: orderTypography,
      titleLabel: typographyTitleLabel,
      subtitleLabel: typographySubtitleLabel,
      includeSubtitle: typographyIncludeSubtitle,
      ...(typeof titleDesktopDefault === 'number' ? { titleDesktopDefault } : {}),
      ...(typeof titleMobileDefault === 'number' ? { titleMobileDefault } : {}),
      ...(typeof subtitleDesktopDefault === 'number' ? { subtitleDesktopDefault } : {}),
      ...(typeof subtitleMobileDefault === 'number' ? { subtitleMobileDefault } : {}),
    }),
  }
}

export type SubtitlePresetOptions = {
  key?: string
  label?: string
  defaultText?: string
  rows?: number
  section?: string
  tab?: PanelTab
  group?: string
  groupOrder?: number
  order?: number
}

export function makeSubtitleSchema(options: SubtitlePresetOptions = {}): BlockSchema {
  const {
    key = 'subtitle',
    label = 'Подзаголовок',
    defaultText = '',
    rows = 3,
    section = 'content',
    tab = 'content',
    group = 'Подзаголовок',
    groupOrder,
    order = 10,
  } = options

  return {
    [key]: {
      type: 'textarea',
      label,
      default: defaultText,
      rows,
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order,
    } as any,
  }
}

export type BadgePresetOptions = {
  showKey?: string
  textKey?: string
  iconKey?: string
  section?: string
  tab?: PanelTab
  group?: string
  groupOrder?: number

  showLabel?: string
  textLabel?: string
  iconLabel?: string
  showDefault?: boolean
  textDefault?: string
  iconDefault?: any
}

export function makeBadgeSchema(options: BadgePresetOptions = {}): BlockSchema {
  const {
    showKey = 'showBadge',
    textKey = 'badgeText',
    iconKey = 'badgeIcon',
    section = 'content',
    tab = 'content',
    group = 'Бейдж',
    groupOrder,

    showLabel = 'Показывать бейдж',
    textLabel = 'Текст бейджа',
    iconLabel = 'Иконка бейджа',
    showDefault = true,
    textDefault = 'Бейдж',
    iconDefault = { icon: 'fa-star', style: 'fas', color: 'var(--color-accent)' },
  } = options

  return {
    [showKey]: {
      type: 'boolean',
      label: showLabel,
      default: showDefault,
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order: 10,
    } as any,
    [textKey]: {
      type: 'text',
      label: textLabel,
      default: textDefault,
      showIf: (d: any) => !!d?.[showKey],
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order: 20,
    } as any,
    [iconKey]: {
      type: 'icon',
      label: iconLabel,
      default: iconDefault,
      showIf: (d: any) => !!d?.[showKey],
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order: 30,
    } as any,
  }
}

export type MetaRowPresetOptions = {
  showKey?: string
  itemsKey?: string
  section?: string
  tab?: PanelTab
  group?: string
  groupOrder?: number

  showLabel?: string
  itemsLabel?: string
  showDefault?: boolean
  iconDefault?: any
  textDefault?: string
}

export function makeMetaRowSchema(options: MetaRowPresetOptions = {}): BlockSchema {
  const {
    showKey = 'showMeta',
    itemsKey = 'metaItems',
    section = 'content',
    tab = 'content',
    group = 'Мета',
    groupOrder,

    showLabel = 'Показывать мета-строку',
    itemsLabel = 'Мета-строка',
    showDefault = true,
    iconDefault = { icon: 'fa-rocket', style: 'fas', color: 'var(--color-accent)' },
    textDefault = 'Запуск за 2–4 недели',
  } = options

  return {
    [showKey]: {
      type: 'boolean',
      label: showLabel,
      default: showDefault,
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order: 10,
    } as any,
    [itemsKey]: {
      type: 'repeater',
      label: itemsLabel,
      showIf: (d: any) => !!d?.[showKey],
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order: 20,
      fields: {
        icon: { type: 'icon', label: 'Иконка', default: iconDefault },
        text: { type: 'text', label: 'Текст', default: textDefault },
      },
    } as any,
  }
}

export type IconTextItemsPresetOptions = {
  showKey?: string
  itemsKey?: string
  section?: string
  tab?: PanelTab
  group?: string
  groupOrder?: number

  showLabel?: string
  itemsLabel?: string
  showDefault?: boolean
  iconDefault?: any
  textDefault?: string
}

export function makeIconTextItemsSchema(options: IconTextItemsPresetOptions = {}): BlockSchema {
  const {
    showKey = 'showFeatures',
    itemsKey = 'featureItems',
    section = 'content',
    tab = 'content',
    group = 'Пункты',
    groupOrder,

    showLabel = 'Показывать пункты',
    itemsLabel = 'Пункты с иконками',
    showDefault = true,
    iconDefault = { icon: 'fa-check', style: 'fas', color: 'var(--color-primary)' },
    textDefault = 'Пункт списка',
  } = options

  return {
    [showKey]: {
      type: 'boolean',
      label: showLabel,
      default: showDefault,
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order: 10,
    } as any,
    [itemsKey]: {
      type: 'repeater',
      label: itemsLabel,
      showIf: (d: any) => !!d?.[showKey],
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order: 20,
      fields: {
        icon: { type: 'icon', label: 'Иконка', default: iconDefault },
        text: { type: 'text', label: 'Текст', default: textDefault },
      },
    } as any,
  }
}

export type StatsPresetOptions = {
  showKey?: string
  itemsKey?: string
  section?: string
  tab?: PanelTab
  group?: string
  groupOrder?: number

  showLabel?: string
  itemsLabel?: string
  showDefault?: boolean
  valueDefault?: string
  labelDefault?: string
}

export function makeStatsSchema(options: StatsPresetOptions = {}): BlockSchema {
  const {
    showKey = 'showStats',
    itemsKey = 'stats',
    section = 'content',
    tab = 'content',
    group = 'Метрики',
    groupOrder,

    showLabel = 'Показывать метрики',
    itemsLabel = 'Метрики',
    showDefault = true,
    valueDefault = '120+',
    labelDefault = 'проектов',
  } = options

  return {
    [showKey]: {
      type: 'boolean',
      label: showLabel,
      default: showDefault,
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order: 10,
    } as any,
    [itemsKey]: {
      type: 'repeater',
      label: itemsLabel,
      showIf: (d: any) => !!d?.[showKey],
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order: 20,
      fields: {
        value: { type: 'text', label: 'Значение', default: valueDefault },
        label: { type: 'text', label: 'Подпись', default: labelDefault },
      },
    } as any,
  }
}

export type ButtonPresetOptions = {
  index: 1 | 2

  showKey: string
  textKey: string
  linkKey: string

  showLabel?: string
  textLabel?: string
  linkLabel?: string

  showDefault?: boolean
  textDefault?: string
  linkDefault?: any

  section?: string
  tab?: PanelTab
  group?: string
  groupOrder?: number
}

export function makeButtonSchema(options: ButtonPresetOptions): BlockSchema {
  const {
    index,
    showKey,
    textKey,
    linkKey,

    showLabel = `Показывать кнопку #${index}`,
    textLabel = `Кнопка ${index}: текст`,
    linkLabel = `Кнопка ${index}: ссылка`,

    showDefault = true,
    textDefault = index === 1 ? 'Кнопка' : 'Кнопка 2',
    linkDefault = { kind: 'custom', href: '#', target: '_self' },

    section = 'links',
    tab = 'content',
    group = `Кнопка #${index}`,
    groupOrder,
  } = options

  return {
    [showKey]: {
      type: 'boolean',
      label: showLabel,
      default: showDefault,
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order: 10,
    } as any,
    [textKey]: {
      type: 'text',
      label: textLabel,
      default: textDefault,
      showIf: (d: any) => !!d?.[showKey],
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order: 20,
    } as any,
    [linkKey]: {
      type: 'link',
      label: linkLabel,
      default: linkDefault,
      showIf: (d: any) => !!d?.[showKey],
      section: section as any,
      tab,
      group,
      ...(typeof groupOrder === 'number' ? { groupOrder } : {}),
      order: 30,
    } as any,
  }
}
