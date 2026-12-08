import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'

export const designBlock01Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

  backgroundColor: {
    type: 'color',
    label: 'Фон секции',
    section: 'background',
    default: '#ffffff',
    description: 'Фон “Дизайн блока”. Если хотите картинку/градиент — пока делаем это через элементы (shape/image) поверх фона.',
  },

  minHeightDesktop: {
    type: 'number',
    label: 'Мин. высота (desktop)',
    section: 'layout',
    default: 520,
    min: 100,
    max: 4000,
    step: 10,
    unit: 'px',
  },
  minHeightMobile: {
    type: 'number',
    label: 'Мин. высота (mobile ≤ 480)',
    section: 'layout',
    default: 520,
    min: 100,
    max: 4000,
    step: 10,
    unit: 'px',
  },
}
