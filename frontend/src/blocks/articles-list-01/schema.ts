import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'

export const articlesList01Schema: BlockSchema = {
  ...makeSectionSkinSchema({ backgroundSection: 'background', contentSection: 'content' }),
  title: {
    type: 'text',
    label: 'Заголовок',
    section: 'content',
    tab: 'content',
    group: 'Текст',
    groupOrder: 10,
    order: 10,
    default: 'Полезные статьи',
  },
  subtitle: {
    type: 'textarea',
    label: 'Подзаголовок',
    section: 'content',
    tab: 'content',
    group: 'Текст',
    groupOrder: 10,
    order: 20,
    rows: 3,
    default: 'Лонгриды, инструкции и кейсы, которые можно подтягивать live из InstantCMS.',
  },
  items: {
    type: 'repeater',
    label: 'Статьи',
    section: 'content',
    tab: 'content',
    group: 'Статьи',
    groupOrder: 20,
    order: 10,
    fields: {
      title: { type: 'text', label: 'Заголовок', order: 10, default: 'Заголовок статьи' },
      excerpt: { type: 'textarea', label: 'Краткое описание', order: 20, rows: 3, default: 'Короткое описание статьи.' },
      category: { type: 'text', label: 'Категория', order: 30, default: 'Статьи' },
      publishedAt: { type: 'text', label: 'Дата', order: 40, default: '2026-03-01' },
      link: { type: 'link', label: 'Ссылка', order: 50 },
    },
  },
}
