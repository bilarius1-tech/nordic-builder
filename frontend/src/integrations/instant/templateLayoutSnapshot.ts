import { v4 as uuidv4 } from 'uuid'
import type { Block, ContentBindingMappingPreset, Project } from '@/types'
import type {
  InstantSchemaSection,
  InstantTemplateDefinition,
  InstantTemplateLayoutComponent,
  InstantTemplateSnapshot,
} from './types'

export type InstantTemplateExportSummary = {
  templateKey: string
  pageId: string
  pageName: string
  snapshot: InstantTemplateSnapshot
  layout: {
    slots: Array<{
      key: string
      label?: string
      layout?: string
      container?: string
      emphasis?: string
      allowedWidgets?: string[]
      components: InstantTemplateLayoutComponent[]
    }>
  }
  exported: Array<{
    blockId: string
    blockType: string
    slotKey: string
    component: InstantTemplateLayoutComponent
  }>
  skipped: Array<{
    blockId: string
    blockType: string
    reason: string
  }>
}

export type InstantTemplateImportSummary = {
  snapshot: InstantTemplateSnapshot
  blocks: Block[]
  imported: Array<{
    slotKey: string
    blockId: string
    blockType: string
    component: InstantTemplateLayoutComponent
  }>
  skipped: Array<{
    slotKey: string
    componentType: string
    reason: string
  }>
}

const VIEW_BY_BLOCK_TYPE: Record<string, 'cards' | 'compact'> = {
  'news-grid-01': 'cards',
  'news-featured-01': 'cards',
  'news-timeline-01': 'compact',
  'news-compact-01': 'compact',
  'articles-list-01': 'compact',
  'catalog-cards-01': 'cards',
  'team-grid-01': 'compact',
}

const SLOT_PREFERENCES_BY_ENTITY: Record<string, string[]> = {
  news: ['hero', 'content_top', 'content_bottom'],
  articles: ['content_top', 'content_bottom', 'hero'],
  catalog: ['content_bottom', 'content_top', 'hero'],
  team: ['footer_extra', 'content_bottom', 'content_top'],
}

const COMPOSABLE_SCHEMA_PRESETS: Record<
  string,
  {
    preset: string
    contentModel: string
    schemaContract: string
    dsl: Record<string, any>
    sections: InstantSchemaSection[]
  }
