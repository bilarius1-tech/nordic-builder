import { useMemo, useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import NbIcon from '@components/UI/NbIcon'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { useEditorStore } from '@store/editorStore'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { faqMagazine01Default } from './data'

export function FaqMagazine01Editor(props: any) {
  const { data } = props as BlockRenderProps
  const d: any = data || {}
  const layout = (props as any)?.layout || {}

  const forceMobile = props?.viewMode === 'mobile'

  const contentWidth = typeof layout.contentWidth === 'number'
    ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}`
    : '1140px'

  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    if (!(props as any)?.blockId) return
    event?.stopPropagation?.()
    setOverrideElement((props as any).blockId, key)
  }

  const elements = getElementOverridesMapByView(d?.overrides, props?.viewMode)
  const kickerOverrides = elements.kicker || {}
  const titleOverrides = elements.title || {}
  const subtitleOverrides = elements.subtitle || {}
  const itemTitleOverrides = elements.itemTitle || {}
  const itemSubtitleOverrides = elements.itemSubtitle || {}

  const { background, tone, toneTitleClass, toneMutedClass, titleStyle, mutedStyle } = useBlockSkinAuto(d)

  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })
  const headingStyle = {
    ...titleStyle,
    ...(titleSize ? ({ ['--nb-font-size' as any]: titleSize } as any) : {}),
  } as any
  const subheadingStyle = {
    ...mutedStyle,
    ...(subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as any) : {}),
  } as any

  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const items: any[] = Array.isArray(d.items) ? d.items : (faqMagazine01Default.items as any[])
  const accent = String(d.accentColor || 'var(--color-primary)').trim() || 'var(--color-primary)'

  const dividerColor = tone === 'light'
    ? 'color-mix(in srgb, var(--color-background) 15%, transparent)'
    : 'var(--color-border)'

  const openMode = String(d.openMode || 'single')
  const openFirst = d.openFirst !== false

  const initialOpen = useMemo(() => {
    if (!openFirst || items.length === 0) return new Set<number>()
    return openMode === 'multiple' ? new Set<number>([0]) : new Set<number>([0])
  }, [])

  const [openSet, setOpenSet] = useState<Set<number>>(initialOpen)

  const toggle = (idx: number) => {
    setOpenSet((prev) => {
      const next = new Set(prev)
      const isOpen = next.has(idx)
      if (openMode !== 'multiple') {
        next.clear()
        if (!isOpen) next.add(idx)
        return next
      }
      if (isOpen) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  const compact = !!d.compact
  const rowPad = compact ? 'py-4' : 'py-5'
  const answerPadTop = compact ? 'pt-3' : 'pt-4'

  return (
    <section
      style={{
        background,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        minHeight,
      }}
    >
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className="mx-auto max-w-5xl">
          {d.kicker ? (
            <EditableText
              miniToolbar
              as="div"
              className={`${toneMutedClass} text-xs tracking-[0.22em] uppercase`}
              style={{ ...(mutedStyle || {}), ...buildTextOverrideStyle(kickerOverrides) }}
              enabled={canInlineEdit}
              dataNbOverrideKey="kicker"
              value={String(d.kicker ?? faqMagazine01Default.kicker)}
              onCommit={(nextValue) => onUpdate({ kicker: nextValue })}
              onClick={selectOverrideElement('kicker')}
            />
          ) : null}

          <EditableText
            miniToolbar
            as="h2"
            className={`${toneTitleClass} nb-h1 mt-3 leading-[1.05]`}
            style={{ ...headingStyle, ...buildTextOverrideStyle(titleOverrides) }}
            enabled={canInlineEdit}
            multiline
            dataNbOverrideKey="title"
            value={String(d.title ?? faqMagazine01Default.title)}
            onCommit={(nextValue) => onUpdate({ title: nextValue })}
            onClick={selectOverrideElement('title')}
          />

          {d.subtitle ? (
            <EditableText
              miniToolbar
              as="div"
              className={`${toneMutedClass} nb-h2 mt-4 leading-relaxed max-w-3xl`}
              style={{ ...subheadingStyle, ...buildTextOverrideStyle(subtitleOverrides) }}
              enabled={canInlineEdit}
              multiline
              dataNbOverrideKey="subtitle"
              value={String(d.subtitle ?? faqMagazine01Default.subtitle)}
              onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
              onClick={selectOverrideElement('subtitle')}
            />
          ) : null}

          <div className="mt-8">
            <div style={{ borderTop: `1px solid ${dividerColor}` }}>
              {items.map((it, idx) => {
                const isOpen = openSet.has(idx)
                const number = String(idx + 1).padStart(2, '0')
                const qId = `faq-magazine-01-q-${idx}`

                const badgeBg = tone === 'light'
                  ? 'color-mix(in srgb, var(--color-background) 14%, transparent)'
                  : `color-mix(in srgb, ${accent} 10%, transparent)`
                const badgeBorder = tone === 'light'
                  ? 'color-mix(in srgb, var(--color-background) 20%, transparent)'
                  : `color-mix(in srgb, ${accent} 18%, transparent)`
                const badgeText = tone === 'light' ? 'var(--color-background)' : 'var(--color-text)'

                const iconBg = tone === 'light'
                  ? 'color-mix(in srgb, var(--color-background) 12%, transparent)'
                  : 'color-mix(in srgb, var(--color-text) 4%, transparent)'
                const iconBorder = tone === 'light'
                  ? 'color-mix(in srgb, var(--color-background) 20%, transparent)'
                  : 'color-mix(in srgb, var(--color-text) 10%, transparent)'
                const iconColor = tone === 'light' ? 'var(--color-background)' : 'var(--color-text)'

                return (
                  <div
                    key={it?.id || idx}
                    className={rowPad}
                    style={{ borderBottom: `1px solid ${dividerColor}` }}
                  >
                    <button
                      type="button"
                      className="w-full text-left flex items-start gap-4"
                      aria-expanded={isOpen}
                      aria-controls={qId}
                      onClick={() => toggle(idx)}
                    >
                      {d.showNumbers !== false ? (
                        <div
                          className="mt-1 w-10 h-10 rounded-xl flex items-center justify-center text-xs font-semibold flex-shrink-0"
                          style={{
                            backgroundColor: badgeBg,
                            border: `1px solid ${badgeBorder}`,
                            color: badgeText,
                          }}
                        >
                          {number}
                        </div>
                      ) : null}

                      <div className="flex-1 min-w-0">
                        <EditableText
                          miniToolbar
                          as="div"
                          className={`${toneTitleClass} text-lg leading-snug nb-strong`}
                          style={{ ...(titleStyle || {}), ...buildTextOverrideStyle(itemTitleOverrides) }}
                          enabled={canInlineEdit}
                          dataNbOverrideKey="itemTitle"
                          value={String(it?.question || '')}
                          onCommit={(nextValue) => {
                            const next = [...items]
                            next[idx] = { ...(next[idx] || {}), question: nextValue }
                            onUpdate({ items: next })
                          }}
                          onClick={selectOverrideElement('itemTitle')}
                        />

                        <div className={answerPadTop + (isOpen ? ' block' : ' hidden')} id={qId}>
                          <EditableText
                            miniToolbar
                            as="div"
                            className={`${toneMutedClass} nb-body leading-relaxed whitespace-pre-line`}
                            style={{ ...(mutedStyle || {}), ...buildTextOverrideStyle(itemSubtitleOverrides) }}
                            enabled={canInlineEdit}
                            multiline
                            dataNbOverrideKey="itemSubtitle"
                            value={String(it?.answer || '')}
                            onCommit={(nextValue) => {
                              const next = [...items]
                              next[idx] = { ...(next[idx] || {}), answer: nextValue }
                              onUpdate({ items: next })
                            }}
                            onClick={selectOverrideElement('itemSubtitle')}
                          />

                          <div className="mt-4 flex items-center gap-2 text-xs" style={mutedStyle}>
                            <div className="h-px w-10" style={{ backgroundColor: accent, opacity: tone === 'light' ? 0.9 : 1 }} />
                            <span className={toneMutedClass}>Nordic Builder</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-2 flex-shrink-0">
                        <div
                          className="w-9 h-9 rounded-full flex items-center justify-center"
                          style={{
                            backgroundColor: iconBg,
                            border: `1px solid ${iconBorder}`,
                          }}
                        >
                          <NbIcon
                            icon={isOpen ? 'fa-minus' : 'fa-plus'}
                            size={16}
                            style={{ color: iconColor, opacity: tone === 'light' ? 0.9 : 0.7 }}
                          />
                        </div>
                      </div>
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
