import { useMemo } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import NbIcon from '@components/UI/NbIcon'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { useRevealOnScroll } from '@/blocks/_shared/useRevealOnScroll'
import { resolveImageAlt } from '@/utils/resolveImageAlt'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useEditorStore } from '@store/editorStore'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'

type LinkValue = {
  kind: 'none' | 'external' | 'internal' | 'scroll' | 'phone' | 'email' | 'custom'
  href?: string
  target?: '_self' | '_blank'
}

type IconValue = {
  icon?: string
  style?: string
  color?: string
}

function normalizeLink(link: unknown): { href?: string; target?: '_self' | '_blank' } {
  if (!link) return {}
  if (typeof link === 'string') {
    const raw = link.trim()
    if (!raw) return {}
    const target: '_self' | '_blank' = raw.startsWith('http') ? '_blank' : '_self'
    return { href: raw, target }
  }
  const v = link as LinkValue
  if (!v.href || v.kind === 'none') return {}
  return { href: v.href, target: v.target }
}

function iconParts(v: unknown, fallbackColor: string): { className: string; color: string } {
  if (typeof v === 'string') {
    const iconRef = v.trim()
    const color = (fallbackColor || '#2C5F2D').trim()
    return {
      className: iconRef,
      color,
    }
  }
  const val = v as IconValue
  const icon = (val?.icon || '').trim()
  const style = (val?.style || 'fas').trim()
  const color = (val?.color || fallbackColor || '#2C5F2D').trim()
  return {
    className: icon ? (icon.includes(' ') || icon.includes(':') ? icon : `${style} ${icon}`) : '',
    color,
  }
}

function clampDelayMs(index: number): number {
  return Math.max(0, Math.min(900, index * 90))
}

