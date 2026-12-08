import { useEffect, useRef, useState } from 'react'
import type { ProtoViewMode } from '@/proto/registry'
import NbIcon from '@/components/UI/NbIcon'

export type HeroKineticScroll01Data = {
  kicker: string
  titleLine1: string
  titleLine2: string
  titleLine3: string
  altTitleLine1: string
  altTitleLine2: string
  altTitleLine3: string
  subtitle: string
  primaryButton: string
  primaryHref: string
}

export function getHeroKineticScroll01DefaultData(): HeroKineticScroll01Data {
  return {
    kicker: 'NORDIC BUILDER / KINETIC',
    titleLine1: 'ДВИЖЕНИЕ',
    titleLine2: 'СОЗДАЕТ',
    titleLine3: 'ЭМОЦИЮ',
    altTitleLine1: 'СТАТИКА',
    altTitleLine2: 'ОСТАЛАСЬ',
    altTitleLine3: 'В ПРОШЛОМ',
    subtitle: 'Интерактивный опыт, который удерживает внимание с первых секунд. Скролл — это не просто навигация, это часть истории.',
    primaryButton: 'Начать проект',
    primaryHref: '/editor',
  }
}

// Custom hook to track scroll progress within a specific container
function useScrollProgress(ref: React.RefObject<HTMLElement | null>, disabled: boolean) {
  const [progress, setProgress] = useState(disabled ? 1 : 0)

  useEffect(() => {
    if (disabled) {
      setProgress(1)
      return
    }

    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (mediaQuery?.matches) {
      setProgress(1)
      return
    }

    let rafId: number | null = null
    const handleScroll = () => {
      if (rafId != null) return
      rafId = window.requestAnimationFrame(() => {
        rafId = null
        if (!ref.current) return
        const rect = ref.current.getBoundingClientRect()
        const windowHeight = window.innerHeight
        
        // Total scrollable distance is element height - window height
        const totalScroll = rect.height - windowHeight
        // Current scrolled distance is how far the top of the element is above the viewport
        const currentScroll = -rect.top
        
        if (currentScroll <= 0) {
          setProgress(0)
        } else if (currentScroll >= totalScroll) {
          setProgress(1)
        } else {
          setProgress(currentScroll / totalScroll)
        }
      })
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })
    handleScroll() // init

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
      if (rafId != null) window.cancelAnimationFrame(rafId)
    }
  }, [ref, disabled])

  return progress
}

// Badge to indicate JS requirement for export
function JsRequiredBadge() {
  return (
    <div className="absolute top-6 right-6 z-50 px-3 py-1 bg-night text-white text-[10px] font-mono uppercase tracking-widest rounded-sm flex items-center gap-2">
      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse motion-reduce:animate-none"></span>
      JS Runtime Required
    </div>
  )
}

function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  useEffect(() => {
    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mediaQuery?.matches ?? false)
    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mediaQuery?.addEventListener('change', listener)
    return () => mediaQuery?.removeEventListener('change', listener)
  }, [])
  return prefersReducedMotion
}

