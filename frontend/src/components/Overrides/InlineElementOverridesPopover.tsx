import { useEffect, useMemo, useRef, useState } from 'react'

import { getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { SchemaFieldRenderer } from '@/components/SchemaFields'
import NbIcon from '@/components/UI/NbIcon'
import { blockOverridesRegistry } from '@/overrides/blockOverridesRegistry'
import { useEditorStore } from '@/store/editorStore'
import type { SchemaField } from '@/types'
import { coerceLinkValue, normalizeLink } from '@/utils/linkContract'

type MinimalElementDef = {
  label: string
  fields: Record<string, SchemaField>
}

function inferElementDef(elementKey: string): MinimalElementDef {
  const key = String(elementKey || '').trim()
  const lower = key.toLowerCase()

  const looksLikeButton = /button|cta/.test(lower)
  const looksLikeSurface = /card|surface|band|container|panel|wrap|badge/.test(lower)
  const looksLikeMediaSurface = looksLikeSurface && /media|image|img|photo|video|cover|thumb|poster/.test(lower)

  if (looksLikeButton) {
    return {
      label: key || 'Кнопка',
      fields: {
        size: {
          type: 'select',
          label: 'Размер',
          default: '',
          options: [
            { label: 'По умолчанию', value: '' },
            { label: 'Маленькая', value: 'small' },
            { label: 'Средняя', value: 'medium' },
            { label: 'Большая', value: 'large' },
          ],
          quickOnCanvas: true,
        },
        bgColor: { type: 'color', label: 'Фон', default: '', quickOnCanvas: true },
        bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%', quickOnCanvas: true },
        textColor: { type: 'color', label: 'Текст', default: '', quickOnCanvas: true },
        link: { type: 'link', label: 'Ссылка', default: { kind: 'none' }, quickOnCanvas: true },
        radius: { type: 'number', label: 'Радиус', default: '', min: 0, max: 48, step: 1, unit: 'px', quickOnCanvas: true },
        borderColor: { type: 'color', label: 'Граница', default: '' },
      },
    }
  }

  if (looksLikeSurface) {
    return {
      label: key || 'Поверхность',
      fields: {
        bgColor: { type: 'color', label: 'Фон', default: '', quickOnCanvas: true },
        bgOpacity: { type: 'number', label: 'Прозрачность фона', default: '', min: 0, max: 100, step: 1, unit: '%', quickOnCanvas: true },
        borderColor: { type: 'color', label: 'Граница', default: '', quickOnCanvas: true },
        radius: { type: 'number', label: 'Радиус', default: '', min: 0, max: 48, step: 1, unit: 'px', quickOnCanvas: true },
        paddingX: { type: 'number', label: 'Паддинг X', default: '', min: 0, max: 240, step: 1, unit: 'px', quickOnCanvas: true },
        paddingY: { type: 'number', label: 'Паддинг Y', default: '', min: 0, max: 200, step: 1, unit: 'px', quickOnCanvas: true },
        shadow: {
          type: 'select',
          label: 'Тень',
          default: '',
          options: [
            { label: 'Как в блоке', value: '' },
            { label: 'Без тени', value: 'none' },
            { label: 'Nordic', value: 'nordic' },
            { label: 'Nordic (больше)', value: 'nordic-lg' },
          ],
          quickOnCanvas: true,
        },
        ...(looksLikeMediaSurface
          ? {
              mediaFit: {
                type: 'select',
                label: 'Fit (медиа)',
                default: 'cover',
                options: [
                  { label: 'Как в блоке', value: '' },
                  { label: 'Cover', value: 'cover' },
                  { label: 'Contain', value: 'contain' },
                  { label: 'Fill', value: 'fill' },
                  { label: 'None (реальный размер)', value: 'none' },
                ],
                quickOnCanvas: true,
              } satisfies SchemaField,

              mediaOpacity: {
                type: 'number',
                label: 'Opacity (медиа)',
                default: '',
                min: 0,
                max: 100,
                step: 1,
                unit: '%',
                quickOnCanvas: true,
              } satisfies SchemaField,

              mediaOverlayColor: {
                type: 'color',
                label: 'Overlay цвет',
                default: '',
                quickOnCanvas: true,
              } satisfies SchemaField,

              mediaOverlayOpacity: {
                type: 'number',
                label: 'Overlay α',
                default: '',
                min: 0,
                max: 100,
                step: 1,
                unit: '%',
                quickOnCanvas: true,
              } satisfies SchemaField,
            }
          : {}),
      },
    }
  }

  // Default: treat as text
  return {
    label: key || 'Текст',
    fields: {
      fontSizePx: { type: 'number', label: 'Размер', default: '', min: 8, max: 160, step: 1, unit: 'px', quickOnCanvas: true },
      color: { type: 'color', label: 'Цвет', default: '', quickOnCanvas: true },
      align: {
        type: 'select',
        label: 'Выравнивание',
        default: '',
        options: [
          { label: 'Как в блоке', value: '' },
          { label: 'Слева', value: 'left' },
          { label: 'По центру', value: 'center' },
          { label: 'Справа', value: 'right' },
        ],
        quickOnCanvas: true,
      },
      paddingY: { type: 'number', label: 'Паддинг Y', default: '', min: 0, max: 200, step: 1, unit: 'px', quickOnCanvas: true },
      paddingX: { type: 'number', label: 'Паддинг X', default: '', min: 0, max: 240, step: 1, unit: 'px' },
      weight: { type: 'number', label: 'Жирность', default: '', min: 100, max: 900, step: 50, quickOnCanvas: true },
      letterSpacing: {
        type: 'number',
        label: 'Межбуквенный интервал',
        default: '',
        min: -0.2,
        max: 0.2,
        step: 0.01,
        unit: 'em',
        quickOnCanvas: true,
      },
      lineHeight: { type: 'number', label: 'Межстрочный интервал', default: '', min: 0.8, max: 2, step: 0.05, quickOnCanvas: true },
    },
  }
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
      // Important UX: when user switches link kind (external/internal/file), the href can be empty
      // for a moment while typing/picking. We must not auto-prune the override, otherwise the
      // UI snaps back to "Без ссылки" immediately.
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

type AnchorPosition = { left: number; top: number; transform: string }

const OVERRIDES_POPOVER_POS_STORAGE_KEY = 'nb:overridesPopoverPos:v1'

function clampNumber(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

type PopoverPos = { left: number; top: number }
type PopoverPosSlots = { desktop?: PopoverPos; mobile?: PopoverPos }

function isValidPos(value: any): value is PopoverPos {
  const left = Number(value?.left)
  const top = Number(value?.top)
  return Number.isFinite(left) && Number.isFinite(top)
}

function readSavedPopoverPosSlots(): PopoverPosSlots {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(OVERRIDES_POPOVER_POS_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)

    // Backward compat: old format stored a single {left, top}.
    if (isValidPos(parsed)) {
      return { desktop: { left: Number(parsed.left), top: Number(parsed.top) }, mobile: { left: Number(parsed.left), top: Number(parsed.top) } }
    }

    const out: PopoverPosSlots = {}
    if (isValidPos(parsed?.desktop)) out.desktop = { left: Number(parsed.desktop.left), top: Number(parsed.desktop.top) }
    if (isValidPos(parsed?.mobile)) out.mobile = { left: Number(parsed.mobile.left), top: Number(parsed.mobile.top) }
    return out
  } catch {
    return {}
  }
}

function writeSavedPopoverPosSlots(slots: PopoverPosSlots) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(OVERRIDES_POPOVER_POS_STORAGE_KEY, JSON.stringify(slots))
  } catch {
    // ignore
  }
}

