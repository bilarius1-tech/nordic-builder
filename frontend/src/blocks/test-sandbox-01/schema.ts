import type { BlockSchema } from '@/types'
import { makeSectionSkinTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeCardSurfaceSchema, makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const testSandbox01Schema: BlockSchema = {
  ...makeSectionSkinTokensSchema({ backgroundSection: 'background', contentSection: 'content' }),

  ...makeTypographyDesktopMobileSchema({ section: 'content', order: 5 }),

  // Shared UX preset: surfaces/cards (radius/border/shadow/background)
  ...makeCardSurfaceSchema({ section: 'background' }),

  mediaImage: { type: 'image', label: 'Изображение (on-canvas)', default: '', section: 'media', tab: 'content', group: 'Медиа', groupOrder: 15, order: 10, recommendedSize: '1600x1200', aspectRatio: 4 / 3 },
  mediaImageAlt: { type: 'text', label: 'Изображение: ALT', default: '', section: 'media', tab: 'content', group: 'Медиа', groupOrder: 15, order: 11, advanced: true },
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
  subtitle: { type: 'textarea', label: 'Подзаголовок', default: 'Короткий подзаголовок с пояснением. На мобилке всё в одну колонку.', rows: 3, section: 'content', tab: 'content', group: 'Текст', groupOrder: 10, order: 20 },


  body: { type: 'textarea', label: 'Основной текст', default: 'Пара предложений с пояснением. Это поле редактируется прямо на холсте кликом по тексту — как в magazine-блоках.', rows: 4, section: 'content', tab: 'content', group: 'Текст', groupOrder: 10, order: 30 },


  showCta: { type: 'boolean', label: 'Показывать CTA', default: true, section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 50 },
  ctaLabel: { type: 'text', label: 'CTA: текст', default: 'Оставить заявку', section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 60, showIf: (d) => !!(d as any)?.showCta },
  ctaLink: { type: 'link', label: 'CTA: ссылка', section: 'links', tab: 'content', group: 'CTA', groupOrder: 10, order: 70, showIf: (d) => !!(d as any)?.showCta },
}

