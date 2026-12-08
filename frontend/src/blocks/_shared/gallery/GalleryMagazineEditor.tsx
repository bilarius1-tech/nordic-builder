import { useMemo, useState, useRef, useEffect } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import NbIcon from '@components/UI/NbIcon'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { LightboxModal, type LightboxItem } from '@/components/UI/LightboxModal'
import { useEditorStore } from '@store/editorStore'
import { buildButtonOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'

function gapClass(gap: unknown): string {
  const g = String(gap || '16')
  if (g === '8') return 'gap-2'
  if (g === '12') return 'gap-3'
  if (g === '24') return 'gap-6'
  return 'gap-4'
}

function columnsDesktopClass(cols: unknown): string {
  const c = String(cols || '3')
  if (c === '2') return 'lg:grid-cols-2'
  if (c === '4') return 'lg:grid-cols-4'
  if (c === '5') return 'lg:grid-cols-5'
  return 'lg:grid-cols-3'
}

type GalleryItem = {
  image?: string
  alt?: string
  caption?: string
  subcaption?: string
  showButton?: boolean
  linkText?: string
  link?: unknown
}

export function GalleryMagazineEditorBase(props: BlockRenderProps & { forcedVariant?: string }) {
  const { data } = props
  const d: any = data || {}

  const resolveUrl = useAssetUrlResolver()

  const editorMode = typeof (props as any)?.onUpdate === 'function'
  const canInlineEdit = !!props?.isSelected && editorMode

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

  const skin = useBlockSkinAuto(d)
  const variant = String(props.forcedVariant || d.layoutStyle || '01')

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    const blockId = (props as any)?.blockId
    if (!blockId) return
    event?.stopPropagation?.()
    setOverrideElement(blockId, key)
  }

  const elements = getElementOverridesMapByView(d?.overrides, (props as any)?.viewMode)
  const kickerOverrides = elements.kicker || {}
  const titleOverrides = elements.title || {}
  const subtitleOverrides = elements.subtitle || {}
  const itemTitleOverrides = elements.itemTitle || {}
  const itemSubtitleOverrides = elements.itemSubtitle || {}
  const itemMetaOverrides = elements.itemMeta || {}
  const itemButtonOverrides = elements.itemButton || {}

  const items: GalleryItem[] = Array.isArray(d.items) ? d.items : []
  const hasItems = items.some((it) => String(it?.image || '').trim())

  const updateItemAt = (index: number, patch: Partial<GalleryItem>) => {
    if (!editorMode) return
    if (!Array.isArray(d.items)) return
    if (index < 0 || index >= d.items.length) return
    const nextItems = d.items.slice()
    nextItems[index] = { ...(nextItems[index] || {}), ...patch }
    ;(props as any)?.onUpdate?.({ ...d, items: nextItems })
  }

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  const lightboxItems: LightboxItem[] = useMemo(() => {
    return items
      .map((it) => {
        const raw = String(it?.image || '').trim()
        if (!raw) return null
        return {
          src: resolveUrl(raw),
          alt: String(it?.alt || it?.caption || '').trim() || '',
          caption: String(it?.caption || '').trim() || undefined,
          subcaption: String(it?.subcaption || '').trim() || undefined,
        } satisfies LightboxItem
      })
      .filter(Boolean) as LightboxItem[]
  }, [items, resolveUrl])

  const openLightboxAt = (index: number) => {
    if (d.enableLightbox === false) return
    if (!lightboxItems.length) return
    const clamped = Math.max(0, Math.min(lightboxItems.length - 1, index))
    setLightboxIndex(clamped)
  }

  const onPrev = () => {
    if (lightboxIndex === null) return
    setLightboxIndex((prev) => {
      if (prev === null) return prev
      return (prev - 1 + lightboxItems.length) % lightboxItems.length
    })
  }

  const onNext = () => {
    if (lightboxIndex === null) return
    setLightboxIndex((prev) => {
      if (prev === null) return prev
      return (prev + 1) % lightboxItems.length
    })
  }

  const onClose = () => setLightboxIndex(null)

  const showCaptions = d.showCaptions !== false
  const rounded = d.imageRounded !== false
  const radius = rounded ? Math.max(0, Math.min(64, parseInt(String(d.imageRadius ?? '24'), 10) || 0)) : 0
  const showNumbers = d.showNumbers !== false
  const hover = String(d.hoverEffect || 'zoom')

  const tileBase = `group relative overflow-hidden`
  const tileBg = skin.tone === 'light' ? 'bg-white/10 border border-white/10' : 'bg-light-gray border border-light-gray'

  const hoverImgClass =
    hover === 'none'
      ? ''
      : hover === 'lift'
        ? 'transition-transform duration-500 ease-out group-hover:scale-[1.01]'
        : 'transition-transform duration-700 ease-out group-hover:scale-[1.06]'

  const hoverTileClass =
    hover === 'lift'
      ? 'transition-transform duration-300 ease-out hover:-translate-y-0.5'
      : ''

  const handleTileClick = (e: any, index: number) => {
    if (editorMode && !props.isSelected) return
    if (d.enableLightbox === false) return
    e.preventDefault?.()
    e.stopPropagation?.()
    openLightboxAt(index)
  }

  // === Анимации при скролле ===
  // В статическом экспорте анимации выполняет runtime (site.js)
  const isStaticExport = typeof window !== 'undefined' && (window as any).__NB_STATIC_EXPORT__
  const animateOnScroll = d.animateOnScroll !== false
  const animationStyle = String(d.animationStyle || 'fade-up')
  const staggerDelay = parseInt(String(d.staggerDelay || '100'), 10)
  const enableParallax = !isStaticExport && d.enableParallax === true
  const runtimeReveal = isStaticExport && animateOnScroll

  // Стили анимации
  const getAnimationStyles = (isVisible: boolean, index: number): React.CSSProperties => {
    if (!animateOnScroll) return {}

    const delay = staggerDelay * index
    const baseTransition = `opacity 0.6s ease-out ${delay}ms, transform 0.6s ease-out ${delay}ms`

    if (!isVisible) {
      switch (animationStyle) {
        case 'fade-up':
          return { opacity: 0, transform: 'translateY(30px)', transition: baseTransition }
        case 'fade-down':
          return { opacity: 0, transform: 'translateY(-30px)', transition: baseTransition }
        case 'scale':
          return { opacity: 0, transform: 'scale(0.9)', transition: baseTransition }
        default:
          return { opacity: 0, transition: baseTransition }
      }
    }

    return { opacity: 1, transform: 'translateY(0) scale(1)', transition: baseTransition }
  }


  const header = (
    <div className="max-w-3xl">
      {d.kicker ? (
        <EditableText
          as="div"
          className={`${skin.toneMutedClass} text-xs tracking-[0.22em] uppercase`}
          style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(kickerOverrides) }}
          enabled={canInlineEdit}
          miniToolbar
          dataNbOverrideKey="kicker"
          value={d.kicker}
          onCommit={(nextValue) => (props.onUpdate ? props.onUpdate({ ...d, kicker: nextValue }) : null)}
          onClick={selectOverrideElement('kicker')}
        />
      ) : null}

      <EditableText
        as="h2"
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
        onCommit={(nextValue) => (props.onUpdate ? props.onUpdate({ ...d, title: nextValue }) : null)}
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
          onCommit={(nextValue) => (props.onUpdate ? props.onUpdate({ ...d, subtitle: nextValue }) : null)}
          onClick={selectOverrideElement('subtitle')}
        />
      ) : null}

      <div className="mt-6">
        <div className="h-px w-24" style={{ backgroundColor: skin.tone === 'light' ? 'rgba(255,255,255,0.6)' : 'rgba(11,18,32,0.2)' }} />
      </div>
    </div>
  )

  const captionOverlay = (item: GalleryItem, index: number) => {
    const caption = String(item?.caption || '').trim()
    const sub = String(item?.subcaption || '').trim()

    if (!showCaptions || (!caption && !sub)) return null

    return (
      <div className="absolute inset-0 flex items-end">
        <div className="w-full p-4">
          <div className="rounded-2xl bg-black/45 backdrop-blur-[2px] border border-white/10 px-4 py-3">
            {caption ? (
              <EditableText
                as="div"
                className="text-white font-semibold leading-snug"
                style={buildTextOverrideStyle(itemTitleOverrides)}
                enabled={canInlineEdit}
                miniToolbar
                dataNbOverrideKey="itemTitle"
                value={caption}
                onClick={selectOverrideElement('itemTitle')}
                onCommit={(nextValue) => updateItemAt(index, { caption: nextValue })}
              />
            ) : null}
            {sub ? (
              <EditableText
                as="div"
                className="mt-1 text-white/80 text-sm leading-snug"
                style={buildTextOverrideStyle(itemSubtitleOverrides)}
                enabled={canInlineEdit}
                miniToolbar
                dataNbOverrideKey="itemSubtitle"
                value={sub}
                onClick={selectOverrideElement('itemSubtitle')}
                onCommit={(nextValue) => updateItemAt(index, { subcaption: nextValue })}
              />
            ) : null}
          </div>
        </div>
      </div>
    )
  }

  const actionButton = (item: GalleryItem, index: number) => {
    if (!item?.showButton) return null
    
    const { href, target, rel } = normalizeLink(item?.link)
    const text = String(item?.linkText || 'Подробнее').trim() || 'Подробнее'

    // Если нет ссылки, показываем кнопку как placeholder
    if (!href) {
      return (
        <span
          className="absolute left-4 top-4 inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white/90 text-night text-xs font-semibold shadow z-10 cursor-default"
          title="Добавьте ссылку в настройках"
          style={buildButtonOverrideStyle(itemButtonOverrides)}
          data-nb-override-key="itemButton"
          onClick={selectOverrideElement('itemButton')}
        >
          <EditableText
            as="span"
            enabled={canInlineEdit}
            miniToolbar
            dataNbOverrideKey="itemButton"
            value={text}
            onClick={selectOverrideElement('itemButton')}
            onCommit={(nextValue) => updateItemAt(index, { linkText: nextValue })}
          />
          <NbIcon icon="arrow-right" size={12} />
        </span>
      )
    }

    return (
      <a
        href={href}
        target={target}
        rel={rel}
        onClick={(e) => {
          selectOverrideElement('itemButton')(e)
          stopNavInEditor(e as any, editorMode)
        }}
        className="absolute left-4 top-4 inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white/90 text-night text-xs font-semibold shadow hover:bg-white transition z-10"
        style={buildButtonOverrideStyle(itemButtonOverrides)}
        data-nb-override-key="itemButton"
      >
        <EditableText
          as="span"
          enabled={canInlineEdit}
          miniToolbar
          dataNbOverrideKey="itemButton"
          value={text}
          onClick={(e) => {
            selectOverrideElement('itemButton')(e)
            stopNavInEditor(e as any, editorMode)
          }}
          onCommit={(nextValue) => updateItemAt(index, { linkText: nextValue })}
        />
        <NbIcon icon="arrow-right" size={12} />
      </a>
    )
  }

  const numberBadge = (index: number) => {
    if (!showNumbers) return null
    return (
      <div className="absolute right-4 top-4 z-10">
        <div
          className="h-9 min-w-9 px-3 rounded-full bg-black/45 backdrop-blur-[2px] border border-white/10 text-white text-xs font-semibold grid place-items-center"
          style={{ fontVariantNumeric: 'tabular-nums', ...buildTextOverrideStyle(itemMetaOverrides) }}
          data-nb-override-key="itemMeta"
          onClick={selectOverrideElement('itemMeta')}
        >
          {index + 1}
        </div>
      </div>
    )
  }

  const Tile = ({ item, index, aspect }: { item: GalleryItem; index: number; aspect: string }) => {
    const raw = String(item?.image || '').trim()
    const src = raw ? resolveUrl(raw) : ''
    const caption = String(item?.caption || '').trim()
    const subcaption = String(item?.subcaption || '').trim()
    const groupId = String((props as any)?.blockId || 'gallery')

    const tileRef = useRef<HTMLDivElement>(null)
    const [isVisible, setIsVisible] = useState(!animateOnScroll)
    const parallaxRef = useRef<HTMLImageElement>(null)

    // Intersection Observer для анимации
    useEffect(() => {
      if (!animateOnScroll) {
        setIsVisible(true)
        return
      }

      const el = tileRef.current
      if (!el) return

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setIsVisible(true)
            observer.disconnect()
          }
        },
        { threshold: 0.1, rootMargin: '50px' }
      )

      observer.observe(el)
      return () => observer.disconnect()
    }, [animateOnScroll])

    // Параллакс
    useEffect(() => {
      if (!enableParallax || !parallaxRef.current) return

      const img = parallaxRef.current

      const handleScroll = () => {
        const rect = img.getBoundingClientRect()
        const windowHeight = window.innerHeight
        const scrollProgress = (windowHeight - rect.top) / (windowHeight + rect.height)
        const clampedProgress = Math.max(0, Math.min(1, scrollProgress))
        const translateY = (clampedProgress - 0.5) * 20
        img.style.transform = `translateY(${translateY}px) scale(1.1)`
      }

      window.addEventListener('scroll', handleScroll, { passive: true })
      handleScroll()

      return () => window.removeEventListener('scroll', handleScroll)
    }, [enableParallax])

    const animStyles = getAnimationStyles(isVisible, index)

    return (
      <div ref={tileRef} style={animStyles} data-nb-reveal={runtimeReveal ? '1' : undefined}>
        <button
          type="button"
          className={`${tileBase} ${tileBg} ${hoverTileClass} text-left w-full`}
          style={{ borderRadius: radius }}
          onClick={(e) => handleTileClick(e, index)}
          title={d.enableLightbox === false ? undefined : 'Открыть'}
          data-nb-lightbox-tile={d.enableLightbox === false ? undefined : '1'}
          data-nb-lightbox-group={groupId}
          data-nb-lightbox-index={index}
          data-nb-lightbox-src={src || undefined}
          data-nb-lightbox-caption={caption || undefined}
          data-nb-lightbox-subcaption={subcaption || undefined}
        >
          <div
            className={`${aspect} overflow-hidden`}
            data-nb-media-kind="image"
            data-nb-media-path={`items.${index}.image`}
          >
            {src ? (
              <img
                ref={enableParallax ? parallaxRef : undefined}
                src={src}
                alt={String(item?.alt || item?.caption || item?.subcaption || '').trim()}
                className={`w-full h-full object-cover ${hoverImgClass} ${enableParallax ? 'scale-110' : ''}`}
                loading="lazy"
              />
            ) : null}
          </div>
          {numberBadge(index)}
          {actionButton(item, index)}
          {captionOverlay(item, index)}
        </button>
      </div>
    )
  }

  const variant01 = (
    <div className={`grid ${gapClass(d.gap)} grid-cols-2 ${columnsDesktopClass(d.columnsDesktop)} md:grid-cols-3` + (forceMobile ? ' grid-cols-1' : '')}>
      {items.map((item, idx) => (
        <Tile key={idx} item={item} index={idx} aspect="aspect-[4/3]" />
      ))}
    </div>
  )

  const variant02 = (
    <div className={(forceMobile ? 'columns-1' : 'columns-2 md:columns-3') + ' ' + (String(d.gap || '16') === '24' ? 'gap-6' : String(d.gap || '16') === '12' ? 'gap-3' : String(d.gap || '16') === '8' ? 'gap-2' : 'gap-4')}>
      {items.map((item, idx) => (
        <div key={idx} className="mb-4 break-inside-avoid">
          <Tile item={item} index={idx} aspect={idx % 5 === 0 ? 'aspect-[4/5]' : idx % 3 === 0 ? 'aspect-[16/10]' : 'aspect-[4/3]'} />
        </div>
      ))}
    </div>
  )

  const variant03 = (
    <div className={(forceMobile ? ' -mx-1 px-1' : '') + ' flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2'}>
      {items.map((item, idx) => (
        <div key={idx} className="w-[320px] shrink-0 snap-start">
          <Tile item={item} index={idx} aspect="aspect-[16/10]" />
        </div>
      ))}
    </div>
  )

  const featured = items[0]
  const thumbs = items.slice(1)

  const variant04 = (
    <div className={forceMobile ? 'space-y-4' : `grid ${gapClass(d.gap)} grid-cols-1 md:grid-cols-12`}>
      <div className={forceMobile ? '' : 'md:col-span-7'}>
        {featured ? <Tile item={featured} index={0} aspect={forceMobile ? 'aspect-[4/3]' : 'aspect-[16/11]'} /> : null}
      </div>
      <div className={forceMobile ? '' : 'md:col-span-5'}>
        <div className={`grid ${gapClass(d.gap)} grid-cols-2`}>
          {thumbs.map((item, idx) => (
            <Tile key={idx} item={item} index={idx + 1} aspect="aspect-[4/3]" />
          ))}
        </div>
      </div>
    </div>
  )

  // Вариант 05 — Индустриальный: большое фото слева + 3 вертикальных справа
  const variant05 = (
    <div className={forceMobile ? 'space-y-4' : `grid ${gapClass(d.gap)} grid-cols-1 lg:grid-cols-2`}>
      <div className={forceMobile ? '' : ''}>
        {items[0] ? <Tile item={items[0]} index={0} aspect={forceMobile ? 'aspect-[4/3]' : 'aspect-[3/4]'} /> : null}
      </div>
      <div className={forceMobile ? '' : ''}>
        <div className={`grid ${gapClass(d.gap)} grid-cols-1`}>
          {items.slice(1, 4).map((item, idx) => (
            <Tile key={idx} item={item} index={idx + 1} aspect="aspect-[16/7]" />
          ))}
        </div>
      </div>
    </div>
  )

  // Вариант 06 — Кирпичная кладка со сдвигом (offset grid)
  const variant06 = (
    <div className={forceMobile ? 'space-y-4' : `grid ${gapClass(d.gap)} grid-cols-12`}>
      {items.map((item, idx) => {
        // Паттерн: 7-5, 5-7, 7-5, ...
        const isOdd = idx % 2 === 0
        const colSpan = forceMobile ? 'col-span-12' : isOdd ? 'col-span-7' : 'col-span-5'
        const offset = forceMobile ? '' : !isOdd ? 'col-start-1' : ''
        const aspect = isOdd ? 'aspect-[16/9]' : 'aspect-[4/3]'
        return (
          <div key={idx} className={`${colSpan} ${offset}`}>
            <Tile item={item} index={idx} aspect={aspect} />
          </div>
        )
      })}
    </div>
  )

  // Вариант 07 — Полноширинная лента с переменным масштабом
  const variant07 = (
    <div className={forceMobile ? 'space-y-4' : `grid ${gapClass(d.gap)} grid-cols-12`}>
      {items.map((item, idx) => {
        // Паттерн: full-12, 6-6, 4-4-4, 8-4, ...
        const patterns = [12, 6, 6, 4, 4, 4, 8, 4]
        const patternIdx = idx % patterns.length
        const colSpan = forceMobile ? 12 : patterns[patternIdx]
        const aspect = colSpan === 12 ? 'aspect-[21/9]' : colSpan >= 8 ? 'aspect-[16/9]' : colSpan >= 6 ? 'aspect-[4/3]' : 'aspect-square'
        return (
          <div key={idx} className={`col-span-${colSpan}`} style={{ gridColumn: forceMobile ? 'span 12' : `span ${colSpan}` }}>
            <Tile item={item} index={idx} aspect={aspect} />
          </div>
        )
      })}
    </div>
  )

  const body = !hasItems ? (
    <div className={`${skin.toneMutedClass} text-sm`} style={skin.mutedStyle}>
      Добавьте изображения в настройках блока.
    </div>
  ) : variant === '02' ? (
    variant02
  ) : variant === '03' ? (
    variant03
  ) : variant === '04' ? (
    variant04
  ) : variant === '05' ? (
    variant05
  ) : variant === '06' ? (
    variant06
  ) : variant === '07' ? (
    variant07
  ) : (
    variant01
  )

  const sectionStyle: React.CSSProperties = {
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
    ...(skin.background === 'transparent' ? {} : { background: skin.background }),
  }

  return (
    <section style={sectionStyle}>
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div>{header}</div>

        <div className="mt-10">{body}</div>
      </div>

      <LightboxModal
        isOpen={lightboxIndex !== null}
        items={lightboxItems}
        index={lightboxIndex ?? 0}
        onClose={onClose}
        onPrev={lightboxItems.length > 1 ? onPrev : undefined}
        onNext={lightboxItems.length > 1 ? onNext : undefined}
      />
    </section>
  )
}
