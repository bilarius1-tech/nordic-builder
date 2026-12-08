import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'
import { SectionBackgroundMediaLayer } from '@/blocks/_shared/SectionBackgroundMediaLayer'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { getElementOverridesMapByView, resolveElementStyle } from '@/blocks/_shared/elementOverrideStyles'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useEditorStore } from '@store/editorStore'
import clsx from 'clsx'
import NbIcon from '@components/UI/NbIcon'
import { aboutTeamSpread01Default } from './data'

function resolveIconParts(v: unknown, fallbackColor: string): { className: string; color: string } {
  if (typeof v === 'string') {
    const iconRef = v.trim()
    const color = String(fallbackColor || '').trim() || fallbackColor
    return { className: iconRef, color }
  }

  const val = (v || {}) as any
  const icon = String(val?.icon || '').trim()
  const style = String(val?.style || 'fas').trim() || 'fas'
  const color = String(val?.color || fallbackColor || '').trim() || fallbackColor
  return {
    className: icon ? (icon.includes(' ') || icon.includes(':') ? icon : `${style} ${icon}`) : '',
    color,
  }
}

export function AboutTeamSpread01Editor(props: BlockRenderProps) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const viewMode = (props as any)?.viewMode || 'desktop'
  const forceMobile = viewMode === 'mobile'
  const globalDesign = (props as any)?.project?.globalDesign

  const resolveUrl = useAssetUrlResolver()
  const skin = useBlockSkinAuto(d)
  const elements = getElementOverridesMapByView(d?.overrides, viewMode)

  const editorMode = typeof (props as any)?.onUpdate === 'function'
  const canInlineEdit = !!(props as any)?.isSelected && editorMode
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof (props as any)?.onUpdate === 'function') (props as any).onUpdate({ ...d, ...patch })
  }

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string, opts?: { stopPropagation?: boolean }) => (event: any) => {
    const blockId = (props as any)?.blockId
    if (!blockId) return
    if (opts?.stopPropagation !== false) event?.stopPropagation?.()
    setOverrideElement(blockId, key)
  }

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 88
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 24
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 88
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 24

  const cardSurface = computeCardSurfaceStyle(d)

  const titleValue = String(d?.title ?? aboutTeamSpread01Default.title)
  const subtitleValue = String(d?.subtitle ?? aboutTeamSpread01Default.subtitle).trim()
  const bodyValue = String(d?.body ?? aboutTeamSpread01Default.body).trim()

  const showPrimary = d?.showPrimary !== false
  const primaryText = String(d?.primaryText ?? aboutTeamSpread01Default.primaryText ?? '').trim()
  const primaryFromSchema = normalizeLink(d?.primaryLink ?? aboutTeamSpread01Default.primaryLink)
  const primaryFromOverride = normalizeLink((elements as any)?.primaryButton?.link)
  const primaryLink = primaryFromOverride?.href ? primaryFromOverride : primaryFromSchema

  const showCornerNotes = d?.showCornerNotes !== false
  const noteTopRight = String(d?.cornerNoteTopRight ?? aboutTeamSpread01Default.cornerNoteTopRight ?? '').trim()
  const noteBottomLeft = String(d?.cornerNoteBottomLeft ?? aboutTeamSpread01Default.cornerNoteBottomLeft ?? '').trim()

  const socialIconSizePx = typeof d?.socialIconSizePx === 'number' ? d.socialIconSizePx : (aboutTeamSpread01Default as any).socialIconSizePx

  const team = Array.isArray(d?.team) ? d.team : (aboutTeamSpread01Default as any).team
  const teamAltDefault = String(d?.teamAlt ?? (aboutTeamSpread01Default as any)?.teamAlt ?? 'Фото участника команды').trim() || 'Фото участника команды'

  const TitleTag = resolveSeoHeadingTag(d?.titleTag ?? aboutTeamSpread01Default.titleTag ?? 'h2', 'h2') as any

  const mediaSurfaceOverrides = (elements as any)?.mediaSurface || {}
  const mediaFitFromOverride = String(mediaSurfaceOverrides?.mediaFit || '').trim()
  const mediaFit = mediaFitFromOverride === 'contain' || mediaFitFromOverride === 'cover' ? mediaFitFromOverride : 'cover'
  const mediaObjectFit = mediaFit === 'contain' ? 'contain' : 'cover'

  const showSecondary = d?.showSecondary === true
  const secondaryText = String(d?.secondaryText ?? (aboutTeamSpread01Default as any).secondaryText ?? '').trim()
  const secondaryFromSchema = normalizeLink(d?.secondaryLink ?? (aboutTeamSpread01Default as any).secondaryLink)
  const secondaryFromOverride = normalizeLink((elements as any)?.secondaryButton?.link)
  const secondaryLink = secondaryFromOverride?.href ? secondaryFromOverride : secondaryFromSchema

  return (
    <section
      className={forceMobile ? 'nb-about-team-spread-01 nb-force-mobile' : 'nb-about-team-spread-01'}
      data-nb-card-bg={cardSurface.dataNbCardBg}
      style={{
        background: skin.background,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        ...cardSurface.cssVars,
      }}
    >
      <SectionBackgroundMediaLayer data={d} resolveUrl={resolveUrl} />

      <div className="mx-auto" style={{ maxWidth: contentWidth, position: 'relative' }}>
        {!forceMobile && showCornerNotes ? (
          <>
            {noteTopRight ? (
              <div
                className="nb-card border shadow-nordic absolute right-0 top-0"
              >
                <EditableText
                  miniToolbar
                  as="div"
                  className={clsx('whitespace-pre-line', getStyleSlotRoleClassName('caption'))}
                  style={resolveRoleElementStyle(globalDesign, elements, 'itemText', 'text', 'caption', skin.mutedStyle)}
                  enabled={canInlineEdit}
                  value={noteTopRight}
                  dataNbOverrideKey="itemText"
                  multiline
                  onCommit={(v) => onUpdate({ cornerNoteTopRight: v })}
                  onClick={selectOverrideElement('itemText')}
                />
              </div>
            ) : null}

            {noteBottomLeft ? (
              <div
                className="nb-card border shadow-nordic absolute left-0 bottom-0"
              >
                <EditableText
                  miniToolbar
                  as="div"
                  className={clsx('whitespace-pre-line', getStyleSlotRoleClassName('caption'))}
                  style={resolveRoleElementStyle(globalDesign, elements, 'itemText', 'text', 'caption', skin.mutedStyle)}
                  enabled={canInlineEdit}
                  value={noteBottomLeft}
                  dataNbOverrideKey="itemText"
                  multiline
                  onCommit={(v) => onUpdate({ cornerNoteBottomLeft: v })}
                  onClick={selectOverrideElement('itemText')}
                />
              </div>
            ) : null}
          </>
        ) : null}

        <div className={forceMobile ? 'flex flex-col gap-10' : 'grid grid-cols-12 gap-12 items-start'} style={{ position: 'relative', zIndex: 1 }}>
          <div className={forceMobile ? '' : 'col-span-5'}>
            <div style={forceMobile ? undefined : ({ position: 'sticky', top: 24 } as any)}>
              <div
                className="nb-surface border shadow-nordic p-7 sm:p-9"
                data-nb-override-key="panel"
                style={resolveElementStyle(elements, 'panel', 'surface') as any}
                onClick={selectOverrideElement('panel')}
              >
                <EditableText
                  miniToolbar
                  as={TitleTag}
                  className={clsx(getStyleSlotRoleClassName('heading'), 'leading-[1.05]')}
                  style={resolveRoleElementStyle(globalDesign, elements, 'title', 'text', 'heading', skin.titleStyle)}
                  enabled={canInlineEdit}
                  value={titleValue}
                  richText
                  dataNbOverrideKey="title"
                  onCommit={(v) => onUpdate({ title: v })}
                  onClick={selectOverrideElement('title')}
                />

                {subtitleValue ? (
                  <EditableText
                    miniToolbar
                    as="div"
                    className={clsx(getStyleSlotRoleClassName('subheading'), 'mt-5')}
                    style={resolveRoleElementStyle(globalDesign, elements, 'subtitle', 'text', 'subheading', skin.mutedStyle)}
                    enabled={canInlineEdit}
                    value={subtitleValue}
                    multiline
                    dataNbOverrideKey="subtitle"
                    onCommit={(v) => onUpdate({ subtitle: v })}
                    onClick={selectOverrideElement('subtitle')}
                  />
                ) : null}

                {bodyValue ? (
                  <EditableText
                    miniToolbar
                    as="div"
                    className={clsx(getStyleSlotRoleClassName('body'), 'mt-4')}
                    style={resolveRoleElementStyle(globalDesign, elements, 'body', 'text', 'body', skin.mutedStyle)}
                    enabled={canInlineEdit}
                    value={bodyValue}
                    multiline
                    dataNbOverrideKey="body"
                    onCommit={(v) => onUpdate({ body: v })}
                    onClick={selectOverrideElement('body')}
                  />
                ) : null}

                {showPrimary && primaryText ? (
                  <div className="mt-8">
                    <a
                      href={primaryLink.href || '#'}
                      target={primaryLink.target || '_self'}
                      rel={primaryLink.rel || undefined}
                      onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
                      className={clsx('global-button nb-cta inline-flex items-center', getStyleSlotRoleClassName('buttonPrimary'))}
                      data-nb-override-key="primaryButton"
                      style={resolveRoleElementStyle(globalDesign, elements, 'primaryButton', 'button', 'buttonPrimary', undefined, { borderFromBg: true })}
                    >
                      <EditableText
                        miniToolbar
                        as="span"
                        enabled={canInlineEdit}
                        value={primaryText}
                        dataNbOverrideKey="primaryButton"
                        onCommit={(v) => onUpdate({ primaryText: v })}
                        onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
                      />
                    </a>
                  </div>
                ) : null}

                {showSecondary && secondaryText ? (
                  <div className={showPrimary && primaryText ? 'mt-3' : 'mt-8'}>
                    <a
                      href={secondaryLink.href || '#'}
                      target={secondaryLink.target || '_self'}
                      rel={secondaryLink.rel || undefined}
                      onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
                      className={clsx('global-button global-button--secondary nb-cta inline-flex items-center', getStyleSlotRoleClassName('buttonSecondary'))}
                      data-nb-override-key="secondaryButton"
                      style={resolveRoleElementStyle(globalDesign, elements, 'secondaryButton', 'button', 'buttonSecondary', undefined, { borderFromBg: true })}
                    >
                      <EditableText
                        miniToolbar
                        as="span"
                        enabled={canInlineEdit}
                        value={secondaryText}
                        dataNbOverrideKey="secondaryButton"
                        onCommit={(v) => onUpdate({ secondaryText: v })}
                        onClick={(e) => stopNavInEditor(e as any, canInlineEdit)}
                      />
                    </a>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className={forceMobile ? '' : 'col-span-7'}>
            <div className={forceMobile ? 'grid grid-cols-1 gap-6' : 'grid grid-cols-1 sm:grid-cols-2 gap-6'}>
              {(team || []).slice(0, 12).map((m: any, idx: number) => {
                const photoRaw = String(m?.photoSrc || '').trim() || String((aboutTeamSpread01Default as any)?.team?.[0]?.photoSrc || '').trim()
                const photo = photoRaw ? resolveUrl(photoRaw) : ''
                const photoAlt = String(m?.photoAlt || '').trim() || teamAltDefault
                const name = String(m?.name || '').trim() || 'Имя Фамилия'
                const role = String(m?.role || '').trim()
                const socials = Array.isArray(m?.socials) ? m.socials : []

                return (
                  <div
                    key={String(m?.id || idx)}
                    className="nb-card border shadow-nordic"
                    data-nb-override-key="itemSurface"
                    style={resolveElementStyle(elements, 'itemSurface', 'surface') as any}
                    onClick={selectOverrideElement('itemSurface')}
                  >
                    <div className="flex flex-col gap-5">
                      <div
                        className="nb-media"
                        data-nb-media-kind="image"
                        data-nb-media-path={`team.${idx}.photoSrc`}
                        data-nb-override-key="mediaSurface"
                        style={resolveElementStyle(elements, 'mediaSurface', 'surface') as any}
                        onClick={selectOverrideElement('mediaSurface')}
                      >
                        {photo ? (
                          <img
                            src={photo}
                            alt={photoAlt}
                            style={{ width: '100%', height: 'auto', aspectRatio: '4 / 3', objectFit: mediaObjectFit }}
                          />
                        ) : (
                          <div style={{ width: '100%', aspectRatio: '4 / 3' }} />
                        )}
                      </div>

                      <div>
                        <EditableText
                          miniToolbar
                          as="div"
                          className={clsx(getStyleSlotRoleClassName('subheading'), 'nb-strong')}
                          style={resolveRoleElementStyle(globalDesign, elements, 'itemTitle', 'text', 'subheading', skin.titleStyle)}
                          enabled={canInlineEdit}
                          value={name}
                          dataNbOverrideKey="itemTitle"
                          onCommit={(v) => {
                            const next = [...(team || [])]
                            next[idx] = { ...(m || {}), name: v }
                            onUpdate({ team: next })
                          }}
                          onClick={selectOverrideElement('itemTitle')}
                        />

                        {role ? (
                          <EditableText
                            miniToolbar
                            as="div"
                            className={clsx(getStyleSlotRoleClassName('caption'), 'mt-1')}
                            style={resolveRoleElementStyle(globalDesign, elements, 'itemMeta', 'text', 'caption', skin.mutedStyle)}
                            enabled={canInlineEdit}
                            value={role}
                            dataNbOverrideKey="itemMeta"
                            onCommit={(v) => {
                              const next = [...(team || [])]
                              next[idx] = { ...(m || {}), role: v }
                              onUpdate({ team: next })
                            }}
                            onClick={selectOverrideElement('itemMeta')}
                          />
                        ) : null}
                      </div>

                      {socials.length ? (
                        <div className="flex flex-wrap gap-3">
                          {socials.slice(0, 6).map((s: any, sIdx: number) => {
                            const link = normalizeLink(s?.link)
                            const icon = resolveIconParts(s?.icon, String((skin as any)?.textColor || ''))
                            const iconSizePx =
                              typeof s?.icon === 'object' && s?.icon && typeof (s.icon as any)?.size === 'number'
                                ? Number((s.icon as any).size)
                                : socialIconSizePx
                            const label = String(s?.label || 'Ссылка')
                            if (!link?.href) return null

                            return (
                              <a
                                key={String(s?.id || sIdx)}
                                href={link.href}
                                target={link.target || '_self'}
                                rel={link.rel || undefined}
                                aria-label={label}
                                onClick={(e) => {
                                  stopNavInEditor(e as any, canInlineEdit)
                                }}
                                className="nb-surface"
                                style={{ width: 44, height: 44, display: 'grid', placeItems: 'center', borderRadius: '9999px' } as any}
                                onMouseDown={(e) => e.stopPropagation()}
                                onPointerDown={(e) => e.stopPropagation()}
                              >
                                <span
                                  data-nb-media-kind="icon"
                                  data-nb-media-path={`team.${idx}.socials.${sIdx}.icon`}
                                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                >
                                  <NbIcon icon={icon.className} style={{ fontSize: `${iconSizePx || 18}px`, color: icon.color }} />
                                </span>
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
      </div>
    </section>
  )
}
