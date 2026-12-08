import type { BlockSchema } from '@/types'
import { makeSectionSkinTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const faqMagazine01Schema: BlockSchema = {
  ...makeSectionSkinTokensSchema({ backgroundSection: 'background', contentSection: 'content' }),

  ...makeTypographyDesktopMobileSchema({ section: 'content' }),


  kicker: {
    type: 'text',
    label: 'Кикер',
    default: 'ВОПРОСЫ',
  },
  title: {
    type: 'textarea',
    label: 'Заголовок',
    default: 'Частые вопросы',
    rows: 2,
  },
  subtitle: {
    type: 'textarea',
    label: 'Подзаголовок',
    default: 'Короткие ответы про сроки, оплату, документы и гарантию.',
    rows: 3,
  },

  openMode: {
    type: 'select',
    label: 'Режим открытия',
    default: 'single',
    options: [
      { label: 'Один открыт (аккордеон)', value: 'single' },
      { label: 'Несколько открытых', value: 'multiple' },
    ],
  },
  openFirst: {
    type: 'boolean',
    label: 'Открыть первый пункт по умолчанию',
    default: true,
  },
  showNumbers: {
    type: 'boolean',
    label: 'Показывать номера',
    default: true,
  },
  compact: {
    type: 'boolean',
    label: 'Компактные отступы',
    default: false,
  },

  items: {
    type: 'repeater',
    label: 'Вопросы',
    description: 'Список Q&A для аккордеона.',
    fields: {
      question: {
        type: 'text',
        label: 'Вопрос',
        default: 'Вопрос',
        required: true,
      },
      answer: {
        type: 'textarea',
        label: 'Ответ',
        default: 'Ответ…',
        rows: 4,
      },
    },
  },

  accentColor: {
    type: 'color',
    label: 'Акцентный цвет',
    default: 'var(--color-primary)',
  },
}
