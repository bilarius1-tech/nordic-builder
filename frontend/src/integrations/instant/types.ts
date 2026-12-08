export type InstantEntityType = 'news' | 'articles' | 'catalog' | 'team'

export interface InstantContentTypeOption {
  id: string
  label: string
  entityType: InstantEntityType | string
}

export interface InstantEntityOption {
  id: string
  label: string
}

export interface InstantCategoryOption {
  id: string
  label: string
  entityType: InstantEntityType | string
  contentTypeId?: string
}

export interface InstantSourceDefinition {
  entityType: string
  label: string
  contentTypes: InstantContentTypeOption[]
  categories?: InstantCategoryOption[]
  supportedSorts?: Array<'date_desc' | 'date_asc' | 'manual' | 'popular'>
  supportsFeaturedOnly?: boolean
  normalizedFields?: string[]
  fieldMappingDefinitions?: Array<{ key: string; label: string }>
}

export interface InstantSourceRegistryResponse {
  provider: 'demo' | 'instant_json_api' | string
  sources: InstantSourceDefinition[]
}

export interface InstantNormalizedCategory {
  id: string
  label: string
  slug?: string
}

export interface InstantNormalizedItem {
  id: string
  title: string
  excerpt?: string
  image?: string
  url: string
  publishedAt?: string
  category?: InstantNormalizedCategory
  badges?: string[]
  extra?: Record<string, any>
}

export interface InstantQueryRequest {
  entityType: string
  contentTypeId?: string
  categoryIds?: string[]
  limit?: number
  sort?: 'date_desc' | 'date_asc' | 'manual' | 'popular'
  featuredOnly?: boolean
  filters?: Record<string, any>
}

export interface InstantQueryResponse {
  items: InstantNormalizedItem[]
  total?: number
}

export interface InstantTemplateLayoutComponent {
  type: string
  title?: string
  blockType?: string
  schemaKind?: string
  schemaContract?: string
  preset?: string
  contentModel?: string
  entityType?: string
  contentTypeId?: string
  categoryId?: string
  limit?: number
  sort?: 'date_desc' | 'date_asc' | 'manual' | 'popular'
  view?: 'cards' | 'compact' | string
  featuredOnly?: boolean
  settings?: Record<string, any>
  dsl?: Record<string, any>
  sections?: InstantSchemaSection[]
}

export interface InstantSchemaSectionChild {
  type: string
  source?: string
  label?: string
  enabled?: boolean
  variant?: string
  wrapper?: string
}

export interface InstantSchemaSectionBlock extends InstantSchemaSectionChild {
  children?: InstantSchemaSectionChild[]
}

export interface InstantSchemaSection {
  key: string
  title?: string
  layout?: string
  columns?: number
  templateId?: string
  blocks?: InstantSchemaSectionBlock[]
}

export interface InstantTemplateSlot {
  key: string
  label: string
  layout?: string
  container?: 'boxed' | 'wide' | 'full' | string
  emphasis?: 'default' | 'muted' | 'strong' | string
  allowedWidgets?: string[]
  components?: InstantTemplateLayoutComponent[]
  componentsCount?: number
}

export interface InstantTemplateDefinition {
  key: string
  title: string
  updatedAt?: string
  slots: InstantTemplateSlot[]
}

export interface InstantTemplateLayoutsResponse {
  ok?: boolean
  templates?: InstantTemplateDefinition[]
}

export interface InstantTemplateSnapshotSlot {
  key: string
  label: string
  layout?: string
  container?: 'boxed' | 'wide' | 'full' | string
  emphasis?: 'default' | 'muted' | 'strong' | string
  allowedWidgets?: string[]
  components: InstantTemplateLayoutComponent[]
}

export interface InstantTemplateSnapshot {
  schemaVersion: string
  source: string
  key: string
  title: string
  updatedAt?: string
  slotOrder: string[]
  slots: Record<string, InstantTemplateSnapshotSlot>
  activeSlotKey?: string
}

export interface InstantTemplateLayoutSaveRequest {
  templateKey: string
  layout: {
    slots: Array<{
      key: string
      label?: string
      layout?: string
      container?: 'boxed' | 'wide' | 'full' | string
      emphasis?: 'default' | 'muted' | 'strong' | string
      allowedWidgets?: string[]
      components: InstantTemplateLayoutComponent[]
    }>
  }
}
