import type { BlockSchema } from '@/types'
import { makeSectionSkinTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const faqMagazine05Schema: BlockSchema = {
  ...makeSectionSkinTokensSchema({ backgroundSection: 'background', contentSection: 'content' }),

  ...makeTypographyDesktopMobileSchema({ section: 'content' }),


  kicker: {
    type: 'text',
    label: 'Кикер',
     default: 'FAQ',
  },
  title: {
    type: 'textarea',
    label: 'Заголовок',
     default: 'Как мы работаем',
    rows: 2,
  },
  subtitle: {
    type: 'textarea',
    label: 'Подзаголовок',
     default: 'Процесс, сроки и ответственность — коротко и понятно.',
    rows: 3,
  },

  asideTitle: {
    type: 'text',
    label: 'Sidepanel: заголовок',
     default: 'Наша схема работы',
  },
  asideBody: {
    type: 'textarea',
    label: 'Sidepanel: текст',
     default:
       '1) Заявка — вы описываете задачу.\n2) Уточнение — мы задаём вопросы и предлагаем варианты.\n3) Согласование — стоимость, сроки, договор.\n4) Выполнение — работа по плану и отчётность.\n5) Сдача — результат и поддержка после.',
    rows: 6,
  },
  asideImage: {
    type: 'image',
    label: 'Sidepanel: фото',
    recommendedSize: '1200x900',
    aspectRatio: 4 / 3,
  },
  asideImageAlt: {
    type: 'text',
    label: 'Sidepanel: Alt-текст фото',
    default: '',
  },
  asidePosition: {
    type: 'select',
    label: 'Sidepanel: сторона (desktop)',
    default: 'left',
    options: [
      { label: 'Слева', value: 'left' },
      { label: 'Справа', value: 'right' },
    ],
  },
  stickyAside: {
    type: 'boolean',
    label: 'Sticky sidepanel (desktop)',
    default: true,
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

  items: {
    type: 'repeater',
    label: 'Вопросы',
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
