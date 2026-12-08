import React from 'react'
import { createPortal } from 'react-dom'
import { cleanInlineText } from '@/utils/inlineEdit'
import { ensureRichTextHtml, sanitizeRichTextHtml } from '@/utils/richText'
import {
  Bold,
  Italic,
  Underline,
  Link2,
  RemoveFormatting,
  Palette,
  Highlighter,
  Plus,
  Minus,
} from 'lucide-react'

const RECENT_TEXT_COLORS_STORAGE_KEY = 'nb_recent_text_colors_v1'
const RECENT_HIGHLIGHT_COLORS_STORAGE_KEY = 'nb_recent_highlight_colors_v1'
const RECENT_TEXT_COLORS_MAX = 5

// NOTE: separate list from text colors; used for highlight (background).
function readRecentHighlightColorsFromStorage(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_HIGHLIGHT_COLORS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    const normalized = parsed.map((v) => String(v || '').trim()).filter(Boolean)
    return Array.from(new Set(normalized)).slice(0, RECENT_TEXT_COLORS_MAX)
  } catch {
    return []
  }
}

function readRecentTextColorsFromStorage(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_TEXT_COLORS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    const normalized = parsed.map((v) => String(v || '').trim()).filter(Boolean)
    return Array.from(new Set(normalized)).slice(0, RECENT_TEXT_COLORS_MAX)
  } catch {
    return []
  }
}

type EditableTextProps<TTag extends React.ElementType> = {
  as?: TTag
  value?: string
  enabled?: boolean
  multiline?: boolean
  richText?: boolean
  miniToolbar?: boolean
  miniToolbarAlign?: 'start' | 'center'
  miniToolbarDensity?: 'compact' | 'full'
  className?: string
  style?: React.CSSProperties
  dataNbOverrideKey?: string
  onCommit?: (nextValue: string) => void
  onCommitHtml?: (nextHtml: string) => void
  onExit?: () => void
  onClick?: React.MouseEventHandler
  onMouseDown?: React.MouseEventHandler
}

type EditableHostProps = {
  Tag: React.ElementType
  elementRef: React.MutableRefObject<HTMLElement | null>
  className?: string
  style?: React.CSSProperties
  dataNbOverrideKey?: string
  enabled: boolean
  multiline: boolean
  canRichText: boolean
  value?: string
  setElementValueFromProps: (el: HTMLElement | null) => void
  saveSelectionRange: () => void
  updateToolbarPosition: () => void
  commitAndExit: () => void
  isNodeInsideToolbar: (node: Node | null) => boolean
  lastToolbarPointerDownAtRef: React.MutableRefObject<number>
  isEditingRef: React.MutableRefObject<boolean>
  setIsFocused: (v: boolean) => void
  setToolbarPos: (v: any) => void
  setIsColorPickerOpen: (v: boolean) => void
  canShowToolbar: boolean
  onClick?: React.MouseEventHandler
  onMouseDown?: React.MouseEventHandler
}

