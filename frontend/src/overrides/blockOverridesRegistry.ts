import type { SchemaField } from '@/types'
import { getHeroCover04ElementOverrides } from '@/blocks/hero-cover-04/overrides'
import { normalizeElementsOnly } from '@/overrides/normalizeOverrides'

export type OverrideElementDefinition = {
  label: string
  /**
   * Semantic role for future Style Slots (Phase 3).
   * Does not affect current overrides behavior.
   */
  role?: string
  group?: string
  icon?: string
  tags?: string[]
  preview?: (values: Record<string, any>) => string
  fields: Record<string, SchemaField>
}

export type BlockOverridesRegistryEntry = {
  order?: string[]
  elements: Record<string, OverrideElementDefinition>
  normalize?: (rawOverrides: any) => Record<string, Record<string, any>>
}

function commonTextFields() {
  return {
    fontSizePx: { type: 'number', label: 'Размер', default: '', min: 8, max: 160, step: 1, unit: 'px', quickOnCanvas: true },
    align: {
      type: 'select',
      label: 'Выравнивание',
      default: '',
      options: [
        { label: 'По умолчанию', value: '' },
        { label: 'Слева', value: 'left' },
        { label: 'По центру', value: 'center' },
        { label: 'Справа', value: 'right' },
        { label: 'По ширине', value: 'justify' },
      ],
      quickOnCanvas: true,
    },
    paddingY: { type: 'number', label: 'Паддинг Y', default: '', min: 0, max: 200, step: 1, unit: 'px', quickOnCanvas: true } as any,
    paddingX: { type: 'number', label: 'Паддинг X', default: '', min: 0, max: 240, step: 1, unit: 'px', quickOnCanvas: true } as any,
    color: { type: 'color', label: 'Цвет', default: '', quickOnCanvas: true },
    weight: { type: 'number', label: 'Жирность', default: '', min: 100, max: 900, step: 50, quickOnCanvas: true },
    letterSpacing: {
      type: 'number',
      label: 'Межбуквенный интервал',
      default: '',
      min: -0.2,
      max: 0.2,
      step: 0.01,
      unit: 'em',
      quickOnCanvas: true,
    },
    lineHeight: { type: 'number', label: 'Межстрочный интервал', default: '', min: 0.8, max: 2, step: 0.05, quickOnCanvas: true },
  } as const
}

function makeTextElement(params: {
  key: string
  label: string
  role?: string
  group: string
  icon: string
  tags?: string[]
}): OverrideElementDefinition {
  return {
    label: params.label,
    role: params.role,
    group: params.group,
    icon: params.icon,
    tags: params.tags || ['Текст'],
    preview: (values) => {
      const parts = [] as string[]
      if (values.color) parts.push(`цвет: ${values.color}`)
      if (values.weight) parts.push(`вес: ${values.weight}`)
      if (values.letterSpacing != null && values.letterSpacing !== '') parts.push(`интервал: ${values.letterSpacing}em`)
      if (values.lineHeight) parts.push(`lh: ${values.lineHeight}`)
      return parts.join(', ')
    },
    fields: commonTextFields() as any,
  }
}

function makeButtonElement(params: { key: string; label: string; role?: string; group: string; icon: string; tags?: string[] }): OverrideElementDefinition {
  return {
    label: params.label,
    role: params.role,
    group: params.group,
    icon: params.icon,
    tags: params.tags || ['Кнопка'],
    preview: (values) => {
      const parts = [] as string[]
      if (values.bgColor) parts.push(`фон: ${values.bgColor}`)
      if (values.bgOpacity != null && values.bgOpacity !== '') parts.push(`прозрачность: ${values.bgOpacity}%`)
      if (values.textColor) parts.push(`текст: ${values.textColor}`)
      if (values.link) parts.push('ссылка')
      if (values.borderColor) parts.push(`граница: ${values.borderColor}`)
      if (values.radius != null && values.radius !== '') parts.push(`радиус: ${values.radius}px`)
      return parts.join(', ')
    },
    fields: {
      size: {
        type: 'select',
        label: 'Размер',
        default: '',
        options: [
          { label: 'По умолчанию', value: '' },
          { label: 'Маленькая', value: 'small' },
          { label: 'Средняя', value: 'medium' },
          { label: 'Большая', value: 'large' },
        ],
        quickOnCanvas: true,
      } as any,
      bgColor: { type: 'color', label: 'Фон', default: '', quickOnCanvas: true },
      bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%', quickOnCanvas: true },
      textColor: { type: 'color', label: 'Текст', default: '', quickOnCanvas: true },
      fontSizePx: { type: 'number', label: 'Размер текста', default: '', min: 8, max: 80, step: 1, unit: 'px', quickOnCanvas: true } as any,
      weight: { type: 'number', label: 'Жирность текста', default: '', min: 100, max: 900, step: 50, quickOnCanvas: true } as any,
      letterSpacing: {
        type: 'number',
        label: 'Межбуквенный интервал',
        default: '',
        min: -0.2,
        max: 0.2,
        step: 0.01,
        unit: 'em',
        quickOnCanvas: true,
      } as any,
      lineHeight: { type: 'number', label: 'Межстрочный интервал', default: '', min: 0.8, max: 2, step: 0.05, quickOnCanvas: true } as any,
      paddingY: { type: 'number', label: 'Паддинг Y', default: '', min: 0, max: 200, step: 1, unit: 'px', quickOnCanvas: true } as any,
      paddingX: { type: 'number', label: 'Паддинг X', default: '', min: 0, max: 240, step: 1, unit: 'px', quickOnCanvas: true } as any,
      link: { type: 'link', label: 'Ссылка', default: { kind: 'none' }, quickOnCanvas: true },
      borderColor: { type: 'color', label: 'Граница', default: '', quickOnCanvas: true },
      radius: { type: 'number', label: 'Радиус', default: '', min: 0, max: 48, step: 1, unit: 'px', quickOnCanvas: true },
    },
  }
}

function makeSurfaceElement(params: { key: string; label: string; role?: string; group: string; icon: string; tags?: string[] }): OverrideElementDefinition {
  return {
    label: params.label,
    role: params.role,
    group: params.group,
    icon: params.icon,
    tags: params.tags || ['Поверхность'],
    preview: (values) => {
      const parts = [] as string[]
      if (values.bgColor) parts.push(`фон: ${values.bgColor}`)
      if (values.bgOpacity != null && values.bgOpacity !== '') parts.push(`прозрачность: ${values.bgOpacity}%`)
      if (values.borderColor) parts.push(`граница: ${values.borderColor}`)
      if (values.radius != null && values.radius !== '') parts.push(`радиус: ${values.radius}px`)
      if (values.shadow) parts.push(`тень: ${values.shadow}`)
      if (values.paddingY != null && values.paddingY !== '') parts.push(`py: ${values.paddingY}px`)
      if (values.paddingX != null && values.paddingX !== '') parts.push(`px: ${values.paddingX}px`)
      return parts.join(', ')
    },
    fields: {
      bgColor: { type: 'color', label: 'Фон', default: '', quickOnCanvas: true },
      bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%', quickOnCanvas: true },
      borderColor: { type: 'color', label: 'Граница', default: '', quickOnCanvas: true },
      radius: { type: 'number', label: 'Радиус', default: '', min: 0, max: 48, step: 1, unit: 'px', quickOnCanvas: true },
      shadow: {
        type: 'select',
        label: 'Тень',
        default: '',
        options: [
          { label: 'По умолчанию', value: '' },
          { label: 'Без тени', value: 'none' },
          { label: 'Nordic', value: 'nordic' },
          { label: 'Nordic (больше)', value: 'nordic-lg' },
        ],
        quickOnCanvas: true,
      } as any,
      paddingY: { type: 'number', label: 'Паддинг Y', default: '', min: 0, max: 240, step: 1, unit: 'px', quickOnCanvas: true } as any,
      paddingX: { type: 'number', label: 'Паддинг X', default: '', min: 0, max: 240, step: 1, unit: 'px', quickOnCanvas: true } as any,
    },
  }
}

function makeMediaSurfaceElement(params: { key: string; label: string; role?: string; group: string; icon: string; tags?: string[] }): OverrideElementDefinition {
  return {
    label: params.label,
    role: params.role,
    group: params.group,
    icon: params.icon,
    tags: params.tags || ['Поверхность', 'Медиа'],
    preview: (values) => {
      const parts = [] as string[]
      if (values.bgColor) parts.push(`фон: ${values.bgColor}`)
      if (values.bgOpacity != null && values.bgOpacity !== '') parts.push(`прозрачность: ${values.bgOpacity}%`)
      if (values.borderColor) parts.push(`граница: ${values.borderColor}`)
      if (values.radius != null && values.radius !== '') parts.push(`радиус: ${values.radius}px`)
      if (values.paddingY != null && values.paddingY !== '') parts.push(`py: ${values.paddingY}px`)
      if (values.paddingX != null && values.paddingX !== '') parts.push(`px: ${values.paddingX}px`)
      if (values.mediaFit) parts.push(`fit: ${values.mediaFit}`)
      if (values.mediaOpacity != null && values.mediaOpacity !== '') parts.push(`img: ${values.mediaOpacity}%`)
      if (values.mediaOverlayColor) parts.push(`оверлей: ${values.mediaOverlayColor}`)
      if (values.mediaOverlayOpacity != null && values.mediaOverlayOpacity !== '') parts.push(`оверлей α: ${values.mediaOverlayOpacity}%`)
      return parts.join(', ')
    },
    fields: {
      bgColor: { type: 'color', label: 'Фон', default: '', quickOnCanvas: true },
      bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%', quickOnCanvas: true },
      borderColor: { type: 'color', label: 'Граница', default: '', quickOnCanvas: true },
      radius: { type: 'number', label: 'Радиус', default: '', min: 0, max: 48, step: 1, unit: 'px', quickOnCanvas: true },

      shadow: {
        type: 'select',
        label: 'Тень',
        default: '',
        options: [
          { label: 'По умолчанию', value: '' },
          { label: 'Без тени', value: 'none' },
          { label: 'Nordic', value: 'nordic' },
          { label: 'Nordic (больше)', value: 'nordic-lg' },
        ],
        quickOnCanvas: true,
      } as any,

      paddingY: { type: 'number', label: 'Фото: отступ Y', default: '', min: 0, max: 240, step: 1, unit: 'px', quickOnCanvas: true } as any,
      paddingX: { type: 'number', label: 'Фото: отступ X', default: '', min: 0, max: 240, step: 1, unit: 'px', quickOnCanvas: true } as any,
      mediaFit: {
        type: 'select',
        label: 'Фото: вписать / заполнить',
        default: 'cover',
        options: [
          { label: 'Как в блоке', value: '' },
          { label: 'Заполнить (cover)', value: 'cover' },
          { label: 'Вписать (contain)', value: 'contain' },
          { label: 'Растянуть (fill)', value: 'fill' },
          { label: 'Реальный размер (none)', value: 'none' },
        ],
        quickOnCanvas: true,
      } as any,

      mediaOpacity: {
        type: 'number',
        label: 'Фото: прозрачность',
        default: '',
        min: 0,
        max: 100,
        step: 1,
        unit: '%',
        quickOnCanvas: true,
      } as any,

      mediaOverlayColor: {
        type: 'color',
        label: 'Фото: затемнение (цвет)',
        default: '',
        quickOnCanvas: true,
      },

      mediaOverlayOpacity: {
        type: 'number',
        label: 'Фото: затемнение (прозрачность)',
        default: '',
        min: 0,
        max: 100,
        step: 1,
        unit: '%',
        quickOnCanvas: true,
      } as any,
    },
  }
}

function pickElements(keys: string[], source: Record<string, OverrideElementDefinition>) {
  const out: Record<string, OverrideElementDefinition> = {}
  for (const k of keys) {
    if (source[k]) out[k] = source[k]
  }
  return out
}