export function StepsMagazineEditorBase(props: BlockRenderProps & { forcedVariant?: string }) {
  const { data } = props
  const d: any = data || {}

  const resolveUrl = useAssetUrlResolver()

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    const blockId = (props as any)?.blockId
    if (!blockId) return
    event?.stopPropagation?.()
    setOverrideElement(blockId, key)
  }

  const canInlineEdit = !!props?.isSelected && typeof (props as any)?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof (props as any)?.onUpdate === 'function') (props as any).onUpdate(patch)
  }

  // В редакторе Tailwind-брайкпоинты завязаны на viewport, а не на ширину холста.
  // Поэтому в режиме Mobile принудительно включаем мобильную раскладку.
  const forceMobile = (props as any)?.viewMode === 'mobile'

  const layout = (props as any)?.layout || {}
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 90
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 90
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const items: any[] = Array.isArray(d.items) ? d.items : []
  const showNumbers = d.showNumbers !== false

  const skin = useBlockSkinAuto(d)

  const elements = getElementOverridesMapByView(d?.overrides, (props as any)?.viewMode)
  const kickerOverrides = elements.kicker || {}
  const titleOverrides = elements.title || {}
  const subtitleOverrides = elements.subtitle || {}
  const itemMetaOverrides = elements.itemMeta || {}
  const itemTitleOverrides = elements.itemTitle || {}
  const itemTextOverrides = elements.itemText || {}
  const itemButtonOverrides = elements.itemButton || {}

  const variant = String(props.forcedVariant || d.layoutStyle || '01')

  const enableReveal = d.enableReveal !== false
  const revealStagger = d.revealStagger !== false
  const { ref, isVisible } = useRevealOnScroll({ enabled: enableReveal, once: true })
  const visible = !enableReveal || isVisible || canInlineEdit

  const TitleTag = resolveSeoHeadingTag(d.titleTag, 'h2') as keyof JSX.IntrinsicElements

  const sectionStyle: React.CSSProperties = {
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
    background: skin.background,
  }

  const header = (
    <div className={variant === '02' || variant === '05' ? '' : 'max-w-3xl'}>
      {d.kicker ? (
        <EditableText
          as="div"
          className={`${skin.toneMutedClass} text-xs tracking-[0.22em] uppercase`}
          style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(kickerOverrides) }}
          enabled={canInlineEdit}
          miniToolbar
          dataNbOverrideKey="kicker"
          value={d.kicker}
          onCommit={(nextValue) => onUpdate({ kicker: nextValue })}
          onClick={selectOverrideElement('kicker')}
        />
      ) : null}

      <EditableText
        as={TitleTag as any}
        className={`${skin.toneTitleClass} nb-h1 mt-3 leading-[1.05]`}
        style={{
          ...(skin.titleStyle || {}),
          ...buildTextOverrideStyle(titleOverrides),
          ['--nb-font-size' as any]: 'clamp(1.8rem, 2.6vw, 2.6rem)',
          letterSpacing: '-0.02em',
        }}
        enabled={canInlineEdit}
        miniToolbar
        dataNbOverrideKey="title"
        value={d.title}
        onCommit={(nextValue) => onUpdate({ title: nextValue })}
        onClick={selectOverrideElement('title')}
      />

      {d.subtitle ? (
        <EditableText
          as="p"
          className={`${skin.toneMutedClass} nb-h2 mt-4 leading-relaxed`}
          style={{
            ...(skin.mutedStyle || {}),
            ...buildTextOverrideStyle(subtitleOverrides),
            ['--nb-font-size' as any]: 'clamp(1rem, 1.25vw, 1.125rem)',
          }}
          enabled={canInlineEdit}
          miniToolbar
          dataNbOverrideKey="subtitle"
          value={d.subtitle}
          onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
          onClick={selectOverrideElement('subtitle')}
        />
      ) : null}

      <div className="mt-6">
        <div className="h-px w-24" style={{ backgroundColor: accent, opacity: 0.9 }} />
      </div>
    </div>
  )

  const cardBase = 'nb-surface border shadow-nordic'

  const cardMutedClass = skin.tone === 'light' ? 'text-white/80' : 'text-slate'

  const revealWrapClass = visible
    ? 'opacity-100 translate-y-0'
    : 'opacity-0 translate-y-6'

  const revealTransitionClass = enableReveal
    ? 'transition-all duration-700 ease-out motion-reduce:transition-none motion-reduce:transform-none'
    : ''

  const rawHeroImage = String(d.heroImage || '').trim()
  const heroImage = rawHeroImage ? resolveUrl(rawHeroImage) : ''
  const heroPos = String(d.heroImagePosition || 'right')
  const heroRounded = d.heroRounded !== false
  const heroWrapClass = heroRounded ? 'nb-media' : ''

  const showTopMedia = d.showTopMedia === true
  const mediaLayout = String(d.mediaLayout || 'strip')
  const mediaRounded = d.mediaRounded !== false
  const rawM1 = String(d.media1 || '').trim()
  const rawM2 = String(d.media2 || '').trim()
  const rawM3 = String(d.media3 || '').trim()
  const m1 = rawM1 ? resolveUrl(rawM1) : ''
  const m2 = rawM2 ? resolveUrl(rawM2) : ''
  const m3 = rawM3 ? resolveUrl(rawM3) : ''

  const mediaItemClass = `bg-light-gray shadow-nordic overflow-hidden ${mediaRounded ? 'nb-media' : ''}`

  const mobileMediaStrip = forceMobile ? (
    <div className="-mx-1 px-1 flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2">
      {([
        { key: 'media1', src: m1 },
        { key: 'media2', src: m2 },
        { key: 'media3', src: m3 },
      ] as const)
        .filter((x) => !!x.src)
        .map(({ key, src }, idx) => (
        <div key={idx} className={`w-56 shrink-0 aspect-[4/3] ${mediaItemClass} snap-start`}>
          <img
            src={src}
            alt={resolveImageAlt(d, key)}
            className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-[1.04]"
            loading="lazy"
            data-nb-media-kind="image"
            data-nb-media-path={key}
          />
        </div>
      ))}
    </div>
  ) : null

  const topMedia = !showTopMedia
    ? null
    : forceMobile
      ? mobileMediaStrip
    : mediaLayout === 'grid'
      ? (
          <div className="grid grid-cols-2 gap-4">
            <div className={`aspect-[4/3] ${mediaItemClass}`}>
              {m1 ? (
                <img
                  src={m1}
                  alt={resolveImageAlt(d, 'media1')}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  loading="lazy"
                  data-nb-media-kind="image"
                  data-nb-media-path="media1"
                />
              ) : null}
            </div>
            <div className={`aspect-[4/3] ${mediaItemClass}`}>
              {m2 ? (
                <img
                  src={m2}
                  alt={resolveImageAlt(d, 'media2')}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  loading="lazy"
                  data-nb-media-kind="image"
                  data-nb-media-path="media2"
                />
              ) : null}
            </div>
            <div className={`col-span-2 aspect-video ${mediaItemClass}`}>
              {m3 ? (
                <img
                  src={m3}
                  alt={resolveImageAlt(d, 'media3')}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  loading="lazy"
                  data-nb-media-kind="image"
                  data-nb-media-path="media3"
                />
              ) : null}
            </div>
          </div>
        )
      : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className={`aspect-[4/3] ${mediaItemClass}`}>
              {m1 ? (
                <img
                  src={m1}
                  alt={resolveImageAlt(d, 'media1')}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  loading="lazy"
                  data-nb-media-kind="image"
                  data-nb-media-path="media1"
                />
              ) : null}
            </div>
            <div className={`aspect-[4/3] ${mediaItemClass}`}>
              {m2 ? (
                <img
                  src={m2}
                  alt={resolveImageAlt(d, 'media2')}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  loading="lazy"
                  data-nb-media-kind="image"
                  data-nb-media-path="media2"
                />
              ) : null}
            </div>
            <div className={`aspect-[4/3] ${mediaItemClass}`}>
              {m3 ? (
                <img
                  src={m3}
                  alt={resolveImageAlt(d, 'media3')}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  loading="lazy"
                  data-nb-media-kind="image"
                  data-nb-media-path="media3"
                />
              ) : null}
            </div>
          </div>
        )

  const StepCard = ({ item, index, layout }: { item: any; index: number; layout: 'card' | 'row' | 'rowReverse' }) => {
    const label = String(item?.label || '').trim()
    const title = String(item?.title || '').trim()
    const text = String(item?.text || '').trim()
    const rawImg = String(item?.image || '').trim()
    const img = rawImg ? resolveUrl(rawImg) : ''
    const { href, target } = normalizeLink(item?.link)

    const icon = iconParts(item?.icon, accent)

    const numberBadge = !showNumbers
      ? null
      : (
          <div
            className={
              skin.tone === 'light'
                ? 'text-white/90'
                : 'text-night'
            }
            style={{
              fontVariantNumeric: 'tabular-nums',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              opacity: 0.9,
            }}
          >
            {String(index + 1).padStart(2, '0')}
          </div>
        )

    const cardInner = (
      <div className={layout === 'card' ? 'p-6' : 'p-6 md:p-7'}>
        <div className="flex items-center gap-3">
          <div
            className={skin.tone === 'light' ? 'bg-white/10 border border-white/15' : 'bg-light-gray border border-light-gray'}
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              display: 'grid',
              placeItems: 'center',
            }}
            data-nb-media-kind="icon"
            data-nb-media-path={`items.${index}.icon`}
          >
            {icon.className ? (
              <NbIcon icon={icon.className} style={{ color: icon.color, fontSize: 18 }} />
            ) : (
              <span className="text-lg" style={{ color: accent }}>
                •
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div
              className={`text-xs tracking-[0.16em] uppercase ${cardMutedClass}`}
              style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(itemMetaOverrides) }}
              data-nb-override-key="itemMeta"
              onClick={selectOverrideElement('itemMeta')}
            >
              {label || 'ЭТАП'}
            </div>
            <div className="mt-1 flex items-center gap-3">
              <div
                className={`${skin.toneTitleClass} nb-strong text-lg leading-snug`}
                style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(itemTitleOverrides) }}
                data-nb-override-key="itemTitle"
                onClick={selectOverrideElement('itemTitle')}
              >
                {title || 'Шаг'}
              </div>
              <div className="ml-auto" style={{ color: accent }}>
                {numberBadge}
              </div>
            </div>
          </div>
        </div>

        {text ? (
          <div
            className={`${cardMutedClass} mt-4 leading-relaxed`}
            style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(itemTextOverrides) }}
            data-nb-override-key="itemText"
            onClick={selectOverrideElement('itemText')}
          >
            {text}
          </div>
        ) : null}

        {href ? (
          <a
            href={href}
            target={target}
            rel={target === '_blank' ? 'noreferrer' : undefined}
            onClick={(e) => {
              selectOverrideElement('itemButton')(e)
              stopNavInEditor(e, canInlineEdit)
            }}
            data-nb-override-key="itemButton"
            className={
              skin.tone === 'light'
                ? 'inline-flex items-center gap-2 mt-5 text-white/90 hover:text-white transition'
                : 'inline-flex items-center gap-2 mt-5 text-night hover:text-pine transition'
            }
            style={{
              ...(skin.tone === 'light' ? {} : { color: accent }),
              ...buildTextOverrideStyle(itemButtonOverrides),
            }}
          >
            <span className="text-sm font-medium">Подробнее</span>
            <NbIcon icon="arrow-right" size={14} />
          </a>
        ) : null}
      </div>
    )

    if (layout === 'card') {
      return (
        <div className={`group ${cardBase} overflow-hidden`}>
          {img ? (
            <div className="aspect-[4/3] bg-light-gray overflow-hidden">
              <img
                src={img}
                alt={resolveImageAlt(item, 'image')}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                loading="lazy"
                data-nb-media-kind="image"
                data-nb-media-path={`items.${index}.image`}
              />
            </div>
          ) : null}
          {cardInner}
        </div>
      )
    }

    const rowReverse = layout === 'rowReverse'

    return (
      <div className={`group ${cardBase} overflow-hidden`}
        style={{
          display: 'grid',
          gridTemplateColumns: forceMobile ? '1fr' : 'minmax(0, 1.15fr) minmax(0, 0.85fr)',
        }}
      >
        {rowReverse ? (
          <>
            <div className={forceMobile ? '' : 'order-2'}>
              {img ? (
                <div className="h-full min-h-[220px] bg-light-gray overflow-hidden">
                  <img
                    src={img}
                    alt={resolveImageAlt(item, 'image')}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    loading="lazy"
                    data-nb-media-kind="image"
                    data-nb-media-path={`items.${index}.image`}
                  />
                </div>
              ) : null}
            </div>
            <div className={forceMobile ? '' : 'order-1'}>{cardInner}</div>
          </>
        ) : (
          <>
            <div>
              {img ? (
                <div className="h-full min-h-[220px] bg-light-gray overflow-hidden">
                  <img
                    src={img}
                    alt={resolveImageAlt(item, 'image')}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    loading="lazy"
                    data-nb-media-kind="image"
                    data-nb-media-path={`items.${index}.image`}
                  />
                </div>
              ) : null}
            </div>
            <div>{cardInner}</div>
          </>
        )}
      </div>
    )
  }

  const cardsGridClass = forceMobile
    ? 'grid grid-cols-1 gap-4'
    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'

  const cardsGrid = (
    <div className={cardsGridClass}>
      {items.map((it, i) => (
        <div
          key={i}
          className={`${revealTransitionClass} ${revealWrapClass}`}
          style={
            enableReveal && revealStagger
              ? { transitionDelay: `${clampDelayMs(i)}ms` }
              : undefined
          }
        >
          <StepCard item={it} index={i} layout="card" />
        </div>
      ))}
    </div>
  )

  const sideTimeline = (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-5">
        {header}
        {heroImage ? (
          <div className={`group mt-8 ${cardBase} overflow-hidden ${heroWrapClass}`}>
            <div className="aspect-[4/3] bg-light-gray overflow-hidden">
              <img
                src={heroImage}
                alt={resolveImageAlt(d, 'heroImage')}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                loading="lazy"
                data-nb-media-kind="image"
                data-nb-media-path="heroImage"
              />
            </div>
          </div>
        ) : null}
      </div>
      <div className="lg:col-span-7">
        <div className="flex flex-col gap-4">
          {items.map((it, i) => (
            <div
              key={i}
              className={`${revealTransitionClass} ${revealWrapClass}`}
              style={
                enableReveal && revealStagger
                  ? { transitionDelay: `${clampDelayMs(i)}ms` }
                  : undefined
              }
            >
              <StepCard item={it} index={i} layout="row" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  const alternating = (
    <div className="mt-10 flex flex-col gap-5">
      {items.map((it, i) => {
        const rowReverse = i % 2 === 1
        return (
          <div
            key={i}
            className={`${revealTransitionClass} ${revealWrapClass}`}
            style={
              enableReveal && revealStagger
                ? { transitionDelay: `${clampDelayMs(i)}ms` }
                : undefined
            }
          >
            <StepCard item={it} index={i} layout={rowReverse ? 'rowReverse' : 'row'} />
          </div>
        )
      })}
    </div>
  )

  const lineProcess = (
    <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-4">{header}</div>
      <div className="lg:col-span-8">
        <div className="relative">
          <div
            className="absolute left-5 top-0 bottom-0 w-px"
            style={{ backgroundColor: skin.tone === 'light' ? 'rgba(255,255,255,0.18)' : '#E2E8F0' }}
          />
          <div className="flex flex-col gap-4">
            {items.map((it, i) => (
              <div
                key={i}
                className={`${revealTransitionClass} ${revealWrapClass}`}
                style={
                  enableReveal && revealStagger
                    ? { transitionDelay: `${clampDelayMs(i)}ms` }
                    : undefined
                }
              >
                <div className="flex items-start gap-4">
                  <div
                    className={
                      skin.tone === 'light'
                        ? 'bg-white/10 border border-white/15'
                        : 'bg-white border border-light-gray'
                    }
                    style={{ width: 42, height: 42, borderRadius: 14, display: 'grid', placeItems: 'center' }}
                  >
                    <div style={{ color: accent, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                      {String(i + 1).padStart(2, '0')}
                    </div>
                  </div>
                  <div className="flex-1">
                    <StepCard item={it} index={i} layout="card" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )

  const mediaColumn = (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      {heroPos === 'left' ? (
        <>
          <div className="lg:col-span-5">
            {heroImage ? (
              <div className={`group ${cardBase} overflow-hidden ${heroWrapClass}`}>
                <div className="aspect-[4/3] bg-light-gray overflow-hidden">
                  <img
                    src={heroImage}
                    alt={resolveImageAlt(d, 'heroImage')}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    loading="lazy"
                    data-nb-media-kind="image"
                    data-nb-media-path="heroImage"
                  />
                </div>
              </div>
            ) : null}
          </div>
          <div className="lg:col-span-7">
            {header}
            <div className="mt-10 flex flex-col gap-4">
              {items.map((it, i) => (
                <div
                  key={i}
                  className={`${revealTransitionClass} ${revealWrapClass}`}
                  style={
                    enableReveal && revealStagger
                      ? { transitionDelay: `${clampDelayMs(i)}ms` }
                      : undefined
                  }
                >
                  <StepCard item={it} index={i} layout="row" />
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="lg:col-span-7">
            {header}
            <div className="mt-10 flex flex-col gap-4">
              {items.map((it, i) => (
                <div
                  key={i}
                  className={`${revealTransitionClass} ${revealWrapClass}`}
                  style={
                    enableReveal && revealStagger
                      ? { transitionDelay: `${clampDelayMs(i)}ms` }
                      : undefined
                  }
                >
                  <StepCard item={it} index={i} layout="row" />
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-5">
            {heroImage ? (
              <div className={`group ${cardBase} overflow-hidden ${heroWrapClass}`}>
                <div className="aspect-[4/3] bg-light-gray overflow-hidden">
                  <img
                    src={heroImage}
                    alt={resolveImageAlt(d, 'heroImage')}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    loading="lazy"
                    data-nb-media-kind="image"
                    data-nb-media-path="heroImage"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  )

  const topMediaAndGrid = (
    <div className="mx-auto max-w-6xl group">
      {topMedia ? <div className={`${revealTransitionClass} ${revealWrapClass}`}>{topMedia}</div> : null}
      <div className={topMedia ? 'mt-10' : ''}>
        {header}
        <div className="mt-10">{cardsGrid}</div>
      </div>
    </div>
  )

  const body = useMemo(() => {
    switch (variant) {
      case '02':
        return sideTimeline
      case '03':
        return (
          <div className="mx-auto max-w-6xl">
            {header}
            {alternating}
          </div>
        )
      case '04':
        return (
          <div className="mx-auto max-w-6xl">
            {lineProcess}
          </div>
        )
      case '05':
        return (
          <div className="mx-auto max-w-6xl">
            {mediaColumn}
          </div>
        )
      case '06':
        return topMediaAndGrid
      case '01':
      default:
        return (
          <div className="mx-auto max-w-6xl">
            {header}
            <div className="mt-10">{cardsGrid}</div>
          </div>
        )
    }
  }, [variant, sideTimeline, alternating, lineProcess, mediaColumn, topMediaAndGrid, header, cardsGrid])

  return (
    <section ref={ref as any} style={sectionStyle} className="relative">
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className="relative">
          <div className={`${revealTransitionClass} ${revealWrapClass}`}>{body}</div>
        </div>
      </div>
    </section>
  )
}
