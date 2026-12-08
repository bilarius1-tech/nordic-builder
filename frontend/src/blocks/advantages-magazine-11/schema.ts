import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { makeSeoTitleTagSchema, makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const advantagesMagazine11Schema: BlockSchema = {
  ...makeSectionSkinSchema({
    backgroundSection: 'background',
    contentSection: 'content',
    includeTextColorOverrides: true,
  }),

  ...makeTypographyDesktopMobileSchema({ section: 'content' }),

  kicker: { type: 'text', label: 'Кикер', default: 'Доказано на практике', section: 'content' },
  title: { type: 'text', label: 'Заголовок', default: 'Преимущества, которые подтверждены результатом', section: 'content' },
  ...makeSeoTitleTagSchema({
    section: 'content',
    defaultTag: 'h2',
  }),
  subtitle: {
    type: 'textarea',
    label: 'Подзаголовок',
    default: 'Короткие истории клиентов, цифры и конкретные эффекты. Блок легко масштабируется под вашу нишу.',
    rows: 3,
    section: 'content',
  },

  accentColor: { type: 'color', label: 'Акцентный цвет', default: '#2C5F2D', section: 'content' },

  columnsDesktop: {
    type: 'select',
    label: 'Колонки карточек (desktop)',
    default: '2',
    section: 'design',
    options: [
      { label: '1 колонка', value: '1' },
      { label: '2 колонки', value: '2' },
      { label: '3 колонки', value: '3' },
    ],
  },

  items: {
    type: 'repeater',
    label: 'Карточки',
    section: 'content',
    fields: {
      label: { type: 'text', label: 'Метка', default: 'КЕЙС' },
      title: { type: 'text', label: 'Заголовок', default: 'Сократили время запуска на 60%' },
      text: { type: 'textarea', label: 'Описание', default: 'Короткая подпись.', rows: 2 },
      result: { type: 'text', label: 'Результат', default: '+2.4x лидов' },
      name: { type: 'text', label: 'Имя', default: 'Мария Кузнецова' },
      role: { type: 'text', label: 'Роль', default: 'Маркетолог' },
      photo: {
        type: 'image',
        label: 'Фото',
        recommendedSize: '800x800',
        aspectRatio: 1,
      },
      photoAlt: { type: 'text', label: 'Alt-текст фото', default: '' },
      link: { type: 'link', label: 'Ссылка (опционально)' },
    },
  },
}
