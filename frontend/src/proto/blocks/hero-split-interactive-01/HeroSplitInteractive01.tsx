import type { ProtoViewMode } from '@/proto/registry'
import NbIcon from '@/components/UI/NbIcon'

export type HeroSplitInteractive01Data = {
  kicker: string
  title: string
  subtitle: string
  primaryButton: string
  primaryHref: string
  secondaryButton: string
  secondaryHref: string
  mediaSrc: string
  mediaAlt: string
}

export function getHeroSplitInteractive01DefaultData(): HeroSplitInteractive01Data {
  return {
    kicker: 'NORDIC BUILDER / EDITORIAL',
    title: 'Искусство\nсоздавать\nцифровое',
    subtitle: 'Мы верим, что каждый пиксель имеет значение. Интерактивный дизайн, который вовлекает с первой секунды.',
    primaryButton: 'Начать проект',
    primaryHref: '/editor',
    secondaryButton: 'Смотреть портфолио',
    secondaryHref: '/portfolio',
    mediaSrc: '/1.jpg',
    mediaAlt: 'Editorial Fashion',
  }
}

// V1: Статичный сплит 50/50, без анимации (Editorial / Fashion)
export function HeroSplitInteractive01V1(props: { data: HeroSplitInteractive01Data; viewMode: ProtoViewMode }) {
  const { data } = props

  return (
    <section className="bg-white min-h-screen flex flex-col md:flex-row border-b border-light-gray">
      {/* Left Panel: Text */}
      <div className="w-full md:w-1/2 min-h-[60vh] md:min-h-0 flex flex-col justify-center p-8 md:p-16 lg:p-24 border-b md:border-b-0 md:border-r border-light-gray">
        <div className="mb-auto">
          <div className="text-xs font-bold tracking-[0.2em] text-slate uppercase">
            {data.kicker}
          </div>
        </div>
        
        <div className="my-12">
          <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.9] uppercase whitespace-pre-line mb-8" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 6vw, 5.5rem)' }}>
            {data.title}
          </h1>
          <p className="nb-h2 text-slate max-w-md leading-relaxed text-lg">
            {data.subtitle}
          </p>
        </div>

        <div className="mt-auto flex flex-col sm:flex-row gap-4">
          <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
          <a href={data.secondaryHref} className="global-button" data-variant="secondary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.secondaryButton}
          </a>
        </div>
      </div>

      {/* Right Panel: Media */}
      <div className="w-full md:w-1/2 min-h-[50vh] md:min-h-0 bg-snow relative overflow-hidden">
        <img 
          src={data.mediaSrc} 
          alt={data.mediaAlt} 
          className="absolute inset-0 w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700 motion-reduce:transition-none motion-reduce:grayscale-0"
          loading="lazy"
        />
      </div>
    </section>
  )
}

// V2: Плавная анимация ширины (transition: flex 0.5s)
export function HeroSplitInteractive01V2(props: { data: HeroSplitInteractive01Data; viewMode: ProtoViewMode }) {
  const { data } = props

  return (
    <section className="bg-white min-h-screen flex flex-col md:flex-row border-b border-light-gray split-container-v2">
      <style>{`
        @media (min-width: 768px) {
          .split-panel-v2 {
            transition: flex 0.6s cubic-bezier(0.25, 1, 0.5, 1);
            flex: 1;
          }
          .split-container-v2:hover .split-panel-v2:not(:hover) {
            flex: 0.7;
          }
          .split-container-v2:hover .split-panel-v2:hover {
            flex: 1.3;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .split-panel-v2 {
            transition: none !important;
          }
          .split-container-v2:hover .split-panel-v2:not(:hover),
          .split-container-v2:hover .split-panel-v2:hover {
            flex: 1 !important;
          }
        }
      `}</style>

      {/* Left Panel: Text */}
      <div className="split-panel-v2 w-full md:w-1/2 min-h-[60vh] md:min-h-0 flex flex-col justify-center p-8 md:p-16 lg:p-24 border-b md:border-b-0 md:border-r border-light-gray bg-white relative z-10">
        <div className="mb-auto">
          <div className="text-xs font-bold tracking-[0.2em] text-slate uppercase">
            {data.kicker}
          </div>
        </div>
        
        <div className="my-12">
          <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.9] uppercase whitespace-pre-line mb-8" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 6vw, 5.5rem)' }}>
            {data.title}
          </h1>
          <p className="nb-h2 text-slate max-w-md leading-relaxed text-lg">
            {data.subtitle}
          </p>
        </div>

        <div className="mt-auto flex flex-col sm:flex-row gap-4">
          <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
        </div>
      </div>

      {/* Right Panel: Media */}
      <div className="split-panel-v2 w-full md:w-1/2 min-h-[50vh] md:min-h-0 bg-snow relative overflow-hidden">
        <img 
          src={data.mediaSrc} 
          alt={data.mediaAlt} 
          className="absolute inset-0 w-full h-full object-cover"
          loading="lazy"
        />
        {/* Overlay to show interaction hint */}
        <div className="absolute inset-0 bg-night/10 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-500 motion-reduce:transition-none motion-reduce:opacity-100 md:motion-reduce:opacity-0">
          <div className="w-16 h-16 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-nordic-lg">
            <NbIcon icon="lucide:maximize-2" className="w-6 h-6 text-night" />
          </div>
        </div>
      </div>
    </section>
  )
}

