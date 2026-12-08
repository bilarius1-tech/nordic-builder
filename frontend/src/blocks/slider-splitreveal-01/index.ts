import type { BlockDefinition } from '@/types'
import { sliderSplitreveal01Schema } from './schema'
import { sliderSplitreveal01Default } from './data'
import { SliderSplitreveal01Editor } from './Editor'

export const SliderSplitreveal01: BlockDefinition = {
  id: 'slider-splitreveal-01',
  name: 'Слайдер — Split reveal (01)',
  category: 'sliders',
  icon: 'fa-clone',
  description: 'Переход «шторкой» (clip-path) + крупная типографика на фоне. Экспорт (ZIP/file://) поддержан через export-runtime.',
  version: '1.0.0',
  tags: ['design', 'sliders', 'magazine', 'hero', 'reveal'],
  schema: sliderSplitreveal01Schema,
  getDefaultData: () => sliderSplitreveal01Default,
  Editor: SliderSplitreveal01Editor as any,
}

export default SliderSplitreveal01
