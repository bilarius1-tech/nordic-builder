import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const partnersTeam01Schema: BlockSchema = {
  ...makeSectionSkinSchema({ backgroundSection: 'background', contentSection: 'content' }),
  ...makeTypographyDesktopMobileSchema({ section: 'content' }),

  kicker: { type: 'text', label: 'Кикер', default: 'КОМАНДА', section: 'content' as any },
  title: { type: 'text', label: 'Заголовок', default: 'Наша команда', section: 'content' as any },
  subtitle: { type: 'textarea', label: 'Подзаголовок', default: 'Люди, которые отвечают за продукт, дизайн и поддержку.', rows: 2, section: 'content' as any },
  showKicker: { type: 'boolean', label: 'Показывать кикер', default: true, section: 'content' as any },
  showSubtitle: { type: 'boolean', label: 'Показывать подзаголовок', default: true, section: 'content' as any },

  members: {
    type: 'repeater',
    label: 'Участники',
    section: 'content' as any,
    fields: {
      photo: { type: 'image', label: 'Фото', recommendedSize: '900x900', aspectRatio: 1 },
      photoAlt: { type: 'text', label: 'Alt-текст фото', default: 'Фото участника' },
      name: { type: 'text', label: 'Имя' },
      role: { type: 'text', label: 'Должность' },
      bio: { type: 'textarea', label: 'Описание', rows: 2 },
      socials: {
        type: 'repeater',
        label: 'Соцсети',
        fields: {
          icon: { type: 'icon', label: 'Иконка', default: { icon: 'fa-telegram', style: 'fab', color: '#0B1220' } },
          link: { type: 'link', label: 'Ссылка' },
        },
      },
    },
  },

  showBios: { type: 'boolean', label: 'Показывать описания', default: true, section: 'other' as any },
  avatarRadius: { type: 'number', label: 'Скругление фото', default: 18, min: 0, max: 40, step: 1, unit: 'px', section: 'other' as any },
  cardRadius: { type: 'number', label: 'Скругление карточек', default: 22, min: 0, max: 40, step: 1, unit: 'px', section: 'other' as any },
  cardBg: { type: 'color', label: 'Фон карточек', default: 'rgba(255,255,255,0.70)', section: 'other' as any },
  cardBorder: { type: 'color', label: 'Обводка', default: 'rgba(15, 23, 42, 0.10)', section: 'other' as any },
}
