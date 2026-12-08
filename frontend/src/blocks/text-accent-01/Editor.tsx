import React from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'
import { textAccent01Default } from './data'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'

function getBackground(preset: string, custom: string, accent: string) {
  const p = String(preset || 'light')
  if (p === 'transparent') return 'transparent'
  if (p === 'dark') return '#0B1220'
  if (p === 'accent') return String(accent || '#2C5F2D')
  if (p === 'custom') return String(custom || '#FFFFFF')
  return '#FFFFFF'
}

function chooseTone(background: string): 'dark' | 'light' {
  const hex = String(background || '').replace('#', '').trim()
  if (hex.length !== 6) return 'dark'
  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  const yiq = (r * 299 + g * 587 + b * 114) / 1000
  return yiq >= 160 ? 'dark' : 'light'
}

export function TextAccent01Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const elements = getElementOverridesMapByView(d?.overrides, props?.viewMode)
  const kickerOverrides = elements.kicker
  const titleOverrides = elements.title
  const leadOverrides = elements.lead
  const itemTextOverrides = elements.itemText

  const forceMobile = props?.viewMode === 'mobile'

  const contentWidth = typeof l.contentWidth === 'number'
    ? `${l.contentWidth}${l.contentWidthUnit || 'px'}`
    : '1140px'

  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 96
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 24
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 96
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 24
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const accent = String(d.accentColor || textAccent01Default.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const backgroundPreset = String(d.backgroundPreset || textAccent01Default.backgroundPreset || 'light')
  const backgroundColor = String(d.backgroundColor || textAccent01Default.backgroundColor || '#FFFFFF').trim() || '#FFFFFF'
  const sectionBackground = getBackground(backgroundPreset, backgroundColor, accent)

  const autoTone = d.autoTone !== false
  const effectiveTone: 'dark' | 'light' = autoTone
    ? chooseTone(sectionBackground === 'transparent' ? '#FFFFFF' : sectionBackground)
    : (String(d.tone || textAccent01Default.tone || 'dark') === 'light' ? 'light' : 'dark')

  const useCustomTextColors = !!d.useCustomTextColors
  const textColor = useCustomTextColors ? String(d.textColor || '').trim() : ''
  const mutedTextColor = useCustomTextColors ? String(d.mutedTextColor || '').trim() : ''

  const toneTitleClass = effectiveTone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = effectiveTone === 'light' ? 'text-white/80' : 'text-slate'

  const titleStyle = textColor ? ({ color: textColor } as React.CSSProperties) : undefined
  const mutedStyle = mutedTextColor
    ? ({ color: mutedTextColor } as React.CSSProperties)
    : (textColor ? ({ color: textColor, opacity: 0.85 } as React.CSSProperties) : undefined)

  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const kicker = d.kicker ?? textAccent01Default.kicker
  const title = d.title ?? textAccent01Default.title
  const lead = d.lead ?? textAccent01Default.lead
  const TitleTag = resolveSeoHeadingTag(d.titleTag ?? textAccent01Default.titleTag, 'h2')
  const items: Array<any> = Array.isArray(d.items) ? d.items : (textAccent01Default.items as any[])

  const enableReveal = d.enableReveal !== false
  const revealStagger = d.revealStagger !== false

  const legacyMobileTitleSize = String(d.mobileTextSize || textAccent01Default.mobileTextSize || '30px')
  const { titleSize, subtitleSize } = resolveHeroTypography(d, {
    forceMobile,
    fallbackTitle: forceMobile ? legacyMobileTitleSize : 'clamp(40px, 4.6vw, 72px)',
    fallbackSubtitle: 'clamp(14px, 1.35vw, 18px)',
  })

  const css = enableReveal
    ? `
@media (prefers-reduced-motion: reduce){
  .nb-reveal{opacity:1!important;transform:none!important;animation:none!important;}
}

@supports (animation-timeline: view()){
  @keyframes nbRevealUp{to{opacity:1;transform:none;filter:none;}}
  .nb-reveal{opacity:0;transform:translateY(12px);filter:blur(5px);animation:nbRevealUp 650ms cubic-bezier(.2,.7,.2,1) forwards;animation-timeline:view();animation-range: entry 12% cover 32%;}
  .nb-reveal[data-stagger]{animation-delay:calc(var(--i, 0) * 80ms);}
}
`.trim()

    : `
@media (prefers-reduced-motion: reduce){
  .nb-reveal{opacity:1!important;transform:none!important;animation:none!important;}
}
`.trim()

  const cardSurface = computeCardSurfaceStyle(d)

  return (
    <section
      className={`nb-body-accent-01${forceMobile ? ' nb-force-mobile' : ''}`}
      data-nb-card-bg={cardSurface.dataNbCardBg}
      style={{
        background: sectionBackground,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        minHeight,
        ...cardSurface.cssVars,
      }}
    >
      <style>{css}</style>

      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className="relative mx-auto max-w-6xl">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-10 -right-10 w-[340px] h-[340px] rounded-full"
            style={{
              background: `radial-gradient(closest-side, ${accent}33, transparent 70%)`,
              filter: 'blur(0px)',
            }}
          />

          <div className={forceMobile ? 'grid grid-cols-1' : 'grid grid-cols-1 lg:grid-cols-12'} style={{ gap: 26 }}>
            <div className={forceMobile ? '' : 'lg:col-span-7'}>
              {kicker ? (
                <EditableText
                  miniToolbar
                  dataNbOverrideKey="kicker"
                  as="div"
                  className={`${toneMutedClass} text-xs tracking-[0.22em] uppercase nb-reveal`}
                  style={{ ...(mutedStyle || {}), ...buildTextOverrideStyle(kickerOverrides) }}
                  enabled={canInlineEdit}
                  value={String(kicker)}
                  onCommit={(nextValue) => onUpdate({ kicker: nextValue })}
                />
              ) : null}

              <EditableText
                miniToolbar
                dataNbOverrideKey="title"
                as={TitleTag as any}
                className={`${toneTitleClass} nb-h1 mt-4 leading-[1.02] nb-reveal`}
                style={{
                  ...(titleStyle || {}),
                  ...(titleSize ? ({ ['--nb-font-size' as any]: titleSize } as React.CSSProperties) : null),
                  letterSpacing: '-0.02em',
                  ...buildTextOverrideStyle(titleOverrides),
                }}
                enabled={canInlineEdit}
                multiline
                value={String(title)}
                onCommit={(nextValue) => onUpdate({ title: nextValue })}
              />

              {lead ? (
                <EditableText
                  miniToolbar
                  dataNbOverrideKey="lead"
                  as="div"
                  className={`${toneMutedClass} nb-h2 mt-6 leading-relaxed nb-reveal`}
                  style={{
                    ...(mutedStyle || {}),
                    maxWidth: 680,
                    ...(subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as React.CSSProperties) : null),
                    ...buildTextOverrideStyle(leadOverrides),
                  }}
                  enabled={canInlineEdit}
                  multiline
                  value={String(lead)}
                  onCommit={(nextValue) => onUpdate({ lead: nextValue })}
                />
              ) : null}

              <div className="mt-10 nb-reveal" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div className="h-px" style={{ width: 120, backgroundColor: accent, opacity: 0.95 }} />
                <div className="h-px" style={{ flex: 1, backgroundColor: effectiveTone === 'light' ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.12)' }} />
              </div>
            </div>

            <div className={`mt-10 lg:mt-0 ${forceMobile ? '' : 'lg:col-span-5'}`}>
              <div
                className={`${enableReveal ? 'nb-reveal ' : ''}nb-surface border shadow-nordic`}
                data-stagger={enableReveal && revealStagger ? '1' : undefined}
                style={{
                  borderColor: effectiveTone === 'light' ? 'rgba(255,255,255,0.18)' : 'rgba(148,163,184,0.35)',
                  backgroundColor: effectiveTone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.92)',
                  overflow: 'hidden',
                }}
              >
                <div style={{ padding: 18 }}>
                  <div
                    aria-hidden
                    style={{
                      height: 6,
                      borderRadius: 999,
                      background: `linear-gradient(90deg, ${accent}, ${accent}55)`,
                    }}
                  />

                  <div className="mt-5" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {items.map((it, idx) => {
                      const label = String(it?.label ?? String(idx + 1).padStart(2, '0'))
                      const text = String(it?.text ?? '')

                      const onCommit = (nextValue: string) => {
                        const next = items.map((x, i) => (i === idx ? { ...(x || {}), text: nextValue } : x))
                        onUpdate({ items: next })
                      }

                      return (
                        <div
                          key={idx}
                          className={`${enableReveal ? 'nb-reveal ' : ''}nb-surface border`}
                          data-stagger={enableReveal && revealStagger ? '1' : undefined}
                          style={{
                            ['--i' as any]: idx,
                            padding: '14px 14px',
                            borderColor: effectiveTone === 'light' ? 'rgba(255,255,255,0.16)' : 'rgba(226,232,240,0.95)',
                            backgroundColor: effectiveTone === 'light' ? 'rgba(255,255,255,0.08)' : '#fff',
                          }}
                        >
                          <div style={{ display: 'flex', gap: 12, alignItems: 'baseline' }}>
                            <div
                              className={toneMutedClass}
                              style={{
                                ...(mutedStyle || {}),
                                width: 36,
                                fontSize: 12,
                                letterSpacing: '0.18em',
                                textTransform: 'uppercase',
                                opacity: 0.9,
                              }}
                            >
                              {label}
                            </div>

                            <EditableText
                              miniToolbar
                              as="div"
                              className={`${toneTitleClass} leading-[1.08]`}
                              style={{
                                ...(titleStyle || {}),
                                fontWeight: 600,
                                fontSize: 'clamp(18px, 1.7vw, 22px)',
                                ...buildTextOverrideStyle(itemTextOverrides),
                              }}
                              enabled={canInlineEdit}
                              multiline
                              value={text}
                              onCommit={onCommit}
                              dataNbOverrideKey="itemText"
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* legacy mobileTextSize остаётся как fallback через resolveHeroTypography */}

          {forceMobile ? (
            <div className="sr-only">mobile</div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