const EditableHost = React.memo(function EditableHost(props: EditableHostProps) {
  const {
    Tag,
    elementRef,
    className,
    style,
    dataNbOverrideKey,
    enabled,
    multiline,
    canRichText,
    value,
    setElementValueFromProps,
    saveSelectionRange,
    updateToolbarPosition,
    commitAndExit,
    isNodeInsideToolbar,
    lastToolbarPointerDownAtRef,
    isEditingRef,
    setIsFocused,
    setToolbarPos,
    setIsColorPickerOpen,
    canShowToolbar,
    onClick,
    onMouseDown,
  } = props

  const richTextHtmlFromProps = canRichText ? ensureRichTextHtml(String(value ?? '')) : ''
  const richTextHtmlForRender = canRichText
    ? isEditingRef.current && elementRef.current
      ? elementRef.current.innerHTML
      : richTextHtmlFromProps
    : ''

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        elementRef.current = node
      }}
      className={className}
      style={style}
      data-nb-override-key={dataNbOverrideKey}
      contentEditable={enabled}
      suppressContentEditableWarning
      onPointerDown={(e: React.PointerEvent) => {
        if (enabled) e.stopPropagation()
      }}
      onMouseDown={(e: React.MouseEvent) => {
        if (enabled) e.stopPropagation()
        onMouseDown?.(e)
      }}
      onClick={(e: React.MouseEvent) => {
        if (enabled) {
          e.preventDefault()
          e.stopPropagation()
        }
        onClick?.(e)
      }}
      onFocus={(e: React.FocusEvent) => {
        isEditingRef.current = true
        setIsFocused(true)
        setElementValueFromProps(e.currentTarget as unknown as HTMLElement)
        saveSelectionRange()
        if (canShowToolbar) {
          window.requestAnimationFrame(updateToolbarPosition)
        }
      }}
      onInput={() => {
        saveSelectionRange()
        if (canShowToolbar) window.requestAnimationFrame(updateToolbarPosition)
      }}
      onMouseUp={() => {
        saveSelectionRange()
        if (canShowToolbar) window.requestAnimationFrame(updateToolbarPosition)
      }}
      onKeyDown={(e: React.KeyboardEvent) => {
        if (!enabled) return
        if (!multiline && !canRichText && e.key === 'Enter') {
          e.preventDefault()
          ;(e.currentTarget as HTMLElement).blur()
          return
        }
        if (e.key === 'Escape') {
          e.preventDefault()
          const el = e.currentTarget as HTMLElement
          setElementValueFromProps(el)
          el.blur()
        }
      }}
      onBlur={(e: React.FocusEvent) => {
        if (!enabled) return

        // Don't exit if focus moved into miniToolbar (e.g. input[type=color]).
        const related = (e as any).relatedTarget as Node | null
        if (related && isNodeInsideToolbar(related)) {
          isEditingRef.current = true
          setIsFocused(true)
          if (canShowToolbar) window.requestAnimationFrame(updateToolbarPosition)
          return
        }

        // Fallback: some interactions (native color picker dialog) may not set relatedTarget.
        const now = Date.now()
        const wasToolbarInteraction = now - lastToolbarPointerDownAtRef.current < 1500
        if (wasToolbarInteraction) {
          isEditingRef.current = true
          setIsFocused(true)
          if (canShowToolbar) window.requestAnimationFrame(updateToolbarPosition)
          return
        }

        // Reset toolbar state and commit.
        setToolbarPos(null)
        setIsColorPickerOpen(false)
        commitAndExit()
      }}
      dangerouslySetInnerHTML={canRichText ? { __html: richTextHtmlForRender } : undefined}
    >
      {!canRichText ? value : null}
    </Tag>
  )
})

