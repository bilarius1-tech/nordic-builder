import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { SectionBackgroundMediaLayer } from '@/blocks/_shared/SectionBackgroundMediaLayer'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { getElementOverridesMapByView, resolveElementStyle } from '@/blocks/_shared/elementOverrideStyles'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import clsx from 'clsx'
import { heroCentered02Default } from './data'

export function HeroCentered02Editor(props: BlockRenderProps) {
  const { data, layout, onUpdate, viewMode = 'desktop', project } = props
  const d = { ...heroCentered02Default, ...(data || {}) } as any
  const l = (layout || {}) as any
  const globalDesign = project?.globalDesign

  const isEditorMode = typeof onUpdate === 'function'
  const elements = getElementOverridesMapByView(d.overrides, viewMode)

  const skin = useBlockSkinAuto(d)

  const showBadge = d.showBadge !== false && String(d.badgeText || '').trim()
  const kicker = String(d.kicker || '').trim()
  const title = String(d.title || '').trim()
  const subtitle = String(d.subtitle || '').trim()
  const body = String(d.body || '').trim()

  const primaryLink = normalizeLink(elements['primaryButton']?.link || d.primaryLink)
  const secondaryLink = normalizeLink(elements['secondaryButton']?.link || d.secondaryLink)

  const showPrimary = String(d.primaryText || '').trim()
  const showSecondary = String(d.secondaryText || '').trim()

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'

  const pickCssLength = (value: any, fallback: number) => {
    if (typeof value === 'number') return value
    if (typeof value === 'string') return value.trim() || fallback
    return fallback
  }

  const paddingTop = pickCssLength(l.paddingTop, 80)
  const paddingRight = pickCssLength(l.paddingRight, 24)
  const paddingBottom = pickCssLength(l.paddingBottom, 80)
  const paddingLeft = pickCssLength(l.paddingLeft, 24)

  const HeadingTag = resolveSeoHeadingTag(d.titleTag, 'h1')

  return (
    <section
      className={clsx(
        'nb-hero-centered-02 relative w-full overflow-hidden',
        skin.toneTitleClass,
      )}
      style={{
        background: skin.background,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
      }}
    >
      <SectionBackgroundMediaLayer data={d} />

      <div className="relative z-10">
        <div
          className="mx-auto w-full flex flex-col items-center text-center"
          style={{ maxWidth: contentWidth }}
        >
          {kicker ? (
            <EditableText
              enabled={isEditorMode}
              value={kicker}
              miniToolbar
              className={clsx(getStyleSlotRoleClassName('caption'), 'uppercase tracking-widest')}
              style={resolveRoleElementStyle(globalDesign, elements, 'kicker', 'text', 'caption')}
              dataNbOverrideKey="kicker"
              onCommit={(v) => onUpdate?.({ kicker: v })}
            />
          ) : null}

          {showBadge ? (
            <div
              className={clsx('inline-flex items-center px-4 py-2 text-xs uppercase border', 'tracking-[0.2em]', kicker ? 'mt-4' : '')}
              style={resolveElementStyle(elements, 'badgeSurface', 'surface', {
                borderRadius: '999px',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border)',
                background: 'var(--color-surface)',
              } as any)}
              data-nb-override-key="badgeSurface"
            >
              <EditableText
                enabled={isEditorMode}
                value={String(d.badgeText || '')}
                miniToolbar
                as="span"
                className={getStyleSlotRoleClassName('caption')}
                style={resolveRoleElementStyle(globalDesign, elements, 'badgeText', 'text', 'caption')}
                dataNbOverrideKey="badgeText"
                onCommit={(v) => onUpdate?.({ badgeText: v })}
              />
            </div>
          ) : null}

          <EditableText
            as={HeadingTag}
            enabled={isEditorMode}
            value={title}
            richText
            miniToolbar
            className={clsx(getStyleSlotRoleClassName('h1'), 'mt-6 w-full')}
            style={resolveRoleElementStyle(globalDesign, elements, 'title', 'text', 'h1')}
            dataNbOverrideKey="title"
            onCommit={(v) => onUpdate?.({ title: v })}
          />

          {subtitle ? (
            <EditableText
              enabled={isEditorMode}
              value={subtitle}
              multiline
              miniToolbar
              className={clsx(getStyleSlotRoleClassName('h2'), 'mt-4')}
              style={resolveRoleElementStyle(globalDesign, elements, 'subtitle', 'text', 'h2')}
              dataNbOverrideKey="subtitle"
              onCommit={(v) => onUpdate?.({ subtitle: v })}
            />
          ) : null}

          {body ? (
            <EditableText
              enabled={isEditorMode}
              value={body}
              multiline
              miniToolbar
              className={clsx(getStyleSlotRoleClassName('body'), 'mt-4')}
              style={resolveRoleElementStyle(globalDesign, elements, 'body', 'text', 'body')}
              dataNbOverrideKey="body"
              onCommit={(v) => onUpdate?.({ body: v })}
            />
          ) : null}

          {showPrimary || showSecondary ? (
            <div
              className={clsx(
                'mt-8 flex items-center justify-center gap-4',
                viewMode === 'mobile' ? 'flex-col w-full' : 'flex-row flex-wrap',
              )}
            >
              {showPrimary ? (
                <a
                  href={primaryLink.href || '#'}
                  target={primaryLink.target || '_self'}
                  rel={primaryLink.rel}
                  onClick={(e) => stopNavInEditor(e as any, isEditorMode)}
                  className={clsx('global-button nb-cta', getStyleSlotRoleClassName('buttonPrimary'))}
                  style={resolveRoleElementStyle(globalDesign, elements, 'primaryButton', 'button', 'buttonPrimary')}
                  data-nb-override-key="primaryButton"
                >
                  {String(d.primaryText || '')}
                </a>
              ) : null}

              {showSecondary ? (
                <a
                  href={secondaryLink.href || '#'}
                  target={secondaryLink.target || '_self'}
                  rel={secondaryLink.rel}
                  onClick={(e) => stopNavInEditor(e as any, isEditorMode)}
                  className={clsx('global-button global-button--secondary nb-cta', getStyleSlotRoleClassName('buttonSecondary'))}
                  style={resolveRoleElementStyle(globalDesign, elements, 'secondaryButton', 'button', 'buttonSecondary')}
                  data-nb-override-key="secondaryButton"
                >
                  {String(d.secondaryText || '')}
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
