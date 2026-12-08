import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'
import { SectionBackgroundMediaLayer } from '@/blocks/_shared/SectionBackgroundMediaLayer'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { getElementOverridesMapByView, resolveElementStyle } from '@/blocks/_shared/elementOverrideStyles'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import clsx from 'clsx'
import { heroPortfolio01Default } from './data'

export function HeroPortfolio01Editor(props: BlockRenderProps) {
  const { data, layout, onUpdate, viewMode = 'desktop', project } = props
  const d = ((data || {}) as any) ?? {}
  const l = (layout || {}) as any
  const globalDesign = project?.globalDesign

  const isEditorMode = typeof onUpdate === 'function'
  const elements = getElementOverridesMapByView(d.overrides, viewMode)

  const resolveUrl = useAssetUrlResolver()
  const skin = useBlockSkinAuto(d)

  // 1. Text & Basic Data
  const kicker = String(d.kicker ?? heroPortfolio01Default.kicker ?? '')
  const title = String(d.title ?? heroPortfolio01Default.title ?? '')
  const subtitle = String(d.subtitle ?? heroPortfolio01Default.subtitle ?? '')
  const body = String(d.body ?? heroPortfolio01Default.body ?? '')
  const aboutTitle = String(d.aboutTitle ?? heroPortfolio01Default.aboutTitle ?? '')
  const aboutText = String(d.aboutText ?? heroPortfolio01Default.aboutText ?? '')

  // 2. Links
  const primaryButtonLink = normalizeLink(elements['primaryButton']?.link || d.primaryLink)
  const cvLink = normalizeLink(elements['cvLink']?.link || d.cvLink)
  
  // 3. Card/Surface styles (optional but strictly required if preset is used)
  const { cssVars, dataNbCardBg } = computeCardSurfaceStyle(d)

  // 4. Layout
  const contentWidthClass = l.contentWidth || 'max-w-7xl'
  const paddingTop = l.paddingTop || 'var(--nb-spacing-3xl)'
  const paddingBottom = l.paddingBottom || 'var(--nb-spacing-3xl)'
  const paddingLeft = l.paddingLeft || '0px'
  const paddingRight = l.paddingRight || '0px'

  const HeadingTag = resolveSeoHeadingTag(d.titleTag ?? heroPortfolio01Default.titleTag ?? 'h1', 'h1')

  return (
    <div
      className={clsx('relative w-full overflow-hidden flex flex-col', skin.toneTitleClass)}
      style={{ background: skin.background, paddingTop, paddingBottom, paddingLeft, paddingRight }}
    >
      <SectionBackgroundMediaLayer data={d} />
      
      <div className={clsx('relative w-full mx-auto px-4 z-10', contentWidthClass)}>
        <div className="grid grid-cols-12 gap-10 items-center">
          {/* Center (media) — on mobile идет первым */}
          <div className="col-span-12 lg:col-span-6 order-1 lg:order-2">
            {d.mediaImage && (
              <div
                className={clsx(
                  'w-full nb-media overflow-hidden',
                )}
                style={{
                  ...resolveElementStyle(elements, 'mediaSurface', 'surface'),
                  ...cssVars,
                }}
                data-nb-card-bg={dataNbCardBg}
                data-nb-override-key="mediaSurface"
              >
                <img
                  src={resolveUrl(d.mediaImage)}
                  alt={d.mediaImageAlt || heroPortfolio01Default.mediaImageAlt || 'Портрет'}
                  className="w-full h-full object-cover block"
                  style={{ aspectRatio: '3 / 4' }}
                  data-nb-media-path="mediaImage"
                />
              </div>
            )}
          </div>

          {/* Left (name/profession/button) */}
          <div className="col-span-12 lg:col-span-3 order-2 lg:order-1">
            {kicker && (
              <EditableText
                enabled={isEditorMode}
                value={kicker}
                miniToolbar
                className={clsx('mb-3 opacity-80 uppercase tracking-widest text-sm font-semibold', getStyleSlotRoleClassName('caption'))}
                style={resolveRoleElementStyle(globalDesign, elements, 'kicker', 'text', 'caption')}
                dataNbOverrideKey="kicker"
                onCommit={(v) => onUpdate?.({ kicker: v })}
              />
            )}

            <HeadingTag className={clsx('mb-4', getStyleSlotRoleClassName('heading'))}>
              <EditableText
                enabled={isEditorMode}
                value={title}
                richText
                miniToolbar
                className="w-full font-bold"
                style={resolveRoleElementStyle(globalDesign, elements, 'title', 'text', 'heading', skin.titleStyle)}
                dataNbOverrideKey="title"
                onCommit={(v) => onUpdate?.({ title: v })}
              />
            </HeadingTag>

            {subtitle && (
              <EditableText
                enabled={isEditorMode}
                value={subtitle}
                multiline
                miniToolbar
                className={clsx('mb-6 opacity-90', getStyleSlotRoleClassName('subheading'))}
                style={resolveRoleElementStyle(globalDesign, elements, 'subtitle', 'text', 'subheading', skin.mutedStyle)}
                dataNbOverrideKey="subtitle"
                onCommit={(v) => onUpdate?.({ subtitle: v })}
              />
            )}

            {body && (
              <EditableText
                enabled={isEditorMode}
                value={body}
                multiline
                miniToolbar
                className={clsx('mb-6 opacity-80', getStyleSlotRoleClassName('body'))}
                style={resolveRoleElementStyle(globalDesign, elements, 'body', 'text', 'body', skin.mutedStyle)}
                dataNbOverrideKey="body"
                onCommit={(v) => onUpdate?.({ body: v })}
              />
            )}

            {(d.showPrimary ?? heroPortfolio01Default.showPrimary) && (
              <a
                href={primaryButtonLink.href || '#'}
                target={primaryButtonLink.target || '_self'}
                rel={primaryButtonLink.rel}
                onClick={(e) => stopNavInEditor(e as any, isEditorMode)}
                className={clsx('global-button nb-cta inline-flex items-center justify-center', getStyleSlotRoleClassName('buttonPrimary'))}
                style={resolveRoleElementStyle(globalDesign, elements, 'primaryButton', 'button', 'buttonPrimary')}
                data-nb-override-key="primaryButton"
              >
                {d.primaryText || heroPortfolio01Default.primaryText || 'Связаться'}
              </a>
            )}
          </div>

          {/* Right (about + CV) */}
          <div className="col-span-12 lg:col-span-3 order-3 lg:order-3">
            {aboutTitle && (
              <EditableText
                enabled={isEditorMode}
                value={aboutTitle}
                miniToolbar
                className={clsx('mb-3 font-semibold', getStyleSlotRoleClassName('subheading'))}
                style={resolveRoleElementStyle(globalDesign, elements, 'aboutTitle', 'text', 'subheading')}
                dataNbOverrideKey="aboutTitle"
                onCommit={(v) => onUpdate?.({ aboutTitle: v })}
              />
            )}

            {aboutText && (
              <EditableText
                enabled={isEditorMode}
                value={aboutText}
                multiline
                miniToolbar
                className={clsx('mb-4 opacity-80', getStyleSlotRoleClassName('body'))}
                style={resolveRoleElementStyle(globalDesign, elements, 'aboutText', 'text', 'body', skin.mutedStyle)}
                dataNbOverrideKey="aboutText"
                onCommit={(v) => onUpdate?.({ aboutText: v })}
              />
            )}

            {(d.showCv ?? heroPortfolio01Default.showCv) && (
              <a
                href={cvLink.href || '#'}
                target={cvLink.target || '_self'}
                rel={cvLink.rel}
                onClick={(e) => stopNavInEditor(e as any, isEditorMode)}
                className={clsx('inline-flex items-center underline underline-offset-4', getStyleSlotRoleClassName('buttonSecondary'))}
                style={resolveRoleElementStyle(globalDesign, elements, 'cvLink', 'button', 'buttonSecondary')}
                data-nb-override-key="cvLink"
              >
                {d.cvText || heroPortfolio01Default.cvText || 'Скачать CV'}
              </a>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
