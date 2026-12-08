import type { Block, BlockContentBindingDefinition, BlockSchema, ContentBinding, ContentBindingEmptyState, ContentBindingSort } from '@/types'
import { listInstantCategories, listInstantContentTypes, listInstantEntityOptions, listInstantSourceDefinitions } from '@/integrations/instant/adapter'

type BindingPanelData = {
  contentMode: 'manual' | 'binding'
  bindingEntityType: string
  bindingContentTypeId: string
  bindingCategoryId: string
  bindingLimit: number
  bindingSort: ContentBindingSort
  bindingFeaturedOnly: boolean
  bindingEmptyState: ContentBindingEmptyState
  bindingCacheTtlSeconds: number
  bindingStaleWhileRevalidate: boolean
}

function getSupportedEntityTypes(def?: BlockContentBindingDefinition): string[] {
  const values = Array.isArray(def?.entityTypes) ? def?.entityTypes?.map((v) => String(v || '').trim()).filter(Boolean) : []
  if (values.length > 0) return values
  const fallback = String(def?.defaultEntityType || '').trim()
  return fallback ? [fallback] : ['news', 'articles', 'catalog', 'team']
}

export function getContentBindingPanelData(block: Block, def?: BlockContentBindingDefinition): BindingPanelData {
  const binding = block?.binding
  const supported = getSupportedEntityTypes(def)
  const fallbackEntityType = String(binding?.entityType || def?.defaultEntityType || supported[0] || 'news').trim() || 'news'
  const categoryId = Array.isArray(binding?.query?.categoryIds) ? String(binding?.query?.categoryIds?.[0] || '').trim() : ''

  return {
    contentMode: block?.contentMode === 'binding' ? 'binding' : 'manual',
    bindingEntityType: fallbackEntityType,
    bindingContentTypeId: String(binding?.query?.contentTypeId || '').trim(),
    bindingCategoryId: categoryId,
    bindingLimit: typeof binding?.query?.limit === 'number' ? binding.query.limit : 6,
    bindingSort: (binding?.query?.sort as ContentBindingSort) || 'date_desc',
    bindingFeaturedOnly: binding?.query?.featuredOnly === true,
    bindingEmptyState: (binding?.emptyState as ContentBindingEmptyState) || 'fallbackToManual',
    bindingCacheTtlSeconds: typeof binding?.cache?.ttlSeconds === 'number' ? binding.cache.ttlSeconds : 60,
    bindingStaleWhileRevalidate: binding?.cache?.staleWhileRevalidate !== false,
  }
}

export function buildContentBindingFromPanelData(
  panel: BindingPanelData,
  def?: BlockContentBindingDefinition,
): Pick<Block, 'contentMode' | 'binding'> {
  if (panel.contentMode !== 'binding') {
    return {
      contentMode: 'manual',
      binding: undefined,
    }
  }

  const binding: ContentBinding = {
    source: 'instant',
    entityType: String(panel.bindingEntityType || def?.defaultEntityType || 'news').trim() || 'news',
    query: {
      categoryIds: panel.bindingCategoryId ? [panel.bindingCategoryId] : undefined,
      contentTypeId: String(panel.bindingContentTypeId || '').trim() || undefined,
      limit: Math.max(1, Math.min(24, Number(panel.bindingLimit || 6))),
      sort: panel.bindingSort || 'date_desc',
      featuredOnly: panel.bindingFeaturedOnly === true,
    },
    mapping: {
      preset: def?.mappingPreset || 'newsGrid',
    },
    emptyState: panel.bindingEmptyState || 'fallbackToManual',
    cache: {
      ttlSeconds: Math.max(5, Math.min(3600, Number(panel.bindingCacheTtlSeconds || 60))),
      staleWhileRevalidate: panel.bindingStaleWhileRevalidate !== false,
    },
  }

  return {
    contentMode: 'binding',
    binding,
  }
}

