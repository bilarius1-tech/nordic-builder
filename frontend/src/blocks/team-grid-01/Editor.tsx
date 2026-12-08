import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { BindingStateNotice } from '@/blocks/_shared/BindingStateNotice'
import { normalizeLink } from '@/utils/linkContract'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'

export function TeamGrid01Editor(props: BlockRenderProps) {
  const { data, layout, bindingState } = props
  const d: any = data || {}
  const l: any = layout || {}
  const skin = useBlockSkinAuto(d)
  const resolveUrl = useAssetUrlResolver()
  const canInlineEdit = !!props.isSelected && typeof props.onUpdate === 'function'
  const team = Array.isArray(d.team) ? d.team : []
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
          {team.slice(0, 12).map((member: any, index: number) => {
            const link = normalizeLink(member?.profileLink)
            return (
              <article key={member?.id || index} className="rounded-3xl border border-light-gray bg-white p-5 shadow-sm">
                {member?.photoSrc ? (
                  <img
                    src={resolveUrl(String(member.photoSrc))}
                    alt={String(member.photoAlt || member.name || 'team')}
                    className="w-full rounded-2xl"
                    style={{ aspectRatio: '1 / 1', objectFit: 'cover' }}
                  />
                ) : null}

                <h3 className="mt-4 text-xl font-semibold text-night">{String(member?.name || '')}</h3>
                {member?.role ? <div className="mt-1 text-sm text-slate">{String(member.role)}</div> : null}
                {d.showBios !== false && member?.bio ? <p className="mt-3 text-sm leading-6 text-slate">{String(member.bio)}</p> : null}

                {link.href ? (
                  <a
                    href={link.href}
                    target={link.target}
                    rel={link.rel}
                    onClick={(event) => stopNavInEditor(event as any, canInlineEdit)}
                    className="inline-flex items-center mt-4 text-sm font-semibold text-pine"
                  >
                    Открыть профиль
                  </a>
                ) : null}
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
