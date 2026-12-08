import type { BlockDefinition } from '@/types'
import { heroReference01Default } from './data'
import { heroReference01Schema } from './schema'
import { HeroReference01Editor } from './Editor'

export const HeroReference01: BlockDefinition = {
  id: 'hero-reference-01',
  name: 'Hero — Референс 01 (Sidebar Standard)',
  category: 'hero',
  icon: 'fa-layer-group',
  description: 'Эталонный hero-блок: фон (фото/видео + оверлей), бейдж/иконки, заголовок/подзаголовок, медиа-панель (фото/видео), мета, пункты, метрики, 2 CTA + overrides.',
  version: '1.0.0',
  tags: ['hero', 'reference', 'standard', 'overrides', 'media', 'background'],
  schema: heroReference01Schema,
  getDefaultData: () => heroReference01Default,
  Editor: HeroReference01Editor,
}

export default HeroReference01
