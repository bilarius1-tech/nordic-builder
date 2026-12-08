import { useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { tokenColorVar } from '@/blocks/_shared/blockSkin'
import { SectionBackgroundMediaLayer } from '@/blocks/_shared/SectionBackgroundMediaLayer'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useEditorStore } from '@store/editorStore'
import NbIcon from '@components/UI/NbIcon'
import { faqAccordion01Default } from './data'

export function FaqAccordion01Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const resolveUrl = useAssetUrlResolver()

  const globalDesign = props?.project?.globalDesign

  const forceMobile = props?.viewMode === 'mobile'

  const skin = useBlockSkinAuto(d)
  const elements = getElementOverridesMapByView(d?.overrides, props?.viewMode)

  const { titleSize, subtitleSize } = resolveHeroTypography(d, {
    forceMobile,
    fallbackTitle: 'clamp(2.2rem, 3.2vw, 3rem)',
    fallbackSubtitle: 'clamp(1rem, 1.25vw, 1.125rem)',
  })

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 80
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 80
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const backgroundMode = String(d?.backgroundMode || 'token')

  const hasVideoBg = backgroundMode === 'video' && !!String(d?.sectionBgVideoSrc || '').trim()
  const posterRaw = String(d?.sectionBgVideoPoster || '').trim()
  const poster = posterRaw ? resolveUrl(posterRaw) : ''

  const overlayEnabled = d?.sectionBgMediaOverlayEnabled !== false
  const overlayOpacity = (() => {
    const n = typeof d?.sectionBgMediaOverlayOpacity === 'number'
      ? d.sectionBgMediaOverlayOpacity
      : parseFloat(String(d?.sectionBgMediaOverlayOpacity ?? ''))
    if (!Number.isFinite(n)) return 45
    return Math.max(0, Math.min(90, n))
  })()
  const overlayToken = String(d?.sectionBgMediaOverlayToken || '').trim()
  const overlayColorRaw = String(d?.sectionBgMediaOverlayColor || '').trim()
  const overlayColor = overlayColorRaw || (overlayToken ? tokenColorVar(overlayToken) : 'var(--color-text)')

  const background = (() => {
    // Important: CSS background cannot overlay the <video> layer (video is rendered as a child).
    // So when we have a real video src, keep background as a safe fallback (poster/token)
    // and render overlay as a separate absolute layer above the video.
    if (backgroundMode === 'video' && hasVideoBg) {
      if (poster) return `url(${poster}) center/cover no-repeat`
      return tokenColorVar(d?.backgroundToken || 'background')
    }
    return skin.background
  })()
  const titleStyle = skin.titleStyle || {}
  const mutedStyle = skin.mutedStyle || {}

  const editorMode = typeof props?.onUpdate === 'function'
  const canInlineEdit = !!props?.isSelected && editorMode
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string, opts?: { stopPropagation?: boolean }) => (event: any) => {
    const blockId = (props as any)?.blockId
    if (!blockId) return
    if (opts?.stopPropagation !== false) event?.stopPropagation?.()
    setOverrideElement(blockId, key)
  }


  const titleValue = String(d?.title ?? faqAccordion01Default.title)
  const TitleTag = resolveSeoHeadingTag(d?.titleTag ?? faqAccordion01Default.titleTag ?? 'h2', 'h2')
  const subtitleValue = String(d?.subtitle ?? faqAccordion01Default.subtitle)


  const openFirst = d?.openFirst !== false
  const itemPaddingY = typeof d?.itemPaddingYPx === 'number' ? d.itemPaddingYPx : (faqAccordion01Default as any).itemPaddingYPx ?? 24
  const itemGap = typeof d?.itemGapPx === 'number' ? d.itemGapPx : (faqAccordion01Default as any).itemGapPx ?? 28

  const items: any[] = Array.isArray(d?.items) ? d.items : ((faqAccordion01Default as any).items || [])

  const [openIndex, setOpenIndex] = useState<number | null>(() => {
    if (!openFirst) return null
    return items.length ? 0 : null
  })

  return (
    <section
      className={backgroundMode === 'video' ? 'relative overflow-hidden' : undefined}
      style={ {
        background,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        minHeight,
      } }
    >
      {backgroundMode === 'video' ? (
        <>
          <SectionBackgroundMediaLayer data={d} resolveUrl={resolveUrl} />
          {hasVideoBg && overlayEnabled && overlayOpacity > 0 ? (
            <div
              className="absolute inset-0 z-10 pointer-events-none"
              aria-hidden="true"
              style={ { background: overlayColor, opacity: overlayOpacity / 100 } }
            />
          ) : null}
        </>
      ) : null}

      <div className={(backgroundMode === 'video' ? 'relative z-20 ' : '') + 'mx-auto'} style={ { maxWidth: contentWidth } }>
        <div className={'mx-auto'}>
          <EditableText
            miniToolbar
            as={TitleTag}
            className={getStyleSlotRoleClassName('heading') + ' leading-[1.05]'}
            dataNbOverrideKey="title"
            style={resolveRoleElementStyle(
              globalDesign,
              elements,
              'title',
              'text',
              'heading',
              {
                ...(titleStyle || {}),
                ...(titleSize ? ({ ['--nb-font-size' as any]: titleSize } as any) : null),
              } as any,
            )}
            enabled={canInlineEdit}
            value={titleValue}
            onCommit={(v) => onUpdate({ title: v })}
            onClick={selectOverrideElement('title')}
          />
          {subtitleValue ? (
            <EditableText
              miniToolbar
              as="div"
              className={'mt-3 ' + getStyleSlotRoleClassName('subheading')}
              dataNbOverrideKey="subtitle"
              style={resolveRoleElementStyle(
                globalDesign,
                elements,
                'subtitle',
                'text',
                'subheading',
                {
                  ...(mutedStyle || {}),
                  ...(subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as any) : null),
                } as any,
              )}
              enabled={canInlineEdit}
              value={subtitleValue}
              onCommit={(v) => onUpdate({ subtitle: v })}
              multiline
              onClick={selectOverrideElement('subtitle')}
            />
          ) : null}

          <div
            className="mt-8"
          >
            <div className="space-y-0">
              {items.map((it, idx) => {
                const isOpen = openIndex === idx
                const title = String(it?.title || '')
                const text = String(it?.text || '')

                return (
                  <div
                    key={String(it?.id || idx)}
                    className="border-b border-light-gray"
                    style={{ paddingTop: itemPaddingY, paddingBottom: itemPaddingY, marginBottom: idx === items.length - 1 ? 0 : itemGap }}
                  >
                    <button
                      type="button"
                      className="w-full text-left flex items-start justify-between gap-6"
                      aria-expanded={isOpen ? 'true' : 'false'}
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                    >
                      <div
                        className="flex-1 min-w-0"
                        onClick={(e) => {
                          // Like Craftum: click selects settings, not toggles (in editor).
                          if (editorMode) e.stopPropagation()
                        }}
                      >
                        <EditableText
                          miniToolbar
                          as="div"
                          className={getStyleSlotRoleClassName('heading') + ' leading-snug'}
                          dataNbOverrideKey="itemTitle"
                          style={resolveRoleElementStyle(globalDesign, elements, 'itemTitle', 'text', 'heading')}
                          enabled={canInlineEdit}
                          value={title || `Вопрос ${idx + 1}`}
                          onCommit={(nextValue) => {
                            const next = [...items]
                            const prev = next[idx] || {}
                            next[idx] = { ...prev, title: nextValue }
                            onUpdate({ items: next })
                          }}
                          onClick={(e) => {
                            selectOverrideElement('itemTitle')(e)
                          }}
                        />
                      </div>

                      <span
                        data-nb-override-key="accordionIcon"
                        onClick={selectOverrideElement('accordionIcon', { stopPropagation: false })}
                        style={resolveRoleElementStyle(globalDesign, elements, 'accordionIcon', 'text', 'body')}
                        className="mt-1 shrink-0 inline-flex items-center justify-center text-slate"
                        aria-hidden="true"
                      >
                        <NbIcon icon={isOpen ? 'fa-chevron-up' : 'fa-chevron-down'} />
                      </span>
                    </button>

                    {isOpen && text ? (
                      <div className="mt-4 pr-10">
                        <EditableText
                          miniToolbar
                          as="div"
                          className={getStyleSlotRoleClassName('body') + ' leading-relaxed text-slate whitespace-pre-line'}
                          dataNbOverrideKey="itemText"
                          style={resolveRoleElementStyle(globalDesign, elements, 'itemText', 'text', 'body', { ...(mutedStyle || {}) } as any)}
                          enabled={canInlineEdit}
                          multiline
                          value={text}
                          onCommit={(nextValue) => {
                            const next = [...items]
                            const prev = next[idx] || {}
                            next[idx] = { ...prev, text: nextValue }
                            onUpdate({ items: next })
                          }}
                          onClick={(e) => {
                            selectOverrideElement('itemText')(e)
                          }}
                        />
                      </div>
                    ) : null}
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

