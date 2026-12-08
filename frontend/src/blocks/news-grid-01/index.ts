import type { BlockDefinition } from '@/types'
import { newsGrid01Default } from './data'
import { newsGrid01Schema } from './schema'
import { NewsGrid01Editor } from './Editor'

export const NewsGrid01: BlockDefinition = {
  id: 'news-grid-01',
  name: 'News Grid 01',
  category: 'grids',
  icon: 'fa-newspaper',
  description: 'Сетка новостей с поддержкой live-контента InstantCMS.',
  version: '1.0.0',
  tags: ['news', 'cms', 'dynamic', 'instant'],
  schema: newsGrid01Schema,
  getDefaultData: () => newsGrid01Default,
  Editor: NewsGrid01Editor,
  contentBinding: {
    supported: true,
    defaultEntityType: 'news',
    entityTypes: ['news'],
    mappingPreset: 'newsGrid',
    supportsManualFallback: true,
  },
}
