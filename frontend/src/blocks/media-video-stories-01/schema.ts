import type { BlockSchema } from '@/types'
import { makeSectionBackgroundFoundationTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const mediaVideoStories01Schema: BlockSchema = {
  ...makeSectionBackgroundFoundationTokensSchema({ backgroundSection: 'background', contentSection: 'content', includeVideo: false }),

  ...makeTypographyDesktopMobileSchema({ section: 'content' }),

  title: { type: 'text', label: 'Заголовок', default: 'Видео‑сторис', section: 'content' as any },
  subtitle: { type: 'text', label: 'Подзаголовок', default: 'Вертикальный формат 9:16', section: 'content' as any },
  showTitle: { type: 'boolean', label: 'Показывать заголовок', default: true, section: 'content' as any },

  cardWidth: { type: 'number', label: 'Ширина карточки', default: 240, min: 160, max: 360, step: 10, unit: 'px', section: 'other' as any },
  gap: { type: 'number', label: 'Интервал', default: 16, min: 8, max: 40, step: 2, unit: 'px', section: 'other' as any },
  cardRadius: { type: 'number', label: 'Скругление', default: 22, min: 0, max: 30, step: 2, unit: 'px', section: 'other' as any },
  showCaptions: { type: 'boolean', label: 'Показывать подписи', default: true, section: 'content' as any },

  stories: {
    type: 'repeater',
    label: 'Сторис',
    section: 'content' as any,
    fields: {
      title: { type: 'text', label: 'Название' },
      url: { type: 'text', label: 'Ссылка на видео (VK/Rutube/Kinescope)' },
      caption: { type: 'text', label: 'Подпись' },
    },
  },
}
