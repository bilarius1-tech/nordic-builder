import type { BlockSchema } from '@/types'
import { makeSectionSkinTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeCardSurfaceSchema, makeSeoTitleTagSchema, makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'
// ВАЖНО:
// 1. Возможные tab: "content" | "layout".
// 2. Возможные section: "background" | "content" | "media" | "links" | "other". НИКАКИХ "buttons" или "text"!
// 3. Для полей-ссылок использовать ТОЛЬКО type: "link".
// 4. Картинки (type: "image") всегда должны сопровождаться текстовым полем ALT.
// 5. Каждое поле должно иметь "order".

export const heroPortfolio01Schema: BlockSchema = {
  ...makeSectionSkinTokensSchema({ backgroundSection: 'background', contentSection: 'content' }),

  ...makeTypographyDesktopMobileSchema({ section: 'content', order: 5 }),

  // Shared UX preset: surfaces/cards (radius/border/shadow/background)
  ...makeCardSurfaceSchema({ section: 'background' }),

  mediaImage: { type: 'image', label: 'Изображение (on-canvas)', default: '/human4.png', section: 'media', tab: 'content', group: 'Медиа', groupOrder: 15, order: 10, recommendedSize: '1200x1600', aspectRatio: 3 / 4 },
  mediaImageAlt: { type: 'text', label: 'Изображение: ALT', default: 'Портрет персоны', section: 'media', tab: 'content', group: 'Медиа', groupOrder: 15, order: 11, advanced: true },

  kicker: { type: 'text', label: 'Кикер (опционально)', default: '', section: 'content', tab: 'content', group: 'Профиль', groupOrder: 10, order: 5, advanced: true },
  title: { type: 'text', label: 'Имя', default: 'Анна Иванова', section: 'content', tab: 'content', group: 'Профиль', groupOrder: 10, order: 10 },
  ...makeSeoTitleTagSchema({
    key: 'titleTag',
    defaultTag: 'h1',
    section: 'other',
    tab: 'content',
    group: 'SEO',
    groupOrder: 90,
    order: 999,
  }),
  subtitle: { type: 'text', label: 'Профессия', default: 'UI/UX дизайнер', section: 'content', tab: 'content', group: 'Профиль', groupOrder: 10, order: 20 },
  body: { type: 'textarea', label: 'Описание (опционально)', default: '', rows: 3, section: 'content', tab: 'content', group: 'Профиль', groupOrder: 10, order: 25, advanced: true },

  aboutTitle: { type: 'text', label: 'Обо мне: заголовок', default: 'Обо мне', section: 'content', tab: 'content', group: 'Обо мне', groupOrder: 20, order: 30 },
  aboutText: { type: 'textarea', label: 'Обо мне: текст', default: 'Делаю интерфейсы, которые выглядят просто и работают эффективно. 6+ лет опыта, исследования, прототипирование, дизайн-системы.', rows: 4, section: 'content', tab: 'content', group: 'Обо мне', groupOrder: 20, order: 40 },

  showPrimary: { type: 'boolean', label: 'Показывать кнопку', default: true, section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 10 },
  primaryText: { type: 'text', label: 'Кнопка: текст', default: 'Связаться', section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 20, showIf: (d) => !!(d as any)?.showPrimary },
  primaryLink: { type: 'link', label: 'Кнопка: ссылка', section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 30, showIf: (d) => !!(d as any)?.showPrimary },

  showCv: { type: 'boolean', label: 'Показывать ссылку CV', default: true, section: 'links', tab: 'content', group: 'CV', groupOrder: 20, order: 40 },
  cvText: { type: 'text', label: 'CV: текст', default: 'Скачать CV', section: 'links', tab: 'content', group: 'CV', groupOrder: 20, order: 50, showIf: (d) => !!(d as any)?.showCv },
  cvLink: { type: 'link', label: 'CV: ссылка', section: 'links', tab: 'content', group: 'CV', groupOrder: 20, order: 60, showIf: (d) => !!(d as any)?.showCv },
}

