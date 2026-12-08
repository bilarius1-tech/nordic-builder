import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import NbIcon from '@components/UI/NbIcon'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { normalizeLink } from '@/utils/linkContract'
import { clamp01, toRgba } from '@/utils/colors'
import { resolveImageAlt } from '@/utils/resolveImageAlt'
import { useEditorStore } from '@store/editorStore'
import { buildButtonOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'

function stopUi(e: React.SyntheticEvent) {
  e.preventDefault()
  e.stopPropagation()
}

function aspectClass(v: unknown) {
  const a = String(v || '16/9')
  if (a === '4/3') return 'aspect-[4/3]'
  if (a === '1/1') return 'aspect-square'
  if (a === '3/4') return 'aspect-[3/4]'
  return 'aspect-[16/9]'
}

function revealHiddenClip(dir: string) {
  if (dir === 'right') return 'inset(0 0 0 100%)'
  if (dir === 'top') return 'inset(100% 0 0 0)'
  if (dir === 'bottom') return 'inset(0 0 100% 0)'
  return 'inset(0 100% 0 0)'
}

export function SliderSplitreveal01Editor(props: BlockRenderProps) {
  const { data, layout } = props
  const d: any = data || {}
  const l: any = layout || {}

  const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined'
  const forceMobile = (props as any)?.viewMode === 'mobile'

  const canInlineEdit = !!(props as any)?.isSelected && typeof (props as any)?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof (props as any)?.onUpdate === 'function') (props as any).onUpdate(patch)
  }

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    if (!(props as any)?.blockId) return
    event?.stopPropagation?.()
    setOverrideElement((props as any).blockId, key)
  }

  const elements = getElementOverridesMapByView(d?.overrides, (props as any)?.viewMode)
  const kickerOverrides = elements.kicker || {}
  const titleOverrides = elements.title || {}
  const subtitleOverrides = elements.subtitle || {}
  const slideMetaOverrides = elements.slideMeta || {}
  const slideTitleOverrides = elements.slideTitle || {}
  const slideSubtitleOverrides = elements.slideSubtitle || {}
  const slideButtonOverrides = elements.slideButton || {}

  const skin = useBlockSkinAuto(d)
  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })
  const { titleSize: slideTitleSize, subtitleSize: slideSubtitleSize } = resolveHeroTypography(
    { typography: d.slidesTypography },
    { forceMobile, fallbackTitle: '26px', fallbackSubtitle: '14px' }
  )
  const resolveAssetUrl = useAssetUrlResolver()

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 72
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 72
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20

  const slides = Array.isArray(d.slides) ? d.slides : []
  const aspect = aspectClass(d.aspect)

  useEffect(() => {
    if (typeof (props as any)?.onUpdate !== 'function') return
    if (d.showButton !== true) return
    if (!Array.isArray(d.slides) || d.slides.length < 1) return

    const hasPerSlideCta = d.slides.some((s: any) =>
      typeof s?.showButton !== 'undefined' || typeof s?.buttonText !== 'undefined' || typeof s?.buttonLink !== 'undefined'
    )
    if (hasPerSlideCta) return

    const nextSlides = d.slides.map((s: any) => ({
      ...s,
      showButton: true,
      buttonText: s?.buttonText ?? d.buttonText ?? 'Подробнее',
      buttonLink: s?.buttonLink ?? d.buttonLink,
    }))

    ;(props as any).onUpdate({ slides: nextSlides, showButton: false })
  }, [props, d.showButton, d.buttonText, d.buttonLink])

  const loop = d.loop !== false
  const keyboard = d.keyboard !== false
  const swipe = d.swipe !== false

  const autoplay = d.autoplay === true
  const autoplayMs = Math.max(1200, Math.min(60000, Number(d.autoplayMs ?? 4800) || 4800))
  const pauseOnHover = d.pauseOnHover !== false
  const hoveringRef = useRef(false)

  const navStyle: 'dots' | 'thumbs' = d.navStyle === 'thumbs' ? 'thumbs' : 'dots'
  const showCounter = d.showCounter !== false
  const showAutoplayProgress = d.showAutoplayProgress !== false

  const revealDir = String(d.revealDir || 'left')
  const hiddenClip = revealHiddenClip(revealDir)

  const transitionMs = Math.max(0, Math.min(2000, Number(d.transitionMs ?? 520) || 0))
  const transitionEasing = String(d.transitionEasing || 'cubic-bezier(0.22,1,0.36,1)')

  const focusPauseRef = useRef(false)
  const progressRef = useRef(0)
  const [, forceTick] = useState(0)
  const lastAutoTickRef = useRef<number>(Date.now())
  const rafRef = useRef<number>(0)

  const sliderId = useMemo(() => `nb-slider-${Math.random().toString(36).slice(2, 9)}`, [])

  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  activeRef.current = active

  useEffect(() => {
    const max = Math.max(0, slides.length - 1)
    if (activeRef.current > max) setActive(max)
  }, [slides.length])

  const clampIndex = (n: number) => {
    if (!slides.length) return 0
    if (!loop) return Math.max(0, Math.min(slides.length - 1, n))
    if (n < 0) return slides.length - 1
    if (n >= slides.length) return 0
    return n
  }

  const goTo = (n: number) => setActive(clampIndex(n))
  const next = () => goTo(activeRef.current + 1)
  const prev = () => goTo(activeRef.current - 1)

  useEffect(() => {
    lastAutoTickRef.current = Date.now()
    progressRef.current = 0
  }, [active])

  useEffect(() => {
    if (!isBrowser) return
    if (!autoplay || slides.length < 2) return
    if (pauseOnHover && hoveringRef.current) return
    if (focusPauseRef.current) return
    const t = window.setInterval(() => {
      if (pauseOnHover && hoveringRef.current) return
      if (focusPauseRef.current) return
      next()
    }, autoplayMs)
    return () => window.clearInterval(t)
  }, [autoplay, autoplayMs, pauseOnHover, slides.length, isBrowser])

  useEffect(() => {
    if (!isBrowser) return
    if (!autoplay || !showAutoplayProgress || slides.length < 2) return
    const tick = () => {
      rafRef.current = window.requestAnimationFrame(tick)
      if (pauseOnHover && hoveringRef.current) return
      if (focusPauseRef.current) return
      const dt = Date.now() - lastAutoTickRef.current
      progressRef.current = Math.max(0, Math.min(1, dt / autoplayMs))
      forceTick((x) => (x + 1) % 1000000)
    }
    rafRef.current = window.requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
  }, [autoplay, autoplayMs, showAutoplayProgress, pauseOnHover, slides.length, isBrowser])

  const stageRef = useRef<HTMLDivElement | null>(null)
  const slideRefs = useRef<Array<HTMLDivElement | null>>([])
  useLayoutEffect(() => {
    const stage = stageRef.current
    const el = slideRefs.current[active]
    if (!stage || !el) return
    stage.style.height = `${el.offsetHeight}px`
  }, [active, slides.length])

  const sectionStyle = {
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    background: skin.background === 'transparent' ? undefined : skin.background,
  } as any

  const downX = useRef<number | null>(null)
  const downY = useRef<number | null>(null)
  const downT = useRef<number>(0)

  const textPanelEnabled = d.textPanelEnabled !== false
  const textPanelBgColor = String(d.textPanelBgColor || '#000000')
  const textPanelBgAlpha = clamp01(Number(d.textPanelBgAlpha ?? 0.55))
  const textPanelTextColor = String(d.textPanelTextColor || '#ffffff')
  const textPanelMutedTextColor = String(d.textPanelMutedTextColor || 'rgba(255,255,255,0.86)')
  const textPanelBg = toRgba(textPanelBgColor, textPanelBgAlpha, 'rgba(0,0,0,0.55)')
  const textPanelClass = textPanelEnabled
    ? `max-w-2xl rounded-xl px-4 py-3 sm:px-5 sm:py-4 backdrop-blur-[2px] border ${textPanelBgColor === '#ffffff' ? 'border-black/10' : 'border-white/10'}`
    : 'max-w-2xl'

  return (
    <section style={sectionStyle}>
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className="max-w-3xl">
          {d.kicker ? (
            <EditableText
              miniToolbar
              as="div"
              className={`${skin.toneMutedClass} text-xs tracking-[0.22em] uppercase`}
              style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(kickerOverrides) }}
              enabled={canInlineEdit}
              dataNbOverrideKey="kicker"
              value={String(d.kicker)}
              onCommit={(nextValue) => onUpdate({ kicker: nextValue })}
              onClick={selectOverrideElement('kicker')}
            />
          ) : null}
          {d.title ? (
            <EditableText
              miniToolbar
              as="h2"
              className={`${skin.toneTitleClass} nb-h1 mt-3 leading-[1.05]`}
              style={{ ...skin.titleStyle, letterSpacing: '-0.02em', ['--nb-font-size' as any]: titleSize, ...buildTextOverrideStyle(titleOverrides) }}
              enabled={canInlineEdit}
              dataNbOverrideKey="title"
              value={String(d.title)}
              onCommit={(nextValue) => onUpdate({ title: nextValue })}
              onClick={selectOverrideElement('title')}
            />
          ) : null}
          {d.subtitle ? (
            <EditableText
              miniToolbar
              as="p"
              className={`${skin.toneMutedClass} nb-h2 mt-4 leading-relaxed`}
              style={{ ...skin.mutedStyle, ['--nb-font-size' as any]: subtitleSize, ...buildTextOverrideStyle(subtitleOverrides) }}
              enabled={canInlineEdit}
              multiline
              dataNbOverrideKey="subtitle"
              value={String(d.subtitle)}
              onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
              onClick={selectOverrideElement('subtitle')}
            />
          ) : null}
        </div>

        <div
          className="mt-10"
          data-nb-slider="1"
          data-nb-slider-kind="splitreveal"
          data-nb-slider-reveal-dir={revealDir}
          data-nb-slider-loop={loop ? '1' : '0'}
          data-nb-slider-keyboard={keyboard ? '1' : '0'}
          data-nb-slider-swipe={swipe ? '1' : '0'}
          data-nb-slider-autoplay={autoplay ? '1' : '0'}
          data-nb-slider-autoplay-ms={String(autoplayMs)}
          data-nb-slider-pause-hover={pauseOnHover ? '1' : '0'}
          data-nb-slider-transition-ms={String(transitionMs)}
          data-nb-slider-transition-easing={transitionEasing}
          data-nb-slider-nav={navStyle}
          data-nb-slider-counter={showCounter ? '1' : '0'}
          data-nb-slider-progress={showAutoplayProgress ? '1' : '0'}
          data-nb-slider-id={sliderId}
          data-nb-slider-active={String(active)}
          tabIndex={0}
          onMouseEnter={() => {
            hoveringRef.current = true
          }}
          onMouseLeave={() => {
            hoveringRef.current = false
            lastAutoTickRef.current = Date.now()
          }}
          onFocusCapture={(e) => {
            const t = e.target as any
            const isEditable =
              t?.isContentEditable === true ||
              t?.getAttribute?.('contenteditable') === 'true' ||
              t?.tagName === 'INPUT' ||
              t?.tagName === 'TEXTAREA' ||
              t?.tagName === 'SELECT'
            if (isEditable) focusPauseRef.current = true
          }}
          onBlurCapture={() => {
            if (!focusPauseRef.current) return
            const root = document.querySelector(`[data-nb-slider-id="${sliderId}"]`) as HTMLElement | null
            window.setTimeout(() => {
              const ae = document.activeElement as any
              const inside = !!(root && ae && root.contains(ae))
              const isEditable =
                ae?.isContentEditable === true ||
                ae?.getAttribute?.('contenteditable') === 'true' ||
                ae?.tagName === 'INPUT' ||
                ae?.tagName === 'TEXTAREA' ||
                ae?.tagName === 'SELECT'
              if (inside && isEditable) return
              focusPauseRef.current = false
              lastAutoTickRef.current = Date.now()
            }, 0)
          }}
          onKeyDown={(e) => {
            if (!keyboard) return
            if (e.key === 'ArrowLeft') {
              e.preventDefault()
              prev()
            }
            if (e.key === 'ArrowRight') {
              e.preventDefault()
              next()
            }
          }}
          onPointerDown={(e) => {
            if (!swipe) return
            const target = e.target as any
            if (target?.closest?.('a,button,input,textarea,select,[contenteditable="true"]')) return
            downX.current = e.clientX
            downY.current = e.clientY
            downT.current = Date.now()
          }}
          onPointerUp={(e) => {
            if (!swipe) return
            if (downX.current == null || downY.current == null) return
            const dx = e.clientX - downX.current
            const dy = e.clientY - downY.current
            const dt = Date.now() - downT.current
            downX.current = null
            downY.current = null
            if (dt > 650) return
            if (Math.abs(dx) < 32) return
            if (Math.abs(dx) < Math.abs(dy) * 1.2) return
            if (dx < 0) next()
            else prev()
          }}
        >
          <div ref={stageRef} className="relative" style={{ overflow: 'hidden' }} data-nb-slider-stage="1">
            {slides.map((s: any, idx: number) => {
              const isActive = idx === active
              const img = resolveAssetUrl(String(s?.image || ''))
              const hidden = !isActive
              const showSlideButton = (s?.showButton ?? d.showButton) === true
              const slideCta = normalizeLink(s?.buttonLink ?? d.buttonLink)
              const slideButtonText = String(s?.buttonText ?? d.buttonText ?? 'Подробнее')
              return (
                <div
                  key={idx}
                  data-nb-slide="1"
                  data-nb-slide-index={idx}
                  data-nb-slide-active={isActive ? '1' : '0'}
                  ref={(el) => {
                    slideRefs.current[idx] = el
                  }}
                  style={
                    transitionMs
                      ? {
                          position: isActive ? 'relative' : 'absolute',
                          ...(isActive ? null : { left: 0, right: 0, top: 0 }),
                          clipPath: isActive ? 'inset(0 0 0 0)' : hiddenClip,
                          transition: `clip-path ${transitionMs}ms ${transitionEasing}`,
                          pointerEvents: isActive ? 'auto' : 'none',
                          zIndex: isActive ? 2 : 1,
                        }
                      : hidden
                        ? { display: 'none' }
                        : undefined
                  }
                  className="nb-media border border-black/5"
                >
                  <div className={`relative ${aspect} bg-slate-100`}>
                    {img ? (
                      <img
                        src={img}
                        alt={resolveImageAlt(s, 'image', String(s?.title || `Слайд ${idx + 1}`))}
                        className="absolute inset-0 w-full h-full object-cover"
                        loading="lazy"
                        data-nb-media-kind="image"
                        data-nb-media-path={`slides.${idx}.image`}
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/0" />

                    {s?.bgType ? (
                      <div
                        className="absolute inset-0 flex items-center justify-center"
                        aria-hidden="true"
                        style={{
                          fontWeight: 700,
                          letterSpacing: '0.08em',
                          color: 'rgba(255,255,255,0.18)',
                          fontSize: 'clamp(3.2rem,8vw,7rem)',
                          textTransform: 'uppercase',
                          mixBlendMode: 'overlay',
                          ...buildTextOverrideStyle(slideMetaOverrides),
                        }}
                        data-nb-override-key="slideMeta"
                        onClick={selectOverrideElement('slideMeta')}
                      >
                        {String(s.bgType)}
                      </div>
                    ) : null}

                    <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 md:p-10">
                      <div className={textPanelClass} style={textPanelEnabled ? { background: textPanelBg, color: textPanelTextColor } : undefined}>
                        {s?.title ? (
                          <EditableText
                            miniToolbar
                            as="div"
                            className="nb-h1 leading-[1.05]"
                            style={{ ['--nb-font-size' as any]: slideTitleSize, letterSpacing: '-0.02em', ...buildTextOverrideStyle(slideTitleOverrides) }}
                            enabled={canInlineEdit}
                            dataNbOverrideKey="slideTitle"
                            value={String(s.title)}
                            onCommit={(nextValue) => {
                              const nextSlides = [...slides]
                              const prevSlide = nextSlides[idx] || {}
                              nextSlides[idx] = { ...prevSlide, title: nextValue }
                              onUpdate({ slides: nextSlides })
                            }}
                            onClick={selectOverrideElement('slideTitle')}
                          />
                        ) : null}
                        {s?.subtitle ? (
                          <EditableText
                            miniToolbar
                            as="div"
                            className="nb-h2 mt-3 leading-relaxed"
                            style={{ color: textPanelMutedTextColor, ['--nb-font-size' as any]: slideSubtitleSize, ...buildTextOverrideStyle(slideSubtitleOverrides) }}
                            enabled={canInlineEdit}
                            multiline
                            dataNbOverrideKey="slideSubtitle"
                            value={String(s.subtitle)}
                            onCommit={(nextValue) => {
                              const nextSlides = [...slides]
                              const prevSlide = nextSlides[idx] || {}
                              nextSlides[idx] = { ...prevSlide, subtitle: nextValue }
                              onUpdate({ slides: nextSlides })
                            }}
                            onClick={selectOverrideElement('slideSubtitle')}
                          />
                        ) : null}

                        {showSlideButton && slideCta.href ? (
                          <div className="mt-4 flex items-center gap-3">
                            <a
                              href={slideCta.href}
                              target={slideCta.target}
                              rel={(slideCta as any).rel}
                              className="nb-cta global-button inline-flex items-center"
                              style={{ ...buildButtonOverrideStyle(slideButtonOverrides, { borderFromBg: true }) }}
                              onClick={(e) => {
                                selectOverrideElement('slideButton')(e)
                                stopUi(e)
                              }}
                              data-nb-override-key="slideButton"
                            >
                              <EditableText
                                miniToolbar
                                dataNbOverrideKey="slideButton"
                                as="span"
                                enabled={canInlineEdit}
                                value={slideButtonText}
                                onCommit={(nextValue) => {
                                  const nextSlides = [...slides]
                                  const prevSlide = nextSlides[idx] || {}
                                  nextSlides[idx] = { ...prevSlide, buttonText: nextValue }
                                  onUpdate({ slides: nextSlides })
                                }}
                              />
                              <span className="ml-3 opacity-80">→</span>
                            </a>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            {d.showDots !== false ? (
              navStyle === 'thumbs' ? (
                <div className="flex items-center gap-2 max-w-full overflow-x-auto pr-1 [-webkit-overflow-scrolling:touch]" aria-label="Навигация" data-nb-slider-thumbs>
                  {slides.map((sx: any, dotIdx: number) => {
                    const thumb = resolveAssetUrl(String(sx?.image || ''))
                    const isActive = dotIdx === active
                    return (
                      <button
                        key={dotIdx}
                        type="button"
                        className={
                          isActive
                            ? 'shrink-0 h-9 w-12 rounded-lg overflow-hidden border border-black/25 bg-black/5 shadow-[0_0_0_2px_rgba(0,0,0,0.12)]'
                            : 'shrink-0 h-9 w-12 rounded-lg overflow-hidden border border-black/10 bg-black/5 hover:bg-black/10 opacity-70'
                        }
                        data-nb-slider-goto={dotIdx}
                        aria-label={`Слайд ${dotIdx + 1}`}
                        onMouseDown={stopUi}
                        onClick={(e) => {
                          stopUi(e)
                          goTo(dotIdx)
                        }}
                      >
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={resolveImageAlt(sx, 'image', `Слайд ${dotIdx + 1}`)}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="flex items-center gap-2" aria-label="Навигация" data-nb-slider-dots>
                  {slides.map((_x: any, dotIdx: number) => (
                    <button
                      key={dotIdx}
                      type="button"
                      className={dotIdx === active ? 'h-2.5 w-2.5 rounded-full bg-black/55' : 'h-2.5 w-2.5 rounded-full bg-black/15 hover:bg-black/30'}
                      data-nb-slider-goto={dotIdx}
                      aria-label={`Слайд ${dotIdx + 1}`}
                      onMouseDown={stopUi}
                      onClick={(e) => {
                        stopUi(e)
                        goTo(dotIdx)
                      }}
                    />
                  ))}
                </div>
              )
            ) : (
              <div />
            )}

            <div className="flex items-center gap-3">
              {showCounter ? (
                <div className="text-xs text-slate" data-nb-slider-counter aria-label="Слайд">
                  {active + 1} / {slides.length}
                </div>
              ) : null}

              {d.showArrows !== false ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm"
                    data-nb-slider-prev="1"
                    aria-label="Назад"
                    onMouseDown={stopUi}
                    onClick={(e) => {
                      stopUi(e)
                      prev()
                    }}
                  >
                    <NbIcon icon="arrow-left" size={18} />
                  </button>
                  <button
                    type="button"
                    className="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm"
                    data-nb-slider-next="1"
                    aria-label="Вперёд"
                    onMouseDown={stopUi}
                    onClick={(e) => {
                      stopUi(e)
                      next()
                    }}
                  >
                    <NbIcon icon="arrow-right" size={18} />
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {autoplay && showAutoplayProgress ? (
            <div className="mt-4 h-1 w-full bg-black/10 rounded overflow-hidden" aria-hidden="true">
              <div className="h-full bg-black/60" data-nb-slider-progress style={{ width: `${Math.round(progressRef.current * 1000) / 10}%` }} />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
