import type { BlockDefinition } from '@/types'
import { catalogCards01Default } from './data'
import { catalogCards01Schema } from './schema'
import { CatalogCards01Editor } from './Editor'

export const CatalogCards01: BlockDefinition = {
  id: 'catalog-cards-01',
  name: 'Catalog Cards 01',
  category: 'shop',
  icon: 'fa-box-open',
  description: 'Карточки каталога с live-подключением к InstantCMS.',
  version: '1.0.0',
  tags: ['catalog', 'cms', 'dynamic', 'instant'],
  schema: catalogCards01Schema,
  getDefaultData: () => catalogCards01Default,
  Editor: CatalogCards01Editor,
  contentBinding: {
    supported: true,
    defaultEntityType: 'catalog',
    entityTypes: ['catalog'],
    mappingPreset: 'catalogCards',
    supportsManualFallback: true,
  },
}
