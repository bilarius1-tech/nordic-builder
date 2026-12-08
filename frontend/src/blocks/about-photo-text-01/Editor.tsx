import { useMemo } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { aboutPhotoText01Default } from './data'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import { useEditorStore } from '@/store/editorStore'

function aspectClass(v: unknown) {
  const a = String(v || '4/3')
  if (a === '16/9') return 'aspect-[16/9]'
  if (a === '1/1') return 'aspect-square'
  if (a === '3/4') return 'aspect-[3/4]'
  return 'aspect-[4/3]'
}

function computeSide(layoutMode: string, idx: number): 'left' | 'right' {
  if (layoutMode === 'image-right') return 'right'
  if (layoutMode === 'image-left') return 'left'
  return idx % 2 === 0 ? 'left' : 'right'
}

export function AboutPhotoText01Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const globalDesign = props?.project?.globalDesign

  const forceMobile = props?.viewMode === 'mobile'
  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })
  const resolveUrl = useAssetUrlResolver()

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 80
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 80
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const skin = useBlockSkinAuto(d)
  const accent = String(d.accentColor || aboutPhotoText01Default.accentColor || 'var(--color-primary)').trim() || 'var(--color-primary)'

  const elements = getElementOverridesMapByView(d?.overrides, props?.viewMode)

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    if (!props?.blockId) return
    event?.stopPropagation?.()
    setOverrideElement(props.blockId, key)
  }

  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate(patch)
  }

  const sections: any[] = Array.isArray(d.sections) ? d.sections : (aboutPhotoText01Default.sections as any[])
  const layoutMode = String(d.layoutMode || aboutPhotoText01Default.layoutMode || 'zigzag')
  const aspect = aspectClass(d.imageAspect || aboutPhotoText01Default.imageAspect)

  const rowGap = forceMobile ? 'gap-4' : 'gap-6'

  const safeSections = useMemo(() => sections.slice(0, 6), [sections])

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
        <div className={forceMobile ? 'mx-auto max-w-2xl' : 'mx-auto max-w-6xl'}>
          {String(d.kicker ?? aboutPhotoText01Default.kicker).trim() ? (
            <EditableText
              miniToolbar
              as="div"
              className={`${skin.toneMutedClass} ${getStyleSlotRoleClassName('caption')} text-xs tracking-[0.24em] uppercase`}
              dataNbOverrideKey="kicker"
              style={resolveRoleElementStyle(globalDesign, elements, 'kicker', 'text', 'caption', {
                ...(skin.mutedStyle ?? {}),
              })}
              enabled={canInlineEdit}
              value={String(d.kicker ?? aboutPhotoText01Default.kicker)}
              onCommit={(v) => onUpdate({ kicker: v })}
              onClick={selectOverrideElement('kicker')}
            />
          ) : null}

          <div className={forceMobile ? 'mt-3' : 'mt-4 grid grid-cols-12 gap-6 items-end'}>
            <div className={forceMobile ? '' : 'col-span-7'}>
              <EditableText
                miniToolbar
                as="h2"
                className={`${skin.toneTitleClass} ${getStyleSlotRoleClassName('heading')} leading-[1.05]`}
                dataNbOverrideKey="title"
                style={resolveRoleElementStyle(globalDesign, elements, 'title', 'text', 'heading', {
                  ...skin.titleStyle,
                  ['--nb-font-size' as any]: titleSize,
                  letterSpacing: '-0.02em',
                })}
                enabled={canInlineEdit}
                multiline
                value={String(d.title ?? aboutPhotoText01Default.title)}
                onCommit={(v) => onUpdate({ title: v })}
                onClick={selectOverrideElement('title')}
              />
            </div>

            <div className={forceMobile ? 'mt-4' : 'col-span-5'}>
              {String(d.subtitle ?? aboutPhotoText01Default.subtitle).trim() ? (
                <EditableText
                  miniToolbar
                  as="div"
                  className={`${skin.toneMutedClass} ${getStyleSlotRoleClassName('subheading')} leading-relaxed`}
                  dataNbOverrideKey="subtitle"
                  style={resolveRoleElementStyle(globalDesign, elements, 'subtitle', 'text', 'subheading', {
                    ...skin.mutedStyle,
                    ['--nb-font-size' as any]: subtitleSize,
                    lineHeight: 1.75,
                  })}
                  enabled={canInlineEdit}
                  multiline
                  value={String(d.subtitle ?? aboutPhotoText01Default.subtitle)}
                  onCommit={(v) => onUpdate({ subtitle: v })}
                  onClick={selectOverrideElement('subtitle')}
                />
              ) : null}
            </div>
          </div>

          <div className={forceMobile ? 'mt-10 space-y-10' : 'mt-12 space-y-12'}>
            {safeSections.map((sec, idx) => {
              const s = sec || {}
              const side = computeSide(layoutMode, idx)
              const imageUrl = s.image ? resolveUrl(String(s.image)) : ''
              const bullets: any[] = Array.isArray(s.bullets) ? s.bullets : []
              const cta = normalizeLink(s.ctaLink)

              const imgCol = side === 'left' ? '' : forceMobile ? '' : 'lg:order-2'
              const textCol = side === 'left' ? '' : forceMobile ? '' : 'lg:order-1'

              return (
                <div key={s.id || idx} className="relative">
                  <div className="absolute -top-4 -left-2 select-none pointer-events-none" style={{ opacity: skin.tone === 'light' ? 0.12 : 0.08 }}>
                    <div className="nb-h1" style={{ ...skin.titleStyle, fontSize: forceMobile ? '2.2rem' : '3.6rem', letterSpacing: '-0.06em' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </div>
                  </div>

                  <div className={forceMobile ? 'grid grid-cols-1 gap-4' : `grid grid-cols-1 lg:grid-cols-12 ${rowGap} items-stretch`}>
                    <div className={forceMobile ? '' : `lg:col-span-6 ${imgCol}`}>
                      <div
                        className={`nb-media nb-surface ${aspect} overflow-hidden border shadow-nordic`}
                        data-nb-media-kind="image"
                        data-nb-media-path={`sections.${idx}.image`}
                      >
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={String(s.imageAlt || s.title || '')}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-sm opacity-60">Фото</div>
                        )}
                      </div>
                    </div>

                    <div className={forceMobile ? '' : `lg:col-span-6 ${textCol}`}>
                      <div className="nb-surface nb-card border shadow-nordic p-7 sm:p-8 h-full">
                        <div className="flex items-center gap-3">
                          <div className="h-[2px] w-10 rounded-full" style={{ backgroundColor: accent, opacity: skin.tone === 'light' ? 0.9 : 0.8 }} />
                          {String(s.eyebrow || '').trim() ? (
                            <EditableText
                              miniToolbar
                              dataNbOverrideKey="eyebrow"
                              as="div"
                              className={`${skin.toneMutedClass} text-xs tracking-[0.22em] uppercase`}
                              style={skin.mutedStyle}
                              enabled={canInlineEdit}
                              value={String(s.eyebrow)}
                              onCommit={(v) => {
                                const next = [...sections]
                                next[idx] = { ...s, eyebrow: v }
                                onUpdate({ sections: next })
                              }}
                            />
                          ) : null}
                        </div>

                        <EditableText
                          miniToolbar
                          dataNbOverrideKey="title"
                          as="h3"
                          className={`${skin.toneTitleClass} nb-h1 mt-4 leading-[1.08]`}
                          style={{
                            ...skin.titleStyle,
                            ['--nb-font-size' as any]: 'clamp(1.4rem, 1.8vw, 1.8rem)',
                            letterSpacing: '-0.02em',
                          }}
                          enabled={canInlineEdit}
                          multiline
                          value={String(s.title || 'Заголовок')}
                          onCommit={(v) => {
                            const next = [...sections]
                            next[idx] = { ...s, title: v }
                            onUpdate({ sections: next })
                          }}
                        />

                        <EditableText
                          miniToolbar
                          dataNbOverrideKey="text"
                          as="div"
                          className={`${skin.toneMutedClass} mt-4 leading-relaxed whitespace-pre-line`}
                          style={skin.mutedStyle}
                          enabled={canInlineEdit}
                          multiline
                          value={String(s.text || '')}
                          onCommit={(v) => {
                            const next = [...sections]
                            next[idx] = { ...s, text: v }
                            onUpdate({ sections: next })
                          }}
                        />

                        {bullets.length ? (
                          <ul className="mt-6 space-y-3">
                            {bullets.slice(0, 8).map((b, bi) => (
                              <li key={b?.id || bi} className="flex gap-3">
                                <div className="mt-2 h-2 w-2 rounded-full" style={{ backgroundColor: accent }} />
                                <EditableText
                                  miniToolbar
                                  dataNbOverrideKey="body"
                                  as="div"
                                  className={`${skin.toneTitleClass} text-sm leading-relaxed`}
                                  style={skin.titleStyle}
                                  enabled={canInlineEdit}
                                  value={String(b?.text || '')}
                                  onCommit={(v) => {
                                    const next = [...sections]
                                    const prev = next[idx] || {}
                                    const bs = Array.isArray(prev.bullets) ? [...prev.bullets] : []
                                    const cur = bs[bi] || {}
                                    bs[bi] = { ...cur, text: v }
                                    next[idx] = { ...prev, bullets: bs }
                                    onUpdate({ sections: next })
                                  }}
                                />
                              </li>
                            ))}
                          </ul>
                        ) : null}

                        {String(s.ctaLabel || '').trim() && cta.href ? (
                          <div className="mt-7">
                            <a
                              href={cta.href}
                              target={cta.target}
                              rel={cta.target === '_blank' ? 'noopener noreferrer' : undefined}
                              className="nb-cta global-button inline-flex items-center"
                              data-nb-override-key="ctaButton"
                              onClick={(e) => stopNavInEditor(e, canInlineEdit)}
                              onMouseDown={selectOverrideElement('ctaButton')}
                              style={resolveRoleElementStyle(globalDesign, elements, 'ctaButton', 'button', 'buttonPrimary', undefined, {
                                borderFromBg: true,
                              })}
                            >
                              <EditableText
                                miniToolbar
                                dataNbOverrideKey="ctaLabel"
                                as="span"
                                enabled={canInlineEdit}
                                value={String(s.ctaLabel)}
                                onCommit={(v) => {
                                  const next = [...sections]
                                  next[idx] = { ...s, ctaLabel: v }
                                  onUpdate({ sections: next })
                                }}
                              />
                            </a>
                          </div>
                        ) : null}

                        <div className="mt-7">
                          <div className="h-px w-24" style={{ backgroundColor: accent, opacity: skin.tone === 'light' ? 0.35 : 0.55 }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
