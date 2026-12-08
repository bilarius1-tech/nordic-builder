import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import NbIcon from '@components/UI/NbIcon'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { normalizeLink, iconParts } from '@/blocks/_shared/advantages/advantagesShared'
import { useAssetUrlResolver } from '@/utils/useAssetUrlResolver'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { partnersTeam01Default, type TeamMember } from './data'
import { useEditorStore } from '@store/editorStore'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''))
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

export function PartnersTeam01Editor(props: BlockRenderProps) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const skin = useBlockSkinAuto(d)
  const resolveUrl = useAssetUrlResolver()

  const forceMobile = (props as any)?.viewMode === 'mobile'
  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })
  const editorMode = typeof (props as any)?.onUpdate === 'function'
  const canInlineEdit = !!(props as any)?.isSelected && editorMode
  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof (props as any)?.onUpdate === 'function') (props as any).onUpdate(patch)
  }

  const selectOverrideElement = (key: string) => (event: any) => {
    if (!(props as any)?.blockId) return
    event?.stopPropagation?.()
    setOverrideElement((props as any).blockId, key)
  }

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 72
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 24
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 72
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 24

  const kicker = String(d.kicker ?? partnersTeam01Default.kicker)
  const title = String(d.title ?? partnersTeam01Default.title)
  const subtitle = String(d.subtitle ?? partnersTeam01Default.subtitle)
  const showKicker = d.showKicker !== false
  const showSubtitle = d.showSubtitle !== false

  const members: TeamMember[] = Array.isArray(d.members) ? d.members : partnersTeam01Default.members
  const showBios = d.showBios !== false

  const avatarRadius = clampNumber(d.avatarRadius, partnersTeam01Default.avatarRadius, 0, 40)
  const cardRadius = clampNumber(d.cardRadius, partnersTeam01Default.cardRadius, 0, 40)
  const cardBg = String(d.cardBg ?? partnersTeam01Default.cardBg)
  const cardBorder = String(d.cardBorder ?? partnersTeam01Default.cardBorder)

  const elements = getElementOverridesMapByView(d?.overrides, (props as any)?.viewMode)
  const kickerOverrides = elements.kicker || {}
  const titleOverrides = elements.title || {}
  const subtitleOverrides = elements.subtitle || {}
  const itemTitleOverrides = elements.itemTitle || {}
  const itemSubtitleOverrides = elements.itemSubtitle || {}
  const itemTextOverrides = elements.itemText || {}

  return (
    <section className="nb-partners-team-01" style={{ background: skin.background, paddingTop, paddingRight, paddingBottom, paddingLeft }}>
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className={forceMobile ? 'mx-auto max-w-2xl' : 'mx-auto max-w-5xl'}>
          {showKicker && kicker ? (
            <EditableText
              miniToolbar
              as="div"
              className="text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(kickerOverrides) }}
              enabled={canInlineEdit}
              value={kicker}
              dataNbOverrideKey="kicker"
              onCommit={(v) => onUpdate({ kicker: v })}
              onClick={selectOverrideElement('kicker')}
            />
          ) : null}

          <EditableText
            miniToolbar
            as="h2"
            className={`${skin.toneTitleClass} nb-h1 mt-3 leading-[1.05]`}
            style={{ ...(skin.titleStyle || {}), ['--nb-font-size' as any]: titleSize, letterSpacing: '-0.02em', ...buildTextOverrideStyle(titleOverrides) }}
            enabled={canInlineEdit}
            value={title}
            dataNbOverrideKey="title"
            onCommit={(v) => onUpdate({ title: v })}
            onClick={selectOverrideElement('title')}
          />

          {showSubtitle && subtitle ? (
            <EditableText
              miniToolbar
              as="div"
              className={`${skin.toneMutedClass} nb-h2 mt-4 max-w-3xl`}
              style={{ ...(skin.mutedStyle || {}), ['--nb-font-size' as any]: subtitleSize, lineHeight: 1.7, ...buildTextOverrideStyle(subtitleOverrides) }}
              enabled={canInlineEdit}
              multiline
              value={subtitle}
              dataNbOverrideKey="subtitle"
              onCommit={(v) => onUpdate({ subtitle: v })}
              onClick={selectOverrideElement('subtitle')}
            />
          ) : null}

          <div className={`mt-10 grid ${forceMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'} gap-5`}>
            {members.slice(0, 12).map((m, idx) => {
              const photo = m?.photo ? resolveUrl(m.photo) : ''
              const name = String(m?.name || '').trim()
              const role = String(m?.role || '').trim()
              const bio = String(m?.bio || '').trim()
              const socials = Array.isArray(m?.socials) ? m.socials : []

              return (
                <div
                  key={idx}
                  className="nb-card border backdrop-blur transition hover:-translate-y-0.5"
                  style={{ borderRadius: cardRadius, background: cardBg, borderColor: cardBorder, boxShadow: '0 12px 32px rgba(2, 6, 23, 0.08)', overflow: 'hidden' }}
                >
                  <div className="p-6">
                    {photo ? (
                      <div className="relative">
                        <img
                          src={photo}
                          alt={name || 'team'}
                          className="w-full"
                          style={{ aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: avatarRadius }}
                          data-nb-media-kind="image"
                          data-nb-media-path={`members.${idx}.photo`}
                        />
                        <div className="pointer-events-none absolute inset-0" style={{ borderRadius: avatarRadius, boxShadow: 'inset 0 0 0 1px rgba(15,23,42,0.06)' }} />
                      </div>
                    ) : (
                      <div className="w-full bg-black/5" style={{ aspectRatio: '1 / 1', borderRadius: avatarRadius }} />
                    )}

                    <div className="mt-5">
                      <EditableText
                        miniToolbar
                        as="div"
                        className={`${skin.toneTitleClass} font-semibold`}
                        style={{ ...(skin.titleStyle || {}), ['--nb-font-size' as any]: '1.1rem', ...buildTextOverrideStyle(itemTitleOverrides) }}
                        enabled={canInlineEdit}
                        value={name || 'Имя Фамилия'}
                        dataNbOverrideKey="itemTitle"
                        onCommit={(v) => {
                          const next = [...members]
                          next[idx] = { ...(m || {}), name: v }
                          onUpdate({ members: next })
                        }}
                        onClick={selectOverrideElement('itemTitle')}
                      />
                      <EditableText
                        miniToolbar
                        as="div"
                        className={`${skin.toneMutedClass} mt-1 text-sm`}
                        style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(itemSubtitleOverrides) }}
                        enabled={canInlineEdit}
                        value={role || 'Должность'}
                        dataNbOverrideKey="itemSubtitle"
                        onCommit={(v) => {
                          const next = [...members]
                          next[idx] = { ...(m || {}), role: v }
                          onUpdate({ members: next })
                        }}
                        onClick={selectOverrideElement('itemSubtitle')}
                      />
                    </div>

                    {showBios ? (
                      <div className="mt-3">
                        <EditableText
                          miniToolbar
                          as="div"
                          className={`${skin.toneMutedClass} text-sm leading-relaxed`}
                          style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(itemTextOverrides) }}
                          enabled={canInlineEdit}
                          multiline
                          value={bio}
                          dataNbOverrideKey="itemText"
                          onCommit={(v) => {
                            const next = [...members]
                            next[idx] = { ...(m || {}), bio: v }
                            onUpdate({ members: next })
                          }}
                          onClick={selectOverrideElement('itemText')}
                        />
                      </div>
                    ) : null}

                    {socials.length ? (
                      <div className="mt-5 flex flex-wrap gap-2">
                        {socials.map((s: any, sIdx: number) => {
                          const link = normalizeLink(s?.link)
                          const icon = iconParts(s?.icon, (skin as any)?.textColor || '#0B1220')
                          if (!link.href) return null
                          return (
                            <a
                              key={sIdx}
                              href={link.href}
                              target={link.target}
                              rel={link.target === '_blank' ? 'noopener noreferrer' : undefined}
                              onClick={(e) => stopNavInEditor(e as any, editorMode)}
                              data-nb-media-kind="icon"
                              data-nb-media-path={`members.${idx}.socials.${sIdx}.icon`}
                              className="h-10 w-10 rounded-full border border-black/10 bg-white/70 grid place-items-center transition hover:opacity-80"
                            >
                              {icon.className ? <NbIcon icon={icon.className} style={{ color: icon.color }} /> : null}
                            </a>
                          )
                        })}
                      </div>
                    ) : null}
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
