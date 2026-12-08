import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { BindingStateNotice } from '@/blocks/_shared/BindingStateNotice'
import { normalizeLink } from '@/utils/linkContract'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'

export function NewsFeatured01Editor(props: BlockRenderProps) {
  const { data, layout, bindingState } = props
  const d: any = data || {}
  const l: any = layout || {}
  const skin = useBlockSkinAuto(d)
  const resolveUrl = useAssetUrlResolver()
  const canInlineEdit = !!props.isSelected && typeof props.onUpdate === 'function'
  const items = Array.isArray(d.items) ? d.items : []
  const featured = items[0]
  const rest = items.slice(1, 4)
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

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6">
          {featured ? (
            <article className="rounded-3xl border border-light-gray bg-white overflow-hidden shadow-sm">
              {featured?.image ? (
                <img
                  src={resolveUrl(String(featured.image))}
                  alt={String(featured.alt || featured.title || 'news')}
                  className="w-full"
                  style={{ aspectRatio: '16 / 10', objectFit: 'cover' }}
                />
              ) : null}
              <div className="p-6">
                {(d.showCategory !== false && featured?.category) || (d.showDate !== false && featured?.publishedAt) ? (
                  <div className="flex flex-wrap gap-2 text-xs text-slate mb-3">
                    {d.showCategory !== false && featured?.category ? <span>{String(featured.category)}</span> : null}
                    {d.showDate !== false && featured?.publishedAt ? <span>{String(featured.publishedAt)}</span> : null}
                  </div>
                ) : null}
                <h3 className="text-3xl font-semibold text-night leading-tight">{String(featured?.title || '')}</h3>
                {d.showExcerpt !== false && featured?.excerpt ? (
                  <p className="mt-4 text-base text-slate leading-7">{String(featured.excerpt)}</p>
                ) : null}
                {normalizeLink(featured?.link).href ? (
                  <a
                    href={normalizeLink(featured?.link).href}
                    target={normalizeLink(featured?.link).target}
                    rel={normalizeLink(featured?.link).rel}
                    onClick={(event) => stopNavInEditor(event as any, canInlineEdit)}
                    className="inline-flex items-center mt-5 text-sm font-semibold text-pine"
                  >
                    Читать подробнее
                  </a>
                ) : null}
              </div>
            </article>
          ) : null}

          <div className="space-y-4">
            {rest.map((item: any, index: number) => {
              const link = normalizeLink(item?.link)
              return (
                <article key={item?.id || index} className="rounded-3xl border border-light-gray bg-white p-5 shadow-sm">
                  {(d.showCategory !== false && item?.category) || (d.showDate !== false && item?.publishedAt) ? (
                    <div className="flex flex-wrap gap-2 text-xs text-slate mb-3">
                      {d.showCategory !== false && item?.category ? <span>{String(item.category)}</span> : null}
                      {d.showDate !== false && item?.publishedAt ? <span>{String(item.publishedAt)}</span> : null}
                    </div>
                  ) : null}
                  <h3 className="text-xl font-semibold text-night leading-tight">{String(item?.title || '')}</h3>
                  {d.showExcerpt !== false && item?.excerpt ? <p className="mt-3 text-sm text-slate leading-6">{String(item.excerpt)}</p> : null}
                  {link.href ? (
                    <a
                      href={link.href}
                      target={link.target}
                      rel={link.rel}
                      onClick={(event) => stopNavInEditor(event as any, canInlineEdit)}
                      className="inline-flex items-center mt-4 text-sm font-semibold text-pine"
                    >
                      Открыть материал
                    </a>
                  ) : null}
                </article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
