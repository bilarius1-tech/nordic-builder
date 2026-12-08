import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'
import { tokenColorVar } from '@/blocks/_shared/blockSkin'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { getElementOverridesMapByView, resolveElementStyle } from '@/blocks/_shared/elementOverrideStyles'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useEditorStore } from '@store/editorStore'
import NbIcon from '@components/UI/NbIcon'
import { testSandbox01Default } from './data'

export function TestSandbox01Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const resolveUrl = useAssetUrlResolver()

  const globalDesign = props?.project?.globalDesign

  const forceMobile = props?.viewMode === 'mobile'

  const skin = useBlockSkinAuto(d)
  const elements = getElementOverridesMapByView(d?.overrides, props?.viewMode)
  const cardSurface = computeCardSurfaceStyle(d)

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

  const videoSrcRaw = String(d?.sectionBgVideoSrc || '').trim()
  const videoSrc = backgroundMode === 'video' ? resolveUrl(videoSrcRaw) : ''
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
    if (backgroundMode === 'video') {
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

  const mediaImage = String(d?.mediaImage ?? testSandbox01Default.mediaImage ?? '')
  const mediaImageAlt = String(d?.mediaImageAlt ?? testSandbox01Default.mediaImageAlt ?? '')
  const mediaIconValue: any = d?.mediaIcon ?? testSandbox01Default.mediaIcon ?? {}
  const mediaIconClassName = `${String(mediaIconValue?.style || 'fas')} ${String(mediaIconValue?.icon || 'fa-star')}`.trim()
  const mediaIconColor = String(mediaIconValue?.color || '').trim()

  const titleValue = String(d?.title ?? testSandbox01Default.title)
  const subtitleValue = String(d?.subtitle ?? testSandbox01Default.subtitle)


  const bodyValue = String(d?.body ?? testSandbox01Default.body)


  const showCta = d?.showCta !== false
  const ctaLabel = String(d?.ctaLabel ?? testSandbox01Default.ctaLabel)
  const ctaFromSchema = normalizeLink(d?.ctaLink ?? testSandbox01Default.ctaLink)
  const ctaFromOverride = normalizeLink((elements as any)?.primaryButton?.link)
  const ctaLink = ctaFromOverride.href ? ctaFromOverride : ctaFromSchema

  return (
    <section
      data-nb-card-bg={cardSurface.dataNbCardBg}
      className={backgroundMode === 'video' ? 'relative overflow-hidden' : undefined}
      style={ {
        background,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        minHeight,
        ...(cardSurface.cssVars || {}),
      } }
    >
      {backgroundMode === 'video' ? (
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {videoSrc ? (
            <video
              className="absolute inset-0 w-full h-full object-cover motion-reduce:hidden"
              src={videoSrc}
              poster={poster || undefined}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
            />
          ) : null}

          {overlayEnabled && overlayOpacity > 0 ? (
            <div
              className="absolute inset-0"
              style={ { background: overlayColor, opacity: overlayOpacity / 100 } }
            />
          ) : null}
        </div>
      ) : null}

      <div className="mx-auto" style={ { maxWidth: contentWidth } }>
        <div className={(backgroundMode === 'video' ? 'relative ' : '') + 'mx-auto'}>
          <EditableText
            miniToolbar
            as="h2"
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
              className={'mt-3 max-w-3xl ' + getStyleSlotRoleClassName('subheading')}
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

          <div className={forceMobile ? 'mt-8 grid grid-cols-1 gap-4' : 'mt-10 grid grid-cols-12 gap-6'}>
            <div className={forceMobile ? '' : 'col-span-8'}>
              <div className={forceMobile ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-2 gap-4'}>
                <div className="nb-card shadow-nordic p-4 text-night">
                  <div className="text-xs font-semibold text-slate">Иконка (кликните на холсте)</div>
                  <div
                    className="mt-3 w-12 h-12 nb-surface border flex items-center justify-center"
                    data-nb-media-kind="icon"
                    data-nb-media-path="mediaIcon"
                  >
                    <NbIcon icon={mediaIconClassName} style={mediaIconColor ? ({ color: mediaIconColor } as any) : undefined} />
                  </div>
                </div>

                <div className="nb-card shadow-nordic p-4 text-night">
                  <div className="text-xs font-semibold text-slate">Изображение (кликните на холсте)</div>
                  <div
                    className="mt-3 aspect-[4/3] bg-light-gray/60 nb-media"
                    data-nb-media-kind="image"
                    data-nb-media-path="mediaImage"
                  >
                    {mediaImage ? (
                      <img
                        src={resolveUrl(mediaImage) || ''}
                        alt={mediaImageAlt || ''}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={(e) => {
                          ;(e.target as HTMLImageElement).style.opacity = '0.35'
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-slate">
                        Нажмите, чтобы выбрать
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div
                className="nb-surface backdrop-blur shadow-nordic p-6 text-night mt-4"
                data-nb-override-key="panel"
                style={resolveElementStyle(elements, 'panel', 'surface')}
                onClick={selectOverrideElement('panel')}
              >
                <div className="text-sm font-semibold">
                  Контент блока
                </div>
                <div className="mt-2 text-sm text-slate">
                  <EditableText
                    miniToolbar
                    as="div"
                    dataNbOverrideKey="body"
                    className={getStyleSlotRoleClassName('body')}
                    style={resolveRoleElementStyle(globalDesign, elements, 'body', 'text', 'body')}
                    enabled={canInlineEdit}
                    value={bodyValue}
                    onCommit={(v) => onUpdate({ body: v })}
                    multiline
                    onClick={selectOverrideElement('body')}
                  />
                </div>

              </div>
            </div>

            <div className={forceMobile ? '' : 'col-span-4'}>
              <div
                className="nb-surface backdrop-blur shadow-nordic p-6 text-night"
                data-nb-override-key="panel"
                style={resolveElementStyle(elements, 'panel', 'surface')}
                onClick={selectOverrideElement('panel')}
              >
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate">
                  CTA
                </div>
                {showCta && ctaLink.href ? (
                  <div className="mt-3">
                    <a
                      href={ctaLink.href || '#'}
                      target={ctaLink.target}
                      rel={ctaLink.rel}
                      onClick={(e) => {
                        selectOverrideElement('primaryButton', { stopPropagation: false })(e)
                        stopNavInEditor(e as any, editorMode)
                      }}
                      className={getStyleSlotRoleClassName('buttonPrimary') + ' nb-cta global-button inline-flex w-full items-center justify-center'}
                      data-nb-override-key="primaryButton"
                      style={resolveRoleElementStyle(globalDesign, elements, 'primaryButton', 'button', 'buttonPrimary', undefined, { borderFromBg: true })}
                    >
                      <EditableText
                        miniToolbar
                        dataNbOverrideKey="body"
                        as="span"
                        enabled={canInlineEdit}
                        value={ctaLabel}
                        onCommit={(v) => onUpdate({ ctaLabel: v })}
                        onClick={(e) => {
                          selectOverrideElement('primaryButton')(e)
                          stopNavInEditor(e as any, editorMode)
                        }}
                      />
                    </a>
                  </div>
                ) : (
                  <div className="mt-3 text-xs" style={ { ...(mutedStyle || {}) } }>
                    CTA выключен или не задана ссылка.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

