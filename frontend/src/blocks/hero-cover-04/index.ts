import type { BlockDefinition } from '@/types'
import { heroCover04Default } from './data'
import { heroCover04Schema } from './schema'
import { HeroCover04Editor } from './Editor'

export const HeroCover04: BlockDefinition = {
  id: 'hero-cover-04',
  name: 'Обложка — Фото с оверлеем 04',
  category: 'hero',
  icon: 'fa-image',
  description: 'Hero с фоновым фото, оверлеем, иконками и гибкими настройками видимости элементов.',
  screenshot: '/screenshots/hero-cover-04.jpg',
  version: '1.0.0',
  tags: ['hero', 'cover', 'photo', 'overlay'],
  schema: heroCover04Schema,
  getDefaultData: () => heroCover04Default,
  Editor: HeroCover04Editor,
}
