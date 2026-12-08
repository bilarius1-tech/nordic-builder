import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { BindingStateNotice } from '@/blocks/_shared/BindingStateNotice'
import { normalizeLink } from '@/utils/linkContract'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'

function splitBadges(value: unknown): string[] {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function NewsGrid01Editor(props: BlockRenderProps) {
  const { data, layout, bindingState } = props
  const d: any = data || {}
  const l: any = layout || {}
  const skin = useBlockSkinAuto(d)
  const resolveUrl = useAssetUrlResolver()
  const canInlineEdit = !!props.isSelected && typeof props.onUpdate === 'function'
  const items = Array.isArray(d.items) ? d.items : []
  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 80
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 80
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20

  return (
    <section
      style={{
        background: skin.background,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
      }}
    >
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <BindingStateNotice state={bindingState} />

        <EditableText
          as="h2"
          className="nb-h1 leading-[1.05]"
          style={skin.titleStyle}
          enabled={canInlineEdit}
          value={String(d.title || '')}
          onCommit={(value) => props.onUpdate?.({ title: value })}
        />

        {d.subtitle ? (
          <EditableText
            as="p"
            className="nb-h3 mt-4 max-w-3xl"
            style={skin.mutedStyle}
            enabled={canInlineEdit}
            multiline
            value={String(d.subtitle || '')}
            onCommit={(value) => props.onUpdate?.({ subtitle: value })}
          />
        ) : null}

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          {items.slice(0, 12).map((item: any, index: number) => {
            const link = normalizeLink(item?.link)
            const badges = splitBadges(item?.badgesText).length > 0 ? splitBadges(item?.badgesText) : Array.isArray(item?.badges) ? item.badges : []
            return (
              <article key={item?.id || index} className="rounded-3xl border border-light-gray bg-white overflow-hidden shadow-sm">
                {item?.image ? (
                  <img
                    src={resolveUrl(String(item.image))}
                    alt={String(item.alt || item.title || 'news')}
                    className="w-full"
                    style={{ aspectRatio: '4 / 3', objectFit: 'cover' }}
                  />
                ) : null}
                <div className="p-5">
                  {(d.showCategory !== false && item?.category) || (d.showDate !== false && item?.publishedAt) ? (
                    <div className="flex flex-wrap gap-2 text-xs text-slate mb-3">
                      {d.showCategory !== false && item?.category ? <span>{String(item.category)}</span> : null}
                      {d.showDate !== false && item?.publishedAt ? <span>{String(item.publishedAt)}</span> : null}
                    </div>
                  ) : null}

                  <h3 className="text-xl font-semibold text-night leading-tight">{String(item?.title || '')}</h3>
                  {item?.excerpt ? <p className="mt-3 text-sm text-slate leading-6">{String(item.excerpt)}</p> : null}

                  {badges.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {badges.map((badge) => (
                        <span key={badge} className="px-2.5 py-1 rounded-full bg-light-gray text-xs text-slate">
                          {badge}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  {link.href ? (
                    <a
                      href={link.href}
                      target={link.target}
                      rel={link.rel}
                      onClick={(event) => stopNavInEditor(event as any, canInlineEdit)}
                      className="inline-flex items-center mt-5 text-sm font-semibold text-pine"
                    >
                      Читать подробнее
                    </a>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
