import { useEffect, useMemo, useRef, useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { EditableText } from '@/components/EditableText/EditableText'
import { normalizeLink, safeAnchorHref } from '@/utils/linkContract'
import { useDesignBlock01UiStore } from './uiStore'
import NbIcon from '@components/UI/NbIcon'
import type {
  Box,
  ButtonElementProps,
  DesignBlockData,
  DesignBreakpoint,
  DesignElement,
  ElementProps,
  IconElementProps,
  ImageElementProps,
  ShapeElementProps,
  TextElementProps,
} from './data'

type DragKind =
  | 'move'
  | 'resize-se'
  | 'resize-sw'
  | 'resize-ne'
  | 'resize-nw'
  | 'group-resize-se'
  | 'group-resize-sw'
  | 'group-resize-ne'
  | 'group-resize-nw'
  | 'group-resize-n'
  | 'group-resize-s'
  | 'group-resize-e'
  | 'group-resize-w'
  | 'group-rotate'

type GuideState = { x?: number; y?: number } | null

type MeasureLine = {
  x1: number
  y1: number
  x2: number
  y2: number
  label: string
  lx: number
  ly: number
}

const BP_WIDTH: Record<DesignBreakpoint, number> = {
  desktop: 1200,
  mobile: 390,
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

function cssEscapeString(s: string) {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

function normalizeFontFamilyList(fontFamily: unknown) {
  const raw = String(fontFamily ?? '').trim()
  if (!raw) return ''

  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)

  const normalized = parts.map((p) => {
    if (/^['"].*['"]$/.test(p)) return p
    // Names with spaces/special chars must be quoted (e.g. Playfair Display)
    if (/[^a-zA-Z0-9_-]/.test(p)) return `"${cssEscapeString(p)}"`
    return p
  })

  return normalized.join(', ')
}

function withFallbackFontFamily(fontFamily: unknown) {
  const ff = normalizeFontFamilyList(fontFamily)
  if (!ff) return ''
  // If already a list, keep it.
  if (ff.includes(',')) return ff
  // Add safe fallbacks to avoid unexpected serif/sans changes.
  return `${ff}, Inter, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif`
}

function sanitizeHtmlId(raw: unknown) {
  const s = String(raw ?? '')
  const cleaned = s.replace(/[^a-zA-Z0-9_-]/g, '_')
  const base = cleaned || 'nb-design-block'
  // CSS селектор вида `#${id}` не матчится, если id начинается с цифры (нужен escape).
  // Для статического экспорта проще гарантировать безопасный id.
  return /^[a-zA-Z_]/.test(base) ? base : `nb_${base}`
}

const isEditableTarget = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  if (!el) return false
  const tag = (el.tagName || '').toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true
  if ((el as any).isContentEditable) return true
  return false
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

function normalizeHexColor(input: unknown): string | null {
  const s = String(input || '').trim()
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase()
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    const r = s[1]
    const g = s[2]
    const b = s[3]
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase()
  }
  return null
}

function adjustHex(hex: string, amount: number): string {
  // amount in [-1..1], negative = darken
  const h = normalizeHexColor(hex)
  if (!h) return hex
  const r = parseInt(h.slice(1, 3), 16)
  const g = parseInt(h.slice(3, 5), 16)
  const b = parseInt(h.slice(5, 7), 16)
  const f = (c: number) => clamp(Math.round(c + 255 * amount), 0, 255)
  const toHex = (c: number) => c.toString(16).padStart(2, '0')
  return `#${toHex(f(r))}${toHex(f(g))}${toHex(f(b))}`
}

function exportCss(blockId: string, data: DesignBlockData) {
  const base = [
    `#${blockId}.nb-design { background: ${data.backgroundColor || 'var(--color-surface)'}; }`,
    `#${blockId} .nb-design-stage{ position:relative; width:100%; max-width:${BP_WIDTH.desktop}px; margin:0 auto; min-height:${data.minHeightDesktop}px; }`,
    `#${blockId} .nb-design-el{ position:absolute; box-sizing:border-box; }`,
    `#${blockId} .nb-design-text{ width:100%; height:100%; white-space:pre-wrap; }`,
    `#${blockId} .nb-design-btn{ display:flex; width:100%; height:100%; align-items:center; justify-content:center; text-decoration:none; box-sizing:border-box; user-select:none; cursor:pointer; transition:background 120ms ease, color 120ms ease, opacity 120ms ease; }`,
    `#${blockId} img.nb-design-img{ width:100%; height:100%; display:block; }`,
  ]

  const byBp = (bp: DesignBreakpoint) => {
    const lines: string[] = []
    if (bp === 'mobile') {
      lines.push(`#${blockId} .nb-design-stage{ max-width:${BP_WIDTH.mobile}px; min-height:${data.minHeightMobile}px; }`)
    }

    for (const el of data.elements || []) {
      const box = getEffectiveBox(el, bp)
      const props = getEffectiveProps(el, bp) as any
      const sel = `#${blockId} .el-${el.id}`

      const rotate = Number.isFinite(Number(props.rotate)) ? Number(props.rotate) : 0
      const borderWidth = Number.isFinite(Number(props.borderWidth)) ? Number(props.borderWidth) : 0
      const borderStyle = props.borderStyle || 'solid'
      const borderColor = props.borderColor || 'rgba(15,23,42,0.22)'

      lines.push(
        `${sel}{ left:${box.x}px; top:${box.y}px; width:${box.w}px; height:${box.h}px; z-index:${el.zIndex}; ${el.hidden ? 'display:none;' : ''} ${rotate ? `transform:rotate(${rotate}deg); transform-origin:center;` : ''} }`
      )

      if (el.type === 'text') {
        const ff = props.fontFamily ? `font-family:${withFallbackFontFamily(props.fontFamily)};` : ''
        const ls = props.letterSpacing != null ? `letter-spacing:${props.letterSpacing}px;` : ''
        const tt = props.textTransform ? `text-transform:${props.textTransform};` : ''
        const fs = props.fontStyle ? `font-style:${props.fontStyle};` : ''
        const td = props.textDecoration ? `text-decoration:${props.textDecoration};` : ''
        lines.push(`${sel} .nb-design-text{ ${ff} color:${props.color}; font-size:${props.fontSize}px; font-weight:${props.fontWeight}; line-height:${props.lineHeight}; ${ls} text-align:${props.textAlign}; ${tt} ${fs} ${td} }`)
      }
      if (el.type === 'image') {
        const borderCss = borderWidth > 0 ? `border:${borderWidth}px ${borderStyle} ${borderColor};` : ''
        const shadowCss = props.boxShadow ? `box-shadow:${props.boxShadow};` : ''
        lines.push(`${sel} img.nb-design-img{ object-fit:${props.objectFit}; border-radius:${props.borderRadius}px; ${borderCss} ${shadowCss} }`)
      }
      if (el.type === 'button') {
        const padX = (props.paddingX ?? 22) as number
        const padY = (props.paddingY ?? 14) as number
        const baseBg = (props.backgroundCss as string | undefined) ?? String(props.backgroundColor)
        const hoverBg =
          (props.hoverBackgroundCss as string | undefined) ??
          (props.hoverBackgroundColor as string | undefined) ??
          ((props.backgroundCss as string | undefined) ? baseBg : adjustHex(String(props.backgroundColor), -0.06))
        const hoverText = (props.hoverTextColor as string | undefined) ?? String(props.textColor)
        const activeBg =
          (props.activeBackgroundCss as string | undefined) ??
          (props.activeBackgroundColor as string | undefined) ??
          ((props.backgroundCss as string | undefined) ? baseBg : adjustHex(String(props.backgroundColor), -0.1))
        const activeText = (props.activeTextColor as string | undefined) ?? String(props.textColor)
        const disBg = (props.disabledBackgroundColor as string | undefined) ?? '#94a3b8'
        const disText = (props.disabledTextColor as string | undefined) ?? String(props.textColor)

        const bg = baseBg
        const borderCss = borderWidth > 0 ? `border:${borderWidth}px ${borderStyle} ${borderColor};` : ''
        const shadowCss = props.boxShadow ? `box-shadow:${props.boxShadow};` : ''

        lines.push(
          `${sel} .nb-design-btn{ color:${props.textColor}; background:${bg}; border-radius:${props.borderRadius}px; font-size:${props.fontSize}px; font-weight:${props.fontWeight}; padding:${padY}px ${padX}px; ${borderCss} ${shadowCss} }`
        )
        lines.push(`${sel} .nb-design-btn:hover{ background:${hoverBg}; color:${hoverText}; }`)
        lines.push(`${sel} .nb-design-btn:active{ background:${activeBg}; color:${activeText}; }`)
        lines.push(`${sel} .nb-design-btn[data-disabled="true"]{ pointer-events:none; cursor:default; opacity:0.7; background:${disBg}; color:${disText}; }`)
      }
      if (el.type === 'shape') {
        const radius = props.shape === 'circle' ? '9999px' : `${props.borderRadius}px`
        const opacity = Math.max(0, Math.min(100, Number.isFinite(props.opacity) ? Number(props.opacity) : 100)) / 100
        const blur = Math.max(0, Math.min(40, Number.isFinite(props.blur) ? Number(props.blur) : 0))
        const glass = !!props.glass
        const backdropBlur = Math.max(0, Math.min(40, Number.isFinite(props.backdropBlur) ? Number(props.backdropBlur) : 14))
        const glassCss = glass
          ? `backdrop-filter:blur(${backdropBlur}px) saturate(1.2); -webkit-backdrop-filter:blur(${backdropBlur}px) saturate(1.2); border:1px solid rgba(255,255,255,0.35); box-shadow:0 8px 30px rgba(15,23,42,0.12);`
          : ''
        const blurCss = blur > 0 ? `filter:blur(${blur}px);` : ''
        const fill = (props.fillCss as string | undefined) ?? String(props.fill)
        const borderCss = borderWidth > 0 ? `border:${borderWidth}px ${borderStyle} ${borderColor};` : ''
        const shadowCss = props.boxShadow ? `box-shadow:${props.boxShadow};` : ''
        lines.push(`${sel} .nb-design-shape{ width:100%; height:100%; background:${fill}; border-radius:${radius}; opacity:${opacity}; ${blurCss} ${glassCss} ${borderCss} ${shadowCss} }`)
      }
      if (el.type === 'icon') {
        lines.push(`${sel} .nb-design-icon{ width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:${props.color}; font-size:${props.size}px; }`)
      }
    }

    return lines
  }

  const desktop = byBp('desktop')
  const mobile = byBp('mobile')

  return [...base, ...desktop, `@media (max-width: 480px){${mobile.join('')}}`].join('\n')
}

function exportEditorButtonStatesCss(containerId: string, data: DesignBlockData, bp: DesignBreakpoint) {
  const lines: string[] = []
  for (const el of data.elements || []) {
    if (el.type !== 'button') continue
    const props = getEffectiveProps(el, bp) as any
    const sel = `#${containerId} .el-${el.id} .nb-design-btn`
    const baseBg = (props.backgroundCss as string | undefined) ?? String(props.backgroundColor)
    const hoverBg =
      (props.hoverBackgroundCss as string | undefined) ??
      (props.hoverBackgroundColor as string | undefined) ??
      ((props.backgroundCss as string | undefined) ? baseBg : adjustHex(String(props.backgroundColor), -0.06))
    const hoverText = (props.hoverTextColor as string | undefined) ?? String(props.textColor)
    const activeBg =
      (props.activeBackgroundCss as string | undefined) ??
      (props.activeBackgroundColor as string | undefined) ??
      ((props.backgroundCss as string | undefined) ? baseBg : adjustHex(String(props.backgroundColor), -0.1))
    const activeText = (props.activeTextColor as string | undefined) ?? String(props.textColor)
    const disBg = (props.disabledBackgroundColor as string | undefined) ?? '#94a3b8'
    const disText = (props.disabledTextColor as string | undefined) ?? String(props.textColor)
    // Editor uses inline styles for base button background/color, so :hover needs !important.
    lines.push(`${sel}:hover{ background:${hoverBg} !important; color:${hoverText} !important; }`)
    lines.push(`${sel}:active{ background:${activeBg} !important; color:${activeText} !important; }`)
    lines.push(`${sel}[data-disabled="true"]{ pointer-events:none; cursor:default; opacity:0.7; background:${disBg} !important; color:${disText} !important; }`)
  }
  return lines.join('\n')
}

function clampBoxToStage(box: Box, stageWidth: number, stageHeight: number): Box {
  const w = clamp(box.w, 8, stageWidth)
  const h = clamp(box.h, 8, Math.max(8, stageHeight))
  const x = clamp(box.x, 0, Math.max(0, stageWidth - w))
  const y = clamp(box.y, 0, Math.max(0, stageHeight - h))
  return { x, y, w, h }
}

function computeMeasureLines(stageWidth: number, stageHeight: number, moving: Box, others: Box[]): MeasureLine[] {
  const lines: MeasureLine[] = []

  const left = moving.x
  const right = moving.x + moving.w
  const top = moving.y
  const bottom = moving.y + moving.h
  const midX = moving.x + moving.w / 2
  const midY = moving.y + moving.h / 2

  const overlaps1D = (a1: number, a2: number, b1: number, b2: number) => Math.max(a1, b1) < Math.min(a2, b2)

  let bestLeft: { d: number; x1: number; x2: number; y: number } | null = null
  let bestRight: { d: number; x1: number; x2: number; y: number } | null = null

  for (const o of others) {
    const oLeft = o.x
    const oRight = o.x + o.w
    const oTop = o.y
    const oBottom = o.y + o.h
    if (!overlaps1D(top, bottom, oTop, oBottom)) continue

    if (oRight <= left) {
      const d = left - oRight
      if (d >= 0 && (!bestLeft || d < bestLeft.d)) bestLeft = { d, x1: oRight, x2: left, y: clamp(midY, Math.max(top, oTop) + 8, Math.min(bottom, oBottom) - 8) }
    }
    if (oLeft >= right) {
      const d = oLeft - right
      if (d >= 0 && (!bestRight || d < bestRight.d)) bestRight = { d, x1: right, x2: oLeft, y: clamp(midY, Math.max(top, oTop) + 8, Math.min(bottom, oBottom) - 8) }
    }
  }

  let bestTop: { d: number; y1: number; y2: number; x: number } | null = null
  let bestBottom: { d: number; y1: number; y2: number; x: number } | null = null

  for (const o of others) {
    const oLeft = o.x
    const oRight = o.x + o.w
    const oTop = o.y
    const oBottom = o.y + o.h
    if (!overlaps1D(left, right, oLeft, oRight)) continue

    if (oBottom <= top) {
      const d = top - oBottom
      if (d >= 0 && (!bestTop || d < bestTop.d)) bestTop = { d, y1: oBottom, y2: top, x: clamp(midX, Math.max(left, oLeft) + 8, Math.min(right, oRight) - 8) }
    }
    if (oTop >= bottom) {
      const d = oTop - bottom
      if (d >= 0 && (!bestBottom || d < bestBottom.d)) bestBottom = { d, y1: bottom, y2: oTop, x: clamp(midX, Math.max(left, oLeft) + 8, Math.min(right, oRight) - 8) }
    }
  }

  const stageLeft = left
  const stageRight = Math.max(0, stageWidth - right)
  const stageTop = top
  const stageBottom = Math.max(0, stageHeight - bottom)

  if (bestLeft) {
    lines.push({ x1: bestLeft.x1, y1: bestLeft.y, x2: bestLeft.x2, y2: bestLeft.y, label: `${Math.round(bestLeft.d)}px`, lx: (bestLeft.x1 + bestLeft.x2) / 2, ly: bestLeft.y - 14 })
  } else {
    lines.push({ x1: 0, y1: midY, x2: left, y2: midY, label: `${Math.round(stageLeft)}px`, lx: left / 2, ly: midY - 14 })
  }

  if (bestRight) {
    lines.push({ x1: bestRight.x1, y1: bestRight.y, x2: bestRight.x2, y2: bestRight.y, label: `${Math.round(bestRight.d)}px`, lx: (bestRight.x1 + bestRight.x2) / 2, ly: bestRight.y - 14 })
  } else {
    lines.push({ x1: right, y1: midY, x2: stageWidth, y2: midY, label: `${Math.round(stageRight)}px`, lx: (right + stageWidth) / 2, ly: midY - 14 })
  }

  if (bestTop) {
    lines.push({ x1: bestTop.x, y1: bestTop.y1, x2: bestTop.x, y2: bestTop.y2, label: `${Math.round(bestTop.d)}px`, lx: bestTop.x + 8, ly: (bestTop.y1 + bestTop.y2) / 2 - 8 })
  } else {
    lines.push({ x1: midX, y1: 0, x2: midX, y2: top, label: `${Math.round(stageTop)}px`, lx: midX + 8, ly: top / 2 - 8 })
  }

  if (bestBottom) {
    lines.push({ x1: bestBottom.x, y1: bestBottom.y1, x2: bestBottom.x, y2: bestBottom.y2, label: `${Math.round(bestBottom.d)}px`, lx: bestBottom.x + 8, ly: (bestBottom.y1 + bestBottom.y2) / 2 - 8 })
  } else {
    lines.push({ x1: midX, y1: bottom, x2: midX, y2: stageHeight, label: `${Math.round(stageBottom)}px`, lx: midX + 8, ly: (bottom + stageHeight) / 2 - 8 })
  }

  return lines.filter((l) => Math.hypot(l.x2 - l.x1, l.y2 - l.y1) >= 6)
}

function getCandidateXs(box: Box) {
  return [box.x, box.x + box.w / 2, box.x + box.w]
}

function getCandidateYs(box: Box) {
  return [box.y, box.y + box.h / 2, box.y + box.h]
}

export function DesignBlock01Editor(props: BlockRenderProps) {
  const { data: raw, onUpdate, blockId } = props
  const data = raw as DesignBlockData

  const layout: any = (props as any)?.layout || {}
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20

  const resolveUrl = useAssetUrlResolver()

  const isStaticExport = typeof window !== 'undefined' && !!(window as any).__NB_STATIC_EXPORT__

  const bp = useDesignBlock01UiStore((s) => s.bp)
  const setBp = useDesignBlock01UiStore((s) => s.setBp)
  const selectedId = useDesignBlock01UiStore((s) => s.selectedId)
  const selectedIds = useDesignBlock01UiStore((s) => s.selectedIds)
  const editingGroupId = useDesignBlock01UiStore((s) => s.editingGroupId)
  const editingTextId = useDesignBlock01UiStore((s) => s.editingTextId)
  const select = useDesignBlock01UiStore((s) => s.select)
  const setSelection = useDesignBlock01UiStore((s) => s.setSelection)
  const toggleSelect = useDesignBlock01UiStore((s) => s.toggleSelect)
  const clearSelection = useDesignBlock01UiStore((s) => s.clearSelection)
  const enterGroupEdit = useDesignBlock01UiStore((s) => s.enterGroupEdit)
  const exitGroupEdit = useDesignBlock01UiStore((s) => s.exitGroupEdit)
  const enterTextEdit = useDesignBlock01UiStore((s) => s.enterTextEdit)
  const exitTextEdit = useDesignBlock01UiStore((s) => s.exitTextEdit)
  const clipboard = useDesignBlock01UiStore((s) => s.clipboard)
  const setClipboard = useDesignBlock01UiStore((s) => s.setClipboard)

  const [guides, setGuides] = useState<GuideState>(null)
  const [measureLines, setMeasureLines] = useState<MeasureLine[]>([])
  const [snapModifierDown, setSnapModifierDown] = useState(false)
  const [contextMenu, setContextMenu] = useState<null | { x: number; y: number; targetId: string | null }>(null)

  const stageRef = useRef<HTMLDivElement | null>(null)
  const contextMenuRef = useRef<HTMLDivElement | null>(null)
  const stageHeightRef = useRef<number | null>(null)
  const dragRef = useRef<
    | null
    | {
        ids: string[]
        primaryId: string
        kind: DragKind
        startX: number
        startY: number
        startBoxes: Record<string, Box>

        // Group transforms
        groupStartBox?: Box
        startAngleRad?: number
        startRotates?: Record<string, number>
      }
  >(null)

  const stageWidth = BP_WIDTH[bp]
  const baseMinHeight = bp === 'desktop' ? data.minHeightDesktop : data.minHeightMobile

  const tempStageMinHeight = (() => {
    if (isStaticExport) return null
    if (!props.isSelected) return null
    const v = (props.layout as any)?.__nbTempStageMinHeight
    const n = typeof v === 'number' ? v : v != null ? Number(v) : NaN
    return Number.isFinite(n) && n > 0 ? n : null
  })()

  const minHeight = tempStageMinHeight ?? baseMinHeight

  const snapToGrid = data.snapToGrid ?? true
  const gridSize = Math.max(2, Number(data.gridSize ?? 8))
  const snapThreshold = Math.max(0, Number(data.snapThreshold ?? 6))
  const showGuides = data.showGuides ?? true
  const showColumnsGrid = data.showColumnsGrid ?? false

  const elementsSorted = useMemo(() => {
    return [...(data.elements || [])].sort((a, b) => a.zIndex - b.zIndex)
  }, [data.elements])

  const selectedEl = useMemo(() => {
    if (!selectedId) return null
    return (data.elements || []).find((e) => e.id === selectedId) || null
  }, [data.elements, selectedId])

  const selectedElements = useMemo(() => {
    if (!selectedIds.length) return []
    const set = new Set(selectedIds)
    return (data.elements || []).filter((e) => set.has(e.id))
  }, [data.elements, selectedIds])

  const selectedGroupBox = useMemo(() => {
    if (selectedElements.length < 2) return null
    const boxes = selectedElements.map((e) => getEffectiveBox(e, bp as any))
    const minX = boxes.reduce((m, b) => Math.min(m, b.x), Infinity)
    const minY = boxes.reduce((m, b) => Math.min(m, b.y), Infinity)
    const maxX = boxes.reduce((m, b) => Math.max(m, b.x + b.w), -Infinity)
    const maxY = boxes.reduce((m, b) => Math.max(m, b.y + b.h), -Infinity)
    if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) return null
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
  }, [bp, selectedElements])

  const uidGroup = () => `grp_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`
  const groupSelection = () => {
    if (!selectedIds.length || selectedIds.length < 2) return
    const gid = uidGroup()
    updateElements(selectedIds, (el) => ({ ...el, groupId: gid }))
  }

  const ungroupSelection = () => {
    if (!selectedIds.length) return
    updateElements(selectedIds, (el) => {
      const copy: any = { ...el }
      delete copy.groupId
      return copy
    })
  }

  const selectGroupOf = (id: string) => {
    const el = (data.elements || []).find((x) => x.id === id)
    const gid = (el as any)?.groupId
    if (!gid) return
    const ids = (data.elements || []).filter((x) => (x as any).groupId === gid).map((x) => x.id)
    setSelection(ids, id)
  }

  const selectGroupById = (gid: string, primaryId?: string | null) => {
    const ids = (data.elements || []).filter((x) => (x as any).groupId === gid).map((x) => x.id)
    setSelection(ids, primaryId && ids.includes(primaryId) ? primaryId : ids[0] ?? null)
  }

  const getGroupIdsByElementId = (id: string) => {
    const el = (data.elements || []).find((x) => x.id === id)
    const gid = (el as any)?.groupId
    if (!gid) return null
    const ids = (data.elements || []).filter((x) => (x as any).groupId === gid).map((x) => x.id)
    return { groupId: gid, ids }
  }

  const canUngroupCurrentSelection = useMemo(() => {
    if (selectedElements.length < 2) return false
    const gid = (selectedElements[0] as any).groupId
    if (!gid) return false
    return selectedElements.every((e) => (e as any).groupId === gid)
  }, [selectedElements])

  const updateElements = (ids: string[], updater: (el: DesignElement) => DesignElement) => {
    if (!onUpdate) return
    const set = new Set(ids)
    const next = (data.elements || []).map((e) => (set.has(e.id) ? updater(e) : e))
    onUpdate({ elements: next })
  }

  const stageHeight = useMemo(() => {
    const bottom = (data.elements || [])
      .map((el) => {
        const b = getEffectiveBox(el, bp as any)
        return b.y + b.h
      })
      .reduce((m, v) => Math.max(m, v), 0)
    return Math.max(minHeight, bottom + 24)
  }, [bp, data.elements, minHeight])

  useEffect(() => {
    stageHeightRef.current = stageHeight
  }, [stageHeight])

  const updateData = (patch: Partial<DesignBlockData>) => {
    if (!onUpdate) return
    onUpdate({ ...data, ...patch })
  }

  const updateElement = (id: string, updater: (el: DesignElement) => DesignElement) => {
    if (!onUpdate) return
    const next = (data.elements || []).map((e) => (e.id === id ? updater(e) : e))
    onUpdate({ ...data, elements: next })
  }

  const normalizeZ = (elements: DesignElement[]): DesignElement[] => {
    const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex)
    return sorted.map((el, i) => ({ ...el, zIndex: i + 1 }))
  }

  const normalizeZFromBottomOrder = (elementsBottomFirst: DesignElement[]): DesignElement[] => {
    return elementsBottomFirst.map((el, i) => ({ ...el, zIndex: i + 1 }))
  }

  const moveZ = (elements: DesignElement[], id: string, dir: 'up' | 'down'): DesignElement[] => {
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

  const moveToEdge = (elements: DesignElement[], id: string, edge: 'front' | 'back'): DesignElement[] => {
    const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex)
    const idx = sorted.findIndex((e) => e.id === id)
    if (idx < 0) return elements
    const copy = [...sorted]
    const [it] = copy.splice(idx, 1)
    if (edge === 'front') copy.push(it)
    else copy.unshift(it)
    return normalizeZFromBottomOrder(copy)
  }

  const copyElement = (id: string) => {
    const el = (data.elements || []).find((x) => x.id === id)
    if (!el) return
    setClipboard({ kind: 'design-block-01-element', element: el })
  }

  const duplicateElement = (id: string) => {
    if (!onUpdate) return
    const el = (data.elements || []).find((x) => x.id === id)
    if (!el) return
    const newId = `el_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`
    const offset = 16
    const maxZ = (data.elements || []).reduce((m, x) => Math.max(m, x.zIndex), 0)
    const srcBox = getEffectiveBox(el, bp as any)
    const copy: DesignElement = { ...el, id: newId, name: `${el.name} копия`, zIndex: maxZ + 1 }
    const patched = setPatch(copy, bp as any, { box: { x: srcBox.x + offset, y: srcBox.y + offset } })
    onUpdate({ ...data, elements: normalizeZ([...(data.elements || []), patched]) })
    select(newId)
  }

  const pasteElement = () => {
    if (!onUpdate) return
    if (!clipboard || clipboard.kind !== 'design-block-01-element') return
    const base = clipboard.element as DesignElement
    const newId = `el_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`
    const offset = 16
    const maxZ = (data.elements || []).reduce((m, x) => Math.max(m, x.zIndex), 0)
    const srcBox = getEffectiveBox(base, bp as any)
    const copy: DesignElement = { ...base, id: newId, name: `${base.name} копия`, zIndex: maxZ + 1 }
    const patched = setPatch(copy, bp as any, { box: { x: srcBox.x + offset, y: srcBox.y + offset } })
    onUpdate({ ...data, elements: normalizeZ([...(data.elements || []), patched]) })
    select(newId)
  }

  const deleteElement = (id: string) => {
    if (!onUpdate) return
    onUpdate({ ...data, elements: normalizeZ((data.elements || []).filter((x) => x.id !== id)) })
    if (selectedId === id) select(null)
  }

  const openContextMenu = (e: React.MouseEvent, targetId: string | null) => {
    e.preventDefault()
    e.stopPropagation()
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800
    const menuW = 240
    const x = clamp(e.clientX, 8, Math.max(8, vw - menuW - 8))
    const y = clamp(e.clientY, 8, Math.max(8, vh - 8))
    if (targetId) {
      // Right-click should not destroy an existing multi-selection.
      // If the target is within the current selection, keep all selectedIds and only update primary.
      if (selectedIds.length > 1) {
        if (selectedIds.includes(targetId)) {
          setSelection(selectedIds, targetId)
        } else {
          setSelection([targetId], targetId)
        }
      } else {
        select(targetId)
      }
    }
    setContextMenu({ x, y, targetId })
  }

  useEffect(() => {
    if (!contextMenu) return
    if (typeof window === 'undefined') return

    const raf = window.requestAnimationFrame(() => {
      const el = contextMenuRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const nextX = clamp(contextMenu.x, 8, Math.max(8, vw - rect.width - 8))
      const nextY = clamp(contextMenu.y, 8, Math.max(8, vh - rect.height - 8))
      if (nextX !== contextMenu.x || nextY !== contextMenu.y) {
        setContextMenu((prev) => (prev ? { ...prev, x: nextX, y: nextY } : prev))
      }
    })

    return () => window.cancelAnimationFrame(raf)
  }, [contextMenu])

  useEffect(() => {
    if (!contextMenu) return
    const onDown = () => setContextMenu(null)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null)
    }
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [contextMenu])

  useEffect(() => {
    if (isStaticExport) return
    // Shift is reserved for snapping. Alt/Option is reserved for duplicate-drag and group selection overrides.
    const onKey = (e: KeyboardEvent) => setSnapModifierDown(!!e.shiftKey)
    const onKeyUp = (e: KeyboardEvent) => setSnapModifierDown(!!e.shiftKey)
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [isStaticExport])

  const computeGuidesAndMaybeSnap = (id: string, rawNext: Box, kind: DragKind, shouldSnap: boolean) => {
    const others = (data.elements || []).filter((e) => e.id !== id).map((e) => getEffectiveBox(e, bp as any))

    const next = { ...rawNext }

    const stageCandidatesX = [0, stageWidth / 2, stageWidth]
    const stageCandidatesY = [0, stageHeight / 2, stageHeight]

    const otherCandidatesX: number[] = []
    const otherCandidatesY: number[] = []
    for (const b of others) {
      otherCandidatesX.push(...getCandidateXs(b))
      otherCandidatesY.push(...getCandidateYs(b))
    }

    const candidatesX = [...stageCandidatesX, ...otherCandidatesX]
    const candidatesY = [...stageCandidatesY, ...otherCandidatesY]

    const nextXs = getCandidateXs(next)
    const nextYs = getCandidateYs(next)

    const findBestDelta = (vals: number[], candidates: number[]) => {
      let best: { delta: number; guide: number } | null = null
      for (const v of vals) {
        for (const c of candidates) {
          const d = c - v
          const ad = Math.abs(d)
          if (ad <= snapThreshold && (!best || ad < Math.abs(best.delta))) best = { delta: d, guide: c }
        }
      }
      return best
    }

    const bestX = findBestDelta(nextXs, candidatesX)
    const bestY = findBestDelta(nextYs, candidatesY)

    const guidesNext: GuideState = showGuides ? { x: bestX?.guide, y: bestY?.guide } : null

    if (shouldSnap) {
      if (snapToGrid) {
        const snap = (v: number) => Math.round(v / gridSize) * gridSize
        if (kind === 'move') {
          next.x = snap(next.x)
          next.y = snap(next.y)
        } else {
          const right = next.x + next.w
          const bottom = next.y + next.h
          if (kind === 'resize-se') {
            next.w = Math.max(8, snap(right) - next.x)
            next.h = Math.max(8, snap(bottom) - next.y)
          }
          if (kind === 'resize-sw') {
            const snappedLeft = snap(next.x)
            const r = right
            next.x = snappedLeft
            next.w = Math.max(8, r - next.x)
            next.h = Math.max(8, snap(bottom) - next.y)
          }
          if (kind === 'resize-ne') {
            const b = bottom
            next.w = Math.max(8, snap(right) - next.x)
            next.y = snap(next.y)
            next.h = Math.max(8, b - next.y)
          }
          if (kind === 'resize-nw') {
            const r = right
            const b = bottom
            next.x = snap(next.x)
            next.y = snap(next.y)
            next.w = Math.max(8, r - next.x)
            next.h = Math.max(8, b - next.y)
          }
        }
      }

      if (bestX) {
        if (kind === 'move') next.x += bestX.delta
        else {
          const right = next.x + next.w
          if (kind === 'resize-sw' || kind === 'resize-nw') {
            next.x += bestX.delta
            next.w = Math.max(8, right - next.x)
          } else {
            next.w = Math.max(8, right + bestX.delta - next.x)
          }
        }
      }
      if (bestY) {
        if (kind === 'move') next.y += bestY.delta
        else {
          const bottom = next.y + next.h
          if (kind === 'resize-nw' || kind === 'resize-ne') {
            next.y += bestY.delta
            next.h = Math.max(8, bottom - next.y)
          } else {
            next.h = Math.max(8, bottom + bestY.delta - next.y)
          }
        }
      }
    }

    const clamped = clampBoxToStage(next, stageWidth, stageHeight)
    const measures = showGuides ? computeMeasureLines(stageWidth, stageHeight, clamped, others) : []

    return { next: clamped, guides: guidesNext, measureLines: measures }
  }

  const startDrag = (ids: string[], kind: DragKind, e: React.MouseEvent, primaryId?: string) => {
    if (!onUpdate) return
    const uniq = Array.from(new Set((ids || []).filter(Boolean)))
    const primary = primaryId && uniq.includes(primaryId) ? primaryId : uniq[0]
    if (!primary) return

    const elements = data.elements || []
    const picked = uniq
      .map((id) => elements.find((x) => x.id === id) || null)
      .filter(Boolean) as DesignElement[]
    const movable = picked.filter((el) => !el.locked)
    if (!movable.length) return

    // When resizing, only allow single-element interactions for now.
    if (kind !== 'move') {
      const only = elements.find((x) => x.id === primary)
      if (!only || only.locked) return
      select(primary)
      dragRef.current = {
        ids: [primary],
        primaryId: primary,
        kind,
        startX: e.clientX,
        startY: e.clientY,
        startBoxes: { [primary]: getEffectiveBox(only, bp as any) },
      }
      setGuides(null)
      setMeasureLines([])
      return
    }

    // Alt/Option-drag: duplicate selection and drag the copies (like Figma).
    // Preserves grouping by assigning new groupIds for duplicated groups.
    if (e.altKey) {
      const uidEl = () => `el_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`
      const maxZ = (elements || []).reduce((m, x) => Math.max(m, x.zIndex), 0)

      const groupRemap = new Map<string, string>()
      const idMap: Record<string, string> = {}

      const movableSorted = [...movable].sort((a, b) => a.zIndex - b.zIndex)
      const copies: DesignElement[] = movableSorted.map((src, idx) => {
        const newId = uidEl()
        idMap[src.id] = newId
        const srcGroupId = (src as any).groupId as string | undefined
        let nextGroupId: string | undefined = undefined
        if (srcGroupId) {
          if (!groupRemap.has(srcGroupId)) groupRemap.set(srcGroupId, uidGroup())
          nextGroupId = groupRemap.get(srcGroupId)
        }

        return {
          ...src,
          id: newId,
          name: `${src.name} копия`,
          zIndex: maxZ + idx + 1,
          groupId: nextGroupId,
          desktop: {
            box: { ...src.desktop.box },
            props: { ...(src.desktop.props as any) },
          },
          mobile: src.mobile
            ? {
                box: src.mobile.box ? { ...(src.mobile.box as any) } : undefined,
                props: src.mobile.props ? { ...(src.mobile.props as any) } : undefined,
              }
            : undefined,
        }
      })

      const nextElements = normalizeZ([...(elements || []), ...copies])
      onUpdate({ ...data, elements: nextElements })

      const copyIds = copies.map((c) => c.id)
      const copyPrimary = idMap[primary] ?? copyIds[0]

      // Drag uses the copied ids, but start boxes can be taken from the source geometry (identical at start).
      const startBoxes: Record<string, Box> = {}
      for (const src of movableSorted) {
        const nid = idMap[src.id]
        if (!nid) continue
        startBoxes[nid] = getEffectiveBox(src, bp as any)
      }

      setSelection(copyIds, copyPrimary)
      dragRef.current = {
        ids: Object.keys(startBoxes),
        primaryId: copyPrimary,
        kind,
        startX: e.clientX,
        startY: e.clientY,
        startBoxes,
      }
      setGuides(null)
      setMeasureLines([])
      return
    }

    // Keep selection in sync for group move.
    setSelection(uniq, primary)

    const startBoxes: Record<string, Box> = {}
    for (const el of movable) startBoxes[el.id] = getEffectiveBox(el, bp as any)

    dragRef.current = {
      ids: Object.keys(startBoxes),
      primaryId: primary,
      kind,
      startX: e.clientX,
      startY: e.clientY,
      startBoxes,
    }
    setGuides(null)
    setMeasureLines([])
  }

  useEffect(() => {
    if (isStaticExport) return

    const onMove = (e: MouseEvent) => {
      const active = dragRef.current
      if (!active) return
      if (!onUpdate) return

      // Group resize/rotate
      if (active.kind.startsWith('group-')) {
        const stageWidth = BP_WIDTH[bp]
        const stageHeight = stageHeightRef.current ?? (bp === 'desktop' ? data.minHeightDesktop : data.minHeightMobile)

        const stageRect = stageRef.current?.getBoundingClientRect() || null
        const localX = stageRect ? e.clientX - stageRect.left : 0
        const localY = stageRect ? e.clientY - stageRect.top : 0

        const dx = e.clientX - active.startX
        const dy = e.clientY - active.startY

        if (active.kind === 'group-rotate') {
          const gb = active.groupStartBox
          const startAngle = active.startAngleRad
          const startRotates = active.startRotates || {}
          if (!gb || startAngle == null) return
          const cx = gb.x + gb.w / 2
          const cy = gb.y + gb.h / 2
          const now = Math.atan2(localY - cy, localX - cx)
          let deltaDeg = ((now - startAngle) * 180) / Math.PI
          if (e.shiftKey) {
            const step = 15
            deltaDeg = Math.round(deltaDeg / step) * step
          }
          updateElements(active.ids, (el) => {
            const base = startRotates[el.id] ?? Number((getEffectiveProps(el, bp as any) as any).rotate ?? 0)
            const next = base + deltaDeg
            return setPatch(el, bp as any, { props: { rotate: Math.round(next * 10) / 10 } as any })
          })
          return
        }

        // group-resize
        const gb = active.groupStartBox
        if (!gb) return
        const minSize = 8
        let nextGroup: Box = { ...gb }
        if (active.kind === 'group-resize-se') {
          nextGroup = { x: gb.x, y: gb.y, w: Math.max(minSize, gb.w + dx), h: Math.max(minSize, gb.h + dy) }
        }
        if (active.kind === 'group-resize-sw') {
          const w = Math.max(minSize, gb.w - dx)
          nextGroup = { x: gb.x + (gb.w - w), y: gb.y, w, h: Math.max(minSize, gb.h + dy) }
        }
        if (active.kind === 'group-resize-ne') {
          const h = Math.max(minSize, gb.h - dy)
          nextGroup = { x: gb.x, y: gb.y + (gb.h - h), w: Math.max(minSize, gb.w + dx), h }
        }
        if (active.kind === 'group-resize-nw') {
          const w = Math.max(minSize, gb.w - dx)
          const h = Math.max(minSize, gb.h - dy)
          nextGroup = { x: gb.x + (gb.w - w), y: gb.y + (gb.h - h), w, h }
        }

        if (active.kind === 'group-resize-e') {
          nextGroup = { x: gb.x, y: gb.y, w: Math.max(minSize, gb.w + dx), h: gb.h }
        }
        if (active.kind === 'group-resize-w') {
          const w = Math.max(minSize, gb.w - dx)
          nextGroup = { x: gb.x + (gb.w - w), y: gb.y, w, h: gb.h }
        }
        if (active.kind === 'group-resize-s') {
          nextGroup = { x: gb.x, y: gb.y, w: gb.w, h: Math.max(minSize, gb.h + dy) }
        }
        if (active.kind === 'group-resize-n') {
          const h = Math.max(minSize, gb.h - dy)
          nextGroup = { x: gb.x, y: gb.y + (gb.h - h), w: gb.w, h }
        }

        const sx = gb.w ? nextGroup.w / gb.w : 1
        const sy = gb.h ? nextGroup.h / gb.h : 1

        updateElements(active.ids, (el) => {
          const baseBox = active.startBoxes[el.id]
          if (!baseBox) return el
          const relX = baseBox.x - gb.x
          const relY = baseBox.y - gb.y
          const scaled: Box = {
            x: Math.round(nextGroup.x + relX * sx),
            y: Math.round(nextGroup.y + relY * sy),
            w: Math.round(Math.max(minSize, baseBox.w * sx)),
            h: Math.round(Math.max(minSize, baseBox.h * sy)),
          }
          const clamped = clampBoxToStage(scaled, stageWidth, stageHeight)
          return setPatch(el, bp as any, { box: clamped })
        })
        return
      }

      const dx = e.clientX - active.startX
      const dy = e.clientY - active.startY

      const primaryBase = active.startBoxes[active.primaryId]
      if (!primaryBase) return

      let rawBox: Box = primaryBase
      if (active.kind === 'move') {
        rawBox = { ...primaryBase, x: primaryBase.x + dx, y: primaryBase.y + dy }
      } else {
        const right = primaryBase.x + primaryBase.w
        const bottom = primaryBase.y + primaryBase.h
        if (active.kind === 'resize-se') {
          rawBox = { x: primaryBase.x, y: primaryBase.y, w: primaryBase.w + dx, h: primaryBase.h + dy }
        }
        if (active.kind === 'resize-sw') {
          rawBox = { x: primaryBase.x + dx, y: primaryBase.y, w: right - (primaryBase.x + dx), h: primaryBase.h + dy }
        }
        if (active.kind === 'resize-ne') {
          rawBox = { x: primaryBase.x, y: primaryBase.y + dy, w: primaryBase.w + dx, h: bottom - (primaryBase.y + dy) }
        }
        if (active.kind === 'resize-nw') {
          rawBox = { x: primaryBase.x + dx, y: primaryBase.y + dy, w: right - (primaryBase.x + dx), h: bottom - (primaryBase.y + dy) }
        }
      }

      rawBox = {
        x: Math.round(rawBox.x),
        y: Math.round(rawBox.y),
        w: Math.round(rawBox.w),
        h: Math.round(rawBox.h),
      }

      const shouldSnap = !!(snapModifierDown && e.shiftKey)
      const snapped = computeGuidesAndMaybeSnap(active.primaryId, rawBox, active.kind, shouldSnap)
      setGuides(snapped.guides)
      setMeasureLines(snapped.measureLines)

      if (active.kind === 'move' && active.ids.length > 1) {
        const wantedPrimary = { ...primaryBase, x: primaryBase.x + dx, y: primaryBase.y + dy }
        const deltaX = snapped.next.x - wantedPrimary.x
        const deltaY = snapped.next.y - wantedPrimary.y
        updateElements(active.ids, (el) => {
          const baseBox = active.startBoxes[el.id]
          if (!baseBox) return el
          return setPatch(el, bp as any, { box: { ...baseBox, x: baseBox.x + dx + deltaX, y: baseBox.y + dy + deltaY } })
        })
      } else {
        updateElement(active.primaryId, (el) => setPatch(el, bp as any, { box: snapped.next }))
      }
    }

    const onUp = () => {
      if (dragRef.current) {
        setGuides(null)
        setMeasureLines([])
        setSnapModifierDown(false)
      }
      dragRef.current = null
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [bp, computeGuidesAndMaybeSnap, isStaticExport, onUpdate, snapModifierDown])

  // Hotkeys
  useEffect(() => {
    if (isStaticExport) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return

      const key = e.key

      // Escape: exit group-edit mode (if active) or clear selection.
      if (key === 'Escape') {
        e.preventDefault()
        if (editingGroupId) {
          const gid = editingGroupId
          exitGroupEdit()
          selectGroupById(gid, selectedId)
        } else {
          clearSelection()
        }
        setContextMenu(null)
        return
      }

      if (!selectedId) return
      const isMac = navigator.platform.toLowerCase().includes('mac')
      const mod = isMac ? e.metaKey : e.ctrlKey
      const step = e.shiftKey ? 10 : 1

      if (key === 'Enter') {
        const el = (data.elements || []).find((x) => x.id === selectedId)
        if (el && el.type === 'text' && !el.locked) {
          e.preventDefault()
          enterTextEdit(selectedId)
          return
        }
      }

      if (mod && (key === 'c' || key === 'C')) {
        e.preventDefault()
        copyElement(selectedId)
        return
      }

      if (mod && (key === 'v' || key === 'V')) {
        e.preventDefault()
        pasteElement()
        return
      }

      if (mod && (key === 'd' || key === 'D')) {
        e.preventDefault()
        duplicateElement(selectedId)
        return
      }

      // Lock / Hide
      if (mod && e.shiftKey && (key === 'l' || key === 'L')) {
        e.preventDefault()
        const ids = selectedIds.length ? selectedIds : [selectedId]
        updateElements(ids, (el) => ({ ...el, locked: !el.locked }))
        return
      }

      if (mod && e.shiftKey && (key === 'h' || key === 'H')) {
        e.preventDefault()
        const ids = selectedIds.length ? selectedIds : [selectedId]
        updateElements(ids, (el) => ({ ...el, hidden: !el.hidden }))
        return
      }

      if (key === 'Delete' || key === 'Backspace') {
        e.preventDefault()
        if (selectedIds.length > 1) {
          for (const id of selectedIds) deleteElement(id)
        } else {
          deleteElement(selectedId)
        }
        return
      }

      if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
        e.preventDefault()
        const ids = selectedIds.length ? selectedIds : [selectedId]
        const primary = selectedId
        const primaryEl = (data.elements || []).find((x) => x.id === primary)
        if (!primaryEl) return
        const b = getEffectiveBox(primaryEl, bp as any)
        const delta: Partial<Box> = {}
        if (key === 'ArrowLeft') delta.x = b.x - step
        if (key === 'ArrowRight') delta.x = b.x + step
        if (key === 'ArrowUp') delta.y = b.y - step
        if (key === 'ArrowDown') delta.y = b.y + step
        const rawNext = {
          ...b,
          x: delta.x ?? b.x,
          y: delta.y ?? b.y,
        }
        const snapped = computeGuidesAndMaybeSnap(primaryEl.id, rawNext, 'move', !!e.shiftKey)
        setGuides(snapped.guides)
        setMeasureLines(snapped.measureLines)
        window.clearTimeout((onKeyDown as any)._t)
        ;(onKeyDown as any)._t = window.setTimeout(() => {
          setGuides(null)
          setMeasureLines([])
        }, 180)

        const dx2 = snapped.next.x - b.x
        const dy2 = snapped.next.y - b.y
        updateElements(ids, (el) => {
          const bb = getEffectiveBox(el, bp as any)
          return setPatch(el, bp as any, { box: { ...bb, x: bb.x + dx2, y: bb.y + dy2 } })
        })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [bp, clearSelection, data.elements, editingGroupId, enterTextEdit, exitGroupEdit, isStaticExport, selectedId, selectedIds])

  const id = sanitizeHtmlId(blockId || 'nb-design-block')

  // Auto-focus the editable text node when entering text edit mode.
  useEffect(() => {
    if (isStaticExport) return
    if (!editingTextId) return
    if (typeof window === 'undefined') return

    const raf = window.requestAnimationFrame(() => {
      const el = document.querySelector(`#${id} .el-${editingTextId} .nb-design-text`) as HTMLElement | null
      if (!el) return
      el.focus()
      try {
        const sel = window.getSelection?.()
        if (sel) {
          sel.removeAllRanges()
          const range = document.createRange()
          range.selectNodeContents(el)
          sel.addRange(range)
        }
      } catch {
        // ignore
      }
    })

    return () => window.cancelAnimationFrame(raf)
  }, [editingTextId, id, isStaticExport])

  // Static export
  if (isStaticExport) {
    const css = exportCss(id, data)
    return (
      <section
        id={id}
        className="nb-design"
        style={{
          paddingTop,
          paddingRight,
          paddingBottom,
          paddingLeft,
        }}
      >
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <div className="nb-design-stage">
          {(data.elements || [])
            .slice()
            .sort((a, b) => a.zIndex - b.zIndex)
            .map((el) => {
              const props = getEffectiveProps(el, 'desktop') as any
              return (
                <div key={el.id} className={`nb-design-el el-${el.id}`}>
                  {el.type === 'text' ? <div className="nb-design-text">{(props as TextElementProps).text}</div> : null}
                  {el.type === 'image' ? <img className="nb-design-img" src={(props as ImageElementProps).src} alt={(props as ImageElementProps).alt} /> : null}
                  {el.type === 'button' ? (
                    (() => {
                      const p = props as ButtonElementProps
                      const isDisabled = !!p.disabled
                      const link = normalizeLink(p.link ?? p.href)
                      return (
                        <a
                          className="nb-design-btn"
                          data-disabled={isDisabled ? 'true' : undefined}
                          aria-disabled={isDisabled || undefined}
                          tabIndex={isDisabled ? -1 : 0}
                          href={safeAnchorHref(isDisabled ? '#' : link.href)}
                          target={!isDisabled ? link.target : undefined}
                          rel={!isDisabled ? link.rel : undefined}
                        >
                          {p.text}
                        </a>
                      )
                    })()
                  ) : null}
                  {el.type === 'shape' ? <div className="nb-design-shape" /> : null}
                  {el.type === 'icon' ? (
                    <div className="nb-design-icon">
                      <NbIcon icon={(props as IconElementProps).iconClass} size={Number((props as IconElementProps).size) || 24} />
                    </div>
                  ) : null}
                </div>
              )
            })}
        </div>
      </section>
    )
  }

  const ctxTarget = contextMenu?.targetId ? (data.elements || []).find((e) => e.id === contextMenu.targetId) || null : null

  const editorButtonStatesCss = exportEditorButtonStatesCss(id, data, bp as any)

  return (
    <section
      id={id}
      className="rounded-2xl border border-light-gray bg-white overflow-hidden relative"
      style={{
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
      }}
    >
      {editorButtonStatesCss ? <style dangerouslySetInnerHTML={{ __html: editorButtonStatesCss }} /> : null}
      <div className="relative p-3 bg-light-gray/40">
        <div className="overflow-auto">
          <div className="mx-auto bg-white rounded-xl shadow-sm border border-light-gray" style={{ width: stageWidth, minHeight, position: 'relative' }}>
            <div
              ref={stageRef}
              className="nb-design-stage"
              style={{
                position: 'relative',
                maxWidth: stageWidth,
                minHeight,
                height: stageHeight,
                background: data.backgroundColor || 'var(--color-surface)',
                backgroundImage:
                  snapToGrid && snapModifierDown
                    ? `linear-gradient(to right, rgba(15,23,42,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.06) 1px, transparent 1px)`
                    : undefined,
                backgroundSize: snapToGrid && snapModifierDown ? `${gridSize}px ${gridSize}px` : undefined,
              }}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) {
                  if (editingGroupId) {
                    const gid = editingGroupId
                    exitGroupEdit()
                    selectGroupById(gid, selectedId)
                  } else {
                    clearSelection()
                  }
                  setContextMenu(null)
                }
              }}
              onContextMenu={(e) => openContextMenu(e, null)}
            >
              {/* 12/3 columns grid */}
              {showColumnsGrid ? (
                <div
                  className="pointer-events-none absolute inset-0 z-[2]"
                  style={{
                    backgroundImage: `linear-gradient(to right, rgba(15,23,42,0.08) 1px, transparent 1px)`,
                    backgroundSize: `${stageWidth / (bp === 'desktop' ? 12 : 3)}px 100%`,
                  }}
                />
              ) : null}

              {/* Breakpoints (центр) */}
              <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-[5]">
                <div className="pointer-events-auto inline-flex rounded-full border border-light-gray bg-white/90 backdrop-blur px-1 py-1 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setBp('desktop')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-full transition ${bp === 'desktop' ? 'bg-night text-white' : 'text-slate hover:bg-light-gray/60'}`}
                    title={`Desktop (${BP_WIDTH.desktop}px)`}
                  >
                    <NbIcon icon="monitor" size={16} className="mr-2" />
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setBp('mobile')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-full transition ${bp === 'mobile' ? 'bg-night text-white' : 'text-slate hover:bg-light-gray/60'}`}
                    title="Mobile (390px)"
                  >
                    <NbIcon icon="smartphone" size={16} className="mr-2" />
                    Mobile
                  </button>
                </div>
              </div>

              {/* Guides */}
              {guides?.x != null ? <div className="pointer-events-none absolute top-0 bottom-0 w-px bg-pine/60" style={{ left: guides.x }} /> : null}
              {guides?.y != null ? <div className="pointer-events-none absolute left-0 right-0 h-px bg-pine/60" style={{ top: guides.y }} /> : null}

              {/* Measurements */}
              {measureLines.length ? (
                <div className="pointer-events-none absolute inset-0 z-[4]">
                  {measureLines.map((l, idx) => {
                    const isH = l.y1 === l.y2
                    const left = Math.min(l.x1, l.x2)
                    const top = Math.min(l.y1, l.y2)
                    const w = Math.abs(l.x2 - l.x1)
                    const h = Math.abs(l.y2 - l.y1)
                    return (
                      <div key={idx}>
                        <div className={`absolute ${isH ? 'h-px' : 'w-px'} bg-rose-500/80`} style={isH ? { left, top, width: w } : { left, top, height: h }} />
                        <div
                          className="absolute text-[10px] font-semibold text-rose-700 bg-white/90 border border-rose-200 rounded px-1 py-0.5"
                          style={{ left: l.lx, top: l.ly, transform: 'translate(-50%, -50%)' }}
                        >
                          {l.label}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : null}

              {/* Elements */}
              {elementsSorted.map((el) => {
                const box = getEffectiveBox(el, bp as any)
                const props = getEffectiveProps(el, bp as any) as any
                const selected = selectedIds.includes(el.id)
                const rotate = Number.isFinite(Number(props.rotate)) ? Number(props.rotate) : 0

                return (
                  <div
                    key={el.id}
                    className={`nb-design-el el-${el.id} ${el.locked ? 'opacity-95' : ''} ${selected ? 'cursor-move' : 'cursor-pointer'}`}
                    style={{
                      position: 'absolute',
                      left: box.x,
                      top: box.y,
                      width: box.w,
                      height: box.h,
                      zIndex: el.zIndex,
                      display: el.hidden ? 'none' : undefined,
                      transform: rotate ? `rotate(${rotate}deg)` : undefined,
                      transformOrigin: rotate ? 'center center' : undefined,
                    }}
                    onMouseDown={(e) => {
                      if (e.button !== 0) return
                      if (el.locked) return

                      const group = getGroupIdsByElementId(el.id)
                      const isInEditingGroup = !!(editingGroupId && group?.groupId === editingGroupId)

                      // If user clicks outside the currently edited group, exit group-edit mode.
                      if (editingGroupId && !isInEditingGroup) {
                        exitGroupEdit()
                      }

                      const isMac = navigator.platform.toLowerCase().includes('mac')
                      const mod = isMac ? e.metaKey : e.ctrlKey
                      const additive = !!(e.shiftKey || mod)
                      if (additive) {
                        e.preventDefault()
                        e.stopPropagation()
                        toggleSelect(el.id)
                        return
                      }

                      e.preventDefault()

                      // If element belongs to a group: click selects whole group; Alt-click selects only the element.
                      // In group-edit mode, clicks inside the active group should select elements normally.
                      if (group && !e.altKey && !isInEditingGroup) {
                        setSelection(group.ids, el.id)
                        startDrag(group.ids, 'move', e, el.id)
                        return
                      }

                      // If click is inside current multi-selection, keep it and drag the whole group.
                      if (selected && selectedIds.length > 1) {
                        setSelection(selectedIds, el.id)
                        startDrag(selectedIds, 'move', e, el.id)
                        return
                      }

                      select(el.id)
                      startDrag([el.id], 'move', e, el.id)
                    }}
                    onDoubleClick={(e) => {
                      if (el.locked) return
                      const gid = (el as any).groupId
                      const isInEditingGroup = !!(gid && editingGroupId && gid === editingGroupId)

                      // Text: double-click edits text (outside groups, or inside active group-edit mode).
                      if (el.type === 'text' && (!gid || isInEditingGroup)) {
                        e.preventDefault()
                        e.stopPropagation()
                        setSelection([el.id], el.id)
                        enterTextEdit(el.id)
                        return
                      }

                      // Otherwise: double-click enters group edit.
                      if (!gid) return
                      e.preventDefault()
                      e.stopPropagation()
                      enterGroupEdit(gid)
                      setSelection([el.id], el.id)
                    }}
                    onContextMenu={(e) => openContextMenu(e, el.id)}
                    title={el.locked ? 'Элемент заблокирован' : ''}
                    role="button"
                    tabIndex={0}
                  >
                    {el.type === 'text' ? (
                      (() => {
                        const p = props as TextElementProps
                        const enabled = !!editingTextId && editingTextId === el.id
                        return (
                          <EditableText
                            miniToolbar
                            dataNbOverrideKey="text"
                            as="div"
                            className="nb-design-text"
                            enabled={enabled}
                            multiline
                            value={p.text}
                            style={{
                              whiteSpace: 'pre-wrap',
                              fontFamily: withFallbackFontFamily(p.fontFamily) || undefined,
                              color: p.color,
                              fontSize: p.fontSize,
                              fontWeight: p.fontWeight,
                              lineHeight: p.lineHeight,
                              letterSpacing: (props as any).letterSpacing != null ? `${(props as any).letterSpacing}px` : undefined,
                              textAlign: p.textAlign,
                              textTransform: (props as any).textTransform,
                              fontStyle: (props as any).fontStyle,
                              textDecoration: (props as any).textDecoration,
                            }}
                            onCommit={(nextValue) => {
                              updateElement(el.id, (it) => setPatch(it, bp as any, { props: { text: nextValue } as any }))
                            }}
                            onExit={() => {
                              exitTextEdit()
                            }}
                          />
                        )
                      })()
                    ) : null}

                    {el.type === 'image' ? (
                      <img
                        className="nb-design-img"
                        src={resolveUrl((props as ImageElementProps).src)}
                        alt={(props as ImageElementProps).alt}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: (props as ImageElementProps).objectFit,
                          borderRadius: (props as ImageElementProps).borderRadius,
                          boxShadow: (props as any).boxShadow || undefined,
                          border:
                            Number((props as any).borderWidth) > 0
                              ? `${Number((props as any).borderWidth)}px ${(props as any).borderStyle || 'solid'} ${(props as any).borderColor || 'rgba(15,23,42,0.22)'}`
                              : undefined,
                        }}
                      />
                    ) : null}

                    {el.type === 'button' ? (
                      (() => {
                        const p = props as ButtonElementProps
                        const padX = p.paddingX ?? 22
                        const padY = p.paddingY ?? 14
                        const isDisabled = !!p.disabled
                        const disBg = p.disabledBackgroundColor ?? '#94a3b8'
                        const disText = p.disabledTextColor ?? p.textColor
                        const link = normalizeLink(p.link ?? p.href)
                        const baseBg = isDisabled ? disBg : p.backgroundColor
                        const baseText = isDisabled ? disText : p.textColor
                        return (
                          <a
                            className="nb-design-btn"
                            data-disabled={isDisabled ? 'true' : undefined}
                            aria-disabled={isDisabled || undefined}
                            tabIndex={isDisabled ? -1 : 0}
                            href={safeAnchorHref(isDisabled ? '#' : link.href)}
                            style={{
                              display: 'flex',
                              width: '100%',
                              height: '100%',
                              alignItems: 'center',
                              justifyContent: 'center',
                              textDecoration: 'none',
                              boxSizing: 'border-box',
                              userSelect: 'none',
                              cursor: isDisabled ? 'default' : 'pointer',
                              transition: 'background 120ms ease, color 120ms ease, opacity 120ms ease',
                              padding: `${padY}px ${padX}px`,
                              color: baseText,
                              background: (p as any).backgroundCss || baseBg,
                              borderRadius: p.borderRadius,
                              fontSize: p.fontSize,
                              fontWeight: p.fontWeight,
                              opacity: isDisabled ? 0.7 : 1,
                              boxShadow: (p as any).boxShadow || undefined,
                              border:
                                Number((p as any).borderWidth) > 0
                                  ? `${Number((p as any).borderWidth)}px ${(p as any).borderStyle || 'solid'} ${(p as any).borderColor || 'rgba(15,23,42,0.22)'}`
                                  : undefined,
                            }}
                            onClick={(e) => e.preventDefault()}
                          >
                            {p.text}
                          </a>
                        )
                      })()
                    ) : null}

                    {el.type === 'shape' ? (
                      <div
                        className="nb-design-shape"
                        style={{
                          width: '100%',
                          height: '100%',
                          background: (props as any).fillCss || (props as ShapeElementProps).fill,
                          borderRadius: (props as ShapeElementProps).shape === 'circle' ? 9999 : (props as ShapeElementProps).borderRadius,
                          opacity: Math.max(0, Math.min(100, Number.isFinite((props as any).opacity) ? Number((props as any).opacity) : 100)) / 100,
                          filter:
                            Math.max(0, Math.min(40, Number.isFinite((props as any).blur) ? Number((props as any).blur) : 0)) > 0
                              ? `blur(${Math.max(0, Math.min(40, Number.isFinite((props as any).blur) ? Number((props as any).blur) : 0))}px)`
                              : undefined,
                          backdropFilter: (props as any).glass
                            ? `blur(${Math.max(0, Math.min(40, Number.isFinite((props as any).backdropBlur) ? Number((props as any).backdropBlur) : 14))}px) saturate(1.2)`
                            : undefined,
                          WebkitBackdropFilter: (props as any).glass
                            ? `blur(${Math.max(0, Math.min(40, Number.isFinite((props as any).backdropBlur) ? Number((props as any).backdropBlur) : 14))}px) saturate(1.2)`
                            : undefined,
                          border:
                            Number((props as any).borderWidth) > 0
                              ? `${Number((props as any).borderWidth)}px ${(props as any).borderStyle || 'solid'} ${(props as any).borderColor || 'rgba(15,23,42,0.22)'}`
                              : (props as any).glass
                                ? '1px solid rgba(255,255,255,0.35)'
                                : undefined,
                          boxShadow: (props as any).boxShadow || ((props as any).glass ? '0 8px 30px rgba(15, 23, 42, 0.12)' : undefined),
                        }}
                      />
                    ) : null}

                    {el.type === 'icon' ? (
                      <div
                        className="nb-design-icon"
                        style={{
                          width: '100%',
                          height: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: (props as IconElementProps).color,
                          fontSize: (props as IconElementProps).size,
                        }}
                      >
                        <NbIcon icon={(props as IconElementProps).iconClass} size={Number((props as IconElementProps).size) || 24} />
                      </div>
                    ) : null}
                  </div>
                )
              })}

              {/* Selection frame + vertices */}
              {selectedIds.length > 1 ? (
                (() => {
                  const gb = selectedGroupBox
                  if (!gb) return null

                  const movableIds = selectedElements.filter((e) => !e.locked).map((e) => e.id)
                  const startGroupTransform = (kind: DragKind, e: React.MouseEvent) => {
                    if (!movableIds.length) return
                    if (!stageRef.current) return
                    const startBoxes: Record<string, Box> = {}
                    for (const id of movableIds) {
                      const el = (data.elements || []).find((x) => x.id === id)
                      if (!el) continue
                      startBoxes[id] = getEffectiveBox(el, bp as any)
                    }

                    const stageRect = stageRef.current.getBoundingClientRect()
                    const localX = e.clientX - stageRect.left
                    const localY = e.clientY - stageRect.top
                    const cx = gb.x + gb.w / 2
                    const cy = gb.y + gb.h / 2
                    const startAngleRad = Math.atan2(localY - cy, localX - cx)

                    const startRotates: Record<string, number> = {}
                    for (const id of movableIds) {
                      const el = (data.elements || []).find((x) => x.id === id)
                      if (!el) continue
                      const p = getEffectiveProps(el, bp as any) as any
                      startRotates[id] = Number.isFinite(Number(p.rotate)) ? Number(p.rotate) : 0
                    }

                    dragRef.current = {
                      ids: movableIds,
                      primaryId: selectedId || movableIds[0],
                      kind,
                      startX: e.clientX,
                      startY: e.clientY,
                      startBoxes,
                      groupStartBox: gb,
                      startAngleRad,
                      startRotates,
                    }
                    setGuides(null)
                    setMeasureLines([])
                  }

                  return (
                    <div className="pointer-events-none absolute z-[6]" style={{ left: gb.x, top: gb.y, width: gb.w, height: gb.h }}>
                      <div className="absolute inset-0 border-2 border-pine/80 border-dashed rounded-[2px] pointer-events-none" />

                      {/* Rotate handle */}
                      <div
                        className="pointer-events-auto absolute w-3 h-3 bg-white border border-pine rounded-full cursor-grab"
                        style={{ left: '50%', top: -22, transform: 'translateX(-50%)' }}
                        onMouseDown={(e) => {
                          if (e.button !== 0) return
                          e.preventDefault()
                          e.stopPropagation()
                          startGroupTransform('group-rotate', e)
                        }}
                        title="Rotate (Shift = шаг 15°)"
                      />
                      <div className="pointer-events-none absolute w-px bg-pine/70" style={{ left: '50%', top: -20, height: 18, transform: 'translateX(-50%)' }} />

                      {/* Group resize corners */}
                      {movableIds.length
                        ? ([
                            { kind: 'group-resize-nw' as const, x: 0, y: 0, c: 'cursor-nwse-resize' },
                            { kind: 'group-resize-ne' as const, x: 1, y: 0, c: 'cursor-nesw-resize' },
                            { kind: 'group-resize-sw' as const, x: 0, y: 1, c: 'cursor-nesw-resize' },
                            { kind: 'group-resize-se' as const, x: 1, y: 1, c: 'cursor-nwse-resize' },
                          ] as const).map((h) => (
                            <div
                              key={h.kind}
                              className={`pointer-events-auto absolute w-3 h-3 bg-white border border-pine rounded-sm ${h.c}`}
                              style={{
                                left: h.x === 0 ? -6 : undefined,
                                right: h.x === 1 ? -6 : undefined,
                                top: h.y === 0 ? -6 : undefined,
                                bottom: h.y === 1 ? -6 : undefined,
                              }}
                              onMouseDown={(e) => {
                                if (e.button !== 0) return
                                e.preventDefault()
                                e.stopPropagation()
                                startGroupTransform(h.kind, e)
                              }}
                              title="Resize group"
                            />
                          ))
                        : null}

                      {/* Group resize sides */}
                      {movableIds.length ? (
                        ([
                          { kind: 'group-resize-n' as const, left: '50%', top: -6, cursor: 'cursor-ns-resize', tx: '-50%' },
                          { kind: 'group-resize-s' as const, left: '50%', bottom: -6, cursor: 'cursor-ns-resize', tx: '-50%' },
                          { kind: 'group-resize-w' as const, left: -6, top: '50%', cursor: 'cursor-ew-resize', ty: '-50%' },
                          { kind: 'group-resize-e' as const, right: -6, top: '50%', cursor: 'cursor-ew-resize', ty: '-50%' },
                        ] as const).map((h) => (
                          <div
                            key={h.kind}
                            className={`pointer-events-auto absolute w-3 h-3 bg-white border border-pine rounded-sm ${h.cursor}`}
                            style={{
                              left: (h as any).left,
                              right: (h as any).right,
                              top: (h as any).top,
                              bottom: (h as any).bottom,
                              transform: `translate(${(h as any).tx || '0'}, ${(h as any).ty || '0'})`,
                            }}
                            onMouseDown={(e) => {
                              if (e.button !== 0) return
                              e.preventDefault()
                              e.stopPropagation()
                              startGroupTransform(h.kind, e)
                            }}
                            title="Resize group"
                          />
                        ))
                      ) : null}
                    </div>
                  )
                })()
              ) : selectedEl ? (
                (() => {
                  const b = getEffectiveBox(selectedEl, bp as any)
                  return (
                    <div className="pointer-events-none absolute z-[6]" style={{ left: b.x, top: b.y, width: b.w, height: b.h }}>
                      <div className="absolute inset-0 border-2 border-pine rounded-[2px] pointer-events-none" />

                      {!selectedEl.locked
                        ? ([
                            { kind: 'resize-nw' as const, x: 0, y: 0, c: 'cursor-nwse-resize' },
                            { kind: 'resize-ne' as const, x: 1, y: 0, c: 'cursor-nesw-resize' },
                            { kind: 'resize-sw' as const, x: 0, y: 1, c: 'cursor-nesw-resize' },
                            { kind: 'resize-se' as const, x: 1, y: 1, c: 'cursor-nwse-resize' },
                          ] as const).map((h) => (
                            <div
                              key={h.kind}
                              className={`pointer-events-auto absolute w-3 h-3 bg-white border border-pine rounded-sm ${h.c}`}
                              style={{
                                left: h.x === 0 ? -6 : undefined,
                                right: h.x === 1 ? -6 : undefined,
                                top: h.y === 0 ? -6 : undefined,
                                bottom: h.y === 1 ? -6 : undefined,
                              }}
                              onMouseDown={(e) => {
                                if (e.button !== 0) return
                                e.preventDefault()
                                e.stopPropagation()
                                startDrag([selectedEl.id], h.kind, e, selectedEl.id)
                              }}
                              title="Resize"
                            />
                          ))
                        : null}
                    </div>
                  )
                })()
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Context menu */}
      {contextMenu ? (
        <div className="fixed inset-0 z-[80]" onContextMenu={(e) => e.preventDefault()}>
          <div className="absolute inset-0" />
          <div
            ref={contextMenuRef}
            className="absolute w-[240px] max-h-[calc(100vh-16px)] overflow-auto rounded-xl border border-light-gray bg-white shadow-nordic-lg p-1"
            style={{ left: contextMenu.x, top: contextMenu.y }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {ctxTarget ? (
              <div className="px-3 pt-2 pb-1 text-[11px] font-semibold text-slate truncate">{ctxTarget.name}</div>
            ) : (
              <div className="px-3 pt-2 pb-1 text-[11px] font-semibold text-slate">Холст</div>
            )}

            <button
              type="button"
              className="w-full px-3 py-2 rounded-lg text-left text-sm text-night hover:bg-light-gray/60 transition flex items-center justify-between"
              onClick={() => {
                if (ctxTarget) copyElement(ctxTarget.id)
                setContextMenu(null)
              }}
              disabled={!ctxTarget}
            >
              <span>Копировать</span>
              <span className="text-[11px] text-slate">Ctrl+C</span>
            </button>

            <button
              type="button"
              className="w-full px-3 py-2 rounded-lg text-left text-sm text-night hover:bg-light-gray/60 transition flex items-center justify-between"
              onClick={() => {
                if (ctxTarget) duplicateElement(ctxTarget.id)
                setContextMenu(null)
              }}
              disabled={!ctxTarget}
            >
              <span>Дублировать</span>
              <span className="text-[11px] text-slate">Ctrl+D</span>
            </button>

            <button
              type="button"
              className="w-full px-3 py-2 rounded-lg text-left text-sm text-night hover:bg-light-gray/60 transition flex items-center justify-between"
              onClick={() => {
                pasteElement()
                setContextMenu(null)
              }}
              disabled={!clipboard || clipboard.kind !== 'design-block-01-element'}
            >
              <span>Вставить</span>
              <span className="text-[11px] text-slate">Ctrl+V</span>
            </button>

            <div className="my-1 h-px bg-light-gray" />

            <button
              type="button"
              className="w-full px-3 py-2 rounded-lg text-left text-sm text-night hover:bg-light-gray/60 transition"
              onClick={() => {
                if (ctxTarget) updateData({ elements: moveZ(data.elements || [], ctxTarget.id, 'up') })
                setContextMenu(null)
              }}
              disabled={!ctxTarget}
            >
              Поднять выше
            </button>
            <button
              type="button"
              className="w-full px-3 py-2 rounded-lg text-left text-sm text-night hover:bg-light-gray/60 transition"
              onClick={() => {
                if (ctxTarget) updateData({ elements: moveZ(data.elements || [], ctxTarget.id, 'down') })
                setContextMenu(null)
              }}
              disabled={!ctxTarget}
            >
              Опустить ниже
            </button>
            <button
              type="button"
              className="w-full px-3 py-2 rounded-lg text-left text-sm text-night hover:bg-light-gray/60 transition"
              onClick={() => {
                if (ctxTarget) updateData({ elements: moveToEdge(data.elements || [], ctxTarget.id, 'front') })
                setContextMenu(null)
              }}
              disabled={!ctxTarget}
            >
              На передний план
            </button>
            <button
              type="button"
              className="w-full px-3 py-2 rounded-lg text-left text-sm text-night hover:bg-light-gray/60 transition"
              onClick={() => {
                if (ctxTarget) updateData({ elements: moveToEdge(data.elements || [], ctxTarget.id, 'back') })
                setContextMenu(null)
              }}
              disabled={!ctxTarget}
            >
              На задний план
            </button>

            <div className="my-1 h-px bg-light-gray" />

            <button
              type="button"
              className="w-full px-3 py-2 rounded-lg text-left text-sm text-night hover:bg-light-gray/60 transition"
              onClick={() => {
                if (!ctxTarget) return
                updateElement(ctxTarget.id, (el) => ({ ...el, locked: !el.locked }))
                setContextMenu(null)
              }}
              disabled={!ctxTarget}
            >
              {ctxTarget?.locked ? 'Разблокировать' : 'Заблокировать'}
            </button>
            <button
              type="button"
              className="w-full px-3 py-2 rounded-lg text-left text-sm text-night hover:bg-light-gray/60 transition"
              onClick={() => {
                if (!ctxTarget) return
                updateElement(ctxTarget.id, (el) => ({ ...el, hidden: !el.hidden }))
                setContextMenu(null)
              }}
              disabled={!ctxTarget}
            >
              {ctxTarget?.hidden ? 'Показать' : 'Скрыть'}
            </button>

            <div className="my-1 h-px bg-light-gray" />

            {/* Grouping */}
            <button
              type="button"
              className="w-full px-3 py-2 rounded-lg text-left text-sm text-night hover:bg-light-gray/60 transition"
              onClick={() => {
                if (selectedIds.length > 1) {
                  groupSelection()
                } else if (ctxTarget?.groupId) {
                  selectGroupOf(ctxTarget.id)
                }
                setContextMenu(null)
              }}
              disabled={!(selectedIds.length > 1 || !!ctxTarget?.groupId)}
            >
              {selectedIds.length > 1 ? 'Сгруппировать' : 'Выбрать группу'}
            </button>

            <button
              type="button"
              className="w-full px-3 py-2 rounded-lg text-left text-sm text-night hover:bg-light-gray/60 transition"
              onClick={() => {
                if (selectedIds.length > 1 && canUngroupCurrentSelection) {
                  ungroupSelection()
                } else if (ctxTarget?.groupId) {
                  // Ungroup entire group of clicked element
                  const gid = ctxTarget.groupId
                  const ids = (data.elements || []).filter((e) => (e as any).groupId === gid).map((e) => e.id)
                  updateElements(ids, (el) => {
                    const copy: any = { ...el }
                    delete copy.groupId
                    return copy
                  })
                }
                setContextMenu(null)
              }}
              disabled={!( (selectedIds.length > 1 && canUngroupCurrentSelection) || !!ctxTarget?.groupId )}
            >
              Разгруппировать
            </button>

            <button
              type="button"
              className="w-full px-3 py-2 rounded-lg text-left text-sm text-rose-700 hover:bg-rose-50 transition flex items-center justify-between"
              onClick={() => {
                if (ctxTarget) deleteElement(ctxTarget.id)
                setContextMenu(null)
              }}
              disabled={!ctxTarget}
            >
              <span>Удалить</span>
              <span className="text-[11px] text-rose-600">Del</span>
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
