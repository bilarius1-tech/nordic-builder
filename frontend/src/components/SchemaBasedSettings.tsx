import React from 'react'
import { BlockSchema } from '@/types'
import { SchemaFieldRenderer } from './SchemaFields'
import NbIcon from '@components/UI/NbIcon'

type SchemaSectionKey = 'background' | 'content' | 'media' | 'links' | 'other'
type SchemaPanelTab = 'content' | 'layout'

interface SchemaBasedSettingsProps {
  schema: BlockSchema
  data: Record<string, any>
  onChange: (updates: Record<string, any>) => void
  title?: string
  persistKey?: string
  panelTab?: 'content' | 'layout'
  includeRelatedFromOtherTabInSameGroup?: boolean

  // External focus (e.g. from canvas action buttons)
  focusSection?: SchemaSectionKey
  focusNonce?: number
}

/**
 * Автоматическая генерация формы настроек из schema блока
 * Это КЛЮЧЕВОЙ компонент schema-driven архитектуры
 * 
 * Вместо ручного создания форм в каждом блоке,
 * просто передаём schema и data - форма генерируется автоматически!
 */
export const SchemaBasedSettings: React.FC<SchemaBasedSettingsProps> = ({
  schema,
  data,
  onChange,
  title = 'Настройки контента',
  persistKey,
  panelTab = 'content',
  includeRelatedFromOtherTabInSameGroup = false,
  focusSection,
  focusNonce,
}) => {
  type SectionKey = SchemaSectionKey
  type PanelTab = SchemaPanelTab
  type GroupKey = string

  type GroupInfo = {
    key: GroupKey
    title: string
  }

  const SECTION_ORDER: Record<SectionKey, number> = {
    background: 0,
    content: 1,
    media: 2,
    links: 3,
    other: 4,
  }

  // UI ordering can differ from the schema contract.
  // Note: Layout tab is meant for geometry/presets only; most sections live on Content.
  const sectionUiOrder = (section: SectionKey, tab: PanelTab): number => {
    if (tab === 'layout') {
      switch (section) {
        // Layout tab is intentionally sparse; keep a stable order.
        case 'background':
          return 0
        case 'content':
          return 1
        case 'media':
          return 2
        case 'links':
          return 3
        case 'other':
          return 4
        default:
          return 100
      }
    }

    // Content tab follows SIDEBAR_STANDARD_SPEC ordering.
    switch (section) {
      case 'background':
        return 0
      case 'content':
        return 1
      case 'media':
        return 2
      case 'links':
        return 3
      case 'other':
        return 4
      default:
        return 100
    }
  }

  const handleFieldChange = (fieldKey: string, value: any) => {
    onChange({ ...data, [fieldKey]: value })
  }

  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>({})
  const [showAdvancedByGroup, setShowAdvancedByGroup] = React.useState<Record<string, boolean>>({})

  const storageKey = persistKey ? `nb.schemaSettings.openGroups:${persistKey}:${panelTab}` : null
  const advancedStorageKey = persistKey ? `nb.schemaSettings.showAdvanced:${persistKey}:${panelTab}` : null
  const hydratedKeyRef = React.useRef<string | null>(null)
  const hydratedAdvancedKeyRef = React.useRef<string | null>(null)

  const fieldContainerRefs = React.useRef<Record<string, HTMLDivElement | null>>({})

  const scrollToField = (fieldKey: string) => {
    const el = fieldContainerRefs.current[fieldKey]
    if (!el) return
    // Даём UI обновиться (особенно если секция только что раскрылась)
    requestAnimationFrame(() => {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    })
  }

  const SECTION_META: Record<SectionKey, { title: string; icon: string }> = {
    background: { title: 'Фон секции', icon: 'fa-fill-drip' },
    content: { title: 'Контент', icon: 'fa-align-left' },
    media: { title: 'Медиа', icon: 'fa-image' },
    links: { title: 'Ссылки', icon: 'fa-link' },
    other: { title: 'Прочее', icon: 'fa-sliders' },
  }

  const normalizeGroup = (raw: unknown, section: SectionKey): GroupInfo => {
    const rawTrimmed = String(raw ?? '').trim()
    if (!rawTrimmed) {
      return { key: `section:${section}`, title: SECTION_META[section]?.title ?? 'Настройки' }
    }

    const s = rawTrimmed.toLowerCase()

    // Common canonical groups
    if (/(^|\b)(block|блок|общие|general)(\b|$)/.test(s)) return { key: 'block', title: 'Блок' }
    if (/seo|сео/.test(s)) return { key: 'seo', title: 'SEO' }
    if (/css|стил|styles?/.test(s)) return { key: 'css', title: 'CSS' }
    if (/аналит|analytics|метрик/.test(s)) return { key: 'analytics', title: 'Аналитика' }

    // Headings
    if (s === 'heading' || s === 'title') return { key: 'heading', title: 'Заголовок' }
    if (s === 'subheading' || s === 'subtitle') return { key: 'subheading', title: 'Подзаголовок' }
    if (/подзаголов/.test(s)) return { key: 'subheading', title: 'Подзаголовок' }
    if (/заголов/.test(s)) return { key: 'heading', title: 'Заголовок' }

    // Buttons / CTAs
    if (/(кнопк|button|cta).*(#?1|\b1\b|one|first)/.test(s)) return { key: 'button-1', title: 'Кнопка #1' }
    if (/(кнопк|button|cta).*(#?2|\b2\b|two|second)/.test(s)) return { key: 'button-2', title: 'Кнопка #2' }
    if (/(кнопк|button|cta)/.test(s)) return { key: 'button', title: 'Кнопка' }

    // Section-ish buckets that often end up in field.group
    if (/(\bbg\b|background|фон|заливк|подложк|градиент)/.test(s)) return { key: 'background', title: 'Фон' }
    if (/(контент|текст|content|text|copy)/.test(s)) return { key: 'content', title: 'Контент' }
    if (/(медиа|media|image|images|img|икон|фото|картин|изображ)/.test(s)) return { key: 'media', title: 'Медиа' }
    if (/(ссылк|links?|link|href|url)/.test(s)) return { key: 'links', title: 'Ссылки' }
    if (/(прочее|other|misc|другое)/.test(s)) return { key: 'other', title: 'Прочее' }

    // Unknown: keep as-is, but make the key stable.
    const stable = s.replace(/\s+/g, ' ').slice(0, 80)
    return { key: `custom:${stable}`, title: rawTrimmed }
  }

  const isLegacyTypographyDesktopMobileGroup = (field: any): boolean => {
    if (!field || typeof field !== 'object') return false
    if (field.type !== 'group') return false
    const fields = (field as any).fields
    if (!fields || typeof fields !== 'object') return false

    // Legacy desktop/mobile typography preset for title/subtitle.
    // We hide it in the sidebar because the new settings system uses on-canvas overrides.
    return (
      Object.prototype.hasOwnProperty.call(fields, 'titleDesktopPx') ||
      Object.prototype.hasOwnProperty.call(fields, 'titleMobilePx') ||
      Object.prototype.hasOwnProperty.call(fields, 'subtitleDesktopPx') ||
      Object.prototype.hasOwnProperty.call(fields, 'subtitleMobilePx')
    )
  }

  const normalizeSection = (raw?: string | null): SectionKey | null => {
    if (!raw) return null
    const s = String(raw).trim().toLowerCase()
    if (!s) return null

    if (s === 'background' || s === 'bg' || s === 'фон' || s === 'заливка') return 'background'
    if (s === 'content' || s === 'контент' || s === 'текст') return 'content'
    if (
      s === 'media' ||
      s === 'image' ||
      s === 'images' ||
      s === 'img' ||
      s === 'photo' ||
      s === 'photos' ||
      s === 'фото' ||
      s === 'картинки' ||
      s === 'картинка' ||
      s === 'изображение' ||
      s === 'изображения'
    ) {
      return 'media'
    }
    if (s === 'links' || s === 'link' || s === 'ссылки' || s === 'ссылка') return 'links'
    if (s === 'other' || s === 'misc' || s === 'прочее') return 'other'

    // Any unknown/legacy section key should not affect UI order.
    // Canonical UI supports only these buckets; everything else falls back to "other".
    return 'other'
  }

  const inferSection = (fieldKey: string, field: any): SectionKey => {
    const hay = `${String(fieldKey ?? '')} ${String(field?.label ?? '')}`.toLowerCase()

    // Links first: link-type fields should always be in "Ссылки".
    if (field?.type === 'link' || /(\blink\b|href|url|target|ссылк|phone|email|телефон|почт)/.test(hay)) {
      return 'links'
    }

    // Respect explicit section (important for background media like sectionBgImage/sectionBgVideoPoster).
    const explicit = normalizeSection(field?.section)
    if (explicit) return explicit

    // Media (only when no explicit section was provided)
    if (field?.type === 'image' || field?.type === 'file' || field?.type === 'icon') {
      return 'media'
    }

    // Background
    if (/(\bbg\b|background|фон|подложк|заливк|градиент)/.test(hay)) {
      return 'background'
    }

    // Content
    if (
      /(title|heading|subtitle|caption|lead|body|text|content|descr|description|контент|текст|заголов|описан|подпис)/.test(hay) ||
      field?.type === 'textarea' ||
      field?.type === 'text'
    ) {
      return 'content'
    }

    return 'other'
  }

  const inferTab = (field: any): PanelTab => {
    const explicit = field?.tab
    if (explicit === 'content' || explicit === 'layout') return explicit

    // Default mapping (UX contract): everything is Content unless explicitly marked as Layout.
    // Layout tab should contain only geometry/presets.
    return 'content'
  }

  const inferGroup = (section: SectionKey, field: any): GroupInfo => {
    return normalizeGroup(field?.group, section)
  }

  const groupOrderHint = (groupKey: GroupKey, groupTitle: string): number => {
    switch (groupKey) {
      case 'block':
        return 0
      case 'background':
        return 10
      case 'heading':
        return 20
      case 'subheading':
        return 30
      case 'content':
        return 40
      case 'media':
        return 45
      case 'button-1':
        return 50
      case 'button':
        return 55
      case 'button-2':
        return 60
      case 'links':
        return 70
      case 'seo':
        return 80
      case 'css':
        return 90
      case 'analytics':
        return 100
      case 'other':
        return 110
      default: {
        const t = groupTitle.toLowerCase()
        if (t === 'блок') return 0
        if (t === 'фон') return 10
        if (t === 'заголовок') return 20
        if (t === 'подзаголовок') return 30
        if (t === 'контент') return 40
        if (t === 'медиа') return 45
        if (t.includes('кнопка') && t.includes('#1')) return 50
        if (t.includes('кнопка') && t.includes('#2')) return 60
        if (t === 'ссылки') return 70
        if (t === 'seo') return 80
        if (t === 'css') return 90
        if (t.includes('аналит')) return 100
        if (t === 'прочее') return 110
        return 1000
      }
    }
  }

  const allVisibleFields = Object.entries(schema)
    .map(([fieldKey, field]) => ({ fieldKey, field }))
    .filter(({ field }) => {
      if (field.showIf && !field.showIf(data)) return false
      return true
    })
    .filter(({ fieldKey, field }) => {
      if (isLegacyTypographyDesktopMobileGroup(field)) return false
      // Hide legacy/unused section background token control.
      if (fieldKey === 'backgroundToken' || String((field as any)?.label || '').includes('Фон секции (токен)')) return false
      return true
    })
    .map(({ fieldKey, field }) => {
      const section = inferSection(fieldKey, field)
      const tab = inferTab(field)
      const group = inferGroup(section, field)
      const order = typeof field?.order === 'number' && Number.isFinite(field.order) ? field.order : 1000
      const groupOrder = typeof field?.groupOrder === 'number' && Number.isFinite(field.groupOrder)
        ? field.groupOrder
        : groupOrderHint(group.key, group.title)
      const advanced = field?.advanced === true
      return { fieldKey, field, section, tab, groupKey: group.key, groupTitle: group.title, order, groupOrder, advanced }
    })

  const primaryFields = allVisibleFields.filter((x) => x.tab === panelTab)
  const primaryGroupKeys = new Set(primaryFields.map((x) => x.groupKey))

  const fields = includeRelatedFromOtherTabInSameGroup
    ? allVisibleFields.filter((x) => x.tab === panelTab || primaryGroupKeys.has(x.groupKey))
    : primaryFields

  const groupedByGroup = fields.reduce<Record<GroupKey, { groupTitle: string; items: Array<typeof fields[number]> }>>((acc, item) => {
    if (!acc[item.groupKey]) acc[item.groupKey] = { groupTitle: item.groupTitle, items: [] }
    acc[item.groupKey].items.push(item)
    return acc
  }, {})

  const orderedGroups = Object.entries(groupedByGroup)
    .map(([groupKey, entry]) => {
      const { groupTitle, items } = entry
      // Pick the lowest groupOrder among items (if provided)
      const groupOrder = items.reduce((min, it) => Math.min(min, it.groupOrder), Number.POSITIVE_INFINITY)
      const sectionOrder = items.reduce((min, it) => Math.min(min, SECTION_ORDER[it.section]), Number.POSITIVE_INFINITY)
      const sectionUi = items.reduce((min, it) => Math.min(min, sectionUiOrder(it.section, panelTab)), Number.POSITIVE_INFINITY)
      return {
        groupKey,
        groupTitle,
        items,
        sectionOrder: Number.isFinite(sectionOrder) ? sectionOrder : SECTION_ORDER.other,
        sectionUiOrder: Number.isFinite(sectionUi) ? sectionUi : sectionUiOrder('other', panelTab),
        groupOrder: Number.isFinite(groupOrder) ? groupOrder : groupOrderHint(groupKey, groupTitle),
      }
    })
    .sort((a, b) =>
      (a.sectionUiOrder - b.sectionUiOrder) ||
      (a.groupOrder - b.groupOrder) ||
      a.groupTitle.localeCompare(b.groupTitle, 'ru')
    )

  orderedGroups.forEach((g) => {
    g.items.sort((a, b) =>
      (a.order - b.order) ||
      String(a.field?.label ?? '').localeCompare(String(b.field?.label ?? ''), 'ru') ||
      a.fieldKey.localeCompare(b.fieldKey, 'ru')
    )
  })

  const pickDefaultOpenGroup = React.useCallback((): string => {
    // UX: all groups should be collapsed by default.
    return ''
  }, [orderedGroups, panelTab])

  const shallowEqualOpen = (a: Record<string, boolean>, b: Record<string, boolean>) => {
    const aKeys = Object.keys(a)
    const bKeys = Object.keys(b)
    if (aKeys.length !== bKeys.length) return false
    for (const k of aKeys) {
      if (a[k] !== b[k]) return false
    }
    return true
  }

  // Hydrate from localStorage (per persistKey) or pick a smart default.
  React.useEffect(() => {
    const key = storageKey ?? '__nopersist__'
    if (hydratedKeyRef.current === key) return
    hydratedKeyRef.current = key

    if (storageKey) {
      try {
        const raw = localStorage.getItem(storageKey)
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, boolean>
          if (parsed && typeof parsed === 'object') {
            const next: Record<string, boolean> = {}
            for (const g of orderedGroups) next[g.groupKey] = !!parsed[g.groupKey] || !!parsed[g.groupTitle]

            setOpenGroups(next)
            return
          }
        }
      } catch {
        // ignore
      }
    }

    const next: Record<string, boolean> = {}
    for (const g of orderedGroups) next[g.groupKey] = false
    setOpenGroups(next)
  }, [storageKey, pickDefaultOpenGroup, orderedGroups, panelTab])

  // Hydrate advanced visibility per group.
  React.useEffect(() => {
    const key = advancedStorageKey ?? '__nopersist__'
    if (hydratedAdvancedKeyRef.current === key) return
    hydratedAdvancedKeyRef.current = key

    const next: Record<string, boolean> = {}
    for (const g of orderedGroups) next[g.groupKey] = false

    if (advancedStorageKey) {
      try {
        const raw = localStorage.getItem(advancedStorageKey)
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, boolean>
          if (parsed && typeof parsed === 'object') {
            for (const g of orderedGroups) next[g.groupKey] = !!parsed[g.groupKey] || !!parsed[g.groupTitle]
          }
        }
      } catch {
        // ignore
      }
    }

    setShowAdvancedByGroup(next)
  }, [advancedStorageKey, orderedGroups])

  React.useEffect(() => {
    setOpenGroups((prev) => {
      const next: Record<string, boolean> = {}
      for (const g of orderedGroups) next[g.groupKey] = !!prev[g.groupKey]
      return shallowEqualOpen(prev, next) ? prev : next
    })
  }, [orderedGroups, pickDefaultOpenGroup, panelTab])

  React.useEffect(() => {
    setShowAdvancedByGroup((prev) => {
      const next: Record<string, boolean> = {}
      for (const g of orderedGroups) next[g.groupKey] = !!prev[g.groupKey]
      return shallowEqualOpen(prev, next) ? prev : next
    })
  }, [orderedGroups])

  // Persist open state
  React.useEffect(() => {
    if (!storageKey) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(openGroups))
    } catch {
      // ignore
    }
  }, [storageKey, openGroups])

  // Persist advanced state
  React.useEffect(() => {
    if (!advancedStorageKey) return
    try {
      localStorage.setItem(advancedStorageKey, JSON.stringify(showAdvancedByGroup))
    } catch {
      // ignore
    }
  }, [advancedStorageKey, showAdvancedByGroup])

  // External focus: open the first group of a section and scroll to its first field.
  React.useEffect(() => {
    if (!focusSection) return
    if (!focusNonce) return

    let targetGroupKey: string | null = null
    let targetFieldKey: string | null = null

    // Prefer the default group title for the section (e.g. "Фон секции").
    const preferredGroupKey = `section:${focusSection}`
    const preferredGroup = orderedGroups.find((g) => g.groupKey === preferredGroupKey)
    if (preferredGroup) {
      const item = preferredGroup.items.find((it) => it.section === focusSection && it.tab === panelTab) || preferredGroup.items.find((it) => it.section === focusSection)
      if (item) {
        targetGroupKey = preferredGroup.groupKey
        targetFieldKey = item.fieldKey
      }
    }

    if (!targetGroupKey || !targetFieldKey) {
      for (const g of orderedGroups) {
        const item = g.items.find((it) => it.section === focusSection && it.tab === panelTab)
        if (item) {
          targetGroupKey = g.groupKey
          targetFieldKey = item.fieldKey
          break
        }
      }
    }

    // Fallback: allow cross-tab focus if requested group contains the section.
    if (!targetGroupKey || !targetFieldKey) {
      for (const g of orderedGroups) {
        const item = g.items.find((it) => it.section === focusSection)
        if (item) {
          targetGroupKey = g.groupKey
          targetFieldKey = item.fieldKey
          break
        }
      }
    }

    if (!targetGroupKey || !targetFieldKey) return

    setOpenGroups((prev) => (prev[targetGroupKey as string] ? prev : { ...prev, [targetGroupKey as string]: true }))

    // Give <details open> a moment to expand.
    const timer = window.setTimeout(() => {
      scrollToField(targetFieldKey as string)
    }, 60)

    return () => {
      try {
        window.clearTimeout(timer)
      } catch {
        // ignore
      }
    }
  }, [focusSection, focusNonce, orderedGroups, panelTab])

  if (fields.length === 0) {
    return (
      <div className="text-[10px] text-gray-500">
        Нет настраиваемых полей
      </div>
    )
  }

  const hasAnyOpen = orderedGroups.some((g) => !!openGroups[g.groupKey])
  const expandAll = () => {
    const next: Record<string, boolean> = {}
    for (const g of orderedGroups) next[g.groupKey] = true
    setOpenGroups(next)
  }

  const collapseAll = () => {
    const next: Record<string, boolean> = {}
    for (const g of orderedGroups) next[g.groupKey] = false
    setOpenGroups(next)
  }

  return (
    <div className="text-[10px] space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-semibold text-slate tracking-wide">
          {title}
        </h3>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (hasAnyOpen ? collapseAll() : expandAll())}
            className="nb-sidebar-btn nb-sidebar-btn--sm"
            title={hasAnyOpen ? 'Свернуть все секции' : 'Развернуть все секции'}
          >
            {hasAnyOpen ? 'Свернуть всё' : 'Развернуть всё'}
          </button>
        </div>
      </div>

      {orderedGroups.map(({ groupKey, groupTitle, items }) => {
        if (!items.length) return null
        const isOpen = !!openGroups[groupKey]

        const hasAdvancedFields = items.some((x) => x.advanced)
        const hasNonAdvancedFields = items.some((x) => !x.advanced)
        const canToggleAdvanced = hasAdvancedFields && hasNonAdvancedFields
        const showAdvanced = !!showAdvancedByGroup[groupKey]

        const visibleItems = canToggleAdvanced
          ? items.filter((x) => !x.advanced || showAdvanced)
          : items

        return (
          <details
            key={groupKey}
            className="group nb-sidebar-group"
            open={isOpen}
            onToggle={(e) => {
              const next = (e.currentTarget as HTMLDetailsElement).open
              setOpenGroups((prev) => ({ ...prev, [groupKey]: next }))
            }}
          >
            <summary className="nb-sidebar-group-summary">
              <div className="flex items-center gap-2">
                <div className="text-[10px] font-semibold text-night uppercase tracking-wide">
                  {groupTitle}
                </div>
                <div className="text-[10px] text-slate">({items.length})</div>
              </div>

              <NbIcon icon="fa-chevron-down" className="w-3 h-3 text-slate/70 transition-transform group-open:rotate-180" />
            </summary>

            <div className="px-3 pb-3 pt-1">
              {canToggleAdvanced && (
                <div className="mb-2 flex items-center justify-end">
                  <button
                    type="button"
                    className="nb-sidebar-btn nb-sidebar-btn--sm"
                    onClick={() => {
                      setShowAdvancedByGroup((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }))
                    }}
                  >
                    {showAdvanced ? 'Скрыть дополнительные' : 'Показать дополнительные'}
                  </button>
                </div>
              )}

              <div className="divide-y divide-light-gray/70">
                {visibleItems.map(({ fieldKey, field, tab }) => {
                  const isDisabled = field.disabledIf ? field.disabledIf(data) : false
                  const isCrossTab = tab !== panelTab
                  return (
                    <div
                      key={fieldKey}
                      ref={(el) => {
                        fieldContainerRefs.current[fieldKey] = el
                      }}
                      className="py-2"
                      onFocusCapture={() => {
                        setOpenGroups((prev) => (prev[groupKey] ? prev : { ...prev, [groupKey]: true }))
                        scrollToField(fieldKey)
                      }}
                    >
                      {isCrossTab && (
                        <div className="mb-1 text-[10px] font-semibold tracking-wide uppercase text-slate/70">
                          {tab === 'layout' ? 'Дизайн' : 'Контент'}
                        </div>
                      )}
                      <SchemaFieldRenderer
                        fieldKey={fieldKey}
                        field={field}
                        value={data[fieldKey]}
                        onChange={(value) => handleFieldChange(fieldKey, value)}
                        disabled={isDisabled}
                        rootData={data}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          </details>
        )
      })}
    </div>
  )
}
