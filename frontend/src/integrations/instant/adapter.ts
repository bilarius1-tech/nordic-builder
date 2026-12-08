import type { ContentBinding } from '@/types'
import { FALLBACK_INSTANT_CATEGORIES, FALLBACK_INSTANT_CONTENT_TYPES } from './definitions'
import type {
  InstantCategoryOption,
  InstantContentTypeOption,
  InstantEntityOption,
  InstantNormalizedItem,
  InstantQueryRequest,
  InstantQueryResponse,
  InstantSourceDefinition,
  InstantSchemaSection,
  InstantSourceRegistryResponse,
  InstantTemplateDefinition,
  InstantTemplateLayoutComponent,
  InstantTemplateLayoutsResponse,
} from './types'

const DEFAULT_API_BASE = '/api/instant-builder'
const CACHE_TTL_MS = 30_000

type CacheEntry<T> = {
  expiresAt: number
  value: T
}

const contentTypesCache = new Map<string, CacheEntry<InstantContentTypeOption[]>>()
const categoriesCache = new Map<string, CacheEntry<InstantCategoryOption[]>>()
const registryCache = new Map<string, CacheEntry<InstantSourceDefinition[]>>()
const templateLayoutsCache = new Map<string, CacheEntry<InstantTemplateDefinition[]>>()

function getApiBase(): string {
  try {
    const raw = typeof window !== 'undefined' ? (window as any).__NB_INSTANT_API_BASE__ : ''
    const value = String(raw || '').trim()
    if (value) return value.replace(/\/+$/, '')
  } catch {
    // ignore
  }
  return DEFAULT_API_BASE
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${getApiBase()}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(text || `Instant adapter request failed: ${res.status}`)
  }

  return res.json() as Promise<T>
}

function readCache<T>(map: Map<string, CacheEntry<T>>, key: string): T | null {
  const current = map.get(key)
  if (!current) return null
  if (Date.now() > current.expiresAt) {
    map.delete(key)
    return null
  }
  return current.value
}

function writeCache<T>(map: Map<string, CacheEntry<T>>, key: string, value: T) {
  map.set(key, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    value,
  })
}

function normalizeContentTypes(raw: unknown): InstantContentTypeOption[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item: any) => ({
      id: String(item?.id || '').trim(),
      label: String(item?.label || item?.title || item?.name || '').trim(),
      entityType: String(item?.entityType || item?.type || '').trim(),
    }))
    .filter((item) => item.id && item.label && item.entityType)
}

function normalizeSourceDefinitions(raw: unknown): InstantSourceDefinition[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((source: any) => ({
      entityType: String(source?.entityType || '').trim(),
      label: String(source?.label || source?.title || source?.name || '').trim(),
      contentTypes: normalizeContentTypes(source?.contentTypes),
      categories: normalizeCategories(source?.categories),
      supportedSorts: Array.isArray(source?.supportedSorts) ? source.supportedSorts : undefined,
      supportsFeaturedOnly: source?.supportsFeaturedOnly === true,
      normalizedFields: Array.isArray(source?.normalizedFields) ? source.normalizedFields.map((value: any) => String(value || '').trim()).filter(Boolean) : undefined,
      fieldMappingDefinitions: Array.isArray(source?.fieldMappingDefinitions)
        ? source.fieldMappingDefinitions
            .map((entry: any) => ({
              key: String(entry?.key || '').trim(),
              label: String(entry?.label || '').trim(),
            }))
            .filter((entry) => entry.key && entry.label)
        : undefined,
    }))
    .filter((source) => source.entityType && source.label)
}

function normalizeCategories(raw: unknown): InstantCategoryOption[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item: any) => ({
      id: String(item?.id || '').trim(),
      label: String(item?.label || item?.title || item?.name || '').trim(),
      entityType: String(item?.entityType || item?.type || '').trim(),
      contentTypeId: String(item?.contentTypeId || '').trim() || undefined,
    }))
    .filter((item) => item.id && item.label && item.entityType)
}

