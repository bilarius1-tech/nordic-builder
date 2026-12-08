import React from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import NbIcon from '@components/UI/NbIcon'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { normalizeLink } from '@/utils/linkContract'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { productsCatalog07Default } from './data'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { useEditorStore } from '@store/editorStore'
import { buildButtonOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'

type IconValue = {
  icon?: string
  style?: string
  color?: string
  size?: number
}

function iconParts(v: unknown, fallbackColor: string): { className: string; color: string; size?: number } {
  const val = v as IconValue
  const icon = (val?.icon || '').trim()
  const style = (val?.style || 'fas').trim()
  const color = (val?.color || fallbackColor || '#2C5F2D').trim()
  const size = typeof val?.size === 'number' && Number.isFinite(val.size) ? val.size : undefined
  return {
    className: icon ? `${style} ${icon}` : '',
    color,
    size,
  }
}

function aspectClass(v: unknown) {
  const a = String(v || '16/9')
  if (a === '1/1') return 'aspect-square'
  if (a === '4/3') return 'aspect-[4/3]'
  return 'aspect-[16/9]'
}

function gridColsClass(cols: number, forceMobile: boolean) {
  const c = Number(cols)
  if (forceMobile) return c >= 2 ? 'grid-cols-2' : 'grid-cols-1'
  if (c >= 4) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
  if (c === 2) return 'grid-cols-1 sm:grid-cols-2'
  return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
}

function overlayStyle(enabled: boolean, opacityPct: number): React.CSSProperties {
  const o = Math.max(0, Math.min(95, opacityPct)) / 100
  if (!enabled) return { background: 'transparent' }
  return {
    background: `linear-gradient(180deg, rgba(0,0,0,${Math.min(0.2, o * 0.45)}) 0%, rgba(0,0,0,${o}) 100%)`,
  }
}

export function ProductsCatalog07Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const forceMobile = props?.viewMode === 'mobile'
  const resolveUrl = useAssetUrlResolver()

  const skin = useBlockSkinAuto(d)
  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })
  const accent = String(d.accentColor || productsCatalog07Default.accentColor || '#2C5F2D').trim() || '#2C5F2D'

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
  const kickerOverrides = elements.kicker || {}
  const titleOverrides = elements.title || {}
  const subtitleOverrides = elements.subtitle || {}
  const itemBadgeOverrides = elements.itemBadge || {}
  const itemMetaOverrides = elements.itemMeta || {}
  const itemTitleOverrides = elements.itemTitle || {}
  const itemSubtitleOverrides = elements.itemSubtitle || {}
  const itemButtonOverrides = elements.itemButton || {}

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 80
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 80
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const colsDesktop = Number(d.columnsDesktop ?? productsCatalog07Default.columnsDesktop ?? 3)
  const colsMobile = Number(d.columnsMobile ?? productsCatalog07Default.columnsMobile ?? 1)
  const cols = forceMobile ? colsMobile : colsDesktop
  const gap = Number(d.gap ?? productsCatalog07Default.gap ?? 16)

  const coverAspect = aspectClass(d.coverAspect ?? productsCatalog07Default.coverAspect)

  const overlayEnabled = d.imageOverlay !== false
  const overlayOpacity = Math.max(0, Math.min(100, parseInt(String(d.imageOverlayOpacity ?? productsCatalog07Default.imageOverlayOpacity ?? '35'), 10) || 35))

  const items: any[] = Array.isArray(d.items) ? d.items : (productsCatalog07Default.items as any[])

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
          {String(d.kicker ?? productsCatalog07Default.kicker).trim() ? (
            <EditableText
              miniToolbar
              dataNbOverrideKey="kicker"
              as="div"
              className={`${skin.toneMutedClass} text-xs tracking-[0.24em] uppercase`}
              style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(kickerOverrides) }}
              enabled={canInlineEdit}
              value={String(d.kicker ?? productsCatalog07Default.kicker)}
              onCommit={(v) => onUpdate({ kicker: v })}
              onClick={selectOverrideElement('kicker')}
            />
          ) : null}

          <div className={forceMobile ? 'mt-3' : 'mt-4 grid grid-cols-12 gap-6 items-end'}>
            <div className={forceMobile ? '' : 'col-span-7'}>
              <EditableText
                miniToolbar
                dataNbOverrideKey="title"
                as="h2"
                className={`${skin.toneTitleClass} nb-h1 leading-[1.05]`}
                style={{
                  ...skin.titleStyle,
                  ['--nb-font-size' as any]: titleSize,
                  letterSpacing: '-0.02em',
                  ...buildTextOverrideStyle(titleOverrides),
                }}
                enabled={canInlineEdit}
                multiline
                value={String(d.title ?? productsCatalog07Default.title)}
                onCommit={(v) => onUpdate({ title: v })}
                onClick={selectOverrideElement('title')}
              />
            </div>

            <div className={forceMobile ? 'mt-4' : 'col-span-5'}>
              {String(d.subtitle ?? productsCatalog07Default.subtitle).trim() ? (
                <EditableText
                  miniToolbar
                  dataNbOverrideKey="subtitle"
                  as="div"
                  className={`${skin.toneMutedClass} nb-h2 leading-relaxed`}
                  style={{
                    ...skin.mutedStyle,
                    ['--nb-font-size' as any]: subtitleSize,
                    lineHeight: 1.75,
                    ...buildTextOverrideStyle(subtitleOverrides),
                  }}
                  enabled={canInlineEdit}
                  multiline
                  value={String(d.subtitle ?? productsCatalog07Default.subtitle)}
                  onCommit={(v) => onUpdate({ subtitle: v })}
                  onClick={selectOverrideElement('subtitle')}
                />
              ) : null}
            </div>
          </div>

          {items.length ? (
            <div className={`mt-10 grid ${gridColsClass(cols, forceMobile)} gap-4`} style={{ gap }}>
              {items.slice(0, 12).map((raw, idx) => {
                const it = raw || {}
                const icon = iconParts(it.icon, accent)
                const image = resolveUrl(String(it.image || ''))

                const primary = normalizeLink(it.primaryLink)
                const secondary = normalizeLink(it.secondaryLink)

                const hasPrimary = !!primary.href && String(it.primaryLabel || '').trim()
                const hasSecondary = !!secondary.href && String(it.secondaryLabel || '').trim()

                return (
                  <div key={it.id || idx} className="nb-card nb-surface border shadow-nordic overflow-hidden" data-nb-reveal>
                    <div className={`relative ${coverAspect} bg-black/10`}>
                      {image ? <img src={image} alt={String(it.title || '')} className="absolute inset-0 w-full h-full object-cover" loading="lazy" /> : null}
                      <div className="absolute inset-0" style={overlayStyle(overlayEnabled, overlayOpacity)} />

                      <div className="absolute left-5 top-5 flex items-center gap-2">
                        <div
                          className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center backdrop-blur text-white"
                          data-nb-media-kind="icon"
                          data-nb-media-path={`items.${idx}.icon`}
                        >
                          {icon.className ? (
                            <NbIcon icon={icon.className} size={icon.size} style={{ color: icon.color }} />
                          ) : (
                            <span className="text-white/70">—</span>
                          )}
                        </div>
                        {String(it.badge || '').trim() ? (
                          <EditableText
                            miniToolbar
                            dataNbOverrideKey="badge"
                            as="div"
                            className="inline-flex items-center rounded-full bg-white/15 border border-white/20 px-3 py-1 text-xs font-semibold text-white"
                            enabled={canInlineEdit}
                            value={String(it.badge || '')}
                            onCommit={(v) => {
                              const next = [...items]
                              next[idx] = { ...it, badge: v }
                              onUpdate({ items: next })
                            }}
                            onClick={selectOverrideElement('itemBadge')}
                            style={buildTextOverrideStyle(itemBadgeOverrides)}
                          />
                        ) : null}
                      </div>

                      {String(it.priceText || '').trim() ? (
                        <div className="absolute right-5 top-5">
                          <EditableText
                            miniToolbar
                            dataNbOverrideKey="priceText"
                            as="div"
                            className="text-sm font-semibold text-white/90"
                            enabled={canInlineEdit}
                            value={String(it.priceText || '')}
                            onCommit={(v) => {
                              const next = [...items]
                              next[idx] = { ...it, priceText: v }
                              onUpdate({ items: next })
                            }}
                            onClick={selectOverrideElement('itemMeta')}
                            style={buildTextOverrideStyle(itemMetaOverrides)}
                          />
                        </div>
                      ) : null}
                    </div>

                    <div className="p-6">
                      <EditableText
                        miniToolbar
                        dataNbOverrideKey="title"
                        as="div"
                        className={`${skin.toneTitleClass} nb-strong leading-snug`}
                        style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(itemTitleOverrides) }}
                        enabled={canInlineEdit}
                        value={String(it.title || `Товар ${idx + 1}`)}
                        onCommit={(v) => {
                          const next = [...items]
                          next[idx] = { ...it, title: v }
                          onUpdate({ items: next })
                        }}
                        onClick={selectOverrideElement('itemTitle')}
                      />

                      {String(it.subtitle || '').trim() ? (
                        <EditableText
                          miniToolbar
                          dataNbOverrideKey="subtitle"
                          as="div"
                          className={`${skin.toneMutedClass} mt-2 text-sm leading-relaxed`}
                          style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(itemSubtitleOverrides) }}
                          enabled={canInlineEdit}
                          multiline
                          value={String(it.subtitle || '')}
                          onCommit={(v) => {
                            const next = [...items]
                            next[idx] = { ...it, subtitle: v }
                            onUpdate({ items: next })
                          }}
                          onClick={selectOverrideElement('itemSubtitle')}
                        />
                      ) : null}

                      {(hasPrimary || hasSecondary) ? (
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          {hasPrimary ? (
                            <a
                              href={primary.href}
                              target={primary.target}
                              rel={primary.target === '_blank' ? 'noopener noreferrer' : undefined}
                              className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/60 px-3 py-1 text-xs font-semibold text-night hover:bg-white/80"
                              style={buildButtonOverrideStyle(itemButtonOverrides)}
                              onClick={(e) => {
                                selectOverrideElement('itemButton')(e)
                                stopNavInEditor(e, canInlineEdit)
                              }}
                            >
                              <span>{String(it.primaryLabel || '')}</span>
                              <span className="opacity-70">→</span>
                            </a>
                          ) : null}

                          {hasSecondary ? (
                            <a
                              href={secondary.href}
                              target={secondary.target}
                              rel={secondary.target === '_blank' ? 'noopener noreferrer' : undefined}
                              className="inline-flex items-center rounded-full border border-black/10 bg-transparent px-3 py-1 text-xs font-semibold text-slate hover:bg-black/5"
                              style={buildButtonOverrideStyle(itemButtonOverrides)}
                              onClick={(e) => {
                                selectOverrideElement('itemButton')(e)
                                stopNavInEditor(e, canInlineEdit)
                              }}
                            >
                              <span>{String(it.secondaryLabel || '')}</span>
                            </a>
                          ) : null}
                        </div>
                      ) : null}

                      <div className="mt-5">
                        <div className="h-px w-16" style={{ backgroundColor: accent, opacity: skin.tone === 'light' ? 0.35 : 0.55 }} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
