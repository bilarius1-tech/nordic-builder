import type { BlockDefinition } from '@/types'
import { newsCompact01Default } from './data'
import { newsCompact01Schema } from './schema'
import { NewsCompact01Editor } from './Editor'

export const NewsCompact01: BlockDefinition = {
  id: 'news-compact-01',
  name: 'News Compact 01',
  category: 'page',
  icon: 'fa-list',
  description: 'Компактный список новостей с live-подключением к InstantCMS.',
  version: '1.0.0',
  tags: ['news', 'cms', 'dynamic', 'instant', 'compact'],
  schema: newsCompact01Schema,
  getDefaultData: () => newsCompact01Default,
  Editor: NewsCompact01Editor,
  contentBinding: {
    supported: true,
    defaultEntityType: 'news',
    entityTypes: ['news'],
    mappingPreset: 'newsGrid',
    supportsManualFallback: true,
  },
}