> = {
  'news-grid-01': {
    preset: 'news_grid',
    contentModel: 'news',
    schemaContract: 'card_grid',
    dsl: { layout: 'grid', columns: 3, showImage: true, showCategory: true, showDate: true, showExcerpt: true },
    sections: [
      {
        key: 'content',
        title: 'news_grid',
        layout: 'grid',
        columns: 3,
        blocks: [
          { type: 'title', source: 'title', enabled: true },
          { type: 'image', source: 'image', enabled: true },
          { type: 'meta_category', source: 'category', enabled: true },
          { type: 'meta_date', source: 'publishedAt', enabled: true },
        ],
      },
    ],
  },
  'news-featured-01': {
    preset: 'news_featured',
    contentModel: 'news',
    schemaContract: 'hero_list',
    dsl: { layout: 'hero_list', columns: 2, showImage: true, showCategory: true, showDate: true, showExcerpt: true },
    sections: [
      {
        key: 'hero',
        title: 'Hero section',
        layout: 'hero_list',
        columns: 2,
        blocks: [
          { type: 'image', source: 'image', enabled: true },
          { type: 'title', source: 'title', enabled: true },
          { type: 'meta_category', source: 'category', enabled: true },
          { type: 'meta_date', source: 'publishedAt', enabled: true },
          { type: 'excerpt', source: 'excerpt', enabled: true },
        ],
      },
    ],
  },
  'news-timeline-01': {
    preset: 'news_timeline',
    contentModel: 'news',
    schemaContract: 'timeline',
    dsl: { layout: 'timeline', showCategory: true, showDate: true, showExcerpt: true },
    sections: [
      {
        key: 'timeline',
        title: 'Timeline section',
        layout: 'timeline',
        columns: 1,
        blocks: [
          { type: 'meta_date', source: 'publishedAt', enabled: true },
          { type: 'title', source: 'title', enabled: true },
          { type: 'excerpt', source: 'excerpt', enabled: true },
        ],
      },
    ],
  },
  'news-compact-01': {
    preset: 'news_compact',
    contentModel: 'news',
    schemaContract: 'content_list',
    dsl: { layout: 'list', showCategory: false, showDate: true, showExcerpt: false },
    sections: [
      {
        key: 'list',
        title: 'Compact list',
        layout: 'list',
        columns: 1,
        blocks: [
          { type: 'title', source: 'title', enabled: true },
          { type: 'meta_date', source: 'publishedAt', enabled: true },
          { type: 'excerpt', source: 'excerpt', enabled: false },
        ],
      },
    ],
  },
  'articles-list-01': {
    preset: 'articles_list',
    contentModel: 'article',
    schemaContract: 'content_list',
    dsl: { layout: 'list', showCategory: true, showDate: true, showExcerpt: true },
    sections: [
      {
        key: 'articles',
        title: 'Articles list',
        layout: 'list',
        columns: 1,
        blocks: [
          { type: 'title', source: 'title', enabled: true },
          { type: 'meta_category', source: 'category', enabled: true },
          { type: 'meta_date', source: 'publishedAt', enabled: true },
          { type: 'excerpt', source: 'excerpt', enabled: true },
        ],
      },
    ],
  },
  'catalog-cards-01': {
    preset: 'catalog_cards',
    contentModel: 'catalog',
    schemaContract: 'card_grid',
    dsl: { layout: 'grid', columns: 3, showImage: true, showExcerpt: true, showPrice: true },
    sections: [
      {
        key: 'catalog',
        title: 'Catalog cards',
        layout: 'grid',
        columns: 3,
        blocks: [
          { type: 'image', source: 'image', enabled: true },
          { type: 'title', source: 'title', enabled: true },
          { type: 'price', source: 'price', enabled: true },
          { type: 'excerpt', source: 'excerpt', enabled: true },
        ],
      },
    ],
  },
  'team-grid-01': {
    preset: 'team_grid',
    contentModel: 'person',
    schemaContract: 'card_grid',
    dsl: { layout: 'grid', columns: 3, showImage: true, showRole: true, showBio: true },
    sections: [
      {
        key: 'team',
        title: 'Team grid',
        layout: 'grid',
        columns: 3,
        blocks: [
          { type: 'image', source: 'image', enabled: true },
          { type: 'title', source: 'title', enabled: true },
          { type: 'role', source: 'role', enabled: true },
          { type: 'bio', source: 'bio', enabled: true },
        ],
      },
    ],
  },
}

const BLOCK_TYPE_BY_PRESET: Record<string, string> = Object.fromEntries(
  Object.entries(COMPOSABLE_SCHEMA_PRESETS).map(([blockType, meta]) => [meta.preset, blockType]),
)

const BLOCK_TYPE_BY_ENTITY: Record<string, string> = {
  news: 'news-grid-01',
  articles: 'articles-list-01',
  catalog: 'catalog-cards-01',
  team: 'team-grid-01',
}

