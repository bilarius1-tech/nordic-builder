import type { BlockRenderProps } from '@/types'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { withLegacySectionBackgroundAsSkinData } from '@/blocks/_shared/legacySectionBackground'
import { EditableText } from '@/components/EditableText/EditableText'
import { cleanInlineText, stopNavInEditor } from '@/utils/inlineEdit'
import { getTextColorOverrides } from '@/blocks/_shared/textColorOverrides'
import { normalizeLink } from '@/utils/linkContract'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'
import { getElementOverridesMapByView, resolveElementStyle } from '@/blocks/_shared/elementOverrideStyles'
import { useEditorStore } from '@store/editorStore'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'

export function HeroMagazine01Editor(props: any) {
  const { data } = props as BlockRenderProps
  const d: any = data || {}
  const highlights: any[] = Array.isArray(d.highlights) ? d.highlights : []
  const resolveUrl = useAssetUrlResolver()
  const skin = useBlockSkinAuto(withLegacySectionBackgroundAsSkinData(d))

  const { textStyle, mutedStyle } = getTextColorOverrides(d)
  const baseTextStyle = { color: 'var(--color-text)' }
  const baseMutedStyle = { color: 'var(--color-text-muted)' }

  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate(patch)
  }

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    if (!props?.blockId) return
    event?.stopPropagation?.()
    setOverrideElement(props.blockId, key)
  }

  const elements = getElementOverridesMapByView(d?.overrides, props?.viewMode)

  const TitleTag = resolveSeoHeadingTag(d.titleTag, 'h1') as keyof JSX.IntrinsicElements

  const layout = (props as any)?.layout || {}
  const contentWidth =
    typeof layout.contentWidth === 'number'
      ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}`
      : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  // В редакторе брейкпоинты Tailwind завязаны на ширину viewport, а не холста.
  // Поэтому в режиме Mobile принудительно включаем мобильную верстку.
  const forceMobile = props?.viewMode === 'mobile'

  const { titleSize, subtitleSize } = resolveHeroTypography(d, {
    forceMobile,
    fallbackTitle: 'clamp(2rem, 3.8vw, 3.75rem)',
    fallbackSubtitle: 'clamp(1rem, 1.3vw, 1.125rem)',
  })

  const ctaData = normalizeLink(d.buttonLink)
  const ctaFromOverride = normalizeLink((elements as any)?.primaryButton?.link)
  const ctaEffective = ctaFromOverride.href ? ctaFromOverride : ctaData

  const coverLabel = typeof d.coverLabel === 'string' ? d.coverLabel : 'Обложка'
  const coverCardTitle = (typeof d.coverCardTitle === 'string' && d.coverCardTitle.trim()) ? d.coverCardTitle : d.title

  return (
    <section
      style={{
        background: skin.background,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        minHeight,
      }}
    >
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className={forceMobile ? '' : 'md:py-6'}>
          <div className={forceMobile ? 'grid grid-cols-1 gap-10 items-start' : 'grid grid-cols-1 lg:grid-cols-12 gap-10 items-start'}>
            <div className={forceMobile ? '' : 'lg:col-span-6'}>
              {d.kicker && (
                <EditableText
                  as="div"
                  className="text-xs tracking-[0.22em] uppercase text-muted-foreground"
                  enabled={canInlineEdit}
                  dataNbOverrideKey="kicker"
                  style={resolveElementStyle(elements, 'kicker', 'text', { ...baseMutedStyle, ...(mutedStyle || {}) })}
                  richText
                  miniToolbar
                  value={d.kicker}
                  onCommit={(nextValue) => onUpdate({ kicker: nextValue })}
                  onClick={selectOverrideElement('kicker')}
                />
              )}

              <EditableText
                as={TitleTag as any}
                className={getStyleSlotRoleClassName('h0') + ' mt-3 text-foreground'}
                style={resolveElementStyle(elements, 'title', 'text', {
                  ...(titleSize ? ({ ['--nb-font-size' as any]: titleSize } as any) : null),
                  lineHeight: 1.05,
                  letterSpacing: '-0.02em',
                  ...baseTextStyle,
                  ...(textStyle || {}),
                })}
                enabled={canInlineEdit}
                dataNbOverrideKey="title"
                richText
                miniToolbar
                value={d.title}
                onCommit={(nextValue) => onUpdate({ title: nextValue })}
                onClick={selectOverrideElement('title')}
              />

              {d.metaLine && (
                <EditableText
                  as="div"
                  className="mt-4 text-sm text-muted-foreground"
                  enabled={canInlineEdit}
                  dataNbOverrideKey="body"
                  style={{ ...baseMutedStyle, ...(mutedStyle || {}) }}
                  richText
                  miniToolbar
                  value={d.metaLine}
                  onCommit={(nextValue) => onUpdate({ metaLine: nextValue })}
                  onClick={selectOverrideElement('body')}
                />
              )}

              {d.subtitle && (
                <EditableText
                  as="p"
                  className={getStyleSlotRoleClassName('h2') + ' mt-5 text-muted-foreground max-w-[52ch]'}
                  style={resolveElementStyle(elements, 'subtitle', 'text', {
                    ...(subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as any) : null),
                    lineHeight: 1.6,
                    ...baseMutedStyle,
                    ...(mutedStyle || {}),
                  })}
                  enabled={canInlineEdit}
                  dataNbOverrideKey="subtitle"
                  richText
                  miniToolbar
                  multiline
                  value={d.subtitle}
                  onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
                  onClick={selectOverrideElement('subtitle')}
                />
              )}

              {d.showButton && ctaEffective.href && (
                <div className="mt-8 flex items-center gap-3">
                  <a
                    href={ctaEffective.href}
                    target={ctaEffective.target}
                    rel={ctaEffective.target === '_blank' ? 'noopener noreferrer' : undefined}
                    className="nb-cta global-button inline-flex items-center"
                    data-nb-override-key="primaryButton"
                    style={resolveElementStyle(elements, 'primaryButton', 'button', undefined, { borderFromBg: true })}
                    onClick={(e) => {
                      stopNavInEditor(e, canInlineEdit)
                      selectOverrideElement('primaryButton')(e)
                    }}
                  >
                    <EditableText
                      as="span"
                      enabled={canInlineEdit}
                      dataNbOverrideKey="primaryButton"
                      richText
                      miniToolbar
                      value={d.buttonText || 'Читать выпуск'}
                      onCommit={(nextValue) => onUpdate({ buttonText: nextValue })}
                      onClick={(e) => {
                        stopNavInEditor(e, canInlineEdit)
                        selectOverrideElement('primaryButton')(e)
                      }}
                    />
                    <span className="ml-3 opacity-80">→</span>
                  </a>
                </div>
              )}

              {d.showHighlights && highlights.length > 0 && (
                <div className={forceMobile ? 'mt-10 grid grid-cols-1 gap-4' : 'mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4'}>
                  {highlights.slice(0, 6).map((h, idx) => {
                    const hl = h || {}
                    const l = normalizeLink(hl.link)
                    const content = (
                      <div className="nb-card bg-card/70 backdrop-blur border border-border shadow-nordic">
                        <div
                          className="text-muted-foreground"
                          style={{ fontSize: 'calc(0.75rem * var(--card-scale, 1))', ...baseMutedStyle, ...(mutedStyle || {}) }}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </div>
                        <EditableText
                          as="div"
                          className="mt-1 nb-strong text-foreground"
                          dataNbOverrideKey="itemTitle"
                          style={{ fontSize: 'calc(0.875rem * var(--card-scale, 1))', ...baseTextStyle, ...(textStyle || {}) }}
                          enabled={canInlineEdit}
                          richText
                          miniToolbar
                          value={hl.title || 'Хайлайт'}
                          onCommit={(nextValue) => {
                            const next = [...highlights]
                            const prev = next[idx] || {}
                            next[idx] = { ...prev, title: nextValue }
                            onUpdate({ highlights: next })
                          }}
                        />
                        {hl.text && (
                          <EditableText
                            as="div"
                            className="mt-1 text-muted-foreground leading-relaxed"
                            dataNbOverrideKey="itemText"
                            style={{ fontSize: 'calc(0.75rem * var(--card-scale, 1))', ...baseMutedStyle, ...(mutedStyle || {}) }}
                            enabled={canInlineEdit}
                            richText
                            miniToolbar
                            multiline
                            value={hl.text}
                            onCommit={(nextValue) => {
                              const next = [...highlights]
                              const prev = next[idx] || {}
                              next[idx] = { ...prev, text: nextValue }
                              onUpdate({ highlights: next })
                            }}
                          />
                        )}
                      </div>
                    )

                    return l.href ? (
                      <a
                        key={hl.id || idx}
                        href={l.href}
                        target={l.target}
                        rel={l.target === '_blank' ? 'noopener noreferrer' : undefined}
                        onClick={(e) => stopNavInEditor(e, canInlineEdit)}
                      >
                        {content}
                      </a>
                    ) : (
                      <div key={hl.id || idx}>{content}</div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className={forceMobile ? '' : 'lg:col-span-6'}>
              <div className="relative">
                <div
                  className="absolute -inset-4 bg-background/50 blur-2xl"
                  style={{ borderRadius: 'calc(var(--surface-radius, 16px) + 24px)' }}
                />
                <div className="relative nb-surface overflow-hidden border border-border shadow-nordic-lg bg-card">
                  <div className="aspect-[7/8] bg-muted">
                    {d.coverImage ? (
                      <img
                        src={resolveUrl(d.coverImage) || 'https://via.placeholder.com/800x900?text=Loading'}
                        alt={d.coverImageAlt || d.coverAlt || ''}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.opacity = '0.3'
                        }}
                      />
                    ) : (
                      <div className="w-full h-full" />
                    )}
                  </div>

                  <div className="p-4 border-t border-border bg-card">
                    <EditableText
                      as="div"
                      className="text-xs text-muted-foreground"
                      dataNbOverrideKey="coverLabel"
                      enabled={canInlineEdit}
                      richText
                      miniToolbar
                      style={mutedStyle}
                      value={coverLabel}
                      onCommit={(nextValue) => onUpdate({ coverLabel: nextValue })}
                    />
                    <EditableText
                      as="div"
                      className="text-sm font-medium text-foreground truncate"
                      dataNbOverrideKey="coverCardTitle"
                      enabled={canInlineEdit}
                      richText
                      miniToolbar
                      style={textStyle}
                      value={coverCardTitle}
                      onCommit={(nextValue) => {
                        const titleValue = cleanInlineText(String(d.title || ''))
                        const hadCustom = typeof d.coverCardTitle === 'string' && d.coverCardTitle.trim().length > 0
                        if (!hadCustom && nextValue === titleValue) {
                          onUpdate({ coverCardTitle: '' })
                          return
                        }
                        onUpdate({ coverCardTitle: nextValue })
                      }}
                    />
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
