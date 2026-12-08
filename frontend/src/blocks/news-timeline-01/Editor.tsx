import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { BindingStateNotice } from '@/blocks/_shared/BindingStateNotice'
import { normalizeLink } from '@/utils/linkContract'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'

export function NewsTimeline01Editor(props: BlockRenderProps) {
  const { data, layout, bindingState } = props
  const d: any = data || {}
  const l: any = layout || {}
  const skin = useBlockSkinAuto(d)
  const canInlineEdit = !!props.isSelected && typeof props.onUpdate === 'function'
  const items = Array.isArray(d.items) ? d.items : []
  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 80
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 80
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20

  return (
    <section style={{ background: skin.background, paddingTop, paddingRight, paddingBottom, paddingLeft }}>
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

        <div className="mt-8 rounded-3xl border border-light-gray bg-white overflow-hidden">
          {items.slice(0, 12).map((item: any, index: number) => {
            const link = normalizeLink(item?.link)
            return (
              <article
                key={item?.id || index}
                className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-4 px-5 py-5 md:px-7 border-b border-light-gray last:border-b-0"
              >
                <div className="text-sm text-slate">
                  {d.showDate !== false && item?.publishedAt ? <div>{String(item.publishedAt)}</div> : null}
                  {d.showCategory !== false && item?.category ? <div className="mt-1">{String(item.category)}</div> : null}
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-night">{String(item?.title || '')}</h3>
                  {d.showExcerpt !== false && item?.excerpt ? <p className="mt-3 text-sm leading-6 text-slate">{String(item.excerpt)}</p> : null}
                  {link.href ? (
                    <a
                      href={link.href}
                      target={link.target}
                      rel={link.rel}
                      onClick={(event) => stopNavInEditor(event as any, canInlineEdit)}
                      className="inline-flex items-center mt-4 text-sm font-semibold text-pine"
                    >
                      Открыть новость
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
