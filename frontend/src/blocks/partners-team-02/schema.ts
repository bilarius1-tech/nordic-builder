import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const partnersTeam02Schema: BlockSchema = {
  ...makeSectionSkinSchema({ backgroundSection: 'background', contentSection: 'content' }),
  ...makeTypographyDesktopMobileSchema({ section: 'content' }),

  kicker: { type: 'text', label: 'Кикер', default: 'НАША КОМАНДА', section: 'content' as any },
  title: { type: 'text', label: 'Заголовок', default: 'Команда, которая делает результат', section: 'content' as any },
  subtitle: { type: 'textarea', label: 'Подзаголовок', default: '6 карточек — удобно для студии или агентства.', rows: 2, section: 'content' as any },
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

  avatarRadius: { type: 'number', label: 'Скругление фото', default: 999, min: 0, max: 999, step: 1, unit: 'px', section: 'other' as any },
  cardRadius: { type: 'number', label: 'Скругление карточек', default: 18, min: 0, max: 40, step: 1, unit: 'px', section: 'other' as any },
  cardBg: { type: 'color', label: 'Фон карточек', default: '#F8FAFC', section: 'other' as any },
  cardBorder: { type: 'color', label: 'Обводка', default: 'rgba(15, 23, 42, 0.10)', section: 'other' as any },
}