// V3: Анимация + смена прозрачности (неактивная часть 50% opacity)
export function HeroSplitInteractive01V3(props: { data: HeroSplitInteractive01Data; viewMode: ProtoViewMode }) {
  const { data } = props

  return (
    <section className="bg-night min-h-screen flex flex-col md:flex-row split-container-v3">
      <style>{`
        @media (min-width: 768px) {
          .split-panel-v3 {
            transition: flex 0.7s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.7s ease, filter 0.7s ease;
            flex: 1;
          }
          .split-container-v3:hover .split-panel-v3:not(:hover) {
            flex: 0.6;
            opacity: 0.4;
            filter: grayscale(100%);
          }
          .split-container-v3:hover .split-panel-v3:hover {
            flex: 1.4;
            opacity: 1;
            filter: grayscale(0%);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .split-panel-v3 {
            transition: none !important;
          }
          .split-container-v3:hover .split-panel-v3:not(:hover),
          .split-container-v3:hover .split-panel-v3:hover {
            flex: 1 !important;
            opacity: 1 !important;
            filter: grayscale(0%) !important;
          }
        }
      `}</style>

      {/* Left Panel: Text */}
      <div className="split-panel-v3 w-full md:w-1/2 min-h-[60vh] md:min-h-0 flex flex-col justify-center p-8 md:p-16 lg:p-24 border-b md:border-b-0 md:border-r border-white/10 bg-night relative z-10">
        <div className="mb-auto">
          <div className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
            {data.kicker}
          </div>
        </div>
        
        <div className="my-12">
          <h1 className="nb-h1 text-white font-black tracking-tighter leading-[0.9] uppercase whitespace-pre-line mb-8" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 7vw, 6rem)' }}>
            {data.title}
          </h1>
          <p className="nb-h2 text-white/70 max-w-md leading-relaxed text-lg">
            {data.subtitle}
          </p>
        </div>

        <div className="mt-auto flex flex-col sm:flex-row gap-4">
          <a href={data.primaryHref} className="global-button bg-white text-night hover:bg-white/90" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
            <NbIcon icon="lucide:arrow-right" className="ml-2 w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Right Panel: Media */}
      <div className="split-panel-v3 w-full md:w-1/2 min-h-[50vh] md:min-h-0 bg-night relative overflow-hidden">
        <img 
          src={data.mediaSrc} 
          alt={data.mediaAlt} 
          className="absolute inset-0 w-full h-full object-cover opacity-80"
          loading="lazy"
        />
        {/* Subtle overlay for text readability without gradients */}
        <div className="absolute inset-0 bg-night/30 pointer-events-none" />
        
        <div className="absolute bottom-8 left-8 right-8 flex justify-between items-end pointer-events-none">
          <div className="text-white/80 font-mono text-sm uppercase tracking-widest">
            Interactive Media
          </div>
          <div className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center backdrop-blur-md">
            <NbIcon icon="lucide:play" className="w-4 h-4 text-white" />
          </div>
        </div>
      </div>
    </section>
  )
}