// V1: Простой fade-out при скролле (opacity)
export function HeroKineticScroll01V1(props: { data: HeroKineticScroll01Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const disableScroll = viewMode === 'mobile'
  const prefersReducedMotion = usePrefersReducedMotion()
  const isStatic = disableScroll || prefersReducedMotion
  
  const containerRef = useRef<HTMLElement>(null)
  const progress = useScrollProgress(containerRef, isStatic)

  // Calculate animations
  const titleOpacity = Math.max(0, 1 - progress * 2)
  const titleTranslateY = progress * -100 // moves up
  
  const subtitleOpacity = Math.min(1, Math.max(0, (progress - 0.3) * 2))
  const subtitleTranslateY = Math.max(0, 50 - progress * 100) // moves up from bottom

  if (isStatic) {
    return (
      <section className="bg-white relative min-h-screen flex flex-col justify-center items-center border-b border-light-gray py-24">
        <div className="absolute top-8 left-8">
          <div className="text-xs font-bold tracking-[0.2em] text-slate uppercase">
            {data.kicker}
          </div>
        </div>
        <div className="flex flex-col items-center justify-center mb-12">
          <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.85] uppercase text-center" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 10vw, 9rem)' }}>
            <div>{data.titleLine1}</div>
            <div>{data.titleLine2}</div>
            <div>{data.titleLine3}</div>
          </h1>
        </div>
        <div className="flex flex-col items-center justify-center">
          <p className="nb-h2 text-night max-w-2xl text-center mb-10 px-6" style={{ ['--nb-font-size' as any]: 'clamp(1.1rem, 3vw, 2rem)' }}>
            {data.subtitle}
          </p>
          <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
        </div>
      </section>
    )
  }

  return (
    <section ref={containerRef} className="bg-white relative" style={{ height: '200vh' }}>
      <JsRequiredBadge />
      
      <div className="sticky top-0 h-screen overflow-hidden flex flex-col justify-center items-center border-b border-light-gray">
        <div className="absolute top-8 left-8">
          <div className="text-xs font-bold tracking-[0.2em] text-slate uppercase">
            {data.kicker}
          </div>
        </div>

        {/* Initial Title (Fades out and moves up) */}
        <div 
          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
          style={{ 
            opacity: titleOpacity, 
            transform: `translateY(${titleTranslateY}px)`,
            transition: 'opacity 0.1s, transform 0.1s'
          }}
        >
          <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.85] uppercase text-center" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 10vw, 9rem)' }}>
            <div>{data.titleLine1}</div>
            <div>{data.titleLine2}</div>
            <div>{data.titleLine3}</div>
          </h1>
        </div>

        {/* Subtitle & CTA (Fades in and moves up) */}
        <div 
          className="absolute inset-0 flex flex-col items-center justify-center"
          style={{ 
            opacity: subtitleOpacity, 
            transform: `translateY(${subtitleTranslateY}px)`,
            transition: 'opacity 0.1s, transform 0.1s',
            pointerEvents: subtitleOpacity > 0.5 ? 'auto' : 'none'
          }}
        >
          <p className="nb-h2 text-night max-w-2xl text-center mb-10 px-6" style={{ ['--nb-font-size' as any]: 'clamp(1.1rem, 3vw, 2rem)' }}>
            {data.subtitle}
          </p>
          <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-50" style={{ opacity: Math.max(0, 1 - progress * 4) }}>
          <div className="text-[10px] font-mono uppercase tracking-widest text-slate">Scroll</div>
          <div className="w-[1px] h-12 bg-slate relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1/2 bg-night animate-pulse" />
          </div>
        </div>
      </div>
    </section>
  )
}

// V2: Текст меняется на другой (crossfade) при достижении 50% скролла
export function HeroKineticScroll01V2(props: { data: HeroKineticScroll01Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const disableScroll = viewMode === 'mobile'
  const prefersReducedMotion = usePrefersReducedMotion()
  const isStatic = disableScroll || prefersReducedMotion
  
  const containerRef = useRef<HTMLElement>(null)
  const progress = useScrollProgress(containerRef, isStatic)

  // Calculate animations
  const isSecondPhase = progress > 0.5
  const phaseProgress = isSecondPhase ? (progress - 0.5) * 2 : progress * 2

  const title1Opacity = isSecondPhase ? 0 : 1 - phaseProgress
  const title2Opacity = isSecondPhase ? phaseProgress : 0
  
  const scale1 = 1 + phaseProgress * 0.2
  const scale2 = 0.8 + phaseProgress * 0.2

  if (isStatic) {
    return (
      <section className="bg-night relative min-h-screen flex flex-col justify-center items-center py-24">
        <div className="absolute top-8 left-8">
          <div className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
            {data.kicker}
          </div>
        </div>
        <div className="flex flex-col items-center justify-center mb-16">
          <h1 className="nb-h1 text-white font-black tracking-tighter leading-[0.85] uppercase text-center" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 9vw, 8rem)' }}>
            <div>{data.altTitleLine1}</div>
            <div className="text-white/40">{data.altTitleLine2}</div>
            <div>{data.altTitleLine3}</div>
          </h1>
        </div>
        <div className="flex flex-col items-center">
          <a href={data.primaryHref} className="global-button bg-white text-night hover:bg-white/90" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
            <NbIcon icon="lucide:arrow-right" className="ml-2 w-4 h-4" />
          </a>
        </div>
      </section>
    )
  }

  return (
    <section ref={containerRef} className="bg-night relative" style={{ height: '250vh' }}>
      <JsRequiredBadge />
      
      <div className="sticky top-0 h-screen overflow-hidden flex flex-col justify-center items-center">
        <div className="absolute top-8 left-8">
          <div className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
            {data.kicker}
          </div>
        </div>

        {/* Text A */}
        <div 
          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
          style={{ 
            opacity: title1Opacity, 
            transform: `scale(${scale1})`,
            transition: 'opacity 0.1s, transform 0.1s'
          }}
        >
          <h1 className="nb-h1 text-white font-black tracking-tighter leading-[0.85] uppercase text-center" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 9vw, 8rem)' }}>
            <div>{data.titleLine1}</div>
            <div className="text-white/40">{data.titleLine2}</div>
            <div>{data.titleLine3}</div>
          </h1>
        </div>

        {/* Text B */}
        <div 
          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
          style={{ 
            opacity: title2Opacity, 
            transform: `scale(${scale2})`,
            transition: 'opacity 0.1s, transform 0.1s'
          }}
        >
          <h1 className="nb-h1 text-white font-black tracking-tighter leading-[0.85] uppercase text-center" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 9vw, 8rem)' }}>
            <div>{data.altTitleLine1}</div>
            <div className="text-white/40">{data.altTitleLine2}</div>
            <div>{data.altTitleLine3}</div>
          </h1>
        </div>

        {/* Final CTA */}
        <div 
          className="absolute bottom-16 left-1/2 -translate-x-1/2 flex flex-col items-center"
          style={{ 
            opacity: isSecondPhase ? phaseProgress : 0,
            transform: `translateY(${isSecondPhase ? (1 - phaseProgress) * 20 : 20}px)`,
            transition: 'opacity 0.1s, transform 0.1s',
            pointerEvents: isSecondPhase && phaseProgress > 0.8 ? 'auto' : 'none'
          }}
        >
          <a href={data.primaryHref} className="global-button bg-white text-night hover:bg-white/90" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
            <NbIcon icon="lucide:arrow-right" className="ml-2 w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  )
}

