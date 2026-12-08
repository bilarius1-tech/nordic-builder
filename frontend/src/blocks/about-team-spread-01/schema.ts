import type { BlockSchema } from '@/types'
import { makeSectionSkinTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeCardSurfaceSchema, makeSeoTitleTagSchema, makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'
// ВАЖНО:
// 1. Возможные tab: "content" | "layout".
// 2. Возможные section: "background" | "content" | "media" | "links" | "other". НИКАКИХ "buttons" или "text"!
// 3. Для полей-ссылок использовать ТОЛЬКО type: "link".
// 4. Картинки (type: "image") всегда должны сопровождаться текстовым полем ALT.
// 5. Каждое поле должно иметь "order".

export const aboutTeamSpread01Schema: BlockSchema = {
  ...makeSectionSkinTokensSchema({ backgroundSection: 'background', contentSection: 'content' }),

  ...makeTypographyDesktopMobileSchema({ section: 'content', order: 5 }),

  // Shared UX preset: surfaces/cards (radius/border/shadow/background)
  ...makeCardSurfaceSchema({ section: 'background' }),

  title: { type: 'text', label: 'Заголовок', default: 'О компании', section: 'content', tab: 'content', group: 'Текст', groupOrder: 10, order: 10 },
  ...makeSeoTitleTagSchema({
    key: 'titleTag',
    defaultTag: 'h2',
    section: 'other',
    tab: 'content',
    group: 'SEO',
    groupOrder: 90,
    order: 999,
  }),

  subtitle: {
    type: 'textarea',
    label: 'Подзаголовок',
    default: 'Коротко рассказываем, чем живёт команда и как мы работаем.',
    rows: 3,
    section: 'content',
    tab: 'content',
    group: 'Текст',
    groupOrder: 10,
    order: 20,
  },

  body: {
    type: 'textarea',
    label: 'Текст',
    default: 'Небольшой абзац о подходе, опыте и ценностях. На десктопе — липкая колонка слева, команда — справа.',
    rows: 4,
    section: 'content',
    tab: 'content',
    group: 'Текст',
    groupOrder: 10,
    order: 30,
  },

  showPrimary: { type: 'boolean', label: 'Показывать CTA', default: true, section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 40 },
  primaryText: {
    type: 'text',
    label: 'CTA: текст',
    default: 'Связаться с нами',
    section: 'links',
    tab: 'content',
    group: 'CTA',
    groupOrder: 10,
    order: 50,
    showIf: (d) => !!(d as any)?.showPrimary,
  },
  primaryLink: { type: 'link', label: 'CTA: ссылка', section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 60, showIf: (d) => !!(d as any)?.showPrimary },

  showSecondary: { type: 'boolean', label: 'Показывать вторую CTA', default: false, section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 61 },
  secondaryText: {
    type: 'text',
    label: 'CTA 2: текст',
    default: 'Подробнее',
    section: 'links',
    tab: 'content',
    group: 'CTA',
    groupOrder: 10,
    order: 62,
    showIf: (d) => !!(d as any)?.showSecondary,
  },
  secondaryLink: {
    type: 'link',
    label: 'CTA 2: ссылка',
    section: 'links',
    tab: 'content',
    group: 'CTA',
    groupOrder: 10,
    order: 63,
    showIf: (d) => !!(d as any)?.showSecondary,
  },

  showCornerNotes: { type: 'boolean', label: 'Показывать заметки в углах (desktop)', default: true, section: 'other', tab: 'content', group: 'Заметки', groupOrder: 30, order: 70 },
  cornerNoteTopRight: {
    type: 'textarea',
    label: 'Заметка: сверху справа',
    default: '12+ лет опыта\nв строительстве и отделке',
    rows: 2,
    section: 'other',
    tab: 'content',
    group: 'Заметки',
    groupOrder: 30,
    order: 80,
    showIf: (d) => (d as any)?.showCornerNotes !== false,
  },
  cornerNoteBottomLeft: {
    type: 'textarea',
    label: 'Заметка: снизу слева',
    default: 'Прозрачно\nпо срокам и бюджету',
    rows: 2,
    section: 'other',
    tab: 'content',
    group: 'Заметки',
    groupOrder: 30,
    order: 90,
    showIf: (d) => (d as any)?.showCornerNotes !== false,
  },

  socialIconSizePx: {
    type: 'number',
    label: 'Иконки: размер',
    default: 18,
    min: 12,
    max: 40,
    step: 1,
    unit: 'px',
    section: 'other',
    tab: 'layout',
    group: 'Иконки',
    groupOrder: 40,
    order: 10,
  },

  teamAlt: {
    type: 'text',
    label: 'Команда: ALT по умолчанию',
    default: 'Фото участника команды',
    section: 'content',
    tab: 'content',
    group: 'Команда',
    groupOrder: 20,
    order: 95,
    advanced: true,
  },

  team: {
    type: 'repeater',
    label: 'Команда',
    description: 'Карточки участников (фото + имя + роль + соцсети).',
    section: 'content',
    tab: 'content',
    group: 'Команда',
    groupOrder: 20,
    order: 100,
    fields: {
      photoSrc: { type: 'image', label: 'Фото', default: '/fotos/our-team-01.jpg', required: true, order: 10, recommendedSize: '800x800', aspectRatio: 1 },
      photoAlt: { type: 'text', label: 'Фото: ALT', default: 'Фото участника команды', required: true, order: 11, advanced: true },
      name: { type: 'text', label: 'Имя', default: 'Имя Фамилия', required: true, order: 20 },
      role: { type: 'text', label: 'Должность', default: 'Должность', order: 30 },
      socials: {
        type: 'repeater',
        label: 'Соцсети',
        order: 40,
        fields: {
          label: { type: 'text', label: 'Подпись (aria-label)', default: 'Ссылка', order: 10 },
          icon: { type: 'icon', label: 'Иконка', default: { icon: 'fa-telegram', style: 'fab', color: 'var(--color-primary)' }, order: 20 },
          link: { type: 'link', label: 'Ссылка', order: 30 },
        },
      },
    },
  },
}

