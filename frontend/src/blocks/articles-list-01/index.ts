import type { BlockDefinition } from '@/types'
import { articlesList01Default } from './data'
import { articlesList01Schema } from './schema'
import { ArticlesList01Editor } from './Editor'

export const ArticlesList01: BlockDefinition = {
  id: 'articles-list-01',
  name: 'Articles List 01',
  category: 'page',
  icon: 'fa-align-left',
  description: 'Список статей с live-подключением к InstantCMS.',
  version: '1.0.0',
  tags: ['articles', 'cms', 'dynamic', 'instant'],
  schema: articlesList01Schema,
  getDefaultData: () => articlesList01Default,
  Editor: ArticlesList01Editor,
  contentBinding: {
    supported: true,
    defaultEntityType: 'articles',
    entityTypes: ['articles'],
    mappingPreset: 'articlesList',
    supportsManualFallback: true,
  },
}
