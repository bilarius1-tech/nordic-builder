import type { BlockDefinition } from '@/types'
import { heroVideo01Default } from './data'
import { heroVideo01Schema } from './schema'
import { HeroVideo01Editor } from './Editor'

export const HeroVideo01: BlockDefinition = {
  id: 'hero-video-01',
  name: 'Hero — Видео фон 01 (Classic)',
  category: 'hero',
  icon: 'fa-film',
  description: 'Фон-видео на всю ширину + затемнение. Текст по центру/слева/справа, подзаголовок и до 2 CTA.',
  version: '1.0.0',
  tags: ['hero', 'video', 'background', 'cta'],
  schema: heroVideo01Schema,
  getDefaultData: () => heroVideo01Default,
  Editor: HeroVideo01Editor,
}

export default HeroVideo01
