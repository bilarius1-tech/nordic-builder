import { useMemo, useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { useEditorStore } from '@store/editorStore'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { resolveImageAlt } from '@/utils/resolveImageAlt'
import { faqMagazine05Default } from './data'
import NbIcon from '@components/UI/NbIcon'

export function FaqMagazine05Editor(props: any) {
  const { data } = props as BlockRenderProps
  const d: any = data || {}
  const layout = (props as any)?.layout || {}

  const forceMobile = props?.viewMode === 'mobile'
  const resolveUrl = useAssetUrlResolver()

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
  const asideTitleOverrides = elements.asideTitle || {}
  const asideTextOverrides = elements.asideText || {}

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

  const items: any[] = Array.isArray(d.items) ? d.items : (faqMagazine05Default.items as any[])
  const accent = String(d.accentColor || 'var(--color-primary)').trim() || 'var(--color-primary)'

  const openMode = String(d.openMode || 'single')
  const openFirst = d.openFirst !== false

  const initialOpen = useMemo(() => {
    if (!openFirst || items.length === 0) return new Set<number>()
    return new Set<number>([0])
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

  const asidePosition = String(d.asidePosition || 'left')
  const sticky = d.stickyAside !== false

  const asideImg = d.asideImage ? resolveUrl(d.asideImage) : ''

  const cardBg = tone === 'light'
    ? 'color-mix(in srgb, var(--color-background) 10%, transparent)'
    : 'var(--color-surface)'
  const cardBorder = tone === 'light'
    ? 'color-mix(in srgb, var(--color-background) 15%, transparent)'
    : 'var(--color-border)'
  const chevronColor = tone === 'light' ? 'var(--color-background)' : 'var(--color-text)'

  const Aside = (
    <aside className={sticky && !forceMobile ? 'lg:sticky lg:top-6' : ''}>
      <div
        className="nb-surface border shadow-nordic overflow-hidden"
        style={{ backgroundColor: cardBg, borderColor: cardBorder }}
      >
        {asideImg ? (
          <div className="aspect-[4/3] bg-light-gray">
            <img
              src={asideImg}
              alt={resolveImageAlt(d, 'asideImage', String(d.asideTitle || ''))}
              className="w-full h-full object-cover"
              loading="lazy"
              data-nb-media-kind="image"
              data-nb-media-path="asideImage"
            />
          </div>
        ) : null}

        <div className="p-6">
          <EditableText
            miniToolbar
            as="div"
            className={`${toneTitleClass} nb-strong text-lg`}
            style={{ ...(titleStyle || {}), ...buildTextOverrideStyle(asideTitleOverrides) }}
            enabled={canInlineEdit}
            dataNbOverrideKey="asideTitle"
            value={String(d.asideTitle ?? faqMagazine05Default.asideTitle)}
            onCommit={(nextValue) => onUpdate({ asideTitle: nextValue })}
            onClick={selectOverrideElement('asideTitle')}
          />

          <EditableText
            miniToolbar
            as="div"
            className={`${toneMutedClass} mt-3 leading-relaxed whitespace-pre-line`}
            style={{ ...(mutedStyle || {}), ...buildTextOverrideStyle(asideTextOverrides) }}
            enabled={canInlineEdit}
            multiline
            dataNbOverrideKey="asideText"
            value={String(d.asideBody ?? faqMagazine05Default.asideBody)}
            onCommit={(nextValue) => onUpdate({ asideBody: nextValue })}
            onClick={selectOverrideElement('asideText')}
          />

          <div className="mt-5"><div className="h-px w-24" style={{ backgroundColor: accent, opacity: tone === 'light' ? 0.9 : 1 }} /></div>
        </div>
      </div>
    </aside>
  )

  const Main = (
    <div>
      {d.kicker ? (
        <EditableText
          miniToolbar
          as="div"
          className={`${toneMutedClass} text-xs tracking-[0.22em] uppercase`}
          style={{ ...(mutedStyle || {}), ...buildTextOverrideStyle(kickerOverrides) }}
          enabled={canInlineEdit}
          dataNbOverrideKey="kicker"
          value={String(d.kicker ?? faqMagazine05Default.kicker)}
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
        value={String(d.title ?? faqMagazine05Default.title)}
        onCommit={(nextValue) => onUpdate({ title: nextValue })}
        onClick={selectOverrideElement('title')}
      />

      {d.subtitle ? (
        <EditableText
          miniToolbar
          as="div"
          className={`${toneMutedClass} nb-h2 mt-4 leading-relaxed`}
          style={{ ...subheadingStyle, ...buildTextOverrideStyle(subtitleOverrides) }}
          enabled={canInlineEdit}
          multiline
          dataNbOverrideKey="subtitle"
          value={String(d.subtitle ?? faqMagazine05Default.subtitle)}
          onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
          onClick={selectOverrideElement('subtitle')}
        />
      ) : null}

      <div className="mt-8 space-y-3">
        {items.map((it, idx) => {
          const isOpen = openSet.has(idx)
          const qId = `faq-magazine-05-q-${idx}`

          return (
            <div
              key={it?.id || idx}
              className="nb-surface border shadow-nordic"
              style={{ backgroundColor: cardBg, borderColor: cardBorder }}
            >
              <button
                type="button"
                className="w-full text-left px-5 py-4 flex items-start gap-4"
                aria-expanded={isOpen}
                aria-controls={qId}
                onClick={() => toggle(idx)}
              >
                <div className="flex-1 min-w-0">
                  <EditableText
                    miniToolbar
                    as="div"
                    className={`${toneTitleClass} nb-strong`}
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

                  <div className={(isOpen ? 'block' : 'hidden') + ' pt-3'} id={qId}>
                    <EditableText
                      miniToolbar
                      as="div"
                      className={`${toneMutedClass} leading-relaxed whitespace-pre-line`}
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
                  </div>
                </div>

                <div className="mt-1 flex-shrink-0">
                  <NbIcon
                    icon={isOpen ? 'fa-chevron-up' : 'fa-chevron-down'}
                    size={16}
                    style={{ color: chevronColor, opacity: tone === 'light' ? 0.9 : 0.55 }}
                  />
                </div>
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )

  const leftAside = asidePosition === 'left' && !forceMobile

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
        <div className="mx-auto max-w-6xl">
          {forceMobile ? (
            <div>
              {Aside}
              <div className="mt-10">{Main}</div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {leftAside ? <div className="lg:col-span-4">{Aside}</div> : null}
              <div className="lg:col-span-8">{Main}</div>
              {!leftAside ? <div className="lg:col-span-4">{Aside}</div> : null}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
