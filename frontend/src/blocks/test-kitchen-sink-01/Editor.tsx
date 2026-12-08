import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'
import { SectionBackgroundMediaLayer } from '@/blocks/_shared/SectionBackgroundMediaLayer'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { getElementOverridesMapByView, resolveElementStyle } from '@/blocks/_shared/elementOverrideStyles'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import clsx from 'clsx'
import NbIcon from '@components/UI/NbIcon'
import { testKitchenSink01Default } from './data'

export function TestKitchenSink01Editor(props: BlockRenderProps) {
  const { data, layout, viewMode = 'desktop', project } = props
  const d = (data || {}) as any
  const l = (layout || {}) as any
  const globalDesign = project?.globalDesign

  const editorMode = typeof (props as any)?.onUpdate === 'function'
  const canInlineEdit = !!(props as any)?.isSelected && editorMode
  const rawOverrides = (d as any)?.overrides
  const elements = getElementOverridesMapByView(rawOverrides, viewMode)

  const resolveUrl = useAssetUrlResolver()
  const skin = useBlockSkinAuto(d)

  const forceMobile = viewMode === 'mobile'
  const hasVideoBg = String(d?.backgroundMode || '').trim() === 'video' && !!String(d?.sectionBgVideoSrc || '').trim()

  const onUpdate = (patch: Record<string, any>) => {
    if (typeof (props as any)?.onUpdate === 'function') (props as any).onUpdate({ ...d, ...patch })
  }

  // 1. Text & Basic Data
  const title = String(d.title ?? testKitchenSink01Default.title ?? '')
  const subtitle = String(d.subtitle ?? testKitchenSink01Default.subtitle ?? '')
  const body = String(d.body ?? testKitchenSink01Default.body ?? '')
  const kicker = String(d.kicker ?? testKitchenSink01Default.kicker ?? '')

  // 2. Links & Buttons
  const showPrimary = d?.showPrimary !== false
  const showSecondary = d?.showSecondary === true

  const primaryText = String(d?.primaryText ?? testKitchenSink01Default.primaryText ?? '').trim()
  const secondaryText = String(d?.secondaryText ?? testKitchenSink01Default.secondaryText ?? '').trim()

  const primaryFromSchema = normalizeLink(d?.primaryLink ?? testKitchenSink01Default.primaryLink)
  const primaryFromOverride = normalizeLink((elements as any)?.primaryButton?.link)
  const primaryButtonLink = primaryFromOverride?.href ? primaryFromOverride : primaryFromSchema

  const secondaryFromSchema = normalizeLink(d?.secondaryLink ?? testKitchenSink01Default.secondaryLink)
  const secondaryFromOverride = normalizeLink((elements as any)?.secondaryButton?.link)
  const secondaryButtonLink = secondaryFromOverride?.href ? secondaryFromOverride : secondaryFromSchema
  
  // 3. Card/Surface styles (optional but strictly required if preset is used)
  const { cssVars, dataNbCardBg } = computeCardSurfaceStyle(d)

  // 3.1 Typography preset (desktop/mobile)
  const { titleSize, subtitleSize } = resolveHeroTypography(d, {
    forceMobile,
    fallbackTitle: undefined,
    fallbackSubtitle: undefined,
  })

  // 4. Layout
  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 88
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 24
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 88
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 24

  const TitleTag = resolveSeoHeadingTag(d?.titleTag ?? testKitchenSink01Default.titleTag ?? 'h1', 'h1') as any

  const mediaImageRaw = String(d?.mediaImage ?? testKitchenSink01Default.mediaImage ?? '').trim()
  const mediaImage = mediaImageRaw ? resolveUrl(mediaImageRaw) : ''
  const mediaImageAlt = String(d?.mediaImageAlt ?? testKitchenSink01Default.mediaImageAlt ?? '').trim()
  const mediaIconClassName = String(d?.mediaIcon?.icon || (testKitchenSink01Default as any)?.mediaIcon?.icon || '').trim()
  const mediaIconColor = String(d?.mediaIcon?.color || (testKitchenSink01Default as any)?.mediaIcon?.color || '').trim()

  return (
    <section
      className={clsx('relative w-full overflow-hidden', skin.tone === 'light' ? 'text-white' : 'text-neutral-900')}
      style={{ background: skin.background, paddingTop, paddingRight, paddingBottom, paddingLeft }}
      data-nb-card-bg={dataNbCardBg}
    >
      {hasVideoBg ? <SectionBackgroundMediaLayer data={d} resolveUrl={resolveUrl} /> : null}

      <div className="relative z-10 mx-auto" style={{ maxWidth: contentWidth }}>
        <div className={forceMobile ? 'flex flex-col gap-10' : 'grid grid-cols-12 gap-10 items-center'}>
          <div className={forceMobile ? '' : 'col-span-6'}>
            {kicker ? (
              <EditableText
                enabled={canInlineEdit}
                value={kicker}
                miniToolbar
                className={clsx('opacity-80 uppercase tracking-widest font-semibold', getStyleSlotRoleClassName('caption'))}
                style={resolveRoleElementStyle(globalDesign, elements, 'kicker', 'text', 'caption', skin.mutedStyle)}
                dataNbOverrideKey="kicker"
                onCommit={(v) => onUpdate({ kicker: v })}
              />
            ) : null}

            <EditableText
              miniToolbar
              as={TitleTag}
              enabled={canInlineEdit}
              value={title}
              richText
              multiline
              className={clsx('mt-4 leading-[1.05]', getStyleSlotRoleClassName('heading'))}
              style={resolveRoleElementStyle(
                globalDesign,
                elements,
                'title',
                'text',
                'heading',
                {
                  ...(skin.titleStyle || {}),
                  ...(titleSize ? ({ ['--nb-font-size' as any]: titleSize } as any) : null),
                } as any,
              )}
              dataNbOverrideKey="title"
              onCommit={(v) => onUpdate({ title: v })}
            />

            {subtitle ? (
              <EditableText
                enabled={canInlineEdit}
                value={subtitle}
                multiline
                miniToolbar
                className={clsx('mt-4 opacity-90', getStyleSlotRoleClassName('subheading'))}
                style={resolveRoleElementStyle(
                  globalDesign,
                  elements,
                  'subtitle',
                  'text',
                  'subheading',
                  {
                    ...(skin.mutedStyle || {}),
                    ...(subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as any) : null),
                  } as any,
                )}
                dataNbOverrideKey="subtitle"
                onCommit={(v) => onUpdate({ subtitle: v })}
              />
            ) : null}

            {body ? (
              <EditableText
                enabled={canInlineEdit}
                value={body}
                multiline
                miniToolbar
                className={clsx('mt-5 opacity-80', getStyleSlotRoleClassName('body'))}
                style={resolveRoleElementStyle(globalDesign, elements, 'body', 'text', 'body', skin.mutedStyle)}
                dataNbOverrideKey="body"
                onCommit={(v) => onUpdate({ body: v })}
              />
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {showPrimary ? (
                <a
                  href={primaryButtonLink.href || '#'}
                  target={primaryButtonLink.target || '_self'}
                  rel={primaryButtonLink.rel || undefined}
                  onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
                  className={clsx('global-button nb-cta inline-flex items-center gap-2', getStyleSlotRoleClassName('buttonPrimary'))}
                  style={resolveRoleElementStyle(globalDesign, elements, 'primaryButton', 'button', 'buttonPrimary')}
                  data-nb-override-key="primaryButton"
                >
                  <EditableText
                    miniToolbar
                    as="span"
                    enabled={canInlineEdit}
                    value={primaryText || 'Оставить заявку'}
                    dataNbOverrideKey="primaryButton"
                    onCommit={(v) => onUpdate({ primaryText: v })}
                    onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
                  />
                </a>
              ) : null}

              {showSecondary ? (
                <a
                  href={secondaryButtonLink.href || '#'}
                  target={secondaryButtonLink.target || '_self'}
                  rel={secondaryButtonLink.rel || undefined}
                  onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
                  className={clsx('global-button global-button--secondary nb-cta inline-flex items-center gap-2', getStyleSlotRoleClassName('buttonSecondary'))}
                  style={resolveRoleElementStyle(globalDesign, elements, 'secondaryButton', 'button', 'buttonSecondary')}
                  data-nb-override-key="secondaryButton"
                >
                  <EditableText
                    miniToolbar
                    as="span"
                    enabled={canInlineEdit}
                    value={secondaryText || 'Подробнее'}
                    dataNbOverrideKey="secondaryButton"
                    onCommit={(v) => onUpdate({ secondaryText: v })}
                    onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
                  />
                </a>
              ) : null}
            </div>
          </div>

          <div className={forceMobile ? '' : 'col-span-6'}>
            <div
              className={clsx('nb-surface border')}
              style={{ ...resolveElementStyle(elements, 'panel', 'surface'), ...cssVars }}
              data-nb-card-bg={dataNbCardBg}
              data-nb-override-key="panel"
            >
              <div className={forceMobile ? 'grid grid-cols-1 gap-4 p-6' : 'grid grid-cols-2 gap-4 p-6'}>
                <div>
                  <div className={clsx('opacity-80', getStyleSlotRoleClassName('caption'))}>Иконка (on-canvas)</div>
                  <div
                    className="mt-3 nb-surface border w-12 h-12 flex items-center justify-center"
                    data-nb-media-kind="icon"
                    data-nb-media-path="mediaIcon"
                  >
                    {mediaIconClassName ? (
                      <NbIcon icon={mediaIconClassName} style={mediaIconColor ? ({ color: mediaIconColor } as any) : undefined} />
                    ) : null}
                  </div>
                </div>

                <div>
                  <div className={clsx('opacity-80', getStyleSlotRoleClassName('caption'))}>Изображение (on-canvas)</div>
                  <div
                    className="mt-3 nb-media border aspect-[4/3]"
                    data-nb-media-kind="image"
                    data-nb-media-path="mediaImage"
                    data-nb-override-key="mediaSurface"
                    style={resolveElementStyle(elements, 'mediaSurface', 'surface') as any}
                  >
                    {mediaImage ? (
                      <img src={mediaImage} alt={mediaImageAlt || ''} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <div className={clsx('w-full h-full flex items-center justify-center', getStyleSlotRoleClassName('caption'))}>Выберите изображение</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
