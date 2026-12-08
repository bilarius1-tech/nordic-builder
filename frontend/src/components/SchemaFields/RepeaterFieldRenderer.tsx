import React, { useEffect, useMemo, useState } from 'react'
import { BlockSchema, SchemaField } from '@/types'

interface RepeaterFieldRendererProps {
  fieldKey: string
  field: SchemaField
  value?: any
  rootData: any
  onChange: (value: any[]) => void
  disabled?: boolean
  renderField: (args: {
    fieldKey: string
    field: SchemaField
    value: any
    onChange: (value: any) => void
    disabled?: boolean
    rootData: any
  }) => React.ReactNode
}

function isSchema(schema: any): schema is BlockSchema {
  return !!schema && typeof schema === 'object'
}

function makeId() {
  return `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function coerceArray(value: any): any[] {
  return Array.isArray(value) ? value : []
}

function itemLabel(item: any, index: number) {
  if (item && typeof item === 'object') {
    const maybeTitle = item.title ?? item.label ?? item.name
    if (typeof maybeTitle === 'string' && maybeTitle.trim()) return maybeTitle
  }
  return `Элемент ${index + 1}`
}

function moveArrayItem<T>(arr: T[], fromIdx: number, toIdx: number): T[] {
  if (fromIdx === toIdx) return arr
  if (fromIdx < 0 || fromIdx >= arr.length) return arr
  if (toIdx < 0 || toIdx >= arr.length) return arr
  const next = arr.slice()
  const [it] = next.splice(fromIdx, 1)
  next.splice(toIdx, 0, it)
  return next
}

export const RepeaterFieldRenderer: React.FC<RepeaterFieldRendererProps> = ({
  fieldKey,
  field,
  value,
  rootData,
  onChange,
  disabled = false,
  renderField,
}) => {
  const schema = field.fields
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showItemSettings, setShowItemSettings] = useState(true)
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)

  const { items, changed } = useMemo(() => {
    const arr = coerceArray(value).map((it) => {
      if (it && typeof it === 'object') return it
      return { value: it }
    })

    let nextChanged = false
    const normalized = arr.map((it) => {
      if (!it.id) {
        nextChanged = true
        return { ...it, id: makeId() }
      }
      return it
    })

    return { items: nextChanged ? normalized : arr, changed: nextChanged }
  }, [value])

  useEffect(() => {
    if (changed) onChange(items)
  }, [changed, items, onChange])

  useEffect(() => {
    // Keep a stable "active item" to avoid long, fully expanded lists.
    const ids = items.map((it) => String(it?.id ?? ''))
    const hasSelected = selectedId && ids.includes(selectedId)

    if (!hasSelected) {
      setSelectedId(items.length ? String(items[0]?.id ?? '0') : null)
    }
  }, [items, selectedId])

  if (!isSchema(schema)) {
    return (
      <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-[13px] text-yellow-800">
        <strong>{field.label}</strong> (тип: repeater) — не задано поле <code>fields</code>
      </div>
    )
  }

  const fields = Object.entries(schema)

  const apply = (next: any[]) => onChange(next)

  const addItem = () => {
    const nextItem: any = { id: makeId() }
    for (const [k, f] of fields) {
      if (f.default !== undefined) nextItem[k] = f.default
    }
    const next = [...(items ?? []), nextItem]
    apply(next)
    setSelectedId(String(nextItem.id))
    setShowItemSettings(true)
  }

  const removeItem = (idx: number) => {
    const next = items.slice()
    next.splice(idx, 1)
    apply(next)

    // If we removed the selected item, pick a sensible next one.
    const removedId = String(items?.[idx]?.id ?? '')
    if (selectedId && removedId && selectedId === removedId) {
      const candidate = next[Math.min(idx, next.length - 1)]
      setSelectedId(candidate ? String(candidate?.id ?? '') : null)
    }
  }

  const duplicateItem = (idx: number) => {
    const src = items[idx]
    const copy = { ...(src ?? {}), id: makeId() }
    const next = items.slice()
    next.splice(idx + 1, 0, copy)
    apply(next)
    setSelectedId(String(copy.id))
    setShowItemSettings(true)
  }

  const move = (idx: number, dir: -1 | 1) => {
    const to = idx + dir
    const next = moveArrayItem(items, idx, to)
    apply(next)
  }

  const setItem = (idx: number, patch: any) => {
    const next = items.slice()
    next[idx] = patch
    apply(next)
  }

  const selectedIndex = selectedId ? items.findIndex((it) => String(it?.id ?? '') === selectedId) : -1
  const selectedItem = selectedIndex >= 0 ? items[selectedIndex] : null

  const reorderById = (fromId: string, toId: string) => {
    if (!fromId || !toId || fromId === toId) return
    const fromIdx = items.findIndex((it) => String(it?.id ?? '') === fromId)
    const toIdx = items.findIndex((it) => String(it?.id ?? '') === toId)
    if (fromIdx === -1 || toIdx === -1) return
    apply(moveArrayItem(items, fromIdx, toIdx))
  }

  const onDragStart = (id: string) => (e: React.DragEvent) => {
    if (disabled) return
    setDragId(id)
    setDragOverId(null)
    try {
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', id)
    } catch {
      // ignore
    }
  }

  const onDragOver = (id: string) => (e: React.DragEvent) => {
    if (disabled) return
    e.preventDefault()
    if (dragOverId !== id) setDragOverId(id)
    try {
      e.dataTransfer.dropEffect = 'move'
    } catch {
      // ignore
    }
  }

  const onDrop = (id: string) => (e: React.DragEvent) => {
    if (disabled) return
    e.preventDefault()
    const from = dragId || (() => {
      try {
        return e.dataTransfer.getData('text/plain')
      } catch {
        return ''
      }
    })()
    if (from) reorderById(from, id)
    setDragId(null)
    setDragOverId(null)
  }

  const onDragEnd = () => {
    setDragId(null)
    setDragOverId(null)
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <label className="block text-[12px] font-medium text-slate mb-1">
            {field.label}
            {field.required && <span className="text-red-500 ml-1">*</span>}
          </label>
          {field.description && <p className="text-xs text-gray-500">{field.description}</p>}
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={addItem}
          className={`px-3 py-2 rounded-lg text-[13px] border border-light-gray bg-white transition ${
            disabled
              ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
              : 'text-night hover:bg-light-gray/40'
          }`}
        >
          + Добавить
        </button>
      </div>

      {items.length === 0 ? (
        <div className="mt-3 text-xs text-gray-500">Список пуст</div>
      ) : (
        <div className="mt-3">
          {/* Compact list (like Craftum): select an item, then edit it below */}
          <div className="space-y-2">
            {items.map((item, idx) => {
              const id = String(item?.id ?? idx)
              const isSelected = selectedId === id
              const isDragOver = dragOverId === id && dragId && dragId !== id

              return (
                <div
                  key={id}
                  className={
                    'flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition ' +
                    (isSelected ? 'border-pine bg-pine/5' : 'border-light-gray bg-white') +
                    (isDragOver ? ' ring-2 ring-pine/30' : '')
                  }
                  draggable={!disabled}
                  onDragStart={onDragStart(id)}
                  onDragOver={onDragOver(id)}
                  onDrop={onDrop(id)}
                  onDragEnd={onDragEnd}
                >
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setSelectedId(id)
                      setShowItemSettings(true)
                    }}
                    className={
                      'flex items-center gap-3 min-w-0 text-left ' +
                      (disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer')
                    }
                    title={itemLabel(item, idx)}
                  >
                    <span
                      className={
                        'text-slate select-none ' +
                        (disabled ? '' : 'cursor-grab active:cursor-grabbing')
                      }
                      aria-hidden="true"
                      title={disabled ? undefined : 'Перетащите для сортировки'}
                    >
                      ⠿
                    </span>
                    <span className="text-[13px] font-semibold text-night shrink-0">#{idx + 1}</span>
                    <span className="text-[13px] text-night truncate">
                      {itemLabel(item, idx)}
                    </span>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={disabled || idx === 0}
                      onClick={() => move(idx, -1)}
                      className={`px-2 py-1 text-xs border border-light-gray rounded-lg bg-white ${
                        disabled || idx === 0
                          ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                          : 'text-night hover:bg-light-gray/40'
                      }`}
                      title="Вверх"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={disabled || idx === items.length - 1}
                      onClick={() => move(idx, 1)}
                      className={`px-2 py-1 text-xs border border-light-gray rounded-lg bg-white ${
                        disabled || idx === items.length - 1
                          ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                          : 'text-night hover:bg-light-gray/40'
                      }`}
                      title="Вниз"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => duplicateItem(idx)}
                      className={`px-2 py-1 text-xs border border-light-gray rounded-lg bg-white ${
                        disabled
                          ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                          : 'text-night hover:bg-light-gray/40'
                      }`}
                      title="Дублировать"
                    >
                      ⧉
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => removeItem(idx)}
                      className={`px-2 py-1 text-xs border rounded-lg ${
                        disabled
                          ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                          : 'bg-white text-red-600 border-red-200 hover:bg-red-50'
                      }`}
                      title="Удалить"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Selected item settings */}
          {selectedItem ? (
            <div className="mt-3 border border-light-gray rounded-xl overflow-hidden bg-white">
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-light-gray/30">
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-night truncate" title={itemLabel(selectedItem, selectedIndex)}>
                    Настройки элемента #{selectedIndex + 1}
                    <span className="text-slate font-normal"> — {itemLabel(selectedItem, selectedIndex)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowItemSettings((v) => !v)}
                    className="px-2 py-1 text-xs border border-light-gray rounded-lg bg-white text-night hover:bg-light-gray/40"
                    title={showItemSettings ? 'Скрыть настройки' : 'Показать настройки'}
                  >
                    {showItemSettings ? 'Скрыть' : 'Показать'}
                  </button>
                </div>
              </div>

              {showItemSettings ? (
                <div className="p-3">
                  <div className="space-y-1">
                    {(() => {
                      const ctx = (() => {
                        const root = rootData && typeof rootData === 'object' ? rootData : {}
                        const local = selectedItem && typeof selectedItem === 'object' ? selectedItem : {}
                        return { ...root, ...local }
                      })()

                      return fields.map(([childKey, childField]) => {
                        if (childField.showIf && !childField.showIf(ctx)) return null
                        const childDisabled = disabled || (childField.disabledIf ? childField.disabledIf(ctx) : false)
                        return (
                          <React.Fragment key={`${fieldKey}[${selectedIndex}].${childKey}`}>
                            {renderField({
                              fieldKey: `${fieldKey}[${selectedIndex}].${childKey}`,
                              field: childField,
                              value: (selectedItem as any)?.[childKey],
                              onChange: (nextValue) => {
                                setItem(selectedIndex, { ...(selectedItem ?? {}), [childKey]: nextValue })
                              },
                              disabled: childDisabled,
                              rootData: ctx,
                            })}
                          </React.Fragment>
                        )
                      })
                    })()}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
