import { useEffect, useMemo, useRef, useState } from 'react'
import { SchemaFieldRenderer } from '@/components/SchemaFields'
import { blockOverridesRegistry } from '@/overrides/blockOverridesRegistry'
import type { SchemaField } from '@/types'
import { useEditorStore } from '@store/editorStore'
import NbIcon from '@components/UI/NbIcon'
import { coerceLinkValue, normalizeLink } from '@/utils/linkContract'

interface ElementOverridesPanelProps {
  blockId: string
  blockType: string
  data: Record<string, any>
  updateBlock: (blockId: string, updates: Record<string, any>) => void
}

function isEmptyValue(field: SchemaField, value: unknown) {
  if (value === undefined || value === null) return true
  if (field.type === 'link') {
    const n = normalizeLink(value)
    return !n?.href
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return true
    if (value === 0 && typeof field.min === 'number' && field.min > 0) return true
    return false
  }
  const str = String(value).trim()
  return !str
}

function cleanOverrides(fields: Record<string, SchemaField>, values: Record<string, any>) {
  const next: Record<string, any> = {}
  Object.entries(values).forEach(([key, value]) => {
    const field = fields[key]
    if (field?.type === 'link') {
      // UX: keep selected kind even if href is empty while user is typing/picking.
      const coerced = coerceLinkValue(value)
      if (coerced.kind === 'none') return
      next[key] = value
      return
    }
    if (field && isEmptyValue(field, value)) return
    if (value === undefined || value === null || String(value).trim() === '') return
    next[key] = value
  })
  return next
}