// V3: Буквы/слова разлетаются в стороны (transform: translateY/X + opacity)
export function HeroKineticScroll01V3(props: { data: HeroKineticScroll01Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const disableScroll = viewMode === 'mobile'
  const prefersReducedMotion = usePrefersReducedMotion()
  const isStatic = disableScroll || prefersReducedMotion
  
  const containerRef = useRef<HTMLElement>(null)
  const progress = useScrollProgress(containerRef, isStatic)

  // Calculate animations for 3 lines flying apart
  // Line 1: goes up and left
  const l1X = progress * -200
  const l1Y = progress * -300
  const l1R = progress * -15 // rotation
  
  // Line 2: goes right
  const l2X = progress * 300
  const l2Y = progress * 50
  const l2R = progress * 10
  
  // Line 3: goes down and left
  const l3X = progress * -100
  const l3Y = progress * 300
  const l3R = progress * -5

  const textOpacity = Math.max(0, 1 - progress * 1.5)
  const contentOpacity = Math.min(1, Math.max(0, (progress - 0.4) * 2))

  if (isStatic) {
    return (
      <section className="bg-snow relative min-h-screen flex flex-col justify-center items-center border-b border-light-gray py-24">
        <div className="flex flex-col items-center justify-center bg-white/80 backdrop-blur-md p-8 rounded-2xl">
          <div className="max-w-3xl mx-auto px-6 text-center">
            <div className="w-16 h-16 mx-auto bg-night rounded-full flex items-center justify-center mb-8 shadow-nordic-lg">
              <NbIcon icon="lucide:zap" className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-3xl md:text-5xl font-black text-night tracking-tight mb-6">
              {data.altTitleLine1} {data.altTitleLine2}
            </h2>
            <p className="text-lg md:text-xl text-slate leading-relaxed mb-10">
              {data.subtitle}
            </p>
            <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
              {data.primaryButton}
            </a>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section ref={containerRef} className="bg-snow relative" style={{ height: '300vh' }}>
      <JsRequiredBadge />
      
      <div className="sticky top-0 h-screen overflow-hidden flex flex-col justify-center items-center border-b border-light-gray">
        
        {/* Flying Typography */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ opacity: textOpacity }}>
          <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.85] uppercase text-center" style={{ ['--nb-font-size' as any]: 'clamp(4rem, 11vw, 10rem)' }}>
            <div style={{ transform: `translate(${l1X}px, ${l1Y}px) rotate(${l1R}deg)`, transition: 'transform 0.1s' }}>
              {data.titleLine1}
            </div>
            <div style={{ transform: `translate(${l2X}px, ${l2Y}px) rotate(${l2R}deg)`, transition: 'transform 0.1s' }}>
              {data.titleLine2}
            </div>
            <div style={{ transform: `translate(${l3X}px, ${l3Y}px) rotate(${l3R}deg)`, transition: 'transform 0.1s' }}>
              {data.titleLine3}
            </div>
          </h1>
        </div>

        {/* Revealing Content */}
        <div 
          className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-md"
          style={{ 
            opacity: contentOpacity,
            transition: 'opacity 0.1s',
            pointerEvents: contentOpacity > 0.5 ? 'auto' : 'none'
          }}
        >
          <div className="max-w-3xl mx-auto px-6 text-center" style={{ transform: `translateY(${(1 - contentOpacity) * 50}px)`, transition: 'transform 0.1s' }}>
            <div className="w-16 h-16 mx-auto bg-night rounded-full flex items-center justify-center mb-8 shadow-nordic-lg">
              <NbIcon icon="lucide:zap" className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-3xl md:text-5xl font-black text-night tracking-tight mb-6">
              {data.altTitleLine1} {data.altTitleLine2}
            </h2>
            <p className="text-lg md:text-xl text-slate leading-relaxed mb-10">
              {data.subtitle}
            </p>
            <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
              {data.primaryButton}
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
