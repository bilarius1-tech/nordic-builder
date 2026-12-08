import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { SectionBackgroundMediaLayer } from '@/blocks/_shared/SectionBackgroundMediaLayer'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { getElementOverridesMapByView, resolveElementStyle, toFiniteNumber } from '@/blocks/_shared/elementOverrideStyles'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useEditorStore } from '@store/editorStore'
import { heroSplitImage01Default } from './data'

export function HeroSplitImage01Editor(props: any) {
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
    fallbackTitle: 'clamp(2.6rem, 4.4vw, 4.2rem)',
    fallbackSubtitle: 'clamp(1.05rem, 1.5vw, 1.25rem)',
  })

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 96
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 24
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 96
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 24
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const backgroundMode = String(d?.backgroundMode || '')
  const hasVideoBg = backgroundMode === 'video' && !!String(d?.sectionBgVideoSrc || '').trim()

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

  const kickerValue = String(d?.kicker ?? heroSplitImage01Default.kicker ?? '').trim()
  const layoutVariant = String(d?.layoutVariant ?? heroSplitImage01Default.layoutVariant ?? 'equal')
  const titleValue = String(d?.title ?? heroSplitImage01Default.title)
  const subtitleValue = String(d?.subtitle ?? heroSplitImage01Default.subtitle)
  const bodyValue = String(d?.body ?? heroSplitImage01Default.body ?? '').trim()
  const ctaMetaValue = String(d?.ctaMeta ?? heroSplitImage01Default.ctaMeta ?? '').trim()

  const TitleTag = resolveSeoHeadingTag(d?.titleTag ?? heroSplitImage01Default.titleTag ?? 'h1', 'h1') as any

  const showPrimary = d?.showPrimary !== false
  const primaryText = String(d?.primaryText ?? heroSplitImage01Default.primaryText ?? '')
  const primaryFromSchema = normalizeLink(d?.primaryLink ?? heroSplitImage01Default.primaryLink)
  const primaryFromOverride = normalizeLink((elements as any)?.primaryButton?.link)
  const primaryLink = primaryFromOverride?.href ? primaryFromOverride : primaryFromSchema

  const showSecondary = d?.showSecondary === true
  const secondaryText = String(d?.secondaryText ?? heroSplitImage01Default.secondaryText ?? '')
  const secondaryFromSchema = normalizeLink(d?.secondaryLink ?? heroSplitImage01Default.secondaryLink)
  const secondaryFromOverride = normalizeLink((elements as any)?.secondaryButton?.link)
  const secondaryLink = secondaryFromOverride?.href ? secondaryFromOverride : secondaryFromSchema

  const mediaImageRaw = String(d?.mediaImage ?? heroSplitImage01Default.mediaImage ?? '').trim()
  const mediaImage = mediaImageRaw ? resolveUrl(mediaImageRaw) : ''
  const mediaImageAlt = String(d?.mediaImageAlt ?? heroSplitImage01Default.mediaImageAlt ?? '')
  const mediaCaptionValue = String(d?.mediaCaption ?? heroSplitImage01Default.mediaCaption ?? '').trim()

  const mediaSurfaceOverrides = (elements as any)?.mediaSurface || {}

  const mediaFitFromSchema = String(d?.mediaFit ?? heroSplitImage01Default.mediaFit ?? 'cover')
  const mediaFitFromOverride = String(mediaSurfaceOverrides?.mediaFit || '').trim()
  const mediaFit = mediaFitFromOverride === 'contain' || mediaFitFromOverride === 'cover' ? mediaFitFromOverride : mediaFitFromSchema
  const mediaObjectFit = mediaFit === 'contain' ? 'contain' : 'cover'

  const mediaPaddingTop = typeof d?.mediaPaddingTop === 'number' ? d.mediaPaddingTop : (heroSplitImage01Default as any).mediaPaddingTop ?? 0
  const mediaPaddingRight = typeof d?.mediaPaddingRight === 'number' ? d.mediaPaddingRight : (heroSplitImage01Default as any).mediaPaddingRight ?? 0
  const mediaPaddingBottom = typeof d?.mediaPaddingBottom === 'number' ? d.mediaPaddingBottom : (heroSplitImage01Default as any).mediaPaddingBottom ?? 0
  const mediaPaddingLeft = typeof d?.mediaPaddingLeft === 'number' ? d.mediaPaddingLeft : (heroSplitImage01Default as any).mediaPaddingLeft ?? 0

  const mediaPadXOverride = toFiniteNumber(mediaSurfaceOverrides?.paddingX)
  const mediaPadYOverride = toFiniteNumber(mediaSurfaceOverrides?.paddingY)

  const effectiveMediaPaddingTop = mediaPadYOverride !== undefined ? mediaPadYOverride : mediaPaddingTop
  const effectiveMediaPaddingRight = mediaPadXOverride !== undefined ? mediaPadXOverride : mediaPaddingRight
  const effectiveMediaPaddingBottom = mediaPadYOverride !== undefined ? mediaPadYOverride : mediaPaddingBottom
  const effectiveMediaPaddingLeft = mediaPadXOverride !== undefined ? mediaPadXOverride : mediaPaddingLeft

  const mediaSide = String(d?.mediaSide ?? heroSplitImage01Default.mediaSide ?? 'right')
  const mediaLeft = !forceMobile && mediaSide === 'left'

  const textColClass = forceMobile ? '' : (layoutVariant === 'narrowText' ? 'col-span-4 ' : layoutVariant === 'wideText' ? 'col-span-8 ' : 'col-span-6 ')
  const mediaColClass = forceMobile ? '' : (layoutVariant === 'narrowText' ? 'col-span-8 ' : layoutVariant === 'wideText' ? 'col-span-4 ' : 'col-span-6 ')

  return (
    <section
      className={forceMobile ? 'nb-hero-split-image-01 nb-force-mobile' : 'nb-hero-split-image-01'}
      style={ {
        background: skin.background,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        minHeight,
      } }
    >
      {hasVideoBg ? <SectionBackgroundMediaLayer data={d} resolveUrl={resolveUrl} /> : null}

      <div className="mx-auto" style={ { maxWidth: contentWidth } }>
        <div className={forceMobile ? 'flex flex-col gap-10' : 'grid grid-cols-12 gap-12 items-center'} style={hasVideoBg ? ({ position: 'relative', zIndex: 1 } as any) : undefined}>
          <div className={textColClass + (mediaLeft ? 'order-2' : 'order-1')}>
            <div
              data-nb-override-key="panel"
              style={resolveElementStyle(elements, 'panel', 'surface') as any}
              onClick={selectOverrideElement('panel')}
            >
              {kickerValue ? (
                <div className="text-xs font-semibold uppercase tracking-[0.18em]">
                  <EditableText
                    miniToolbar
                    as="span"
                    className={getStyleSlotRoleClassName('caption')}
                    style={resolveRoleElementStyle(globalDesign, elements, 'kicker', 'text', 'caption', { ...(skin.mutedStyle || {}) } as any)}
                    enabled={canInlineEdit}
                    value={kickerValue}
                    dataNbOverrideKey="kicker"
                    onCommit={(v) => onUpdate({ kicker: v })}
                    onClick={selectOverrideElement('kicker')}
                  />
                </div>
              ) : null}

              <EditableText
                miniToolbar
                as={TitleTag}
                className={getStyleSlotRoleClassName('h0') + ' leading-[1.05]'}
                style={resolveRoleElementStyle(
                  globalDesign,
                  elements,
                  'title',
                  'text',
                  'h0',
                  titleSize ? ({ ['--nb-font-size' as any]: titleSize, ...(skin.titleStyle || {}) } as any) : (skin.titleStyle as any),
                )}
                enabled={canInlineEdit}
                multiline
                value={titleValue}
                dataNbOverrideKey="title"
                onCommit={(v) => onUpdate({ title: v })}
                onClick={selectOverrideElement('title')}
              />

              {subtitleValue ? (
                <EditableText
                  miniToolbar
                  as="div"
                  className={getStyleSlotRoleClassName('h2') + ' mt-6'}
                  style={resolveRoleElementStyle(
                    globalDesign,
                    elements,
                    'subtitle',
                    'text',
                    'h2',
                    subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize, ...(skin.mutedStyle || {}) } as any) : ({ ...(skin.mutedStyle || {}) } as any),
                  )}
                  enabled={canInlineEdit}
                  multiline
                  value={subtitleValue}
                  dataNbOverrideKey="subtitle"
                  onCommit={(v) => onUpdate({ subtitle: v })}
                  onClick={selectOverrideElement('subtitle')}
                />
              ) : null}

              {bodyValue ? (
                <EditableText
                  miniToolbar
                  as="div"
                  className={getStyleSlotRoleClassName('body') + ' mt-4'}
                  style={resolveRoleElementStyle(globalDesign, elements, 'body', 'text', 'body', { ...(skin.mutedStyle || {}) } as any)}
                  enabled={canInlineEdit}
                  multiline
                  value={bodyValue}
                  dataNbOverrideKey="body"
                  onCommit={(v) => onUpdate({ body: v })}
                  onClick={selectOverrideElement('body')}
                />
              ) : null}

              {(showPrimary || showSecondary) ? (
                <div className="mt-10 flex flex-wrap gap-4">
                  {showPrimary ? (
                    <a
                      className={getStyleSlotRoleClassName('buttonPrimary') + ' nb-cta global-button inline-flex items-center'}
                      href={primaryLink.href || '#'}
                      target={primaryLink.target || '_self'}
                      rel={primaryLink.rel || undefined}
                      onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
                      data-nb-override-key="primaryButton"
                      style={resolveRoleElementStyle(globalDesign, elements, 'primaryButton', 'button', 'buttonPrimary', undefined, { borderFromBg: true })}
                    >
                      <EditableText
                        miniToolbar
                        as="span"
                        enabled={canInlineEdit}
                        value={primaryText}
                        dataNbOverrideKey="primaryButton"
                        onCommit={(v) => onUpdate({ primaryText: v })}
                        onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
                      />
                    </a>
                  ) : null}

                  {showSecondary ? (
                    <a
                      className={getStyleSlotRoleClassName('buttonSecondary') + ' nb-cta global-button global-button--secondary inline-flex items-center'}
                      href={secondaryLink.href || '#'}
                      target={secondaryLink.target || '_self'}
                      rel={secondaryLink.rel || undefined}
                      onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
                      data-nb-override-key="secondaryButton"
                      style={resolveRoleElementStyle(globalDesign, elements, 'secondaryButton', 'button', 'buttonSecondary', undefined, { borderFromBg: true })}
                    >
                      <EditableText
                        miniToolbar
                        as="span"
                        enabled={canInlineEdit}
                        value={secondaryText}
                        dataNbOverrideKey="secondaryButton"
                        onCommit={(v) => onUpdate({ secondaryText: v })}
                        onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
                      />
                    </a>
                  ) : null}

                  {ctaMetaValue ? (
                    <EditableText
                      miniToolbar
                      as="span"
                      className={getStyleSlotRoleClassName('caption') + ' self-center'}
                      style={resolveRoleElementStyle(globalDesign, elements, 'ctaMeta', 'text', 'caption', { ...(skin.mutedStyle || {}) } as any)}
                      enabled={canInlineEdit}
                      value={ctaMetaValue}
                      dataNbOverrideKey="ctaMeta"
                      onCommit={(v) => onUpdate({ ctaMeta: v })}
                      onClick={selectOverrideElement('ctaMeta')}
                    />
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <div className={mediaColClass + (mediaLeft ? 'order-1' : 'order-2')}>
            <div
              className="nb-media w-full overflow-hidden"
              data-nb-media-kind="image"
              data-nb-media-path="mediaImage"
              data-nb-override-key="mediaSurface"
              style={resolveElementStyle(elements, 'mediaSurface', 'surface') as any}
              onClick={selectOverrideElement('mediaSurface')}
            >
              <div
                style={ {
                  paddingTop: effectiveMediaPaddingTop,
                  paddingRight: effectiveMediaPaddingRight,
                  paddingBottom: effectiveMediaPaddingBottom,
                  paddingLeft: effectiveMediaPaddingLeft,
                } }
              >
                {mediaImage ? (
                  <img
                    src={mediaImage}
                    alt={mediaImageAlt}
                    className="w-full h-full"
                    style={ { aspectRatio: '4 / 3', objectFit: mediaObjectFit } as any }
                    loading="lazy"
                  />
                ) : (
                  <div className={getStyleSlotRoleClassName('caption') + ' aspect-[4/3] w-full flex items-center justify-center text-center'}>
                    Выберите картинку
                  </div>
                )}

                {mediaCaptionValue ? (
                  <EditableText
                    miniToolbar
                    as="div"
                    className={getStyleSlotRoleClassName('caption') + ' mt-3'}
                    style={resolveRoleElementStyle(globalDesign, elements, 'mediaCaption', 'text', 'caption', { ...(skin.mutedStyle || {}) } as any)}
                    enabled={canInlineEdit}
                    value={mediaCaptionValue}
                    dataNbOverrideKey="mediaCaption"
                    onCommit={(v) => onUpdate({ mediaCaption: v })}
                    onClick={selectOverrideElement('mediaCaption')}
                  />
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

