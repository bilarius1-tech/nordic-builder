import type { BlockDefinition } from '@/types'
import { heroMagazine01Default } from './data'
import { heroMagazine01Schema } from './schema'
import { HeroMagazine01Editor } from './Editor'

export const HeroMagazine01: BlockDefinition = {
  id: 'hero-magazine-01',
  name: 'Hero Magazine 01 — Cover',
  category: 'hero',
  icon: 'fa-newspaper',
  description: 'Журнальный hero: кикер, крупный заголовок, обложка, хайлайты, чистая типографика.',
  version: '1.0.0',
  tags: ['hero', 'magazine', 'editorial', 'nordic'],
  schema: heroMagazine01Schema,
  getDefaultData: () => heroMagazine01Default,
  Editor: HeroMagazine01Editor,
}