function commonHeaderTextElements(): Record<string, OverrideElementDefinition> {
  return {
    kicker: makeTextElement({ key: 'kicker', role: 'caption', label: 'Кикер', group: 'Текст', icon: 'fa-text-height', tags: ['Текст'] }),
    title: makeTextElement({ key: 'title', role: 'heading', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
    subtitle: makeTextElement({ key: 'subtitle', role: 'subheading', label: 'Подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
  }
}

function commonSliderElements(): Record<string, OverrideElementDefinition> {
  return {
    ...commonHeaderTextElements(),
    slideMeta: makeTextElement({ key: 'slideMeta', label: 'Мета в слайдах', group: 'Слайды', icon: 'fa-circle-info', tags: ['Текст', 'Слайд'] }),
    slideTitle: makeTextElement({ key: 'slideTitle', label: 'Заголовок в слайдах', group: 'Слайды', icon: 'fa-heading', tags: ['Текст', 'Слайд'] }),
    slideSubtitle: makeTextElement({ key: 'slideSubtitle', label: 'Подзаголовок в слайдах', group: 'Слайды', icon: 'fa-align-left', tags: ['Текст', 'Слайд'] }),
    slideButton: makeButtonElement({ key: 'slideButton', label: 'Кнопка в слайдах', group: 'Слайды', icon: 'fa-circle-play', tags: ['Кнопка', 'Слайд'] }),
  }
}

function commonSliderEntry(): BlockOverridesRegistryEntry {
  return {
    order: ['kicker', 'title', 'subtitle', 'slideMeta', 'slideTitle', 'slideSubtitle', 'slideButton'],
    normalize: normalizeElementsOnly,
    elements: commonSliderElements(),
  }
}

const PRODUCTS_CATALOG_ELEMENTS: Record<string, OverrideElementDefinition> = {
  itemBadge: makeTextElement({ key: 'itemBadge', label: 'Бейдж', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
  itemMeta: makeTextElement({ key: 'itemMeta', label: 'Мета (цена)', group: 'Карточки', icon: 'fa-circle-info', tags: ['Текст', 'Карточка'] }),
  itemTitle: makeTextElement({ key: 'itemTitle', label: 'Заголовок карточки', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
  itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Подзаголовок карточки', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
  itemButton: makeButtonElement({ key: 'itemButton', label: 'Кнопка карточки', group: 'Карточки', icon: 'fa-link', tags: ['Кнопка', 'Карточка'] }),
}

function productsCatalogEntry(keys: string[] = ['itemBadge', 'itemMeta', 'itemTitle', 'itemSubtitle', 'itemButton']): BlockOverridesRegistryEntry {
  return {
    order: ['kicker', 'title', 'subtitle', ...keys],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      ...pickElements(keys, PRODUCTS_CATALOG_ELEMENTS),
    },
  }
}

function productCardEntry(keys: string[] = ['itemBadge', 'itemMeta', 'itemTitle', 'itemSubtitle', 'itemButton']): BlockOverridesRegistryEntry {
  return {
    order: [...keys],
    normalize: normalizeElementsOnly,
    elements: {
      ...pickElements(keys, PRODUCTS_CATALOG_ELEMENTS),
    },
  }
}

const ADVANTAGES_MAGAZINE_ELEMENTS: Record<string, OverrideElementDefinition> = {
  itemBadge: makeTextElement({ key: 'itemBadge', label: 'Бейдж', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
  itemLabel: makeTextElement({ key: 'itemLabel', label: 'Лейбл', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
  itemMeta: makeTextElement({ key: 'itemMeta', label: 'Мета', group: 'Карточки', icon: 'fa-circle-info', tags: ['Текст', 'Карточка'] }),
  itemTitle: makeTextElement({ key: 'itemTitle', label: 'Заголовок карточки', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
  itemText: makeTextElement({ key: 'itemText', label: 'Текст карточки', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
  itemMetric: makeTextElement({ key: 'itemMetric', label: 'Метрика', group: 'Карточки', icon: 'fa-chart-simple', tags: ['Текст', 'Карточка'] }),
  itemResult: makeTextElement({ key: 'itemResult', label: 'Результат', group: 'Карточки', icon: 'fa-chart-line', tags: ['Текст', 'Карточка'] }),
  itemName: makeTextElement({ key: 'itemName', label: 'Имя', group: 'Карточки', icon: 'fa-user', tags: ['Текст', 'Карточка'] }),
  itemRole: makeTextElement({ key: 'itemRole', label: 'Должность', group: 'Карточки', icon: 'fa-id-badge', tags: ['Текст', 'Карточка'] }),
  itemFeature: makeTextElement({ key: 'itemFeature', label: 'Пункт списка', group: 'Карточки', icon: 'fa-list-check', tags: ['Текст', 'Карточка'] }),
  itemCta: makeTextElement({ key: 'itemCta', label: 'CTA', group: 'Карточки', icon: 'fa-link', tags: ['Кнопка', 'Текст'] }),
  quote: makeTextElement({ key: 'quote', label: 'Цитата', group: 'Цитаты', icon: 'fa-quote-left', tags: ['Текст', 'Цитата'] }),
  quoteAuthor: makeTextElement({ key: 'quoteAuthor', label: 'Автор цитаты', group: 'Цитаты', icon: 'fa-user', tags: ['Текст', 'Цитата'] }),
  accentHint: makeTextElement({ key: 'accentHint', label: 'Акцентный текст', group: 'Текст', icon: 'fa-highlighter', tags: ['Текст'] }),
  metricValue: makeTextElement({ key: 'metricValue', label: 'Метрика: значение', group: 'Метрики', icon: 'fa-chart-simple', tags: ['Текст', 'Метрика'] }),
  metricLabel: makeTextElement({ key: 'metricLabel', label: 'Метрика: подпись', group: 'Метрики', icon: 'fa-chart-bar', tags: ['Текст', 'Метрика'] }),
  metricText: makeTextElement({ key: 'metricText', label: 'Метрика: текст', group: 'Метрики', icon: 'fa-align-left', tags: ['Текст', 'Метрика'] }),
  beforeTitle: makeTextElement({ key: 'beforeTitle', label: 'До: заголовок', group: 'До / После', icon: 'fa-left-right', tags: ['Текст'] }),
  beforeSubtitle: makeTextElement({ key: 'beforeSubtitle', label: 'До: подзаголовок', group: 'До / После', icon: 'fa-left-right', tags: ['Текст'] }),
  beforeItemText: makeTextElement({ key: 'beforeItemText', label: 'До: пункт', group: 'До / После', icon: 'fa-list', tags: ['Текст'] }),
  afterTitle: makeTextElement({ key: 'afterTitle', label: 'После: заголовок', group: 'До / После', icon: 'fa-left-right', tags: ['Текст'] }),
  afterSubtitle: makeTextElement({ key: 'afterSubtitle', label: 'После: подзаголовок', group: 'До / После', icon: 'fa-left-right', tags: ['Текст'] }),
  afterItemText: makeTextElement({ key: 'afterItemText', label: 'После: пункт', group: 'До / После', icon: 'fa-list', tags: ['Текст'] }),
  advantageLabel: makeTextElement({ key: 'advantageLabel', label: 'Выгода: лейбл', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
  advantageMetric: makeTextElement({ key: 'advantageMetric', label: 'Выгода: метрика', group: 'Карточки', icon: 'fa-chart-line', tags: ['Текст', 'Карточка'] }),
  advantageTitle: makeTextElement({ key: 'advantageTitle', label: 'Выгода: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
  advantageText: makeTextElement({ key: 'advantageText', label: 'Выгода: текст', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
  quoteText: makeTextElement({ key: 'quoteText', label: 'Отзыв: текст', group: 'Цитаты', icon: 'fa-quote-left', tags: ['Текст', 'Цитата'] }),
  quoteAuthorName: makeTextElement({ key: 'quoteAuthorName', label: 'Отзыв: имя', group: 'Цитаты', icon: 'fa-user', tags: ['Текст', 'Цитата'] }),
  quoteAuthorRole: makeTextElement({ key: 'quoteAuthorRole', label: 'Отзыв: роль', group: 'Цитаты', icon: 'fa-id-badge', tags: ['Текст', 'Цитата'] }),
  itemStep: makeTextElement({ key: 'itemStep', label: 'Шаг', group: 'Карточки', icon: 'fa-shoe-prints', tags: ['Текст', 'Карточка'] }),
  statPrefix: makeTextElement({ key: 'statPrefix', label: 'Статистика: префикс', group: 'Метрики', icon: 'fa-plus', tags: ['Текст', 'Метрика'] }),
  statValue: makeTextElement({ key: 'statValue', label: 'Статистика: значение', group: 'Метрики', icon: 'fa-chart-simple', tags: ['Текст', 'Метрика'] }),
  statSuffix: makeTextElement({ key: 'statSuffix', label: 'Статистика: суффикс', group: 'Метрики', icon: 'fa-percent', tags: ['Текст', 'Метрика'] }),
  statLabel: makeTextElement({ key: 'statLabel', label: 'Статистика: подпись', group: 'Метрики', icon: 'fa-chart-bar', tags: ['Текст', 'Метрика'] }),
}

function advantagesMagazineEntry(keys: string[]): BlockOverridesRegistryEntry {
  return {
    order: ['kicker', 'title', 'subtitle', ...keys],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      ...pickElements(keys, ADVANTAGES_MAGAZINE_ELEMENTS),
    },
  }
}

const ABOUT_PHOTO_TEXT_ELEMENTS: Record<string, OverrideElementDefinition> = {
  eyebrow: makeTextElement({ key: 'eyebrow', label: 'Надзаголовок', group: 'Текст', icon: 'fa-text-height', tags: ['Текст'] }),
  text: makeTextElement({ key: 'text', label: 'Текст', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
  bulletText: makeTextElement({ key: 'bulletText', label: 'Пункт списка', group: 'Список', icon: 'fa-list-check', tags: ['Текст'] }),
  factValue: makeTextElement({ key: 'factValue', label: 'Факт: значение', group: 'Факты', icon: 'fa-chart-simple', tags: ['Текст'] }),
  factLabel: makeTextElement({ key: 'factLabel', label: 'Факт: подпись', group: 'Факты', icon: 'fa-tag', tags: ['Текст'] }),
  ctaButton: makeButtonElement({ key: 'ctaButton', label: 'Кнопка CTA', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
}

const ABOUT_NUMBERS_ELEMENTS: Record<string, OverrideElementDefinition> = {
  itemValue: makeTextElement({ key: 'itemValue', label: 'Цифра: значение', group: 'Цифры', icon: 'fa-chart-simple', tags: ['Текст'] }),
  itemLabel: makeTextElement({ key: 'itemLabel', label: 'Цифра: подпись', group: 'Цифры', icon: 'fa-tag', tags: ['Текст'] }),
  itemHint: makeTextElement({ key: 'itemHint', label: 'Цифра: пояснение', group: 'Цифры', icon: 'fa-align-left', tags: ['Текст'] }),
}

const TEXT_ELEMENTS: Record<string, OverrideElementDefinition> = {
  kicker: makeTextElement({ key: 'kicker', label: 'Кикер', group: 'Текст', icon: 'fa-text-height', tags: ['Текст'] }),
  title: makeTextElement({ key: 'title', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
  subtitle: makeTextElement({ key: 'subtitle', label: 'Подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
  intro: makeTextElement({ key: 'intro', label: 'Вступление', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
  lead: makeTextElement({ key: 'lead', label: 'Лид / подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
  body: makeTextElement({ key: 'body', label: 'Основной текст', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),

  metaLeft: makeTextElement({ key: 'metaLeft', label: 'Мета слева', group: 'Мета', icon: 'fa-circle-info', tags: ['Текст'] }),
  metaRight: makeTextElement({ key: 'metaRight', label: 'Мета справа', group: 'Мета', icon: 'fa-circle-info', tags: ['Текст'] }),
  coverCaption: makeTextElement({ key: 'coverCaption', label: 'Обложка: подпись', group: 'Мета', icon: 'fa-image', tags: ['Текст'] }),
  inlineCaption: makeTextElement({ key: 'inlineCaption', label: 'Вставка: подпись к фото', group: 'Мета', icon: 'fa-image', tags: ['Текст'] }),

  calloutTitle: makeTextElement({ key: 'calloutTitle', label: 'Врезка: заголовок', group: 'Врезка', icon: 'fa-circle-info', tags: ['Текст'] }),
  calloutText: makeTextElement({ key: 'calloutText', label: 'Врезка: текст', group: 'Врезка', icon: 'fa-align-left', tags: ['Текст'] }),

  factLabel: makeTextElement({ key: 'factLabel', label: 'Факт: подпись', group: 'Факты', icon: 'fa-tag', tags: ['Текст'] }),
  factValue: makeTextElement({ key: 'factValue', label: 'Факт: значение', group: 'Факты', icon: 'fa-chart-simple', tags: ['Текст'] }),
  factText: makeTextElement({ key: 'factText', label: 'Факт: пояснение', group: 'Факты', icon: 'fa-align-left', tags: ['Текст'] }),

  personName: makeTextElement({ key: 'personName', label: 'Персона: имя', group: 'Автор', icon: 'fa-user', tags: ['Текст'] }),
  personRole: makeTextElement({ key: 'personRole', label: 'Персона: роль', group: 'Автор', icon: 'fa-id-badge', tags: ['Текст'] }),

  qaQuestion: makeTextElement({ key: 'qaQuestion', label: 'Q&A: вопрос', group: 'Q&A', icon: 'fa-circle-question', tags: ['Текст'] }),
  qaAnswer: makeTextElement({ key: 'qaAnswer', label: 'Q&A: ответ', group: 'Q&A', icon: 'fa-comment-dots', tags: ['Текст'] }),

  noteTitle: makeTextElement({ key: 'noteTitle', label: 'Заметки: заголовок', group: 'Заметки', icon: 'fa-note-sticky', tags: ['Текст'] }),
  noteText: makeTextElement({ key: 'noteText', label: 'Заметки: текст', group: 'Заметки', icon: 'fa-align-left', tags: ['Текст'] }),
  caption: makeTextElement({ key: 'caption', label: 'Подпись к фото', group: 'Мета', icon: 'fa-image', tags: ['Текст'] }),
  credit: makeTextElement({ key: 'credit', label: 'Кредит (автор фото)', group: 'Мета', icon: 'fa-camera', tags: ['Текст'] }),
  pullQuote: makeTextElement({ key: 'pullQuote', label: 'Выносная цитата', group: 'Цитаты', icon: 'fa-quote-left', tags: ['Текст', 'Цитата'] }),
  pullQuoteAuthor: makeTextElement({ key: 'pullQuoteAuthor', label: 'Автор цитаты', group: 'Цитаты', icon: 'fa-user', tags: ['Текст', 'Цитата'] }),

  authorName: makeTextElement({ key: 'authorName', label: 'Автор: имя', group: 'Автор', icon: 'fa-user', tags: ['Текст'] }),
  authorRole: makeTextElement({ key: 'authorRole', label: 'Автор: роль', group: 'Автор', icon: 'fa-id-badge', tags: ['Текст'] }),
  authorBio: makeTextElement({ key: 'authorBio', label: 'Автор: био', group: 'Автор', icon: 'fa-align-left', tags: ['Текст'] }),
  authorNote: makeTextElement({ key: 'authorNote', label: 'Автор: заметка', group: 'Автор', icon: 'fa-circle-info', tags: ['Текст'] }),

  menuTitle: makeTextElement({ key: 'menuTitle', label: 'Навигация: заголовок', group: 'Навигация', icon: 'fa-list', tags: ['Текст'] }),
  menuLink: makeTextElement({ key: 'menuLink', label: 'Навигация: ссылка', group: 'Навигация', icon: 'fa-link', tags: ['Текст'] }),
  rubricChip: makeTextElement({ key: 'rubricChip', label: 'Рубрики: чип', group: 'Навигация', icon: 'fa-tags', tags: ['Текст'] }),

  cardTitle: makeTextElement({ key: 'cardTitle', label: 'Карточки: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст'] }),
  cardText: makeTextElement({ key: 'cardText', label: 'Карточки: текст', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст'] }),

  leadNoteTitle: makeTextElement({ key: 'leadNoteTitle', label: 'Врезка: заголовок', group: 'Врезка', icon: 'fa-circle-info', tags: ['Текст'] }),
  leadNoteText: makeTextElement({ key: 'leadNoteText', label: 'Врезка: текст', group: 'Врезка', icon: 'fa-align-left', tags: ['Текст'] }),
  asideTitle: makeTextElement({ key: 'asideTitle', label: 'Сайдбар: заголовок', group: 'Врезка', icon: 'fa-circle-info', tags: ['Текст'] }),
  asideText: makeTextElement({ key: 'asideText', label: 'Сайдбар: текст', group: 'Врезка', icon: 'fa-align-left', tags: ['Текст'] }),

  itemTitle: makeTextElement({ key: 'itemTitle', label: 'Пункты: заголовок', group: 'Список', icon: 'fa-heading', tags: ['Текст'] }),
  itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Пункты: подзаголовок', group: 'Список', icon: 'fa-align-left', tags: ['Текст'] }),
  itemText: makeTextElement({ key: 'itemText', label: 'Пункты: текст', group: 'Список', icon: 'fa-list-check', tags: ['Текст'] }),
  primary: makeTextElement({ key: 'primary', label: 'Акцент: основной', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
  secondary: makeTextElement({ key: 'secondary', label: 'Акцент: второй', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
  note: makeTextElement({ key: 'note', label: 'Примечание', group: 'Текст', icon: 'fa-circle-info', tags: ['Текст'] }),
  main: makeTextElement({ key: 'main', label: 'Главный тезис', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
  sub: makeTextElement({ key: 'sub', label: 'Уточнение', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
  chipText: makeTextElement({ key: 'chipText', label: 'Чипы: текст', group: 'Список', icon: 'fa-tags', tags: ['Текст'] }),
}

const FAQ_ELEMENTS: Record<string, OverrideElementDefinition> = {
  itemTitle: makeTextElement({ key: 'itemTitle', label: 'Вопрос', group: 'FAQ', icon: 'fa-circle-question', tags: ['Текст', 'FAQ'] }),
  itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Ответ', group: 'FAQ', icon: 'fa-comment-dots', tags: ['Текст', 'FAQ'] }),
  caption: makeTextElement({ key: 'caption', label: 'Подпись к фото', group: 'Мета', icon: 'fa-image', tags: ['Текст'] }),
  asideTitle: makeTextElement({ key: 'asideTitle', label: 'Сайдбар: заголовок', group: 'Врезка', icon: 'fa-circle-info', tags: ['Текст'] }),
  asideText: makeTextElement({ key: 'asideText', label: 'Сайдбар: текст', group: 'Врезка', icon: 'fa-align-left', tags: ['Текст'] }),
  footnote: makeTextElement({ key: 'footnote', label: 'Сноска', group: 'Мета', icon: 'fa-circle-info', tags: ['Текст'] }),
}

const FORM_PROJECT_ELEMENTS: Record<string, OverrideElementDefinition> = {
  title: makeTextElement({ key: 'title', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст', 'Форма'] }),
  text: makeTextElement({ key: 'text', label: 'Текст', group: 'Текст', icon: 'fa-align-left', tags: ['Текст', 'Форма'] }),

  fieldLabel: makeTextElement({ key: 'fieldLabel', label: 'Поля: лейблы', group: 'Поля', icon: 'fa-tag', tags: ['Текст', 'Форма'] }),
  fieldInput: makeTextElement({ key: 'fieldInput', label: 'Поля: ввод', group: 'Поля', icon: 'fa-keyboard', tags: ['Текст', 'Форма'] }),

  consentText: makeTextElement({ key: 'consentText', label: 'Согласие', group: 'Поля', icon: 'fa-circle-check', tags: ['Текст', 'Форма'] }),

  submitButton: makeButtonElement({ key: 'submitButton', label: 'Кнопка отправки', group: 'Кнопки', icon: 'fa-paper-plane', tags: ['Кнопка', 'Форма'] }),
  submitButtonText: makeTextElement({ key: 'submitButtonText', label: 'Кнопка: текст', group: 'Кнопки', icon: 'fa-font', tags: ['Текст', 'Кнопка', 'Форма'] }),

  successTitle: makeTextElement({ key: 'successTitle', label: 'Успех: заголовок', group: 'Успех', icon: 'fa-circle-check', tags: ['Текст', 'Форма'] }),
  successText: makeTextElement({ key: 'successText', label: 'Успех: текст', group: 'Успех', icon: 'fa-align-left', tags: ['Текст', 'Форма'] }),
}

const CALC_ELEMENTS: Record<string, OverrideElementDefinition> = {
  title: makeTextElement({ key: 'title', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст', 'Калькулятор'] }),
  subtitle: makeTextElement({ key: 'subtitle', label: 'Подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст', 'Калькулятор'] }),

  inputLabel: makeTextElement({ key: 'inputLabel', label: 'Поля: лейблы', group: 'Поля', icon: 'fa-tag', tags: ['Текст', 'Калькулятор'] }),
  inputField: makeTextElement({ key: 'inputField', label: 'Поля: ввод', group: 'Поля', icon: 'fa-keyboard', tags: ['Текст', 'Калькулятор'] }),
  optionChip: makeTextElement({ key: 'optionChip', label: 'Опции (чипы)', group: 'Опции', icon: 'fa-toggle-on', tags: ['Текст', 'Калькулятор'] }),

  itemTitle: makeTextElement({ key: 'itemTitle', label: 'Позиции: заголовок', group: 'Позиции', icon: 'fa-heading', tags: ['Текст', 'Калькулятор'] }),
  itemMeta: makeTextElement({ key: 'itemMeta', label: 'Позиции: мета', group: 'Позиции', icon: 'fa-circle-info', tags: ['Текст', 'Калькулятор'] }),
  itemToggle: makeTextElement({ key: 'itemToggle', label: 'Позиции: переключатель', group: 'Позиции', icon: 'fa-toggle-on', tags: ['Текст', 'Калькулятор'] }),
  qtyLabel: makeTextElement({ key: 'qtyLabel', label: 'Количество / подписи', group: 'Позиции', icon: 'fa-hashtag', tags: ['Текст', 'Калькулятор'] }),
  lineTotal: makeTextElement({ key: 'lineTotal', label: 'Позиции: итог', group: 'Позиции', icon: 'fa-coins', tags: ['Текст', 'Калькулятор'] }),

  metricLabel: makeTextElement({ key: 'metricLabel', label: 'Метрики: подписи', group: 'Метрики', icon: 'fa-chart-bar', tags: ['Текст', 'Калькулятор'] }),
  metricValue: makeTextElement({ key: 'metricValue', label: 'Метрики: значения', group: 'Метрики', icon: 'fa-chart-simple', tags: ['Текст', 'Калькулятор'] }),

  noteText: makeTextElement({ key: 'noteText', label: 'Пояснение под формой', group: 'Текст', icon: 'fa-circle-info', tags: ['Текст', 'Калькулятор'] }),

  ctaButton1: makeButtonElement({ key: 'ctaButton1', label: 'Кнопка 1', group: 'Кнопки', icon: 'fa-phone', tags: ['Кнопка', 'Калькулятор'] }),
  ctaButton2: makeButtonElement({ key: 'ctaButton2', label: 'Кнопка 2', group: 'Кнопки', icon: 'fa-paper-plane', tags: ['Кнопка', 'Калькулятор'] }),

  totalLabel: makeTextElement({ key: 'totalLabel', label: 'Итог: подпись', group: 'Итог', icon: 'fa-tag', tags: ['Текст', 'Калькулятор'] }),
  totalValue: makeTextElement({ key: 'totalValue', label: 'Итог: сумма', group: 'Итог', icon: 'fa-coins', tags: ['Текст', 'Калькулятор'] }),
  breakdown: makeTextElement({ key: 'breakdown', label: 'Итог: детализация', group: 'Итог', icon: 'fa-list', tags: ['Текст', 'Калькулятор'] }),
  note: makeTextElement({ key: 'note', label: 'Итог: примечание', group: 'Итог', icon: 'fa-circle-info', tags: ['Текст', 'Калькулятор'] }),

  howToTitle: makeTextElement({ key: 'howToTitle', label: 'Подсказка: заголовок', group: 'Подсказка', icon: 'fa-circle-question', tags: ['Текст', 'Калькулятор'] }),
  howToText: makeTextElement({ key: 'howToText', label: 'Подсказка: текст', group: 'Подсказка', icon: 'fa-align-left', tags: ['Текст', 'Калькулятор'] }),
}

function formProjectEntry(keys: string[]): BlockOverridesRegistryEntry {
  return {
    order: keys,
    normalize: normalizeElementsOnly,
    elements: pickElements(keys, FORM_PROJECT_ELEMENTS),
  }
}

function calcEntry(keys: string[]): BlockOverridesRegistryEntry {
  return {
    order: keys,
    normalize: normalizeElementsOnly,
    elements: pickElements(keys, CALC_ELEMENTS),
  }
}

function faqEntry(keys: string[]): BlockOverridesRegistryEntry {
  return {
    order: ['kicker', 'title', 'subtitle', ...keys],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      ...pickElements(keys, FAQ_ELEMENTS),
    },
  }
}

const PRICING_ELEMENTS: Record<string, OverrideElementDefinition> = {
  title: makeTextElement({ key: 'title', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст', 'Прайсинг'] }),
  subtitle: makeTextElement({ key: 'subtitle', label: 'Подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст', 'Прайсинг'] }),
  billingHint: makeTextElement({ key: 'billingHint', label: 'Подсказка биллинга', group: 'Текст', icon: 'fa-circle-info', tags: ['Текст', 'Прайсинг'] }),

  planName: makeTextElement({ key: 'planName', label: 'План: название', group: 'Планы', icon: 'fa-tag', tags: ['Текст', 'Прайсинг'] }),
  planDescription: makeTextElement({ key: 'planDescription', label: 'План: описание', group: 'Планы', icon: 'fa-align-left', tags: ['Текст', 'Прайсинг'] }),
  planBadge: makeTextElement({ key: 'planBadge', label: 'План: бейдж', group: 'Планы', icon: 'fa-tag', tags: ['Текст', 'Прайсинг'] }),

  priceText: makeTextElement({ key: 'priceText', label: 'Цена', group: 'Цены', icon: 'fa-coins', tags: ['Текст', 'Прайсинг'] }),
  oldPriceText: makeTextElement({ key: 'oldPriceText', label: 'Старая цена', group: 'Цены', icon: 'fa-tags', tags: ['Текст', 'Прайсинг'] }),
  priceNote: makeTextElement({ key: 'priceNote', label: 'Примечание к цене', group: 'Цены', icon: 'fa-circle-info', tags: ['Текст', 'Прайсинг'] }),

  featureItem: makeTextElement({ key: 'featureItem', label: 'Пункт списка', group: 'Список', icon: 'fa-list-check', tags: ['Текст', 'Прайсинг'] }),

  rowGroupLabel: makeTextElement({ key: 'rowGroupLabel', label: 'Группа строк', group: 'Таблица', icon: 'fa-layer-group', tags: ['Текст', 'Прайсинг'] }),
  rowLabel: makeTextElement({ key: 'rowLabel', label: 'Лейбл строки', group: 'Таблица', icon: 'fa-list', tags: ['Текст', 'Прайсинг'] }),
  rowHint: makeTextElement({ key: 'rowHint', label: 'Подсказка строки', group: 'Таблица', icon: 'fa-circle-info', tags: ['Текст', 'Прайсинг'] }),
  cellText: makeTextElement({ key: 'cellText', label: 'Текст в ячейках', group: 'Таблица', icon: 'fa-font', tags: ['Текст', 'Прайсинг'] }),

  ctaButton: makeButtonElement({ key: 'ctaButton', label: 'Кнопка CTA', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка', 'Прайсинг'] }),
  ctaButtonText: makeTextElement({ key: 'ctaButtonText', label: 'Кнопка: текст', group: 'Кнопки', icon: 'fa-font', tags: ['Текст', 'Кнопка', 'Прайсинг'] }),

  itemTitle: makeTextElement({ key: 'itemTitle', label: 'Позиции: заголовок', group: 'Калькулятор', icon: 'fa-heading', tags: ['Текст', 'Прайсинг'] }),
  itemMeta: makeTextElement({ key: 'itemMeta', label: 'Позиции: описание', group: 'Калькулятор', icon: 'fa-circle-info', tags: ['Текст', 'Прайсинг'] }),
  qtyLabel: makeTextElement({ key: 'qtyLabel', label: 'Количество: подпись', group: 'Калькулятор', icon: 'fa-hashtag', tags: ['Текст', 'Прайсинг'] }),
  lineTotal: makeTextElement({ key: 'lineTotal', label: 'Позиции: суммы', group: 'Калькулятор', icon: 'fa-coins', tags: ['Текст', 'Прайсинг'] }),
  totalLabel: makeTextElement({ key: 'totalLabel', label: 'Итого: подпись', group: 'Калькулятор', icon: 'fa-tag', tags: ['Текст', 'Прайсинг'] }),
  totalValue: makeTextElement({ key: 'totalValue', label: 'Итого: сумма', group: 'Калькулятор', icon: 'fa-coins', tags: ['Текст', 'Прайсинг'] }),
  breakdown: makeTextElement({ key: 'breakdown', label: 'Итого: детализация', group: 'Калькулятор', icon: 'fa-list', tags: ['Текст', 'Прайсинг'] }),
  noteText: makeTextElement({ key: 'noteText', label: 'Примечание', group: 'Калькулятор', icon: 'fa-circle-info', tags: ['Текст', 'Прайсинг'] }),
}

function pricingEntry(keys: string[]): BlockOverridesRegistryEntry {
  return {
    order: keys,
    normalize: normalizeElementsOnly,
    elements: pickElements(keys, PRICING_ELEMENTS),
  }
}

const CONTACTS_ELEMENTS: Record<string, OverrideElementDefinition> = {
  kicker: makeTextElement({ key: 'kicker', label: 'Кикер', group: 'Текст', icon: 'fa-text-height', tags: ['Текст', 'Контакты'] }),
  title: makeTextElement({ key: 'title', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст', 'Контакты'] }),
  subtitle: makeTextElement({ key: 'subtitle', label: 'Подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст', 'Контакты'] }),

  contactLabel: makeTextElement({ key: 'contactLabel', label: 'Подписи (лейблы)', group: 'Контакты', icon: 'fa-tag', tags: ['Текст', 'Контакты'] }),
  contactValue: makeTextElement({ key: 'contactValue', label: 'Значения', group: 'Контакты', icon: 'fa-font', tags: ['Текст', 'Контакты'] }),
  note: makeTextElement({ key: 'note', label: 'Примечание', group: 'Контакты', icon: 'fa-circle-info', tags: ['Текст', 'Контакты'] }),

  ctaButton: makeButtonElement({ key: 'ctaButton', label: 'Кнопка (ссылка офиса)', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка', 'Контакты'] }),
  ctaButtonText: makeTextElement({ key: 'ctaButtonText', label: 'Кнопка: текст', group: 'Кнопки', icon: 'fa-font', tags: ['Текст', 'Кнопка', 'Контакты'] }),

  mapLink: makeTextElement({ key: 'mapLink', label: 'Ссылка «Открыть на карте»', group: 'Карта', icon: 'fa-map', tags: ['Текст', 'Контакты'] }),

  requisitesTitle: makeTextElement({ key: 'requisitesTitle', label: 'Реквизиты: заголовок', group: 'Реквизиты', icon: 'fa-building', tags: ['Текст', 'Контакты'] }),
  requisiteLabel: makeTextElement({ key: 'requisiteLabel', label: 'Реквизиты: подписи', group: 'Реквизиты', icon: 'fa-tag', tags: ['Текст', 'Контакты'] }),
  requisiteValue: makeTextElement({ key: 'requisiteValue', label: 'Реквизиты: значения', group: 'Реквизиты', icon: 'fa-font', tags: ['Текст', 'Контакты'] }),
  requisitesNote: makeTextElement({ key: 'requisitesNote', label: 'Реквизиты: примечание', group: 'Реквизиты', icon: 'fa-circle-info', tags: ['Текст', 'Контакты'] }),

  officeCardTitle: makeTextElement({ key: 'officeCardTitle', label: 'Офисы: заголовок карточки', group: 'Офисы', icon: 'fa-building', tags: ['Текст', 'Контакты'] }),
  officeCardAddress: makeTextElement({ key: 'officeCardAddress', label: 'Офисы: адрес карточки', group: 'Офисы', icon: 'fa-location-dot', tags: ['Текст', 'Контакты'] }),
}

function contactsEntry(keys: string[]): BlockOverridesRegistryEntry {
  return {
    order: keys,
    normalize: normalizeElementsOnly,
    elements: pickElements(keys, CONTACTS_ELEMENTS),
  }
}

function textEntry(keys: string[]): BlockOverridesRegistryEntry {
  return {
    order: keys,
    normalize: normalizeElementsOnly,
    elements: pickElements(keys, TEXT_ELEMENTS),
  }
}

function aboutNumbersEntry(keys: string[]): BlockOverridesRegistryEntry {
  return {
    order: ['kicker', 'title', 'subtitle', ...keys],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      ...pickElements(keys, ABOUT_NUMBERS_ELEMENTS),
    },
  }
}

function aboutPhotoTextEntry(keys: string[]): BlockOverridesRegistryEntry {
  return {
    order: ['kicker', 'title', 'subtitle', ...keys],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      ...pickElements(keys, ABOUT_PHOTO_TEXT_ELEMENTS),
    },
  }
}

function commonHeroElements(): Record<string, OverrideElementDefinition> {
  return {
    kicker: {
      label: 'Кикер',
      role: 'caption',
      group: 'Текст',
      icon: 'fa-text-height',
      tags: ['Текст'],
      preview: (values) => (values.color ? `цвет: ${values.color}` : ''),
      fields: {
        fontSizePx: { type: 'number', label: 'Размер', default: '', min: 8, max: 160, step: 1, unit: 'px', quickOnCanvas: true },
        color: { type: 'color', label: 'Цвет', default: '', quickOnCanvas: true },
        weight: { type: 'number', label: 'Жирность', default: '', min: 100, max: 900, step: 50, quickOnCanvas: true },
        letterSpacing: {
          type: 'number',
          label: 'Межбуквенный интервал',
          default: '',
          min: -0.2,
          max: 0.2,
          step: 0.01,
          unit: 'em',
          quickOnCanvas: true,
        },
        lineHeight: { type: 'number', label: 'Межстрочный интервал', default: '', min: 0.8, max: 2, step: 0.05, quickOnCanvas: true },
      },
    },
    title: {
      label: 'Заголовок',
      role: 'heading',
      group: 'Текст',
      icon: 'fa-heading',
      tags: ['Текст'],
      preview: (values) => {
        const parts = [] as string[]
        if (values.color) parts.push(`цвет: ${values.color}`)
        if (values.weight) parts.push(`вес: ${values.weight}`)
        if (values.letterSpacing != null && values.letterSpacing !== '') parts.push(`интервал: ${values.letterSpacing}em`)
        return parts.join(', ')
      },
      fields: {
        fontSizePx: { type: 'number', label: 'Размер', default: '', min: 8, max: 160, step: 1, unit: 'px', quickOnCanvas: true },
        color: { type: 'color', label: 'Цвет', default: '', quickOnCanvas: true },
        weight: { type: 'number', label: 'Жирность', default: '', min: 100, max: 900, step: 50, quickOnCanvas: true },
        letterSpacing: {
          type: 'number',
          label: 'Межбуквенный интервал',
          default: '',
          min: -0.2,
          max: 0.2,
          step: 0.01,
          unit: 'em',
          quickOnCanvas: true,
        },
        lineHeight: { type: 'number', label: 'Межстрочный интервал', default: '', min: 0.8, max: 2, step: 0.05, quickOnCanvas: true },
      },
    },
    subtitle: {
      label: 'Подзаголовок',
      role: 'subheading',
      group: 'Текст',
      icon: 'fa-align-left',
      tags: ['Текст'],
      preview: (values) => {
        const parts = [] as string[]
        if (values.color) parts.push(`цвет: ${values.color}`)
        if (values.lineHeight) parts.push(`интервал: ${values.lineHeight}`)
        return parts.join(', ')
      },
      fields: {
        fontSizePx: { type: 'number', label: 'Размер', default: '', min: 8, max: 160, step: 1, unit: 'px', quickOnCanvas: true },
        color: { type: 'color', label: 'Цвет', default: '', quickOnCanvas: true },
        lineHeight: { type: 'number', label: 'Межстрочный интервал', default: '', min: 0.8, max: 2, step: 0.05, quickOnCanvas: true },
      },
    },
    primaryButton: {
      label: 'Кнопка 1',
      role: 'buttonPrimary',
      group: 'Кнопки',
      icon: 'fa-circle-play',
      tags: ['Кнопка'],
      preview: (values) => {
        const parts = [] as string[]
        if (values.bgColor) parts.push(`фон: ${values.bgColor}`)
        if (values.bgOpacity != null && values.bgOpacity !== '') parts.push(`прозрачность: ${values.bgOpacity}%`)
        if (values.radius != null && values.radius !== '') parts.push(`радиус: ${values.radius}px`)
        return parts.join(', ')
      },
      fields: {
        bgColor: { type: 'color', label: 'Фон', default: '', quickOnCanvas: true },
        bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%', quickOnCanvas: true },
        textColor: { type: 'color', label: 'Текст', default: '', quickOnCanvas: true },
        paddingY: { type: 'number', label: 'Паддинг Y', default: '', min: 0, max: 200, step: 1, unit: 'px', quickOnCanvas: true } as any,
        paddingX: { type: 'number', label: 'Паддинг X', default: '', min: 0, max: 240, step: 1, unit: 'px', quickOnCanvas: true } as any,
        link: { type: 'link', label: 'Ссылка', default: { kind: 'none' }, quickOnCanvas: true },
        borderColor: { type: 'color', label: 'Граница', default: '', quickOnCanvas: true },
        radius: { type: 'number', label: 'Радиус', default: '', min: 0, max: 48, step: 1, unit: 'px', quickOnCanvas: true },
      },
    },
    secondaryButton: {
      label: 'Кнопка 2',
      role: 'buttonSecondary',
      group: 'Кнопки',
      icon: 'fa-circle-dot',
      tags: ['Кнопка'],
      preview: (values) => {
        const parts = [] as string[]
        if (values.borderColor) parts.push(`граница: ${values.borderColor}`)
        if (values.radius != null && values.radius !== '') parts.push(`радиус: ${values.radius}px`)
        return parts.join(', ')
      },
      fields: {
        bgColor: { type: 'color', label: 'Фон', default: '', quickOnCanvas: true },
        bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%', quickOnCanvas: true },
        textColor: { type: 'color', label: 'Текст', default: '', quickOnCanvas: true },
        paddingY: { type: 'number', label: 'Паддинг Y', default: '', min: 0, max: 200, step: 1, unit: 'px', quickOnCanvas: true } as any,
        paddingX: { type: 'number', label: 'Паддинг X', default: '', min: 0, max: 240, step: 1, unit: 'px', quickOnCanvas: true } as any,
        link: { type: 'link', label: 'Ссылка', default: { kind: 'none' }, quickOnCanvas: true },
        borderColor: { type: 'color', label: 'Граница', default: '', quickOnCanvas: true },
        radius: { type: 'number', label: 'Радиус', default: '', min: 0, max: 48, step: 1, unit: 'px', quickOnCanvas: true },
      },
    },
  }
}

function commonHeroEntry(): BlockOverridesRegistryEntry {
  return {
    order: ['kicker', 'title', 'subtitle', 'primaryButton', 'secondaryButton'],
    normalize: normalizeElementsOnly,
    elements: commonHeroElements(),
  }
}

function heroContractTest01Entry(): BlockOverridesRegistryEntry {
  return {
    order: ['kicker', 'title', 'subtitle', 'description', 'primaryButton', 'secondaryButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeroElements(),
      description: makeTextElement({ key: 'description', role: 'body', label: 'Текст (описание)', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
    },
  }
}

function heroBento01Entry(): BlockOverridesRegistryEntry {
  return {
    order: [
      'mainCard',
      'mediaCard',
      'infoCard',
      'kicker',
      'title',
      'subtitle',
      'primaryButton',
      'secondaryButton',
      'featureTitle',
      'featureDesc',
      'statValue',
      'statLabel',
    ],
    normalize: normalizeElementsOnly,
    elements: {
      ...pickElements(['kicker', 'title', 'subtitle', 'primaryButton', 'secondaryButton'], commonHeroElements()),
      mainCard: makeSurfaceElement({ key: 'mainCard', role: 'card', label: 'Карточка: главная', group: 'Карточки', icon: 'fa-square', tags: ['Поверхность', 'Карточка', 'Hero'] }),
      mediaCard: makeSurfaceElement({ key: 'mediaCard', role: 'card', label: 'Карточка: медиа', group: 'Карточки', icon: 'fa-image', tags: ['Поверхность', 'Карточка', 'Медиа'] }),
      infoCard: makeSurfaceElement({ key: 'infoCard', role: 'card', label: 'Карточка: инфо', group: 'Карточки', icon: 'fa-info-circle', tags: ['Поверхность', 'Карточка', 'Инфо'] }),
      featureTitle: makeTextElement({ key: 'featureTitle', role: 'heading', label: 'Фича: заголовок', group: 'Инфо', icon: 'fa-heading', tags: ['Текст', 'Инфо'] }),
      featureDesc: makeTextElement({ key: 'featureDesc', role: 'body', label: 'Фича: описание', group: 'Инфо', icon: 'fa-align-left', tags: ['Текст', 'Инфо'] }),
      statValue: makeTextElement({ key: 'statValue', role: 'heading', label: 'Метрика: значение', group: 'Инфо', icon: 'fa-percentage', tags: ['Текст', 'Инфо'] }),
      statLabel: makeTextElement({ key: 'statLabel', role: 'caption', label: 'Метрика: подпись', group: 'Инфо', icon: 'fa-tag', tags: ['Текст', 'Инфо'] }),
    },
  }
}

function heroSwissComplexEntry(): BlockOverridesRegistryEntry {
  return {
    order: ['kicker', 'title', 'subtitle', 'typingText', 'badge', 'primaryButton', 'secondaryButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeroElements(),
      typingText: makeTextElement({ key: 'typingText', role: 'heading', label: 'Typing текст', group: 'Текст', icon: 'fa-i-cursor', tags: ['Текст'] }),
      badge: makeSurfaceElement({ key: 'badge', role: 'badge', label: 'Бейджи', group: 'Бейджи', icon: 'fa-tag', tags: ['Поверхность', 'Бейдж'] }),
    },
  }
}

function heroSwissSimpleEntry(): BlockOverridesRegistryEntry {
  return {
    order: ['kicker', 'title', 'subtitle', 'primaryButton'],
    normalize: normalizeElementsOnly,
    elements: pickElements(['kicker', 'title', 'subtitle', 'primaryButton'], commonHeroElements()),
  }
}

function heroSplitIllustration01Entry(): BlockOverridesRegistryEntry {
  return {
    order: ['title', 'body', 'primaryButton', 'mediaSurface'],
    normalize: normalizeElementsOnly,
    elements: {
      title: makeTextElement({ key: 'title', role: 'heading', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
      body: makeTextElement({ key: 'body', role: 'body', label: 'Текст', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
      primaryButton: makeButtonElement({ key: 'primaryButton', role: 'buttonPrimary', label: 'CTA кнопка', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
      mediaSurface: makeMediaSurfaceElement({ key: 'mediaSurface', role: 'media', label: 'Медиа: рамка', group: 'Медиа', icon: 'fa-image', tags: ['Поверхность', 'Медиа'] }),
    },
  }
}

function heroReference01Entry(): BlockOverridesRegistryEntry {
  return {
    order: ['badgeSurface', 'badge', 'title', 'subtitle', 'meta', 'feature', 'panel', 'statsValue', 'statsLabel', 'primaryButton', 'secondaryButton', 'mediaSurface'],
    normalize: normalizeElementsOnly,
    elements: {
      badgeSurface: makeSurfaceElement({ key: 'badgeSurface', role: 'badge', label: 'Бейдж: плашка', group: 'Бейдж', icon: 'fa-tag', tags: ['Поверхность', 'Бейдж'] }),
      badge: makeTextElement({ key: 'badge', role: 'badgeText', label: 'Бейдж: текст', group: 'Бейдж', icon: 'fa-tag', tags: ['Текст', 'Бейдж'] }),

      title: makeTextElement({ key: 'title', role: 'heading', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
      subtitle: makeTextElement({ key: 'subtitle', role: 'subheading', label: 'Подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
      meta: makeTextElement({ key: 'meta', role: 'caption', label: 'Мета-строка', group: 'Иконки', icon: 'fa-circle-info', tags: ['Текст', 'Иконки'] }),

      panel: makeSurfaceElement({ key: 'panel', role: 'card', label: 'Карточка пункта', group: 'Плашки', icon: 'fa-square', tags: ['Поверхность'] }),
      feature: makeTextElement({ key: 'feature', role: 'body', label: 'Пункт', group: 'Иконки', icon: 'fa-list-check', tags: ['Текст', 'Иконки'] }),

      statsValue: makeTextElement({ key: 'statsValue', role: 'metricValue', label: 'Метрика: значение', group: 'Метрики', icon: 'fa-chart-simple', tags: ['Текст', 'Метрика'] }),
      statsLabel: makeTextElement({ key: 'statsLabel', role: 'metricLabel', label: 'Метрика: подпись', group: 'Метрики', icon: 'fa-chart-bar', tags: ['Текст', 'Метрика'] }),

      primaryButton: makeButtonElement({ key: 'primaryButton', role: 'buttonPrimary', label: 'Кнопка 1', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
      secondaryButton: makeButtonElement({ key: 'secondaryButton', role: 'buttonSecondary', label: 'Кнопка 2', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),

      mediaSurface: makeMediaSurfaceElement({ key: 'mediaSurface', role: 'media', label: 'Медиа: рамка', group: 'Медиа', icon: 'fa-image', tags: ['Поверхность', 'Медиа'] }),
    },
  }
}

function featuresSwissCards01Entry(): BlockOverridesRegistryEntry {
  return {
    order: ['kicker', 'title', 'subtitle', 'itemCard', 'itemTitle', 'itemText', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemCard: makeSurfaceElement({ key: 'itemCard', role: 'card', label: 'Карточка: поверхность', group: 'Карточки', icon: 'fa-square', tags: ['Поверхность', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', role: 'heading', label: 'Карточка: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemText: makeTextElement({ key: 'itemText', role: 'body', label: 'Карточка: текст', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeButtonElement({ key: 'itemButton', role: 'buttonPrimary', label: 'Карточка: кнопка', group: 'Карточки', icon: 'fa-link', tags: ['Кнопка', 'Карточка'] }),
    },
  }
}




function faqAccordion01OverridesEntry(): BlockOverridesRegistryEntry {
  return {
    order: ['title', 'subtitle', 'itemTitle', 'itemText', 'accordionIcon'],
    normalize: normalizeElementsOnly,
    elements: {
      title: makeTextElement({ key: 'title', role: 'heading', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
      subtitle: makeTextElement({ key: 'subtitle', role: 'subheading', label: 'Подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', role: 'heading', label: 'Вопрос', group: 'Элементы', icon: 'fa-heading', tags: ['Текст'] }),
      itemText: makeTextElement({ key: 'itemText', role: 'body', label: 'Ответ', group: 'Элементы', icon: 'fa-align-left', tags: ['Текст'] }),
      accordionIcon: makeTextElement({ key: 'accordionIcon', role: 'body', label: 'Иконка (шеврон)', group: 'Элементы', icon: 'fa-chevron-down', tags: ['Иконка'] }),
    },
  }
}


function heroSplitImage01OverridesEntry(): BlockOverridesRegistryEntry {
  return {
    order: ["kicker","title","subtitle","panel","mediaSurface","mediaCaption","body","primaryButton","secondaryButton","ctaMeta"],
    normalize: normalizeElementsOnly,
    elements: {
      kicker: makeTextElement({ key: 'kicker', role: 'caption', label: 'Лейбл', group: 'Текст', icon: 'fa-tag', tags: ['Текст'] }),
      title: makeTextElement({ key: 'title', role: 'heading', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
      subtitle: makeTextElement({ key: 'subtitle', role: 'subheading', label: 'Подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
      panel: makeSurfaceElement({ key: 'panel', role: 'card', label: 'Панель (контейнер)', group: 'Поверхности', icon: 'fa-square', tags: ['Поверхность'] }),
      mediaSurface: makeMediaSurfaceElement({ key: 'mediaSurface', role: 'media', label: 'Медиа: контейнер', group: 'Медиа', icon: 'fa-image', tags: ['Поверхность', 'Медиа'] }),
      mediaCaption: makeTextElement({ key: 'mediaCaption', role: 'caption', label: 'Медиа: подпись', group: 'Медиа', icon: 'fa-image', tags: ['Текст', 'Медиа'] }),
      body: makeTextElement({ key: 'body', role: 'body', label: 'Текст', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
      primaryButton: makeButtonElement({ key: 'primaryButton', role: 'buttonPrimary', label: 'Кнопка 1', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
      secondaryButton: makeButtonElement({ key: 'secondaryButton', role: 'buttonSecondary', label: 'Кнопка 2', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
      ctaMeta: makeTextElement({ key: 'ctaMeta', role: 'caption', label: 'CTA: подпись', group: 'CTA', icon: 'fa-circle-info', tags: ['Текст', 'CTA'] }),
    },
  }
}


function aboutTeamSpread01OverridesEntry(): BlockOverridesRegistryEntry {
  return {
    order: ["title","subtitle","panel","mediaSurface","body","itemSurface","itemTitle","itemText","itemMeta","itemButton","primaryButton","secondaryButton"],
    normalize: normalizeElementsOnly,
    elements: {
      title: makeTextElement({ key: 'title', role: 'heading', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
      subtitle: makeTextElement({ key: 'subtitle', role: 'subheading', label: 'Подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
      panel: makeSurfaceElement({ key: 'panel', role: 'card', label: 'Панель (контейнер)', group: 'Поверхности', icon: 'fa-square', tags: ['Поверхность'] }),
      mediaSurface: makeMediaSurfaceElement({ key: 'mediaSurface', role: 'media', label: 'Медиа: контейнер', group: 'Медиа', icon: 'fa-image', tags: ['Поверхность', 'Медиа'] }),
      body: makeTextElement({ key: 'body', role: 'body', label: 'Текст', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
      itemSurface: makeSurfaceElement({ key: 'itemSurface', role: 'card', label: 'Элемент: контейнер', group: 'Элементы', icon: 'fa-square', tags: ['Поверхность', 'Элемент'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', role: 'heading', label: 'Элемент: заголовок', group: 'Элементы', icon: 'fa-heading', tags: ['Текст', 'Элемент'] }),
      itemText: makeTextElement({ key: 'itemText', role: 'body', label: 'Элемент: текст', group: 'Элементы', icon: 'fa-align-left', tags: ['Текст', 'Элемент'] }),
      itemMeta: makeTextElement({ key: 'itemMeta', role: 'caption', label: 'Элемент: мета', group: 'Элементы', icon: 'fa-circle-info', tags: ['Текст', 'Элемент'] }),
      itemButton: makeButtonElement({ key: 'itemButton', role: 'buttonPrimary', label: 'Элемент: кнопка', group: 'Элементы', icon: 'fa-link', tags: ['Кнопка', 'Элемент'] }),
      primaryButton: makeButtonElement({ key: 'primaryButton', role: 'buttonPrimary', label: 'Кнопка 1', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
      secondaryButton: makeButtonElement({ key: 'secondaryButton', role: 'buttonSecondary', label: 'Кнопка 2', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
    },
  }
}


function heroCentered02OverridesEntry(): BlockOverridesRegistryEntry {
  return {
    order: ["kicker","badgeSurface","badgeText","title","subtitle","body","primaryButton","secondaryButton"],
    normalize: normalizeElementsOnly,
    elements: {
      kicker: makeTextElement({ key: 'kicker', role: 'caption', label: 'Кикер', group: 'Текст', icon: 'fa-text-height', tags: ['Текст'] }),
      badgeSurface: makeSurfaceElement({ key: 'badgeSurface', role: 'card', label: 'Бейдж: плашка', group: 'Бейдж', icon: 'fa-tag', tags: ['Поверхность', 'Бейдж'] }),
      badgeText: makeTextElement({ key: 'badgeText', role: 'caption', label: 'Бейдж: текст', group: 'Бейдж', icon: 'fa-tag', tags: ['Текст', 'Бейдж'] }),
      title: makeTextElement({ key: 'title', role: 'heading', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
      subtitle: makeTextElement({ key: 'subtitle', role: 'subheading', label: 'Подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
      body: makeTextElement({ key: 'body', role: 'body', label: 'Текст', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
      primaryButton: makeButtonElement({ key: 'primaryButton', role: 'buttonPrimary', label: 'Кнопка 1', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
      secondaryButton: makeButtonElement({ key: 'secondaryButton', role: 'buttonSecondary', label: 'Кнопка 2', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
    },
  }
}


function heroPortfolio01OverridesEntry(): BlockOverridesRegistryEntry {
  return {
    order: ["kicker","title","subtitle","body","primaryButton","mediaSurface","aboutTitle","aboutText","cvLink"],
    normalize: normalizeElementsOnly,
    elements: {
      kicker: makeTextElement({ key: 'kicker', role: 'caption', label: 'Кикер', group: 'Профиль', icon: 'fa-text-height', tags: ['Текст'] }),
      title: makeTextElement({ key: 'title', role: 'heading', label: 'Имя', group: 'Профиль', icon: 'fa-heading', tags: ['Текст'] }),
      subtitle: makeTextElement({ key: 'subtitle', role: 'subheading', label: 'Профессия', group: 'Профиль', icon: 'fa-align-left', tags: ['Текст'] }),
      body: makeTextElement({ key: 'body', role: 'body', label: 'Описание', group: 'Профиль', icon: 'fa-align-left', tags: ['Текст'] }),
      primaryButton: makeButtonElement({ key: 'primaryButton', role: 'buttonPrimary', label: 'Кнопка', group: 'CTA', icon: 'fa-link', tags: ['Кнопка'] }),
      mediaSurface: makeMediaSurfaceElement({ key: 'mediaSurface', role: 'media', label: 'Фото: контейнер', group: 'Медиа', icon: 'fa-image', tags: ['Поверхность', 'Медиа'] }),
      aboutTitle: makeTextElement({ key: 'aboutTitle', role: 'subheading', label: 'Обо мне: заголовок', group: 'Обо мне', icon: 'fa-heading', tags: ['Текст'] }),
      aboutText: makeTextElement({ key: 'aboutText', role: 'body', label: 'Обо мне: текст', group: 'Обо мне', icon: 'fa-align-left', tags: ['Текст'] }),
      cvLink: makeButtonElement({ key: 'cvLink', role: 'buttonSecondary', label: 'Скачать CV', group: 'CV', icon: 'fa-link', tags: ['Ссылка'] }),
    },
  }
}


function testKitchenSink01OverridesEntry(): BlockOverridesRegistryEntry {
  return {
    order: ["kicker","title","subtitle","panel","mediaSurface","body","primaryButton","secondaryButton"],
    normalize: normalizeElementsOnly,
    elements: {
      kicker: makeTextElement({ key: 'kicker', role: 'caption', label: 'Кикер', group: 'Текст', icon: 'fa-text-height', tags: ['Текст'] }),
      title: makeTextElement({ key: 'title', role: 'heading', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
      subtitle: makeTextElement({ key: 'subtitle', role: 'subheading', label: 'Подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
      panel: makeSurfaceElement({ key: 'panel', role: 'card', label: 'Панель (контейнер)', group: 'Поверхности', icon: 'fa-square', tags: ['Поверхность'] }),
      mediaSurface: makeMediaSurfaceElement({ key: 'mediaSurface', role: 'media', label: 'Медиа: контейнер', group: 'Медиа', icon: 'fa-image', tags: ['Поверхность', 'Медиа'] }),
      body: makeTextElement({ key: 'body', role: 'body', label: 'Текст', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),
      primaryButton: makeButtonElement({ key: 'primaryButton', role: 'buttonPrimary', label: 'Кнопка 1', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
      secondaryButton: makeButtonElement({ key: 'secondaryButton', role: 'buttonSecondary', label: 'Кнопка 2', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
    },
  }
}

export const blockOverridesRegistry: Record<string, BlockOverridesRegistryEntry> = {
  'test-kitchen-sink-01': testKitchenSink01OverridesEntry(),

  'hero-portfolio-01': heroPortfolio01OverridesEntry(),

  'hero-centered-02': heroCentered02OverridesEntry(),

  'about-team-spread-01': aboutTeamSpread01OverridesEntry(),

  'hero-split-image-01': heroSplitImage01OverridesEntry(),

  'faq-accordion-01': faqAccordion01OverridesEntry(),

  // Common hero overrides (tokens-first). Empty = inherit.
  'hero-02-magic': commonHeroEntry(),
  'hero-contract-test-01': heroContractTest01Entry(),
  'hero-base-template': commonHeroEntry(),
  'hero-bento-01': heroBento01Entry(),
  'hero-magazine-01': commonHeroEntry(),
  'hero-magazine-02': commonHeroEntry(),
  'hero-magazine-04': commonHeroEntry(),
  'hero-magazine-06': commonHeroEntry(),
  'hero-magazine-07': commonHeroEntry(),
  'hero-magazine-09': commonHeroEntry(),
  'hero-node-01': commonHeroEntry(),
  'hero-node-02': commonHeroEntry(),
  'hero-node-03': commonHeroEntry(),
  'hero-node-04': commonHeroEntry(),
  'hero-swiss-01': heroSwissSimpleEntry(),
  'hero-swiss-02': heroSwissSimpleEntry(),
  'hero-swiss-03': heroSwissSimpleEntry(),
  'hero-swiss-complex-01': heroSwissComplexEntry(),
  'hero-split-illustration-01': heroSplitIllustration01Entry(),
  'hero-reference-01': heroReference01Entry(),
  'hero-video-01': commonHeroEntry(),
  'hero-video-02': commonHeroEntry(),
  'hero-video-grid-dark-01': commonHeroEntry(),
  'hero-video-grid-split-01': heroSwissSimpleEntry(),
  'hero-video-mask-dark-01': heroSwissSimpleEntry(),

  // Features
  'features-swiss-cards-01': featuresSwissCards01Entry(),

  // Global header / footer blocks
  'menu-magazine-01': {
    order: ['navTitle', 'navLink', 'navButton'],
    normalize: normalizeElementsOnly,
    elements: {
      navTitle: makeTextElement({ key: 'navTitle', label: 'Логотип / название', group: 'Меню', icon: 'fa-heading', tags: ['Текст', 'Меню'] }),
      navLink: makeTextElement({ key: 'navLink', label: 'Ссылки меню', group: 'Меню', icon: 'fa-link', tags: ['Текст', 'Ссылка', 'Меню'] }),
      navButton: {
        label: 'CTA кнопка',
        group: 'Меню',
        icon: 'fa-bolt',
        tags: ['Кнопка', 'Меню'],
        preview: (values) => {
          const parts = [] as string[]
          if (values.bgColor) parts.push(`фон: ${values.bgColor}`)
          if (values.bgOpacity != null && values.bgOpacity !== '') parts.push(`прозрачность: ${values.bgOpacity}%`)
          if (values.textColor) parts.push(`текст: ${values.textColor}`)
          if (values.radius != null && values.radius !== '') parts.push(`радиус: ${values.radius}px`)
          return parts.join(', ')
        },
        fields: {
          bgColor: { type: 'color', label: 'Фон', default: '', quickOnCanvas: true },
          bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%', quickOnCanvas: true },
          textColor: { type: 'color', label: 'Текст', default: '', quickOnCanvas: true },
          link: { type: 'link', label: 'Ссылка', default: { kind: 'none' }, quickOnCanvas: true },
          radius: { type: 'number', label: 'Радиус', default: '', min: 0, max: 48, step: 1, unit: 'px', quickOnCanvas: true },
          borderColor: { type: 'color', label: 'Граница', default: '' },
        },
      },
    },
  },
  'menu-magazine-02': {
    order: ['navTitle', 'navLink'],
    normalize: normalizeElementsOnly,
    elements: {
      navTitle: makeTextElement({ key: 'navTitle', label: 'Логотип / название', group: 'Меню', icon: 'fa-heading', tags: ['Текст', 'Меню'] }),
      navLink: makeTextElement({ key: 'navLink', label: 'Ссылки меню', group: 'Меню', icon: 'fa-link', tags: ['Текст', 'Ссылка', 'Меню'] }),
    },
  },
  'footer-magazine-01': {
    order: ['footerTitle', 'footerLink', 'footerText'],
    normalize: normalizeElementsOnly,
    elements: {
      footerTitle: makeTextElement({ key: 'footerTitle', label: 'Заголовки', group: 'Подвал', icon: 'fa-heading', tags: ['Текст', 'Подвал'] }),
      footerLink: makeTextElement({ key: 'footerLink', label: 'Ссылки', group: 'Подвал', icon: 'fa-link', tags: ['Текст', 'Ссылка', 'Подвал'] }),
      footerText: makeTextElement({ key: 'footerText', label: 'Текст', group: 'Подвал', icon: 'fa-align-left', tags: ['Текст', 'Подвал'] }),
    },
  },
  'footer-magazine-02': {
    order: ['footerTitle', 'footerLink', 'footerText'],
    normalize: normalizeElementsOnly,
    elements: {
      footerTitle: makeTextElement({ key: 'footerTitle', label: 'Заголовки', group: 'Подвал', icon: 'fa-heading', tags: ['Текст', 'Подвал'] }),
      footerLink: makeTextElement({ key: 'footerLink', label: 'Ссылки', group: 'Подвал', icon: 'fa-link', tags: ['Текст', 'Ссылка', 'Подвал'] }),
      footerText: makeTextElement({ key: 'footerText', label: 'Текст', group: 'Подвал', icon: 'fa-align-left', tags: ['Текст', 'Подвал'] }),
    },
  },
  'footer-magazine-03': {
    order: ['footerTitle', 'footerLink', 'footerText', 'footerButton'],
    normalize: normalizeElementsOnly,
    elements: {
      footerTitle: makeTextElement({ key: 'footerTitle', label: 'Заголовки', group: 'Подвал', icon: 'fa-heading', tags: ['Текст', 'Подвал'] }),
      footerLink: makeTextElement({ key: 'footerLink', label: 'Ссылки', group: 'Подвал', icon: 'fa-link', tags: ['Текст', 'Ссылка', 'Подвал'] }),
      footerText: makeTextElement({ key: 'footerText', label: 'Текст', group: 'Подвал', icon: 'fa-align-left', tags: ['Текст', 'Подвал'] }),
      footerButton: {
        label: 'CTA кнопка',
        group: 'Подвал',
        icon: 'fa-bolt',
        tags: ['Кнопка', 'Подвал'],
        preview: (values) => {
          const parts = [] as string[]
          if (values.bgColor) parts.push(`фон: ${values.bgColor}`)
          if (values.bgOpacity != null && values.bgOpacity !== '') parts.push(`прозрачность: ${values.bgOpacity}%`)
          if (values.textColor) parts.push(`текст: ${values.textColor}`)
          if (values.radius != null && values.radius !== '') parts.push(`радиус: ${values.radius}px`)
          return parts.join(', ')
        },
        fields: {
          bgColor: { type: 'color', label: 'Фон', default: '', quickOnCanvas: true },
          bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%', quickOnCanvas: true },
          textColor: { type: 'color', label: 'Текст', default: '', quickOnCanvas: true },
          link: { type: 'link', label: 'Ссылка', default: { kind: 'none' }, quickOnCanvas: true },
          radius: { type: 'number', label: 'Радиус', default: '', min: 0, max: 48, step: 1, unit: 'px', quickOnCanvas: true },
          borderColor: { type: 'color', label: 'Граница', default: '' },
        },
      },
    },
  },

  // Dividers
  'divider-marquee-01': {
    order: ['row1Band', 'row1Text', 'separator', 'row2Band', 'row2Text'],
    normalize: normalizeElementsOnly,
    elements: {
      row1Band: makeSurfaceElement({ key: 'row1Band', label: 'Полоса 1: фон', group: 'Полосы', icon: 'fa-square', tags: ['Поверхность'] }),
      row2Band: makeSurfaceElement({ key: 'row2Band', label: 'Полоса 2: фон', group: 'Полосы', icon: 'fa-square', tags: ['Поверхность'] }),
      row1Text: makeTextElement({ key: 'row1Text', label: 'Строка 1: текст', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
      row2Text: makeTextElement({ key: 'row2Text', label: 'Строка 2: текст', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),
      separator: makeTextElement({ key: 'separator', label: 'Разделитель', group: 'Текст', icon: 'fa-ellipsis-h', tags: ['Текст'] }),
    },
  },

  // Products catalog
  'products-catalog-01': productsCatalogEntry(),
  'products-catalog-02': productsCatalogEntry(),
  'products-catalog-03': productsCatalogEntry(),
  'products-catalog-04': productsCatalogEntry(),
  'products-catalog-05': productsCatalogEntry(),
  'products-catalog-06': productsCatalogEntry(),
  'products-catalog-07': productsCatalogEntry(),
  'products-catalog-08': productsCatalogEntry(),
  'products-catalog-09': productsCatalogEntry(),
  'products-catalog-10': productsCatalogEntry(),

  // Product card
  'product-card-01': productCardEntry(),

  // Sliders
  'slider-coverflow-01': commonSliderEntry(),
  'slider-splitreveal-01': commonSliderEntry(),
  'slider-timeline-01': commonSliderEntry(),

  // About Photo + Text
  'about-photo-text-01': aboutPhotoTextEntry(['ctaButton']),

  'about-office-gallery-01': {
    order: ['title', 'description'],
    normalize: normalizeElementsOnly,
    elements: {
      ...pickElements(['title', 'description'], TEXT_ELEMENTS),
    },
  },

  // About Numbers
  'about-numbers-01': aboutNumbersEntry(['itemValue', 'itemLabel', 'itemHint']),

  // Text
  'text-magazine-01': textEntry(['kicker', 'title', 'lead', 'body']),
  'text-magazine-03': textEntry(['kicker', 'title', 'lead', 'body', 'pullQuote', 'pullQuoteAuthor']),
  'text-magazine-04': textEntry(['kicker', 'title', 'intro', 'body', 'calloutTitle', 'calloutText', 'factLabel', 'factValue', 'factText']),
  'text-magazine-05': textEntry(['kicker', 'title', 'intro', 'personName', 'personRole', 'qaQuestion', 'qaAnswer']),
  'text-magazine-06': textEntry(['kicker', 'title', 'body', 'noteTitle', 'noteText']),
  'text-accent-01': textEntry(['kicker', 'title', 'lead', 'itemText']),
  'text-accent-02': textEntry(['kicker', 'title', 'primary', 'secondary', 'note']),
  'text-accent-03': textEntry(['kicker', 'title', 'main', 'sub', 'chipText']),

  'text-rich-01': textEntry(['kicker', 'title', 'lead', 'metaLeft', 'metaRight', 'body', 'coverCaption', 'pullQuote', 'pullQuoteAuthor', 'inlineCaption', 'authorName', 'authorRole', 'authorBio']),
  'text-rich-02': textEntry(['title', 'intro', 'body', 'menuTitle', 'menuLink', 'cardTitle', 'cardText', 'authorName', 'authorNote']),
  'text-rich-03': textEntry(['kicker', 'title', 'subtitle', 'rubricChip', 'leadNoteTitle', 'leadNoteText', 'body', 'asideTitle', 'asideText', 'authorName', 'authorNote']),

  // Partners / Team
  'partners-team-01': textEntry(['kicker', 'title', 'subtitle', 'itemTitle', 'itemSubtitle', 'itemText']),
  'partners-team-02': textEntry(['kicker', 'title', 'subtitle', 'itemTitle', 'itemSubtitle']),
  'partners-team-03': textEntry(['title', 'subtitle', 'itemTitle', 'itemSubtitle', 'itemText']),

  // Возможности
  'heading-magazine': textEntry(['kicker', 'title', 'subtitle']),

  // Pages
  'page-article-01': textEntry(['kicker', 'title', 'lead', 'metaLeft', 'metaRight', 'body', 'coverCaption', 'pullQuote', 'pullQuoteAuthor', 'inlineCaption', 'rubricChip', 'authorName', 'authorRole', 'authorBio']),
  'page-blog-01': textEntry(['kicker', 'title', 'lead', 'metaLeft', 'metaRight', 'body', 'coverCaption', 'pullQuote', 'pullQuoteAuthor', 'inlineCaption', 'rubricChip', 'authorName', 'authorRole', 'authorBio']),
  'page-news-01': textEntry(['kicker', 'title', 'lead', 'metaLeft', 'metaRight', 'body', 'coverCaption', 'pullQuote', 'pullQuoteAuthor', 'inlineCaption', 'rubricChip', 'authorName', 'authorRole', 'authorBio']),
  'page-announcement-01': textEntry(['kicker', 'title', 'lead', 'metaLeft', 'metaRight', 'body', 'coverCaption', 'pullQuote', 'pullQuoteAuthor', 'inlineCaption', 'rubricChip', 'authorName', 'authorRole', 'authorBio']),

  // Custom page variants (at least common text keys)
  'page-announcement-02': textEntry(['title', 'subtitle', 'metaLeft', 'metaRight', 'body', 'cardTitle', 'cardText', 'asideTitle', 'asideText']),
  'page-article-toc-01': textEntry(['kicker', 'title', 'lead', 'metaLeft', 'metaRight', 'body', 'menuTitle', 'menuLink', 'rubricChip', 'pullQuote', 'pullQuoteAuthor', 'coverCaption', 'authorName', 'authorRole', 'authorBio']),
  'page-policy-01': textEntry(['title', 'subtitle', 'intro', 'body', 'menuTitle', 'menuLink']),
  'page-editorial-01': textEntry(['kicker', 'title', 'lead', 'metaLeft', 'metaRight', 'body', 'coverCaption', 'pullQuote', 'pullQuoteAuthor', 'asideTitle', 'asideText', 'authorName', 'authorRole', 'authorBio']),
  'page-ozon-01': textEntry(['title', 'subtitle', 'metaLeft', 'metaRight', 'body']),

  // FAQ
  'faq-editorial-01': faqEntry(['itemTitle', 'itemSubtitle']),
  'faq-magazine-01': faqEntry(['itemTitle', 'itemSubtitle']),
  'faq-magazine-02': faqEntry(['itemTitle', 'itemSubtitle', 'caption']),
  'faq-magazine-03': faqEntry(['itemTitle', 'itemSubtitle']),
  'faq-magazine-04': faqEntry(['itemTitle', 'itemSubtitle']),
  'faq-magazine-05': faqEntry(['itemTitle', 'itemSubtitle', 'asideTitle', 'asideText']),
  'faq-magazine-06': faqEntry(['itemTitle', 'itemSubtitle', 'footnote']),

  // Media
  'media-webinar-announce-01': {
    order: ['title', 'subtitle', 'itemMeta', 'note', 'primaryButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...pickElements(['title', 'subtitle'], TEXT_ELEMENTS),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Мета-данные', group: 'Мета', icon: 'fa-circle-info', tags: ['Текст', 'Мета'] }),
      note: makeTextElement({ key: 'note', label: 'Примечание', group: 'Текст', icon: 'fa-circle-info', tags: ['Текст'] }),
      primaryButton: makeButtonElement({ key: 'primaryButton', label: 'Кнопка', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
    },
  },

  'media-video-grid-01': {
    order: ['title', 'subtitle', 'itemTitle', 'itemSubtitle'],
    normalize: normalizeElementsOnly,
    elements: {
      ...pickElements(['title', 'subtitle'], TEXT_ELEMENTS),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Карточка: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Карточка: подпись', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
    },
  },

  'media-video-series-01': {
    order: ['title', 'subtitle', 'itemTitle', 'itemMeta', 'itemSubtitle'],
    normalize: normalizeElementsOnly,
    elements: {
      ...pickElements(['title', 'subtitle'], TEXT_ELEMENTS),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Эпизод: заголовок', group: 'Список', icon: 'fa-heading', tags: ['Текст', 'Список'] }),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Эпизод: мета', group: 'Список', icon: 'fa-circle-info', tags: ['Текст', 'Список'] }),
      itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Эпизод: описание', group: 'Список', icon: 'fa-align-left', tags: ['Текст', 'Список'] }),
    },
  },

  'media-video-testimonials-01': {
    order: ['title', 'subtitle', 'itemTitle', 'itemMeta', 'itemSubtitle'],
    normalize: normalizeElementsOnly,
    elements: {
      ...pickElements(['title', 'subtitle'], TEXT_ELEMENTS),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Отзыв: имя', group: 'Карточки', icon: 'fa-user', tags: ['Текст', 'Карточка'] }),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Отзыв: должность', group: 'Карточки', icon: 'fa-id-badge', tags: ['Текст', 'Карточка'] }),
      itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Отзыв: текст', group: 'Карточки', icon: 'fa-quote-left', tags: ['Текст', 'Карточка'] }),
    },
  },

  'media-video-spotlight-01': {
    order: ['title', 'subtitle', 'body', 'itemText'],
    normalize: normalizeElementsOnly,
    elements: {
      ...pickElements(['title', 'subtitle', 'body', 'itemText'], TEXT_ELEMENTS),
    },
  },

  'media-video-stories-01': {
    order: ['title', 'subtitle', 'itemTitle', 'itemSubtitle'],
    normalize: normalizeElementsOnly,
    elements: {
      ...pickElements(['title', 'subtitle'], TEXT_ELEMENTS),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'История: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'История: подпись', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
    },
  },

  'media-case-video-01': {
    order: ['title', 'subtitle', 'itemTitle', 'itemSubtitle', 'metricValue', 'metricLabel'],
    normalize: normalizeElementsOnly,
    elements: {
      ...pickElements(['title', 'subtitle'], TEXT_ELEMENTS),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Кейс: заголовок', group: 'Кейс', icon: 'fa-heading', tags: ['Текст'] }),
      itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Кейс: описание', group: 'Кейс', icon: 'fa-align-left', tags: ['Текст'] }),
      metricValue: makeTextElement({ key: 'metricValue', label: 'Метрика: значение', group: 'Метрики', icon: 'fa-chart-simple', tags: ['Текст', 'Метрика'] }),
      metricLabel: makeTextElement({ key: 'metricLabel', label: 'Метрика: подпись', group: 'Метрики', icon: 'fa-chart-bar', tags: ['Текст', 'Метрика'] }),
    },
  },

  // Grids / Bento
  'grids-bento-01': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemText', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Карточка: бейдж', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Карточка: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemText: makeTextElement({ key: 'itemText', label: 'Карточка: текст', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeTextElement({ key: 'itemButton', label: 'Карточка: CTA “Подробнее”', group: 'Карточки', icon: 'fa-link', tags: ['Текст', 'Карточка'] }),
    },
  },
  'grids-bento-02': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemText', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Карточка: бейдж', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Карточка: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemText: makeTextElement({ key: 'itemText', label: 'Карточка: текст', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeTextElement({ key: 'itemButton', label: 'Карточка: CTA “Подробнее”', group: 'Карточки', icon: 'fa-link', tags: ['Текст', 'Карточка'] }),
    },
  },
  'grids-bento-03': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemText', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Карточка: бейдж', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Карточка: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemText: makeTextElement({ key: 'itemText', label: 'Карточка: текст', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeTextElement({ key: 'itemButton', label: 'Карточка: CTA “Подробнее”', group: 'Карточки', icon: 'fa-link', tags: ['Текст', 'Карточка'] }),
    },
  },
  'grids-bento-04': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemText', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Карточка: бейдж', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Карточка: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemText: makeTextElement({ key: 'itemText', label: 'Карточка: текст', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeTextElement({ key: 'itemButton', label: 'Карточка: CTA “Подробнее”', group: 'Карточки', icon: 'fa-link', tags: ['Текст', 'Карточка'] }),
    },
  },
  'grids-bento-05': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemText', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Карточка: бейдж', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Карточка: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemText: makeTextElement({ key: 'itemText', label: 'Карточка: текст', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeTextElement({ key: 'itemButton', label: 'Карточка: CTA “Подробнее”', group: 'Карточки', icon: 'fa-link', tags: ['Текст', 'Карточка'] }),
    },
  },
  'grids-bento-06': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemText', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Карточка: бейдж', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Карточка: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemText: makeTextElement({ key: 'itemText', label: 'Карточка: текст', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeTextElement({ key: 'itemButton', label: 'Карточка: CTA “Подробнее”', group: 'Карточки', icon: 'fa-link', tags: ['Текст', 'Карточка'] }),
    },
  },

  // Steps
  'steps-magazine-01': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemText', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Этап: лейбл', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Этап: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemText: makeTextElement({ key: 'itemText', label: 'Этап: описание', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeTextElement({ key: 'itemButton', label: 'Этап: ссылка “Подробнее”', group: 'Карточки', icon: 'fa-link', tags: ['Текст', 'Карточка'] }),
    },
  },

  'steps-magazine-03': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemText', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Этап: лейбл', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Этап: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemText: makeTextElement({ key: 'itemText', label: 'Этап: описание', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeTextElement({ key: 'itemButton', label: 'Этап: ссылка “Подробнее”', group: 'Карточки', icon: 'fa-link', tags: ['Текст', 'Карточка'] }),
    },
  },

  'steps-magazine-06': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemText', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Этап: лейбл', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Этап: заголовок', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemText: makeTextElement({ key: 'itemText', label: 'Этап: описание', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeTextElement({ key: 'itemButton', label: 'Этап: ссылка “Подробнее”', group: 'Карточки', icon: 'fa-link', tags: ['Текст', 'Карточка'] }),
    },
  },

  // Testimonials
  'testimonials-magazine-01': {
    order: ['title', 'subtitle', 'itemName', 'itemMeta', 'itemText', 'itemTag', 'verifiedBadge', 'ratingScore', 'itemLink', 'ctaButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...pickElements(['title', 'subtitle'], TEXT_ELEMENTS),
      itemName: makeTextElement({ key: 'itemName', label: 'Отзыв: имя', group: 'Карточки', icon: 'fa-user', tags: ['Текст', 'Карточка'] }),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Отзыв: мета (роль/компания/дата)', group: 'Карточки', icon: 'fa-circle-info', tags: ['Текст', 'Карточка'] }),
      itemText: makeTextElement({ key: 'itemText', label: 'Отзыв: текст', group: 'Карточки', icon: 'fa-quote-left', tags: ['Текст', 'Карточка'] }),
      itemTag: makeTextElement({ key: 'itemTag', label: 'Отзыв: бейдж', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
      verifiedBadge: makeTextElement({ key: 'verifiedBadge', label: 'Отзыв: бейдж “Проверено”', group: 'Карточки', icon: 'fa-circle-check', tags: ['Текст', 'Карточка'] }),
      ratingScore: makeTextElement({ key: 'ratingScore', label: 'Отзыв: рейтинг (число)', group: 'Карточки', icon: 'fa-star', tags: ['Текст', 'Карточка'] }),
      itemLink: makeTextElement({ key: 'itemLink', label: 'Отзыв: ссылка “Подробнее”', group: 'Карточки', icon: 'fa-link', tags: ['Текст', 'Карточка'] }),
      ctaButton: makeButtonElement({ key: 'ctaButton', label: 'Кнопка CTA', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),
    },
  },

  'testimonials-magazine-03': {
    order: ['title', 'subtitle', 'itemName', 'itemMeta', 'itemText', 'itemTag', 'itemLink'],
    normalize: normalizeElementsOnly,
    elements: {
      ...pickElements(['title', 'subtitle'], TEXT_ELEMENTS),
      itemName: makeTextElement({ key: 'itemName', label: 'Отзыв: имя', group: 'Карточки', icon: 'fa-user', tags: ['Текст', 'Карточка'] }),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Отзыв: мета (роль/компания/дата)', group: 'Карточки', icon: 'fa-circle-info', tags: ['Текст', 'Карточка'] }),
      itemText: makeTextElement({ key: 'itemText', label: 'Отзыв: текст', group: 'Карточки', icon: 'fa-quote-left', tags: ['Текст', 'Карточка'] }),
      itemTag: makeTextElement({ key: 'itemTag', label: 'Отзыв: бейдж', group: 'Карточки', icon: 'fa-tag', tags: ['Текст', 'Карточка'] }),
      itemLink: makeTextElement({ key: 'itemLink', label: 'Отзыв: ссылка “Подробнее”', group: 'Карточки', icon: 'fa-link', tags: ['Текст', 'Карточка'] }),
    },
  },

  // Gallery
  'gallery-magazine-01': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemSubtitle', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Нумерация', group: 'Карточки', icon: 'fa-hashtag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Подпись (заголовок)', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Подпись (подзаголовок)', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeButtonElement({ key: 'itemButton', label: 'Кнопка на карточке', group: 'Карточки', icon: 'fa-link', tags: ['Кнопка', 'Карточка'] }),
    },
  },

  'gallery-magazine-02': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemSubtitle', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Нумерация', group: 'Карточки', icon: 'fa-hashtag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Подпись (заголовок)', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Подпись (подзаголовок)', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeButtonElement({ key: 'itemButton', label: 'Кнопка на карточке', group: 'Карточки', icon: 'fa-link', tags: ['Кнопка', 'Карточка'] }),
    },
  },

  'gallery-magazine-03': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemSubtitle', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Нумерация', group: 'Карточки', icon: 'fa-hashtag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Подпись (заголовок)', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Подпись (подзаголовок)', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeButtonElement({ key: 'itemButton', label: 'Кнопка на карточке', group: 'Карточки', icon: 'fa-link', tags: ['Кнопка', 'Карточка'] }),
    },
  },

  'gallery-magazine-04': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemSubtitle', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Нумерация', group: 'Карточки', icon: 'fa-hashtag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Подпись (заголовок)', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Подпись (подзаголовок)', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeButtonElement({ key: 'itemButton', label: 'Кнопка на карточке', group: 'Карточки', icon: 'fa-link', tags: ['Кнопка', 'Карточка'] }),
    },
  },

  'gallery-magazine-05': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemSubtitle', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Нумерация', group: 'Карточки', icon: 'fa-hashtag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Подпись (заголовок)', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Подпись (подзаголовок)', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeButtonElement({ key: 'itemButton', label: 'Кнопка на карточке', group: 'Карточки', icon: 'fa-link', tags: ['Кнопка', 'Карточка'] }),
    },
  },

  'gallery-magazine-07': {
    order: ['kicker', 'title', 'subtitle', 'itemMeta', 'itemTitle', 'itemSubtitle', 'itemButton'],
    normalize: normalizeElementsOnly,
    elements: {
      ...commonHeaderTextElements(),
      itemMeta: makeTextElement({ key: 'itemMeta', label: 'Нумерация', group: 'Карточки', icon: 'fa-hashtag', tags: ['Текст', 'Карточка'] }),
      itemTitle: makeTextElement({ key: 'itemTitle', label: 'Подпись (заголовок)', group: 'Карточки', icon: 'fa-heading', tags: ['Текст', 'Карточка'] }),
      itemSubtitle: makeTextElement({ key: 'itemSubtitle', label: 'Подпись (подзаголовок)', group: 'Карточки', icon: 'fa-align-left', tags: ['Текст', 'Карточка'] }),
      itemButton: makeButtonElement({ key: 'itemButton', label: 'Кнопка на карточке', group: 'Карточки', icon: 'fa-link', tags: ['Кнопка', 'Карточка'] }),
    },
  },

  // Forms / calculators
  'form-project-01': formProjectEntry([
    'title',
    'text',
    'fieldLabel',
    'fieldInput',
    'consentText',
    'submitButton',
    'submitButtonText',
    'successTitle',
    'successText',
  ]),

  'estimate-calculator-01': calcEntry([
    'title',
    'subtitle',
    'itemTitle',
    'itemMeta',
    'itemToggle',
    'qtyLabel',
    'lineTotal',
    'ctaButton1',
    'ctaButton2',
    'totalLabel',
    'totalValue',
    'breakdown',
    'note',
  ]),

  'universal-calculator-01': calcEntry([
    'title',
    'subtitle',
    'inputLabel',
    'inputField',
    'optionChip',
    'ctaButton1',
    'ctaButton2',
    'totalLabel',
    'totalValue',
    'breakdown',
    'note',
    'howToTitle',
    'howToText',
  ]),

  'stairs-metal-calculator-01': calcEntry([
    'title',
    'subtitle',
    'inputLabel',
    'inputField',
    'optionChip',
    'metricLabel',
    'metricValue',
    'noteText',
    'ctaButton1',
    'ctaButton2',
    'totalLabel',
    'totalValue',
    'breakdown',
    'note',
    'howToTitle',
    'howToText',
  ]),

  // Pricing
  'pricing-cards-01': pricingEntry([
    'title',
    'subtitle',
    'billingHint',
    'planName',
    'planDescription',
    'planBadge',
    'priceText',
    'oldPriceText',
    'priceNote',
    'featureItem',
    'ctaButton',
    'ctaButtonText',
  ]),

  'pricing-cards-02': pricingEntry([
    'title',
    'subtitle',
    'billingHint',
    'planName',
    'planDescription',
    'planBadge',
    'priceText',
    'oldPriceText',
    'priceNote',
    'featureItem',
    'ctaButton',
    'ctaButtonText',
  ]),

  'pricing-table-01': pricingEntry([
    'title',
    'subtitle',
    'planName',
    'planBadge',
    'priceText',
    'oldPriceText',
    'rowGroupLabel',
    'rowLabel',
    'rowHint',
    'cellText',
    'ctaButton',
    'ctaButtonText',
  ]),

  'pricing-table-02': pricingEntry([
    'title',
    'subtitle',
    'planName',
    'planBadge',
    'priceText',
    'oldPriceText',
    'rowGroupLabel',
    'rowLabel',
    'rowHint',
    'cellText',
    'ctaButton',
    'ctaButtonText',
  ]),

  'pricing-simple-table-01': pricingEntry([
    'title',
    'subtitle',
    'rowGroupLabel',
    'rowLabel',
    'rowHint',
    'planBadge',
    'priceText',
    'oldPriceText',
    'priceNote',
    'ctaButton',
    'ctaButtonText',
  ]),

  'pricing-simple-table-02': pricingEntry([
    'title',
    'subtitle',
    'planName',
    'planBadge',
    'priceText',
    'oldPriceText',
    'rowLabel',
    'rowHint',
    'cellText',
    'ctaButton',
    'ctaButtonText',
  ]),

  'pricing-calculator-01': pricingEntry([
    'title',
    'subtitle',
    'itemTitle',
    'itemMeta',
    'qtyLabel',
    'lineTotal',
    'totalLabel',
    'totalValue',
    'breakdown',
    'noteText',
    'ctaButton',
    'ctaButtonText',
  ]),

  // Contacts
  'contacts-magazine-01': contactsEntry([
    'kicker',
    'title',
    'subtitle',
    'contactLabel',
    'contactValue',
    'note',
    'ctaButton',
    'ctaButtonText',
    'mapLink',
    'requisitesTitle',
    'requisiteLabel',
    'requisiteValue',
    'requisitesNote',
    'officeCardTitle',
    'officeCardAddress',
  ]),
  'contacts-magazine-02': contactsEntry([
    'kicker',
    'title',
    'subtitle',
    'contactLabel',
    'contactValue',
    'note',
    'ctaButton',
    'ctaButtonText',
    'mapLink',
    'requisitesTitle',
    'requisiteLabel',
    'requisiteValue',
    'requisitesNote',
    'officeCardTitle',
    'officeCardAddress',
  ]),
  'contacts-magazine-03': contactsEntry([
    'kicker',
    'title',
    'subtitle',
    'contactLabel',
    'contactValue',
    'note',
    'ctaButton',
    'ctaButtonText',
    'mapLink',
    'requisitesTitle',
    'requisiteLabel',
    'requisiteValue',
    'requisitesNote',
    'officeCardTitle',
    'officeCardAddress',
  ]),

  // Advantages Magazine overrides (точечные ключи по каждому блоку)
  'advantages-magazine-01': advantagesMagazineEntry(['itemBadge', 'itemTitle', 'itemText']),
  'advantages-magazine-08': advantagesMagazineEntry(['metricValue', 'metricLabel', 'metricText']),
  'advantages-magazine-09': advantagesMagazineEntry(['itemTitle', 'itemText']),
  'advantages-magazine-11': advantagesMagazineEntry(['itemLabel', 'itemTitle', 'itemText', 'itemResult', 'itemName', 'itemRole']),
  'advantages-magazine-14': advantagesMagazineEntry(['advantageLabel', 'advantageMetric', 'advantageTitle', 'advantageText', 'quoteText', 'quoteAuthorName', 'quoteAuthorRole']),
  'advantages-magazine-15': advantagesMagazineEntry(['itemLabel', 'itemTitle', 'itemBadge', 'itemText', 'itemMetric', 'itemFeature', 'itemCta']),
  'advantages-magazine-16': advantagesMagazineEntry(['statPrefix', 'statValue', 'statSuffix', 'statLabel']),

  'hero-cover-04': {
    order: [
      'title',
      'subtitle',
      'badge',
      'meta',
      'feature',
      'panel',
      'statsValue',
      'statsLabel',
      'primaryButton',
      'secondaryButton',
    ],
    normalize: getHeroCover04ElementOverrides,
    elements: {
      title: {
        label: 'Заголовок',
        group: 'Текст',
        icon: 'fa-heading',
        tags: ['Текст'],
        preview: (values) => {
          const parts = []
          if (values.color) parts.push(`цвет: ${values.color}`)
          if (values.weight) parts.push(`вес: ${values.weight}`)
          if (values.letterSpacing != null && values.letterSpacing !== '') parts.push(`интервал: ${values.letterSpacing}em`)
          return parts.join(', ')
        },
        fields: {
          color: { type: 'color', label: 'Цвет', default: '' },
          weight: { type: 'number', label: 'Жирность', default: '', min: 100, max: 900, step: 50 },
          letterSpacing: { type: 'number', label: 'Межбуквенный интервал', default: '', min: -0.2, max: 0.2, step: 0.01, unit: 'em' },
          lineHeight: { type: 'number', label: 'Межстрочный интервал', default: '', min: 0.8, max: 2, step: 0.05 },
        },
      },
      subtitle: {
        label: 'Подзаголовок',
        group: 'Текст',
        icon: 'fa-align-left',
        tags: ['Текст'],
        preview: (values) => {
          const parts = []
          if (values.color) parts.push(`цвет: ${values.color}`)
          if (values.lineHeight) parts.push(`интервал: ${values.lineHeight}`)
          return parts.join(', ')
        },
        fields: {
          color: { type: 'color', label: 'Цвет', default: '' },
          lineHeight: { type: 'number', label: 'Межстрочный интервал', default: '', min: 0.8, max: 2, step: 0.05 },
        },
      },
      badge: {
        label: 'Бейдж',
        group: 'Мета',
        icon: 'fa-tag',
        tags: ['Текст', 'Карточка'],
        preview: (values) => {
          const parts = []
          if (values.textColor) parts.push(`текст: ${values.textColor}`)
          if (values.bgColor) parts.push(`фон: ${values.bgColor}`)
          if (values.bgOpacity != null && values.bgOpacity !== '') parts.push(`прозрачность: ${values.bgOpacity}%`)
          return parts.join(', ')
        },
        fields: {
          textColor: { type: 'color', label: 'Цвет текста', default: '' },
          bgColor: { type: 'color', label: 'Фон', default: '' },
          bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%' },
          borderColor: { type: 'color', label: 'Граница', default: '' },
        },
      },
      meta: {
        label: 'Мета-строка',
        group: 'Мета',
        icon: 'fa-circle-info',
        tags: ['Текст'],
        preview: (values) => (values.textColor ? `цвет: ${values.textColor}` : ''),
        fields: {
          textColor: { type: 'color', label: 'Цвет текста', default: '' },
        },
      },
      feature: {
        label: 'Пункт',
        group: 'Текст',
        icon: 'fa-list-check',
        tags: ['Текст'],
        preview: (values) => (values.textColor ? `цвет: ${values.textColor}` : ''),
        fields: {
          textColor: { type: 'color', label: 'Цвет текста', default: '' },
        },
      },
      panel: {
        label: 'Карточка пункта',
        group: 'Карточки',
        icon: 'fa-square',
        tags: ['Карточка'],
        preview: (values) => {
          const parts = []
          if (values.bgColor) parts.push(`фон: ${values.bgColor}`)
          if (values.bgOpacity != null && values.bgOpacity !== '') parts.push(`прозрачность: ${values.bgOpacity}%`)
          return parts.join(', ')
        },
        fields: {
          bgColor: { type: 'color', label: 'Фон', default: '' },
          bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%' },
          borderColor: { type: 'color', label: 'Граница', default: '' },
        },
      },
      statsValue: {
        label: 'Метрика: значение',
        group: 'Мета',
        icon: 'fa-chart-simple',
        tags: ['Текст'],
        preview: (values) => (values.color ? `цвет: ${values.color}` : ''),
        fields: {
          color: { type: 'color', label: 'Цвет значения', default: '' },
        },
      },
      statsLabel: {
        label: 'Метрика: подпись',
        group: 'Мета',
        icon: 'fa-chart-bar',
        tags: ['Текст'],
        preview: (values) => (values.color ? `цвет: ${values.color}` : ''),
        fields: {
          color: { type: 'color', label: 'Цвет подписи', default: '' },
        },
      },
      primaryButton: {
        label: 'Кнопка 1',
        group: 'Кнопки',
        icon: 'fa-circle-play',
        tags: ['Кнопка'],
        preview: (values) => {
          const parts = []
          if (values.bgColor) parts.push(`фон: ${values.bgColor}`)
          if (values.bgOpacity != null && values.bgOpacity !== '') parts.push(`прозрачность: ${values.bgOpacity}%`)
          if (values.radius != null && values.radius !== '') parts.push(`радиус: ${values.radius}px`)
          return parts.join(', ')
        },
        fields: {
          bgColor: { type: 'color', label: 'Фон', default: '', quickOnCanvas: true },
          bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%', quickOnCanvas: true },
          textColor: { type: 'color', label: 'Текст', default: '', quickOnCanvas: true },
          link: { type: 'link', label: 'Ссылка', default: { kind: 'none' }, quickOnCanvas: true },
          radius: { type: 'number', label: 'Радиус', default: '', min: 0, max: 48, step: 1, unit: 'px', quickOnCanvas: true },
        },
      },
      secondaryButton: {
        label: 'Кнопка 2',
        group: 'Кнопки',
        icon: 'fa-circle-dot',
        tags: ['Кнопка'],
        preview: (values) => {
          const parts = []
          if (values.borderColor) parts.push(`граница: ${values.borderColor}`)
          if (values.radius != null && values.radius !== '') parts.push(`радиус: ${values.radius}px`)
          return parts.join(', ')
        },
        fields: {
          bgColor: { type: 'color', label: 'Фон', default: '', quickOnCanvas: true },
          bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%', quickOnCanvas: true },
          textColor: { type: 'color', label: 'Текст', default: '', quickOnCanvas: true },
          link: { type: 'link', label: 'Ссылка', default: { kind: 'none' }, quickOnCanvas: true },
          borderColor: { type: 'color', label: 'Граница', default: '', quickOnCanvas: true },
          radius: { type: 'number', label: 'Радиус', default: '', min: 0, max: 48, step: 1, unit: 'px', quickOnCanvas: true },
        },
      },
    },
  },
}
