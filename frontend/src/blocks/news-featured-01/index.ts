import type { BlockDefinition } from '@/types'
import { newsFeatured01Default } from './data'
import { newsFeatured01Schema } from './schema'
import { NewsFeatured01Editor } from './Editor'

export const NewsFeatured01: BlockDefinition = {
  id: 'news-featured-01',
  name: 'News Featured 01',
  category: 'grids',
  icon: 'fa-star',
  description: 'Главная новость с featured-материалом и боковой колонкой InstantCMS.',
  version: '1.0.0',
  tags: ['news', 'cms', 'dynamic', 'instant', 'featured'],
  schema: newsFeatured01Schema,
  getDefaultData: () => newsFeatured01Default,
  Editor: NewsFeatured01Editor,
  contentBinding: {
    supported: true,
    defaultEntityType: 'news',
    entityTypes: ['news'],
    mappingPreset: 'newsGrid',
    supportsManualFallback: true,
  },
}
