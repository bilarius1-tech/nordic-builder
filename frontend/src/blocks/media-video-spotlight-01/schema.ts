import type { BlockSchema } from '@/types'
import { makeSectionBackgroundFoundationTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const mediaVideoSpotlight01Schema: BlockSchema = {
  ...makeSectionBackgroundFoundationTokensSchema({ backgroundSection: 'background', contentSection: 'content', includeVideo: false }),

  ...makeTypographyDesktopMobileSchema({ section: 'content' }),

  title: { type: 'text', label: 'Заголовок', default: 'Главное видео', section: 'content' as any, order: 10 },
  subtitle: { type: 'text', label: 'Подзаголовок', default: 'Ключевой ролик с описанием', section: 'content' as any, order: 20 },
  body: { type: 'textarea', label: 'Описание', default: 'Короткий абзац о том, зачем это видео и что оно даёт клиенту.', rows: 3, section: 'content' as any, order: 30 },
  showTitle: { type: 'boolean', label: 'Показывать заголовок', default: true, section: 'content' as any, order: 40 },

  videoUrl: { type: 'text', label: 'Ссылка на видео (VK/Rutube/Kinescope)', section: 'media' as any, order: 10 },

  points: {
    type: 'repeater',
    label: 'Пункты',
    section: 'content' as any,
    order: 50,
    fields: {
      text: { type: 'text', label: 'Текст' },
    },
  },
}
