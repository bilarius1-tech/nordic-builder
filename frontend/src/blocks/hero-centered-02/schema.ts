import type { BlockSchema } from '@/types'
import { makeSectionSkinTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeSeoTitleTagSchema } from '@/blocks/_shared/schemaPresets'

// ВАЖНО:
// 1) tab допустим только: content | layout
// 2) section допустим только: background | content | media | links | other
// 3) ссылки: только type="link"
// 4) каждое поле имеет order

export const heroCentered02Schema: BlockSchema = {
  ...makeSectionSkinTokensSchema({ backgroundSection: 'background', contentSection: 'content' }),

  kicker: {
    type: 'text',
    label: 'Кикер (необязательно)',
    default: '',
    section: 'content',
    tab: 'content',
    group: 'Текст',
    groupOrder: 20,
    order: 5,
  },

  showBadge: {
    type: 'boolean',
    label: 'Показывать бейдж',
    default: true,
    section: 'content',
    tab: 'content',
    group: 'Бейдж',
    groupOrder: 10,
    order: 10,
  },
  badgeText: {
    type: 'text',
    label: 'Текст бейджа',
    default: 'Новое поступление',
    section: 'content',
    tab: 'content',
    group: 'Бейдж',
    groupOrder: 10,
    order: 20,
    showIf: (d) => !!(d as any)?.showBadge,
  },

  title: {
    type: 'text',
    label: 'Заголовок',
    default: 'Весенняя коллекция',
    required: true,
    section: 'content',
    tab: 'content',
    group: 'Текст',
    groupOrder: 20,
    order: 10,
  },
  ...makeSeoTitleTagSchema({
    key: 'titleTag',
    label: 'Тег заголовка (SEO)',
    defaultTag: 'h1',
    section: 'other',
    tab: 'content',
    group: 'SEO',
    groupOrder: 90,
    order: 10,
  }),
  subtitle: {
    type: 'text',
    label: 'Подзаголовок',
    default: 'Свежий взгляд на классику',
    required: true,
    section: 'content',
    tab: 'content',
    group: 'Текст',
    groupOrder: 20,
    order: 20,
  },
  body: {
    type: 'textarea',
    label: 'Текст',
    default: 'Лёгкость и комфорт в каждой детали. Откройте для себя новые образы.',
    rows: 4,
    section: 'content',
    tab: 'content',
    group: 'Текст',
    groupOrder: 20,
    order: 30,
  },

  primaryText: {
    type: 'text',
    label: 'Кнопка 1: текст',
    default: 'Каталог',
    section: 'links',
    tab: 'content',
    group: 'CTA',
    groupOrder: 30,
    order: 10,
  },
  primaryLink: {
    type: 'link',
    label: 'Кнопка 1: ссылка',
    section: 'links',
    tab: 'content',
    group: 'CTA',
    groupOrder: 30,
    order: 20,
  },
  secondaryText: {
    type: 'text',
    label: 'Кнопка 2: текст',
    default: 'Подробнее',
    section: 'links',
    tab: 'content',
    group: 'CTA',
    groupOrder: 30,
    order: 30,
  },
  secondaryLink: {
    type: 'link',
    label: 'Кнопка 2: ссылка',
    section: 'links',
    tab: 'content',
    group: 'CTA',
    groupOrder: 30,
    order: 40,
  },
}

