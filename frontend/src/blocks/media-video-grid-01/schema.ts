import type { BlockSchema } from '@/types'
import { makeSectionBackgroundFoundationTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const mediaVideoGrid01Schema: BlockSchema = {
  ...makeSectionBackgroundFoundationTokensSchema({ backgroundSection: 'background', contentSection: 'content', includeVideo: false }),

  ...makeTypographyDesktopMobileSchema({ section: 'content' }),

  title: { type: 'text', label: 'Заголовок', default: 'Видео', section: 'content' as any },
  subtitle: { type: 'text', label: 'Подзаголовок', default: 'Подборка роликов в стандартном размере', section: 'content' as any },
  showTitle: { type: 'boolean', label: 'Показывать заголовок', default: true, section: 'content' as any },

  columns: { type: 'number', label: 'Колонки', default: 3, min: 1, max: 4, step: 1, section: 'other' as any },
  gap: { type: 'number', label: 'Интервал', default: 20, min: 8, max: 48, step: 2, unit: 'px', section: 'other' as any },
  cardRadius: { type: 'number', label: 'Скругление', default: 16, min: 0, max: 30, step: 2, unit: 'px', section: 'other' as any },
  cardShadow: { type: 'boolean', label: 'Тень карточек', default: true, section: 'other' as any },
  showCaptions: { type: 'boolean', label: 'Показывать подписи', default: true, section: 'content' as any },

  videos: {
    type: 'repeater',
    label: 'Видео',
    section: 'content' as any,
    fields: {
      title: { type: 'text', label: 'Название' },
      url: { type: 'text', label: 'Ссылка на видео (VK/Rutube/Kinescope)' },
      caption: { type: 'text', label: 'Подпись' },
    },
  },
}
