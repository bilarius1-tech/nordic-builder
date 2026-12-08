import React from 'react'

import type { BlockRenderProps } from '../types'
import { EditableText } from '../components/EditableText/EditableText'
import type { NbNode, NbNodeOrList, NbTextNode } from './types'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'

export type NodeRenderMode = 'editor' | 'export'

export type NodeRenderContext = {
  mode: NodeRenderMode
  viewMode: BlockRenderProps['viewMode']

  /**
   * Если true — разрешаем inline-редактирование текста через EditableText.
   */
  editable: boolean

  /**
   * MVP: обновляем только top-level ключи data.
   */
  onUpdateData?: (patch: Record<string, unknown>) => void

  /**
   * Editor-only: выбрать ключ element overrides (панель справа).
   */
  onSelectOverrideElement?: (overrideKey: string) => void

  /**
   * Editor-only: преобразует `nb-asset://...` в objectURL.
   * В export-режиме обычно не нужен (refs переписываются экспортом).
   */
  resolveAssetUrl?: (maybeUrl?: string) => string
}

function mergeVarsIntoStyle(
  style?: React.CSSProperties,
  vars?: Record<string, string | number | undefined>
): React.CSSProperties | undefined {
  if (!vars) return style
  const merged: React.CSSProperties = { ...(style ?? {}) }

  for (const [key, value] of Object.entries(vars)) {
    if (value === undefined) continue
    ;(merged as Record<string, unknown>)[key] = value
  }

  return merged
}

function alignToFlex(align?: string): React.CSSProperties['alignItems'] {
  switch (align) {
    case 'center':
      return 'center'
    case 'end':
      return 'flex-end'
    case 'stretch':
      return 'stretch'
    default:
      return 'flex-start'
  }
}

function justifyToFlex(justify?: string): React.CSSProperties['justifyContent'] {
  switch (justify) {
    case 'center':
      return 'center'
    case 'end':
      return 'flex-end'
    case 'between':
      return 'space-between'
    default:
      return 'flex-start'
  }
}

function textVariantDefaults(node: NbTextNode): { as: NonNullable<NbTextNode['as']>; className?: string } {
  const variant = node.variant ?? 'text'

  switch (variant) {
    case 'heading':
      return { as: node.as ?? 'h1', className: 'nb-h1' }
    case 'subheading':
      return { as: node.as ?? 'p', className: 'nb-h2' }
    case 'kicker':
      return { as: node.as ?? 'div', className: 'text-xs uppercase tracking-[0.22em]' }
    default:
      return { as: node.as ?? 'p' }
  }
}

function getTextValue(node: NbTextNode, data: Record<string, unknown>): string {
  if (typeof node.text === 'string') return node.text
  if (node.bind?.kind === 'data') {
    const v = data[node.bind.key]
    if (typeof v === 'string') return v
  }
  return ''
}

function renderHighlightedText(text: string, highlight?: NbTextNode['highlight']): React.ReactNode {
  const query = String(highlight?.query ?? '').trim()
  if (!query) return text

  const idx = text.indexOf(query)
  if (idx < 0) return text

  const before = text.slice(0, idx)
  const match = text.slice(idx, idx + query.length)
  const after = text.slice(idx + query.length)

  const style: React.CSSProperties = {}
  const color = String(highlight?.color ?? '').trim()
  const backgroundColor = String(highlight?.backgroundColor ?? '').trim()
  if (color) style.color = color
  if (backgroundColor) style.backgroundColor = backgroundColor

  return (
    <>
      {before}
      <span style={Object.keys(style).length ? style : undefined}>{match}</span>
      {after}
    </>
  )
}

function renderAccentText(text: string, accent?: NbTextNode['accent']): React.ReactNode | null {
  const accentText = String(accent?.text || '').trim()
  if (!accentText) return null
  const idx = text.indexOf(accentText)
  if (idx < 0) return null

  const before = text.slice(0, idx)
  const after = text.slice(idx + accentText.length)
  const accentSpan = React.createElement(
    'span',
    { className: accent?.className, style: accent?.style },
    accentText
  )

  return (
    <>
      {before}
      {accentSpan}
      {after}
    </>
  )
}

function renderTextWithAccentOrHighlight(text: string, node: NbTextNode): React.ReactNode {
  const accented = renderAccentText(text, node.accent)
  if (accented) return accented
  return renderHighlightedText(text, node.highlight)
}

