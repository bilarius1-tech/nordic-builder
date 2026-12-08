import type { BlockDefinition } from '@/types'
import { newsTimeline01Default } from './data'
import { newsTimeline01Schema } from './schema'
import { NewsTimeline01Editor } from './Editor'

export const NewsTimeline01: BlockDefinition = {
  id: 'news-timeline-01',
  name: 'News Timeline 01',
  category: 'page',
  icon: 'fa-stream',
  description: 'Хронологическая лента новостей с live-контентом InstantCMS.',
  version: '1.0.0',
  tags: ['news', 'cms', 'dynamic', 'instant', 'timeline'],
  schema: newsTimeline01Schema,
  getDefaultData: () => newsTimeline01Default,
  Editor: NewsTimeline01Editor,
  contentBinding: {
    supported: true,
    defaultEntityType: 'news',
    entityTypes: ['news'],
    mappingPreset: 'newsGrid',
    supportsManualFallback: true,
  },
}
