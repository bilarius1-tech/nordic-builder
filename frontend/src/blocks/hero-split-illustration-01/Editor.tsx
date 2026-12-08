import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'
import { getElementOverridesMapByView, resolveElementStyle } from '@/blocks/_shared/elementOverrideStyles'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { SectionBackgroundMediaLayer } from '@/blocks/_shared/SectionBackgroundMediaLayer'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { heroSplitIllustration01Default } from './data'

export function HeroSplitIllustration01Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const resolveUrl = useAssetUrlResolver()

  const globalDesign = props?.project?.globalDesign

  const forceMobile = props?.viewMode === 'mobile'

  const skin = useBlockSkinAuto(d)
  const hasVideoBg = String(d?.backgroundMode || '').trim() === 'video' && !!String(d?.sectionBgVideoSrc || '').trim()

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

  const editorMode = typeof props?.onUpdate === 'function'
  const canInlineEdit = !!props?.isSelected && editorMode
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const titleValue = String(d?.title ?? heroSplitIllustration01Default.title)
  const bodyValue = String(d?.body ?? heroSplitIllustration01Default.body)

  const TitleTag = resolveSeoHeadingTag(d?.titleTag ?? heroSplitIllustration01Default.titleTag, 'h1') as keyof JSX.IntrinsicElements

  const ctaLabel = String(d?.ctaLabel ?? heroSplitIllustration01Default.ctaLabel)
  const ctaLink = normalizeLink(d?.ctaLink ?? heroSplitIllustration01Default.ctaLink)
  const primaryButtonOverrides = (elements as any)?.primaryButton
  const primaryFromOverride = normalizeLink((primaryButtonOverrides as any)?.link)
  const ctaEffective = primaryFromOverride && String(primaryFromOverride?.href || '').trim() ? primaryFromOverride : ctaLink

  const mediaSrcRaw = String(d?.mediaSrc ?? heroSplitIllustration01Default.mediaSrc ?? '').trim()
  const mediaSrc = mediaSrcRaw ? resolveUrl(mediaSrcRaw) : ''
  const mediaAlt = String(d?.mediaSrcAlt ?? heroSplitIllustration01Default.mediaSrcAlt ?? '')

  return (
    <section
      className={forceMobile ? 'nb-hero-split-illustration-01 nb-force-mobile' : 'nb-hero-split-illustration-01'}
      style={{
        background: skin.background,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        minHeight,
      }}
    >
      {hasVideoBg ? <SectionBackgroundMediaLayer data={d} resolveUrl={resolveUrl} /> : null}
      <div className="mx-auto" style={ { maxWidth: contentWidth } }>
        <div
          className={forceMobile ? 'flex flex-col gap-10' : 'grid grid-cols-12 gap-12 items-center'}
          style={hasVideoBg ? ({ position: 'relative', zIndex: 1 } as any) : undefined}
        >
          <div className={forceMobile ? '' : 'col-span-6'}>
          <EditableText
            miniToolbar
            as={TitleTag as any}
            className={getStyleSlotRoleClassName('h0') + ' leading-[1.05]'}
            style={resolveRoleElementStyle(
              globalDesign,
              elements,
              'title',
              'text',
              'h0',
              titleSize ? ({ ['--nb-font-size' as any]: titleSize } as any) : undefined,
            )}
            enabled={canInlineEdit}
            multiline
            value={titleValue}
            dataNbOverrideKey="title"
            onCommit={(v) => onUpdate({ title: v })}
          />
          <EditableText
            miniToolbar
            as="div"
            className={getStyleSlotRoleClassName('body') + ' mt-6'}
            style={resolveRoleElementStyle(
              globalDesign,
              elements,
              'body',
              'text',
              'body',
              subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as any) : undefined,
            )}
            enabled={canInlineEdit}
            multiline
            value={bodyValue}
            dataNbOverrideKey="body"
            onCommit={(v) => onUpdate({ body: v })}
          />

          <div className="mt-8">
            <a
              className={getStyleSlotRoleClassName('buttonPrimary') + ' nb-cta global-button inline-flex items-center'}
              href={ctaEffective.href || '#'}
              target={ctaEffective.target || '_self'}
              rel={ctaEffective.rel || undefined}
              onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
              data-nb-override-key="primaryButton"
              style={resolveRoleElementStyle(globalDesign, elements, 'primaryButton', 'button', 'buttonPrimary', undefined, { borderFromBg: true })}
            >
              <EditableText
                miniToolbar
                as="span"
                enabled={canInlineEdit}
                value={ctaLabel}
                dataNbOverrideKey="primaryButton"
                onCommit={(v) => onUpdate({ ctaLabel: v })}
                onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
              />
            </a>
          </div>
        </div>

        <div className={forceMobile ? '' : 'col-span-6'}>
          <div
            className="w-full nb-media overflow-hidden"
            data-nb-media-kind="image"
            data-nb-media-path="mediaSrc"
            data-nb-override-key="mediaSurface"
            style={resolveElementStyle(elements, 'mediaSurface', 'surface') as any}
          >
            {mediaSrc ? (
              <img
                src={mediaSrc}
                alt={mediaAlt}
                className="w-full h-auto object-contain"
                loading="lazy"
              />
            ) : (
              <div className={getStyleSlotRoleClassName('caption') + ' w-full text-center'}>
                Выберите изображение
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </section>
  )
}