function TypingText({
  text,
  highlight,
  accent,
  speedMs,
  startDelayMs,
  cursor,
  cursorChar,
  loop,
}: {
  text: string
  highlight?: NbTextNode['highlight']
  accent?: NbTextNode['accent']
  speedMs: number
  startDelayMs: number
  cursor: boolean
  cursorChar: string
  loop: boolean
}): React.ReactElement {
  const [count, setCount] = React.useState(0)

  React.useEffect(() => {
    let cancelled = false
    let timer: number | undefined

    const delay = Math.max(0, Number(startDelayMs) || 0)
    const step = Math.max(10, Number(speedMs) || 40)

    const tick = () => {
      if (cancelled) return
      setCount((prev) => {
        const next = prev + 1
        if (next > text.length) {
          return loop ? 0 : text.length
        }
        return next
      })
      timer = window.setTimeout(tick, step)
    }

    timer = window.setTimeout(tick, delay)
    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
  }, [text, speedMs, startDelayMs, loop])

  const visible = text.slice(0, Math.min(text.length, count))
  const showCursor = cursor && count < text.length

  // When typing finishes (non-loop), switch to full static render
  // so accent/highlight show correctly.
  if (!loop && count >= text.length) {
    return <>{renderTextWithAccentOrHighlight(text, { type: 'Text', accent, highlight } as any)}</>
  }

  return (
    <>
      {renderHighlightedText(visible, highlight)}
      {showCursor ? <span aria-hidden>{cursorChar}</span> : null}
    </>
  )
}

function renderTextNode(node: NbTextNode, ctx: NodeRenderContext, data: Record<string, unknown>): React.ReactElement {
  const { as, className: defaultClassName } = textVariantDefaults(node)
  const className = [defaultClassName, node.className].filter(Boolean).join(' ') || undefined

  const vars: Record<string, string | number | undefined> = {
    ...(node.vars ?? {}),
  }

  if (node.fontSize !== undefined) {
    vars['--nb-font-size'] = typeof node.fontSize === 'number' ? `${node.fontSize}px` : node.fontSize
  }

  const style = mergeVarsIntoStyle(node.style, vars)

  const value = getTextValue(node, data)

  const typingRequested = node.typing?.enabled === true
  // IMPORTANT: contentEditable + typing animation conflict.
  // For typing-enabled nodes we keep the animation running in editor (WYSIWYG),
  // and we simply don't allow inline editing on that node while typing is enabled.
  const typingEnabled = ctx.mode === 'editor' && typingRequested
  const typingSpeedMs = Math.max(10, Number(node.typing?.speedMs ?? 40) || 40)
  const typingStartDelayMs = Math.max(0, Number(node.typing?.startDelayMs ?? 250) || 0)
  const typingCursor = node.typing?.cursor !== false
  const typingCursorChar = String(node.typing?.cursorChar || '│')
  const typingLoop = node.typing?.loop === true

  const canSelectOverride =
    ctx.mode === 'editor' &&
    typeof node.overrideKey === 'string' &&
    node.overrideKey.length > 0 &&
    typeof ctx.onSelectOverrideElement === 'function'

  const onSelectOverride: React.MouseEventHandler | undefined = canSelectOverride
    ? (e) => {
        e.preventDefault()
        e.stopPropagation()
        ctx.onSelectOverrideElement?.(node.overrideKey as string)
      }
    : undefined

  const canEdit =
    ctx.editable &&
    ctx.onUpdateData &&
    node.disableInlineEdit !== true &&
    !typingEnabled &&
    node.bind?.kind === 'data' &&
    typeof node.bind.key === 'string' &&
    node.bind.key.length > 0

  if (canEdit) {
    const bindKey = node.bind!.key

    return (
      <EditableText
        as={as}
        className={className}
        style={style}
        dataNbOverrideKey={canSelectOverride ? (node.overrideKey as string) : undefined}
        enabled
        multiline={node.multiline}
        value={value}
        onClick={onSelectOverride}
        onMouseDown={onSelectOverride}
        onCommit={(next) => ctx.onUpdateData?.({ [bindKey]: next })}
      />
    )
  }

  // Export: typing must be implemented via runtime (no React/effects).
  // We keep a fully-rendered fallback in DOM and provide a stable data-* contract.
  if (ctx.mode === 'export' && typingRequested) {
    const dataAttrs: Record<string, string> = {
      'data-nb-typing': '1',
      'data-nb-typing-speed': String(Math.max(10, Math.round(typingSpeedMs))),
      'data-nb-typing-delay': String(Math.max(0, Math.round(typingStartDelayMs))),
      'data-nb-typing-loop': typingLoop ? '1' : '0',
      'data-nb-typing-cursor': typingCursor ? '1' : '0',
      'data-nb-typing-cursor-char': typingCursorChar,
    }

    return React.createElement(
      as,
      {
        className,
        style,
        onClick: onSelectOverride,
        onMouseDown: onSelectOverride,
        ...(canSelectOverride ? ({ ['data-nb-override-key' as any]: node.overrideKey } as any) : null),
      },
      React.createElement(
        'span',
        dataAttrs,
        // Source is visible by default (so static export still has text).
        React.createElement('span', { 'data-nb-typing-source': '1' }, renderTextWithAccentOrHighlight(value, node)),
        // Target is hidden by default; runtime will show it and animate.
        React.createElement('span', { 'data-nb-typing-target': '1', style: { display: 'none' } })
      )
    )
  }

  if (typingEnabled) {
    return React.createElement(
      as,
      {
        className,
        style,
        onClick: onSelectOverride,
        onMouseDown: onSelectOverride,
        ...(canSelectOverride ? ({ ['data-nb-override-key' as any]: node.overrideKey } as any) : null),
      },
      <TypingText
        text={value}
        highlight={node.highlight}
        accent={node.accent}
        speedMs={typingSpeedMs}
        startDelayMs={typingStartDelayMs}
        cursor={typingCursor}
        cursorChar={typingCursorChar}
        loop={typingLoop}
      />
    )
  }

  return React.createElement(
    as,
    {
      className,
      style,
      onClick: onSelectOverride,
      onMouseDown: onSelectOverride,
      ...(canSelectOverride ? ({ ['data-nb-override-key' as any]: node.overrideKey } as any) : null),
    },
    renderTextWithAccentOrHighlight(value, node)
  )
}

