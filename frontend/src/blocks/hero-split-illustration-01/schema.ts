import type { BlockSchema } from '@/types'
import { makeSectionSkinTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeSeoTitleTagSchema } from '@/blocks/_shared/schemaPresets'

export const heroSplitIllustration01Schema: BlockSchema = {
  ...makeSectionSkinTokensSchema({
    backgroundSection: 'background',
    contentSection: 'content',
  }),

  title: {
    type: 'textarea',
    label: 'Заголовок',
    default: 'Найди свои\nглавные\nпреимущества',
    rows: 3,
    section: 'content',
    tab: 'content',
    group: 'Текст',
    groupOrder: 10,
    order: 10,
  },

  ...makeSeoTitleTagSchema({
    key: 'titleTag',
    defaultTag: 'h1',
    section: 'content',
    tab: 'content',
    group: 'SEO',
    groupOrder: 12,
    order: 15,
  }),
  body: {
    type: 'textarea',
    label: 'Текст',
    default: 'Не упусти возможность узнать свои\nскрытые таланты и проверь свои силы\nв новом дерзком проекте нашей\nкомпании',
    rows: 4,
    section: 'content',
    tab: 'content',
    group: 'Текст',
    groupOrder: 10,
    order: 20,
  },

  ctaLabel: {
    type: 'text',
    label: 'CTA: текст',
    default: 'Оставить заявку',
    section: 'links',
    tab: 'content',
    group: 'CTA',
    groupOrder: 20,
    order: 10,
  },
  ctaLink: {
    type: 'link',
    label: 'CTA: ссылка',
    default: '#',
    section: 'links',
    tab: 'content',
    group: 'CTA',
    groupOrder: 20,
    order: 20,
  },

  mediaSrc: {
    type: 'image',
    label: 'Media: изображение',
    default: '/1.jpg',
    recommendedSize: '1200x1200',
    aspectRatio: 1,
    section: 'media',
    tab: 'content',
    group: 'Медиа',
    groupOrder: 30,
    order: 10,
    description: 'Локальный путь (/1.jpg) или загруженный ассет (nb-asset://...).',
  },
  mediaSrcAlt: {
    type: 'text',
    label: 'Media: ALT',
    default: '',
    advanced: true,
    section: 'media',
    tab: 'content',
    group: 'Медиа',
    groupOrder: 30,
    order: 20,
    description: 'Если изображение декоративное — ALT лучше оставить пустым.',
  },
}

