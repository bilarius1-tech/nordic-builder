import { useEffect, useMemo, useState } from 'react'
import type {
  DesignBlockData,
  DesignBreakpoint,
  DesignElement,
  DesignElementType,
  Box,
  ElementProps,
  TextElementProps,
  ImageElementProps,
  ButtonElementProps,
  ShapeElementProps,
  IconElementProps,
} from './data'

function parseLinearGradient2(css: unknown): { angle: number; from: string; to: string } | null {
  const s = String(css || '').trim()
  if (!s) return null
  const m = s.match(/linear-gradient\(\s*([\d.]+)deg\s*,\s*(#[0-9a-fA-F]{3,6})\b[^,]*,\s*(#[0-9a-fA-F]{3,6})\b/i)
  if (!m) return null
  const angle = Number(m[1])
  if (!Number.isFinite(angle)) return null
  return { angle, from: m[2], to: m[3] }
}

function buildLinearGradient2(angle: number, from: string, to: string) {
  const a = Number.isFinite(angle) ? angle : 135
  return `linear-gradient(${Math.round(a)}deg, ${from} 0%, ${to} 100%)`
}
import { useDesignBlock01UiStore } from './uiStore'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useMediaGalleryStore } from '@store/mediaGalleryStore'
import { LinkFieldRenderer } from '@components/SchemaFields/LinkFieldRenderer'
import NbIcon from '@components/UI/NbIcon'

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

const isMacLike = () => {
  try {
    return navigator.platform.toLowerCase().includes('mac')
  } catch {
    return false
  }
}

const stageWidthFor = (bp: DesignBreakpoint) => (bp === 'desktop' ? 1200 : 390)

const UI = {
  iconBtn:
    'h-6 w-6 sm:h-7 sm:w-7 inline-flex items-center justify-center rounded-lg border border-light-gray bg-white text-night hover:bg-light-gray/60 transition shrink-0',
  iconBtnMuted:
    'h-6 w-6 sm:h-7 sm:w-7 inline-flex items-center justify-center rounded-lg border border-light-gray bg-white text-slate hover:bg-light-gray/60 transition shrink-0',
  icon: 'text-[10px] sm:text-[11px] leading-none',
  smallBtn: 'px-2.5 py-1.5 rounded-lg border border-light-gray text-xs hover:bg-light-gray/50',
  iconBtnDanger: 'h-6 w-6 sm:h-7 sm:w-7 inline-flex items-center justify-center rounded-lg bg-rose-600 text-white hover:bg-rose-700 shrink-0',
} as const

function normalizeZFromTopOrder(elementsTopFirst: DesignElement[]): DesignElement[] {
  const bottomFirst = [...elementsTopFirst].reverse()
  return bottomFirst.map((el, i) => ({ ...el, zIndex: i + 1 }))
}

function reorderByDrop(elements: DesignElement[], draggedId: string, targetId: string, position: 'before' | 'after'): DesignElement[] {
  if (draggedId === targetId) return elements
  const topFirst = [...elements].sort((a, b) => b.zIndex - a.zIndex)
  const from = topFirst.findIndex((e) => e.id === draggedId)
  const to = topFirst.findIndex((e) => e.id === targetId)
  if (from < 0 || to < 0) return elements

  const copy = [...topFirst]
  const [it] = copy.splice(from, 1)
  let insertAt = position === 'before' ? to : to + 1
  if (insertAt > from) insertAt -= 1
  insertAt = clamp(insertAt, 0, copy.length)
  copy.splice(insertAt, 0, it)

  return normalizeZFromTopOrder(copy)
}

function getEffectivePatch(el: DesignElement, bp: DesignBreakpoint) {
  if (bp === 'desktop') return { box: {}, props: {} }
  return el.mobile || { box: {}, props: {} }
}

function getEffectiveBox(el: DesignElement, bp: DesignBreakpoint): Box {
  const patch = getEffectivePatch(el, bp)
  return {
    x: patch.box?.x ?? el.desktop.box.x,
    y: patch.box?.y ?? el.desktop.box.y,
    w: patch.box?.w ?? el.desktop.box.w,
    h: patch.box?.h ?? el.desktop.box.h,
  }
}

function getEffectiveProps(el: DesignElement, bp: DesignBreakpoint): ElementProps {
  const patch = getEffectivePatch(el, bp)
  return { ...(el.desktop.props as any), ...(patch.props as any) }
}

function setPatch(el: DesignElement, bp: DesignBreakpoint, patch: { box?: Partial<Box>; props?: Partial<ElementProps> }): DesignElement {
  if (bp === 'desktop') {
    return {
      ...el,
      desktop: {
        box: { ...el.desktop.box, ...(patch.box || {}) },
        props: { ...(el.desktop.props as any), ...(patch.props as any) },
      },
    }
  }

  const key = 'mobile'
  const current = (el as any)[key] || { box: {}, props: {} }
  return {
    ...el,
    [key]: {
      box: { ...(current.box || {}), ...(patch.box || {}) },
      props: { ...(current.props || {}), ...(patch.props || {}) },
    },
  } as any
}

function clearPatch(el: DesignElement, bp: DesignBreakpoint): DesignElement {
  if (bp === 'desktop') return el
  const copy: DesignElement = { ...(el as any) }
  delete (copy as any).mobile
  return copy
}

const uid = () => `el_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`

function defaultPropsFor(type: DesignElementType): ElementProps {
  switch (type) {
    case 'text':
      return {
        text: 'Текст',
        fontFamily: 'Inter',
        color: '#0f172a',
        fontSize: 20,
        fontWeight: 700,
        lineHeight: 1.2,
        textAlign: 'left',
      } satisfies TextElementProps
    case 'image':
      return {
        src: 'https://placehold.co/800x600/png',
        alt: '',
        objectFit: 'cover',
        borderRadius: 16,
      } satisfies ImageElementProps
    case 'button':
      return {
        text: 'Кнопка',
        link: { kind: 'scroll', href: '#' },
        textColor: '#ffffff',
        backgroundColor: '#14532d',
        hoverTextColor: '#ffffff',
        hoverBackgroundColor: '#166534',
        activeTextColor: '#ffffff',
        activeBackgroundColor: '#14532d',
        disabled: false,
        disabledTextColor: '#ffffff',
        disabledBackgroundColor: '#94a3b8',
        borderRadius: 14,
        fontSize: 16,
        fontWeight: 700,
        paddingX: 22,
        paddingY: 14,
      } satisfies ButtonElementProps
    case 'shape':
      return {
        shape: 'rect',
        fill: '#e2e8f0',
        borderRadius: 24,

        opacity: 100,
        blur: 0,
        glass: false,
        backdropBlur: 14,
      } satisfies ShapeElementProps
    case 'icon':
      return {
        iconClass: 'fas fa-star',
        color: '#14532d',
        size: 44,
      } satisfies IconElementProps
  }
}

function defaultBoxFor(type: DesignElementType): Box {
  switch (type) {
    case 'text':
      return { x: 80, y: 80, w: 520, h: 100 }
    case 'image':
      return { x: 680, y: 90, w: 420, h: 300 }
    case 'button':
      return { x: 80, y: 220, w: 220, h: 56 }
    case 'shape':
      return { x: 640, y: 420, w: 420, h: 200 }
    case 'icon':
      return { x: 80, y: 320, w: 64, h: 64 }
  }
}

function normalizeZ(elements: DesignElement[]): DesignElement[] {
  const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex)
  return sorted.map((el, i) => ({ ...el, zIndex: i + 1 }))
}

function normalizeZFromBottomOrder(elementsBottomFirst: DesignElement[]): DesignElement[] {
  return elementsBottomFirst.map((el, i) => ({ ...el, zIndex: i + 1 }))
}

function moveZ(elements: DesignElement[], id: string, dir: 'up' | 'down'): DesignElement[] {
  const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex)
  const idx = sorted.findIndex((e) => e.id === id)
  if (idx < 0) return elements
  const nextIdx = dir === 'up' ? Math.min(sorted.length - 1, idx + 1) : Math.max(0, idx - 1)
  if (nextIdx === idx) return elements
  const copy = [...sorted]
  const [it] = copy.splice(idx, 1)
  copy.splice(nextIdx, 0, it)
  return normalizeZFromBottomOrder(copy)
}

function moveToEdge(elements: DesignElement[], id: string, edge: 'front' | 'back'): DesignElement[] {
  const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex)
  const idx = sorted.findIndex((e) => e.id === id)
  if (idx < 0) return elements
  const copy = [...sorted]
  const [it] = copy.splice(idx, 1)
  if (edge === 'front') copy.push(it)
  else copy.unshift(it)
  return normalizeZFromBottomOrder(copy)
}

