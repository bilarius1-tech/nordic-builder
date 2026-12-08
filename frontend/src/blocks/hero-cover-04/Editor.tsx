import type { BlockRenderProps } from '@/types'
import type { CSSProperties, MouseEvent } from 'react'
import { EditableText } from '@/components/EditableText/EditableText'
import NbIcon from '@components/UI/NbIcon'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { setCssVar } from '@utils/cssVars'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { heroCover04Default } from './data'
import { getHeroCover04ElementOverridesByView } from './overrides'
import { useEditorStore } from '@store/editorStore'
import { buildStyleSlotInlineStyle, getStyleSlotRoleClassName } from '@/utils/styleSlots'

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

  // If icon already looks like a ref (lucide:, nb-asset://, data:image/svg+xml, *.svg) - pass through.
  if (
    icon.includes('lucide:') ||
    icon.startsWith('nb-asset://') ||
    /^data:image\/svg\+xml/i.test(icon) ||
    /\.svg(?:[?#].*)?$/i.test(icon)
  ) {
    return { iconRef: icon, color, size }
  }

  // Legacy stored as (style + fa-*)
  const iconRef = style ? `${style} ${icon}` : icon
  return { iconRef, color, size }
}

function overlayColorMix(color: string, opacity: number): string {
  const safeOpacity = Math.max(0, Math.min(90, Number(opacity) || 0))
  return `color-mix(in srgb, ${color} ${safeOpacity}%, transparent)`
}

function toFiniteNumber(v: unknown): number | undefined {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : undefined
}

function parseEmNumber(v: unknown): number | undefined {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined
  const s = String(v ?? '').trim()
  if (!s) return undefined
  const n = Number.parseFloat(s.replace(/em$/i, ''))
  return Number.isFinite(n) ? n : undefined
}

function parsePxNumber(v: unknown): number | undefined {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined
  const s = String(v ?? '').trim()
  if (!s) return undefined
  const n = Number.parseFloat(s.replace(/px$/i, ''))
  return Number.isFinite(n) ? n : undefined
}

function cssString(v: unknown): string {
  const s = typeof v === 'string' ? v.trim() : ''
  return s
}

function buildOverlay(d: any): string {
  const mode = String(d?.overlayMode || 'gradient')
  const opacity = Number(d?.overlayOpacity ?? 55)
  if (mode === 'none') return ''

  if (mode === 'solid') {
    const color = String(d?.overlayColor || 'var(--color-text)')
    const mix = overlayColorMix(color, opacity)
    return `linear-gradient(${mix}, ${mix})`
  }

  const from = String(d?.overlayGradientFrom || d?.overlayColor || 'var(--color-text)')
  const to = String(d?.overlayGradientTo || 'transparent')
  const angle = Number(d?.overlayGradientAngle ?? 120)
  const mixFrom = overlayColorMix(from, opacity)
  const mixTo = overlayColorMix(to, opacity)
  const safeAngle = Number.isFinite(angle) ? Math.max(0, Math.min(360, angle)) : 120
  return `linear-gradient(${safeAngle}deg, ${mixFrom}, ${mixTo})`
}

export function HeroCover04Editor(props: BlockRenderProps) {
  const { data, layout } = props
  const d: any = data || {}
  const l: any = layout || {}

  const globalDesign = (props as any)?.project?.globalDesign

  const resolveUrl = useAssetUrlResolver()
  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate(patch)
  }

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 96
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 24
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 96
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 24
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const forceMobile = props?.viewMode === 'mobile'
  const { titleSize, subtitleSize } = resolveHeroTypography(d, {
    forceMobile,
    fallbackTitle: 'clamp(2.5rem, 4.5vw, 4.2rem)',
    fallbackSubtitle: 'clamp(1.05rem, 1.4vw, 1.25rem)',
  })

  const titleTagRaw = String((d as any).titleTag || 'h1')
  const titleTag = (['div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const).includes(titleTagRaw as any) ? titleTagRaw : 'h1'

  const align = String(d.contentAlign || 'left')
  const textAlignClass = align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left'
  const justifyClass = align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start'

  const accentColor = String(d.accentColor || 'var(--color-primary)')
  const tone = String(d.tone || 'light')
  const defaultTextColor = tone === 'light' ? 'var(--color-background)' : 'var(--color-text)'
  const defaultMutedColor = tone === 'light'
    ? 'color-mix(in srgb, var(--color-background) 85%, transparent)'
    : 'var(--color-text-muted)'
  const panelBgDefault = tone === 'light'
    ? 'color-mix(in srgb, var(--color-background) 12%, transparent)'
    : 'color-mix(in srgb, var(--color-background) 85%, transparent)'
  const panelBorderDefault = tone === 'light'
    ? 'color-mix(in srgb, var(--color-background) 20%, transparent)'
    : 'var(--color-border)'
  const panelTextDefault = tone === 'light' ? 'var(--color-background)' : 'var(--color-text)'

  const headingRoleStyle = buildStyleSlotInlineStyle(globalDesign, 'heading')
  const subheadingRoleStyle = buildStyleSlotInlineStyle(globalDesign, 'subheading')
  const buttonPrimaryRoleStyle = buildStyleSlotInlineStyle(globalDesign, 'buttonPrimary')
  const buttonSecondaryRoleStyle = buildStyleSlotInlineStyle(globalDesign, 'buttonSecondary')

  const elements = getHeroCover04ElementOverridesByView(d?.overrides, forceMobile ? 'mobile' : 'desktop')
  const titleOverrides = elements.title || {}
  const subtitleOverrides = elements.subtitle || {}
  const badgeOverrides = elements.badge || {}
  const metaOverrides = elements.meta || {}
  const featureOverrides = elements.feature || {}
  const panelOverrides = elements.panel || {}
  const statsValueOverrides = elements.statsValue || {}
  const statsLabelOverrides = elements.statsLabel || {}
  const primaryButtonOverrides = elements.primaryButton || {}
  const secondaryButtonOverrides = elements.secondaryButton || {}

  const backgroundUrl = resolveUrl(d.backgroundImage || heroCover04Default.backgroundImage)
  const overlayLayer = buildOverlay(d)
  const backgroundImage = overlayLayer
    ? `${overlayLayer}, url(${backgroundUrl})`
    : backgroundUrl
      ? `url(${backgroundUrl})`
      : undefined

  const metaItems: any[] = Array.isArray(d.metaItems) ? d.metaItems : []
  const featureItems: any[] = Array.isArray(d.featureItems) ? d.featureItems : []
  const stats: any[] = Array.isArray(d.stats) ? d.stats : []

  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const primaryFromOverride = normalizeLink((primaryButtonOverrides as any)?.link)
  const secondaryFromOverride = normalizeLink((secondaryButtonOverrides as any)?.link)
  const primaryEffective = primaryFromOverride?.href ? primaryFromOverride : primary
  const secondaryEffective = secondaryFromOverride?.href ? secondaryFromOverride : secondary

  const selectOverrideElement = (key: string) => (event: MouseEvent) => {
    if (!props.blockId) return
    event.stopPropagation()
    setOverrideElement(props.blockId, key)
  }

  const cssVars: CSSProperties = {
    ...(titleSize ? ({ ['--hc4-title-size' as any]: titleSize } as any) : null),
    ...(subtitleSize ? ({ ['--hc4-subtitle-size' as any]: subtitleSize } as any) : null),
    ['--hc4-title-color' as any]: String(titleOverrides.color || cssString(headingRoleStyle.color) || defaultTextColor),
    ['--hc4-subtitle-color' as any]: String(subtitleOverrides.color || cssString(subheadingRoleStyle.color) || defaultMutedColor),
    ['--hc4-badge-text' as any]: String(badgeOverrides.textColor || defaultTextColor),
    ['--hc4-badge-bg' as any]: String(badgeOverrides.bgColor || panelBgDefault),
    ['--hc4-badge-border' as any]: String(badgeOverrides.borderColor || panelBorderDefault),
    ['--hc4-meta-color' as any]: String(metaOverrides.textColor || defaultMutedColor),
    ['--hc4-feature-color' as any]: String(featureOverrides.textColor || panelTextDefault),
    ['--hc4-panel-bg' as any]: String(panelOverrides.bgColor || panelBgDefault),
    ['--hc4-panel-border' as any]: String(panelOverrides.borderColor || panelBorderDefault),
    ['--hc4-panel-text' as any]: String(panelTextDefault),
    ['--hc4-stats-value' as any]: String(statsValueOverrides.color || defaultTextColor),
    ['--hc4-stats-label' as any]: String(statsLabelOverrides.color || defaultMutedColor),
    ['--hc4-btn-primary-bg' as any]: String(primaryButtonOverrides.bgColor || cssString(buttonPrimaryRoleStyle.backgroundColor) || 'var(--color-primary)'),
    ['--hc4-btn-primary-text' as any]: String(primaryButtonOverrides.textColor || cssString(buttonPrimaryRoleStyle.color) || 'var(--color-background)'),
    ['--hc4-btn-secondary-bg' as any]: String(secondaryButtonOverrides.bgColor || cssString(buttonSecondaryRoleStyle.backgroundColor) || 'transparent'),
    ['--hc4-btn-secondary-text' as any]: String(secondaryButtonOverrides.textColor || cssString(buttonSecondaryRoleStyle.color) || 'var(--color-primary)'),
    ['--hc4-btn-secondary-border' as any]: String(
      secondaryButtonOverrides.borderColor || cssString(buttonSecondaryRoleStyle.borderColor) || 'color-mix(in srgb, var(--color-primary) 60%, transparent)'
    ),
  }

  setCssVar(cssVars, '--hc4-title-weight', titleOverrides.weight ?? toFiniteNumber(headingRoleStyle.fontWeight))
  setCssVar(cssVars, '--hc4-title-letter-spacing', titleOverrides.letterSpacing ?? parseEmNumber(headingRoleStyle.letterSpacing), { allowZero: true, unit: 'em' })
  setCssVar(cssVars, '--hc4-title-line-height', titleOverrides.lineHeight ?? toFiniteNumber(headingRoleStyle.lineHeight))
  setCssVar(cssVars, '--hc4-subtitle-line-height', subtitleOverrides.lineHeight ?? toFiniteNumber(subheadingRoleStyle.lineHeight))
  setCssVar(cssVars, '--hc4-title-size', (titleOverrides as any).fontSizePx, { unit: 'px' })
  setCssVar(cssVars, '--hc4-subtitle-size', (subtitleOverrides as any).fontSizePx, { unit: 'px' })
  setCssVar(cssVars, '--hc4-panel-bg-opacity', panelOverrides.bgOpacity, { allowZero: true, unit: '%' })
  setCssVar(cssVars, '--hc4-btn-primary-radius', primaryButtonOverrides.radius ?? parsePxNumber(buttonPrimaryRoleStyle.borderRadius), { allowZero: true, unit: 'px' })
  setCssVar(cssVars, '--hc4-btn-secondary-radius', secondaryButtonOverrides.radius ?? parsePxNumber(buttonSecondaryRoleStyle.borderRadius), { allowZero: true, unit: 'px' })

  const css = `
.nb-hero-cover-04 .hc4-title {
  color: var(--hc4-title-color);
  font-weight: var(--hc4-title-weight, var(--heading-weight, 700));
  letter-spacing: var(--hc4-title-letter-spacing, -0.02em);
  line-height: var(--hc4-title-line-height, var(--heading-line-height, 1.15));
  --nb-font-size: var(--hc4-title-size);
}

.nb-hero-cover-04 .hc4-subtitle {
  color: var(--hc4-subtitle-color);
  line-height: var(--hc4-subtitle-line-height, var(--text-line-height, 1.6));
  --nb-font-size: var(--hc4-subtitle-size);
}

.nb-hero-cover-04 .hc4-badge {
  color: var(--hc4-badge-text);
  background-color: var(--hc4-badge-bg);
  border-color: var(--hc4-badge-border);
}

.nb-hero-cover-04 .hc4-meta {
  color: var(--hc4-meta-color);
}

.nb-hero-cover-04 .hc4-panel {
  color: var(--hc4-panel-text);
  background-color: color-mix(in srgb, var(--hc4-panel-bg) var(--hc4-panel-bg-opacity, 100%), transparent);
  border-color: var(--hc4-panel-border);
  border-radius: var(--surface-radius, 16px);
}

.nb-hero-cover-04 .hc4-feature {
  color: var(--hc4-feature-color);
}

.nb-hero-cover-04 .hc4-stats-value {
  color: var(--hc4-stats-value);
}

.nb-hero-cover-04 .hc4-stats-label {
  color: var(--hc4-stats-label);
}

.nb-hero-cover-04 .hc4-btn-primary {
  background-color: var(--hc4-btn-primary-bg);
  color: var(--hc4-btn-primary-text);
  border-color: var(--hc4-btn-primary-bg);
  border-radius: var(--hc4-btn-primary-radius, var(--button-radius));
}

.nb-hero-cover-04 .hc4-btn-secondary {
  background-color: var(--hc4-btn-secondary-bg);
  color: var(--hc4-btn-secondary-text);
  border-color: var(--hc4-btn-secondary-border);
  border-radius: var(--hc4-btn-secondary-radius, var(--button-radius));
}

`.trim()

  return (
    <section
      className="nb-hero-cover-04 relative overflow-hidden"
      style={{
        minHeight,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        backgroundImage,
        backgroundSize: 'cover',
        backgroundPosition: d.backgroundPosition || 'center',
        backgroundRepeat: 'no-repeat',
        ...cssVars,
      }}
    >
      <style>{css}</style>
      <div className="relative z-10 mx-auto" style={{ maxWidth: contentWidth }}>
        <div className={forceMobile ? 'grid grid-cols-1 gap-10' : 'grid grid-cols-1 lg:grid-cols-12 gap-12 items-center'}>
          <div className={forceMobile ? '' : 'lg:col-span-7'}>
            <div className={textAlignClass} style={{ maxWidth: d.contentMaxWidth || heroCover04Default.contentMaxWidth }}>
              {d.showBadge !== false && d.badgeText ? (
                <div
                  className="hc4-badge inline-flex items-center gap-2 px-3 py-1 text-xs uppercase tracking-[0.2em] border cursor-pointer"
                  style={{ borderRadius: '999px' }}
                  data-nb-override-key="badge"
                  onClick={selectOverrideElement('badge')}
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
                    dataNbOverrideKey="badgeText"
                    as="span"
                    enabled={canInlineEdit}
                    value={d.badgeText || ''}
                    onCommit={(nextValue) => onUpdate({ badgeText: nextValue })}
                  />
                </div>
              ) : null}

              <EditableText
                miniToolbar
                as={titleTag as any}
                className={`${getStyleSlotRoleClassName('h0')} hc4-title mt-5 ${textAlignClass}`}
                dataNbOverrideKey="title"
                enabled={canInlineEdit}
                multiline
                value={d.title || heroCover04Default.title}
                onCommit={(nextValue) => onUpdate({ title: nextValue })}
                onClick={selectOverrideElement('title')}
                style={(() => {
                  const style: any = {}

                  const alignOverride = String((titleOverrides as any)?.align || '').trim()
                  if (alignOverride === 'left' || alignOverride === 'center' || alignOverride === 'right' || alignOverride === 'justify') {
                    style.textAlign = alignOverride
                  }

                  const px = toFiniteNumber((titleOverrides as any)?.paddingX)
                  if (px !== undefined) {
                    style.paddingLeft = `${px}px`
                    style.paddingRight = `${px}px`
                  }

                  const py = toFiniteNumber((titleOverrides as any)?.paddingY)
                  if (py !== undefined) {
                    style.paddingTop = `${py}px`
                    style.paddingBottom = `${py}px`
                  }

                  return style
                })()}
              />

              {d.subtitle ? (
                <EditableText
                  miniToolbar
                  as="p"
                  className={`${getStyleSlotRoleClassName('h2')} hc4-subtitle mt-4 cursor-pointer ${textAlignClass}`}
                  dataNbOverrideKey="subtitle"
                  enabled={canInlineEdit}
                  multiline
                  value={d.subtitle}
                  onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
                  onClick={selectOverrideElement('subtitle')}
                  style={(() => {
                    const style: any = {}

                    const alignOverride = String((subtitleOverrides as any)?.align || '').trim()
                    if (alignOverride === 'left' || alignOverride === 'center' || alignOverride === 'right' || alignOverride === 'justify') {
                      style.textAlign = alignOverride
                    }

                    const px = toFiniteNumber((subtitleOverrides as any)?.paddingX)
                    if (px !== undefined) {
                      style.paddingLeft = `${px}px`
                      style.paddingRight = `${px}px`
                    }

                    const py = toFiniteNumber((subtitleOverrides as any)?.paddingY)
                    if (py !== undefined) {
                      style.paddingTop = `${py}px`
                      style.paddingBottom = `${py}px`
                    }

                    return style
                  })()}
                />
              ) : null}

              {d.showMeta !== false && metaItems.length ? (
                <div className={`mt-5 flex flex-wrap gap-4 ${justifyClass}`}>
                  {metaItems.slice(0, 4).map((item, idx) => {
                    const { iconRef, color, size } = resolveIconValue(item?.icon, accentColor)
                    return (
                      <div
                        key={item?.id || idx}
                        className="hc4-meta inline-flex items-center gap-2 text-sm cursor-pointer"
                        data-nb-override-key="meta"
                        onClick={selectOverrideElement('meta')}
                      >
                        {iconRef ? (
                          <span data-nb-media-kind="icon" data-nb-media-path={`metaItems.${idx}.icon`} className="inline-flex">
                            <NbIcon icon={iconRef} style={{ color }} size={size ?? 16} />
                          </span>
                        ) : null}
                        <EditableText
                          miniToolbar
                          dataNbOverrideKey="body"
                          as="span"
                          enabled={canInlineEdit}
                          value={item?.text || ''}
                          onCommit={(nextValue) => {
                            const next = [...metaItems]
                            const prev = next[idx] || {}
                            next[idx] = { ...prev, text: nextValue }
                            onUpdate({ metaItems: next })
                          }}
                        />
                      </div>
                    )
                  })}
                </div>
              ) : null}

              {d.showFeatures !== false && featureItems.length ? (
                <div className={forceMobile ? 'mt-6 grid grid-cols-1 gap-3' : 'mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3'}>
                  {featureItems.slice(0, 6).map((item, idx) => {
                    const { iconRef, color, size } = resolveIconValue(item?.icon, accentColor)
                    return (
                      <div
                        key={item?.id || idx}
                        className="hc4-panel flex items-start gap-3 border p-3 cursor-pointer"
                        data-nb-override-key="panel"
                        onClick={selectOverrideElement('panel')}
                      >
                        <div className="mt-0.5">
                          {iconRef ? (
                            <span data-nb-media-kind="icon" data-nb-media-path={`featureItems.${idx}.icon`} className="inline-flex">
                              <NbIcon icon={iconRef} style={{ color }} size={size ?? 18} />
                            </span>
                          ) : null}
                        </div>
                        <EditableText
                          miniToolbar
                          as="div"
                          className="hc4-feature text-sm leading-relaxed"
                          dataNbOverrideKey="feature"
                          enabled={canInlineEdit}
                          value={item?.text || ''}
                          onCommit={(nextValue) => {
                            const next = [...featureItems]
                            const prev = next[idx] || {}
                            next[idx] = { ...prev, text: nextValue }
                            onUpdate({ featureItems: next })
                          }}
                          onClick={selectOverrideElement('feature')}
                        />
                      </div>
                    )
                  })}
                </div>
              ) : null}

              <div className={forceMobile ? 'mt-7 flex flex-col gap-3' : `mt-8 flex flex-wrap items-center gap-4 ${justifyClass}`}>
                {d.showPrimary !== false && primaryEffective.href ? (
                  <a
                    href={primaryEffective.href}
                    target={primaryEffective.target}
                    rel={primaryEffective.target === '_blank' ? 'noopener noreferrer' : undefined}
                    className="nb-cta global-button hc4-btn-primary inline-flex items-center justify-center"
                    data-nb-override-key="primaryButton"
                    onClick={(e) => {
                      selectOverrideElement('primaryButton')(e)
                      stopNavInEditor(e, canInlineEdit)
                    }}
                  >
                    <EditableText
                      miniToolbar
                      dataNbOverrideKey="primaryText"
                      as="span"
                      enabled={canInlineEdit}
                      value={d.primaryText || heroCover04Default.primaryText}
                      onCommit={(nextValue) => onUpdate({ primaryText: nextValue })}
                    />
                  </a>
                ) : null}

                {d.showSecondary !== false && secondaryEffective.href ? (
                  <a
                    href={secondaryEffective.href}
                    target={secondaryEffective.target}
                    rel={secondaryEffective.target === '_blank' ? 'noopener noreferrer' : undefined}
                    className="nb-cta global-button global-button--secondary hc4-btn-secondary inline-flex items-center justify-center"
                    data-nb-override-key="secondaryButton"
                    onClick={(e) => {
                      selectOverrideElement('secondaryButton')(e)
                      stopNavInEditor(e, canInlineEdit)
                    }}
                  >
                    <EditableText
                      miniToolbar
                      dataNbOverrideKey="secondaryText"
                      as="span"
                      enabled={canInlineEdit}
                      value={d.secondaryText || heroCover04Default.secondaryText}
                      onCommit={(nextValue) => onUpdate({ secondaryText: nextValue })}
                    />
                  </a>
                ) : null}
              </div>

              {d.showStats !== false && stats.length ? (
                <div className={`mt-8 flex flex-wrap gap-6 ${justifyClass}`}>
                  {stats.slice(0, 6).map((item, idx) => (
                    <div key={item?.id || idx} className="flex flex-col">
                      <EditableText
                        miniToolbar
                        as="div"
                        className="hc4-stats-value nb-strong text-lg cursor-pointer"
                        dataNbOverrideKey="statsValue"
                        enabled={canInlineEdit}
                        value={item?.value || ''}
                        onCommit={(nextValue) => {
                          const next = [...stats]
                          const prev = next[idx] || {}
                          next[idx] = { ...prev, value: nextValue }
                          onUpdate({ stats: next })
                        }}
                        onClick={selectOverrideElement('statsValue')}
                      />
                      <EditableText
                        miniToolbar
                        as="div"
                        className="hc4-stats-label text-xs uppercase tracking-[0.3em] cursor-pointer"
                        dataNbOverrideKey="statsLabel"
                        enabled={canInlineEdit}
                        value={item?.label || ''}
                        onCommit={(nextValue) => {
                          const next = [...stats]
                          const prev = next[idx] || {}
                          next[idx] = { ...prev, label: nextValue }
                          onUpdate({ stats: next })
                        }}
                        onClick={selectOverrideElement('statsLabel')}
                      />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
