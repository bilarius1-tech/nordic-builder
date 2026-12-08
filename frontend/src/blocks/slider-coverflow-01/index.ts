import type { BlockDefinition } from '@/types'
import { sliderCoverflow01Schema } from './schema'
import { sliderCoverflow01Default } from './data'
import { SliderCoverflow01Editor } from './Editor'

export const SliderCoverflow01: BlockDefinition = {
  id: 'slider-coverflow-01',
  name: 'Слайдер — Coverflow (01)',
  category: 'sliders',
  icon: 'fa-images',
  description: 'Coverflow-витрина с snap‑прокруткой. Экспорт (ZIP/file://) поддержан через data-nb-slider + runtime.',
  version: '1.0.0',
  tags: ['design', 'sliders', 'magazine', 'coverflow'],
  schema: sliderCoverflow01Schema,
  getDefaultData: () => sliderCoverflow01Default,
  Editor: SliderCoverflow01Editor as any,
}

export default SliderCoverflow01
