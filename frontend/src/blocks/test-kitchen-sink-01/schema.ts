import type { BlockSchema } from '@/types'
import { makeSectionSkinTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeCardSurfaceSchema, makeSeoTitleTagSchema, makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'
// ВАЖНО:
// 1. Возможные tab: "content" | "layout".
// 2. Возможные section: "background" | "content" | "media" | "links" | "other". НИКАКИХ "buttons" или "text"!
// 3. Для полей-ссылок использовать ТОЛЬКО type: "link".
// 4. Картинки (type: "image") всегда должны сопровождаться текстовым полем ALT.
// 5. Каждое поле должно иметь "order".

export const testKitchenSink01Schema: BlockSchema = {
  ...makeSectionSkinTokensSchema({ backgroundSection: 'background', contentSection: 'content' }),

  ...makeTypographyDesktopMobileSchema({ section: 'content', order: 5 }),

  // Shared UX preset: surfaces/cards (radius/border/shadow/background)
  ...makeCardSurfaceSchema({ section: 'background' }),

  mediaImage: { type: 'image', label: 'Изображение (on-canvas)', default: '/3.jpg', section: 'media', tab: 'content', group: 'Медиа', groupOrder: 15, order: 10, recommendedSize: '1600x1200', aspectRatio: 4 / 3 },
  mediaImageAlt: { type: 'text', label: 'Изображение: ALT', default: 'Контентное изображение', section: 'media', tab: 'content', group: 'Медиа', groupOrder: 15, order: 11, advanced: true },
  mediaIcon: {
    type: 'icon',
    label: 'Иконка (on-canvas)',
    default: { icon: 'fa-star', style: 'fas', color: 'var(--color-primary)' },
    section: 'media',
    tab: 'content',
    group: 'Медиа',
    groupOrder: 15,
    order: 20,
  },

  title: { type: 'text', label: 'Заголовок', default: 'Заголовок секции', section: 'content', tab: 'content', group: 'Текст', groupOrder: 10, order: 10 },
  ...makeSeoTitleTagSchema({
    key: 'titleTag',
    defaultTag: 'h1',
    section: 'other',
    tab: 'content',
    group: 'SEO',
    groupOrder: 90,
    order: 999,
  }),
  subtitle: { type: 'textarea', label: 'Подзаголовок', default: 'Короткий подзаголовок с пояснением. На мобилке всё в одну колонку.', rows: 3, section: 'content', tab: 'content', group: 'Текст', groupOrder: 10, order: 20 },

  kicker: { type: 'text', label: 'Лейбл', default: 'Короткий лейбл', section: 'content', tab: 'content', group: 'Текст', groupOrder: 10, order: 5 },

  body: { type: 'textarea', label: 'Основной текст', default: 'Пара предложений с пояснением. Это поле редактируется прямо на холсте кликом по тексту — как в magazine-блоках.', rows: 4, section: 'content', tab: 'content', group: 'Текст', groupOrder: 10, order: 30 },


  showPrimary: { type: 'boolean', label: 'Показывать кнопку 1', default: true, section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 50 },
  primaryText: { type: 'text', label: 'Кнопка 1: текст', default: 'Оставить заявку', section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 60, showIf: (d) => !!(d as any)?.showPrimary },
  primaryLink: { type: 'link', label: 'Кнопка 1: ссылка', section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 70, showIf: (d) => !!(d as any)?.showPrimary },

  showSecondary: { type: 'boolean', label: 'Показывать кнопку 2', default: false, section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 80 },
  secondaryText: {
    type: 'text',
    label: 'Кнопка 2: текст',
    default: 'Подробнее',
    section: 'links',
    tab: 'content',
    group: 'CTA',
    groupOrder: 10,
    order: 90,
    showIf: (d) => !!(d as any)?.showSecondary,
  },
  secondaryLink: {
    type: 'link',
    label: 'Кнопка 2: ссылка',
    section: 'links',
    tab: 'content',
    group: 'CTA',
    groupOrder: 10,
    order: 100,
    showIf: (d) => !!(d as any)?.showSecondary,
  },
}