export function EditableText<TTag extends React.ElementType = 'div'>(props: EditableTextProps<TTag>) {
  const {
    as,
    value,
    enabled = false,
    multiline = false,
    richText,
    miniToolbar,
    miniToolbarAlign,
    miniToolbarDensity,
    className,
    style,
    dataNbOverrideKey,
    onCommit,
    onCommitHtml,
    onExit,
    onClick,
    onMouseDown,
  } = props

  const Tag = (as || 'div') as React.ElementType
  const tagName = typeof Tag === 'string' ? Tag.toLowerCase() : ''
  const isHeadingHost = tagName === 'h1' || tagName === 'h2' || tagName === 'h3' || tagName === 'h4' || tagName === 'h5' || tagName === 'h6'
  const elementRef = React.useRef<HTMLElement | null>(null)
  const selectionRangeRef = React.useRef<Range | null>(null)
  const isEditingRef = React.useRef(false)
  const toolbarRootRef = React.useRef<HTMLDivElement | null>(null)
  const toolbarExpandedRef = React.useRef<HTMLDivElement | null>(null)
  const toolbarColorPickerRef = React.useRef<HTMLDivElement | null>(null)
  const lastToolbarPointerDownAtRef = React.useRef(0)
  const lastAppliedTextColorRef = React.useRef<string | null>(null)
  const lastAppliedHighlightColorRef = React.useRef<string | null>(null)
  const hasActivatedToolbarRef = React.useRef(false)
  const pendingColorPreviewRef = React.useRef<string | null>(null)
  const colorPreviewRafRef = React.useRef<number | null>(null)
  const pendingHighlightPreviewRef = React.useRef<string | null>(null)
  const highlightPreviewRafRef = React.useRef<number | null>(null)
  const [isFocused, setIsFocused] = React.useState(false)
  const [toolbarPos, setToolbarPos] = React.useState<{ top: number; left: number; placement: 'top' | 'bottom' } | null>(null)
  const [isExpanded, setIsExpanded] = React.useState(miniToolbarDensity === 'full')
  const [isColorPickerOpen, setIsColorPickerOpen] = React.useState(false)
  const [isHighlightPickerOpen, setIsHighlightPickerOpen] = React.useState(false)
  const [recentTextColors, setRecentTextColors] = React.useState<string[]>(() => {
    return readRecentTextColorsFromStorage()
  })
  const [recentHighlightColors, setRecentHighlightColors] = React.useState<string[]>(() => {
    return readRecentHighlightColorsFromStorage()
  })

  const miniToolbarEffective = miniToolbar ?? Boolean(richText)
  const canRichText = Boolean(richText || miniToolbarEffective)
  const canShowToolbar = Boolean(enabled && miniToolbarEffective && canRichText)
  const canRunBlockCommands = Boolean(canRichText && !isHeadingHost)

  React.useEffect(() => {
    if (miniToolbarDensity === 'full') setIsExpanded(true)
  }, [miniToolbarDensity])

  // Keep recent colors consistent across multiple EditableText instances.
  React.useEffect(() => {
    if (!canShowToolbar || !isFocused) return
    setRecentTextColors(readRecentTextColorsFromStorage())
    setRecentHighlightColors(readRecentHighlightColorsFromStorage())
  }, [canShowToolbar, isFocused])

  const isNodeInsideToolbar = React.useCallback((node: Node | null): boolean => {
    if (!node) return false
    const root = toolbarRootRef.current
    const expanded = toolbarExpandedRef.current
    const picker = toolbarColorPickerRef.current
    return Boolean((root && root.contains(node)) || (expanded && expanded.contains(node)) || (picker && picker.contains(node)))
  }, [])

  const hasNonCollapsedSelectionInHost = React.useCallback((): boolean => {
    const host = elementRef.current
    if (!host) return false
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return false
    const range = sel.getRangeAt(0)
    if (!range || range.collapsed) return false

    const anchorNode = sel.anchorNode
    const focusNode = sel.focusNode
    if (!anchorNode || !focusNode) return false

    const anchorInside = host.contains(anchorNode)
    const focusInside = host.contains(focusNode)
    return Boolean(anchorInside || focusInside)
  }, [])

  const pushRecentTextColor = React.useCallback((color: string) => {
    const nextColor = String(color || '').trim()
    if (!nextColor) return

    setRecentTextColors((prev) => {
      const next = Array.from(new Set([nextColor, ...prev]))
        .map((c) => String(c || '').trim())
        .filter(Boolean)
        .slice(0, RECENT_TEXT_COLORS_MAX)
      try {
        window.localStorage.setItem(RECENT_TEXT_COLORS_STORAGE_KEY, JSON.stringify(next))
      } catch {
        void 0
      }
      return next
    })
  }, [])

  const pushRecentHighlightColor = React.useCallback((color: string) => {
    const nextColor = String(color || '').trim()
    if (!nextColor) return

    setRecentHighlightColors((prev) => {
      const next = Array.from(new Set([nextColor, ...prev]))
        .map((c) => String(c || '').trim())
        .filter(Boolean)
        .slice(0, RECENT_TEXT_COLORS_MAX)
      try {
        window.localStorage.setItem(RECENT_HIGHLIGHT_COLORS_STORAGE_KEY, JSON.stringify(next))
      } catch {
        void 0
      }
      return next
    })
  }, [])

  const commitAndExit = React.useCallback(() => {
    if (!enabled) return
    const el = elementRef.current
    if (!el) return

    isEditingRef.current = false
    hasActivatedToolbarRef.current = false
    setIsFocused(false)
    setToolbarPos(null)
    setIsColorPickerOpen(false)
    setIsHighlightPickerOpen(false)

    const nextValue = canRichText
      ? sanitizeRichTextHtml(el.innerHTML)
      : cleanInlineText(el.innerText, { multiline })
    const currentValue = canRichText
      ? sanitizeRichTextHtml(ensureRichTextHtml(String(value ?? '')))
      : cleanInlineText(String(value ?? ''), { multiline })

    if (nextValue !== currentValue) {
      onCommit?.(nextValue)
      onCommitHtml?.(nextValue)
    }
    onExit?.()
  }, [canRichText, enabled, multiline, onCommit, onCommitHtml, onExit, value])

  // Commit current DOM value without exiting editing.
  // Needed so miniToolbar actions (e.g. color/bold/link) persist even if user refreshes (F5)
  // before the editable loses focus.
  const commitFromDom = React.useCallback(() => {
    if (!enabled) return
    const el = elementRef.current
    if (!el) return

    const nextValue = canRichText
      ? sanitizeRichTextHtml(el.innerHTML)
      : cleanInlineText(el.innerText, { multiline })
    const currentValue = canRichText
      ? sanitizeRichTextHtml(ensureRichTextHtml(String(value ?? '')))
      : cleanInlineText(String(value ?? ''), { multiline })

    if (nextValue !== currentValue) {
      onCommit?.(nextValue)
      onCommitHtml?.(nextValue)
    }
  }, [canRichText, enabled, multiline, onCommit, onCommitHtml, value])

  // Close toolbar/popovers only when clicking outside editable + toolbars.
  // Must also commit even if focus is currently inside toolbar (e.g. input[type=color]).
  React.useEffect(() => {
    if (!canShowToolbar || !isFocused) return

    const onPointerDownCapture = (e: PointerEvent) => {
      const targetNode = e.target as Node | null
      if (!targetNode) return
      const host = elementRef.current
      if (host && host.contains(targetNode)) return
      if (isNodeInsideToolbar(targetNode)) return
      commitAndExit()
    }

    document.addEventListener('pointerdown', onPointerDownCapture, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDownCapture, true)
    }
  }, [canShowToolbar, commitAndExit, isFocused, isNodeInsideToolbar])

  const getSelectionRect = React.useCallback((): DOMRect | null => {
    const host = elementRef.current
    if (!host) return null
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return null

    const range = sel.getRangeAt(0)
    if (range.collapsed) return null
    const anchorNode = sel.anchorNode
    const focusNode = sel.focusNode
    if (!anchorNode || !focusNode) return null

    const anchorInside = host.contains(anchorNode)
    const focusInside = host.contains(focusNode)
    if (!anchorInside && !focusInside) return null

    const rects = range.getClientRects()
    const rect = rects.length > 0 ? rects[0] : range.getBoundingClientRect()
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      const hostRect = host.getBoundingClientRect()
      return hostRect
    }

    return rect
  }, [])

  const getSavedRangeRect = React.useCallback((): DOMRect | null => {
    const host = elementRef.current
    const range = selectionRangeRef.current
    if (!host || !range) return null
    try {
      if (!host.contains(range.startContainer) || !host.contains(range.endContainer)) return null
      const rects = range.getClientRects()
      const rect = rects.length > 0 ? rects[0] : range.getBoundingClientRect()
      if (!rect || (rect.width === 0 && rect.height === 0)) return host.getBoundingClientRect()
      return rect
    } catch {
      return null
    }
  }, [])

  const updateToolbarPosition = React.useCallback(() => {
    if (!canShowToolbar || !isEditingRef.current || !elementRef.current) {
      setToolbarPos(null)
      return
    }

    const hasSelection = hasNonCollapsedSelectionInHost()
    if (hasSelection) hasActivatedToolbarRef.current = true

    // If selection collapsed due to toolbar action (bold/italic/color/etc), keep toolbar visible
    // and anchor it to the last saved range (or host as a fallback). It should close only
    // when user clicks outside.
    if (!hasSelection && !hasActivatedToolbarRef.current) {
      setToolbarPos(null)
      return
    }

    if (!hasSelection && !selectionRangeRef.current) {
      setToolbarPos(null)
      return
    }

    const rect = (hasSelection ? getSelectionRect() : null) || getSavedRangeRect() || elementRef.current.getBoundingClientRect()
    const shouldUseCenter = miniToolbarAlign === 'center'
    const estimatedToolbarWidth = 248
    let left = shouldUseCenter ? rect.left + rect.width / 2 - estimatedToolbarWidth / 2 : rect.left
    left = Math.max(8, Math.min(left, window.innerWidth - estimatedToolbarWidth - 8))

    const toolbarHeight = isExpanded ? 40 : 36
    const topAbove = rect.top - toolbarHeight - 8
    if (topAbove > 8) {
      setToolbarPos({ top: topAbove, left, placement: 'top' })
      return
    }

    const topBelow = rect.bottom + 8
    setToolbarPos({ top: Math.min(topBelow, window.innerHeight - toolbarHeight - 8), left, placement: 'bottom' })
  }, [canShowToolbar, getSelectionRect, hasNonCollapsedSelectionInHost, isExpanded, miniToolbarAlign])

  const focusEditable = React.useCallback(() => {
    const el = elementRef.current
    if (!el) return
    el.focus()
  }, [])

  const saveSelectionRange = React.useCallback(() => {
    const host = elementRef.current
    if (!host) return
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return
    const range = sel.getRangeAt(0)
    const anchorNode = sel.anchorNode
    const focusNode = sel.focusNode
    if (!anchorNode || !focusNode) return
    if (!host.contains(anchorNode) && !host.contains(focusNode)) return

    // Important UX contract for miniToolbar:
    // when user selects text and applies formatting actions, browsers often collapse selection
    // (cursor caret) after execCommand. We still want subsequent actions (color/bold/italic/...)
    // to apply to the originally selected range without re-selecting.
    const next = range.cloneRange()
    if (next.collapsed) {
      const prev = selectionRangeRef.current
      if (prev && !prev.collapsed) return
    }

    selectionRangeRef.current = next
  }, [])

  const markToolbarInteraction = React.useCallback(() => {
    lastToolbarPointerDownAtRef.current = Date.now()
    saveSelectionRange()
  }, [saveSelectionRange])

  const restoreSelectionRange = React.useCallback(() => {
    const host = elementRef.current
    const range = selectionRangeRef.current
    if (!host || !range) return
    const sel = window.getSelection()
    if (!sel) return
    if (!host.contains(range.startContainer) || !host.contains(range.endContainer)) return
    sel.removeAllRanges()
    sel.addRange(range)
  }, [])

  const runCommand = React.useCallback(
    (command: string, valueArg?: string, opts?: { commit?: boolean }): boolean => {
      if (!enabled || !canRichText) return false
      const shouldCommit = opts?.commit !== false
      const preRange = selectionRangeRef.current ? selectionRangeRef.current.cloneRange() : null
      const preRangeNonCollapsed = preRange && !preRange.collapsed ? preRange : null
      restoreSelectionRange()
      const active = document.activeElement
      const activeInsideToolbar = active instanceof Node ? isNodeInsideToolbar(active) : false
      if (!activeInsideToolbar && active !== elementRef.current) {
        focusEditable()
        restoreSelectionRange()
      }
      let ok = false
      try {
        ok = Boolean(document.execCommand(command, false, valueArg))
      } catch {
        void 0
      }

      // Some execCommand implementations collapse selection. For predictable UX,
      // restore selection right after applying formatting (best-effort).
      if (preRangeNonCollapsed) {
        // Try sync restore first (helps when user clicks toolbar repeatedly).
        try {
          const host = elementRef.current
          const sel = window.getSelection()
          const current = sel && sel.rangeCount ? sel.getRangeAt(0) : null
          const collapsed = !current || current.collapsed
          if (host && sel && collapsed) {
            if (host.contains(preRangeNonCollapsed.startContainer) && host.contains(preRangeNonCollapsed.endContainer)) {
              sel.removeAllRanges()
              sel.addRange(preRangeNonCollapsed)
              selectionRangeRef.current = preRangeNonCollapsed.cloneRange()
            }
          }
        } catch {
          void 0
        }

        window.requestAnimationFrame(() => {
          try {
            const host = elementRef.current
            const sel = window.getSelection()
            if (!host || !sel) return
            if (!host.contains(preRangeNonCollapsed.startContainer) || !host.contains(preRangeNonCollapsed.endContainer)) return
            sel.removeAllRanges()
            sel.addRange(preRangeNonCollapsed)
            selectionRangeRef.current = preRangeNonCollapsed.cloneRange()
          } catch {
            void 0
          }
        })
      }

      // Keep the last *non-collapsed* selection so user can apply multiple actions in a row
      // (e.g. pick several colors) even if execCommand collapses the selection.
      if (hasNonCollapsedSelectionInHost()) {
        saveSelectionRange()
      } else if (preRangeNonCollapsed) {
        selectionRangeRef.current = preRangeNonCollapsed.cloneRange()
      }
      window.requestAnimationFrame(updateToolbarPosition)

      if (shouldCommit) {
        // Persist formatting changes immediately (no need to blur).
        // Use RAF to let execCommand update DOM first.
        window.requestAnimationFrame(commitFromDom)
      }

      return ok
    },
    [enabled, canRichText, focusEditable, isNodeInsideToolbar, restoreSelectionRange, saveSelectionRange, updateToolbarPosition, commitFromDom]
  )

  const extractExplicitColorFromRange = React.useCallback((range: Range | null): string | null => {
    if (!range) return null
    try {
      const frag = range.cloneContents()

      // 1) <font color="...">
      const fontEl = (frag as any)?.querySelector?.('font[color]') as HTMLElement | null
      const fontColor = fontEl?.getAttribute?.('color')
      if (fontColor && String(fontColor).trim()) return String(fontColor).trim()

      // 2) <span style="color: ...">
      const styledEl = (frag as any)?.querySelector?.('span[style],font[style]') as HTMLElement | null
      const styleColor = styledEl ? (styledEl as any).style?.color : null
      if (styleColor && String(styleColor).trim()) return String(styleColor).trim()
    } catch {
      void 0
    }
    return null
  }, [])

  const reapplyColorToNearestLink = React.useCallback(
    (color: string) => {
      const host = elementRef.current
      if (!host) return

      const sel = window.getSelection()
      if (!sel || sel.rangeCount === 0) return
      const anchor = sel.anchorNode
      const focus = sel.focusNode
      const node = (anchor || focus) as any
      const el = (node instanceof Element ? node : node?.parentElement) as HTMLElement | null
      if (!el) return
      const link = el.closest('a') as HTMLAnchorElement | null
      if (!link || !host.contains(link)) return

      const range = document.createRange()
      range.selectNodeContents(link)
      sel.removeAllRanges()
      sel.addRange(range)
      selectionRangeRef.current = range.cloneRange()

      runCommand('styleWithCSS', 'true')
      runCommand('foreColor', color)
    },
    [runCommand]
  )

  const applyColorValue = React.useCallback((color: string) => {
    // Backward compatible: default is to persist.
    const nextColor = String(color || '').trim()
    if (!nextColor) return
    lastAppliedTextColorRef.current = nextColor
    pushRecentTextColor(nextColor)
    runCommand('styleWithCSS', 'true')
    runCommand('foreColor', nextColor)
  }, [pushRecentTextColor, runCommand])

  const applyColorPreviewValue = React.useCallback((color: string) => {
    const nextColor = String(color || '').trim()
    if (!nextColor) return
    lastAppliedTextColorRef.current = nextColor
    pendingColorPreviewRef.current = nextColor

    if (colorPreviewRafRef.current != null) return
    colorPreviewRafRef.current = window.requestAnimationFrame(() => {
      colorPreviewRafRef.current = null
      const c = pendingColorPreviewRef.current
      if (!c) return
      runCommand('styleWithCSS', 'true', { commit: false })
      runCommand('foreColor', c, { commit: false })
    })
  }, [runCommand])

  const applyHighlightValue = React.useCallback((color: string) => {
    const nextColor = String(color || '').trim()
    if (!nextColor) return
    lastAppliedHighlightColorRef.current = nextColor
    pushRecentHighlightColor(nextColor)

    runCommand('styleWithCSS', 'true')
    const ok = runCommand('hiliteColor', nextColor)
    if (!ok) runCommand('backColor', nextColor)
  }, [pushRecentHighlightColor, runCommand])

  const applyHighlightPreviewValue = React.useCallback((color: string) => {
    const nextColor = String(color || '').trim()
    if (!nextColor) return
    lastAppliedHighlightColorRef.current = nextColor
    pendingHighlightPreviewRef.current = nextColor

    if (highlightPreviewRafRef.current != null) return
    highlightPreviewRafRef.current = window.requestAnimationFrame(() => {
      highlightPreviewRafRef.current = null
      const c = pendingHighlightPreviewRef.current
      if (!c) return
      runCommand('styleWithCSS', 'true', { commit: false })
      const ok = runCommand('hiliteColor', c, { commit: false })
      if (!ok) runCommand('backColor', c, { commit: false })
    })
  }, [runCommand])

  const clearHighlight = React.useCallback(() => {
    lastAppliedHighlightColorRef.current = null
    runCommand('styleWithCSS', 'true')
    const ok = runCommand('hiliteColor', 'transparent')
    if (!ok) runCommand('backColor', 'transparent')
  }, [runCommand])

  const applyCustomColor = React.useCallback(() => {
    setIsHighlightPickerOpen(false)
    setIsColorPickerOpen((v) => !v)
  }, [])

  const applyCustomHighlight = React.useCallback(() => {
    setIsColorPickerOpen(false)
    setIsHighlightPickerOpen((v) => !v)
  }, [])

  const applyHeadingTag = React.useCallback((tag: 'P' | 'H1' | 'H2' | 'H3' | 'H4') => {
    if (!canRunBlockCommands) return
    runCommand('formatBlock', tag)
  }, [canRunBlockCommands, runCommand])

  const resetFormatting = React.useCallback(() => {
    runCommand('removeFormat')
    runCommand('unlink')
    if (canRunBlockCommands) runCommand('formatBlock', 'P')
  }, [canRunBlockCommands, runCommand])

  const setElementValueFromProps = React.useCallback(
    (el: HTMLElement | null) => {
      if (!el) return
      if (canRichText) {
        const normalized = ensureRichTextHtml(String(value ?? ''))
        if (el.innerHTML !== normalized) el.innerHTML = normalized
        return
      }
      const plain = String(value ?? '')
      if (el.innerText !== plain) el.innerText = plain
    },
    [canRichText, value]
  )

  React.useEffect(() => {
    if (isEditingRef.current) return
    setElementValueFromProps(elementRef.current)
  }, [value, canRichText, setElementValueFromProps])

  React.useEffect(() => {
    if (!canShowToolbar || !isFocused) return
    const onSelectionChange = () => window.requestAnimationFrame(updateToolbarPosition)
    const onScroll = () => window.requestAnimationFrame(updateToolbarPosition)
    const onResize = () => window.requestAnimationFrame(updateToolbarPosition)

    document.addEventListener('selectionchange', onSelectionChange)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)

    return () => {
      document.removeEventListener('selectionchange', onSelectionChange)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
    }
  }, [canShowToolbar, isFocused, updateToolbarPosition])

  const mergedStyle = style

  const mergedClassName = canRichText ? [className, 'nb-richtext'].filter(Boolean).join(' ') : className

  return (
    <>
      <EditableHost
        Tag={Tag}
        elementRef={elementRef}
        className={mergedClassName}
        style={mergedStyle}
        dataNbOverrideKey={dataNbOverrideKey}
        enabled={enabled}
        multiline={multiline}
        canRichText={canRichText}
        value={value}
        setElementValueFromProps={setElementValueFromProps}
        saveSelectionRange={saveSelectionRange}
        updateToolbarPosition={updateToolbarPosition}
        commitAndExit={commitAndExit}
        isNodeInsideToolbar={isNodeInsideToolbar}
        lastToolbarPointerDownAtRef={lastToolbarPointerDownAtRef}
        isEditingRef={isEditingRef}
        setIsFocused={setIsFocused}
        setToolbarPos={setToolbarPos}
        setIsColorPickerOpen={setIsColorPickerOpen}
        canShowToolbar={canShowToolbar}
        onClick={onClick}
        onMouseDown={onMouseDown}
      />

      {canShowToolbar && isFocused && toolbarPos && typeof document !== 'undefined'
        ? createPortal(
          <>
            <div
              ref={toolbarRootRef}
              style={{
                position: 'fixed',
                top: toolbarPos.top,
                left: toolbarPos.left,
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                height: 36,
                padding: '4px 8px',
                fontSize: 14,
                lineHeight: 1,
                fontFamily:
                  'var(--nb-editor-ui-font, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Inter, sans-serif)',
                borderRadius: 10,
                background: 'var(--color-surface, #fff)',
                border: '1px solid var(--color-border, rgba(0,0,0,0.12))',
                boxShadow: '0 6px 16px rgba(0,0,0,0.16)',
              }}
              onPointerDown={(e) => {
                markToolbarInteraction()
                e.preventDefault()
                e.stopPropagation()
              }}
            >
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runCommand('bold')}
              style={{ width: 28, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              aria-label="Жирный"
              title="Жирный"
            >
              <Bold size={16} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runCommand('italic')}
              style={{ width: 28, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              aria-label="Курсив"
              title="Курсив"
            >
              <Italic size={16} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runCommand('underline')}
              style={{ width: 28, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              aria-label="Подчёркивание"
              title="Подчёркивание"
            >
              <Underline size={16} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                const explicitSelectionColor = extractExplicitColorFromRange(selectionRangeRef.current)
                const fallbackColor = lastAppliedTextColorRef.current
                const link = window.prompt('Введите ссылку (https://... или /path):', 'https://')
                const nextLink = String(link || '').trim()
                if (!nextLink) return
                runCommand('createLink', nextLink)

                const colorToPreserve = explicitSelectionColor || fallbackColor
                if (colorToPreserve) {
                  // execCommand may rewrite DOM/selection; re-apply on the next frame.
                  window.requestAnimationFrame(() => reapplyColorToNearestLink(colorToPreserve))
                }
              }}
              style={{ width: 28, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Ссылка"
            >
              <Link2 size={16} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={resetFormatting}
              style={{ width: 30, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Сброс формата"
              aria-label="Сброс формата"
            >
              <RemoveFormatting size={16} />
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={applyCustomColor}
              style={{ width: 28, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Цвет текста"
              aria-label="Цвет текста"
            >
              <Palette size={16} />
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={applyCustomHighlight}
              style={{ width: 28, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Фон выделения"
              aria-label="Фон выделения"
            >
              <Highlighter size={16} />
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setIsExpanded((v) => !v)}
              style={{ width: 28, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title={isExpanded ? 'Скрыть расширенные настройки' : 'Показать расширенные настройки'}
            >
              {isExpanded ? <Minus size={16} /> : <Plus size={16} />}
            </button>
          </div>

          {isExpanded ? (
            <div
              ref={toolbarExpandedRef}
              style={{
                position: 'fixed',
                top: toolbarPos.placement === 'top'
                  ? Math.max(8, toolbarPos.top - 44)
                  : Math.min(window.innerHeight - 44, toolbarPos.top + 40),
                left: toolbarPos.left,
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                flexWrap: 'wrap',
                maxWidth: 320,
                minHeight: 36,
                padding: '6px 8px',
                fontSize: 14,
                lineHeight: 1,
                fontFamily: 'var(--nb-editor-ui-font, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Inter, sans-serif)',
                borderRadius: 10,
                background: 'var(--color-surface, #fff)',
                border: '1px solid var(--color-border, rgba(0,0,0,0.12))',
                boxShadow: '0 6px 16px rgba(0,0,0,0.16)',
              }}
              onPointerDown={(e) => {
                markToolbarInteraction()
                e.preventDefault()
                e.stopPropagation()
              }}
            >
              {canRunBlockCommands ? (
                <>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyHeadingTag('H1')} title="H1">H1</button>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyHeadingTag('H2')} title="H2">H2</button>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyHeadingTag('H3')} title="H3">H3</button>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyHeadingTag('H4')} title="H4">H4</button>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyHeadingTag('P')} title="Абзац">P</button>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runCommand('insertUnorderedList')} title="Маркированный список">• List</button>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runCommand('insertOrderedList')} title="Нумерованный список">1. List</button>
                </>
              ) : null}
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={resetFormatting} title="Сброс форматирования">Сброс</button>
            </div>
          ) : null}

          {isColorPickerOpen ? (
            <div
              ref={toolbarColorPickerRef}
              style={{
                position: 'fixed',
                top: toolbarPos.placement === 'top'
                  ? Math.max(8, toolbarPos.top - (isExpanded ? 88 : 44))
                  : Math.min(window.innerHeight - 88, toolbarPos.top + 40),
                left: toolbarPos.left,
                zIndex: 10000,
                width: 250,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                padding: '8px 10px',
                fontSize: 13,
                lineHeight: 1.2,
                fontFamily: 'var(--nb-editor-ui-font, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Inter, sans-serif)',
                borderRadius: 10,
                background: 'var(--color-surface, #fff)',
                border: '1px solid var(--color-border, rgba(0,0,0,0.12))',
                boxShadow: '0 6px 16px rgba(0,0,0,0.16)',
              }}
              onPointerDown={(e) => {
                markToolbarInteraction()
                e.stopPropagation()
              }}
            >
              <div style={{ fontWeight: 600 }}>Цвет текста</div>

              {recentTextColors.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 12, opacity: 0.75 }}>Недавние</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                    {recentTextColors.map((c) => (
                      <button
                        key={`recent-${c}`}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => applyColorValue(c)}
                        title={c}
                        aria-label={`Цвет ${c}`}
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 8,
                          border: '1px solid rgba(0,0,0,0.18)',
                          backgroundColor: c,
                        }}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ opacity: 0.75 }}>Custom</span>
                <input
                  type="color"
                  onInput={(e) => applyColorPreviewValue(String((e.target as HTMLInputElement).value || '').trim())}
                  onChange={(e) => applyColorValue(String((e.target as HTMLInputElement).value || '').trim())}
                  style={{ width: 30, height: 22, padding: 0, border: 'none', background: 'transparent' }}
                  aria-label="Выбрать цвет"
                />
              </div>
            </div>
          ) : null}

          {isHighlightPickerOpen ? (
            <div
              ref={toolbarColorPickerRef}
              style={{
                position: 'fixed',
                top: toolbarPos.placement === 'top'
                  ? Math.max(8, toolbarPos.top - (isExpanded ? 88 : 44))
                  : Math.min(window.innerHeight - 88, toolbarPos.top + 40),
                left: toolbarPos.left,
                zIndex: 10000,
                width: 250,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                padding: '8px 10px',
                fontSize: 13,
                lineHeight: 1.2,
                fontFamily: 'var(--nb-editor-ui-font, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Inter, sans-serif)',
                borderRadius: 10,
                background: 'var(--color-surface, #fff)',
                border: '1px solid var(--color-border, rgba(0,0,0,0.12))',
                boxShadow: '0 6px 16px rgba(0,0,0,0.16)',
              }}
              onPointerDown={(e) => {
                markToolbarInteraction()
                e.stopPropagation()
              }}
            >
              <div style={{ fontWeight: 600 }}>Фон выделения</div>

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={clearHighlight}
                title="Снять фон"
                aria-label="Снять фон"
                style={{
                  alignSelf: 'flex-start',
                  padding: '6px 8px',
                  borderRadius: 8,
                  border: '1px solid rgba(0,0,0,0.14)',
                  background: 'transparent',
                  fontSize: 12,
                }}
              >
                Снять фон
              </button>

              {recentHighlightColors.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 12, opacity: 0.75 }}>Недавние</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                    {recentHighlightColors.map((c) => (
                      <button
                        key={`recent-hl-${c}`}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => applyHighlightValue(c)}
                        title={c}
                        aria-label={`Фон ${c}`}
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 8,
                          border: '1px solid rgba(0,0,0,0.18)',
                          backgroundColor: c,
                        }}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ opacity: 0.75 }}>Custom</span>
                <input
                  type="color"
                  onInput={(e) => applyHighlightPreviewValue(String((e.target as HTMLInputElement).value || '').trim())}
                  onChange={(e) => applyHighlightValue(String((e.target as HTMLInputElement).value || '').trim())}
                  style={{ width: 30, height: 22, padding: 0, border: 'none', background: 'transparent' }}
                  aria-label="Выбрать цвет фона"
                />
              </div>
            </div>
          ) : null}
          </>
          ,
          document.body
        )
        : null}
    </>
  )
}
