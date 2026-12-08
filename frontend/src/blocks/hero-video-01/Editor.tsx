import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { heroVideo01Default } from './data'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { useEditorStore } from '@store/editorStore'
import { getElementOverridesMapByView, resolveElementStyle } from '@/blocks/_shared/elementOverrideStyles'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : Number(fallback)
  return Math.max(min, Math.min(max, n))
}

export function HeroVideo01Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const skin = useBlockSkinAuto(d)
  const resolveUrl = useAssetUrlResolver()

  const forceMobile = props?.viewMode === 'mobile'

  const { titleSize, subtitleSize } = resolveHeroTypography(d, {
    forceMobile,
    fallbackTitle: 'clamp(2.2rem, 4.8vw, 4.5rem)',
    fallbackSubtitle: 'clamp(1.02rem, 1.25vw, 1.15rem)',
  })

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 96
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 24
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 96
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 24

  const minHeightFromLayout = typeof l.minHeight === 'number' ? l.minHeight : undefined
  const minHeightVh = clampNumber(d.minHeightVh, heroVideo01Default.minHeightVh, 40, 100)

  const contentAlign = String(d.contentAlign || heroVideo01Default.contentAlign || 'center')
  const alignClass =
    contentAlign === 'left'
      ? 'items-start text-left'
      : contentAlign === 'right'
        ? 'items-end text-right'
        : 'items-center text-center'

  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate(patch)
  }

  const selectOverrideElement = (key: string) => (event: any) => {
    if (!props.blockId) return
    event?.stopPropagation?.()
    setOverrideElement(props.blockId, key)
  }

  const elements = getElementOverridesMapByView(d?.overrides, props?.viewMode)
  const primaryButtonOverrides = elements.primaryButton || {}
  const secondaryButtonOverrides = elements.secondaryButton || {}

  const videoEnabled = d.videoEnabled !== false
  const videoSrc = resolveUrl(String(d.videoSrc || heroVideo01Default.videoSrc || '').trim())
  const poster = resolveUrl(String(d.posterImage || heroVideo01Default.posterImage || '').trim())

  const overlayColor = String(d.overlayColor || heroVideo01Default.overlayColor || 'var(--color-text)')
  const overlayOpacity = clampNumber(d.overlayOpacity, heroVideo01Default.overlayOpacity, 0, 90)

  const showPrimary = d.showPrimary !== false
  const showSecondary = d.showSecondary !== false

  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const primaryFromOverride = normalizeLink((primaryButtonOverrides as any)?.link)
  const secondaryFromOverride = normalizeLink((secondaryButtonOverrides as any)?.link)
  const primaryEffective = primaryFromOverride?.href ? primaryFromOverride : primary
  const secondaryEffective = secondaryFromOverride?.href ? secondaryFromOverride : secondary

  const secondaryBtnClass =
    skin.tone === 'light'
      ? 'bg-white/10 text-white border border-white/20 hover:bg-white/15'
      : 'bg-white/70 text-night border border-light-gray hover:bg-white'

  return (
    <section
      className={`nb-hero-video-01 relative overflow-hidden${forceMobile ? ' nb-force-mobile' : ''}`}
      style={{
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        minHeight: minHeightFromLayout ?? `${minHeightVh}vh`,
        background: skin.background,
      }}
    >
      <div className="absolute inset-0 pointer-events-none">
        {poster ? (
          <img
            src={poster}
            alt={String(d.posterImageAlt || '')}
            className="absolute inset-0 w-full h-full object-cover"
            loading="lazy"
            data-nb-media-kind="image"
            data-nb-media-path="posterImage"
          />
        ) : null}

        {videoEnabled && videoSrc ? (
          <video
            className="absolute inset-0 w-full h-full object-cover motion-reduce:hidden"
            src={videoSrc}
            poster={poster || undefined}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            data-nb-media-kind="file"
            data-nb-media-path="videoSrc"
          />
        ) : null}

        <div
          className="absolute inset-0"
          style={{ backgroundColor: overlayColor, opacity: overlayOpacity / 100 }}
          aria-hidden="true"
        />
      </div>

      <div className="relative z-10 mx-auto" style={{ maxWidth: contentWidth }}>
        <div className={`min-h-[1px] flex flex-col justify-center ${alignClass}`}>
          {String(d.kicker || heroVideo01Default.kicker || '').trim() ? (
            <EditableText
              miniToolbar
              as="div"
              className={`text-xs tracking-[0.26em] uppercase ${skin.toneMutedClass}`}
              style={resolveElementStyle(elements, 'kicker', 'text', skin.mutedStyle || {})}
              enabled={canInlineEdit}
              value={String(d.kicker ?? heroVideo01Default.kicker)}
              dataNbOverrideKey="kicker"
              onCommit={(nextValue) => onUpdate({ kicker: nextValue })}
              onClick={selectOverrideElement('kicker')}
            />
          ) : null}

          <EditableText
            miniToolbar
            as="div"
            className={`${skin.toneTitleClass} ${getStyleSlotRoleClassName('h0')} mt-4`}
            style={resolveElementStyle(
              elements,
              'title',
              'text',
              {
                ...(skin.titleStyle || {}),
                ...(titleSize ? ({ ['--nb-font-size' as any]: titleSize } as any) : null),
                ['--nb-line-height' as any]: '1.03',
              } as any,
            )}
            enabled={canInlineEdit}
            multiline
            value={String(d.title ?? heroVideo01Default.title)}
            dataNbOverrideKey="title"
            onCommit={(nextValue) => onUpdate({ title: nextValue })}
            onClick={selectOverrideElement('title')}
          />

          {String(d.subtitle ?? heroVideo01Default.subtitle ?? '').trim() ? (
            <EditableText
              miniToolbar
              as="div"
              className={`${skin.toneMutedClass} ${getStyleSlotRoleClassName('h2')} mt-4 max-w-3xl`}
              style={resolveElementStyle(
                elements,
                'subtitle',
                'text',
                {
                  ...(skin.mutedStyle || {}),
                  ...(subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as any) : null),
                  ['--nb-line-height' as any]: '1.6',
                } as any,
              )}
              enabled={canInlineEdit}
              multiline
              value={String(d.subtitle ?? heroVideo01Default.subtitle)}
              dataNbOverrideKey="subtitle"
              onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
              onClick={selectOverrideElement('subtitle')}
            />
          ) : null}

          {(showPrimary || showSecondary) ? (
            <div className={`mt-8 flex flex-wrap gap-3 ${contentAlign === 'right' ? 'justify-end' : contentAlign === 'center' ? 'justify-center' : 'justify-start'}`}>
              {showPrimary ? (
                <a
                  className="nb-cta global-button inline-flex items-center"
                  href={primaryEffective?.href || '#'}
                  target={primaryEffective?.target || '_self'}
                  rel={primaryEffective?.rel || undefined}
                  data-nb-override-key="primaryButton"
                  style={resolveElementStyle(elements, 'primaryButton', 'button', undefined, { borderFromBg: true })}
                  onClick={(e) => {
                    selectOverrideElement('primaryButton')(e)
                    stopNavInEditor(e, canInlineEdit)
                  }}
                >
                  <EditableText
                    miniToolbar
                    as="span"
                    enabled={canInlineEdit}
                    value={String(d.primaryText ?? heroVideo01Default.primaryText)}
                    dataNbOverrideKey="primaryButton"
                    onCommit={(nextValue) => onUpdate({ primaryText: nextValue })}
                    onClick={(e) => {
                      selectOverrideElement('primaryButton')(e)
                      stopNavInEditor(e, canInlineEdit)
                    }}
                  />
                </a>
              ) : null}

              {showSecondary ? (
                <a
                  className={`nb-cta global-button inline-flex items-center ${secondaryBtnClass}`}
                  href={secondaryEffective?.href || '#'}
                  target={secondaryEffective?.target || '_self'}
                  rel={secondaryEffective?.rel || undefined}
                  data-nb-override-key="secondaryButton"
                  style={resolveElementStyle(elements, 'secondaryButton', 'button')}
                  onClick={(e) => {
                    selectOverrideElement('secondaryButton')(e)
                    stopNavInEditor(e, canInlineEdit)
                  }}
                >
                  <EditableText
                    miniToolbar
                    as="span"
                    enabled={canInlineEdit}
                    value={String(d.secondaryText ?? heroVideo01Default.secondaryText)}
                    dataNbOverrideKey="secondaryButton"
                    onCommit={(nextValue) => onUpdate({ secondaryText: nextValue })}
                    onClick={(e) => {
                      selectOverrideElement('secondaryButton')(e)
                      stopNavInEditor(e, canInlineEdit)
                    }}
                  />
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
