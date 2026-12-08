import type { BlockDefinition } from '@/types'
import { dividerMarquee01Default } from './data'
import { dividerMarquee01Schema } from './schema'
import { DividerMarquee01Editor } from './Editor'

export const DividerMarquee01: BlockDefinition = {
  id: 'divider-marquee-01',
  name: 'Драйвер — Марки (бегущий текст)',
  category: 'custom',
  icon: 'fa-wave-square',
  description: 'Дизайнерский разделитель с бегущим текстом в две строки (разные направления).',
  version: '1.0.0',
  tags: ['divider', 'marquee', 'text', 'editorial', 'magazine'],
  schema: dividerMarquee01Schema,
  getDefaultData: () => dividerMarquee01Default,
  Editor: DividerMarquee01Editor,
}

export default DividerMarquee01
