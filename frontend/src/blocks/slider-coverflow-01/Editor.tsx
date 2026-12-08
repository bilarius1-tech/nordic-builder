import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import NbIcon from '@components/UI/NbIcon'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { clamp01, toRgba } from '@/utils/colors'
import { resolveImageAlt } from '@/utils/resolveImageAlt'
import { useEditorStore } from '@store/editorStore'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'

function stopUi(e: React.SyntheticEvent) {
  e.preventDefault()
  e.stopPropagation()
}

function clampInt(v: unknown, fallback: number, min: number, max: number) {
  const n = typeof v === 'number' ? v : parseInt(String(v ?? ''), 10)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

export function SliderCoverflow01Editor(props: BlockRenderProps) {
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

  const skin = useBlockSkinAuto(d)
  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })
  const { titleSize: slideTitleSize, subtitleSize: slideSubtitleSize } = resolveHeroTypography(
    { typography: d.slidesTypography },
    { forceMobile, fallbackTitle: '18px', fallbackSubtitle: '14px' }
  )
  const resolveAssetUrl = useAssetUrlResolver()

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 72
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 72
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20

  const slides = Array.isArray(d.slides) ? d.slides : []
  const cardWidth = clampInt(d.cardWidth, 320, 240, 520)

  const sectionStyle = {
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    background: skin.background === 'transparent' ? undefined : skin.background,
  } as any

  const sliderId = useMemo(() => `nb-slider-${Math.random().toString(36).slice(2, 9)}`, [])

  const rootRef = useRef<HTMLDivElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)

  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  activeRef.current = active

  useEffect(() => {
    const max = Math.max(0, slides.length - 1)
    if (activeRef.current > max) setActive(max)
  }, [slides.length])

  const loop = d.loop === true
  const infinite = d.infinite === true
  const keyboard = d.keyboard !== false
  const wheel = d.wheel !== false

  const drag = d.drag !== false
  const inertia = d.inertia !== false
  const snapAfterDrag = d.snapAfterDrag !== false

  const showCounter = d.showCounter !== false
  const showAutoplayProgress = d.showAutoplayProgress !== false

  const transitionMs = Math.max(0, Math.min(2000, Number(d.transitionMs ?? 220) || 0))
  const transitionEasing = String(d.transitionEasing || 'ease-out')

  const textPanelEnabled = d.textPanelEnabled === true
  const textPanelBgColor = String(d.textPanelBgColor || '#FFFFFF')
  const textPanelBgAlpha = clamp01(Number(d.textPanelBgAlpha ?? 1))
  const textPanelTextColor = String(d.textPanelTextColor || '#0B1220')
  const textPanelMutedTextColor = String(d.textPanelMutedTextColor || '#64748B')
  const textPanelBg = toRgba(textPanelBgColor, textPanelBgAlpha, 'rgba(255,255,255,1)')
  const textPanelCardClass = textPanelEnabled && textPanelBgAlpha < 1 ? 'backdrop-blur-[2px]' : ''

  const focusPauseRef = useRef(false)
  const progressRef = useRef(0)
  const [, forceTick] = useState(0)
  const lastAutoTickRef = useRef<number>(Date.now())
  const rafRef = useRef<number>(0)

  const autoplay = d.autoplay === true
  const autoplayMs = Math.max(1200, Math.min(60000, Number(d.autoplayMs ?? 5200) || 5200))
  const pauseOnHover = d.pauseOnHover !== false
  const hoveringRef = useRef(false)

  const getSlideEls = () => {
    const track = trackRef.current
    if (!track) return [] as HTMLElement[]
    return Array.from(track.querySelectorAll('[data-nb-slide="1"]')) as HTMLElement[]
  }

  const scrollToIndex = (idx: number) => {
    const els = getSlideEls()
    const el = els[idx]
    if (!el) return
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    } catch {
      el.scrollIntoView()
    }
  }

  const clampIndex = (n: number) => {
    if (!slides.length) return 0
    if (!loop && !infinite) return Math.max(0, Math.min(slides.length - 1, n))
    if (n < 0) return slides.length - 1
    if (n >= slides.length) return 0
    return n
  }

  const goTo = (n: number) => {
    const next = clampIndex(n)
    setActive(next)
    scrollToIndex(next)
  }
  const next = () => goTo(activeRef.current + 1)
  const prev = () => goTo(activeRef.current - 1)

  const applyCoverflowTransforms = () => {
    const track = trackRef.current
    if (!track) return
    const els = getSlideEls()
    if (!els.length) return
    const rect = track.getBoundingClientRect()
    const center = rect.left + rect.width / 2
    for (const el of els) {
      const r = el.getBoundingClientRect()
      const c = r.left + r.width / 2
      let dx = (c - center) / Math.max(1, rect.width / 2)
      dx = Math.max(-1, Math.min(1, dx))
      const abs = Math.abs(dx)
      const scale = 1 - abs * 0.12
      const rot = dx * 18
      const ty = abs * 6
      ;(el as HTMLElement).style.transform = `perspective(900px) translateY(${ty}px) rotateY(${rot}deg) scale(${scale})`
      ;(el as HTMLElement).style.transformOrigin = '50% 50%'
      ;(el as HTMLElement).style.transition = `transform ${transitionMs || 220}ms ${transitionEasing || 'ease-out'}`
      ;(el as HTMLElement).style.willChange = 'transform'
      ;(el as HTMLElement).style.zIndex = String(100 - Math.round(abs * 20))
    }
  }

  const getClosestIndexFromScroll = () => {
    const track = trackRef.current
    if (!track) return 0
    const els = getSlideEls()
    if (!els.length) return 0
    const rect = track.getBoundingClientRect()
    const center = rect.left + rect.width / 2
    let bestIdx = 0
    let bestDist = Infinity
    for (let i = 0; i < els.length; i++) {
      const r = els[i].getBoundingClientRect()
      const c = r.left + r.width / 2
      const dist = Math.abs(c - center)
      if (dist < bestDist) {
        bestDist = dist
        bestIdx = i
      }
    }
    return bestIdx
  }

  useEffect(() => {
    if (!isBrowser) return
    const track = trackRef.current
    if (!track) return
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = window.requestAnimationFrame(() => {
        raf = 0
        const idx = getClosestIndexFromScroll()
        if (idx !== activeRef.current) setActive(idx)
        applyCoverflowTransforms()
      })
    }
    track.addEventListener('scroll', onScroll, { passive: true })
    window.setTimeout(onScroll, 0)
    window.addEventListener('resize', onScroll)
    return () => {
      track.removeEventListener('scroll', onScroll as any)
      window.removeEventListener('resize', onScroll)
      if (raf) window.cancelAnimationFrame(raf)
    }
  }, [slides.length, cardWidth, isBrowser])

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
    lastAutoTickRef.current = Date.now()
    progressRef.current = 0
  }, [active])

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
          ref={rootRef}
          className="mt-10"
          data-nb-slider="1"
          data-nb-slider-kind="coverflow"
          data-nb-slider-loop={d.loop === true ? '1' : '0'}
          data-nb-slider-infinite={infinite ? '1' : '0'}
          data-nb-slider-card-width={String(cardWidth)}
          data-nb-slider-id={sliderId}
          data-nb-slider-keyboard={keyboard ? '1' : '0'}
          data-nb-slider-wheel={wheel ? '1' : '0'}
          data-nb-slider-drag={drag ? '1' : '0'}
          data-nb-slider-inertia={inertia ? '1' : '0'}
          data-nb-slider-snap={snapAfterDrag ? '1' : '0'}
          data-nb-slider-autoplay={autoplay ? '1' : '0'}
          data-nb-slider-autoplay-ms={String(autoplayMs)}
          data-nb-slider-pause-hover={pauseOnHover ? '1' : '0'}
          data-nb-slider-transition-ms={String(transitionMs)}
          data-nb-slider-transition-easing={transitionEasing}
          data-nb-slider-counter={showCounter ? '1' : '0'}
          data-nb-slider-progress={showAutoplayProgress ? '1' : '0'}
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
        >
          <div className="relative">
            <div
              ref={trackRef}
              className="flex gap-5 overflow-x-auto pb-4"
              style={{ scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch' as any }}
              data-nb-slider-track="1"
              onPointerDown={(e) => {
                if (!drag) return
                const track = trackRef.current
                if (!track) return
                const target = e.target as any
                if (target?.closest?.('a,button,input,textarea,select,[contenteditable="true"]')) return
                ;(track as any).__nbDrag = {
                  active: true,
                  pointerId: e.pointerId,
                  startX: e.clientX,
                  startScroll: track.scrollLeft,
                  lastX: e.clientX,
                  lastT: Date.now(),
                  v: 0,
                }
                try {
                  track.setPointerCapture(e.pointerId)
                } catch (e) {
                  void e
                }
              }}
              onPointerMove={(e) => {
                const track = trackRef.current
                if (!track) return
                const st = (track as any).__nbDrag
                if (!st?.active) return
                const dx = e.clientX - st.startX
                track.scrollLeft = st.startScroll - dx
                const now = Date.now()
                const dt = Math.max(1, now - st.lastT)
                const ddx = e.clientX - st.lastX
                st.v = (-ddx) / dt
                st.lastX = e.clientX
                st.lastT = now
              }}
              onPointerUp={() => {
                const track = trackRef.current
                if (!track) return
                const st = (track as any).__nbDrag
                if (!st?.active) return
                st.active = false
                const snap = () => {
                  if (!snapAfterDrag) return
                  const idx = getClosestIndexFromScroll()
                  goTo(idx)
                }
                if (!inertia) {
                  snap()
                  return
                }
                let v = Number(st.v || 0)
                let last = Date.now()
                const step = () => {
                  const now = Date.now()
                  const dt = Math.max(1, now - last)
                  last = now
                  v *= Math.pow(0.94, dt / 16)
                  if (Math.abs(v) < 0.02) {
                    snap()
                    return
                  }
                  track.scrollLeft += v * dt
                  window.requestAnimationFrame(step)
                }
                window.requestAnimationFrame(step)
              }}
              onWheel={(e) => {
                if (!wheel) return
                const track = trackRef.current
                if (!track) return
                if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return
                if (Math.abs(e.deltaY) < 2) return
                // вертикальное колесо превращаем в горизонтальный скролл
                e.preventDefault()
                e.stopPropagation()
                track.scrollLeft += e.deltaY
              }}
            >
              {slides.map((s: any, idx: number) => {
                const img = resolveAssetUrl(String(s?.image || ''))
                return (
                  <div
                    key={idx}
                    data-nb-slide="1"
                    data-nb-slide-index={idx}
                    className="shrink-0"
                    style={{ width: cardWidth, scrollSnapAlign: 'center' as any }}
                    onMouseDown={(e) => {
                      // кликом можно центровать карточку, не теряя выделение блока
                      e.stopPropagation()
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      goTo(idx)
                    }}
                  >
                    <div
                      className={`nb-media border border-black/5 shadow-nordic bg-white ${textPanelCardClass}`}
                      style={textPanelEnabled ? { background: textPanelBg, color: textPanelTextColor } : undefined}
                    >
                      <div className="aspect-[3/4] bg-slate-100 relative">
                        {img ? (
                          <img
                            src={img}
                              alt={resolveImageAlt(s, 'image', String(s?.title || `Обложка ${idx + 1}`))}
                            className="absolute inset-0 w-full h-full object-cover"
                            loading="lazy"
                            data-nb-media-kind="image"
                            data-nb-media-path={`slides.${idx}.image`}
                          />
                        ) : null}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/0" />
                        {s?.meta ? (
                          <div className="absolute left-4 top-4 inline-flex items-center px-3 py-1.5 rounded-full bg-white/85 text-night text-xs font-semibold shadow">
                            <EditableText
                              miniToolbar
                              as="span"
                              style={buildTextOverrideStyle(slideMetaOverrides)}
                              enabled={canInlineEdit}
                              dataNbOverrideKey="slideMeta"
                              value={String(s.meta)}
                              onCommit={(nextValue) => {
                                const nextSlides = [...slides]
                                const prevSlide = nextSlides[idx] || {}
                                nextSlides[idx] = { ...prevSlide, meta: nextValue }
                                onUpdate({ slides: nextSlides })
                              }}
                              onClick={selectOverrideElement('slideMeta')}
                            />
                          </div>
                        ) : null}
                      </div>
                      <div className="p-5">
                        {s?.title ? (
                          <EditableText
                            miniToolbar
                            as="div"
                            className={textPanelEnabled ? 'nb-h1 leading-snug' : `${skin.toneTitleClass} nb-h1 leading-snug`}
                            style={
                              textPanelEnabled
                                ? { ['--nb-font-size' as any]: slideTitleSize, ...buildTextOverrideStyle(slideTitleOverrides) }
                                : { ...skin.titleStyle, ['--nb-font-size' as any]: slideTitleSize, ...buildTextOverrideStyle(slideTitleOverrides) }
                            }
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
                            className={textPanelEnabled ? 'nb-h2 mt-2 leading-relaxed' : `${skin.toneMutedClass} nb-h2 mt-2 leading-relaxed`}
                            style={
                              textPanelEnabled
                                ? { color: textPanelMutedTextColor, ['--nb-font-size' as any]: slideSubtitleSize, ...buildTextOverrideStyle(slideSubtitleOverrides) }
                                : { ...skin.mutedStyle, ['--nb-font-size' as any]: slideSubtitleSize, ...buildTextOverrideStyle(slideSubtitleOverrides) }
                            }
                            enabled={canInlineEdit}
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
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {d.showArrows !== false ? (
              <div className="absolute -top-2 right-0 flex items-center gap-2">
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

          {(showCounter || (autoplay && showAutoplayProgress)) ? (
            <div className="mt-4 flex items-center justify-between gap-4">
              {showCounter ? (
                <div className="text-xs text-slate" data-nb-slider-counter aria-label="Слайд">
                  {active + 1} / {slides.length}
                </div>
              ) : (
                <div />
              )}

              {autoplay && showAutoplayProgress ? (
                <div className="ml-auto w-48 h-1 bg-black/10 rounded overflow-hidden" aria-hidden="true">
                  <div
                    className="h-full bg-black/60"
                    data-nb-slider-progress
                    style={{ width: `${Math.round(progressRef.current * 1000) / 10}%` }}
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          {d.showDots !== false ? (
            <div className="mt-6 flex items-center justify-center gap-2" aria-label="Навигация по обложкам">
              {slides.map((_x: any, dotIdx: number) => (
                <button
                  key={dotIdx}
                  type="button"
                  className={dotIdx === active ? 'h-2.5 w-2.5 rounded-full bg-black/55' : 'h-2.5 w-2.5 rounded-full bg-black/15 hover:bg-black/30'}
                  data-nb-slider-goto={dotIdx}
                  aria-label={`Обложка ${dotIdx + 1}`}
                  onMouseDown={stopUi}
                  onClick={(e) => {
                    stopUi(e)
                    goTo(dotIdx)
                  }}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