function normalizeItems(raw: unknown): InstantNormalizedItem[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item: any) => ({
      id: String(item?.id || '').trim(),
      title: String(item?.title || '').trim(),
      excerpt: String(item?.excerpt || item?.summary || '').trim() || undefined,
      image: String(item?.image || item?.cover || item?.photo || '').trim() || undefined,
      url: String(item?.url || item?.href || '').trim(),
      publishedAt: String(item?.publishedAt || item?.date || '').trim() || undefined,
      category: item?.category
        ? {
            id: String(item.category?.id || '').trim(),
            label: String(item.category?.label || item.category?.title || item.category?.name || '').trim(),
            slug: String(item.category?.slug || '').trim() || undefined,
          }
        : undefined,
      badges: Array.isArray(item?.badges) ? item.badges.map((v: any) => String(v || '').trim()).filter(Boolean) : [],
      extra: item?.extra && typeof item.extra === 'object' ? item.extra : undefined,
    }))
    .filter((item) => item.id && item.title && item.url)
}

function normalizeTemplateComponents(raw: unknown): InstantTemplateLayoutComponent[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((component: any) => ({
      type: String(component?.type || '').trim(),
      title: String(component?.title || '').trim() || undefined,
      blockType: String(component?.blockType || '').trim() || undefined,
      schemaKind: String(component?.schemaKind || '').trim() || undefined,
      schemaContract: String(component?.schemaContract || '').trim() || undefined,
      preset: String(component?.preset || '').trim() || undefined,
      contentModel: String(component?.contentModel || '').trim() || undefined,
      entityType: String(component?.entityType || '').trim() || undefined,
      contentTypeId: String(component?.contentTypeId || '').trim() || undefined,
      categoryId: String(component?.categoryId || '').trim() || undefined,
      limit: typeof component?.limit === 'number' ? component.limit : undefined,
      sort: component?.sort,
      view: String(component?.view || '').trim() || undefined,
      featuredOnly: component?.featuredOnly === true,
      settings: component?.settings && typeof component.settings === 'object' ? component.settings : undefined,
      dsl: component?.dsl && typeof component.dsl === 'object' ? component.dsl : undefined,
      sections: normalizeSchemaSections(component?.sections),
    }))
    .filter((component) => component.type)
}

function normalizeSchemaSections(raw: unknown): InstantSchemaSection[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const sections = raw
    .map((section: any) => ({
      key: String(section?.key || '').trim(),
      title: String(section?.title || '').trim() || undefined,
      layout: String(section?.layout || '').trim() || undefined,
      columns: typeof section?.columns === 'number' ? section.columns : undefined,
      templateId: String(section?.templateId || '').trim() || undefined,
      blocks: Array.isArray(section?.blocks)
        ? section.blocks
            .map((block: any) => ({
              type: String(block?.type || '').trim(),
              source: String(block?.source || '').trim() || undefined,
              label: String(block?.label || '').trim() || undefined,
              enabled: typeof block?.enabled === 'boolean' ? block.enabled : undefined,
              variant: String(block?.variant || '').trim() || undefined,
              wrapper: String(block?.wrapper || '').trim() || undefined,
              children: Array.isArray(block?.children)
                ? block.children
                    .map((child: any) => ({
                      type: String(child?.type || '').trim(),
                      source: String(child?.source || '').trim() || undefined,
                      label: String(child?.label || '').trim() || undefined,
                      enabled: typeof child?.enabled === 'boolean' ? child.enabled : undefined,
                      variant: String(child?.variant || '').trim() || undefined,
                      wrapper: String(child?.wrapper || '').trim() || undefined,
                    }))
                    .filter((child: any) => child.type)
                : undefined,
            }))
            .filter((block: any) => block.type)
        : undefined,
    }))
    .filter((section) => section.key)
  return sections.length ? sections : undefined
}

function normalizeTemplateDefinitions(raw: unknown): InstantTemplateDefinition[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((template: any) => ({
      key: String(template?.key || template?.templateKey || '').trim(),
      title: String(template?.title || template?.label || template?.key || '').trim(),
      updatedAt: String(template?.updatedAt || '').trim() || undefined,
      slots: Array.isArray(template?.slots)
        ? template.slots
            .map((slot: any) => ({
              key: String(slot?.key || '').trim(),
              label: String(slot?.label || slot?.key || '').trim(),
              layout: String(slot?.layout || '').trim() || undefined,
              container: String(slot?.container || '').trim() || undefined,
              emphasis: String(slot?.emphasis || '').trim() || undefined,
              allowedWidgets: Array.isArray(slot?.allowedWidgets)
                ? slot.allowedWidgets.map((value: any) => String(value || '').trim()).filter(Boolean)
                : undefined,
              components: normalizeTemplateComponents(slot?.components),
              componentsCount: typeof slot?.componentsCount === 'number' ? slot.componentsCount : undefined,
            }))
            .filter((slot: any) => slot.key && slot.label)
        : [],
    }))
    .filter((template) => template.key && template.title)
}