export function makeContentBindingPanelSchema(def?: BlockContentBindingDefinition): BlockSchema {
  const supportedEntityTypes = getSupportedEntityTypes(def)
  const sortLabels: Record<string, string> = {
    date_desc: 'Сначала новые',
    date_asc: 'Сначала старые',
    manual: 'Ручная',
    popular: 'Популярные',
  }

  return {
    contentMode: {
      type: 'select',
      label: 'Источник данных',
      section: 'content',
      tab: 'content',
      group: 'Источник данных',
      groupOrder: 0,
      order: 1,
      default: 'manual',
      options: [
        { label: 'Ручной режим', value: 'manual' },
        { label: 'Данные из InstantCMS', value: 'binding' },
      ],
      description: 'В ручном режиме блок хранит свои данные. В режиме InstantCMS контент подтягивается live в runtime.',
    },
    bindingEntityType: {
      type: 'select',
      label: 'Сущность InstantCMS',
      section: 'content',
      tab: 'content',
      group: 'Источник данных',
      groupOrder: 0,
      order: 10,
      default: def?.defaultEntityType || supportedEntityTypes[0] || 'news',
      options: 'dynamic',
      loadOptions: async () => {
        const remote = await listInstantEntityOptions(supportedEntityTypes)
        if (remote.length > 0) {
          return remote.map((entry) => ({ label: entry.label, value: entry.id }))
        }
        return supportedEntityTypes.map((entityType) => ({
          label: entityType,
          value: entityType,
        }))
      },
      showIf: (d) => d?.contentMode === 'binding',
    },
    bindingContentTypeId: {
      type: 'select',
      label: 'Тип контента',
      section: 'content',
      tab: 'content',
      group: 'Источник данных',
      groupOrder: 0,
      order: 20,
      default: '',
      options: 'dynamic',
      loadOptions: async ({ rootData }) => {
        const entityType = String(rootData?.bindingEntityType || def?.defaultEntityType || supportedEntityTypes[0] || 'news').trim()
        const items = await listInstantContentTypes([entityType])
        const options = items.map((item) => ({ label: item.label, value: item.id }))
        return [{ label: 'Авто', value: '' }, ...options]
      },
      showIf: (d) => d?.contentMode === 'binding',
      advanced: true,
      description: 'Нужен только если в InstantCMS несколько content type внутри одной сущности.',
    },
    bindingCategoryId: {
      type: 'select',
      label: 'Категория',
      section: 'content',
      tab: 'content',
      group: 'Источник данных',
      groupOrder: 0,
      order: 30,
      default: '',
      options: 'dynamic',
      loadOptions: async ({ rootData }) => {
        const entityType = String(rootData?.bindingEntityType || def?.defaultEntityType || supportedEntityTypes[0] || 'news').trim()
        const contentTypeId = String(rootData?.bindingContentTypeId || '').trim()
        const items = await listInstantCategories({ entityType, contentTypeId })
        const options = items.map((item) => ({ label: item.label, value: item.id }))
        return [{ label: 'Все категории', value: '' }, ...options]
      },
      showIf: (d) => d?.contentMode === 'binding',
    },
    bindingLimit: {
      type: 'number',
      label: 'Количество элементов',
      section: 'content',
      tab: 'content',
      group: 'Запрос',
      groupOrder: 1,
      order: 10,
      default: 6,
      min: 1,
      max: 24,
      step: 1,
      showIf: (d) => d?.contentMode === 'binding',
    },
    bindingSort: {
      type: 'select',
      label: 'Сортировка',
      section: 'content',
      tab: 'content',
      group: 'Запрос',
      groupOrder: 1,
      order: 20,
      default: 'date_desc',
      options: 'dynamic',
      loadOptions: async ({ rootData }) => {
        const entityType = String(rootData?.bindingEntityType || def?.defaultEntityType || supportedEntityTypes[0] || 'news').trim()
        const definitions = await listInstantSourceDefinitions()
        const source = definitions.find((entry) => String(entry.entityType) === entityType)
        const supportedSorts = Array.isArray(source?.supportedSorts) && source.supportedSorts.length > 0
          ? source.supportedSorts
          : ['date_desc', 'date_asc', 'manual', 'popular']
        return supportedSorts.map((value) => ({
          label: sortLabels[String(value)] || String(value),
          value,
        }))
      },
      showIf: (d) => d?.contentMode === 'binding',
    },
    bindingFeaturedOnly: {
      type: 'boolean',
      label: 'Только отмеченные',
      section: 'content',
      tab: 'content',
      group: 'Запрос',
      groupOrder: 1,
      order: 30,
      default: false,
      showIf: (d) => d?.contentMode === 'binding',
      advanced: true,
    },
    bindingEmptyState: {
      type: 'select',
      label: 'Если контент пуст',
      section: 'content',
      tab: 'content',
      group: 'Поведение',
      groupOrder: 2,
      order: 10,
      default: 'fallbackToManual',
      options: [
        { label: 'Вернуться к ручным данным', value: 'fallbackToManual' },
        { label: 'Показать пустой placeholder', value: 'showPlaceholder' },
        { label: 'Скрыть блок', value: 'hideBlock' },
      ],
      showIf: (d) => d?.contentMode === 'binding',
    },
    bindingCacheTtlSeconds: {
      type: 'number',
      label: 'Кеш: TTL',
      section: 'other',
      tab: 'content',
      group: 'Поведение',
      groupOrder: 2,
      order: 20,
      default: 60,
      min: 5,
      max: 3600,
      step: 5,
      unit: 'sec',
      showIf: (d) => d?.contentMode === 'binding',
      advanced: true,
    },
    bindingStaleWhileRevalidate: {
      type: 'boolean',
      label: 'Показывать кеш до обновления',
      section: 'other',
      tab: 'content',
      group: 'Поведение',
      groupOrder: 2,
      order: 30,
      default: true,
      showIf: (d) => d?.contentMode === 'binding',
      advanced: true,
    },
  }
}
