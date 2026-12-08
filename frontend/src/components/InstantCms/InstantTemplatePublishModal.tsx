import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { v4 as uuidv4 } from 'uuid'
import NbIcon from '@components/UI/NbIcon'
import { useEditorStore } from '@store/editorStore'
import { listInstantTemplateLayouts, queryInstantContent, saveInstantTemplateLayout } from '@/integrations/instant/adapter'
import { buildInstantTemplateLayoutFromProject } from '@/integrations/instant/templateLayoutExport'
import {
  buildLayoutFromInstantTemplateSnapshot,
  buildBlocksFromInstantTemplateSnapshot,
  buildInstantTemplateSnapshotFromRemoteTemplate,
} from '@/integrations/instant/templateLayoutSnapshot'
import type { ContentBinding } from '@/types'
import type {
  InstantNormalizedItem,
  InstantSchemaSection,
  InstantSchemaSectionBlock,
  InstantSchemaSectionChild,
  InstantTemplateDefinition,
  InstantTemplateSnapshot,
} from '@/integrations/instant/types'
import { ensureUniqueSlug, sanitizeSlugPath, slugFromTitle } from '@/utils/slug'

interface InstantTemplatePublishModalProps {
  isOpen: boolean
  onClose: () => void
}

const TEMPLATE_KEY_STORAGE = 'nb:instantcms:last-template-key'

