import React from 'react'

interface HeroClassicProps {
  data: {
    title?: string
    subtitle?: string
    badge?: string
    showDivider?: boolean
    buttonText?: string
    buttonLink?: string
    showButton?: boolean
    backgroundColor?: string
    textAlign?: string
    minHeight?: string

    titleDesktopPx?: number
    titleMobilePx?: number
    subtitleDesktopPx?: number
    subtitleMobilePx?: number
  }
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''))
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function fluidClampPx(mobilePx: number, desktopPx: number): string {
  const min = mobilePx
  const max = desktopPx
  const delta = max - min
  if (!Number.isFinite(delta) || delta === 0) return `${min}px`
  // Linear interpolation between 375px (mobile) and 1200px (desktop)
  return `clamp(${min}px, calc(${min}px + ${delta} * ((100vw - 375px) / 825)), ${max}px)`
}

export default function HeroClassicRender({ data }: HeroClassicProps) {
  const {
    title = 'Война и Мир',
    subtitle = 'Роман-эпопея Льва Николаевича Толстого',
    badge = 'Том Первый',
    showDivider = true,
    buttonText = 'Начать чтение',
    buttonLink = '#',
    showButton = true,
    backgroundColor = 'snow',
    textAlign = 'center',
    minHeight = '80vh',

    titleDesktopPx = 128,
    titleMobilePx = 60,
    subtitleDesktopPx = 24,
    subtitleMobilePx = 20
  } = data

  const bgClasses = {
    snow: 'bg-snow',
    white: 'bg-white',
    pine: 'bg-pine text-white',
    night: 'bg-night text-white'
  }

  const alignClasses = {
    center: 'text-center items-center',
    left: 'text-left items-start',
    right: 'text-right items-end'
  }

  const isDark = backgroundColor === 'pine' || backgroundColor === 'night'

  const titleSize = fluidClampPx(
    clampNumber(titleMobilePx, 60, 18, 140),
    clampNumber(titleDesktopPx, 128, 24, 200)
  )
  const subtitleSize = fluidClampPx(
    clampNumber(subtitleMobilePx, 20, 10, 48),
    clampNumber(subtitleDesktopPx, 24, 10, 64)
  )

  return (
    <section 
      className={`
        flex flex-col justify-center px-6 py-20 
        ${bgClasses[backgroundColor as keyof typeof bgClasses] || 'bg-snow'}
      `}
      style={{ minHeight }}
    >
      <div className={`max-w-4xl mx-auto w-full flex flex-col ${alignClasses[textAlign as keyof typeof alignClasses]}`}>
        {badge && (
          <span className={`inline-block mb-8 font-sans text-xs font-medium tracking-[0.3em] uppercase ${isDark ? 'text-white/70' : 'text-slate'}`}>
            {badge}
          </span>
        )}
        
        <h1
          className="nb-h1 mb-8"
          style={{ ['--nb-font-size' as any]: titleSize, lineHeight: 0.9 }}
        >
          {title}
        </h1>
        
        {showDivider && (
          <div className={`w-24 h-px ${isDark ? 'bg-white/30' : 'bg-night/30'} ${textAlign === 'center' ? 'mx-auto' : ''} mb-8`}></div>
        )}
        
        <p
          className={`nb-h2 italic max-w-2xl leading-relaxed mb-12 ${isDark ? 'text-white/80' : 'text-slate'}`}
          style={{ ['--nb-font-size' as any]: subtitleSize }}
        >
          {subtitle}
        </p>
        
        {showButton && (
          <a 
            href={buttonLink}
            className={`inline-block px-10 py-4 ${isDark ? 'bg-white text-night' : 'bg-night text-white'} font-sans text-sm uppercase tracking-widest hover:opacity-90 transition-opacity duration-300`}
          >
            {buttonText}
          </a>
        )}
      </div>
    </section>
  )
}
