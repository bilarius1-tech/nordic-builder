import { useEffect, useState } from 'react'
import type { ProtoViewMode } from '@/proto/registry'
import NbIcon from '@/components/UI/NbIcon'

export type HeroSwissType01Data = {
  title: string
  subtitle: string
  kicker: string
  primaryButton: string
  primaryHref: string
  mediaSrc: string
}

export function getHeroSwissType01DefaultData(): HeroSwissType01Data {
  return {
    title: 'DESIGN\nSYSTEM',
    subtitle: '01 // INTERNATIONAL TYPOGRAPHIC STYLE. MODULAR GRID. EXTREME SCALE.',
    kicker: 'NORDIC BUILDER',
    primaryButton: 'EXPLORE',
    primaryHref: '/editor',
    mediaSrc: '/1.jpg',
  }
}

function useParallax(enabled: boolean) {
  const [offsetY, setOffsetY] = useState(0)

  useEffect(() => {
    if (!enabled) {
      setOffsetY(0)
      return
    }

    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (mediaQuery?.matches) {
      setOffsetY(0)
      return
    }

    // Disable on mobile by default (using window width as a proxy for mobile device)
    if (window.innerWidth < 768) {
      setOffsetY(0)
      return
    }

    let rafId: number | null = null
    const handleScroll = () => {
      if (rafId != null) return
      rafId = window.requestAnimationFrame(() => {
        rafId = null
        setOffsetY(window.scrollY)
      })
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll() // Initial call
    
    return () => {
      window.removeEventListener('scroll', handleScroll)
      if (rafId != null) window.cancelAnimationFrame(rafId)
    }
  }, [enabled])

  return offsetY
}

// V1: Strict grid, white background, black text
export function HeroSwissType01V1(props: { data: HeroSwissType01Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  // viewMode is only used to disable heavy effects if needed, but parallax is already disabled on mobile via window width
  const offsetY = useParallax(viewMode !== 'mobile')

  return (
    <section className="bg-white min-h-screen flex flex-col relative overflow-hidden border-b border-light-gray">
      {/* Modular Grid Background */}
      <div className="absolute inset-0 pointer-events-none grid grid-cols-2 md:grid-cols-4 lg:grid-cols-12 gap-0">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="border-r border-light-gray/50 h-full hidden md:block first:block" />
        ))}
      </div>
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between">
        <div className="border-b border-light-gray/50 w-full h-1/3" />
        <div className="border-b border-light-gray/50 w-full h-1/3" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col justify-between p-6 md:p-12 max-w-[1600px] mx-auto w-full">
        {/* Top Bar */}
        <div className="flex flex-col md:flex-row justify-between items-start gap-4">
          <div className="text-xs font-bold tracking-[0.2em] text-night uppercase">
            {data.kicker}
          </div>
          <div className="font-mono text-sm text-slate max-w-xs md:text-right">
            {data.subtitle}
          </div>
        </div>

        {/* Massive Typography with Parallax */}
        <div className="flex-1 flex items-center justify-center my-20">
          <h1 
            className="text-night font-black tracking-tighter leading-[0.8] uppercase whitespace-pre-line text-center"
            style={{ 
              fontSize: 'clamp(4rem, 18vw, 20rem)',
              transform: `translateY(${offsetY * 0.4}px)`
            }}
          >
            {data.title}
          </h1>
        </div>

        {/* Bottom Bar */}
        <div className="flex justify-between items-end">
          <div className="w-16 h-16 md:w-24 md:h-24 border border-light-gray flex items-center justify-center rounded-full bg-white">
            <NbIcon icon="lucide:arrow-down-right" className="w-6 h-6 md:w-8 md:h-8 text-night" />
          </div>
          <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
        </div>
      </div>
    </section>
  )
}

// V2: Inversion (black background), accent line
export function HeroSwissType01V2(props: { data: HeroSwissType01Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const offsetY = useParallax(viewMode !== 'mobile')

  return (
    <section className="bg-night min-h-screen flex flex-col relative overflow-hidden">
      {/* Modular Grid Background - Dark */}
      <div className="absolute inset-0 pointer-events-none grid grid-cols-2 md:grid-cols-4 lg:grid-cols-12 gap-0 opacity-20">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="border-r border-white h-full hidden md:block first:block" />
        ))}
      </div>

      <div className="relative z-10 flex-1 flex flex-col justify-between p-6 md:p-12 max-w-[1600px] mx-auto w-full">
        {/* Top Bar */}
        <div className="flex flex-col-reverse md:flex-row justify-between items-start gap-4">
          <div className="font-mono text-sm text-white/60 max-w-xs">
            {data.subtitle}
          </div>
          <div className="text-xs font-bold tracking-[0.2em] text-white uppercase">
            {data.kicker}
          </div>
        </div>

        {/* Massive Typography with Parallax */}
        <div className="flex-1 flex flex-col justify-center my-20 relative">
          {/* Accent Line behind text */}
          <div className="absolute left-0 right-0 h-2 bg-white/10 top-1/2 -translate-y-1/2 z-0" />
          
          <h1 
            className="text-white font-black tracking-tighter leading-[0.8] uppercase whitespace-pre-line relative z-10 mix-blend-difference"
            style={{ 
              fontSize: 'clamp(4rem, 18vw, 20rem)',
              transform: `translateY(${offsetY * 0.3}px)`
            }}
          >
            {data.title}
          </h1>
        </div>

        {/* Bottom Bar */}
        <div className="flex justify-start items-end">
          <a href={data.primaryHref} className="global-button bg-white text-night hover:bg-white/90" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
            <NbIcon icon="lucide:arrow-right" className="ml-2" />
          </a>
        </div>
      </div>
    </section>
  )
}

// V3: Text over video (image placeholder), mix-blend-mode
export function HeroSwissType01V3(props: { data: HeroSwissType01Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const offsetY = useParallax(viewMode !== 'mobile')

  return (
    <section className="bg-night min-h-screen flex flex-col relative overflow-hidden">
      {/* Background Media */}
      <div className="absolute inset-0 z-0">
        <img 
          src={data.mediaSrc} 
          alt="Background" 
          className="w-full h-full object-cover opacity-60 grayscale"
        />
        <div className="absolute inset-0 bg-night/40 mix-blend-multiply" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col justify-between p-6 md:p-12 max-w-[1600px] mx-auto w-full">
        {/* Top Bar */}
        <div className="flex flex-col md:flex-row justify-between items-start gap-4">
          <div className="text-xs font-bold tracking-[0.2em] text-white uppercase">
            {data.kicker}
          </div>
          <a href={data.primaryHref} className="global-button bg-white text-night hover:bg-white/90" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
        </div>

        {/* Massive Typography with Parallax & Mix Blend Mode */}
        <div className="flex-1 flex items-center justify-center my-20">
          <h1 
            className="text-white font-black tracking-tighter leading-[0.8] uppercase whitespace-pre-line text-center mix-blend-overlay"
            style={{ 
              fontSize: 'clamp(4rem, 20vw, 22rem)',
              transform: `translateY(${offsetY * 0.5}px)`
            }}
          >
            {data.title}
          </h1>
        </div>

        {/* Bottom Bar */}
        <div className="flex justify-end items-end">
          <div className="font-mono text-sm text-white/80 max-w-sm md:text-right bg-night/50 p-4 backdrop-blur-sm">
            {data.subtitle}
          </div>
        </div>
      </div>
    </section>
  )
}