const SECTION_LAYOUT_PRESETS: Record<string, InstantSchemaSection> = {
  grid: {
    key: 'grid',
    title: 'Grid section',
    layout: 'grid',
    columns: 3,
    blocks: [
      { type: 'image', source: 'image', label: '', enabled: true, variant: '', wrapper: 'media', children: [] },
      { type: 'title', source: 'title', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
      { type: 'excerpt', source: 'excerpt', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
    ],
  },
  list: {
    key: 'list',
    title: 'List section',
    layout: 'list',
    columns: 1,
    blocks: [
      { type: 'title', source: 'title', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
      { type: 'meta_date', source: 'publishedAt', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
      { type: 'excerpt', source: 'excerpt', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
    ],
  },
  hero_list: {
    key: 'hero',
    title: 'Hero section',
    layout: 'hero_list',
    columns: 2,
    blocks: [
      { type: 'image', source: 'image', label: '', enabled: true, variant: 'lead', wrapper: 'media', children: [] },
      { type: 'title', source: 'title', label: '', enabled: true, variant: 'headline', wrapper: 'body', children: [] },
      { type: 'meta_category', source: 'category', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
      { type: 'excerpt', source: 'excerpt', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
    ],
  },
  timeline: {
    key: 'timeline',
    title: 'Timeline section',
    layout: 'timeline',
    columns: 1,
    blocks: [
      { type: 'meta_date', source: 'publishedAt', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
      { type: 'title', source: 'title', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
      { type: 'excerpt', source: 'excerpt', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
    ],
  },
}

const SECTION_BLOCK_PRESETS: Record<string, InstantSchemaSectionBlock> = {
  title: { type: 'title', source: 'title', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
  image: { type: 'image', source: 'image', label: '', enabled: true, variant: '', wrapper: 'media', children: [] },
  meta_category: { type: 'meta_category', source: 'category', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
  meta_date: { type: 'meta_date', source: 'publishedAt', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
  excerpt: { type: 'excerpt', source: 'excerpt', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
  price: { type: 'price', source: 'price', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
  role: { type: 'role', source: 'role', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
  bio: { type: 'bio', source: 'bio', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
  badges: { type: 'badges', source: 'badgesText', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
  button: { type: 'button', source: 'url', label: 'Read more', enabled: true, variant: 'primary', wrapper: 'actions', children: [] },
}

function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

function uniqueKey(existing: string[], base: string): string {
  const normalizedBase = String(base || 'item')
    .trim()
    .replace(/[^a-zA-Z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase() || 'item'
  let candidate = normalizedBase
  let index = 2
  while (existing.includes(candidate)) {
    candidate = `${normalizedBase}_${index}`
    index += 1
  }
  return candidate
}

function createSectionFromPreset(presetKey: string, existingKeys: string[]): InstantSchemaSection {
  const preset = cloneValue(SECTION_LAYOUT_PRESETS[presetKey] || SECTION_LAYOUT_PRESETS.grid)
  preset.key = uniqueKey(existingKeys, preset.key || preset.layout || 'section')
  return preset
}

function createBlockFromPreset(presetKey: string): InstantSchemaSectionBlock {
  return cloneValue(SECTION_BLOCK_PRESETS[presetKey] || SECTION_BLOCK_PRESETS.title)
}

type PreviewItem = {
  title: string
  excerpt: string
  image: string
  category: string
  publishedAt: string
  price: string
  role: string
  bio: string
  badgesText: string
  url: string
}

type ComponentPreviewState = {
  status: 'idle' | 'loading' | 'resolved' | 'fallback' | 'error'
  items: PreviewItem[]
  error?: string
}

function createPreviewItems(component: {
  entityType?: string
  limit?: number
  contentModel?: string
}): PreviewItem[] {
  const entityType = String(component.entityType || component.contentModel || 'news').trim() || 'news'
  const limit = Math.max(1, Math.min(Number(component.limit) || 3, 6))
  return Array.from({ length: limit }).map((_, index) => {
    const n = index + 1
    if (entityType === 'catalog') {
      return {
        title: `Product ${n}`,
        excerpt: `Short product description ${n} for preview purposes.`,
        image: `https://picsum.photos/seed/catalog-${n}/640/420`,
        category: 'Catalog',
        publishedAt: '2026-03-09',
        price: `$${49 + n * 10}`,
        role: '',
        bio: '',
        badgesText: n % 2 === 0 ? 'Popular' : 'New',
        url: '#',
      }
    }
    if (entityType === 'team') {
      return {
        title: `Team member ${n}`,
        excerpt: `Short team story ${n} used in live schema preview.`,
        image: `https://picsum.photos/seed/team-${n}/640/420`,
        category: 'Team',
        publishedAt: '2026-03-09',
        price: '',
        role: n % 2 === 0 ? 'Designer' : 'Developer',
        bio: `This is a short bio for team member ${n}.`,
        badgesText: 'Core team',
        url: '#',
      }
    }
    return {
      title: `${entityType === 'articles' ? 'Article' : 'News'} ${n}`,
      excerpt: `Preview excerpt ${n} that approximates the final runtime text content.`,
      image: `https://picsum.photos/seed/${entityType}-${n}/640/420`,
      category: entityType === 'articles' ? 'Articles' : 'News',
      publishedAt: `2026-03-0${Math.min(9, n)}`,
      price: '',
      role: '',
      bio: '',
      badgesText: n % 2 === 0 ? 'Featured' : 'Trending',
      url: '#',
    }
  })
}

function mapNormalizedItemsToPreviewItems(items: InstantNormalizedItem[]): PreviewItem[] {
  return items.map((item, index) => ({
    title: item.title || `Item ${index + 1}`,
    excerpt: item.excerpt || '',
    image: item.image || `https://picsum.photos/seed/instant-preview-${index + 1}/640/420`,
    category: item.category?.label || '',
    publishedAt: item.publishedAt || '',
    price: String(item.extra?.price || ''),
    role: String(item.extra?.role || ''),
    bio: String(item.extra?.bio || item.excerpt || ''),
    badgesText: Array.isArray(item.badges) ? item.badges.join(', ') : '',
    url: item.url || '#',
  }))
}

function buildPreviewBinding(component: {
  entityType?: string
  contentTypeId?: string
  categoryId?: string
  limit?: number
  sort?: ContentBinding['query'] extends infer Q ? any : never
  featuredOnly?: boolean
}): ContentBinding | null {
  const entityType = String(component.entityType || '').trim()
  if (!entityType) return null
  return {
    source: 'instant',
    entityType,
    query: {
      contentTypeId: String(component.contentTypeId || entityType).trim() || entityType,
      categoryIds: component.categoryId ? [String(component.categoryId).trim()] : undefined,
      limit: typeof component.limit === 'number' ? component.limit : 3,
      sort: (component.sort || 'date_desc') as any,
      featuredOnly: component.featuredOnly === true,
    },
    emptyState: 'showPlaceholder',
  }
}

function resolvePreviewValue(item: PreviewItem, source?: string, fallbackType?: string): string {
  const key = String(source || fallbackType || '').trim()
  if (key === 'title') return item.title
  if (key === 'excerpt') return item.excerpt
  if (key === 'image') return item.image
  if (key === 'category') return item.category
  if (key === 'publishedAt') return item.publishedAt
  if (key === 'price') return item.price
  if (key === 'role') return item.role
  if (key === 'bio') return item.bio
  if (key === 'badgesText') return item.badgesText
  if (key === 'url') return item.url
  return key
}

function renderSchemaChildPreview(child: InstantSchemaSectionChild, item: PreviewItem, key: string) {
  if (child.enabled === false) return null
  const value = resolvePreviewValue(item, child.source, child.type)
  const wrapper = String(child.wrapper || 'body')
  const textClass =
    wrapper === 'meta'
      ? 'text-[11px] uppercase tracking-wide text-slate'
      : wrapper === 'actions'
        ? 'text-[11px] font-semibold text-pine'
        : 'text-xs text-night'

  if (child.type === 'button') {
    return (
      <button key={key} type="button" className="inline-flex rounded bg-pine px-2 py-1 text-[11px] font-semibold text-white">
        {child.label || 'Open'}
      </button>
    )
  }

  return (
    <div key={key} className={textClass}>
      {child.label ? `${child.label}: ` : ''}
      {value || child.type}
    </div>
  )
}

function renderSchemaBlockPreview(block: InstantSchemaSectionBlock, item: PreviewItem, key: string) {
  if (block.enabled === false) return null
  const value = resolvePreviewValue(item, block.source, block.type)
  const wrapper = String(block.wrapper || 'body')
  const children = Array.isArray(block.children) ? block.children : []

  let content: JSX.Element
  if (block.type === 'image') {
    content = <img src={value || item.image} alt={item.title} className="h-32 w-full rounded object-cover" />
  } else if (block.type === 'title') {
    content = <div className="text-sm font-semibold text-night">{value || item.title}</div>
  } else if (block.type === 'excerpt' || block.type === 'bio') {
    content = <div className="text-xs leading-5 text-slate">{value || item.excerpt}</div>
  } else if (block.type === 'button') {
    content = (
      <button type="button" className="inline-flex rounded bg-pine px-3 py-1.5 text-[11px] font-semibold text-white">
        {block.label || 'Read more'}
      </button>
    )
  } else {
    content = (
      <div className={wrapper === 'meta' ? 'text-[11px] uppercase tracking-wide text-slate' : 'text-xs text-night'}>
        {block.label ? `${block.label}: ` : ''}
        {value || block.type}
      </div>
    )
  }

  return (
    <div key={key} className={`grid gap-2 ${wrapper === 'actions' ? 'justify-start' : ''}`}>
      {content}
      {children.length ? (
        <div className="grid gap-1 border-l border-light-gray pl-2">
          {children.map((child, childIndex) => renderSchemaChildPreview(child, item, `${key}-child-${childIndex}`))}
        </div>
      ) : null}
    </div>
  )
}

function renderSectionRuntimePreview(section: InstantSchemaSection, component: {
  entityType?: string
  limit?: number
  sections?: InstantSchemaSection[]
}, previewItems?: PreviewItem[]) {
  const items = previewItems && previewItems.length ? previewItems : createPreviewItems(component)
  const blocks = Array.isArray(section.blocks) ? section.blocks : []
  const columns = Math.max(1, Math.min(Number(section.columns) || 1, 4))
  const layout = String(section.layout || 'grid')

  if (layout === 'hero_list') {
    const [lead, ...rest] = items
    return (
      <div className="grid gap-3 md:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border border-light-gray bg-white p-3">
          {blocks.map((block, blockIndex) => renderSchemaBlockPreview(block, lead || items[0], `lead-${blockIndex}`))}
        </div>
        <div className="grid gap-2">
          {rest.slice(0, 3).map((item, itemIndex) => (
            <div key={`rest-${itemIndex}`} className="rounded-xl border border-light-gray bg-white p-3">
              {blocks
                .filter((block) => block.type !== 'image')
                .map((block, blockIndex) => renderSchemaBlockPreview(block, item, `rest-${itemIndex}-${blockIndex}`))}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (layout === 'timeline') {
    return (
      <div className="grid gap-3">
        {items.map((item, itemIndex) => (
          <div key={`timeline-${itemIndex}`} className="grid grid-cols-[90px_1fr] gap-3 rounded-xl border border-light-gray bg-white p-3">
            <div className="text-[11px] uppercase tracking-wide text-slate">{item.publishedAt}</div>
            <div className="grid gap-2">
              {blocks.map((block, blockIndex) => renderSchemaBlockPreview(block, item, `timeline-${itemIndex}-${blockIndex}`))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (layout === 'list') {
    return (
      <div className="grid gap-3">
        {items.map((item, itemIndex) => (
          <div key={`list-${itemIndex}`} className="rounded-xl border border-light-gray bg-white p-3">
            {blocks.map((block, blockIndex) => renderSchemaBlockPreview(block, item, `list-${itemIndex}-${blockIndex}`))}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {items.slice(0, columns).map((item, itemIndex) => (
        <div key={`grid-${itemIndex}`} className="rounded-xl border border-light-gray bg-white p-3">
          {blocks.map((block, blockIndex) => renderSchemaBlockPreview(block, item, `grid-${itemIndex}-${blockIndex}`))}
        </div>
      ))}
    </div>
  )
}

function renderComponentRuntimePreviewWithState(component: any, index: number, previewState: ComponentPreviewState) {
  const previewItems = previewState.items.length ? previewState.items : createPreviewItems(component)
  if (component.type === 'builder_block') {
    return (
      <div key={`builder-${index}`} className="rounded-xl border border-dashed border-amber-300 bg-amber-50 p-3">
        <div className="text-xs font-semibold text-amber-900">{component.title || component.blockType || 'builder_block'}</div>
        <div className="mt-1 text-[11px] text-amber-800">
          Manual/hybrid block preview placeholder. Final runtime depends on the real builder block renderer.
        </div>
      </div>
    )
  }

  if (component.type === 'source') {
    return (
      <div key={`source-${index}`} className="grid gap-3">
        {previewItems.slice(0, 3).map((item, itemIndex) => (
          <div key={`source-item-${itemIndex}`} className="rounded-xl border border-light-gray bg-white p-3">
            <div className="text-[11px] uppercase tracking-wide text-slate">{item.category} / {item.publishedAt}</div>
            <div className="mt-1 text-sm font-semibold text-night">{item.title}</div>
            <div className="mt-2 text-xs text-slate">{item.excerpt}</div>
          </div>
        ))}
      </div>
    )
  }

  const sections = Array.isArray(component.sections) ? component.sections : []
  if (!sections.length) {
    return (
      <div key={`schema-${index}`} className="rounded-xl border border-light-gray bg-white p-3">
        <div className="text-xs font-semibold text-night">{component.title || component.blockType || 'schema_block'}</div>
        <div className="mt-1 text-[11px] text-slate">No sections yet. Add sections to see runtime preview.</div>
      </div>
    )
  }

  return (
    <div key={`schema-${index}`} className="grid gap-3">
      {sections.map((section: InstantSchemaSection, sectionIndex: number) => (
        <div key={`schema-section-${sectionIndex}`} className="rounded-2xl border border-light-gray bg-snow p-3">
          <div className="mb-2">
            <div className="text-xs font-semibold text-night">{section.title || section.key || `Section ${sectionIndex + 1}`}</div>
            <div className="text-[11px] uppercase tracking-wide text-slate">
              {section.layout || 'grid'} / {section.columns || 1} col
            </div>
          </div>
          {renderSectionRuntimePreview(section, component, previewItems)}
        </div>
      ))}
    </div>
  )
}

export default function InstantTemplatePublishModal({ isOpen, onClose }: InstantTemplatePublishModalProps) {
  const project = useEditorStore((s) => s.project)
  const currentPageId = useEditorStore((s) => s.currentPageId)
  const applyProject = useEditorStore((s) => s.applyProject)
  const setCurrentPage = useEditorStore((s) => s.setCurrentPage)

  const [templates, setTemplates] = useState<InstantTemplateDefinition[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [importing, setImporting] = useState(false)
  const [selectedPageId, setSelectedPageId] = useState('')
  const [selectedTemplateKey, setSelectedTemplateKey] = useState('')
  const [activeMode, setActiveMode] = useState<'publish' | 'import'>('publish')
  const [importTarget, setImportTarget] = useState<'replace_current' | 'create_page'>('create_page')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [composerSnapshot, setComposerSnapshot] = useState<InstantTemplateSnapshot | null>(null)
  const [previewSlotKey, setPreviewSlotKey] = useState('')
  const [componentPreviewStates, setComponentPreviewStates] = useState<Record<string, ComponentPreviewState>>({})

  useEffect(() => {
    if (!isOpen) return
    setSelectedPageId(String(currentPageId || project?.pages?.[0]?.id || ''))

    let cancelled = false
    async function load() {
      setLoading(true)
      setLoadError(null)
      try {
        const remoteTemplates = await listInstantTemplateLayouts()
        if (cancelled) return
        setTemplates(remoteTemplates)

        const savedTemplateKey = (() => {
          try {
            return String(localStorage.getItem(TEMPLATE_KEY_STORAGE) || '').trim()
          } catch {
            return ''
          }
        })()

        const nextTemplateKey =
          remoteTemplates.find((entry) => entry.key === savedTemplateKey)?.key ||
          remoteTemplates[0]?.key ||
          ''
        setSelectedTemplateKey(nextTemplateKey)
      } catch (error: any) {
        if (cancelled) return
        setLoadError(String(error?.message || 'Не удалось загрузить template layouts'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [isOpen, currentPageId, project?.pages])

  const selectedTemplate = useMemo(
    () => templates.find((entry) => entry.key === selectedTemplateKey) || templates[0] || null,
    [selectedTemplateKey, templates],
  )

  const summary = useMemo(() => {
    if (!project || !selectedPageId || !selectedTemplate) return null
    return buildInstantTemplateLayoutFromProject({
      project,
      pageId: selectedPageId,
      template: selectedTemplate,
    })
  }, [project, selectedPageId, selectedTemplate])

  const selectedPage = useMemo(
    () => project?.pages?.find((entry) => entry.id === selectedPageId) || null,
    [project, selectedPageId],
  )

  const selectedTemplateSnapshot = useMemo(
    () => (selectedTemplate ? buildInstantTemplateSnapshotFromRemoteTemplate(selectedTemplate) : null),
    [selectedTemplate],
  )

  const sourceSnapshot = useMemo(
    () => (activeMode === 'publish' ? summary?.snapshot || null : selectedTemplateSnapshot),
    [activeMode, summary?.snapshot, selectedTemplateSnapshot],
  )

  useEffect(() => {
    if (!isOpen) return
    setComposerSnapshot(sourceSnapshot ? JSON.parse(JSON.stringify(sourceSnapshot)) : null)
  }, [isOpen, sourceSnapshot])

  const activeSnapshot = composerSnapshot || sourceSnapshot
  const livePreviewSlotKey =
    (activeSnapshot && activeSnapshot.slots[previewSlotKey] && previewSlotKey) ||
    activeSnapshot?.activeSlotKey ||
    activeSnapshot?.slotOrder?.[0] ||
    ''
  const livePreviewSlot = livePreviewSlotKey ? activeSnapshot?.slots?.[livePreviewSlotKey] : null

  useEffect(() => {
    if (!activeSnapshot?.slotOrder?.length) {
      setPreviewSlotKey('')
      return
    }
    if (!previewSlotKey || !activeSnapshot.slots[previewSlotKey]) {
      setPreviewSlotKey(activeSnapshot.activeSlotKey || activeSnapshot.slotOrder[0] || '')
    }
  }, [activeSnapshot, previewSlotKey])

  useEffect(() => {
    if (!activeSnapshot?.slotOrder?.length) {
      setComponentPreviewStates({})
      return
    }

    let cancelled = false
    const allComponents: { slotKey: string; component: any; index: number }[] = []
    for (const slotKey of activeSnapshot.slotOrder) {
      const slot = activeSnapshot.slots[slotKey]
      if (!slot) continue
      for (let i = 0; i < (slot.components || []).length; i++) {
        allComponents.push({ slotKey, component: slot.components![i], index: i })
      }
    }
    const componentKeys = allComponents.map(({ slotKey, index }) => `${slotKey}:${index}`)

    setComponentPreviewStates((prev) => {
      const next: Record<string, ComponentPreviewState> = {}
      for (const key of componentKeys) {
        next[key] = prev[key] || { status: 'idle', items: [] }
      }
      return next
    })

    async function loadPreviewData() {
      const entries = await Promise.all(
        allComponents.map(async ({ slotKey, component, index }) => {
          const key = `${slotKey}:${index}`
          if (component.type === 'builder_block') {
            return [key, { status: 'fallback', items: createPreviewItems(component) } satisfies ComponentPreviewState] as const
          }

          const binding = buildPreviewBinding(component)
          if (!binding) {
            return [key, { status: 'fallback', items: createPreviewItems(component) } satisfies ComponentPreviewState] as const
          }

          try {
            const response = await queryInstantContent(binding)
            const items = mapNormalizedItemsToPreviewItems(response.items || [])
            return [
              key,
              {
                status: items.length ? 'resolved' : 'fallback',
                items: items.length ? items : createPreviewItems(component),
                error: items.length ? undefined : 'InstantCMS вернул пустой результат, показан fallback preview.',
              } satisfies ComponentPreviewState,
            ] as const
          } catch (error: any) {
            return [
              key,
              {
                status: 'error',
                items: createPreviewItems(component),
                error: String(error?.message || 'Не удалось получить preview-данные из InstantCMS'),
              } satisfies ComponentPreviewState,
            ] as const
          }
        }),
      )

      if (cancelled) return
      setComponentPreviewStates(Object.fromEntries(entries))
    }

    setComponentPreviewStates((prev) =>
      Object.fromEntries(
        componentKeys.map((key) => [
          key,
          {
            ...(prev[key] || { items: [] }),
            status: 'loading',
            items: prev[key]?.items || [],
            error: undefined,
          },
        ]),
      ),
    )

    void loadPreviewData()

    return () => {
      cancelled = true
    }
  }, [activeSnapshot])

  const handleSave = async () => {
    if (!selectedTemplate || !summary || !activeSnapshot) {
      toast.error('Нет данных для публикации в InstantCMS')
      return
    }

    const layout = buildLayoutFromInstantTemplateSnapshot(activeSnapshot)

    if (layout.slots.every((slot) => !slot.components.length)) {
      toast.error('На странице нет блоков, которые можно экспортировать как InstantCMS schema')
      return
    }

    setSaving(true)
    try {
      await saveInstantTemplateLayout({
        templateKey: selectedTemplate.key,
        layout,
      })
      try {
        localStorage.setItem(TEMPLATE_KEY_STORAGE, selectedTemplate.key)
      } catch {
        // ignore
      }
      toast.success(`Шаблон "${selectedTemplate.title}" сохранён в InstantCMS schema`)
      onClose()
    } catch (error: any) {
      toast.error(String(error?.message || 'Не удалось сохранить template layout'))
    } finally {
      setSaving(false)
    }
  }

  const handleImport = async () => {
    if (!activeSnapshot || !project) {
      toast.error('Нет данных для импорта из InstantCMS')
      return
    }

    setImporting(true)
    try {
      const imported = await buildBlocksFromInstantTemplateSnapshot(activeSnapshot)
      if (imported.blocks.length === 0) {
        toast.error('В выбранной InstantCMS schema нет компонентов, которые builder умеет импортировать')
        return
      }

      const targetPageId =
        importTarget === 'replace_current'
          ? String(selectedPageId || currentPageId || project.pages?.[0]?.id || '')
          : uuidv4()

      applyProject((currentProject) => {
        if (importTarget === 'replace_current') {
          return {
            ...currentProject,
            pages: currentProject.pages.map((page) =>
              page.id === targetPageId
                ? {
                    ...page,
                    blocks: imported.blocks,
                  }
                : page,
            ),
          }
        }

        const baseName = String(activeSnapshot.title || 'InstantCMS page').trim() || 'InstantCMS page'
        const desiredSlug = sanitizeSlugPath(slugFromTitle(baseName, { allowSlashes: true }) || `instant-${activeSnapshot.key}`, {
          allowSlashes: true,
        })
        const uniqueSlug = ensureUniqueSlug(desiredSlug || `instant-${activeSnapshot.key}`, currentProject.pages.map((page) => page.slug))

        return {
          ...currentProject,
          pages: [
            ...currentProject.pages,
            {
              id: targetPageId,
              name: baseName,
              slug: uniqueSlug,
              blocks: imported.blocks,
              published: true,
              adaptive: true,
              seo: {},
              html: {},
            },
          ],
        }
      })

      setCurrentPage(targetPageId)
      if (imported.skipped.length) {
        toast.success(`Импортировано ${imported.imported.length} blocks, пропущено ${imported.skipped.length}`, { icon: '📥' })
      } else {
        toast.success(`InstantCMS schema импортирована: ${imported.imported.length} blocks`, { icon: '📥' })
      }
      onClose()
    } catch (error: any) {
      toast.error(String(error?.message || 'Не удалось импортировать InstantCMS schema'))
    } finally {
      setImporting(false)
    }
  }

  const updateSnapshot = (updater: (snapshot: InstantTemplateSnapshot) => InstantTemplateSnapshot) => {
    setComposerSnapshot((prev) => {
      const base = prev || sourceSnapshot
      if (!base) return prev
      return updater(JSON.parse(JSON.stringify(base)))
    })
  }

  const moveSlot = (slotKey: string, direction: 'up' | 'down') => {
    updateSnapshot((snapshot) => {
      const index = snapshot.slotOrder.indexOf(slotKey)
      if (index === -1) return snapshot
      const target = direction === 'up' ? index - 1 : index + 1
      if (target < 0 || target >= snapshot.slotOrder.length) return snapshot
      const next = [...snapshot.slotOrder]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      snapshot.slotOrder = next
      return snapshot
    })
  }

  const addSlot = () => {
    updateSnapshot((snapshot) => {
      const nextKey = uniqueKey(snapshot.slotOrder, 'slot')
      snapshot.slotOrder.push(nextKey)
      snapshot.slots[nextKey] = {
        key: nextKey,
        label: `New slot ${snapshot.slotOrder.length}`,
        layout: '',
        container: 'boxed',
        emphasis: 'default',
        allowedWidgets: ['source', 'schema_block', 'builder_block'],
        components: [],
      }
      snapshot.activeSlotKey = nextKey
      return snapshot
    })
  }

  const removeSlot = (slotKey: string) => {
    updateSnapshot((snapshot) => {
      if (snapshot.slotOrder.length <= 1) return snapshot
      snapshot.slotOrder = snapshot.slotOrder.filter((entry) => entry !== slotKey)
      delete snapshot.slots[slotKey]
      if (snapshot.activeSlotKey === slotKey) {
        snapshot.activeSlotKey = snapshot.slotOrder[0] || ''
      }
      return snapshot
    })
  }

  const updateSlotField = (slotKey: string, field: 'label' | 'layout' | 'container' | 'emphasis', value: string) => {
    updateSnapshot((snapshot) => {
      if (snapshot.slots[slotKey]) {
        ;(snapshot.slots[slotKey] as any)[field] = value
      }
      return snapshot
    })
  }

  const updateAllowedWidgets = (slotKey: string, raw: string) => {
    updateSnapshot((snapshot) => {
      if (snapshot.slots[slotKey]) {
        snapshot.slots[slotKey].allowedWidgets = raw
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      }
      return snapshot
    })
  }

  const moveComponent = (slotKey: string, componentIndex: number, direction: 'up' | 'down') => {
    updateSnapshot((snapshot) => {
      const slot = snapshot.slots[slotKey]
      if (!slot) return snapshot
      const target = direction === 'up' ? componentIndex - 1 : componentIndex + 1
      if (!slot.components[target]) return snapshot
      const [moved] = slot.components.splice(componentIndex, 1)
      slot.components.splice(target, 0, moved)
      return snapshot
    })
  }

  const moveComponentToSlot = (fromSlotKey: string, componentIndex: number, toSlotKey: string) => {
    if (!toSlotKey || fromSlotKey === toSlotKey) return
    updateSnapshot((snapshot) => {
      const fromSlot = snapshot.slots[fromSlotKey]
      const toSlot = snapshot.slots[toSlotKey]
      if (!fromSlot || !toSlot || !fromSlot.components[componentIndex]) return snapshot
      const [moved] = fromSlot.components.splice(componentIndex, 1)
      toSlot.components.push(moved)
      return snapshot
    })
  }

  const updateSectionField = (slotKey: string, componentIndex: number, sectionIndex: number, field: 'title' | 'layout', value: string) => {
    updateSnapshot((snapshot) => {
      const section = snapshot.slots[slotKey]?.components?.[componentIndex]?.sections?.[sectionIndex]
      if (section) {
        ;(section as any)[field] = value
      }
      return snapshot
    })
  }

  const moveSection = (slotKey: string, componentIndex: number, sectionIndex: number, direction: 'up' | 'down') => {
    updateSnapshot((snapshot) => {
      const sections = snapshot.slots[slotKey]?.components?.[componentIndex]?.sections
      if (!sections) return snapshot
      const target = direction === 'up' ? sectionIndex - 1 : sectionIndex + 1
      if (!sections[target]) return snapshot
      const [moved] = sections.splice(sectionIndex, 1)
      sections.splice(target, 0, moved)
      return snapshot
    })
  }

  const addSection = (slotKey: string, componentIndex: number, presetKey: string) => {
    updateSnapshot((snapshot) => {
      const component = snapshot.slots[slotKey]?.components?.[componentIndex]
      if (!component) return snapshot
      const existingKeys = (component.sections || []).map((section) => String(section.key || ''))
      const nextSection = createSectionFromPreset(presetKey, existingKeys)
      component.sections = [...(component.sections || []), nextSection]
      return snapshot
    })
  }

  const removeSection = (slotKey: string, componentIndex: number, sectionIndex: number) => {
    updateSnapshot((snapshot) => {
      const sections = snapshot.slots[slotKey]?.components?.[componentIndex]?.sections
      if (!sections) return snapshot
      sections.splice(sectionIndex, 1)
      return snapshot
    })
  }

  const addBlock = (slotKey: string, componentIndex: number, sectionIndex: number, presetKey: string) => {
    updateSnapshot((snapshot) => {
      const section = snapshot.slots[slotKey]?.components?.[componentIndex]?.sections?.[sectionIndex]
      if (!section) return snapshot
      section.blocks = [...(section.blocks || []), createBlockFromPreset(presetKey)]
      return snapshot
    })
  }

  const moveBlock = (
    slotKey: string,
    componentIndex: number,
    sectionIndex: number,
    blockIndex: number,
    direction: 'up' | 'down',
  ) => {
    updateSnapshot((snapshot) => {
      const blocks = snapshot.slots[slotKey]?.components?.[componentIndex]?.sections?.[sectionIndex]?.blocks
      if (!blocks) return snapshot
      const target = direction === 'up' ? blockIndex - 1 : blockIndex + 1
      if (!blocks[target]) return snapshot
      const [moved] = blocks.splice(blockIndex, 1)
      blocks.splice(target, 0, moved)
      return snapshot
    })
  }

  const removeBlock = (slotKey: string, componentIndex: number, sectionIndex: number, blockIndex: number) => {
    updateSnapshot((snapshot) => {
      const blocks = snapshot.slots[slotKey]?.components?.[componentIndex]?.sections?.[sectionIndex]?.blocks
      if (!blocks) return snapshot
      blocks.splice(blockIndex, 1)
      return snapshot
    })
  }

  const updateBlockField = (
    slotKey: string,
    componentIndex: number,
    sectionIndex: number,
    blockIndex: number,
    field: keyof InstantSchemaSectionBlock,
    value: string | boolean,
  ) => {
    updateSnapshot((snapshot) => {
      const block = snapshot.slots[slotKey]?.components?.[componentIndex]?.sections?.[sectionIndex]?.blocks?.[blockIndex]
      if (!block) return snapshot
      ;(block as any)[field] = value
      return snapshot
    })
  }

  const addChild = (slotKey: string, componentIndex: number, sectionIndex: number, blockIndex: number, presetKey: string) => {
    updateSnapshot((snapshot) => {
      const block = snapshot.slots[slotKey]?.components?.[componentIndex]?.sections?.[sectionIndex]?.blocks?.[blockIndex]
      if (!block) return snapshot
      block.children = [...(block.children || []), createBlockFromPreset(presetKey)]
      return snapshot
    })
  }

  const moveChild = (
    slotKey: string,
    componentIndex: number,
    sectionIndex: number,
    blockIndex: number,
    childIndex: number,
    direction: 'up' | 'down',
  ) => {
    updateSnapshot((snapshot) => {
      const children = snapshot.slots[slotKey]?.components?.[componentIndex]?.sections?.[sectionIndex]?.blocks?.[blockIndex]?.children
      if (!children) return snapshot
      const target = direction === 'up' ? childIndex - 1 : childIndex + 1
      if (!children[target]) return snapshot
      const [moved] = children.splice(childIndex, 1)
      children.splice(target, 0, moved)
      return snapshot
    })
  }

  const removeChild = (slotKey: string, componentIndex: number, sectionIndex: number, blockIndex: number, childIndex: number) => {
    updateSnapshot((snapshot) => {
      const children = snapshot.slots[slotKey]?.components?.[componentIndex]?.sections?.[sectionIndex]?.blocks?.[blockIndex]?.children
      if (!children) return snapshot
      children.splice(childIndex, 1)
      return snapshot
    })
  }

  const updateChildField = (
    slotKey: string,
    componentIndex: number,
    sectionIndex: number,
    blockIndex: number,
    childIndex: number,
    field: keyof InstantSchemaSectionChild,
    value: string | boolean,
  ) => {
    updateSnapshot((snapshot) => {
      const child = snapshot.slots[slotKey]?.components?.[componentIndex]?.sections?.[sectionIndex]?.blocks?.[blockIndex]?.children?.[childIndex]
      if (!child) return snapshot
      ;(child as any)[field] = value
      return snapshot
    })
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100000] flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50" />
      <div
        className="relative bg-white rounded-xl shadow-xl w-[1100px] max-w-[96vw] max-h-[92dvh] overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-night">InstantCMS schema roundtrip</div>
            <div className="text-xs text-slate">{'Import from InstantCMS schema и publish back to native template_layouts без ручного JSON'}</div>
          </div>
          <button onClick={onClose} className="text-slate hover:text-night" title="Закрыть">
            <NbIcon icon="x" size={18} />
          </button>
        </div>

        <div className="mt-4 grid gap-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveMode('publish')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                activeMode === 'publish' ? 'bg-pine text-white' : 'bg-snow text-night border border-light-gray'
              }`}
            >
              Publish to InstantCMS
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('import')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                activeMode === 'import' ? 'bg-pine text-white' : 'bg-snow text-night border border-light-gray'
              }`}
            >
              Import from InstantCMS
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-light-gray p-3">
              <div className="text-xs font-semibold text-slate">
                {activeMode === 'publish' ? 'Страница builder' : 'Import target'}
              </div>
              {activeMode === 'publish' ? (
                <select
                  className="mt-2 w-full px-3 py-2 rounded-lg border border-light-gray bg-white text-night"
                  value={selectedPageId}
                  onChange={(e) => setSelectedPageId(e.target.value)}
                  disabled={!project?.pages?.length}
                >
                  {(project?.pages || []).map((page) => (
                    <option key={page.id} value={page.id}>
                      {page.name || 'Без названия'}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  className="mt-2 w-full px-3 py-2 rounded-lg border border-light-gray bg-white text-night"
                  value={importTarget}
                  onChange={(e) => setImportTarget(e.target.value as 'replace_current' | 'create_page')}
                >
                  <option value="create_page">Создать новую страницу</option>
                  <option value="replace_current">Заменить текущую страницу</option>
                </select>
              )}
              <div className="mt-2 text-[11px] text-slate">
                {activeMode === 'publish'
                  ? 'Binding blocks публикуются как source/schema_block, а manual/hybrid blocks теперь могут ехать как builder_block snapshot components.'
                  : 'Импорт создаст builder blocks с live-binding к InstantCMS и сохранит schema metadata для обратной публикации.'}
              </div>
            </div>

            <div className="rounded-lg border border-light-gray p-3">
              <div className="text-xs font-semibold text-slate">Template schema</div>
              <select
                className="mt-2 w-full px-3 py-2 rounded-lg border border-light-gray bg-white text-night"
                value={selectedTemplateKey}
                onChange={(e) => setSelectedTemplateKey(e.target.value)}
                disabled={loading || templates.length === 0}
              >
                {templates.map((template) => (
                  <option key={template.key} value={template.key}>
                    {template.title}
                  </option>
                ))}
              </select>
              <div className="mt-2 text-[11px] text-slate">
                {activeMode === 'publish'
                  ? 'Сохранение перезапишет slot-конфиг выбранного templateKey в template_layouts.'
                  : 'Импорт читает тот же native template layout, который использует backend InstantCMS.'}
              </div>
            </div>
          </div>

          <details className="rounded-lg border border-light-gray bg-snow p-3" open>
            <summary className="cursor-pointer text-sm font-semibold text-night">Краткий мануал по-русски для новичка</summary>
            <div className="mt-3 grid gap-2 text-xs text-slate">
              <div><strong>1.</strong> Слева выберите страницу builder или режим импорта из InstantCMS.</div>
              <div><strong>2.</strong> Выберите template schema, с которой работаете.</div>
              <div><strong>3.</strong> В блоке `Visual schema composer` редактируйте слоты, секции и nested children без ручного JSON.</div>
              <div><strong>4.</strong> Справа в `Live runtime preview` смотрите whole-page preview — все slot-ы как почти настоящая страница с реальными данными InstantCMS.</div>
              <div><strong>5.</strong> Если InstantCMS не отдал данные, preview сам покажет fallback-модель и сообщит об этом.</div>
              <div><strong>6.</strong> Когда результат устраивает, жмите `Publish to InstantCMS` или `Import from InstantCMS`.</div>
            </div>
          </details>

          {loadError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{loadError}</div>
          ) : null}

          <div className="rounded-lg border border-light-gray p-3">
            <div className="text-xs font-semibold text-slate">
              {activeMode === 'publish' ? 'Сводка publish' : 'Сводка import'}
            </div>
            <div className="mt-3 grid sm:grid-cols-4 gap-3 text-sm">
              <div className="rounded-lg border border-light-gray bg-snow px-3 py-2">
                <div className="text-xs text-slate">{activeMode === 'publish' ? 'Страница' : 'Template'}</div>
                <div className="mt-1 font-semibold text-night">
                  {activeMode === 'publish' ? selectedPage?.name || 'Не выбрана' : selectedTemplate?.title || 'Не выбран'}
                </div>
              </div>
              <div className="rounded-lg border border-light-gray bg-snow px-3 py-2">
                <div className="text-xs text-slate">{activeMode === 'publish' ? 'Exported' : 'Components'}</div>
                <div className="mt-1 font-semibold text-night">
                  {activeMode === 'publish'
                    ? summary?.exported.length || 0
                    : activeSnapshot
                      ? activeSnapshot.slotOrder.reduce(
                          (acc, slotKey) => acc + (activeSnapshot.slots[slotKey]?.components.length || 0),
                          0,
                        )
                      : 0}
                </div>
              </div>
              <div className="rounded-lg border border-light-gray bg-snow px-3 py-2">
                <div className="text-xs text-slate">{activeMode === 'publish' ? 'Skipped' : 'Snapshot'}</div>
                <div className="mt-1 font-semibold text-night">{activeSnapshot?.schemaVersion || 'n/a'}</div>
              </div>
              <div className="rounded-lg border border-light-gray bg-snow px-3 py-2">
                <div className="text-xs text-slate">Slots</div>
                <div className="mt-1 font-semibold text-night">
                  {activeSnapshot?.slotOrder.length || 0}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-light-gray p-3">
            <div className="text-xs font-semibold text-slate">
              {activeMode === 'publish' ? 'Slot preview before publish' : 'Slot preview from InstantCMS'}
            </div>
            <div className="mt-3 grid gap-3">
              {(activeSnapshot?.slotOrder || []).map((slotKey) => {
                const configured = activeSnapshot?.slots?.[slotKey]
                const components = configured?.components || []
                if (!configured) return null
                return (
                  <div key={slotKey} className="rounded-lg border border-light-gray bg-snow px-3 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-night">{configured.label}</div>
                        <div className="text-xs text-slate">{configured.key}</div>
                      </div>
                      <div className="text-xs text-slate">{components.length} components</div>
                    </div>
                    {components.length > 0 ? (
                      <div className="mt-3 grid gap-2">
                        {components.map((component, index) => (
                          <div key={`${slotKey}-${index}`} className="rounded-lg border border-light-gray bg-white px-3 py-2 text-sm">
                            <div className="font-medium text-night">{component.title || component.entityType || component.type}</div>
                            <div className="mt-1 text-xs text-slate">
                              {component.type} / {component.entityType || 'unknown'} / {component.contentTypeId || 'n/a'}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-2 text-xs text-slate">Slot останется пустым.</div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {activeMode === 'publish' && summary?.skipped.length ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
              <div className="text-xs font-semibold text-amber-900">Skipped blocks</div>
              <div className="mt-2 grid gap-2">
                {summary.skipped.map((item) => (
                  <div key={item.blockId} className="text-xs text-amber-900">
                    <span className="font-semibold">{item.blockType}</span>: {item.reason}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {activeSnapshot ? (
            <div className="rounded-lg border border-light-gray p-3">
              <div className="text-xs font-semibold text-slate">Canonical snapshot preview</div>
              <textarea
                className="mt-3 w-full min-h-[200px] rounded-lg border border-light-gray bg-snow px-3 py-2 text-xs text-night"
                readOnly
                value={JSON.stringify(activeSnapshot, null, 2)}
              />
            </div>
          ) : null}

          {activeSnapshot ? (
            <div className="rounded-lg border border-light-gray p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate">Visual schema composer</div>
                  <div className="mt-2 text-[11px] text-slate">
                    Здесь можно править slot hierarchy, slot semantics, section presets и nested `children` contracts прямо на стороне builder перед import/publish.
                  </div>
                </div>
                <button type="button" className="px-3 py-2 rounded-lg bg-night text-white text-sm" onClick={addSlot}>
                  Add slot
                </button>
              </div>
              <div className="mt-3 grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_380px]">
                <div className="grid gap-3">
                  {activeSnapshot.slotOrder.map((slotKey) => {
                    const slot = activeSnapshot.slots[slotKey]
                    if (!slot) return null
                    const isPreviewActive = livePreviewSlotKey === slotKey
                    return (
                    <div
                      key={slotKey}
                      className={`rounded-lg border bg-snow p-3 transition ${isPreviewActive ? 'border-pine shadow-sm' : 'border-light-gray'}`}
                      onClick={() => setPreviewSlotKey(slotKey)}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-night">{slot.label || slot.key}</div>
                          <div className="text-xs text-slate">{slot.key}</div>
                        </div>
                        <div className="flex gap-2">
                          <button type="button" className="px-2 py-1 rounded border border-light-gray text-xs" onClick={() => moveSlot(slot.key, 'up')}>Up</button>
                          <button type="button" className="px-2 py-1 rounded border border-light-gray text-xs" onClick={() => moveSlot(slot.key, 'down')}>Down</button>
                          <button type="button" className="px-2 py-1 rounded border border-red-200 text-red-700 text-xs" onClick={() => removeSlot(slot.key)}>Remove</button>
                        </div>
                      </div>
                      <div className="mt-3 grid md:grid-cols-4 gap-2">
                        <input className="px-3 py-2 rounded border border-light-gray text-sm" value={slot.label || ''} onChange={(e) => updateSlotField(slot.key, 'label', e.target.value)} placeholder="Slot label" />
                        <input className="px-3 py-2 rounded border border-light-gray text-sm" value={slot.layout || ''} onChange={(e) => updateSlotField(slot.key, 'layout', e.target.value)} placeholder="layout semantics" />
                        <select className="px-3 py-2 rounded border border-light-gray text-sm" value={slot.container || ''} onChange={(e) => updateSlotField(slot.key, 'container', e.target.value)}>
                          <option value="">container</option>
                          <option value="boxed">boxed</option>
                          <option value="wide">wide</option>
                          <option value="full">full</option>
                        </select>
                        <select className="px-3 py-2 rounded border border-light-gray text-sm" value={slot.emphasis || ''} onChange={(e) => updateSlotField(slot.key, 'emphasis', e.target.value)}>
                          <option value="">emphasis</option>
                          <option value="default">default</option>
                          <option value="muted">muted</option>
                          <option value="strong">strong</option>
                        </select>
                      </div>
                      <input
                        className="mt-2 w-full px-3 py-2 rounded border border-light-gray text-sm"
                        value={(slot.allowedWidgets || []).join(', ')}
                        onChange={(e) => updateAllowedWidgets(slot.key, e.target.value)}
                        placeholder="allowed widgets csv"
                      />
                      <div className="mt-3 grid gap-2">
                        {(slot.components || []).map((component, componentIndex) => (
                          <div key={`${slot.key}-${componentIndex}`} className="rounded-lg border border-light-gray bg-white p-3">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="font-medium text-night">{component.title || component.blockType || component.entityType || component.type}</div>
                                <div className="text-xs text-slate">{component.type} / {component.blockType || component.entityType || 'n/a'}</div>
                              </div>
                              <div className="flex gap-2">
                                <button type="button" className="px-2 py-1 rounded border border-light-gray text-xs" onClick={() => moveComponent(slot.key, componentIndex, 'up')}>Up</button>
                                <button type="button" className="px-2 py-1 rounded border border-light-gray text-xs" onClick={() => moveComponent(slot.key, componentIndex, 'down')}>Down</button>
                              </div>
                            </div>
                            <select
                              className="mt-2 w-full px-3 py-2 rounded border border-light-gray text-sm"
                              value={slot.key}
                              onChange={(e) => moveComponentToSlot(slot.key, componentIndex, e.target.value)}
                            >
                              {activeSnapshot.slotOrder.map((candidateSlotKey) => (
                                <option key={candidateSlotKey} value={candidateSlotKey}>
                                  Move to: {activeSnapshot.slots[candidateSlotKey]?.label || candidateSlotKey}
                                </option>
                              ))}
                            </select>
                            {component.type === 'schema_block' && component.sections?.length ? (
                              <div className="mt-3 grid gap-2">
                                {component.sections.map((section, sectionIndex) => (
                                  <div key={`${slot.key}-${componentIndex}-${sectionIndex}`} className="rounded border border-light-gray bg-snow p-2">
                                    <div className="grid md:grid-cols-[1fr_180px_120px_auto] gap-2 items-center">
                                      <input
                                        className="px-3 py-2 rounded border border-light-gray text-sm"
                                        value={section.title || section.key || ''}
                                        onChange={(e) => updateSectionField(slot.key, componentIndex, sectionIndex, 'title', e.target.value)}
                                        placeholder="Section title"
                                      />
                                      <select
                                        className="px-3 py-2 rounded border border-light-gray text-sm"
                                        value={section.layout || ''}
                                        onChange={(e) => updateSectionField(slot.key, componentIndex, sectionIndex, 'layout', e.target.value)}
                                      >
                                        <option value="">layout</option>
                                        <option value="grid">grid</option>
                                        <option value="list">list</option>
                                        <option value="hero_list">hero_list</option>
                                        <option value="timeline">timeline</option>
                                      </select>
                                      <select
                                        className="px-3 py-2 rounded border border-light-gray text-sm"
                                        value={String(section.columns || '')}
                                        onChange={(e) => updateSnapshot((snapshot) => {
                                          const target = snapshot.slots[slot.key]?.components?.[componentIndex]?.sections?.[sectionIndex]
                                          if (target) target.columns = Number(e.target.value) || 1
                                          return snapshot
                                        })}
                                      >
                                        <option value="1">1 col</option>
                                        <option value="2">2 col</option>
                                        <option value="3">3 col</option>
                                        <option value="4">4 col</option>
                                      </select>
                                      <div className="flex gap-2">
                                        <button type="button" className="px-2 py-1 rounded border border-light-gray text-xs" onClick={() => moveSection(slot.key, componentIndex, sectionIndex, 'up')}>Up</button>
                                        <button type="button" className="px-2 py-1 rounded border border-light-gray text-xs" onClick={() => moveSection(slot.key, componentIndex, sectionIndex, 'down')}>Down</button>
                                        <button type="button" className="px-2 py-1 rounded border border-red-200 text-red-700 text-xs" onClick={() => removeSection(slot.key, componentIndex, sectionIndex)}>Remove</button>
                                      </div>
                                    </div>
                                    <div className="mt-2 flex items-center gap-2">
                                      <span className="text-[11px] text-slate">Add block preset</span>
                                      <select
                                        className="px-3 py-2 rounded border border-light-gray text-sm"
                                        defaultValue=""
                                        onChange={(e) => {
                                          if (!e.target.value) return
                                          addBlock(slot.key, componentIndex, sectionIndex, e.target.value)
                                          e.currentTarget.value = ''
                                        }}
                                      >
                                        <option value="">choose preset</option>
                                        {Object.keys(SECTION_BLOCK_PRESETS).map((presetKey) => (
                                          <option key={presetKey} value={presetKey}>{presetKey}</option>
                                        ))}
                                      </select>
                                    </div>
                                    <div className="mt-3 grid gap-2">
                                      {(section.blocks || []).map((block, blockIndex) => (
                                        <div key={`${slot.key}-${componentIndex}-${sectionIndex}-${blockIndex}`} className="rounded border border-light-gray bg-white p-2">
                                          <div className="flex items-center justify-between gap-2">
                                            <div className="text-xs font-semibold text-night">{block.type || 'block'}</div>
                                            <div className="flex gap-2">
                                              <button type="button" className="px-2 py-1 rounded border border-light-gray text-xs" onClick={() => moveBlock(slot.key, componentIndex, sectionIndex, blockIndex, 'up')}>Up</button>
                                              <button type="button" className="px-2 py-1 rounded border border-light-gray text-xs" onClick={() => moveBlock(slot.key, componentIndex, sectionIndex, blockIndex, 'down')}>Down</button>
                                              <button type="button" className="px-2 py-1 rounded border border-red-200 text-red-700 text-xs" onClick={() => removeBlock(slot.key, componentIndex, sectionIndex, blockIndex)}>Remove</button>
                                            </div>
                                          </div>
                                          <div className="mt-2 grid md:grid-cols-5 gap-2">
                                            <input className="px-3 py-2 rounded border border-light-gray text-sm" value={block.type || ''} onChange={(e) => updateBlockField(slot.key, componentIndex, sectionIndex, blockIndex, 'type', e.target.value)} placeholder="type" />
                                            <input className="px-3 py-2 rounded border border-light-gray text-sm" value={block.source || ''} onChange={(e) => updateBlockField(slot.key, componentIndex, sectionIndex, blockIndex, 'source', e.target.value)} placeholder="source" />
                                            <input className="px-3 py-2 rounded border border-light-gray text-sm" value={block.label || ''} onChange={(e) => updateBlockField(slot.key, componentIndex, sectionIndex, blockIndex, 'label', e.target.value)} placeholder="label" />
                                            <input className="px-3 py-2 rounded border border-light-gray text-sm" value={block.variant || ''} onChange={(e) => updateBlockField(slot.key, componentIndex, sectionIndex, blockIndex, 'variant', e.target.value)} placeholder="variant" />
                                            <select className="px-3 py-2 rounded border border-light-gray text-sm" value={block.wrapper || ''} onChange={(e) => updateBlockField(slot.key, componentIndex, sectionIndex, blockIndex, 'wrapper', e.target.value)}>
                                              <option value="">wrapper</option>
                                              <option value="body">body</option>
                                              <option value="media">media</option>
                                              <option value="meta">meta</option>
                                              <option value="actions">actions</option>
                                            </select>
                                          </div>
                                          <label className="mt-2 flex items-center gap-2 text-xs text-slate">
                                            <input type="checkbox" checked={block.enabled !== false} onChange={(e) => updateBlockField(slot.key, componentIndex, sectionIndex, blockIndex, 'enabled', e.target.checked)} />
                                            enabled
                                          </label>
                                          <div className="mt-3 rounded border border-dashed border-light-gray bg-snow p-2">
                                            <div className="flex items-center justify-between gap-2">
                                              <div className="text-xs font-semibold text-slate">Nested children</div>
                                              <select
                                                className="px-3 py-2 rounded border border-light-gray text-sm"
                                                defaultValue=""
                                                onChange={(e) => {
                                                  if (!e.target.value) return
                                                  addChild(slot.key, componentIndex, sectionIndex, blockIndex, e.target.value)
                                                  e.currentTarget.value = ''
                                                }}
                                              >
                                                <option value="">add child preset</option>
                                                {Object.keys(SECTION_BLOCK_PRESETS).map((presetKey) => (
                                                  <option key={presetKey} value={presetKey}>{presetKey}</option>
                                                ))}
                                              </select>
                                            </div>
                                            {(block.children || []).length ? (
                                              <div className="mt-2 grid gap-2">
                                                {(block.children || []).map((child, childIndex) => (
                                                  <div key={`${slot.key}-${componentIndex}-${sectionIndex}-${blockIndex}-${childIndex}`} className="rounded border border-light-gray bg-white p-2">
                                                    <div className="flex items-center justify-between gap-2">
                                                      <div className="text-xs font-medium text-night">{child.type || 'child'}</div>
                                                      <div className="flex gap-2">
                                                        <button type="button" className="px-2 py-1 rounded border border-light-gray text-xs" onClick={() => moveChild(slot.key, componentIndex, sectionIndex, blockIndex, childIndex, 'up')}>Up</button>
                                                        <button type="button" className="px-2 py-1 rounded border border-light-gray text-xs" onClick={() => moveChild(slot.key, componentIndex, sectionIndex, blockIndex, childIndex, 'down')}>Down</button>
                                                        <button type="button" className="px-2 py-1 rounded border border-red-200 text-red-700 text-xs" onClick={() => removeChild(slot.key, componentIndex, sectionIndex, blockIndex, childIndex)}>Remove</button>
                                                      </div>
                                                    </div>
                                                    <div className="mt-2 grid md:grid-cols-5 gap-2">
                                                      <input className="px-3 py-2 rounded border border-light-gray text-sm" value={child.type || ''} onChange={(e) => updateChildField(slot.key, componentIndex, sectionIndex, blockIndex, childIndex, 'type', e.target.value)} placeholder="type" />
                                                      <input className="px-3 py-2 rounded border border-light-gray text-sm" value={child.source || ''} onChange={(e) => updateChildField(slot.key, componentIndex, sectionIndex, blockIndex, childIndex, 'source', e.target.value)} placeholder="source" />
                                                      <input className="px-3 py-2 rounded border border-light-gray text-sm" value={child.label || ''} onChange={(e) => updateChildField(slot.key, componentIndex, sectionIndex, blockIndex, childIndex, 'label', e.target.value)} placeholder="label" />
                                                      <input className="px-3 py-2 rounded border border-light-gray text-sm" value={child.variant || ''} onChange={(e) => updateChildField(slot.key, componentIndex, sectionIndex, blockIndex, childIndex, 'variant', e.target.value)} placeholder="variant" />
                                                      <select className="px-3 py-2 rounded border border-light-gray text-sm" value={child.wrapper || ''} onChange={(e) => updateChildField(slot.key, componentIndex, sectionIndex, blockIndex, childIndex, 'wrapper', e.target.value)}>
                                                        <option value="">wrapper</option>
                                                        <option value="body">body</option>
                                                        <option value="media">media</option>
                                                        <option value="meta">meta</option>
                                                        <option value="actions">actions</option>
                                                      </select>
                                                    </div>
                                                    <label className="mt-2 flex items-center gap-2 text-xs text-slate">
                                                      <input type="checkbox" checked={child.enabled !== false} onChange={(e) => updateChildField(slot.key, componentIndex, sectionIndex, blockIndex, childIndex, 'enabled', e.target.checked)} />
                                                      enabled
                                                    </label>
                                                  </div>
                                                ))}
                                              </div>
                                            ) : (
                                              <div className="mt-2 text-xs text-slate">Пока нет nested children.</div>
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : component.type === 'schema_block' ? (
                              <div className="mt-3 rounded border border-dashed border-light-gray bg-snow p-3">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="text-xs text-slate">У `schema_block` пока нет sections.</div>
                                  <select
                                    className="px-3 py-2 rounded border border-light-gray text-sm"
                                    defaultValue=""
                                    onChange={(e) => {
                                      if (!e.target.value) return
                                      addSection(slot.key, componentIndex, e.target.value)
                                      e.currentTarget.value = ''
                                    }}
                                  >
                                    <option value="">add section preset</option>
                                    {Object.keys(SECTION_LAYOUT_PRESETS).map((presetKey) => (
                                      <option key={presetKey} value={presetKey}>{presetKey}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            ) : null}
                            {component.type === 'schema_block' ? (
                              <div className="mt-3 flex items-center gap-2">
                                <span className="text-[11px] text-slate">Add section preset</span>
                                <select
                                  className="px-3 py-2 rounded border border-light-gray text-sm"
                                  defaultValue=""
                                  onChange={(e) => {
                                    if (!e.target.value) return
                                    addSection(slot.key, componentIndex, e.target.value)
                                    e.currentTarget.value = ''
                                  }}
                                >
                                  <option value="">add section preset</option>
                                  {Object.keys(SECTION_LAYOUT_PRESETS).map((presetKey) => (
                                    <option key={presetKey} value={presetKey}>{presetKey}</option>
                                  ))}
                                </select>
                              </div>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                    )
                  })}
                </div>
                <div className="xl:sticky xl:top-3 self-start">
                  <div className="rounded-lg border border-light-gray bg-snow p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-slate">Live runtime preview</div>
                        <div className="mt-1 text-[11px] text-slate">
                          Preview обновляется прямо от текущего snapshot и показывает почти финальный runtime зоны.
                        </div>
                      </div>
                      {livePreviewSlotKey ? (
                        <div className="rounded-full bg-white px-2 py-1 text-[11px] text-slate">
                          Фокус: {activeSnapshot?.slots?.[livePreviewSlotKey]?.label || livePreviewSlotKey}
                        </div>
                      ) : null}
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate">Whole-page preview. Клик по зоне — фокус в authoring.</span>
                      {activeSnapshot.slotOrder.length > 1 ? (
                        <div className="flex flex-wrap gap-1">
                          {activeSnapshot.slotOrder.map((slotKey) => (
                            <button
                              key={`preview-jump-${slotKey}`}
                              type="button"
                              onClick={() => {
                                setPreviewSlotKey(slotKey)
                                const el = document.querySelector(`[data-preview-slot="${slotKey}"]`)
                                el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                              }}
                              className={`rounded-full px-2 py-1 text-[11px] transition ${
                                livePreviewSlotKey === slotKey
                                  ? 'bg-pine text-white'
                                  : 'border border-light-gray bg-white text-slate hover:border-pine/50'
                              }`}
                            >
                              {activeSnapshot.slots[slotKey]?.label || slotKey}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <div className="mt-3 max-h-[70vh] overflow-y-auto rounded-xl border border-light-gray bg-white">
                      <div className="grid gap-0">
                        <div className="sticky top-0 z-10 border-b border-light-gray bg-snow px-3 py-2">
                          <div className="text-xs font-semibold text-night">{activeSnapshot.title || activeSnapshot.key}</div>
                          <div className="text-[11px] text-slate">Whole-page data-aware preview</div>
                        </div>
                        {activeSnapshot.slotOrder.map((slotKey) => {
                          const slot = activeSnapshot.slots[slotKey]
                          if (!slot) return null
                          const isFocused = livePreviewSlotKey === slotKey
                          return (
                            <div
                              key={`whole-slot-${slotKey}`}
                              data-preview-slot={slotKey}
                              role="button"
                              tabIndex={0}
                              onClick={() => setPreviewSlotKey(slotKey)}
                              onKeyDown={(e) => e.key === 'Enter' && setPreviewSlotKey(slotKey)}
                              className={`cursor-pointer border-b border-light-gray p-3 transition last:border-b-0 ${
                                isFocused ? 'ring-2 ring-pine ring-inset bg-pine/5' : 'hover:bg-snow'
                              } ${slot.emphasis === 'strong' ? 'bg-pine/5' : slot.emphasis === 'muted' ? 'bg-light-gray/50' : ''}`}
                            >
                              <div className="flex items-center justify-between gap-2 border-b border-light-gray pb-2 mb-2">
                                <div>
                                  <div className="text-sm font-semibold text-night">{slot.label || slot.key}</div>
                                  <div className="text-[11px] uppercase tracking-wide text-slate">
                                    {slot.layout || 'default'} / {slot.container || 'boxed'}
                                  </div>
                                </div>
                                <div className="text-[11px] text-slate">{(slot.components || []).length} components</div>
                              </div>
                              {(slot.components || []).length ? (
                                <div className="grid gap-3">
                                  {(slot.components || []).map((component, componentIndex) => {
                                    const previewKey = `${slot.key}:${componentIndex}`
                                    const previewState = componentPreviewStates[previewKey] || {
                                      status: 'idle',
                                      items: [],
                                    }
                                    return (
                                      <div key={`preview-wrap-${previewKey}`} className="grid gap-2">
                                        <div className="flex items-center justify-between gap-2">
                                          <div className="text-xs font-semibold text-night">
                                            {component.title || component.blockType || component.entityType || component.type}
                                          </div>
                                          <div
                                            className={`rounded-full px-2 py-1 text-[11px] ${
                                              previewState.status === 'resolved'
                                                ? 'bg-green-100 text-green-700'
                                                : previewState.status === 'loading'
                                                  ? 'bg-blue-100 text-blue-700'
                                                  : previewState.status === 'error'
                                                    ? 'bg-red-100 text-red-700'
                                                    : 'bg-amber-100 text-amber-700'
                                            }`}
                                          >
                                            {previewState.status === 'resolved'
                                              ? 'live data'
                                              : previewState.status === 'loading'
                                                ? 'loading'
                                                : previewState.status === 'error'
                                                  ? 'fallback after error'
                                                  : 'fallback preview'}
                                          </div>
                                        </div>
                                        {previewState.error ? (
                                          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                                            {previewState.error}
                                          </div>
                                        ) : null}
                                        {renderComponentRuntimePreviewWithState(component, componentIndex, previewState)}
                                      </div>
                                    )
                                  })}
                                </div>
                              ) : (
                                <div className="rounded-xl border border-dashed border-light-gray bg-snow p-4 text-xs text-slate">
                                  Slot пустой. Добавьте components или sections.
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <div className="rounded-lg border border-light-gray bg-light-gray/40 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="text-[11px] text-slate">
                {activeMode === 'publish'
                  ? 'Этот шаг публикует canonical snapshot обратно в native InstantCMS schema. После этого template_slot и backend будут видеть тот же slot-config.'
                  : 'Этот шаг импортирует native InstantCMS schema в builder page и сохраняет schema metadata для последующего publish back.'}
              </div>
              <button
                type="button"
                onClick={() => void (activeMode === 'publish' ? handleSave() : handleImport())}
                disabled={
                  activeMode === 'publish'
                    ? loading || saving || !summary || summary.exported.length === 0
                    : loading || importing || !activeSnapshot
                }
                className={`px-4 py-2 rounded-lg text-white transition ${
                  (activeMode === 'publish'
                    ? loading || saving || !summary || summary.exported.length === 0
                    : loading || importing || !activeSnapshot)
                    ? 'bg-slate/40 cursor-not-allowed'
                    : 'bg-pine hover:bg-pine/90'
                }`}
              >
                {activeMode === 'publish'
                  ? saving
                    ? 'Публикую…'
                    : 'Publish to InstantCMS'
                  : importing
                    ? 'Импортирую…'
                    : 'Import from InstantCMS'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
