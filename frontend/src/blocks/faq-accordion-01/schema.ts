import type { BlockSchema } from '@/types'
import { makeSectionSkinTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeSeoTitleTagSchema, makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const faqAccordion01Schema: BlockSchema = {
  ...makeSectionSkinTokensSchema({ backgroundSection: 'background', contentSection: 'content' }),

  ...makeTypographyDesktopMobileSchema({ section: 'content', order: 5 }),


  title: { type: 'text', label: 'Заголовок', default: 'Заголовок секции', section: 'content', tab: 'content', group: 'Текст', groupOrder: 10, order: 10 },
  ...makeSeoTitleTagSchema({
    key: 'titleTag',
    defaultTag: 'h2',
    section: 'other',
    tab: 'content',
    group: 'SEO',
    groupOrder: 90,
    order: 999,
  }),
  subtitle: { type: 'textarea', label: 'Подзаголовок', default: 'Короткий подзаголовок с пояснением. На мобилке всё в одну колонку.', rows: 3, section: 'content', tab: 'content', group: 'Текст', groupOrder: 10, order: 20 },


  openFirst: {
    type: 'boolean',
    label: 'Открыть первый пункт по умолчанию',
    default: true,
    section: 'other',
    tab: 'layout',
    group: 'Аккордеон',
    groupOrder: 10,
    order: 10,
  },
  itemPaddingYPx: {
    type: 'number',
    label: 'Внутренний отступ (Y)',
    default: 24,
    min: 0,
    max: 120,
    step: 1,
    unit: 'px',
    section: 'other',
    tab: 'layout',
    group: 'Аккордеон',
    groupOrder: 10,
    order: 20,
  },
  itemGapPx: {
    type: 'number',
    label: 'Отступ между элементами',
    default: 28,
    min: 0,
    max: 160,
    step: 1,
    unit: 'px',
    section: 'other',
    tab: 'layout',
    group: 'Аккордеон',
    groupOrder: 10,
    order: 30,
  },


  items: {
    type: 'repeater',
    label: 'Вопросы',
    description: 'Список вопросов и ответов для аккордеона.',
    section: 'content',
    tab: 'content',
    group: 'Элементы',
    groupOrder: 20,
    order: 40,
    fields: {
      title: { type: 'text', label: 'Вопрос', default: 'Вопрос', required: true, order: 10 },
      text: { type: 'textarea', label: 'Ответ', default: 'Ответ…', rows: 4, order: 20 },
    },
  },
}