export async function listInstantSourceDefinitions(): Promise<InstantSourceDefinition[]> {
  const cacheKey = 'definitions'
  const cached = readCache(registryCache, cacheKey)
  if (cached) return cached

  try {
    const payload = await fetchJson<InstantSourceRegistryResponse>('/definitions')
    const remote = normalizeSourceDefinitions(payload?.sources)
    if (remote.length > 0) {
      writeCache(registryCache, cacheKey, remote)
      return remote
    }
  } catch {
    // fall back to static definitions
  }

  const fallback = Array.from(
    new Map(
      FALLBACK_INSTANT_CONTENT_TYPES.map((item) => [
        String(item.entityType),
        {
          entityType: String(item.entityType),
          label: String(item.label),
          contentTypes: FALLBACK_INSTANT_CONTENT_TYPES.filter((entry) => String(entry.entityType) === String(item.entityType)),
          categories: FALLBACK_INSTANT_CATEGORIES.filter((entry) => String(entry.entityType) === String(item.entityType)),
        } as InstantSourceDefinition,
      ]),
    ).values(),
  )
  writeCache(registryCache, cacheKey, fallback)
  return fallback
}

export async function listInstantEntityOptions(entityTypes?: string[]): Promise<InstantEntityOption[]> {
  const definitions = await listInstantSourceDefinitions()
  const filtered = entityTypes?.length
    ? definitions.filter((source) => entityTypes.includes(String(source.entityType)))
    : definitions
  return filtered.map((source) => ({
    id: source.entityType,
    label: source.label,
  }))
}

export async function listInstantContentTypes(entityTypes?: string[]): Promise<InstantContentTypeOption[]> {
  const cacheKey = JSON.stringify([...(entityTypes || [])].sort())
  const cached = readCache(contentTypesCache, cacheKey)
  if (cached) return cached

  try {
    const definitions = await listInstantSourceDefinitions()
    const fromDefinitions = definitions.flatMap((source) => source.contentTypes || [])
    const remote = fromDefinitions.length > 0 ? fromDefinitions : normalizeContentTypes((await fetchJson<{ items?: unknown[] }>('/content-types'))?.items)
    if (remote.length > 0) {
      const filtered = entityTypes?.length ? remote.filter((item) => entityTypes.includes(String(item.entityType))) : remote
      writeCache(contentTypesCache, cacheKey, filtered)
      return filtered
    }
  } catch {
    // fall back to static definitions
  }

  const filtered = entityTypes?.length
    ? FALLBACK_INSTANT_CONTENT_TYPES.filter((item) => entityTypes.includes(String(item.entityType)))
    : FALLBACK_INSTANT_CONTENT_TYPES
  writeCache(contentTypesCache, cacheKey, filtered)
  return filtered
}