export default function InlineElementOverridesPopover() {
  const selectedOverrideElement = useEditorStore((s) => s.selectedOverrideElement)
  const clearOverrideElement = useEditorStore((s) => s.clearOverrideElement)
  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const updateBlock = useEditorStore((s) => s.updateBlock)
  const project = useEditorStore((s) => s.project)
  const currentPageId = useEditorStore((s) => s.currentPageId)
  const viewMode = useEditorStore((s) => ((s.project as any)?.viewMode === 'mobile' ? 'mobile' : 'desktop'))

  const [computedFontSizePx, setComputedFontSizePx] = useState<number | null>(null)

  const [anchor, setAnchor] = useState<AnchorPosition | null>(null)
  const [popoverSize, setPopoverSize] = useState<{ width: number; height: number }>({ width: 320, height: 220 })
  const popoverRef = useRef<HTMLDivElement | null>(null)
  const lastPointerDownTargetRef = useRef<EventTarget | null>(null)

  const [manualPos, setManualPos] = useState<PopoverPos | null>(null)
  const dragStateRef = useRef<null | { dx: number; dy: number; pointerId: number }>(null)
  const savedPosSlotsRef = useRef<PopoverPosSlots>({})

  useEffect(() => {
    savedPosSlotsRef.current = readSavedPopoverPosSlots()
  }, [])

  useEffect(() => {
    // When switching to a new element, keep the user's preferred position
    // (if they dragged it before). Otherwise fall back to auto-anchor.
    setManualPos((savedPosSlotsRef.current as any)?.[viewMode] || null)
    dragStateRef.current = null
  }, [selectedOverrideElement?.blockId, selectedOverrideElement?.elementKey, viewMode])

  useEffect(() => {
    // Switching desktop/mobile should switch the slot too.
    setManualPos((savedPosSlotsRef.current as any)?.[viewMode] || null)
    dragStateRef.current = null
  }, [viewMode])

  useEffect(() => {
    if (!manualPos) return
    if (typeof window === 'undefined') return

    const margin = 12
    const maxLeft = window.innerWidth - margin - popoverSize.width
    const maxTop = window.innerHeight - margin - popoverSize.height

    const nextLeft = clampNumber(manualPos.left, margin, maxLeft)
    const nextTop = clampNumber(manualPos.top, margin, maxTop)
    if (nextLeft === manualPos.left && nextTop === manualPos.top) return

    const next = { left: nextLeft, top: nextTop }
    savedPosSlotsRef.current = { ...(savedPosSlotsRef.current || {}), [viewMode]: next }
    writeSavedPopoverPosSlots(savedPosSlotsRef.current)
    setManualPos(next)
  }, [manualPos, popoverSize.width, popoverSize.height, viewMode])

  useEffect(() => {
    const el = popoverRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) setPopoverSize({ width: r.width, height: r.height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [selectedOverrideElement])

  useEffect(() => {
    const onPointerDownCapture = (e: PointerEvent) => {
      lastPointerDownTargetRef.current = e.target

      // Media clicks must open Media Gallery, not overrides popover.
      try {
        const target = e.target as HTMLElement | null
        if (target?.closest?.('[data-nb-media-path][data-nb-media-kind]')) return
      } catch {
        // ignore
      }

      // Open on-canvas: clicking any element marked with data-nb-override-key inside a block.
      // We intentionally do this in capture phase, without preventing default.
      try {
        const target = e.target as Element | null
        const popover = popoverRef.current
        if (popover && target && popover.contains(target)) return

        const el = target?.closest?.('[data-nb-override-key]') as HTMLElement | null
        if (!el) return

        const key = el.getAttribute('data-nb-override-key')
        if (!key) return

        const blockEl = el.closest?.('[data-block-id]') as HTMLElement | null
        const blockId = blockEl?.getAttribute('data-block-id')
        if (!blockId) return

        setOverrideElement(blockId, key)
      } catch {
        // ignore
      }
    }

    window.addEventListener('pointerdown', onPointerDownCapture, true)
    return () => window.removeEventListener('pointerdown', onPointerDownCapture, true)
  }, [setOverrideElement])

  const block = useMemo(() => {
    if (!selectedOverrideElement || !project) return null
    const { blockId } = selectedOverrideElement

    const globalHeaderBlock = (project as any)?.settings?.globalHeaderBlock
    if (globalHeaderBlock && globalHeaderBlock.id === blockId) return globalHeaderBlock

    const globalFooterBlock = (project as any)?.settings?.globalFooterBlock
    if (globalFooterBlock && globalFooterBlock.id === blockId) return globalFooterBlock

    const page = project.pages.find((p: any) => p.id === currentPageId)
    const found = page?.blocks?.find((b: any) => b.id === blockId)
    return found || null
  }, [selectedOverrideElement, project, currentPageId])

  const registry = useMemo(() => {
    if (!block) return null
    return (blockOverridesRegistry as any)[block.type] || null
  }, [block])

  const elementKey = selectedOverrideElement?.elementKey || ''

  const elements = useMemo(() => {
    if (!block) return {}
    const data = block.data

    const rawOverrides = data?.overrides && typeof data.overrides === 'object' ? (data.overrides as any) : {}
    const effectiveElements = getElementOverridesMapByView(rawOverrides, viewMode)

    // If a block has a normalize() function, we pass effective elements to it,
    // so it can keep legacy mapping, while still respecting mobile overrides.
    if (registry?.normalize) return registry.normalize({ ...(rawOverrides || {}), elements: effectiveElements })

    return effectiveElements && typeof effectiveElements === 'object' ? effectiveElements : {}
  }, [registry, block, viewMode])

  const elementDef = (registry?.elements?.[elementKey] as any) || inferElementDef(elementKey)

  const rawOverridesObj = (block?.data as any)?.overrides && typeof (block?.data as any)?.overrides === 'object' ? ((block?.data as any)?.overrides as any) : {}
  const rawDesktopElements = rawOverridesObj?.elements && typeof rawOverridesObj.elements === 'object' ? (rawOverridesObj.elements as Record<string, any>) : {}
  const rawMobileElements = rawOverridesObj?.elementsMobile && typeof rawOverridesObj.elementsMobile === 'object' ? (rawOverridesObj.elementsMobile as Record<string, any>) : {}

  const currentTargetOverrides = elementKey ? ((viewMode === 'mobile' ? rawMobileElements : rawDesktopElements)[elementKey] || {}) : {}
  const effectiveOverrides = elementKey ? (elements[elementKey] || {}) : {}

  const currentOverrides = elementKey ? (elements[elementKey] || {}) : {}
  const hasOverrides = elementKey ? Object.keys(currentOverrides).length > 0 : false

  useEffect(() => {
    if (!selectedOverrideElement) return

    const { blockId, elementKey } = selectedOverrideElement

    const updatePosition = () => {
      const margin = 12
      const gap = 10

      const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

      const setCenteredFallback = () => {
        const canvasEl = document.querySelector('main[data-view-mode]') as HTMLElement | null
        if (canvasEl) {
          const r = canvasEl.getBoundingClientRect()
          setAnchor({ left: r.left + r.width / 2, top: r.top + r.height / 2, transform: 'translate(-50%, -50%)' })
          return
        }
        setAnchor({ left: window.innerWidth / 2, top: window.innerHeight / 2, transform: 'translate(-50%, -50%)' })
      }

      const selector = `[data-block-id="${blockId}"] [data-nb-override-key="${elementKey}"]`
      const matches = Array.from(document.querySelectorAll(selector)) as HTMLElement[]
      if (matches.length) {
        const t = lastPointerDownTargetRef.current
        const node = (t && (t as any).nodeType ? (t as Node) : null) as Node | null

        const byPointer = node ? matches.find((m) => m.contains(node)) : undefined
        const visible = matches.find((m) => {
          const r = m.getBoundingClientRect()
          return r.width > 0 && r.height > 0
        })

        const el = byPointer || visible || matches[0]
        const rect = el.getBoundingClientRect()

        const maxLeft = window.innerWidth - margin - popoverSize.width / 2
        const minLeft = margin + popoverSize.width / 2
        const desiredLeft = rect.left + rect.width / 2
        const left = clamp(desiredLeft, minLeft, maxLeft)

        const preferAboveTop = rect.top - gap - popoverSize.height
        const belowTop = rect.bottom + gap
        const canFitAbove = preferAboveTop >= margin
        const canFitBelow = belowTop + popoverSize.height <= window.innerHeight - margin

        let top = preferAboveTop
        if (!canFitAbove && canFitBelow) top = belowTop
        if (!canFitAbove && !canFitBelow) top = clamp(rect.top - popoverSize.height / 2, margin, window.innerHeight - margin - popoverSize.height)

        setAnchor({ left, top, transform: 'translate(-50%, 0%)' })
        return
      }

      // Fallback: anchor to the last clicked element within the block.
      // This keeps the popover feeling "attached" even for legacy blocks without data-nb-override-key markup.
      try {
        const blockEl = document.querySelector(`[data-block-id="${blockId}"]`) as HTMLElement | null
        const t = lastPointerDownTargetRef.current
        const node = (t && (t as any).nodeType ? (t as Node) : null) as Node | null
        if (blockEl && node && blockEl.contains(node)) {
          const anchorEl = (node as any).getBoundingClientRect
            ? (node as HTMLElement)
            : (node as any).parentElement
              ? ((node as any).parentElement as HTMLElement)
              : null

          if (anchorEl && typeof anchorEl.getBoundingClientRect === 'function') {
            const rect = anchorEl.getBoundingClientRect()

            const maxLeft = window.innerWidth - margin - popoverSize.width / 2
            const minLeft = margin + popoverSize.width / 2
            const left = clamp(rect.left + rect.width / 2, minLeft, maxLeft)

            const preferAboveTop = rect.top - gap - popoverSize.height
            const belowTop = rect.bottom + gap
            const canFitAbove = preferAboveTop >= margin
            const canFitBelow = belowTop + popoverSize.height <= window.innerHeight - margin

            let top = preferAboveTop
            if (!canFitAbove && canFitBelow) top = belowTop
            if (!canFitAbove && !canFitBelow) top = clamp(rect.top - popoverSize.height / 2, margin, window.innerHeight - margin - popoverSize.height)

            setAnchor({ left, top, transform: 'translate(-50%, 0%)' })
            return
          }
        }
      } catch {
        // ignore
      }

      const blockEl = document.querySelector(`[data-block-id="${blockId}"]`) as HTMLElement | null
      if (blockEl) {
        const rect = blockEl.getBoundingClientRect()
        const maxLeft = window.innerWidth - margin - popoverSize.width / 2
        const minLeft = margin + popoverSize.width / 2
        const left = clamp(rect.left + rect.width / 2, minLeft, maxLeft)
        const top = clamp(rect.top + 8, margin, window.innerHeight - margin - popoverSize.height)
        setAnchor({ left, top, transform: 'translate(-50%, 0%)' })
        return
      }

      setCenteredFallback()
    }

    let raf = 0
    const schedule = () => {
      if (raf) return
      raf = window.requestAnimationFrame(() => {
        raf = 0
        updatePosition()
      })
    }

    const passive: AddEventListenerOptions = { passive: true }
    const canvasEl = document.querySelector('main[data-view-mode]') as HTMLElement | null
    const scrollContainer = (canvasEl?.closest?.('[data-nb-scroll-container]') as HTMLElement | null) || canvasEl
    const scrollTarget: HTMLElement | Window = scrollContainer || window

    schedule()
    scrollTarget.addEventListener('scroll', schedule as any, passive)
    window.addEventListener('resize', schedule, passive)
    return () => {
      scrollTarget.removeEventListener('scroll', schedule as any, passive)
      window.removeEventListener('resize', schedule, passive)
      if (raf) window.cancelAnimationFrame(raf)
    }
  }, [selectedOverrideElement, popoverSize.width, popoverSize.height, viewMode])

  useEffect(() => {
    if (!selectedOverrideElement) return

    const { blockId, elementKey } = selectedOverrideElement
    try {
      const selector = `[data-block-id="${blockId}"] [data-nb-override-key="${elementKey}"]`
      const matches = Array.from(document.querySelectorAll(selector)) as HTMLElement[]
      const el =
        matches.find((m) => {
          const r = m.getBoundingClientRect()
          return r.width > 0 && r.height > 0
        }) ||
        matches[0]

      if (!el) {
        setComputedFontSizePx(null)
        return
      }

      const raw = window.getComputedStyle(el).fontSize || ''
      const px = Number(String(raw).replace('px', '').trim())
      setComputedFontSizePx(Number.isFinite(px) ? px : null)
    } catch {
      setComputedFontSizePx(null)
    }
  }, [selectedOverrideElement?.blockId, selectedOverrideElement?.elementKey, viewMode])

  useEffect(() => {
    if (!selectedOverrideElement) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        clearOverrideElement()
      }
    }

    const onPointerDown = (e: MouseEvent) => {
      const popover = popoverRef.current
      if (!popover) return
      const target = e.target as Node | null
      if (target && popover.contains(target)) return

      // Если кликнули по выбранному элементу на холсте — не закрываем.
      try {
        const { blockId, elementKey } = selectedOverrideElement
        const selectedNode = document.querySelector(
          `[data-block-id="${blockId}"] [data-nb-override-key="${elementKey}"]`
        ) as HTMLElement | null
        if (selectedNode && target && selectedNode.contains(target)) return
      } catch {
        // ignore
      }

      clearOverrideElement()
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('mousedown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('mousedown', onPointerDown)
    }
  }, [selectedOverrideElement, clearOverrideElement])

  if (!selectedOverrideElement) return null
  if (!block || !elementDef) return null
  if (!anchor) return null

  const updateOverrides = (nextTarget: Record<string, any>) => {
    const cleaned = cleanOverrides(elementDef.fields, nextTarget)

    const nextDesktop = { ...rawDesktopElements }
    const nextMobile = { ...rawMobileElements }

    const target = viewMode === 'mobile' ? nextMobile : nextDesktop

    if (Object.keys(cleaned).length === 0) {
      delete target[elementKey]
    } else {
      target[elementKey] = cleaned
    }

    const nextOverrides: any = { ...(rawOverridesObj || {}), elements: nextDesktop }
    if (Object.keys(nextMobile).length > 0) nextOverrides.elementsMobile = nextMobile
    else delete nextOverrides.elementsMobile

    updateBlock(block.id, { overrides: nextOverrides })
  }

  const handleReset = () => {
    if (!hasOverrides) return
    const nextDesktop = { ...rawDesktopElements }
    const nextMobile = { ...rawMobileElements }
    const target = viewMode === 'mobile' ? nextMobile : nextDesktop
    delete target[elementKey]

    const nextOverrides: any = { ...(rawOverridesObj || {}), elements: nextDesktop }
    if (Object.keys(nextMobile).length > 0) nextOverrides.elementsMobile = nextMobile
    else delete nextOverrides.elementsMobile

    updateBlock(block.id, { overrides: nextOverrides })
  }

  const fieldsEntries = Object.entries((elementDef.fields || {}) as Record<string, SchemaField>) as Array<[
    string,
    SchemaField,
  ]>

  const fieldKeys = fieldsEntries.map(([k]) => k)
  const has = (k: string) => fieldKeys.includes(k)

  // UX contract for popover density:
  // - Text: keep Size + Color + core spacing/alignment visible by default
  // - Buttons: keep Link + Colors visible by default
  // - Surfaces: keep Background + Border + Radius visible by default
  const preferredOpenKeys: string[] = has('fontSizePx')
    ? ['fontSizePx', 'color', 'align', 'paddingX', 'paddingY', 'lineHeight']
    : has('link')
      ? ['link', 'size', 'bgColor', 'bgOpacity', 'textColor', 'paddingX', 'paddingY', 'radius']
      : has('bgColor')
        ? [
            'bgColor',
            'bgOpacity',
            'borderColor',
            'radius',
            'shadow',
            'paddingX',
            'paddingY',
            'mediaFit',
            'mediaOpacity',
            'mediaOverlayColor',
            'mediaOverlayOpacity',
          ]
        : []

  const openFields = preferredOpenKeys
    .filter((k) => has(k))
    .map((k) => fieldsEntries.find(([key]) => key === k)!)
    .filter(Boolean)

  // Remaining fields go to accordion “Дополнительно”.
  // If we couldn't infer anything, fall back to legacy MVP behavior.
  const fallbackOpen = fieldsEntries.slice(0, 2)
  const quickFields = openFields.length ? openFields : fallbackOpen
  const quickKeys = new Set(quickFields.map(([k]) => k))
  const extraFields = fieldsEntries.filter(([k]) => !quickKeys.has(k))

  const renderFields = (fields: Array<[string, SchemaField]>) => {
    const nodes: Array<JSX.Element> = []
    const fieldByKey = new Map(fields)
    const used = new Set<string>()

    for (const [fieldKey, field] of fields) {
      if (used.has(fieldKey)) continue

      // Pair Background Color + Opacity into 2 columns.
      if (fieldKey === 'bgColor' || fieldKey === 'bgOpacity') {
        const otherKey = fieldKey === 'bgColor' ? 'bgOpacity' : 'bgColor'
        const other = fieldByKey.get(otherKey)
        if (other && !used.has(otherKey)) {
          used.add('bgColor')
          used.add('bgOpacity')
          nodes.push(
            <div key="bgColorOpacity" className="grid grid-cols-2 gap-2">
              <SchemaFieldRenderer
                fieldKey="bgColor"
                field={(fieldByKey.get('bgColor') as SchemaField) || (field as any)}
                value={(effectiveOverrides as any)?.bgColor ?? ((fieldByKey.get('bgColor') as any)?.default ?? '')}
                onChange={(value) => updateOverrides({ ...currentTargetOverrides, bgColor: value })}
                uiVariant="compact"
              />
              <SchemaFieldRenderer
                fieldKey="bgOpacity"
                field={(fieldByKey.get('bgOpacity') as SchemaField) || (other as any)}
                value={(effectiveOverrides as any)?.bgOpacity ?? ((fieldByKey.get('bgOpacity') as any)?.default ?? '')}
                onChange={(value) => updateOverrides({ ...currentTargetOverrides, bgOpacity: value })}
                uiVariant="compact"
              />
            </div>
          )
          continue
        }
      }

      // Text size (fontSizePx): render as an on-canvas slider in px.
      if (fieldKey === 'fontSizePx' && field.type === 'number') {
        used.add(fieldKey)

        const rawValue = (effectiveOverrides as any)?.fontSizePx
        const min = typeof field.min === 'number' && Number.isFinite(field.min) ? field.min : 8
        const max = typeof field.max === 'number' && Number.isFinite(field.max) ? field.max : 160
        const step = typeof field.step === 'number' && Number.isFinite(field.step) ? field.step : 1

        const fallback = (() => {
          if (typeof computedFontSizePx === 'number' && Number.isFinite(computedFontSizePx)) return computedFontSizePx
          const d = Number((field as any).default)
          if (Number.isFinite(d) && d > 0) return d
          return 16
        })()

        const current = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : fallback
        const clamped = clampNumber(current, min, max)

        nodes.push(
          <div key="fontSizePx" className="rounded-lg border border-light-gray bg-white px-2 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="nb-sidebar-label mb-0 select-none">{field.label}</div>
              <div className="text-[11px] font-mono text-slate">{Math.round(clamped)}px</div>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={clamped}
              onChange={(e) => {
                const next = clampNumber(Number(e.target.value), min, max)
                updateOverrides({ ...currentTargetOverrides, fontSizePx: next })
              }}
              className="mt-2 w-full"
            />
          </div>
        )
        continue
      }

      // Pair common axis inputs into 2 columns (more Figma-like density).
      if (fieldKey === 'paddingX' || fieldKey === 'paddingY') {
        const otherKey = fieldKey === 'paddingX' ? 'paddingY' : 'paddingX'
        const other = fieldByKey.get(otherKey)
        if (other && !used.has(otherKey)) {
          used.add('paddingX')
          used.add('paddingY')
          nodes.push(
            <div key="paddingXY" className="grid grid-cols-2 gap-2">
              <SchemaFieldRenderer
                fieldKey="paddingX"
                field={(fieldByKey.get('paddingX') as SchemaField) || (field as any)}
                value={(effectiveOverrides as any)?.paddingX ?? ((fieldByKey.get('paddingX') as any)?.default ?? '')}
                onChange={(value) => updateOverrides({ ...currentTargetOverrides, paddingX: value })}
                uiVariant="compact"
              />
              <SchemaFieldRenderer
                fieldKey="paddingY"
                field={(fieldByKey.get('paddingY') as SchemaField) || (other as any)}
                value={(effectiveOverrides as any)?.paddingY ?? ((fieldByKey.get('paddingY') as any)?.default ?? '')}
                onChange={(value) => updateOverrides({ ...currentTargetOverrides, paddingY: value })}
                uiVariant="compact"
              />
            </div>
          )
          continue
        }
      }

      used.add(fieldKey)
      nodes.push(
        <SchemaFieldRenderer
          key={fieldKey}
          fieldKey={fieldKey}
          field={field}
          value={(effectiveOverrides as any)?.[fieldKey] ?? (field as any).default ?? ''}
          onChange={(value) => updateOverrides({ ...currentTargetOverrides, [fieldKey]: value })}
          uiVariant="compact"
        />
      )
    }

    return nodes
  }

  const handleDragPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    const popover = popoverRef.current
    if (!popover) return

    const rect = popover.getBoundingClientRect()
    dragStateRef.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top, pointerId: e.pointerId }
    setManualPos({ left: rect.left, top: rect.top })

    try {
      ;(e.currentTarget as any).setPointerCapture?.(e.pointerId)
    } catch {
      // ignore
    }

    e.preventDefault()
    e.stopPropagation()
  }

  const handleDragPointerMove = (e: React.PointerEvent) => {
    const st = dragStateRef.current
    if (!st || st.pointerId !== e.pointerId) return

    const margin = 12
    const maxLeft = window.innerWidth - margin - popoverSize.width
    const maxTop = window.innerHeight - margin - popoverSize.height
    const nextLeft = clampNumber(e.clientX - st.dx, margin, maxLeft)
    const nextTop = clampNumber(e.clientY - st.dy, margin, maxTop)
    setManualPos({ left: nextLeft, top: nextTop })

    e.preventDefault()
    e.stopPropagation()
  }

  const handleDragPointerUpOrCancel = (e: React.PointerEvent) => {
    const st = dragStateRef.current
    if (!st || st.pointerId !== e.pointerId) return
    dragStateRef.current = null

    // Persist the last manual position.
    if (manualPos && Number.isFinite(manualPos.left) && Number.isFinite(manualPos.top)) {
      const margin = 12
      const maxLeft = window.innerWidth - margin - popoverSize.width
      const maxTop = window.innerHeight - margin - popoverSize.height
      const safe = {
        left: clampNumber(manualPos.left, margin, maxLeft),
        top: clampNumber(manualPos.top, margin, maxTop),
      }
      savedPosSlotsRef.current = { ...(savedPosSlotsRef.current || {}), [viewMode]: safe }
      writeSavedPopoverPosSlots(savedPosSlotsRef.current)
      setManualPos(safe)
    }

    try {
      ;(e.currentTarget as any).releasePointerCapture?.(e.pointerId)
    } catch {
      // ignore
    }
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div
      ref={popoverRef}
      className="nb-overrides-popover fixed z-[85] w-[320px] rounded-xl border border-light-gray bg-white shadow-nordic p-2"
      style={{
        left: `${(manualPos ? manualPos.left : anchor.left)}px`,
        top: `${(manualPos ? manualPos.top : anchor.top)}px`,
        transform: manualPos ? 'translate(0%, 0%)' : anchor.transform,
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-label={`Переопределения: ${elementDef.label}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-slate tracking-wide">БЫСТРЫЕ ПРАВКИ</div>
          <div className="text-sm font-semibold text-night truncate">{elementDef.label}</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-light-gray bg-white text-slate hover:bg-light-gray/40 transition cursor-move"
            title="Перетащить"
            aria-label="Перетащить"
            onPointerDown={handleDragPointerDown}
            onPointerMove={handleDragPointerMove}
            onPointerUp={handleDragPointerUpOrCancel}
            onPointerCancel={handleDragPointerUpOrCancel}
          >
            <NbIcon icon="grip-horizontal" size={16} />
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={!hasOverrides}
            className={`h-8 w-8 inline-flex items-center justify-center rounded-lg border text-xs transition ${
              hasOverrides
                ? 'border-light-gray bg-white text-slate hover:text-red-600 hover:bg-light-gray/40'
                : 'border-light-gray/50 bg-white/60 text-slate/50 cursor-not-allowed'
            }`}
            title="Сбросить"
            aria-label="Сбросить"
          >
            <NbIcon icon="undo" size={16} />
          </button>
          <button
            type="button"
            onClick={clearOverrideElement}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-light-gray bg-white text-slate hover:bg-light-gray/40 transition"
            title="Закрыть"
            aria-label="Закрыть"
          >
            <NbIcon icon="fa-times" className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="mt-2 space-y-1.5">{renderFields(quickFields)}</div>

      {extraFields.length ? (
        <details className="mt-2 rounded-lg border border-light-gray bg-light-gray/20 p-2">
          <summary className="cursor-pointer select-none text-xs font-semibold text-slate">Дополнительно</summary>
          <div className="mt-2 space-y-1.5">{renderFields(extraFields)}</div>
        </details>
      ) : null}
    </div>
  )
}