export default function DesignBlock01PropertiesPanel({
  blockId,
  data,
  updateBlock,
}: {
  blockId: string
  data: DesignBlockData
  updateBlock: (blockId: string, updates: any) => void
}) {
  const resolveUrl = useAssetUrlResolver()
  const openImagePicker = useMediaGalleryStore((s) => s.openImagePicker)
  const openIconPicker = useMediaGalleryStore((s) => s.openIconPicker)

  const bpUi = useDesignBlock01UiStore((s) => s.bp)
  const setBp = useDesignBlock01UiStore((s) => s.setBp)
  const selectedId = useDesignBlock01UiStore((s) => s.selectedId)
  const selectedIds = useDesignBlock01UiStore((s) => s.selectedIds)
  const select = useDesignBlock01UiStore((s) => s.select)
  const toggleSelect = useDesignBlock01UiStore((s) => s.toggleSelect)
  const clearSelection = useDesignBlock01UiStore((s) => s.clearSelection)

  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false)
  const [layersOpen, setLayersOpen] = useState(false)
  const [dragLayerId, setDragLayerId] = useState<string | null>(null)
  const [dropHint, setDropHint] = useState<null | { targetId: string; position: 'before' | 'after' }>(null)

  const [elementTab, setElementTab] = useState<DesignBreakpoint>('desktop')

  const bp: 'desktop' | 'mobile' = bpUi

  const snapToGrid = data.snapToGrid ?? true
  const gridSize = Math.max(2, Number(data.gridSize ?? 8))
  const snapThreshold = Math.max(0, Number(data.snapThreshold ?? 6))
  const showGuides = data.showGuides ?? true
  const showColumnsGrid = data.showColumnsGrid ?? false

  const linkField = useMemo(
    () =>
      ({
        type: 'link',
        label: 'Ссылка',
        name: 'link',
        section: 'content',
      }) as any,
    []
  )

  const elementsSorted = useMemo(() => {
    return [...(data.elements || [])].sort((a, b) => b.zIndex - a.zIndex)
  }, [data.elements])

  const setElements = (next: DesignElement[]) => updateBlock(blockId, { elements: next })

  const selectedEl = useMemo(() => {
    if (!selectedId) return null
    return (data.elements || []).find((e) => e.id === selectedId) || null
  }, [data.elements, selectedId])

  const selectedElements = useMemo(() => {
    if (!selectedIds.length) return []
    const set = new Set(selectedIds)
    return (data.elements || []).filter((e) => set.has(e.id))
  }, [data.elements, selectedIds])

  useEffect(() => {
    if (selectedId) setElementTab(bpUi)
  }, [selectedId, bpUi])

  const updateData = (patch: Partial<DesignBlockData>) => updateBlock(blockId, patch)

  const updateElement = (id: string, updater: (el: DesignElement) => DesignElement) => {
    const next = (data.elements || []).map((e) => (e.id === id ? updater(e) : e))
    updateBlock(blockId, { elements: next })
  }

  const updateElements = (ids: string[], updater: (el: DesignElement) => DesignElement) => {
    const set = new Set(ids)
    const next = (data.elements || []).map((e) => (set.has(e.id) ? updater(e) : e))
    updateBlock(blockId, { elements: next })
  }

  const applyBoxPatchToSelection = (patcher: (boxes: Array<{ id: string; box: Box }>) => Record<string, Partial<Box>>) => {
    if (selectedElements.length < 2) return
    const boxes = selectedElements
      .filter((e) => !e.locked)
      .map((e) => ({ id: e.id, box: getEffectiveBox(e, bp) }))
    if (boxes.length < 2) return
    const patches = patcher(boxes)
    const stageW = stageWidthFor(bp)
    const stageH = bp === 'desktop' ? data.minHeightDesktop : data.minHeightMobile
    updateElements(
      Object.keys(patches),
      (el) => {
        const p = patches[el.id]
        if (!p) return el
        const b = getEffectiveBox(el, bp)
        const raw = { ...b, ...(p as any) }
        const clamped = {
          x: clamp(raw.x, 0, Math.max(0, stageW - raw.w)),
          y: clamp(raw.y, 0, Math.max(0, stageH - raw.h)),
          w: raw.w,
          h: raw.h,
        }
        return setPatch(el, bp, { box: clamped })
      }
    )
  }

  const alignSelection = (kind: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom') => {
    applyBoxPatchToSelection((boxes) => {
      const xs = boxes.map((b) => b.box.x)
      const ys = boxes.map((b) => b.box.y)
      const rights = boxes.map((b) => b.box.x + b.box.w)
      const bottoms = boxes.map((b) => b.box.y + b.box.h)
      const minX = Math.min(...xs)
      const minY = Math.min(...ys)
      const maxR = Math.max(...rights)
      const maxB = Math.max(...bottoms)
      const res: Record<string, Partial<Box>> = {}
      for (const it of boxes) {
        if (kind === 'left') res[it.id] = { x: minX }
        if (kind === 'right') res[it.id] = { x: maxR - it.box.w }
        if (kind === 'centerX') res[it.id] = { x: Math.round(minX + (maxR - minX - it.box.w) / 2) }
        if (kind === 'top') res[it.id] = { y: minY }
        if (kind === 'bottom') res[it.id] = { y: maxB - it.box.h }
        if (kind === 'centerY') res[it.id] = { y: Math.round(minY + (maxB - minY - it.box.h) / 2) }
      }
      return res
    })
  }

  const distributeSelection = (axis: 'x' | 'y') => {
    applyBoxPatchToSelection((boxes) => {
      const sorted = [...boxes].sort((a, b) => (axis === 'x' ? a.box.x - b.box.x : a.box.y - b.box.y))
      if (sorted.length < 3) return {}
      const first = sorted[0]
      const last = sorted[sorted.length - 1]
      const start = axis === 'x' ? first.box.x : first.box.y
      const end = axis === 'x' ? last.box.x + last.box.w : last.box.y + last.box.h
      const totalSize = sorted.reduce((m, it) => m + (axis === 'x' ? it.box.w : it.box.h), 0)
      const free = end - start - totalSize
      const gap = free / (sorted.length - 1)
      let cursor = start
      const res: Record<string, Partial<Box>> = {}
      for (const it of sorted) {
        if (axis === 'x') res[it.id] = { x: Math.round(cursor) }
        else res[it.id] = { y: Math.round(cursor) }
        cursor += (axis === 'x' ? it.box.w : it.box.h) + gap
      }
      return res
    })
  }

  const addElement = (type: DesignElementType) => {
    const id = uid()
    const next: DesignElement = {
      id,
      type,
      name: type === 'text' ? 'Текст' : type === 'image' ? 'Картинка' : type === 'button' ? 'Кнопка' : type === 'shape' ? 'Фигура' : 'Иконка',
      zIndex: (data.elements?.reduce((m, e) => Math.max(m, e.zIndex), 0) || 0) + 1,
      desktop: { box: defaultBoxFor(type), props: defaultPropsFor(type) },
    }
    updateBlock(blockId, { elements: normalizeZ([...(data.elements || []), next]) })
    select(id)
    setLayersOpen(true)
  }

  const duplicateSelected = () => {
    if (!selectedEl) return
    const newId = uid()
    const maxZ = (data.elements || []).reduce((m, e) => Math.max(m, e.zIndex), 0)
    const srcBox = getEffectiveBox(selectedEl, bp)
    const copy: DesignElement = { ...selectedEl, id: newId, name: `${selectedEl.name} копия`, zIndex: maxZ + 1 }
    const patched = setPatch(copy, bp, { box: { x: srcBox.x + 16, y: srcBox.y + 16 } })
    updateBlock(blockId, { elements: normalizeZ([...(data.elements || []), patched]) })
    select(newId)
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-light-gray bg-white p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="text-[11px] font-semibold text-slate">ДИЗАЙН-БЛОК</div>
          <div className="inline-flex rounded-lg border border-light-gray overflow-hidden">
            <button
              type="button"
              onClick={() => setBp('desktop')}
              className={`px-3 py-1.5 text-xs font-semibold transition ${bp === 'desktop' ? 'bg-night text-white' : 'bg-white text-slate hover:bg-light-gray/60'}`}
              title="Desktop"
            >
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setBp('mobile')}
              className={`px-3 py-1.5 text-xs font-semibold transition ${bp === 'mobile' ? 'bg-night text-white' : 'bg-white text-slate hover:bg-light-gray/60'}`}
              title="Mobile"
            >
              Mobile
            </button>
          </div>
        </div>

      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-light-gray bg-white p-3">
          <div className="text-[11px] font-semibold text-slate mb-2">ХОЛСТ</div>

          <label className="flex items-center justify-between gap-3 text-xs text-slate">
            <span>Колонки (desktop 12 / mobile 3)</span>
            <input type="checkbox" checked={!!showColumnsGrid} onChange={(e) => updateData({ showColumnsGrid: e.target.checked })} />
          </label>

          <div className="mt-3 border-t border-light-gray pt-3">
            <div className="text-[11px] font-semibold text-slate mb-2">SNAP / НАПРАВЛЯЮЩИЕ</div>
            <label className="flex items-center justify-between gap-3 text-xs text-slate">
              <span>Снап к сетке (Alt/Shift)</span>
              <input type="checkbox" checked={!!snapToGrid} onChange={(e) => updateData({ snapToGrid: e.target.checked })} />
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="text-xs text-slate">
                <div className="text-[11px] font-semibold text-slate mb-1">Шаг</div>
                <select className="w-full px-2 py-2 border border-light-gray rounded-lg" value={gridSize} onChange={(e) => updateData({ gridSize: Number(e.target.value) })}>
                  {[4, 6, 8, 10, 12, 16].map((n) => (
                    <option key={n} value={n}>
                      {n}px
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-slate">
                <div className="text-[11px] font-semibold text-slate mb-1">Порог</div>
                <input
                  type="number"
                  className="w-full px-2 py-2 border border-light-gray rounded-lg"
                  value={snapThreshold}
                  onChange={(e) => updateData({ snapThreshold: clamp(Number(e.target.value || 0), 0, 30) })}
                />
              </label>
            </div>
            <label className="mt-2 flex items-center justify-between gap-3 text-xs text-slate">
              <span>Показывать направляющие</span>
              <input type="checkbox" checked={!!showGuides} onChange={(e) => updateData({ showGuides: e.target.checked })} />
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-light-gray bg-white p-3">
          <div className="text-[11px] font-semibold text-slate mb-2">СЕКЦИЯ</div>
          <div className="flex items-center justify-between gap-3">
            <label className="text-xs font-semibold text-slate">Фон</label>
            <input type="color" value={data.backgroundColor} onChange={(e) => updateData({ backgroundColor: e.target.value })} className="w-10 h-9 p-0 border border-light-gray rounded" />
          </div>

          <div className="mt-3">
            <div className="text-xs font-semibold text-slate mb-2">Мин. высота</div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-slate">
                <div className="text-[11px] font-semibold text-slate mb-1">Desktop</div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                    value={data.minHeightDesktop}
                    onChange={(e) => updateData({ minHeightDesktop: clamp(Number(e.target.value || 0), 100, 4000) })}
                  />
                  <span className="text-[11px] text-slate">px</span>
                </div>
              </label>
              <label className="text-xs text-slate">
                <div className="text-[11px] font-semibold text-slate mb-1">Mobile</div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                    value={data.minHeightMobile}
                    onChange={(e) => updateData({ minHeightMobile: clamp(Number(e.target.value || 0), 100, 4000) })}
                  />
                  <span className="text-[11px] text-slate">px</span>
                </div>
              </label>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-light-gray bg-white p-3 relative" data-design-add-menu>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="flex items-center gap-2 text-left"
            onClick={() => {
              setLayersOpen((v) => !v)
              setIsAddMenuOpen(false)
            }}
          >
            <NbIcon icon={layersOpen ? 'fa-chevron-down' : 'fa-chevron-right'} size={12} className="text-slate" />
            <div className="text-[11px] font-semibold text-slate">СЛОИ</div>
            <div className="text-[11px] text-slate">{elementsSorted.length}</div>
          </button>
          <button
            type="button"
            className={UI.iconBtn}
            title="Добавить элемент"
            aria-label="Добавить элемент"
            onClick={(e) => {
              e.stopPropagation()
              setLayersOpen(true)
              setIsAddMenuOpen((v) => !v)
            }}
          >
            <NbIcon icon="fa-plus" size={12} className={UI.icon} />
          </button>
        </div>

        {layersOpen ? (
          <>
            {isAddMenuOpen ? (
              <div className="absolute right-3 top-12 w-56 rounded-xl border border-light-gray bg-white shadow-nordic-lg p-1 z-[50]">
                {(
                  [
                    { type: 'text' as const, label: 'Текст', icon: 'fa-font' },
                    { type: 'button' as const, label: 'Кнопка', icon: 'fa-square-check' },
                    { type: 'image' as const, label: 'Картинка', icon: 'fa-image' },
                    { type: 'shape' as const, label: 'Фигура', icon: 'fa-shapes' },
                    { type: 'icon' as const, label: 'Иконка', icon: 'fa-star' },
                  ]
                ).map((it) => (
                  <button
                    key={it.type}
                    type="button"
                    className="w-full px-3 py-2 rounded-lg text-left text-sm text-night hover:bg-light-gray/60 transition flex items-center gap-3"
                    onClick={() => {
                      addElement(it.type)
                      setIsAddMenuOpen(false)
                    }}
                  >
                    <span className="w-7 h-7 rounded-lg border border-light-gray bg-white inline-flex items-center justify-center text-slate">
                      <NbIcon icon={`fas ${it.icon}`} size={16} />
                    </span>
                    <span className="font-semibold">{it.label}</span>
                  </button>
                ))}
              </div>
            ) : null}

            <div className="mt-3 space-y-1">
              {elementsSorted.map((el) => {
                const active = selectedIds.includes(el.id)
                const hint = dropHint && dropHint.targetId === el.id ? dropHint.position : null
                const isDragging = dragLayerId === el.id

                return (
                  <div
                    key={el.id}
                    onDragOver={(e) => {
                      if (!dragLayerId || dragLayerId === el.id) return
                      e.preventDefault()
                      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                      const position = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
                      setDropHint({ targetId: el.id, position })
                      e.dataTransfer.dropEffect = 'move'
                    }}
                    onDragLeave={() => {
                      if (dropHint?.targetId === el.id) setDropHint(null)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      const dragged = dragLayerId || e.dataTransfer.getData('text/plain')
                      if (!dragged) return
                      const position = hint || 'after'
                      setElements(reorderByDrop(data.elements || [], dragged, el.id, position))
                      setDragLayerId(null)
                      setDropHint(null)
                    }}
                    className={`relative w-full rounded-lg border transition ${
                      active ? 'border-pine bg-pine/5' : 'border-light-gray hover:bg-light-gray/50'
                    } ${isDragging ? 'opacity-60' : ''}`}
                    title={el.locked ? 'Заблокирован' : ''}
                  >
                    {hint === 'before' ? <div className="absolute -top-0.5 left-1 right-1 h-0.5 bg-pine rounded" /> : null}
                    {hint === 'after' ? <div className="absolute -bottom-0.5 left-1 right-1 h-0.5 bg-pine rounded" /> : null}

                    <div className="flex items-start gap-2 px-2 py-2">
                      <button
                        type="button"
                        className={`${UI.iconBtnMuted} ${
                          el.locked ? 'opacity-60 cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
                        }`}
                        title={el.locked ? 'Заблокирован' : 'Перетащить'}
                        aria-label="Перетащить"
                        draggable={!el.locked}
                        onDragStart={(e) => {
                          if (el.locked) return
                          setDragLayerId(el.id)
                          e.dataTransfer.setData('text/plain', el.id)
                          e.dataTransfer.effectAllowed = 'move'
                        }}
                        onDragEnd={() => {
                          setDragLayerId(null)
                          setDropHint(null)
                        }}
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          const mod = isMacLike() ? (e as any).metaKey : (e as any).ctrlKey
                          const additive = !!((e as any).shiftKey || mod)
                          if (additive) toggleSelect(el.id)
                          else select(el.id)
                        }}
                      >
                        <NbIcon icon="fa-grip-lines" size={12} className={UI.icon} />
                      </button>

                      <div className="flex-1 min-w-0">
                        <button
                          type="button"
                          className="w-full text-left"
                          onClick={(e) => {
                            const mod = isMacLike() ? (e as any).metaKey : (e as any).ctrlKey
                            const additive = !!((e as any).shiftKey || mod)
                            if (additive) toggleSelect(el.id)
                            else select(el.id)
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="text-xs font-semibold text-night truncate">{el.name}</div>
                            </div>
                            <div className="text-[10px] text-slate shrink-0">z:{el.zIndex}</div>
                          </div>
                          <div className="text-[11px] text-slate mt-0.5">{el.type}</div>
                        </button>

                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            draggable={false}
                            onDragStart={(e) => e.preventDefault()}
                            className={UI.iconBtn}
                            title="На самый низ"
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              setElements(moveToEdge(data.elements || [], el.id, 'back'))
                            }}
                          >
                            <NbIcon icon="fa-angle-double-down" size={12} className={UI.icon} />
                          </button>
                          <button
                            type="button"
                            draggable={false}
                            onDragStart={(e) => e.preventDefault()}
                            className={UI.iconBtn}
                            title="Ниже"
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              setElements(moveZ(data.elements || [], el.id, 'down'))
                            }}
                          >
                            <NbIcon icon="fa-chevron-down" size={12} className={UI.icon} />
                          </button>
                          <button
                            type="button"
                            draggable={false}
                            onDragStart={(e) => e.preventDefault()}
                            className={UI.iconBtn}
                            title="Выше"
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              setElements(moveZ(data.elements || [], el.id, 'up'))
                            }}
                          >
                            <NbIcon icon="fa-chevron-up" size={12} className={UI.icon} />
                          </button>
                          <button
                            type="button"
                            draggable={false}
                            onDragStart={(e) => e.preventDefault()}
                            className={UI.iconBtn}
                            title="На самый верх"
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              setElements(moveToEdge(data.elements || [], el.id, 'front'))
                            }}
                          >
                            <NbIcon icon="fa-angle-double-up" size={12} className={UI.icon} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        ) : null}
      </div>

      <div className="rounded-xl border border-light-gray bg-white p-3">
        <div className="text-[11px] font-semibold text-slate mb-2">СВОЙСТВА ЭЛЕМЕНТА</div>
        {selectedIds.length > 1 ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-light-gray bg-gray-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-night">Выбрано: {selectedIds.length}</div>
                <button type="button" className="px-2.5 py-1.5 rounded-lg border border-light-gray text-xs hover:bg-light-gray/50" onClick={() => clearSelection()}>
                  Сбросить
                </button>
              </div>

              <div className="mt-3">
                <div className="text-[11px] font-semibold text-slate mb-2">ALIGN</div>
                <div className="flex flex-wrap gap-1">
                  <button type="button" className={UI.smallBtn} onClick={() => alignSelection('left')}>Left</button>
                  <button type="button" className={UI.smallBtn} onClick={() => alignSelection('centerX')}>Center X</button>
                  <button type="button" className={UI.smallBtn} onClick={() => alignSelection('right')}>Right</button>
                  <button type="button" className={UI.smallBtn} onClick={() => alignSelection('top')}>Top</button>
                  <button type="button" className={UI.smallBtn} onClick={() => alignSelection('centerY')}>Center Y</button>
                  <button type="button" className={UI.smallBtn} onClick={() => alignSelection('bottom')}>Bottom</button>
                </div>
              </div>

              <div className="mt-3">
                <div className="text-[11px] font-semibold text-slate mb-2">DISTRIBUTE</div>
                <div className="flex flex-wrap gap-1">
                  <button type="button" className={UI.smallBtn} onClick={() => distributeSelection('x')}>Horizontal</button>
                  <button type="button" className={UI.smallBtn} onClick={() => distributeSelection('y')}>Vertical</button>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="px-3 py-2 rounded-lg border border-light-gray text-xs hover:bg-light-gray/50"
                  onClick={() => updateElements(selectedIds, (el) => ({ ...el, hidden: !el.hidden }))}
                >
                  Скрыть/показать
                </button>
                <button
                  type="button"
                  className="px-3 py-2 rounded-lg border border-light-gray text-xs hover:bg-light-gray/50"
                  onClick={() => updateElements(selectedIds, (el) => ({ ...el, locked: !el.locked }))}
                >
                  Lock/unlock
                </button>
              </div>

              <div className="mt-2 text-[11px] text-slate">
                Хоткеи: {isMacLike() ? '⌘' : 'Ctrl'}+Shift+L (Lock), {isMacLike() ? '⌘' : 'Ctrl'}+Shift+H (Hide)
              </div>
            </div>

            {selectedEl ? (
              <div className="text-xs text-slate">
                Редактирование свойств показывает последний выбранный элемент: <span className="font-semibold text-night">{selectedEl.name}</span>
              </div>
            ) : null}
          </div>
        ) : !selectedEl ? (
          <div className="text-sm text-slate">Выберите элемент на холсте или в списке слоёв.</div>
        ) : (
          <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate">{selectedEl.name}</div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                      className={UI.iconBtn}
                      onClick={(e) => {
                        e.preventDefault()
                        setElements(moveZ(data.elements || [], selectedEl.id, 'down'))
                      }}
                      title="Опустить ниже"
                    >
                      <NbIcon icon="fa-arrow-down" size={12} className={UI.icon} />
                    </button>
                    <button
                      type="button"
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                      className={UI.iconBtn}
                      onClick={(e) => {
                        e.preventDefault()
                        setElements(moveZ(data.elements || [], selectedEl.id, 'up'))
                      }}
                      title="Поднять выше"
                    >
                      <NbIcon icon="fa-arrow-up" size={12} className={UI.icon} />
                    </button>
                    <button
                      type="button"
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                      className={UI.iconBtn}
                      onClick={(e) => {
                        e.preventDefault()
                        setElements(moveToEdge(data.elements || [], selectedEl.id, 'back'))
                      }}
                      title="На самый низ"
                    >
                      <NbIcon icon="fa-angle-double-down" size={12} className={UI.icon} />
                    </button>
                    <button
                      type="button"
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                      className={UI.iconBtn}
                      onClick={(e) => {
                        e.preventDefault()
                        setElements(moveToEdge(data.elements || [], selectedEl.id, 'front'))
                      }}
                      title="На самый верх"
                    >
                      <NbIcon icon="fa-angle-double-up" size={12} className={UI.icon} />
                    </button>
                    <button
                      type="button"
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                      className={UI.iconBtn}
                      onClick={duplicateSelected}
                      title="Дублировать"
                    >
                      <NbIcon icon="fa-copy" size={12} className={UI.icon} />
                    </button>
                    <button
                      type="button"
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                      className={UI.iconBtnDanger}
                      onClick={() => {
                        updateData({ elements: (data.elements || []).filter((e) => e.id !== selectedEl.id) })
                        select(null)
                      }}
                      title="Удалить"
                    >
                      <NbIcon icon="fa-trash" size={12} className={UI.icon} />
                    </button>
                  </div>
                </div>

                {(() => {
                  const mobile = (selectedEl as any).mobile || null
                  const hasMobileOverrides =
                    !!mobile &&
                    ((mobile.box && Object.keys(mobile.box).length > 0) || (mobile.props && Object.keys(mobile.props).length > 0))
                  return (
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex rounded-lg border border-light-gray overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setElementTab('desktop')}
                          className={`px-3 py-1.5 text-xs font-semibold transition ${
                            elementTab === 'desktop' ? 'bg-night text-white' : 'bg-white text-slate hover:bg-light-gray/60'
                          }`}
                        >
                          Desktop
                        </button>
                        <button
                          type="button"
                          onClick={() => setElementTab('mobile')}
                          className={`px-3 py-1.5 text-xs font-semibold transition ${
                            elementTab === 'mobile' ? 'bg-night text-white' : 'bg-white text-slate hover:bg-light-gray/60'
                          }`}
                          title={hasMobileOverrides ? 'Есть mobile overrides' : 'Без overrides (наследует desktop)'}
                        >
                          Mobile{hasMobileOverrides ? ' *' : ''}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {elementTab === 'mobile' ? (
                          <>
                            <button
                              type="button"
                              className={UI.smallBtn}
                              title="Скопировать desktop → mobile"
                              onClick={() => {
                                updateElement(selectedEl.id, (el) => ({
                                  ...(el as any),
                                  mobile: {
                                    box: { ...(el.desktop.box as any) },
                                    props: { ...(el.desktop.props as any) },
                                  },
                                }))
                              }}
                            >
                              Desktop → Mobile
                            </button>
                            <button
                              type="button"
                              className={`${UI.smallBtn} disabled:opacity-50`}
                              title="Сбросить mobile overrides"
                              disabled={!hasMobileOverrides}
                              onClick={() => {
                                updateElement(selectedEl.id, (el) => clearPatch(el, 'mobile'))
                              }}
                            >
                              Сбросить
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  )
                })()}

                <div>
                  <label className="text-xs font-semibold text-slate">Название</label>
                  <input
                    className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                    value={selectedEl.name}
                    onChange={(e) => updateElement(selectedEl.id, (el) => ({ ...el, name: e.target.value }))}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(['x', 'y', 'w', 'h'] as const).map((k) => (
                    <div key={k}>
                      <label className="text-xs font-semibold text-slate">{k.toUpperCase()}</label>
                      <input
                        className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                        type="number"
                        value={(getEffectiveBox(selectedEl, elementTab) as any)[k]}
                        onChange={(e) => {
                          const raw = Number(e.target.value || 0)
                          const next = k === 'w' || k === 'h' ? clamp(raw, 8, 10000) : Math.round(raw)
                          updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { box: { [k]: next } as any }))
                        }}
                      />
                    </div>
                  ))}
                </div>

                {selectedEl.type === 'text' ? (
                  <>
                    {(() => {
                      const p = getEffectiveProps(selectedEl, elementTab) as any
                      const fontFamily = String(p.fontFamily || 'Inter')
                      const textTransform = (p.textTransform as any) || 'none'
                      const fontStyle = (p.fontStyle as any) || 'normal'
                      const textDecoration = (p.textDecoration as any) || 'none'
                      const letterSpacing = p.letterSpacing != null ? Number(p.letterSpacing) : 0
                      return (
                        <>
                    <div>
                      <label className="text-xs font-semibold text-slate">Текст</label>
                      <textarea
                        className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                        rows={4}
                        value={(p as TextElementProps).text}
                        onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { text: e.target.value } as any }))}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-semibold text-slate">Цвет</label>
                        <input
                          type="color"
                          className="mt-1 w-full h-10 border border-light-gray rounded"
                          value={(p as TextElementProps).color}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { color: e.target.value } as any }))}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate">Размер</label>
                        <input
                          type="number"
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={(p as TextElementProps).fontSize}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { fontSize: Number(e.target.value || 0) } as any }))}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-semibold text-slate">Шрифт</label>
                        <select
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={fontFamily}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { fontFamily: e.target.value } as any }))}
                        >
                          {['Inter', 'Roboto', 'Merriweather', 'Playfair Display', 'Oswald', 'Cormorant', 'Literata'].map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate">Выравнивание</label>
                        <select
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={(p as TextElementProps).textAlign}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { textAlign: e.target.value } as any }))}
                        >
                          <option value="left">left</option>
                          <option value="center">center</option>
                          <option value="right">right</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-semibold text-slate">Насыщенность</label>
                        <input
                          type="number"
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={(p as TextElementProps).fontWeight}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { fontWeight: clamp(Number(e.target.value || 0), 100, 900) } as any }))}
                          step={100}
                          min={100}
                          max={900}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate">Line-height</label>
                        <input
                          type="number"
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={(p as TextElementProps).lineHeight}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { lineHeight: clamp(Number(e.target.value || 0), 0.6, 3) } as any }))}
                          step={0.05}
                          min={0.6}
                          max={3}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-semibold text-slate">Letter-spacing</label>
                        <input
                          type="number"
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={letterSpacing}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { letterSpacing: Number(e.target.value || 0) } as any }))}
                          step={0.1}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate">Transform</label>
                        <select
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={textTransform}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { textTransform: e.target.value } as any }))}
                        >
                          <option value="none">none</option>
                          <option value="uppercase">uppercase</option>
                          <option value="lowercase">lowercase</option>
                          <option value="capitalize">capitalize</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-semibold text-slate">Style</label>
                        <select
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={fontStyle}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { fontStyle: e.target.value } as any }))}
                        >
                          <option value="normal">normal</option>
                          <option value="italic">italic</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate">Decoration</label>
                        <select
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={textDecoration}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { textDecoration: e.target.value } as any }))}
                        >
                          <option value="none">none</option>
                          <option value="underline">underline</option>
                          <option value="line-through">line-through</option>
                        </select>
                      </div>
                    </div>
                        </>
                      )
                    })()}
                  </>
                ) : null}

                {selectedEl.type === 'image' ? (
                  <>
                    {(() => {
                      const imgValue = String((getEffectiveProps(selectedEl, elementTab) as ImageElementProps).src || '')
                      const preview = imgValue ? resolveUrl(imgValue) : ''
                      return (
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-slate">Картинка</label>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                className="px-3 py-2 rounded-lg border border-light-gray text-xs hover:bg-light-gray/50"
                                onClick={() =>
                                  openImagePicker(imgValue, (url) => {
                                    updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { src: url } as any }))
                                  })
                                }
                              >
                                Выбрать
                              </button>
                              <button
                                type="button"
                                className="px-3 py-2 rounded-lg border border-light-gray text-xs hover:bg-light-gray/50"
                                disabled={!imgValue}
                                onClick={() => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { src: '' } as any }))}
                              >
                                Очистить
                              </button>
                            </div>
                          </div>

                          <div className="mt-2">
                            <input
                              className="w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                              value={imgValue}
                              onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { src: e.target.value } as any }))}
                              placeholder="/1.jpg или nb-asset://... или https://..."
                            />
                            {imgValue ? (
                              <div className="mt-2 rounded-xl overflow-hidden border border-light-gray bg-gray-50">
                                <div className="aspect-video">
                                  <img
                                    src={preview || imgValue}
                                    alt="Предпросмотр изображения"
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).style.opacity = '0.3'
                                    }}
                                  />
                                </div>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      )
                    })()}

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-semibold text-slate">Fit</label>
                        <select
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={(getEffectiveProps(selectedEl, elementTab) as ImageElementProps).objectFit}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { objectFit: e.target.value } as any }))}
                        >
                          <option value="cover">cover</option>
                          <option value="contain">contain</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate">Радиус</label>
                        <input
                          type="number"
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={(getEffectiveProps(selectedEl, elementTab) as ImageElementProps).borderRadius}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { borderRadius: Number(e.target.value || 0) } as any }))}
                        />
                      </div>
                    </div>
                  </>
                ) : null}

                {selectedEl.type === 'button' ? (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-slate">Текст кнопки</label>
                      <input
                        className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                        value={(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).text}
                        onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { text: e.target.value } as any }))}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-semibold text-slate">Ширина</label>
                        <input
                          type="number"
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={getEffectiveBox(selectedEl, elementTab).w}
                          onChange={(e) => {
                            const raw = Number(e.target.value || 0)
                            const next = clamp(raw, 8, 10000)
                            updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { box: { w: next } as any }))
                          }}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate">Высота</label>
                        <input
                          type="number"
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={getEffectiveBox(selectedEl, elementTab).h}
                          onChange={(e) => {
                            const raw = Number(e.target.value || 0)
                            const next = clamp(raw, 8, 10000)
                            updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { box: { h: next } as any }))
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <LinkFieldRenderer
                        field={linkField}
                        value={
                          ((getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).link as any) ??
                          ((getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).href as any) ??
                          ''
                        }
                        onChange={(next) => {
                          updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { link: next, href: '' } as any }))
                        }}
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate">Скругление</label>
                      <input
                        type="number"
                        className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                        value={(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).borderRadius}
                        onChange={(e) => {
                          const raw = Number(e.target.value || 0)
                          const next = clamp(raw, 0, 999)
                          updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { borderRadius: next } as any }))
                        }}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-semibold text-slate">Padding X</label>
                        <input
                          type="number"
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).paddingX ?? 22}
                          onChange={(e) => {
                            const raw = Number(e.target.value || 0)
                            const next = clamp(raw, 0, 200)
                            updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { paddingX: next } as any }))
                          }}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate">Padding Y</label>
                        <input
                          type="number"
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).paddingY ?? 14}
                          onChange={(e) => {
                            const raw = Number(e.target.value || 0)
                            const next = clamp(raw, 0, 200)
                            updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { paddingY: next } as any }))
                          }}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-semibold text-slate">Цвет текста</label>
                        <input
                          type="color"
                          className="mt-1 w-full h-10 border border-light-gray rounded"
                          value={(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).textColor}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { textColor: e.target.value } as any }))}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate">Фон</label>
                        <input
                          type="color"
                          className="mt-1 w-full h-10 border border-light-gray rounded"
                          value={(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).backgroundColor}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { backgroundColor: e.target.value } as any }))}
                        />
                      </div>
                    </div>

                    {(() => {
                      const p = getEffectiveProps(selectedEl, elementTab) as ButtonElementProps
                      const currentCss = (p as any).backgroundCss
                      const parsed = parseLinearGradient2(currentCss)
                      const enabled = !!String(currentCss || '').trim()
                      const from = parsed?.from ?? p.backgroundColor
                      const to = parsed?.to ?? '#0ea5e9'
                      const angle = parsed?.angle ?? 135

                      return (
                        <div className="rounded-xl border border-light-gray p-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="text-[11px] font-semibold text-slate">ГРАДИЕНТ</div>
                            <label className="flex items-center gap-2 text-xs text-slate">
                              <span>Вкл.</span>
                              <input
                                type="checkbox"
                                checked={enabled}
                                onChange={(e) => {
                                  const on = e.target.checked
                                  updateElement(selectedEl.id, (el) =>
                                    setPatch(el, elementTab, {
                                      props: on
                                        ? ({ backgroundCss: buildLinearGradient2(angle, from, to), backgroundColor: from } as any)
                                        : ({ backgroundCss: undefined } as any),
                                    })
                                  )
                                }}
                              />
                            </label>
                          </div>

                          {enabled ? (
                            <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <div>
                                <label className="text-xs font-semibold text-slate">Угол</label>
                                <input
                                  type="number"
                                  className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                                  value={angle}
                                  onChange={(e) => {
                                    const nextAngle = Number(e.target.value || 0)
                                    updateElement(selectedEl.id, (el) =>
                                      setPatch(el, elementTab, {
                                        props: { backgroundCss: buildLinearGradient2(nextAngle, from, to), backgroundColor: from } as any,
                                      })
                                    )
                                  }}
                                />
                              </div>
                              <div>
                                <label className="text-xs font-semibold text-slate">Цвет 1</label>
                                <input
                                  type="color"
                                  className="mt-1 w-full h-10 border border-light-gray rounded"
                                  value={from}
                                  onChange={(e) => {
                                    const nextFrom = e.target.value
                                    updateElement(selectedEl.id, (el) =>
                                      setPatch(el, elementTab, {
                                        props: { backgroundCss: buildLinearGradient2(angle, nextFrom, to), backgroundColor: nextFrom } as any,
                                      })
                                    )
                                  }}
                                />
                              </div>
                              <div>
                                <label className="text-xs font-semibold text-slate">Цвет 2</label>
                                <input
                                  type="color"
                                  className="mt-1 w-full h-10 border border-light-gray rounded"
                                  value={to}
                                  onChange={(e) => {
                                    const nextTo = e.target.value
                                    updateElement(selectedEl.id, (el) =>
                                      setPatch(el, elementTab, {
                                        props: { backgroundCss: buildLinearGradient2(angle, from, nextTo), backgroundColor: from } as any,
                                      })
                                    )
                                  }}
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="mt-2 text-xs text-slate">Включите, чтобы задать линейный градиент (CSS-only, экспортируется).</div>
                          )}
                        </div>
                      )
                    })()}

                    <div className="rounded-xl border border-light-gray p-3">
                      <div className="text-[11px] font-semibold text-slate mb-2">СОСТОЯНИЯ</div>

                      <label className="flex items-center justify-between gap-3 text-xs text-slate">
                        <span>Disabled</span>
                        <input
                          type="checkbox"
                          checked={!!(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).disabled}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { disabled: e.target.checked } as any }))}
                        />
                      </label>

                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="text-xs font-semibold text-slate">Hover: текст</label>
                          <input
                            type="color"
                            className="mt-1 w-full h-10 border border-light-gray rounded"
                            value={(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).hoverTextColor ?? (getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).textColor}
                            onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { hoverTextColor: e.target.value } as any }))}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate">Hover: фон</label>
                          <input
                            type="color"
                            className="mt-1 w-full h-10 border border-light-gray rounded"
                            value={(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).hoverBackgroundColor ?? (getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).backgroundColor}
                            onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { hoverBackgroundColor: e.target.value } as any }))}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate">Active: текст</label>
                          <input
                            type="color"
                            className="mt-1 w-full h-10 border border-light-gray rounded"
                            value={(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).activeTextColor ?? (getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).textColor}
                            onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { activeTextColor: e.target.value } as any }))}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate">Active: фон</label>
                          <input
                            type="color"
                            className="mt-1 w-full h-10 border border-light-gray rounded"
                            value={(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).activeBackgroundColor ?? (getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).backgroundColor}
                            onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { activeBackgroundColor: e.target.value } as any }))}
                          />
                        </div>
                      </div>

                      {(() => {
                        const p = getEffectiveProps(selectedEl, elementTab) as ButtonElementProps
                        const baseParsed = parseLinearGradient2((p as any).backgroundCss)

                        const hoverCss = (p as any).hoverBackgroundCss
                        const hoverParsed = parseLinearGradient2(hoverCss)
                        const hoverEnabled = !!String(hoverCss || '').trim()
                        const hoverFrom = hoverParsed?.from ?? baseParsed?.from ?? p.backgroundColor
                        const hoverTo = hoverParsed?.to ?? baseParsed?.to ?? '#0ea5e9'
                        const hoverAngle = hoverParsed?.angle ?? baseParsed?.angle ?? 135

                        const activeCss = (p as any).activeBackgroundCss
                        const activeParsed = parseLinearGradient2(activeCss)
                        const activeEnabled = !!String(activeCss || '').trim()
                        const activeFrom = activeParsed?.from ?? baseParsed?.from ?? p.backgroundColor
                        const activeTo = activeParsed?.to ?? baseParsed?.to ?? '#0ea5e9'
                        const activeAngle = activeParsed?.angle ?? baseParsed?.angle ?? 135

                        return (
                          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div className="rounded-xl border border-light-gray p-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="text-[11px] font-semibold text-slate">HOVER: ГРАДИЕНТ</div>
                                <label className="flex items-center gap-2 text-xs text-slate select-none">
                                  <input
                                    type="checkbox"
                                    checked={hoverEnabled}
                                    onChange={(e) => {
                                      const on = e.target.checked
                                      updateElement(selectedEl.id, (el) =>
                                        setPatch(el, elementTab, {
                                          props: on
                                            ? ({
                                                hoverBackgroundCss: buildLinearGradient2(hoverAngle, hoverFrom, hoverTo),
                                                hoverBackgroundColor: hoverFrom,
                                              } as any)
                                            : ({ hoverBackgroundCss: undefined } as any),
                                        })
                                      )
                                    }}
                                  />
                                  Вкл.
                                </label>
                              </div>

                              {hoverEnabled ? (
                                <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <div>
                                    <label className="text-xs font-semibold text-slate">Угол</label>
                                    <input
                                      type="number"
                                      className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                                      value={hoverAngle}
                                      onChange={(e) => {
                                        const nextAngle = Number(e.target.value || 0)
                                        updateElement(selectedEl.id, (el) =>
                                          setPatch(el, elementTab, {
                                            props: {
                                              hoverBackgroundCss: buildLinearGradient2(nextAngle, hoverFrom, hoverTo),
                                              hoverBackgroundColor: hoverFrom,
                                            } as any,
                                          })
                                        )
                                      }}
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs font-semibold text-slate">Цвет 1</label>
                                    <input
                                      type="color"
                                      className="mt-1 w-full h-10 border border-light-gray rounded"
                                      value={hoverFrom}
                                      onChange={(e) => {
                                        const nextFrom = e.target.value
                                        updateElement(selectedEl.id, (el) =>
                                          setPatch(el, elementTab, {
                                            props: {
                                              hoverBackgroundCss: buildLinearGradient2(hoverAngle, nextFrom, hoverTo),
                                              hoverBackgroundColor: nextFrom,
                                            } as any,
                                          })
                                        )
                                      }}
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs font-semibold text-slate">Цвет 2</label>
                                    <input
                                      type="color"
                                      className="mt-1 w-full h-10 border border-light-gray rounded"
                                      value={hoverTo}
                                      onChange={(e) => {
                                        const nextTo = e.target.value
                                        updateElement(selectedEl.id, (el) =>
                                          setPatch(el, elementTab, {
                                            props: {
                                              hoverBackgroundCss: buildLinearGradient2(hoverAngle, hoverFrom, nextTo),
                                              hoverBackgroundColor: hoverFrom,
                                            } as any,
                                          })
                                        )
                                      }}
                                    />
                                  </div>
                                </div>
                              ) : (
                                <div className="mt-2 text-xs text-slate">Если включить — фон Hover будет градиентом (CSS-only).</div>
                              )}
                            </div>

                            <div className="rounded-xl border border-light-gray p-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="text-[11px] font-semibold text-slate">ACTIVE: ГРАДИЕНТ</div>
                                <label className="flex items-center gap-2 text-xs text-slate select-none">
                                  <input
                                    type="checkbox"
                                    checked={activeEnabled}
                                    onChange={(e) => {
                                      const on = e.target.checked
                                      updateElement(selectedEl.id, (el) =>
                                        setPatch(el, elementTab, {
                                          props: on
                                            ? ({
                                                activeBackgroundCss: buildLinearGradient2(activeAngle, activeFrom, activeTo),
                                                activeBackgroundColor: activeFrom,
                                              } as any)
                                            : ({ activeBackgroundCss: undefined } as any),
                                        })
                                      )
                                    }}
                                  />
                                  Вкл.
                                </label>
                              </div>

                              {activeEnabled ? (
                                <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <div>
                                    <label className="text-xs font-semibold text-slate">Угол</label>
                                    <input
                                      type="number"
                                      className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                                      value={activeAngle}
                                      onChange={(e) => {
                                        const nextAngle = Number(e.target.value || 0)
                                        updateElement(selectedEl.id, (el) =>
                                          setPatch(el, elementTab, {
                                            props: {
                                              activeBackgroundCss: buildLinearGradient2(nextAngle, activeFrom, activeTo),
                                              activeBackgroundColor: activeFrom,
                                            } as any,
                                          })
                                        )
                                      }}
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs font-semibold text-slate">Цвет 1</label>
                                    <input
                                      type="color"
                                      className="mt-1 w-full h-10 border border-light-gray rounded"
                                      value={activeFrom}
                                      onChange={(e) => {
                                        const nextFrom = e.target.value
                                        updateElement(selectedEl.id, (el) =>
                                          setPatch(el, elementTab, {
                                            props: {
                                              activeBackgroundCss: buildLinearGradient2(activeAngle, nextFrom, activeTo),
                                              activeBackgroundColor: nextFrom,
                                            } as any,
                                          })
                                        )
                                      }}
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs font-semibold text-slate">Цвет 2</label>
                                    <input
                                      type="color"
                                      className="mt-1 w-full h-10 border border-light-gray rounded"
                                      value={activeTo}
                                      onChange={(e) => {
                                        const nextTo = e.target.value
                                        updateElement(selectedEl.id, (el) =>
                                          setPatch(el, elementTab, {
                                            props: {
                                              activeBackgroundCss: buildLinearGradient2(activeAngle, activeFrom, nextTo),
                                              activeBackgroundColor: activeFrom,
                                            } as any,
                                          })
                                        )
                                      }}
                                    />
                                  </div>
                                </div>
                              ) : (
                                <div className="mt-2 text-xs text-slate">Если включить — фон Active будет градиентом (CSS-only).</div>
                              )}
                            </div>
                          </div>
                        )
                      })()}

                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="text-xs font-semibold text-slate">Disabled: текст</label>
                          <input
                            type="color"
                            className="mt-1 w-full h-10 border border-light-gray rounded"
                            value={(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).disabledTextColor ?? (getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).textColor}
                            onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { disabledTextColor: e.target.value } as any }))}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate">Disabled: фон</label>
                          <input
                            type="color"
                            className="mt-1 w-full h-10 border border-light-gray rounded"
                            value={(getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).disabledBackgroundColor ?? (getEffectiveProps(selectedEl, elementTab) as ButtonElementProps).backgroundColor}
                            onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { disabledBackgroundColor: e.target.value } as any }))}
                          />
                        </div>
                      </div>
                    </div>
                  </>
                ) : null}

                {selectedEl.type === 'shape' ? (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-slate">Цвет</label>
                      <input
                        type="color"
                        className="mt-1 w-full h-10 border border-light-gray rounded"
                        value={(getEffectiveProps(selectedEl, elementTab) as ShapeElementProps).fill}
                        onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { fill: e.target.value } as any }))}
                      />
                    </div>

                    {(() => {
                      const p = getEffectiveProps(selectedEl, elementTab) as ShapeElementProps
                      const parsed = parseLinearGradient2((p as any).fillCss)
                      const enabled = !!parsed
                      const angle = parsed?.angle ?? 90
                      const from = parsed?.from ?? p.fill
                      const to = parsed?.to ?? '#ffffff'

                      return (
                        <div className="rounded-xl border border-light-gray p-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="text-[11px] font-semibold text-slate">ГРАДИЕНТ</div>
                            <label className="flex items-center gap-2 text-xs text-slate select-none">
                              <input
                                type="checkbox"
                                checked={enabled}
                                onChange={(e) => {
                                  const next = e.target.checked
                                  if (!next) {
                                    updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { fillCss: undefined } as any }))
                                    return
                                  }
                                  const base = p.fill || '#000000'
                                  updateElement(selectedEl.id, (el) =>
                                    setPatch(el, elementTab, {
                                      props: { fillCss: buildLinearGradient2(90, base, '#ffffff'), fill: base } as any,
                                    })
                                  )
                                }}
                              />
                              Вкл.
                            </label>
                          </div>

                          {enabled ? (
                            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <div>
                                <label className="text-xs font-semibold text-slate">Угол</label>
                                <input
                                  type="number"
                                  className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                                  value={angle}
                                  onChange={(e) => {
                                    const nextAngle = Number(e.target.value || 0)
                                    updateElement(selectedEl.id, (el) =>
                                      setPatch(el, elementTab, {
                                        props: { fillCss: buildLinearGradient2(nextAngle, from, to), fill: from } as any,
                                      })
                                    )
                                  }}
                                />
                              </div>
                              <div>
                                <label className="text-xs font-semibold text-slate">Цвет 1</label>
                                <input
                                  type="color"
                                  className="mt-1 w-full h-10 border border-light-gray rounded"
                                  value={from}
                                  onChange={(e) => {
                                    const nextFrom = e.target.value
                                    updateElement(selectedEl.id, (el) =>
                                      setPatch(el, elementTab, {
                                        props: { fillCss: buildLinearGradient2(angle, nextFrom, to), fill: nextFrom } as any,
                                      })
                                    )
                                  }}
                                />
                              </div>
                              <div>
                                <label className="text-xs font-semibold text-slate">Цвет 2</label>
                                <input
                                  type="color"
                                  className="mt-1 w-full h-10 border border-light-gray rounded"
                                  value={to}
                                  onChange={(e) => {
                                    const nextTo = e.target.value
                                    updateElement(selectedEl.id, (el) =>
                                      setPatch(el, elementTab, {
                                        props: { fillCss: buildLinearGradient2(angle, from, nextTo), fill: from } as any,
                                      })
                                    )
                                  }}
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="mt-2 text-xs text-slate">Включите, чтобы задать линейный градиент (CSS-only, экспортируется).</div>
                          )}
                        </div>
                      )
                    })()}

                    {(() => {
                      const p = getEffectiveProps(selectedEl, elementTab) as ShapeElementProps
                      const opacity = Number.isFinite(p.opacity as any) ? Number(p.opacity) : 100
                      const blur = Number.isFinite(p.blur as any) ? Number(p.blur) : 0
                      const glass = !!p.glass
                      const backdropBlur = Number.isFinite(p.backdropBlur as any) ? Number(p.backdropBlur) : 14
                      return (
                        <>
                          <div>
                            <label className="text-xs font-semibold text-slate">Прозрачность (%)</label>
                            <div className="mt-1 flex items-center gap-2">
                              <input
                                type="range"
                                min={0}
                                max={100}
                                className="flex-1"
                                value={opacity}
                                onChange={(e) =>
                                  updateElement(selectedEl.id, (el) =>
                                    setPatch(el, elementTab, { props: { opacity: clamp(Number(e.target.value || 0), 0, 100) } as any })
                                  )
                                }
                              />
                              <input
                                type="number"
                                className="w-20 px-3 py-2 border border-light-gray rounded-lg text-sm"
                                value={opacity}
                                onChange={(e) =>
                                  updateElement(selectedEl.id, (el) =>
                                    setPatch(el, elementTab, { props: { opacity: clamp(Number(e.target.value || 0), 0, 100) } as any })
                                  )
                                }
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <label className="flex items-center gap-2 text-xs text-slate select-none">
                              <input
                                type="checkbox"
                                checked={glass}
                                onChange={(e) =>
                                  updateElement(selectedEl.id, (el) =>
                                    setPatch(el, elementTab, { props: { glass: e.target.checked } as any })
                                  )
                                }
                              />
                              Стекло (blur фона)
                            </label>
                            <div>
                              <label className="text-xs font-semibold text-slate">Blur фона (px)</label>
                              <input
                                type="number"
                                disabled={!glass}
                                className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm disabled:opacity-60"
                                value={backdropBlur}
                                onChange={(e) =>
                                  updateElement(selectedEl.id, (el) =>
                                    setPatch(el, elementTab, { props: { backdropBlur: clamp(Number(e.target.value || 0), 0, 40) } as any })
                                  )
                                }
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-xs font-semibold text-slate">Размытие фигуры (px)</label>
                            <input
                              type="number"
                              className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                              value={blur}
                              onChange={(e) =>
                                updateElement(selectedEl.id, (el) =>
                                  setPatch(el, elementTab, { props: { blur: clamp(Number(e.target.value || 0), 0, 40) } as any })
                                )
                              }
                            />
                          </div>
                        </>
                      )
                    })()}

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-semibold text-slate">Форма</label>
                        <select
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={(getEffectiveProps(selectedEl, elementTab) as ShapeElementProps).shape}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { shape: e.target.value } as any }))}
                        >
                          <option value="rect">rect</option>
                          <option value="circle">circle</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate">Радиус</label>
                        <input
                          type="number"
                          className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                          value={(getEffectiveProps(selectedEl, elementTab) as ShapeElementProps).borderRadius}
                          onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { borderRadius: Number(e.target.value || 0) } as any }))}
                        />
                      </div>
                    </div>
                  </>
                ) : null}

                {selectedEl.type === 'icon' ? (
                  <>
                    {(() => {
                      const p = getEffectiveProps(selectedEl, elementTab) as IconElementProps
                      const iconClassRaw = String(p.iconClass || '')
                      const parts = iconClassRaw.split(/\s+/g).filter(Boolean)

                      const lucideToken = parts.find((x) => x.startsWith('lucide:'))
                      const style = (lucideToken
                        ? 'lucide'
                        : parts.find((x) => ['fas', 'far', 'fab', 'fal', 'fat', 'fad'].includes(x)) || 'fas') as string
                      const icon = (lucideToken || (parts.find((x) => x.startsWith('fa-')) || 'fa-star')) as string
                      const color = String(p.color || '#14532d')
                      const size = typeof (p as any).size === 'number' ? (p as any).size : undefined
                      return (
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-slate">Иконка</label>
                            <button
                              type="button"
                              className="px-3 py-2 rounded-lg border border-light-gray text-xs hover:bg-light-gray/50"
                              onClick={() =>
                                openIconPicker(icon, style, color, (nextIcon, nextStyle, nextColor, nextSize) => {
                                  updateElement(selectedEl.id, (el) =>
                                    setPatch(el, elementTab, {
                                      props: {
                                        iconClass:
                                          String(nextIcon || '').trim().startsWith('lucide:') || nextStyle === 'lucide'
                                            ? String(nextIcon || '').trim() || 'lucide:star'
                                            : `${nextStyle} ${nextIcon}`,
                                        color: nextColor,
                                        ...(typeof nextSize === 'number' || nextSize === null ? { size: nextSize ?? undefined } : null),
                                      } as any,
                                    })
                                  )
                                },
                                size)
                              }
                            >
                              Выбрать
                            </button>
                          </div>

                          <div className="mt-2 grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-xs font-semibold text-slate">Иконка (ref)</label>
                              <input
                                className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                                value={iconClassRaw}
                                onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { iconClass: e.target.value } as any }))}
                                placeholder="lucide:star или fas fa-star"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-slate">Цвет</label>
                              <input
                                type="color"
                                className="mt-1 w-full h-10 border border-light-gray rounded"
                                value={color}
                                onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { color: e.target.value } as any }))}
                              />
                            </div>
                          </div>
                        </div>
                      )
                    })()}

                    <div className="mt-3">
                      <label className="text-xs font-semibold text-slate">Размер (px)</label>
                      <input
                        type="number"
                        className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                        value={(getEffectiveProps(selectedEl, elementTab) as IconElementProps).size}
                        onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { size: Number(e.target.value || 0) } as any }))}
                      />
                    </div>
                  </>
                ) : null}

                {/* Common style controls (CSS-only, safe for export) */}
                <div className="pt-3 border-t border-light-gray">
                  <div className="text-[11px] font-semibold text-slate mb-2">СТИЛИ / ЭФФЕКТЫ</div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-slate">Поворот (°)</label>
                      <input
                        type="number"
                        className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                        value={Number((getEffectiveProps(selectedEl, elementTab) as any).rotate ?? 0)}
                        onChange={(e) =>
                          updateElement(selectedEl.id, (el) =>
                            setPatch(el, elementTab, { props: { rotate: Number(e.target.value || 0) } as any })
                          )
                        }
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate">Тень</label>
                      <select
                        className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                        value={String((getEffectiveProps(selectedEl, elementTab) as any).boxShadow ?? '')}
                        onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { boxShadow: e.target.value || undefined } as any }))}
                      >
                        <option value="">Нет</option>
                        <option value="0 8px 30px rgba(15,23,42,0.12)">Мягкая</option>
                        <option value="0 18px 45px rgba(15,23,42,0.18)">Сильная</option>
                        <option value="0 2px 10px rgba(15,23,42,0.18)">Сжатая</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-slate">Обводка (px)</label>
                      <input
                        type="number"
                        className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                        value={Number((getEffectiveProps(selectedEl, elementTab) as any).borderWidth ?? 0)}
                        onChange={(e) =>
                          updateElement(selectedEl.id, (el) =>
                            setPatch(el, elementTab, { props: { borderWidth: Number(e.target.value || 0) } as any })
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate">Стиль</label>
                      <select
                        className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                        value={String((getEffectiveProps(selectedEl, elementTab) as any).borderStyle ?? 'solid')}
                        onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { borderStyle: e.target.value as any } as any }))}
                      >
                        <option value="solid">Solid</option>
                        <option value="dashed">Dashed</option>
                        <option value="dotted">Dotted</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate">Цвет</label>
                      <input
                        type="color"
                        className="mt-1 w-full h-10 border border-light-gray rounded"
                        value={String((getEffectiveProps(selectedEl, elementTab) as any).borderColor ?? '#0f172a')}
                        onChange={(e) => updateElement(selectedEl.id, (el) => setPatch(el, elementTab, { props: { borderColor: e.target.value } as any }))}
                      />
                    </div>
                  </div>

                  {(selectedEl.type === 'button' || selectedEl.type === 'shape') ? (
                    <div className="mt-3">
                      <div className="text-[11px] font-semibold text-slate mb-2">ПРЕСЕТЫ (1 клик)</div>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          className={UI.smallBtn}
                          onClick={() =>
                            updateElement(selectedEl.id, (el) =>
                              setPatch(el, elementTab, {
                                props: {
                                  borderWidth: 2,
                                  borderStyle: 'solid',
                                  borderColor: '#0f172a',
                                  boxShadow: '',
                                } as any,
                              })
                            )
                          }
                        >
                          Outline
                        </button>
                        <button
                          type="button"
                          className={UI.smallBtn}
                          onClick={() =>
                            updateElement(selectedEl.id, (el) =>
                              setPatch(el, elementTab, {
                                props: {
                                  rotate: 0,
                                  boxShadow: undefined,
                                  borderWidth: 0,
                                  borderColor: undefined,
                                  borderStyle: 'solid',
                                  ...(selectedEl.type === 'button' ? { backgroundCss: undefined } : { fillCss: undefined }),
                                } as any,
                              })
                            )
                          }
                        >
                          Reset styles
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="pt-2 border-t border-light-gray flex items-center justify-between">
                  <button
                    type="button"
                    className="px-3 py-2 rounded-lg border border-light-gray text-xs hover:bg-light-gray/50"
                    onClick={() => updateElement(selectedEl.id, (el) => ({ ...el, hidden: !el.hidden }))}
                  >
                    {selectedEl.hidden ? 'Показать' : 'Скрыть'}
                  </button>
                  <button
                    type="button"
                    className="px-3 py-2 rounded-lg border border-light-gray text-xs hover:bg-light-gray/50"
                    onClick={() => updateElement(selectedEl.id, (el) => ({ ...el, locked: !el.locked }))}
                  >
                    {selectedEl.locked ? 'Разблок.' : 'Заблок.'}
                  </button>
                  <button
                    type="button"
                    className="px-3 py-2 rounded-lg border border-light-gray text-xs hover:bg-light-gray/50"
                    onClick={() => setElements(moveToEdge(data.elements || [], selectedEl.id, 'front'))}
                    title="На передний план"
                  >
                    <NbIcon icon="layers" size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
    </div>
  )
}
