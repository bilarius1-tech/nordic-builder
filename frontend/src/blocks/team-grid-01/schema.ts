import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'

export const teamGrid01Schema: BlockSchema = {
  ...makeSectionSkinSchema({ backgroundSection: 'background', contentSection: 'content' }),
  title: {
    type: 'text',
    label: 'Заголовок',
    section: 'content',
    tab: 'content',
    group: 'Текст',
    groupOrder: 10,
    order: 10,
    default: 'Команда проекта',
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
    default: 'Подтягивайте сотрудников InstantCMS live или используйте ручной список участников.',
  },
  showBios: {
    type: 'boolean',
    label: 'Показывать био',
    section: 'other',
    tab: 'layout',
    group: 'Карточки',
    groupOrder: 20,
    order: 10,
    default: true,
  },
  team: {
    type: 'repeater',
    label: 'Участники',
    section: 'content',
    tab: 'content',
    group: 'Команда',
    groupOrder: 20,
    order: 10,
    fields: {
      photoSrc: { type: 'image', label: 'Фото', order: 10, recommendedSize: '900x900', aspectRatio: 1 },
      photoAlt: { type: 'text', label: 'ALT', order: 20, default: 'Фото участника' },
      name: { type: 'text', label: 'Имя', order: 30, default: 'Имя Фамилия' },
      role: { type: 'text', label: 'Роль', order: 40, default: 'Должность' },
      bio: { type: 'textarea', label: 'Био', order: 50, rows: 3, default: 'Короткое описание участника.' },
      profileLink: { type: 'link', label: 'Ссылка на профиль', order: 60 },
    },
  },
}