function renderNode(node: NbNode, ctx: NodeRenderContext, props: BlockRenderProps): React.ReactNode {
  const data = (props.data ?? {}) as Record<string, unknown>

  switch (node.type) {
    case 'Section': {
      const style = mergeVarsIntoStyle(node.style, node.vars)
      return (
        <section id={node.anchor} className={node.className} style={style}>
          {node.children.map((child, i) => (
            <React.Fragment key={child.id ?? i}>{renderNode(child, ctx, props)}</React.Fragment>
          ))}
        </section>
      )
    }

    case 'Container': {
      const maxWidth = node.maxWidth ?? 1200
      const style = mergeVarsIntoStyle(
        {
          ...(node.style ?? {}),
          width: '100%',
          maxWidth: typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth,
          marginLeft: 'auto',
          marginRight: 'auto',
        },
        node.vars
      )

      return (
        <div className={node.className} style={style}>
          {node.children.map((child, i) => (
            <React.Fragment key={child.id ?? i}>{renderNode(child, ctx, props)}</React.Fragment>
          ))}
        </div>
      )
    }

    case 'Stack': {
      const direction = node.direction ?? 'vertical'
      const style = mergeVarsIntoStyle(
        {
          ...(node.style ?? {}),
          display: 'flex',
          flexDirection: direction === 'horizontal' ? 'row' : 'column',
          gap: node.gap ?? 16,
          alignItems: alignToFlex(node.align),
          justifyContent: justifyToFlex(node.justify),
          flexWrap: node.wrap ? 'wrap' : 'nowrap',
        },
        node.vars
      )

      return (
        <div className={node.className} style={style}>
          {node.children.map((child, i) => (
            <React.Fragment key={child.id ?? i}>{renderNode(child, ctx, props)}</React.Fragment>
          ))}
        </div>
      )
    }

    case 'Grid': {
      const style = mergeVarsIntoStyle(
        {
          ...(node.style ?? {}),
          display: 'grid',
          gridTemplateColumns: `repeat(${node.columns ?? 2}, minmax(0, 1fr))`,
          gap: node.gap ?? 16,
        },
        node.vars
      )

      return (
        <div className={node.className} style={style}>
          {node.children.map((child, i) => (
            <React.Fragment key={child.id ?? i}>{renderNode(child, ctx, props)}</React.Fragment>
          ))}
        </div>
      )
    }

    case 'Text': {
      return renderTextNode(node, ctx, data)
    }

    case 'Button': {
      const label =
        typeof node.label === 'string'
          ? node.label
          : node.bind?.kind === 'data'
            ? (data[node.bind.key] as string | undefined) ?? ''
            : ''

      const href = node.href ?? '#'
      const target = node.target
      const rel = node.rel ?? (target === '_blank' ? 'noreferrer noopener' : undefined)

      const style = mergeVarsIntoStyle(node.style, node.vars)
      const isSecondary = node.variant === 'secondary' || node.variant === 'ghost'
      const className = ['nb-cta', 'global-button', isSecondary ? 'global-button--secondary' : undefined, node.className]
        .filter(Boolean)
        .join(' ')

      const canSelectOverride =
        ctx.mode === 'editor' &&
        typeof node.overrideKey === 'string' &&
        node.overrideKey.length > 0 &&
        typeof ctx.onSelectOverrideElement === 'function'

      const onSelectOverride: React.MouseEventHandler | undefined = canSelectOverride
        ? (e) => {
            e.preventDefault()
            e.stopPropagation()
            ctx.onSelectOverrideElement?.(node.overrideKey as string)
          }
        : undefined

      // MVP: кнопки тоже можно inline-редактировать (label)
      const canEdit =
        ctx.editable && ctx.onUpdateData && node.bind?.kind === 'data' && typeof node.bind.key === 'string'

      if (canEdit) {
        const bindKey = node.bind!.key
        return (
          <a
            className={className}
            style={style}
            data-nb-override-key={canSelectOverride ? (node.overrideKey as string) : undefined}
            href={href}
            target={target}
            rel={rel}
            onClick={onSelectOverride}
            onMouseDown={onSelectOverride}
          >
            <EditableText
              as={'span'}
              enabled
              multiline={false}
              value={label}
              dataNbOverrideKey={canSelectOverride ? (node.overrideKey as string) : undefined}
              onClick={onSelectOverride}
              onMouseDown={onSelectOverride}
              onCommit={(next) => ctx.onUpdateData?.({ [bindKey]: next })}
            />
          </a>
        )
      }

      return (
        <a
          className={className}
          style={style}
          data-nb-override-key={canSelectOverride ? (node.overrideKey as string) : undefined}
          href={href}
          target={target}
          rel={rel}
          onClick={onSelectOverride}
          onMouseDown={onSelectOverride}
        >
          {label}
        </a>
      )
    }

    case 'Media': {
      const style = mergeVarsIntoStyle(node.style, node.vars)
      const resolveUrl = ctx.resolveAssetUrl
      const src = resolveUrl ? resolveUrl(node.src) : node.src
      if (node.kind === 'video') {
        return (
          <video className={node.className} style={style} src={src} controls preload="metadata" />
        )
      }

      return (
        <img
          className={node.className}
          style={style}
          src={src}
          alt={node.alt ?? ''}
          loading={node.loading ?? 'lazy'}
        />
      )
    }

    case 'List': {
      const style = mergeVarsIntoStyle(node.style, node.vars)
      const Tag = node.ordered ? 'ol' : 'ul'

      return (
        <Tag className={node.className} style={style}>
          {node.items.map((item, i) => {
            if (typeof item === 'string') return <li key={i}>{item}</li>
            return <li key={item.id ?? i}>{renderNode(item, ctx, props)}</li>
          })}
        </Tag>
      )
    }

    case 'Divider': {
      const style = mergeVarsIntoStyle(node.style, node.vars)
      return <hr className={node.className} style={style} />
    }

    case 'Card': {
      const style = mergeVarsIntoStyle(node.style, node.vars)
      return (
        <div className={node.className} style={style}>
          {node.children.map((child, i) => (
            <React.Fragment key={child.id ?? i}>{renderNode(child, ctx, props)}</React.Fragment>
          ))}
        </div>
      )
    }

    default:
      return null
  }
}

export function NodeRendererTree({ nodes, ctx, props }: { nodes: NbNodeOrList; ctx: NodeRenderContext; props: BlockRenderProps }) {
  const resolveAssetUrl = useAssetUrlResolver()
  const ctxWithResolver = React.useMemo(() => ({ ...ctx, resolveAssetUrl }), [ctx, resolveAssetUrl])
  const normalized = Array.isArray(nodes) ? nodes : [nodes]
  return (
    <>
      {normalized.map((n, i) => (n ? <React.Fragment key={n.id ?? i}>{renderNode(n, ctxWithResolver, props)}</React.Fragment> : null))}
    </>
  )
}
