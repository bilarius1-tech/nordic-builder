import type { BlockRenderProps } from '@/types'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { EditableText } from '@/components/EditableText/EditableText'
import { normalizeLink } from '@/utils/linkContract'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { resolveImageAlt } from '@/utils/resolveImageAlt'
import { useEditorStore } from '@store/editorStore'
import { buildButtonOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'
import { testimonialsMagazine01Default, type TestimonialCardItem } from './data'
import NbIcon from '@components/UI/NbIcon'

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''))
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function getColumnsClass(columns: number, forceMobile: boolean): string {
  if (forceMobile || columns <= 1) return 'grid-cols-1'
  if (columns === 2) return 'grid-cols-1 sm:grid-cols-2'
  if (columns === 3) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
  return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
}

function getAvatarRadius(shape: string): string {
  if (shape === 'square') return '0px'
  if (shape === 'rounded') return '12px'
  return '9999px'
}

function renderStars(rating: number, maxStars: number, color: string) {
  const rounded = Math.round(rating)
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: maxStars }).map((_, idx) => (
        <NbIcon key={idx} icon={idx < rounded ? 'fas fa-star' : 'far fa-star'} size={14} style={{ color }} />
      ))}
    </div>
  )
}

export function TestimonialsMagazine01Editor(props: BlockRenderProps) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}
  const resolveUrl = useAssetUrlResolver()
  const forceMobile = (props as any)?.viewMode === 'mobile'
  const editorMode = typeof (props as any)?.onUpdate === 'function'
  const canInlineEdit = !!(props as any)?.isSelected && typeof (props as any)?.onUpdate === 'function'
  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    if (!(props as any)?.blockId) return
    if (editorMode && event?.target?.closest?.('a')) stopNavInEditor(event, true)
    event?.stopPropagation?.()
    setOverrideElement((props as any).blockId, key)
  }
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof (props as any)?.onUpdate === 'function') (props as any).onUpdate(patch)
  }

  const skin = useBlockSkinAuto(d)
  const elements = getElementOverridesMapByView(d?.overrides, (props as any)?.viewMode)
  const titleOverrides = elements.title || {}
  const subtitleOverrides = elements.subtitle || {}
  const itemNameOverrides = elements.itemName || {}
  const itemMetaOverrides = elements.itemMeta || {}
  const itemTextOverrides = elements.itemText || {}
  const itemTagOverrides = elements.itemTag || {}
  const verifiedBadgeOverrides = elements.verifiedBadge || {}
  const ratingScoreOverrides = elements.ratingScore || {}
  const itemLinkOverrides = elements.itemLink || {}
  const ctaButtonOverrides = elements.ctaButton || {}
  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 72
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 24
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 72
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 24

  const title = String(d.title ?? testimonialsMagazine01Default.title)
  const subtitle = String(d.subtitle ?? testimonialsMagazine01Default.subtitle)
  const showTitle = d.showTitle !== false

  const columns = clampNumber(d.columns, testimonialsMagazine01Default.columns, 1, 4)
  const gap = clampNumber(d.gap, testimonialsMagazine01Default.gap, 8, 48)
  const cardPadding = clampNumber(d.cardPadding, testimonialsMagazine01Default.cardPadding, 10, 36)

  const showRating = d.showRating !== false
  const maxStars = clampNumber(d.maxStars, testimonialsMagazine01Default.maxStars, 3, 10)
  const showStars = d.showStars !== false
  const showScore = d.showScore !== false
  const scoreSuffix = String(d.scoreSuffix ?? testimonialsMagazine01Default.scoreSuffix)
  const starColor = String(d.starColor || testimonialsMagazine01Default.starColor)

  const showAvatar = d.showAvatar !== false
  const avatarSize = clampNumber(d.avatarSize, testimonialsMagazine01Default.avatarSize, 28, 96)
  const avatarRadius = getAvatarRadius(String(d.avatarShape || testimonialsMagazine01Default.avatarShape))

  const showCompany = d.showCompany !== false
  const showRole = d.showRole !== false
  const showDate = d.showDate === true
  const showVerified = d.showVerified !== false
  const verifiedLabel = String(d.verifiedLabel ?? testimonialsMagazine01Default.verifiedLabel)

  const showButton = d.showButton === true
  const buttonText = String(d.buttonText ?? testimonialsMagazine01Default.buttonText)
  const buttonLink = normalizeLink(d.buttonLink ?? testimonialsMagazine01Default.buttonLink)

  const testimonials: TestimonialCardItem[] = Array.isArray(d.testimonials) ? d.testimonials : testimonialsMagazine01Default.testimonials

  const cardSurface = computeCardSurfaceStyle(d)

  return (
    <section
      data-nb-card-bg={cardSurface.dataNbCardBg}
      style={{ background: skin.background, paddingTop, paddingRight, paddingBottom, paddingLeft, ...cardSurface.cssVars }}
    >
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        {showTitle ? (
          <div className="max-w-3xl">
            <EditableText
              miniToolbar
              as="div"
              className={`${skin.toneTitleClass} nb-h1`}
              style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(titleOverrides), ['--nb-font-size' as any]: titleSize }}
              enabled={canInlineEdit}
              dataNbOverrideKey="title"
              value={title}
              onCommit={(nextValue) => onUpdate({ title: nextValue })}
              onClick={selectOverrideElement('title')}
            />
            {subtitle ? (
              <EditableText
                miniToolbar
                as="div"
                className={`${skin.toneMutedClass} nb-h2 mt-2`}
                style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(subtitleOverrides), ['--nb-font-size' as any]: subtitleSize }}
                enabled={canInlineEdit}
                multiline
                dataNbOverrideKey="subtitle"
                value={subtitle}
                onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
                onClick={selectOverrideElement('subtitle')}
              />
            ) : null}
          </div>
        ) : null}

        <div className={`mt-7 grid ${getColumnsClass(columns, forceMobile)}`} style={{ gap }}>
          {testimonials.map((item, idx) => {
            const rating = clampNumber(item?.rating, 0, 0, maxStars)
            const avatarUrl = item?.avatar ? resolveUrl(item.avatar) : ''
            const link = normalizeLink(item?.link)
            const isHighlight = item?.highlight === true
            const cardShadowClass = isHighlight ? 'shadow-nordic-lg' : 'shadow-nordic'

            return (
              <div
                key={idx}
                className={`nb-surface nb-card border ${cardShadowClass}`}
                style={{ padding: cardPadding }}
              >
                <div className="flex items-start gap-3">
                  {showAvatar ? (
                    <div style={{ width: avatarSize, height: avatarSize, borderRadius: avatarRadius }} className="overflow-hidden bg-light-gray border border-black/5 shrink-0">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={resolveImageAlt(item, 'avatar') || item?.avatarAlt || 'Аватар'}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          data-nb-media-kind="image"
                          data-nb-media-path={`testimonials.${idx}.avatar`}
                        />
                      ) : null}
                    </div>
                  ) : null}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item?.name ? (
                        <div
                          className={`${skin.toneTitleClass} font-medium`}
                          style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(itemNameOverrides) }}
                          data-nb-override-key="itemName"
                          onClick={selectOverrideElement('itemName')}
                        >
                          {item.name}
                        </div>
                      ) : null}
                      {showVerified && item?.verified ? (
                        <span
                          className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700"
                          style={buildTextOverrideStyle(verifiedBadgeOverrides)}
                          data-nb-override-key="verifiedBadge"
                          onClick={selectOverrideElement('verifiedBadge')}
                        >
                          {verifiedLabel}
                        </span>
                      ) : null}
                      {item?.badge ? (
                        <span
                          className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700"
                          style={buildTextOverrideStyle(itemTagOverrides)}
                          data-nb-override-key="itemTag"
                          onClick={selectOverrideElement('itemTag')}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </div>

                    {(showRole && item?.role) || (showCompany && item?.company) || (showDate && item?.date) ? (
                      <div
                        className={`${skin.toneMutedClass} text-sm mt-1`}
                        style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(itemMetaOverrides) }}
                        data-nb-override-key="itemMeta"
                        onClick={selectOverrideElement('itemMeta')}
                      >
                        {[showRole ? item?.role : '', showCompany ? item?.company : '', showDate ? item?.date : '']
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    ) : null}
                  </div>
                </div>

                {showRating ? (
                  <div className="mt-4 flex items-center gap-2">
                    {showStars ? renderStars(rating, maxStars, starColor) : null}
                    {showScore ? (
                      <div
                        className={`${skin.toneMutedClass} text-sm`}
                        style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(ratingScoreOverrides) }}
                        data-nb-override-key="ratingScore"
                        onClick={selectOverrideElement('ratingScore')}
                      >
                        {rating.toFixed(1)}{scoreSuffix}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {item?.text ? (
                  <div
                    className={`${skin.toneMutedClass} mt-4 text-sm leading-relaxed`}
                    style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(itemTextOverrides) }}
                    data-nb-override-key="itemText"
                    onClick={selectOverrideElement('itemText')}
                  >
                    {item.text}
                  </div>
                ) : null}

                {link?.href ? (
                  <a
                    href={link.href}
                    target={link.target}
                    rel={link.rel}
                    className={`mt-4 inline-flex items-center text-sm ${skin.toneTitleClass} ${isHighlight ? 'font-semibold' : 'font-medium'}`}
                    style={buildTextOverrideStyle(itemLinkOverrides)}
                    data-nb-override-key="itemLink"
                    onClick={(e) => {
                      selectOverrideElement('itemLink')(e)
                      stopNavInEditor(e, canInlineEdit)
                    }}
                  >
                    Подробнее →
                  </a>
                ) : null}
              </div>
            )
          })}
        </div>

        {showButton && buttonLink?.href ? (
          <div className="mt-8">
            <a
              href={buttonLink.href}
              target={buttonLink.target}
              rel={buttonLink.rel}
              className="global-button inline-flex items-center justify-center"
              style={buildButtonOverrideStyle(ctaButtonOverrides)}
              data-nb-override-key="ctaButton"
              onClick={(e) => {
                selectOverrideElement('ctaButton')(e)
                stopNavInEditor(e, canInlineEdit)
              }}
            >
              <EditableText
                miniToolbar
                as="span"
                enabled={canInlineEdit}
                value={buttonText}
                dataNbOverrideKey="ctaButton"
                onClick={(e) => {
                  selectOverrideElement('ctaButton')(e)
                  stopNavInEditor(e, canInlineEdit)
                }}
                onCommit={(v) => onUpdate({ buttonText: v })}
              />
            </a>
          </div>
        ) : null}
      </div>
    </section>
  )
}
