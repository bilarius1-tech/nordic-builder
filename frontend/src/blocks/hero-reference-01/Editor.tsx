import type { BlockRenderProps } from '@/types'
import type { CSSProperties, MouseEvent } from 'react'
import { EditableText } from '@/components/EditableText/EditableText'
import NbIcon from '@components/UI/NbIcon'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { useEditorStore } from '@store/editorStore'
import { getElementOverridesMapByView, resolveElementStyle } from '@/blocks/_shared/elementOverrideStyles'
import { heroReference01Default } from './data'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'

type IconValue = {
  icon?: string
  style?: string
  color?: string
  size?: number
}

function resolveIconValue(v: unknown, fallbackColor: string): { iconRef: string; color: string; size?: number } {
  if (typeof v === 'string') {
    const iconRef = v.trim()
    return { iconRef, color: String(fallbackColor || 'var(--color-primary)').trim() || 'var(--color-primary)' }
  }

  const val = (v && typeof v === 'object' ? (v as IconValue) : {}) as IconValue
  const icon = String(val?.icon || '').trim()
  const style = String(val?.style || '').trim()
  const color = String(val?.color || fallbackColor || 'var(--color-primary)').trim() || (fallbackColor || 'var(--color-primary)')
  const size = typeof val?.size === 'number' && Number.isFinite(val.size) ? val.size : undefined

  if (!icon) return { iconRef: '', color, size }

  if (
    icon.includes('lucide:') ||
    icon.startsWith('nb-asset://') ||
    /^data:image\/svg\+xml/i.test(icon) ||
    /\.svg(?:[?#].*)?$/i.test(icon)
  ) {
    return { iconRef: icon, color, size }
  }

  const iconRef = style ? `${style} ${icon}` : icon
  return { iconRef, color, size }
}

function overlayColorMix(color: string, opacity: number): string {
  const safeOpacity = Math.max(0, Math.min(90, Number(opacity) || 0))
  return `color-mix(in srgb, ${color} ${safeOpacity}%, transparent)`
}

function buildOverlay(d: any): string {
  const mode = String(d?.overlayMode || heroReference01Default.overlayMode || 'gradient')
  const opacity = Number(d?.overlayOpacity ?? heroReference01Default.overlayOpacity ?? 55)
  if (mode === 'none') return ''

  if (mode === 'solid') {
    const color = String(d?.overlayColor || heroReference01Default.overlayColor || 'var(--color-text)')
    const mix = overlayColorMix(color, opacity)
    return `linear-gradient(${mix}, ${mix})`
  }

  const from = String(d?.overlayGradientFrom || heroReference01Default.overlayGradientFrom || 'var(--color-text)')
  const to = String(d?.overlayGradientTo || heroReference01Default.overlayGradientTo || 'transparent')
  const angle = Number(d?.overlayGradientAngle ?? heroReference01Default.overlayGradientAngle ?? 120)
  const safeAngle = Number.isFinite(angle) ? Math.max(0, Math.min(360, angle)) : 120

  const mixFrom = overlayColorMix(from, opacity)
  const mixTo = overlayColorMix(to, opacity)
  return `linear-gradient(${safeAngle}deg, ${mixFrom}, ${mixTo})`
}

export function HeroReference01Editor(props: BlockRenderProps) {
  const { data, layout } = props
  const d: any = data || {}
  const l: any = layout || {}

  const resolveUrl = useAssetUrlResolver()
  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate(patch)
  }

  const selectOverrideElement = (key: string) => (event: MouseEvent) => {
    if (!props.blockId) return
    event.stopPropagation()
    setOverrideElement(props.blockId, key)
  }

  const elementOverrides = getElementOverridesMapByView(d?.overrides, props?.viewMode)

  const forceMobile = props?.viewMode === 'mobile'
  const { titleSize, subtitleSize } = resolveHeroTypography(d, {
    forceMobile,
    fallbackTitle: 'clamp(2.4rem, 4.3vw, 4.1rem)',
    fallbackSubtitle: 'clamp(1.05rem, 1.5vw, 1.25rem)',
  })

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 96
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 24
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 96
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 24
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const layoutAlignRaw = forceMobile ? (l?.mobile?.contentAlign ?? l?.contentAlign) : l?.contentAlign
  const align = String(layoutAlignRaw || 'left')
  const isStretch = align === 'stretch'

  const textAlignClass =
    align === 'center' ? 'text-center' :
    align === 'right' ? 'text-right' :
    'text-left'

  const justifyClass =
    align === 'center' ? 'justify-center' :
    align === 'right' ? 'justify-end' :
    'justify-start'

  const tone = String(d.tone || heroReference01Default.tone || 'light')
  const accentColor = String(d.accentColor || heroReference01Default.accentColor || 'var(--color-primary)')

  const textColor = tone === 'light' ? 'var(--color-background)' : 'var(--color-text)'
  const mutedColor =
    tone === 'light' ? 'color-mix(in srgb, var(--color-background) 85%, transparent)' : 'var(--color-text-muted)'
  const panelBg =
    tone === 'light'
      ? 'color-mix(in srgb, var(--color-background) 12%, transparent)'
      : 'color-mix(in srgb, var(--color-background) 85%, transparent)'
  const panelBorder = tone === 'light' ? 'color-mix(in srgb, var(--color-background) 20%, transparent)' : 'var(--color-border)'

  const titleTagRaw = String(d.titleTag || heroReference01Default.titleTag || 'h1')
  const titleTag = (['div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const).includes(titleTagRaw as any) ? titleTagRaw : 'h1'

  const backgroundImage = resolveUrl(String(d.backgroundImage || heroReference01Default.backgroundImage || '').trim())
  const backgroundVideoEnabled = d.backgroundVideoEnabled === true
  const backgroundVideoSrc = resolveUrl(String(d.backgroundVideoSrc || heroReference01Default.backgroundVideoSrc || '').trim())
  const backgroundVideoPoster = resolveUrl(String(d.backgroundVideoPoster || heroReference01Default.backgroundVideoPoster || '').trim())
  const backgroundVideoPosterAlt = String(d.backgroundVideoPosterAlt || heroReference01Default.backgroundVideoPosterAlt || '')
  const overlayLayer = buildOverlay(d)

  const showBadge = d.showBadge !== false && String(d.badgeText || '').trim()
  const showMeta = d.showMeta !== false
  const showFeatures = d.showFeatures !== false
  const showStats = d.showStats !== false

  const metaItems: any[] = Array.isArray(d.metaItems) ? d.metaItems : []
  const featureItems: any[] = Array.isArray(d.featureItems) ? d.featureItems : []
  const stats: any[] = Array.isArray(d.stats) ? d.stats : []

  const showPrimary = d.showPrimary !== false
  const showSecondary = d.showSecondary !== false

  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const primaryFromOverride = normalizeLink((elementOverrides as any)?.primaryButton?.link)
  const secondaryFromOverride = normalizeLink((elementOverrides as any)?.secondaryButton?.link)
  const primaryEffective = primaryFromOverride?.href ? primaryFromOverride : primary
  const secondaryEffective = secondaryFromOverride?.href ? secondaryFromOverride : secondary

  const copyMaxWidth = isStretch ? undefined : 720

  const mediaMode = String(d.mediaMode || heroReference01Default.mediaMode || 'image')
  const mediaImage = resolveUrl(String(d.mediaImage || heroReference01Default.mediaImage || '').trim())
  const mediaImageAlt = String(d.mediaImageAlt || heroReference01Default.mediaImageAlt || '')
  const mediaVideoSrc = resolveUrl(String(d.mediaVideoSrc || heroReference01Default.mediaVideoSrc || '').trim())
  const mediaVideoPoster = resolveUrl(String(d.mediaVideoPoster || heroReference01Default.mediaVideoPoster || '').trim())
  const mediaVideoPosterAlt = String(d.mediaVideoPosterAlt || heroReference01Default.mediaVideoPosterAlt || '')

  const mediaWrapperStyle = resolveElementStyle(
    elementOverrides,
    'mediaSurface',
    'surface',
    {
      background: panelBg,
      borderStyle: 'solid',
      borderWidth: '1px',
      borderColor: panelBorder,
      borderRadius: 'var(--media-radius, var(--surface-radius, 16px))',
      overflow: 'hidden',
    } as any,
  )

  const titleStyle: CSSProperties = resolveElementStyle(
    elementOverrides,
    'title',
    'text',
    {
      color: textColor,
      ...(titleSize ? ({ ['--nb-font-size' as any]: titleSize } as any) : null),
      ['--nb-line-height' as any]: '1.05',
      lineHeight: '1.05',
    } as any,
  )

  const subtitleStyle: CSSProperties = resolveElementStyle(
    elementOverrides,
    'subtitle',
    'text',
    {
      color: mutedColor,
      ...(subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as any) : null),
      ['--nb-line-height' as any]: '1.6',
      lineHeight: '1.6',
    } as any,
  )

  return (
    <section
      className="nb-hero-reference-01 relative overflow-hidden"
      style={{
        minHeight,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
      }}
    >
      <div className="absolute inset-0 pointer-events-none">
        {backgroundImage ? (
          <img
            src={backgroundImage}
            alt={String(d.backgroundImageAlt || heroReference01Default.backgroundImageAlt || '')}
            className="absolute inset-0 w-full h-full object-cover"
            style={{ objectPosition: String(d.backgroundPosition || heroReference01Default.backgroundPosition || 'center') }}
            loading="lazy"
            data-nb-media-kind="image"
            data-nb-media-path="backgroundImage"
          />
        ) : null}

        {backgroundVideoEnabled && backgroundVideoSrc ? (
          <>
            {backgroundVideoPoster ? (
              <img
                src={backgroundVideoPoster}
                alt={backgroundVideoPosterAlt}
                className="absolute inset-0 w-full h-full object-cover motion-reduce:hidden"
                loading="lazy"
                data-nb-media-kind="image"
                data-nb-media-path="backgroundVideoPoster"
              />
            ) : null}
            <video
              className="absolute inset-0 w-full h-full object-cover motion-reduce:hidden"
              src={backgroundVideoSrc}
              poster={backgroundVideoPoster || undefined}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              data-nb-media-kind="file"
              data-nb-media-path="backgroundVideoSrc"
            />
          </>
        ) : null}

        {overlayLayer ? <div className="absolute inset-0" style={{ backgroundImage: overlayLayer }} aria-hidden="true" /> : null}
      </div>

      <div className="relative z-10 mx-auto" style={{ maxWidth: contentWidth }}>
        <div className={forceMobile ? 'grid grid-cols-1 gap-10' : 'grid grid-cols-1 lg:grid-cols-12 gap-12 items-start'}>
          <div className={forceMobile ? '' : 'lg:col-span-7'}>
            <div className={textAlignClass} style={copyMaxWidth ? ({ maxWidth: copyMaxWidth } as any) : undefined}>
              {showBadge ? (
                <div
                  className="inline-flex items-center gap-2 px-3 py-1 text-xs uppercase tracking-[0.2em] border cursor-pointer"
                  style={resolveElementStyle(
                    elementOverrides,
                    'badgeSurface',
                    'surface',
                    {
                      color: textColor,
                      backgroundColor: panelBg as any,
                      borderColor: panelBorder as any,
                      borderWidth: '1px',
                      borderStyle: 'solid',
                      borderRadius: '999px',
                    } as any,
                  )}
                  data-nb-override-key="badgeSurface"
                  onClick={selectOverrideElement('badgeSurface')}
                >
                  {(() => {
                    const { iconRef, color, size } = resolveIconValue(d.badgeIcon, accentColor)
                    return iconRef ? (
                      <span data-nb-media-kind="icon" data-nb-media-path="badgeIcon" className="inline-flex">
                        <NbIcon icon={iconRef} style={{ color }} size={size ?? 14} />
                      </span>
                    ) : null
                  })()}

                  <EditableText
                    miniToolbar
                    as="span"
                    enabled={canInlineEdit}
                    value={String(d.badgeText || '')}
                    dataNbOverrideKey="badge"
                    style={resolveElementStyle(elementOverrides, 'badge', 'text', { color: textColor } as any)}
                    onCommit={(nextValue) => onUpdate({ badgeText: nextValue })}
                    onClick={selectOverrideElement('badge')}
                  />
                </div>
              ) : null}

              <EditableText
                miniToolbar
                as={titleTag as any}
                className={`${getStyleSlotRoleClassName('h0')} mt-5 ${textAlignClass}`}
                dataNbOverrideKey="title"
                enabled={canInlineEdit}
                multiline
                value={String(d.title || heroReference01Default.title || '')}
                onCommit={(nextValue) => onUpdate({ title: nextValue })}
                onClick={selectOverrideElement('title')}
                style={titleStyle}
              />

              {String(d.subtitle || heroReference01Default.subtitle || '').trim() ? (
                <EditableText
                  miniToolbar
                  as="div"
                  className={`${getStyleSlotRoleClassName('h2')} mt-4 ${textAlignClass}`}
                  dataNbOverrideKey="subtitle"
                  enabled={canInlineEdit}
                  multiline
                  value={String(d.subtitle || heroReference01Default.subtitle || '')}
                  onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
                  onClick={selectOverrideElement('subtitle')}
                  style={subtitleStyle}
                />
              ) : null}

              {showMeta && metaItems.length ? (
                <div
                  className={`mt-6 flex flex-wrap gap-x-5 gap-y-2 ${align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start'}`}
                  data-nb-override-key="meta"
                  onClick={selectOverrideElement('meta')}
                >
                  {metaItems.map((item, idx) => {
                    const { iconRef, color, size } = resolveIconValue(item?.icon, accentColor)
                    return (
                      <div key={String(item?.id || Math.random())} className="inline-flex items-center gap-2">
                        {iconRef ? (
                          <span data-nb-media-kind="icon" data-nb-media-path={`metaItems.${idx}.icon`} className="inline-flex">
                            <NbIcon icon={iconRef} style={{ color }} size={size ?? 14} />
                          </span>
                        ) : null}
                        <span
                          className="text-sm"
                          style={resolveElementStyle(elementOverrides, 'meta', 'text', { color: mutedColor } as any)}
                        >
                          {String(item?.text || '')}
                        </span>
                      </div>
                    )
                  })}
                </div>
              ) : null}

              {showFeatures && featureItems.length ? (
                <div className="mt-8 grid gap-3">
                  {featureItems.map((item, idx) => {
                    const { iconRef, color, size } = resolveIconValue(item?.icon, accentColor)
                    return (
                      <div
                        key={String(item?.id || Math.random())}
                        className="flex items-start gap-3 px-4 py-3 border"
                        style={resolveElementStyle(
                          elementOverrides,
                          'panel',
                          'surface',
                          {
                            background: panelBg as any,
                            borderColor: panelBorder as any,
                            borderWidth: '1px',
                            borderStyle: 'solid',
                            borderRadius: 'var(--surface-radius, 16px)',
                          } as any,
                        )}
                        data-nb-override-key="panel"
                        onClick={selectOverrideElement('panel')}
                      >
                        {iconRef ? (
                          <span data-nb-media-kind="icon" data-nb-media-path={`featureItems.${idx}.icon`} className="inline-flex mt-0.5">
                            <NbIcon icon={iconRef} style={{ color }} size={size ?? 16} />
                          </span>
                        ) : null}
                        <div
                          className="text-sm"
                          data-nb-override-key="feature"
                          onClick={selectOverrideElement('feature')}
                          style={resolveElementStyle(elementOverrides, 'feature', 'text', { color: textColor } as any)}
                        >
                          {String(item?.text || '')}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : null}

              {showStats && stats.length ? (
                <div className={`mt-8 grid grid-cols-3 gap-4 ${textAlignClass}`}>
                  {stats.slice(0, 3).map((s) => (
                    <div key={String(s?.id || Math.random())}>
                      <div
                        className="text-2xl font-semibold"
                        data-nb-override-key="statsValue"
                        onClick={selectOverrideElement('statsValue')}
                        style={resolveElementStyle(elementOverrides, 'statsValue', 'text', { color: textColor } as any)}
                      >
                        {String(s?.value || '')}
                      </div>
                      <div
                        className="text-sm mt-1"
                        data-nb-override-key="statsLabel"
                        onClick={selectOverrideElement('statsLabel')}
                        style={resolveElementStyle(elementOverrides, 'statsLabel', 'text', { color: mutedColor } as any)}
                      >
                        {String(s?.label || '')}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {(showPrimary || showSecondary) ? (
                <div className={`mt-8 flex flex-wrap gap-3 ${justifyClass}`}>
                  {showPrimary ? (
                    <a
                      className="nb-cta global-button inline-flex items-center justify-center"
                      href={primaryEffective?.href || '#'}
                      target={primaryEffective?.target || '_self'}
                      rel={primaryEffective?.rel || undefined}
                      data-nb-override-key="primaryButton"
                      style={resolveElementStyle(elementOverrides, 'primaryButton', 'button', undefined, { borderFromBg: true })}
                      onClick={(e) => {
                        selectOverrideElement('primaryButton')(e)
                        stopNavInEditor(e, canInlineEdit)
                      }}
                    >
                      <EditableText
                        miniToolbar
                        as="span"
                        enabled={canInlineEdit}
                        value={String(d.primaryText || heroReference01Default.primaryText || '')}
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
                      className="nb-cta global-button global-button--secondary inline-flex items-center justify-center"
                      href={secondaryEffective?.href || '#'}
                      target={secondaryEffective?.target || '_self'}
                      rel={secondaryEffective?.rel || undefined}
                      data-nb-override-key="secondaryButton"
                      style={resolveElementStyle(elementOverrides, 'secondaryButton', 'button')}
                      onClick={(e) => {
                        selectOverrideElement('secondaryButton')(e)
                        stopNavInEditor(e, canInlineEdit)
                      }}
                    >
                      <EditableText
                        miniToolbar
                        as="span"
                        enabled={canInlineEdit}
                        value={String(d.secondaryText || heroReference01Default.secondaryText || '')}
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

          <div className={forceMobile ? '' : 'lg:col-span-5'}>
            {mediaMode !== 'none' ? (
              <div
                data-nb-override-key="mediaSurface"
                data-nb-media-kind={mediaMode === 'image' ? 'image' : 'file'}
                data-nb-media-path={mediaMode === 'image' ? 'mediaImage' : 'mediaVideoSrc'}
                onClick={selectOverrideElement('mediaSurface')}
                style={mediaWrapperStyle}
              >
                <div className="relative w-full" style={{ aspectRatio: '4 / 3' } as any}>
                  {mediaMode === 'image' && mediaImage ? (
                    <img
                      src={mediaImage}
                      alt={mediaImageAlt}
                      className="absolute inset-0 w-full h-full object-cover"
                      loading="lazy"
                      data-nb-media-kind="image"
                      data-nb-media-path="mediaImage"
                    />
                  ) : null}

                  {mediaMode === 'video' && mediaVideoSrc ? (
                    <>
                      {mediaVideoPoster ? (
                        <img
                          src={mediaVideoPoster}
                          alt={mediaVideoPosterAlt}
                          className="absolute inset-0 w-full h-full object-cover"
                          loading="lazy"
                          data-nb-media-kind="image"
                          data-nb-media-path="mediaVideoPoster"
                        />
                      ) : null}
                      <video
                        className="absolute inset-0 w-full h-full object-cover"
                        src={mediaVideoSrc}
                        poster={mediaVideoPoster || undefined}
                        controls
                        preload="metadata"
                        data-nb-media-kind="file"
                        data-nb-media-path="mediaVideoSrc"
                        onClick={(e) => {
                          // Keep normal video controls, but also allow selecting override.
                          e.stopPropagation()
                          if (props.blockId) setOverrideElement(props.blockId, 'mediaSurface')
                        }}
                      />
                    </>
                  ) : null}

                  {mediaMode === 'video' && !mediaVideoSrc ? (
                    <div className="absolute inset-0 flex items-center justify-center text-sm" style={{ color: mutedColor }}>
                      Укажите видео файл в настройках
                    </div>
                  ) : null}

                  {mediaMode === 'image' && !mediaImage ? (
                    <div className="absolute inset-0 flex items-center justify-center text-sm" style={{ color: mutedColor }}>
                      Укажите изображение в настройках
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
