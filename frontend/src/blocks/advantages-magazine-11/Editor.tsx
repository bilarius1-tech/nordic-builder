import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { normalizeLink } from '@/blocks/_shared/advantages/advantagesShared'
import { advantagesMagazine11Default } from './data'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'

export function AdvantagesMagazine11Editor(props: any) {
  const { data } = props as BlockRenderProps
  const d: any = data || {}

  const elements = getElementOverridesMapByView(d?.overrides, props?.viewMode)
  const kickerOverrides = elements.kicker
  const titleOverrides = elements.title
  const subtitleOverrides = elements.subtitle
  const itemLabelOverrides = elements.itemLabel
  const itemTitleOverrides = elements.itemTitle
  const itemTextOverrides = elements.itemText
  const itemResultOverrides = elements.itemResult
  const itemNameOverrides = elements.itemName
  const itemRoleOverrides = elements.itemRole

  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate(patch)
  }

  const forceMobile = props?.viewMode === 'mobile'
  const resolveUrl = useAssetUrlResolver()

  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })

  const layout = (props as any)?.layout || {}
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const skin = useBlockSkinAuto(d)
  const accent = String(d?.accentColor || '#2C5F2D')
  const items: any[] = Array.isArray(d.items) ? d.items : advantagesMagazine11Default.items
  const columnsDesktop = ['1', '2', '3'].includes(String(d.columnsDesktop)) ? String(d.columnsDesktop) : '2'

  const gridClass = (() => {
    if (forceMobile || columnsDesktop === '1') return 'grid grid-cols-1 gap-6'
    if (columnsDesktop === '3') return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
    return 'grid grid-cols-1 sm:grid-cols-2 gap-6'
  })()

  const TitleTag = resolveSeoHeadingTag(d.titleTag, 'h2') as keyof JSX.IntrinsicElements

  return (
    <section
      className="nb-advantages-magazine-11"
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
        <div className="max-w-3xl">
          {d.kicker && (
            <EditableText
              miniToolbar
              dataNbOverrideKey="kicker"
              as="div"
              className={`text-xs tracking-[0.22em] uppercase ${skin.toneMutedClass}`}
              style={{ ...(skin.mutedStyle ?? {}), ...buildTextOverrideStyle(kickerOverrides) }}
              enabled={canInlineEdit}
              value={d.kicker}
              onCommit={(nextValue) => onUpdate({ kicker: nextValue })}
            />
          )}
          <EditableText
            miniToolbar
            dataNbOverrideKey="title"
            as={TitleTag as any}
            className={`nb-h1 mt-3 ${skin.toneTitleClass}`}
            style={{ ...skin.titleStyle, ['--nb-font-size' as any]: titleSize, lineHeight: 1.1, letterSpacing: '-0.02em', ...buildTextOverrideStyle(titleOverrides) }}
            enabled={canInlineEdit}
            value={d.title}
            onCommit={(nextValue) => onUpdate({ title: nextValue })}
          />
          {d.subtitle && (
            <EditableText
              miniToolbar
              dataNbOverrideKey="subtitle"
              as="p"
              className={`nb-h2 mt-4 ${skin.toneMutedClass}`}
              style={{ ...skin.mutedStyle, ['--nb-font-size' as any]: subtitleSize, lineHeight: 1.7, ...buildTextOverrideStyle(subtitleOverrides) }}
              enabled={canInlineEdit}
              multiline
              value={d.subtitle}
              onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
            />
          )}
        </div>

        <div className={`mt-10 ${gridClass}`}>
          {items.slice(0, 12).map((it, idx) => {
            const item = it || {}
            const photoUrl = resolveUrl(item.photo || '')
            const link = normalizeLink(item.link)

            const card = (
              <div className="nb-card border shadow-nordic backdrop-blur">
                <div className="flex items-start gap-4">
                  <div className="shrink-0">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt={item.name || ''}
                        className="nb-media w-14 h-14 object-cover border border-light-gray"
                        loading="lazy"
                        data-nb-media-kind="image"
                        data-nb-media-path={`items.${idx}.photo`}
                      />
                    ) : (
                      <div className="nb-media w-14 h-14 bg-light-gray border border-light-gray" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      {item.label && (
                        <EditableText
                          miniToolbar
                          dataNbOverrideKey="label"
                          as="div"
                          className="text-xs uppercase tracking-[0.2em] text-slate"
                          style={buildTextOverrideStyle(itemLabelOverrides)}
                          enabled={canInlineEdit}
                          value={item.label}
                          onCommit={(nextValue) => {
                            const next = [...items]
                            const prev = next[idx] || {}
                            next[idx] = { ...prev, label: nextValue }
                            onUpdate({ items: next })
                          }}
                        />
                      )}
                      {item.result && (
                        <EditableText
                          miniToolbar
                          dataNbOverrideKey="result"
                          as="div"
                          className="nb-chip inline-flex items-center rounded-full bg-white border border-light-gray text-night"
                          style={{ color: accent, ...buildTextOverrideStyle(itemResultOverrides) }}
                          enabled={canInlineEdit}
                          value={item.result}
                          onCommit={(nextValue) => {
                            const next = [...items]
                            const prev = next[idx] || {}
                            next[idx] = { ...prev, result: nextValue }
                            onUpdate({ items: next })
                          }}
                        />
                      )}
                    </div>

                    <EditableText
                      miniToolbar
                      dataNbOverrideKey="title"
                      as="div"
                      className="mt-3 nb-strong text-night"
                      style={{ fontSize: 'calc(1.05rem * var(--card-scale, 1))', ...buildTextOverrideStyle(itemTitleOverrides) }}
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
                        style={{ fontSize: 'calc(0.95rem * var(--card-scale, 1))', ...buildTextOverrideStyle(itemTextOverrides) }}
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

                    {(item.name || item.role) && (
                      <div className="mt-4 flex items-center gap-2 text-xs text-slate">
                        <EditableText
                          miniToolbar
                          dataNbOverrideKey="name"
                          as="span"
                          style={buildTextOverrideStyle(itemNameOverrides)}
                          enabled={canInlineEdit}
                          value={item.name || ''}
                          onCommit={(nextValue) => {
                            const next = [...items]
                            const prev = next[idx] || {}
                            next[idx] = { ...prev, name: nextValue }
                            onUpdate({ items: next })
                          }}
                        />
                        {item.role && (
                          <span className="opacity-70">
                            •{' '}
                            <EditableText
                              miniToolbar
                              dataNbOverrideKey="role"
                              as="span"
                              style={buildTextOverrideStyle(itemRoleOverrides)}
                              enabled={canInlineEdit}
                              value={item.role}
                              onCommit={(nextValue) => {
                                const next = [...items]
                                const prev = next[idx] || {}
                                next[idx] = { ...prev, role: nextValue }
                                onUpdate({ items: next })
                              }}
                            />
                          </span>
                        )}
                      </div>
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
                onClick={(event) => stopNavInEditor(event, canInlineEdit)}
              >
                {card}
              </a>
            ) : (
              <div key={item.id || idx}>{card}</div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
