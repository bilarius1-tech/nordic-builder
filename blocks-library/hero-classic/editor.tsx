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
    textAlign?: string

    titleDesktopPx?: number
    titleMobilePx?: number
    subtitleDesktopPx?: number
    subtitleMobilePx?: number
  }
  layout?: {
    contentWidth: number
    contentWidthUnit: 'px' | 'vw' | '%'
    paddingTop: number
    paddingRight: number
    paddingBottom: number
    paddingLeft: number
    minHeight?: number
    heightUnit?: string
    background?: {
      type: 'color' | 'image' | 'gradient'
      color?: string
      image?: string
      imageFilter?: 'none' | 'darken' | 'lighten'
      imageOpacity?: number
      gradient?: {
        angle: number
        colorStart: string
        colorEnd: string
        startOpacity: number
        endOpacity: number
      }
    }
  }
  onUpdate?: (data: any) => void
  isSelected?: boolean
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
  return `clamp(${min}px, calc(${min}px + ${delta} * ((100vw - 375px) / 825)), ${max}px)`
}

export default function HeroClassicEditor({ data, layout, onUpdate, isSelected }: HeroClassicProps) {
  const {
    title = 'Война и Мир',
    subtitle = 'Роман-эпопея Льва Николаевича Толстого, описывающий русское общество в эпоху войн против Наполеона',
    badge = 'Том Первый',
    showDivider = true,
    buttonText = 'Начать чтение',
    showButton = true,
    textAlign = 'center',

    titleDesktopPx = 128,
    titleMobilePx = 60,
    subtitleDesktopPx = 24,
    subtitleMobilePx = 20
  } = data

  // Дефолтные значения layout
  const effectiveLayout = layout || {
    contentWidth: 1140,
    contentWidthUnit: 'px',
    paddingTop: 80,
    paddingRight: 20,
    paddingBottom: 80,
    paddingLeft: 20
  }

  const alignClasses = {
    center: 'text-center items-center',
    left: 'text-left items-start',
    right: 'text-right items-end'
  }

  // Формируем стили фона
  const getBackgroundStyle = (): React.CSSProperties => {
    const bg = effectiveLayout.background
    if (!bg) return { backgroundColor: '#ffffff' }

    switch (bg.type) {
      case 'color':
        return { backgroundColor: bg.color || '#ffffff' }
      
      case 'image':
        if (!bg.image) return { backgroundColor: '#ffffff' }
        const opacity = (bg.imageOpacity ?? 100) / 100
        const filter = bg.imageFilter === 'darken' 
          ? 'brightness(0.7)' 
          : bg.imageFilter === 'lighten' 
            ? 'brightness(1.3)' 
            : 'none'
        return {
          backgroundImage: `url(${bg.image})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          position: 'relative' as const,
          '--bg-opacity': opacity,
          '--bg-filter': filter
        }
      
      case 'gradient':
        if (!bg.gradient) return { backgroundColor: '#ffffff' }
        const { angle, colorStart, colorEnd, startOpacity, endOpacity } = bg.gradient
        const startColor = `${colorStart}${Math.round((startOpacity / 100) * 255).toString(16).padStart(2, '0')}`
        const endColor = `${colorEnd}${Math.round((endOpacity / 100) * 255).toString(16).padStart(2, '0')}`
        return {
          backgroundImage: `linear-gradient(${angle}deg, ${startColor}, ${endColor})`
        }
      
      default:
        return { backgroundColor: '#ffffff' }
    }
  }

  // Определяем тёмный ли фон для правильного цвета текста
  const isDarkBackground = () => {
    const bg = effectiveLayout.background
    if (!bg) return false
    if (bg.type === 'color' && bg.color) {
      const hex = bg.color.replace('#', '')
      const r = parseInt(hex.substr(0, 2), 16)
      const g = parseInt(hex.substr(2, 2), 16)
      const b = parseInt(hex.substr(4, 2), 16)
      const brightness = (r * 299 + g * 587 + b * 114) / 1000
      return brightness < 128
    }
    return false
  }

  const isDark = isDarkBackground()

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
        flex flex-col justify-center relative
        ${isSelected ? 'ring-2 ring-pine ring-inset' : ''}
        ${isDark ? 'text-white' : 'text-night'}
      `}
      style={{
        ...getBackgroundStyle(),
        paddingTop: `${effectiveLayout.paddingTop}px`,
        paddingRight: `${effectiveLayout.paddingRight}px`,
        paddingBottom: `${effectiveLayout.paddingBottom}px`,
        paddingLeft: `${effectiveLayout.paddingLeft}px`,
        minHeight: effectiveLayout.minHeight ? `${effectiveLayout.minHeight}px` : 'auto'
      }}
    >
      {/* Оверлей для изображения с прозрачностью */}
      {effectiveLayout.background?.type === 'image' && effectiveLayout.background.image && (
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url(${effectiveLayout.background.image})`,
            opacity: (effectiveLayout.background.imageOpacity ?? 100) / 100,
            filter: effectiveLayout.background.imageFilter === 'darken' 
              ? 'brightness(0.7)' 
              : effectiveLayout.background.imageFilter === 'lighten' 
                ? 'brightness(1.3)' 
                : 'none'
          }}
        />
      )}

      <div 
        className={`relative z-10 mx-auto w-full flex flex-col ${alignClasses[textAlign as keyof typeof alignClasses]}`}
        style={{
          maxWidth: effectiveLayout.contentWidthUnit === 'px' 
            ? `${effectiveLayout.contentWidth}px` 
            : `${effectiveLayout.contentWidth}${effectiveLayout.contentWidthUnit}`
        }}
      >
        {badge && (
          <span className={`inline-block mb-8 font-sans text-xs font-medium tracking-[0.3em] uppercase ${isDark ? 'text-white/70' : 'text-slate'}`}>
            {badge}
          </span>
        )}
        
        <h1 
          contentEditable
          suppressContentEditableWarning
          onBlur={(e) => onUpdate?.({ ...data, title: e.currentTarget.textContent })}
          className="nb-h1 mb-8 outline-none focus:ring-2 focus:ring-pine/50 rounded px-2"
          style={{ ['--nb-font-size' as any]: titleSize, lineHeight: 0.9 }}
        >
          {title}
        </h1>
        
        {showDivider && (
          <div className={`w-24 h-px ${isDark ? 'bg-white/30' : 'bg-night/30'} ${textAlign === 'center' ? 'mx-auto' : ''} mb-8`}></div>
        )}
        
        <p 
          contentEditable
          suppressContentEditableWarning
          onBlur={(e) => onUpdate?.({ ...data, subtitle: e.currentTarget.textContent })}
          className={`nb-h2 italic max-w-2xl leading-relaxed mb-12 outline-none focus:ring-2 focus:ring-pine/50 rounded px-2 ${isDark ? 'text-white/80' : 'text-slate'}`}
          style={{ ['--nb-font-size' as any]: subtitleSize }}
        >
          {subtitle}
        </p>
        
        {showButton && (
          <button className={`px-10 py-4 ${isDark ? 'bg-white text-night' : 'bg-night text-white'} font-sans text-sm uppercase tracking-widest hover:opacity-90 transition-opacity duration-300`}>
            {buttonText}
          </button>
        )}
      </div>
    </section>
  )
}