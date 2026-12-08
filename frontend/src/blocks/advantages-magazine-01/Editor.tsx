import React from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import NbIcon from '@components/UI/NbIcon'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'

type IconValue = {
  icon?: string
  style?: string
  color?: string
  size?: number
}

function toBgStyle(d: any): React.CSSProperties {
  if (d?.backgroundType === 'image' && d?.backgroundImage) {
    const opacity = Math.max(0, Math.min(100, parseInt(d.imageOverlayOpacity || '35', 10)))
    const overlay = d.imageOverlay ? `linear-gradient(rgba(0,0,0,${opacity / 100}), rgba(0,0,0,${opacity / 100}))` : ''
    const bg = overlay ? `${overlay}, url(${d.backgroundImage})` : `url(${d.backgroundImage})`
    return { backgroundImage: bg, backgroundSize: 'cover', backgroundPosition: 'center' }
  }
  if (d?.backgroundType === 'color') return { backgroundColor: d.backgroundColor || '#F6F7F5' }
  return { backgroundImage: `linear-gradient(135deg, ${d.gradientStart || '#F6F7F5'}, ${d.gradientEnd || '#E7ECE8'})` }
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

export function AdvantagesMagazine01Editor(props: any) {
  const { data } = props as BlockRenderProps
  const d: any = data || {}

  const elements = getElementOverridesMapByView(d?.overrides, props?.viewMode)
  const kickerOverrides = elements.kicker
  const titleOverrides = elements.title
  const subtitleOverrides = elements.subtitle
  const itemBadgeOverrides = elements.itemBadge
  const itemTitleOverrides = elements.itemTitle
  const itemTextOverrides = elements.itemText

  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate(patch)
  }

  // В редакторе Tailwind-брайкпоинты завязаны на viewport, а не на ширину холста.
  // Поэтому в режиме Mobile принудительно включаем мобильную раскладку.
  const forceMobile = props?.viewMode === 'mobile'

  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })

  const layout = (props as any)?.layout || {}
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const accent = d.accentColor || '#2C5F2D'
  const items: any[] = Array.isArray(d.items) ? d.items : []

  const cols = ['2', '3', '4'].includes(String(d.columns)) ? String(d.columns) : '3'
  const gridClass = forceMobile
    ? 'grid-cols-1'
    : cols === '2'
      ? 'grid-cols-1 sm:grid-cols-2'
      : cols === '4'
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'

  const isGlass = d.cardStyle !== 'solid'
  const cardBase = isGlass
    ? 'nb-card border shadow-nordic backdrop-blur'
    : 'nb-card border shadow-nordic'

  const TitleTag = resolveSeoHeadingTag(d.titleTag, 'h2') as keyof JSX.IntrinsicElements

  return (
    <section
      style={{
        ...toBgStyle(d),
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        minHeight,
      }}
    >
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className="max-w-3xl">
          {d.kicker && (
            <EditableText
              miniToolbar
              dataNbOverrideKey="kicker"
              as="div"
              className="text-xs tracking-[0.22em] uppercase text-slate"
              style={buildTextOverrideStyle(kickerOverrides)}
              enabled={canInlineEdit}
              value={d.kicker}
              onCommit={(nextValue) => onUpdate({ kicker: nextValue })}
            />
          )}
          <EditableText
            miniToolbar
            dataNbOverrideKey="title"
            as={TitleTag as any}
            className="nb-h1 mt-3 text-night"
            style={{
              ['--nb-font-size' as any]: titleSize,
              lineHeight: 1.12,
              letterSpacing: '-0.02em',
              ...buildTextOverrideStyle(titleOverrides),
            }}
            enabled={canInlineEdit}
            value={d.title}
            onCommit={(nextValue) => onUpdate({ title: nextValue })}
          />
          {d.subtitle && (
            <EditableText
              miniToolbar
              dataNbOverrideKey="subtitle"
              as="p"
              className="nb-h2 mt-4 text-slate"
              style={{
                ['--nb-font-size' as any]: subtitleSize,
                lineHeight: 1.7,
                maxWidth: '62ch',
                ...buildTextOverrideStyle(subtitleOverrides),
              }}
              enabled={canInlineEdit}
              multiline
              value={d.subtitle}
              onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
            />
          )}
        </div>

        {items.length > 0 && (
          <div className={`mt-10 grid ${gridClass} gap-4`}>
            {items.slice(0, 12).map((it, idx) => {
              const item = it || {}
              const icon = iconParts(item.icon, accent)
              const link = normalizeLink(item.link)
              const content = (
                <div className={cardBase}>
                  <div className="flex items-start gap-3">
                    <div
                      className="w-11 h-11 rounded-xl bg-white/60 border border-light-gray flex items-center justify-center"
                      style={{ boxShadow: '0 1px 0 rgba(0,0,0,0.02)' }}
                      data-nb-media-kind="icon"
                      data-nb-media-path={`items.${idx}.icon`}
                    >
                      {icon.className ? (
                        <NbIcon icon={icon.className} size={icon.size} style={{ color: icon.color }} />
                      ) : (
                        <span className="text-slate">—</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      {item.badge && (
                        <EditableText
                          miniToolbar
                          dataNbOverrideKey="badge"
                          as="div"
                          className="nb-chip inline-flex items-center rounded-full bg-light-gray/40 border border-light-gray text-slate"
                          style={buildTextOverrideStyle(itemBadgeOverrides)}
                          enabled={canInlineEdit}
                          value={item.badge}
                          onCommit={(nextValue) => {
                            const next = [...items]
                            const prev = next[idx] || {}
                            next[idx] = { ...prev, badge: nextValue }
                            onUpdate({ items: next })
                          }}
                        />
                      )}
                      <EditableText
                        miniToolbar
                        dataNbOverrideKey="title"
                        as="div"
                        className="mt-2 nb-strong text-night"
                        style={{ fontSize: 'calc(1rem * var(--card-scale, 1))', ...buildTextOverrideStyle(itemTitleOverrides) }}
                        enabled={canInlineEdit}
                        value={item.title ?? `Преимущество ${idx + 1}`}
                        onCommit={(nextValue) => {
                          const next = [...items]
                          const prev = next[idx] || {}
                          next[idx] = { ...prev, title: nextValue }
                          onUpdate({ items: next })
                        }}
                      />
                      {item.text && (
                        <EditableText
                          miniToolbar
                          dataNbOverrideKey="text"
                          as="div"
                          className="mt-2 text-slate leading-relaxed"
                          style={{ fontSize: 'calc(0.875rem * var(--card-scale, 1))', ...buildTextOverrideStyle(itemTextOverrides) }}
                          enabled={canInlineEdit}
                          multiline
                          value={item.text}
                          onCommit={(nextValue) => {
                            const next = [...items]
                            const prev = next[idx] || {}
                            next[idx] = { ...prev, text: nextValue }
                            onUpdate({ items: next })
                          }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              )

              return link.href ? (
                <a
                  key={item.id || idx}
                  href={link.href}
                  target={link.target}
                  rel={link.target === '_blank' ? 'noopener noreferrer' : undefined}
                  className="block"
                  onClick={(e) => stopNavInEditor(e, canInlineEdit)}
                >
                  {content}
                </a>
              ) : (
                <div key={item.id || idx}>{content}</div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