export async function listInstantCategories(args?: {
  entityType?: string
  contentTypeId?: string
}): Promise<InstantCategoryOption[]> {
  const entityType = String(args?.entityType || '').trim()
  const contentTypeId = String(args?.contentTypeId || '').trim()
  const cacheKey = JSON.stringify({ entityType, contentTypeId })
  const cached = readCache(categoriesCache, cacheKey)
  if (cached) return cached

  try {
    const definitions = await listInstantSourceDefinitions()
    const byDefinitions = definitions.find((source) => String(source.entityType) === entityType)?.categories
    if (Array.isArray(byDefinitions) && byDefinitions.length > 0) {
      const filteredByDefinitions = byDefinitions.filter((item) => {
        if (contentTypeId && item.contentTypeId && item.contentTypeId !== contentTypeId) return false
        return true
      })
      writeCache(categoriesCache, cacheKey, filteredByDefinitions)
      return filteredByDefinitions
    }

    const search = new URLSearchParams()
    if (entityType) search.set('entityType', entityType)
    if (contentTypeId) search.set('contentTypeId', contentTypeId)
    const payload = await fetchJson<{ items?: unknown[] }>(`/categories?${search.toString()}`)
    const remote = normalizeCategories(payload?.items)
    if (remote.length > 0) {
      writeCache(categoriesCache, cacheKey, remote)
      return remote
    }
  } catch {
    // fall back to static definitions
  }

  const filtered = FALLBACK_INSTANT_CATEGORIES.filter((item) => {
    if (entityType && item.entityType !== entityType) return false
    if (contentTypeId && item.contentTypeId && item.contentTypeId !== contentTypeId) return false
    return true
  })
  writeCache(categoriesCache, cacheKey, filtered)
  return filtered
}

export async function queryInstantContent(binding: ContentBinding): Promise<InstantQueryResponse> {
  const body: InstantQueryRequest = {
    entityType: String(binding?.entityType || '').trim(),
    contentTypeId: String(binding?.query?.contentTypeId || '').trim() || undefined,
    categoryIds: Array.isArray(binding?.query?.categoryIds)
      ? binding.query?.categoryIds?.map((id) => String(id || '').trim()).filter(Boolean)
      : undefined,
    limit: typeof binding?.query?.limit === 'number' ? binding.query.limit : undefined,
    sort: binding?.query?.sort,
    featuredOnly: binding?.query?.featuredOnly === true,
    filters: binding?.query?.filters && typeof binding.query.filters === 'object' ? binding.query.filters : undefined,
  }

  const payload = await fetchJson<{ items?: unknown[]; total?: number }>('/query', {
    method: 'POST',
    body: JSON.stringify(body),
  })

  return {
    items: normalizeItems(payload?.items),
    total: typeof payload?.total === 'number' ? payload.total : undefined,
  }
}

export async function listInstantTemplateLayouts(): Promise<InstantTemplateDefinition[]> {
  const cacheKey = 'template-layouts'
  const cached = readCache(templateLayoutsCache, cacheKey)
  if (cached) return cached

  try {
    const payload = await fetchJson<InstantTemplateLayoutsResponse>('/template-layouts')
    const templates = normalizeTemplateDefinitions(payload?.templates)
    if (templates.length > 0) {
      writeCache(templateLayoutsCache, cacheKey, templates)
      return templates
    }
  } catch {
    // fall back to default schema
  }

  const fallback: InstantTemplateDefinition[] = [
    {
      key: 'landing_default',
      title: 'Landing Default',
      slots: [
        { key: 'hero', label: 'Hero zone', allowedWidgets: ['template_slot', 'source', 'schema_block', 'builder_block'], components: [], componentsCount: 0 },
        { key: 'content_top', label: 'Content top', allowedWidgets: ['source', 'template_slot', 'schema_block', 'builder_block'], components: [], componentsCount: 0 },
        { key: 'content_bottom', label: 'Content bottom', allowedWidgets: ['source', 'template_slot', 'schema_block', 'builder_block'], components: [], componentsCount: 0 },
        { key: 'footer_extra', label: 'Footer extra', allowedWidgets: ['template_slot', 'schema_block', 'builder_block'], components: [], componentsCount: 0 },
      ],
    },
  ]
  writeCache(templateLayoutsCache, cacheKey, fallback)
  return fallback
}

export async function saveInstantTemplateLayout(args: {
  templateKey: string
  layout: {
    slots: Array<{
      key: string
      label?: string
      allowedWidgets?: string[]
      components: InstantTemplateLayoutComponent[]
    }>
  }
}): Promise<InstantTemplateDefinition[]> {
  const payload = await fetchJson<InstantTemplateLayoutsResponse>('/template-layout-save', {
    method: 'POST',
    body: JSON.stringify(args),
  })

  const templates = normalizeTemplateDefinitions(payload?.templates)
  if (templates.length > 0) {
    writeCache(templateLayoutsCache, 'template-layouts', templates)
    return templates
  }

  templateLayoutsCache.delete('template-layouts')
  return listInstantTemplateLayouts()
}
