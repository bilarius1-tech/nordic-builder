import type { Block, ContentBindingState } from '@/types'
import { queryInstantContent } from '@/integrations/instant/adapter'
import type { InstantNormalizedItem } from '@/integrations/instant/types'

type ResolutionCacheEntry = {
  expiresAt: number
  data: Record<string, any>
  bindingState: ContentBindingState
  shouldHide: boolean
}

export type BoundBlockResolution = {
  data: Record<string, any>
  bindingState: ContentBindingState
  shouldHide: boolean
}

const runtimeCache = new Map<string, ResolutionCacheEntry>()

function normalizeUrl(url: string) {
  const value = String(url || '').trim()
  return value || '#'
}

function toLinkValue(url: string) {
  const href = normalizeUrl(url)
  const isExternal = /^https?:\/\//i.test(href)
  return {
    kind: isExternal ? 'external' : 'internal',
    href,
    target: isExternal ? '_blank' : '_self',
  }
}

function buildCacheKey(block: Block) {
  return JSON.stringify({
    id: block.id,
    type: block.type,
    binding: block.binding || null,
  })
}

function getCachedResolution(block: Block): BoundBlockResolution | null {
  const key = buildCacheKey(block)
  const current = runtimeCache.get(key)
  if (!current) return null
  if (Date.now() > current.expiresAt) {
    runtimeCache.delete(key)
    return null
  }
  return {
    data: current.data,
    bindingState: current.bindingState,
    shouldHide: current.shouldHide,
  }
}

function setCachedResolution(block: Block, resolution: BoundBlockResolution) {
  const ttlSeconds = Math.max(5, Number(block.binding?.cache?.ttlSeconds || 60))
  runtimeCache.set(buildCacheKey(block), {
    expiresAt: Date.now() + ttlSeconds * 1000,
    data: resolution.data,
    bindingState: resolution.bindingState,
    shouldHide: resolution.shouldHide,
  })
}

function mapNewsGridItems(items: InstantNormalizedItem[]) {
  return items.map((item) => ({
    id: item.id,
    image: item.image || '',
    alt: item.title,
    title: item.title,
    excerpt: item.excerpt || '',
    link: toLinkValue(item.url),
    publishedAt: item.publishedAt || '',
    category: item.category?.label || '',
    badges: Array.isArray(item.badges) ? item.badges : [],
  }))
}

function mapArticlesListItems(items: InstantNormalizedItem[]) {
  return items.map((item) => ({
    id: item.id,
    title: item.title,
    excerpt: item.excerpt || '',
    link: toLinkValue(item.url),
    publishedAt: item.publishedAt || '',
    category: item.category?.label || '',
  }))
}

function mapCatalogCards(items: InstantNormalizedItem[]) {
  return items.map((item) => ({
    id: item.id,
    image: item.image || '',
    alt: item.title,
    title: item.title,
    excerpt: item.excerpt || '',
    price: String(item.extra?.price || item.extra?.priceText || '').trim(),
    link: toLinkValue(item.url),
    badges: Array.isArray(item.badges) ? item.badges : [],
  }))
}

function mapTeamGridItems(items: InstantNormalizedItem[]) {
  return items.map((item) => ({
    id: item.id,
    photoSrc: item.image || '',
    photoAlt: item.title,
    name: item.title,
    role: String(item.extra?.role || '').trim(),
    bio: item.excerpt || '',
    profileLink: toLinkValue(item.url),
  }))
}

function applyBindingPreset(block: Block, items: InstantNormalizedItem[]): Record<string, any> {
  const baseData = block.data || {}
  const preset = block.binding?.mapping?.preset

  switch (preset) {
    case 'articlesList':
      return { ...baseData, items: mapArticlesListItems(items) }
    case 'catalogCards':
      return { ...baseData, items: mapCatalogCards(items) }
    case 'teamGrid':
      return { ...baseData, team: mapTeamGridItems(items) }
    case 'newsGrid':
    default:
      return { ...baseData, items: mapNewsGridItems(items) }
  }
}

export function getInitialBindingState(block: Block): ContentBindingState {
  if (block.contentMode !== 'binding' || !block.binding) {
    return {
      status: 'manual',
    }
  }

  return {
    status: 'loading',
    source: block.binding.source,
    entityType: block.binding.entityType,
    message: 'Загрузка контента из InstantCMS…',
  }
}

export async function resolveBlockRuntimeData(block: Block): Promise<BoundBlockResolution> {
  if (block.contentMode !== 'binding' || !block.binding) {
    return {
      data: block.data || {},
      bindingState: { status: 'manual' },
      shouldHide: false,
    }
  }

  const cached = getCachedResolution(block)
  if (cached) return cached

  try {
    const response = await queryInstantContent(block.binding)
    const items = Array.isArray(response.items) ? response.items : []
    const itemCount = items.length

    if (itemCount === 0) {
      const resolution: BoundBlockResolution = {
        data: block.data || {},
        bindingState: {
          status: 'empty',
          source: block.binding.source,
          entityType: block.binding.entityType,
          itemCount: 0,
          message: 'InstantCMS не вернул элементов для этого блока.',
        },
        shouldHide: block.binding.emptyState === 'hideBlock',
      }

      if (block.binding.emptyState !== 'showPlaceholder') {
        setCachedResolution(block, resolution)
      }

      return resolution
    }

    const resolution: BoundBlockResolution = {
      data: applyBindingPreset(block, items),
      bindingState: {
        status: 'resolved',
        source: block.binding.source,
        entityType: block.binding.entityType,
        itemCount,
      },
      shouldHide: false,
    }
    setCachedResolution(block, resolution)
    return resolution
  } catch (error) {
    const resolution: BoundBlockResolution = {
      data: block.data || {},
      bindingState: {
        status: 'error',
        source: block.binding.source,
        entityType: block.binding.entityType,
        message: error instanceof Error ? error.message : 'Не удалось загрузить данные InstantCMS.',
      },
      shouldHide: block.binding.emptyState === 'hideBlock',
    }

    if (block.binding.emptyState !== 'showPlaceholder') {
      setCachedResolution(block, resolution)
    }

    return resolution
  }
}