const MAPPING_PRESET_BY_BLOCK_TYPE: Record<string, ContentBindingMappingPreset> = {
  'news-grid-01': 'newsGrid',
  'news-featured-01': 'newsGrid',
  'news-timeline-01': 'newsGrid',
  'news-compact-01': 'newsGrid',
  'articles-list-01': 'articlesList',
  'catalog-cards-01': 'catalogCards',
  'team-grid-01': 'teamGrid',
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

function normalizeAllowedWidgets(widgets: unknown): string[] {
  const list = Array.isArray(widgets) ? widgets : []
  const normalized = list.map((item) => String(item || '').trim()).filter(Boolean)
  return normalized.length ? normalized : ['source', 'schema_block', 'builder_block']
}

function inferLimitFromBlock(block: Block): number | undefined {
  const data = block?.data || {}
  const arrayKeys = ['items', 'team', 'cards', 'posts']
  for (const key of arrayKeys) {
    if (Array.isArray((data as any)?.[key]) && (data as any)[key].length > 0) {
      return (data as any)[key].length
    }
  }
  return undefined
}

function normalizeSettingsFromBlock(block: Block): Record<string, any> {
  const data = block?.data || {}
  const next: Record<string, any> = {
    title: String(data?.title || '').trim(),
    subtitle: String(data?.subtitle || '').trim(),
  }
  if ('showCategory' in data) next.showCategory = data.showCategory !== false
  if ('showDate' in data) next.showDate = data.showDate !== false
  if ('showExcerpt' in data) next.showExcerpt = data.showExcerpt !== false
  if ('showPrice' in data) next.showPrice = data.showPrice !== false
  if ('showRole' in data) next.showRole = data.showRole !== false
  if ('showBio' in data) next.showBio = data.showBio !== false
  if ('showBios' in data) next.showBio = data.showBios !== false
  return Object.fromEntries(Object.entries(next).filter(([, value]) => value !== ''))
}

function inferViewFromComponent(component: InstantTemplateLayoutComponent): string {
  if (component.view) return component.view
  if (component.schemaContract === 'timeline') return 'compact'
  if (component.preset === 'news_timeline' || component.preset === 'news_compact' || component.preset === 'articles_list') return 'compact'
  return 'cards'
}

function inferBuilderBlockType(component: InstantTemplateLayoutComponent): string | null {
  if (component.type === 'builder_block') {
    const directBlockType = String(component.blockType || '').trim()
    return directBlockType || null
  }
  const blockType = String(component.blockType || '').trim()
  if (blockType && COMPOSABLE_SCHEMA_PRESETS[blockType]) return blockType
  const preset = String(component.preset || '').trim()
  if (preset && BLOCK_TYPE_BY_PRESET[preset]) return BLOCK_TYPE_BY_PRESET[preset]
  const entityType = String(component.entityType || '').trim()
  if (!entityType) return null
  if (entityType === 'news') {
    if (component.schemaContract === 'hero_list' || inferViewFromComponent(component) === 'featured') return 'news-featured-01'
    if (component.schemaContract === 'timeline') return 'news-timeline-01'
    if (inferViewFromComponent(component) === 'compact') return 'news-compact-01'
    return 'news-grid-01'
  }
  return BLOCK_TYPE_BY_ENTITY[entityType] || null
}

function mergeComponentIntoData(blockType: string, defaultData: Record<string, any>, component: InstantTemplateLayoutComponent): Record<string, any> {
  const settings = component.settings && typeof component.settings === 'object' ? component.settings : {}
  const dsl = component.dsl && typeof component.dsl === 'object' ? component.dsl : {}
  const next = {
    ...defaultData,
    ...settings,
  }
  if (component.title) {
    next.title = component.title
  }
  if (settings.title) next.title = settings.title
  if (settings.subtitle) next.subtitle = settings.subtitle
  if ('showCategory' in dsl) next.showCategory = dsl.showCategory
  if ('showDate' in dsl) next.showDate = dsl.showDate
  if ('showExcerpt' in dsl) next.showExcerpt = dsl.showExcerpt
  if ('showPrice' in dsl) next.showPrice = dsl.showPrice
  if ('showRole' in dsl) next.showRole = dsl.showRole
  if ('showBio' in dsl) {
    if (blockType === 'team-grid-01') next.showBios = dsl.showBio
    else next.showBio = dsl.showBio
  }
  if ('showBio' in settings) {
    if (blockType === 'team-grid-01') next.showBios = settings.showBio
    else next.showBio = settings.showBio
  }
  return next
}

function buildBindingFromComponent(blockType: string, component: InstantTemplateLayoutComponent) {
  const entityType = String(component.entityType || '').trim() || 'news'
  return {
    source: 'instant' as const,
    entityType,
    query: {
      contentTypeId: String(component.contentTypeId || entityType).trim() || entityType,
      categoryIds: component.categoryId ? [component.categoryId] : [],
      limit: typeof component.limit === 'number' ? component.limit : undefined,
      sort: component.sort,
      featuredOnly: component.featuredOnly === true,
    },
    mapping: {
      preset: MAPPING_PRESET_BY_BLOCK_TYPE[blockType] || 'newsGrid',
    },
    emptyState: 'showPlaceholder' as const,
  }
}

function toSourceComponent(block: Block): InstantTemplateLayoutComponent | null {
  if (block?.contentMode !== 'binding' || !block?.binding || block.binding.source !== 'instant') {
    return null
  }

  const entityType = String(block.binding.entityType || '').trim()
  if (!entityType) return null

  const firstCategoryId = Array.isArray(block.binding.query?.categoryIds)
    ? block.binding.query?.categoryIds?.map((value) => String(value || '').trim()).filter(Boolean)[0]
    : ''

  return {
    type: 'source',
    title: String(block?.data?.title || block?.data?.name || '').trim() || undefined,
    entityType,
    contentTypeId: String(block.binding.query?.contentTypeId || entityType).trim() || entityType,
    categoryId: firstCategoryId || undefined,
    limit:
      typeof block.binding.query?.limit === 'number'
        ? block.binding.query.limit
        : inferLimitFromBlock(block),
    sort: block.binding.query?.sort || 'date_desc',
    view: VIEW_BY_BLOCK_TYPE[block.type] || 'cards',
    featuredOnly: block.binding.query?.featuredOnly === true,
  }
}

function toBuilderBlockComponent(block: Block): InstantTemplateLayoutComponent | null {
  const blockType = String(block?.type || '').trim()
  if (!blockType) return null
  if (block?.contentMode === 'binding' && block?.binding?.source === 'instant') {
    return null
  }

  return {
    type: 'builder_block',
    title: String(block?.data?.title || block?.data?.name || blockType).trim() || blockType,
    blockType,
    settings: {
      builderData: clone(block?.data || {}),
      binding: block?.binding ? clone(block.binding) : undefined,
      contentMode: block?.contentMode || 'manual',
      visible: block?.visible !== false,
      layout: block?.layout ? clone(block.layout) : undefined,
      integrationMeta: block?.integrationMeta ? clone(block.integrationMeta) : undefined,
    },
  }
}

function toSchemaBlockComponent(block: Block): InstantTemplateLayoutComponent | null {
  if (block?.contentMode !== 'binding' || !block?.binding || block.binding.source !== 'instant') {
    return null
  }

  const blockType = String(block.type || '').trim()
  const presetMeta = COMPOSABLE_SCHEMA_PRESETS[blockType]
  if (!presetMeta) return null

  const entityType = String(block.binding.entityType || '').trim()
  if (!entityType) return null

  const firstCategoryId = Array.isArray(block.binding.query?.categoryIds)
    ? block.binding.query?.categoryIds?.map((value) => String(value || '').trim()).filter(Boolean)[0]
    : ''

  const integrationBase = clone((((block as any)?.integrationMeta?.instant?.snapshotComponent as InstantTemplateLayoutComponent | undefined) || {}))
  const settings = {
    ...(integrationBase.settings || {}),
    ...normalizeSettingsFromBlock(block),
  }

  return {
    ...integrationBase,
    type: 'schema_block',
    title: String(block?.data?.title || settings.title || '').trim() || undefined,
    blockType,
    schemaKind: String(integrationBase.schemaKind || 'collection').trim() || 'collection',
    schemaContract: String(integrationBase.schemaContract || presetMeta.schemaContract).trim() || presetMeta.schemaContract,
    preset: String(integrationBase.preset || presetMeta.preset).trim() || presetMeta.preset,
    contentModel: String(integrationBase.contentModel || presetMeta.contentModel).trim() || presetMeta.contentModel,
    entityType,
    contentTypeId: String(block.binding.query?.contentTypeId || entityType).trim() || entityType,
    categoryId: firstCategoryId || undefined,
    limit:
      typeof block.binding.query?.limit === 'number'
        ? block.binding.query.limit
        : inferLimitFromBlock(block),
    sort: block.binding.query?.sort || 'date_desc',
    view: (VIEW_BY_BLOCK_TYPE[blockType] || integrationBase.view || 'cards') as string,
    featuredOnly: block.binding.query?.featuredOnly === true,
    settings,
    dsl: integrationBase.dsl || clone(presetMeta.dsl),
    sections: integrationBase.sections || clone(presetMeta.sections),
  }
}

function pickSlotKey(args: {
  template: InstantTemplateDefinition
  block: Block
  component: InstantTemplateLayoutComponent
  slotsState: Map<string, InstantTemplateLayoutComponent[]>
}): string | null {
  const { template, component, slotsState, block } = args
  const preferredFromMeta = String((block as any)?.integrationMeta?.instant?.slotKey || '').trim()
  const slots = Array.isArray(template.slots) ? template.slots : []
  const expectedType = String(component.type || 'source').trim() || 'source'

  if (preferredFromMeta) {
    const exact = slots.find((slot) => slot.key === preferredFromMeta)
    if (exact && (!Array.isArray(exact.allowedWidgets) || exact.allowedWidgets.includes(expectedType))) {
      return exact.key
    }
  }

  const entityType = String(component.entityType || '').trim()
  const preferred = SLOT_PREFERENCES_BY_ENTITY[entityType] || []

  for (const slotKey of preferred) {
    const slot = slots.find((entry) => entry.key === slotKey)
    if (!slot) continue
    if (Array.isArray(slot.allowedWidgets) && !slot.allowedWidgets.includes(expectedType)) continue
    return slotKey
  }

  for (const slot of slots) {
    if (Array.isArray(slot.allowedWidgets) && !slot.allowedWidgets.includes(expectedType)) continue
    const current = slotsState.get(slot.key) || []
    if (current.length === 0) return slot.key
  }

  for (const slot of slots) {
    if (Array.isArray(slot.allowedWidgets) && !slot.allowedWidgets.includes(expectedType)) continue
    return slot.key
  }

  return null
}

export function buildInstantTemplateSnapshotFromDefinition(template: InstantTemplateDefinition): InstantTemplateSnapshot {
  const slotOrder = (template.slots || []).map((slot) => slot.key)
  const slots = Object.fromEntries(
    (template.slots || []).map((slot) => [
      slot.key,
      {
        key: slot.key,
        label: slot.label,
        layout: slot.layout,
        container: slot.container,
        emphasis: slot.emphasis,
        allowedWidgets: normalizeAllowedWidgets(slot.allowedWidgets),
        components: clone(slot.components || []),
      },
    ]),
  )

  return {
    schemaVersion: '1.1',
    source: 'instant_builder_backend',
    key: template.key,
    title: template.title,
    updatedAt: template.updatedAt,
    slotOrder,
    slots,
  }
}

export function buildLayoutFromInstantTemplateSnapshot(snapshot: InstantTemplateSnapshot): InstantTemplateExportSummary['layout'] {
  return {
    slots: (snapshot.slotOrder || Object.keys(snapshot.slots || {}))
      .map((slotKey) => snapshot.slots?.[slotKey])
      .filter(Boolean)
      .map((slot) => ({
        key: slot.key,
        label: slot.label,
        layout: slot.layout,
        container: slot.container,
        emphasis: slot.emphasis,
        allowedWidgets: normalizeAllowedWidgets(slot.allowedWidgets),
        components: clone(slot.components || []),
      })),
  }
}

export function buildInstantTemplateSnapshotFromProject(args: {
  project: Project
  pageId: string
  template: InstantTemplateDefinition
}): InstantTemplateExportSummary {
  const { project, pageId, template } = args
  const page = project.pages.find((entry) => entry.id === pageId)
  const baseSnapshot = buildInstantTemplateSnapshotFromDefinition(template)
  const slotsState = new Map<string, InstantTemplateLayoutComponent[]>(
    (template.slots || []).map((slot) => [slot.key, clone(slot.components || [])]),
  )

  if (!page) {
    const snapshot = {
      ...baseSnapshot,
      slots: Object.fromEntries(
        Object.entries(baseSnapshot.slots).map(([slotKey, slot]) => [slotKey, { ...slot, components: [] }]),
      ),
    }
    return {
      templateKey: template.key,
      pageId,
      pageName: '',
      snapshot,
      layout: buildLayoutFromInstantTemplateSnapshot(snapshot),
      exported: [],
      skipped: [],
    }
  }

  const exported: InstantTemplateExportSummary['exported'] = []
  const skipped: InstantTemplateExportSummary['skipped'] = []

  for (const block of page.blocks || []) {
    const component = toSchemaBlockComponent(block as Block) || toSourceComponent(block as Block) || toBuilderBlockComponent(block as Block)
    if (!component) {
      skipped.push({
        blockId: String(block?.id || ''),
        blockType: String(block?.type || ''),
        reason: 'Block не удалось преобразовать в supported InstantCMS snapshot component.',
      })
      continue
    }

    const slotKey = pickSlotKey({
      template,
      block: block as Block,
      component,
      slotsState,
    })

    if (!slotKey) {
      skipped.push({
        blockId: String(block?.id || ''),
        blockType: String(block?.type || ''),
        reason: `В выбранном template нет slot, принимающего component type "${component.type}".`,
      })
      continue
    }

    const current = slotsState.get(slotKey) || []
    current.push(component)
    slotsState.set(slotKey, current)
    exported.push({
      blockId: String(block?.id || ''),
      blockType: String(block?.type || ''),
      slotKey,
      component,
    })
  }

  const snapshot: InstantTemplateSnapshot = {
    ...baseSnapshot,
    activeSlotKey: exported[0]?.slotKey || baseSnapshot.slotOrder[0] || '',
    slots: Object.fromEntries(
      (baseSnapshot.slotOrder || []).map((slotKey) => {
        const slot = baseSnapshot.slots[slotKey]
        return [
          slotKey,
          {
            ...slot,
            components: clone(slotsState.get(slotKey) || []),
          },
        ]
      }),
    ),
  }

  return {
    templateKey: template.key,
    pageId,
    pageName: String(page.name || '').trim(),
    snapshot,
    layout: buildLayoutFromInstantTemplateSnapshot(snapshot),
    exported,
    skipped,
  }
}

export async function buildBlocksFromInstantTemplateSnapshot(snapshot: InstantTemplateSnapshot): Promise<InstantTemplateImportSummary> {
  const { blockRegistry } = await import('@/core/BlockRegistry')
  const imported: InstantTemplateImportSummary['imported'] = []
  const skipped: InstantTemplateImportSummary['skipped'] = []
  const blocks: Block[] = []

  for (const slotKey of snapshot.slotOrder || Object.keys(snapshot.slots || {})) {
    const slot = snapshot.slots?.[slotKey]
    if (!slot) continue
    for (const component of slot.components || []) {
      const blockType = inferBuilderBlockType(component)
      if (!blockType) {
        skipped.push({
          slotKey,
          componentType: component.type,
          reason: 'Для этого schema component пока нет builder block mapping.',
        })
        continue
      }

      const loaded = await blockRegistry.loadBlock(blockType)
      if (!loaded) {
        skipped.push({
          slotKey,
          componentType: component.type,
          reason: `Block "${blockType}" не найден в builder registry.`,
        })
        continue
      }

      const defaultData = blockRegistry.getDefaultData(blockType)
      const blockId = uuidv4()
      const builderSettings = component.settings && typeof component.settings === 'object' ? component.settings : {}
      const restoredBinding =
        component.type === 'builder_block' && builderSettings.binding && typeof builderSettings.binding === 'object'
          ? clone(builderSettings.binding)
          : buildBindingFromComponent(blockType, component)
      const restoredContentMode =
        component.type === 'builder_block'
          ? String(builderSettings.contentMode || 'manual') === 'binding'
            ? 'binding'
            : 'manual'
          : 'binding'
      const restoredData =
        component.type === 'builder_block' && builderSettings.builderData && typeof builderSettings.builderData === 'object'
          ? clone(builderSettings.builderData)
          : mergeComponentIntoData(blockType, defaultData, component)
      const restoredLayout =
        component.type === 'builder_block' && builderSettings.layout && typeof builderSettings.layout === 'object'
          ? clone(builderSettings.layout)
          : {
              contentWidth: 1140,
              contentWidthUnit: 'px',
              paddingTop: 80,
              paddingRight: 20,
              paddingBottom: 80,
              paddingLeft: 20,
              minHeight: 0,
              heightUnit: 'auto',
              background: {
                type: 'color',
                color: '#ffffff',
              },
            }
      const block: Block = {
        id: blockId,
        type: blockType,
        version: '1.0.0',
        data: restoredData,
        integrationMeta: {
          instant: {
            schemaVersion: snapshot.schemaVersion,
            templateKey: snapshot.key,
            templateTitle: snapshot.title,
            slotKey,
            slotLabel: slot.label,
            slotLayout: slot.layout,
            slotContainer: slot.container,
            slotEmphasis: slot.emphasis,
            snapshotComponent: clone(component),
          },
        },
        contentMode: restoredContentMode,
        binding: restoredContentMode === 'binding' ? restoredBinding : undefined,
        visible: component.type === 'builder_block' ? builderSettings.visible !== false : true,
        layout: restoredLayout as any,
      }
      blocks.push(block)
      imported.push({
        slotKey,
        blockId,
        blockType,
        component,
      })
    }
  }

  return {
    snapshot,
    blocks,
    imported,
    skipped,
  }
}

export function buildInstantTemplateSnapshotFromRemoteTemplate(template: InstantTemplateDefinition): InstantTemplateSnapshot {
  return buildInstantTemplateSnapshotFromDefinition(template)
}