export default function ElementOverridesPanel({ blockId, blockType, data, updateBlock }: ElementOverridesPanelProps) {
  const registry = blockOverridesRegistry[blockType]
  const [activeElement, setActiveElement] = useState<string>('')
  const [query, setQuery] = useState('')
  const [activeTag, setActiveTag] = useState<string>('')
  const [showKeys, setShowKeys] = useState(false)
  const elementHeaderRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const selectedOverrideElement = useEditorStore((s) => s.selectedOverrideElement)
  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const clearOverrideElement = useEditorStore((s) => s.clearOverrideElement)

  const elements = useMemo(() => {
    if (!registry) return {}
    if (registry.normalize) return registry.normalize(data?.overrides)
    const raw = data?.overrides && typeof data.overrides === 'object' ? data.overrides : {}
    const fromElements = (raw as any).elements
    return fromElements && typeof fromElements === 'object' ? fromElements : {}
  }, [registry, data])

  const order = registry?.order?.length ? registry.order : registry ? Object.keys(registry.elements) : []
  const selectedKey = selectedOverrideElement && selectedOverrideElement.blockId === blockId
    ? selectedOverrideElement.elementKey
    : ''
  const expandedKey = selectedKey || (activeElement && registry?.elements[activeElement] ? activeElement : '')
  const elementKey = expandedKey && registry?.elements[expandedKey] ? expandedKey : ''

  if (!registry) return null

  const elementDef = elementKey ? registry.elements[elementKey] : null
  const currentOverrides = elementKey ? (elements[elementKey] || {}) : {}
  const hasOverrides = elementKey ? Object.keys(currentOverrides).length > 0 : false

  useEffect(() => {
    if (selectedKey && selectedKey !== activeElement) {
      setActiveElement(selectedKey)
    }
  }, [selectedKey, activeElement])

  // Если выбор пришёл с холста — раскрываем нужный элемент и сбрасываем фильтры,
  // чтобы выбранный пункт точно был виден.
  useEffect(() => {
    if (!selectedKey) return
    setQuery('')
    setActiveTag('')
  }, [selectedKey])

  // Автопрокрутка внутри панели к выбранному элементу.
  useEffect(() => {
    if (!elementKey) return
    const node = elementHeaderRefs.current[elementKey]
    if (!node) return

    const timer = window.setTimeout(() => {
      try {
        node.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      } catch {
        // ignore
      }
    }, 0)

    return () => {
      try {
        window.clearTimeout(timer)
      } catch {
        // ignore
      }
    }
  }, [elementKey])

  const allTags = useMemo(() => {
    if (!registry) return []
    const tagSet = new Set<string>()
    Object.values(registry.elements).forEach((el) => {
      (el.tags || []).forEach((tag) => tagSet.add(tag))
    })
    return Array.from(tagSet)
  }, [registry])

  const groups = useMemo(() => {
    if (!registry) return [] as Array<{ title: string; items: string[] }>
    const byGroup = new Map<string, string[]>()
    order.forEach((key) => {
      const el = registry.elements[key]
      if (!el) return
      const title = el.group || 'Другое'
      if (!byGroup.has(title)) byGroup.set(title, [])
      byGroup.get(title)?.push(key)
    })

    return Array.from(byGroup.entries()).map(([title, items]) => ({ title, items }))
  }, [registry, order])

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase()
    return groups
      .map((group) => {
        const items = group.items.filter((key) => {
          const el = registry?.elements[key]
          if (!el) return false
          const matchesQuery = !q || `${el.label} ${key}`.toLowerCase().includes(q)
          const matchesTag = !activeTag || (el.tags || []).includes(activeTag)
          return matchesQuery && matchesTag
        })
        return { ...group, items }
      })
      .filter((group) => group.items.length > 0)
  }, [groups, registry, query, activeTag])

  const updateOverrides = (nextCurrent: Record<string, any>) => {
    if (!elementKey || !elementDef) return
    const cleaned = cleanOverrides(elementDef.fields, nextCurrent)
    const nextElements = { ...elements }

    if (Object.keys(cleaned).length === 0) {
      delete nextElements[elementKey]
    } else {
      nextElements[elementKey] = cleaned
    }

    updateBlock(blockId, {
      overrides: {
        elements: nextElements,
      },
    })
  }

  const handleReset = () => {
    if (!elementKey) return
    if (!hasOverrides) return
    const nextElements = { ...elements }
    delete nextElements[elementKey]
    updateBlock(blockId, {
      overrides: {
        elements: nextElements,
      },
    })
  }

  return (
    <div className="rounded-xl border border-light-gray bg-light-gray/20 p-3 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[11px] font-semibold text-slate tracking-wide">ПЕРЕОПРЕДЕЛЕНИЯ</div>
          <div className="text-xs text-slate mt-1">Пустое значение = наследовать глобальные токены.</div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={!hasOverrides}
          className={`h-9 px-3 inline-flex items-center gap-2 rounded-lg border text-xs transition ${
            hasOverrides
              ? 'border-light-gray bg-white text-slate hover:text-red-600 hover:bg-light-gray/40'
              : 'border-light-gray/50 bg-white/60 text-slate/50 cursor-not-allowed'
          }`}
        >
          <NbIcon icon="undo" size={16} />
          Сбросить
        </button>
      </div>

      {!selectedKey ? (
        <div className="rounded-lg border border-dashed border-light-gray bg-white p-3 text-xs text-slate">
          Выберите элемент прямо в блоке, чтобы сразу открыть его настройки. Или выберите в списке ниже.
        </div>
      ) : null}

      <div className="space-y-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full px-3 py-2 border border-light-gray rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine/40"
          placeholder="Найти элемент"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTag('')}
            className={`px-3 py-1 rounded-full text-xs border transition ${
              !activeTag ? 'border-pine bg-pine/10 text-pine' : 'border-light-gray text-slate hover:bg-light-gray/40'
            }`}
          >
            Все
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(tag)}
              className={`px-3 py-1 rounded-full text-xs border transition ${
                activeTag === tag ? 'border-pine bg-pine/10 text-pine' : 'border-light-gray text-slate hover:bg-light-gray/40'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {filteredGroups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-light-gray bg-white p-4 text-xs text-slate">
          Элементы не найдены. Попробуйте другой запрос или очистите фильтры.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredGroups.map((group) => (
            <div key={group.title} className="rounded-lg border border-light-gray bg-white">
              <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 bg-light-gray/30">
                {group.title}
              </div>
              <div className="divide-y divide-light-gray">
                {group.items.map((key) => {
                  const el = registry.elements[key]
                  const elOverrides = elements[key] || {}
                  const isActive = key === elementKey
                  const hasLocal = Object.keys(elOverrides).length > 0
                  const preview = el.preview ? el.preview(elOverrides) : ''

                  return (
                    <div key={key} className={isActive ? 'bg-pine/5' : undefined}>
                      <button
                        ref={(node) => {
                          elementHeaderRefs.current[key] = node
                        }}
                        type="button"
                        aria-current={isActive ? 'true' : undefined}
                        onClick={() => {
                          if (key === elementKey) {
                            setActiveElement('')
                            clearOverrideElement()
                            return
                          }

                          setActiveElement(key)
                          setOverrideElement(blockId, key)
                        }}
                        className={`relative w-full text-left px-3 py-2 transition ${
                          isActive ? 'bg-pine/10' : 'hover:bg-light-gray/30'
                        }`}
                      >
                        {isActive ? <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-pine" /> : null}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div
                              className={`h-6 w-6 flex items-center justify-center rounded-md ${
                                isActive ? 'bg-pine/10 text-pine' : 'bg-light-gray/40 text-slate'
                              }`}
                            >
                              <NbIcon icon={`fas ${el.icon || 'fa-circle'}`} size={14} />
                            </div>
                            <div>
                              <div className="text-sm font-medium text-night">{el.label}</div>
                              {preview ? <div className="text-xs text-slate mt-0.5">{preview}</div> : null}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {hasLocal ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                изменено
                              </span>
                            ) : null}
                            <NbIcon icon={isActive ? 'fa-chevron-up' : 'fa-chevron-down'} size={12} className="text-slate/70" />
                          </div>
                        </div>
                      </button>

                      {isActive ? (
                        <div className="px-3 pb-3 pt-2 border-t border-light-gray/70">
                          <div className="flex items-center justify-between">
                            <div className="text-xs font-semibold text-slate">Настройки</div>
                            <button
                              type="button"
                              onClick={() => setShowKeys((v) => !v)}
                              className="text-xs text-slate hover:text-night transition"
                            >
                              {showKeys ? 'Скрыть подробности' : 'Показать подробности'}
                            </button>
                          </div>
                          {showKeys ? (
                            <div className="mt-2 text-xs text-slate">
                              Технический ключ элемента: <span className="font-mono">{elementKey}</span>
                            </div>
                          ) : null}

                          <div className="mt-3 space-y-2">
                            {elementDef
                              ? Object.entries(elementDef.fields).map(([fieldKey, field]) => (
                                  <SchemaFieldRenderer
                                    key={fieldKey}
                                    fieldKey={fieldKey}
                                    field={field}
                                    value={currentOverrides[fieldKey]}
                                    onChange={(value) => updateOverrides({ ...currentOverrides, [fieldKey]: value })}
                                    rootData={currentOverrides}
                                  />
                                ))
                              : null}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
