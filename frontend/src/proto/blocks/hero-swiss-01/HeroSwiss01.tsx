import type { ProtoViewMode } from '@/proto/registry'
import NbIcon from '@/components/UI/NbIcon'

export type HeroSwissData = {
  kicker: string
  titleLine1: string
  titleLine2: string
  titleLine3: string
  subtitle: string
  primaryButton: string
  primaryHref: string
  imageSrc: string
  imageAlt: string
}

export function getHeroSwissDefaultData(): HeroSwissData {
  return {
    kicker: 'NORDIC BUILDER / 2026',
    titleLine1: 'МЕНЬШЕ',
    titleLine2: 'ЗНАЧИТ',
    titleLine3: 'БОЛЬШЕ',
    subtitle: 'Экстремальный контраст масштабов и бескомпромиссная типографика. Дизайн, который говорит сам за себя, оставляя пространство для главного.',
    primaryButton: 'Начать проект',
    primaryHref: '/editor',
    imageSrc: '/1.jpg',
    imageAlt: 'Швейцарский минимализм',
  }
}

// Общие стили для анимации появления (Clip-path / Overflow reveal)
const revealStyles = `
  @keyframes reveal-up {
    0% { transform: translateY(110%); opacity: 0; }
    100% { transform: translateY(0); opacity: 1; }
  }
  .animate-reveal {
    animation: reveal-up 1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    transform: translateY(110%);
    opacity: 0;
  }
  .delay-100 { animation-delay: 100ms; }
  .delay-200 { animation-delay: 200ms; }
  .delay-300 { animation-delay: 300ms; }
  .delay-400 { animation-delay: 400ms; }
  .delay-500 { animation-delay: 500ms; }
  
  @media (prefers-reduced-motion: reduce) {
    .animate-reveal {
      animation: none !important;
      transform: none !important;
      opacity: 1 !important;
    }
  }
`

// V1: Pure Swiss (Extreme Scale, Bottom Right Subtitle)
export function HeroSwissV1(props: { data: HeroSwissData; viewMode: ProtoViewMode }) {
  const { data } = props

  return (
    <section className="bg-white min-h-[90vh] flex flex-col relative">
      <style>{revealStyles}</style>
      
      {/* Неявные линии выравнивания (Architectural Grid) */}
      <div className="absolute inset-0 pointer-events-none flex justify-between px-6 max-w-[1400px] mx-auto w-full">
        <div className="w-[1px] h-full bg-light-gray/50"></div>
        <div className="w-[1px] h-full bg-light-gray/50 hidden md:block"></div>
        <div className="w-[1px] h-full bg-light-gray/50 hidden lg:block"></div>
        <div className="w-[1px] h-full bg-light-gray/50"></div>
      </div>

      <div className="flex-1 flex flex-col max-w-[1400px] mx-auto w-full px-6 py-12 md:py-16 relative z-10">
        
        {/* Top: Kicker */}
        <div className="overflow-hidden mb-auto">
          <div className="text-xs font-bold tracking-[0.2em] text-night uppercase animate-reveal">
            {data.kicker}
          </div>
        </div>

        {/* Middle: Massive Typography (70% of visual weight) */}
        <div className="flex flex-col justify-center my-16 md:my-24">
          <div className="overflow-hidden">
            <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.85] uppercase animate-reveal delay-100" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 12vw, 11rem)' }}>
              {data.titleLine1}
            </h1>
          </div>
          <div className="overflow-hidden">
            <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.85] uppercase animate-reveal delay-200 ml-0 md:ml-[10%]" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 12vw, 11rem)' }}>
              {data.titleLine2}
            </h1>
          </div>
          <div className="overflow-hidden">
            <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.85] uppercase animate-reveal delay-300 ml-0 md:ml-[20%]" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 12vw, 11rem)' }}>
              {data.titleLine3}
            </h1>
          </div>
        </div>

        {/* Bottom: Compact Subtitle & Button in the corner */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end mt-auto">
          <div className="col-span-1 md:col-span-4 md:col-start-9 flex flex-col items-start">
            <div className="overflow-hidden mb-8">
              <p className="nb-h2 text-slate leading-relaxed animate-reveal delay-400" style={{ ['--nb-font-size' as any]: 'clamp(1rem, 2vw, 1.1rem)' }}>
                {data.subtitle}
              </p>
            </div>
            <div className="overflow-hidden w-full sm:w-auto">
              <div className="animate-reveal delay-500">
                <a href={data.primaryHref} className="global-button w-full sm:w-auto" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                  {data.primaryButton}
                  <NbIcon icon="lucide:arrow-right" className="ml-2" />
                </a>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}

// V2: Swiss with Architectural Grid & Image
export function HeroSwissV2(props: { data: HeroSwissData; viewMode: ProtoViewMode }) {
  const { data } = props

  return (
    <section className="bg-snow min-h-[90vh] flex flex-col border-b border-light-gray">
      <style>{revealStyles}</style>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 max-w-[1400px] mx-auto w-full border-x border-light-gray">
        
        {/* Left Column (Massive Text) */}
        <div className="col-span-1 md:col-span-8 border-b md:border-b-0 md:border-r border-light-gray flex flex-col justify-between p-6 md:p-12">
          <div className="overflow-hidden mb-16 md:mb-32">
            <div className="text-xs font-bold tracking-[0.2em] text-slate uppercase animate-reveal">
              {data.kicker}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="overflow-hidden">
              <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.85] uppercase animate-reveal delay-100" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 10vw, 8.5rem)' }}>
                {data.titleLine1}
              </h1>
            </div>
            <div className="overflow-hidden">
              <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.85] uppercase animate-reveal delay-200" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 10vw, 8.5rem)' }}>
                {data.titleLine2}
              </h1>
            </div>
            <div className="overflow-hidden">
              <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.85] uppercase animate-reveal delay-300" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 10vw, 8.5rem)' }}>
                {data.titleLine3}
              </h1>
            </div>
          </div>
        </div>

        {/* Right Column (Image & Compact Subtitle) */}
        <div className="col-span-1 md:col-span-4 flex flex-col">
          <div className="flex-1 p-6 md:p-12 flex flex-col justify-end border-b border-light-gray">
            <div className="overflow-hidden mb-8">
              <p className="nb-h2 text-slate leading-relaxed animate-reveal delay-400" style={{ ['--nb-font-size' as any]: 'clamp(1rem, 2vw, 1.15rem)' }}>
                {data.subtitle}
              </p>
            </div>
            <div className="overflow-hidden">
              <div className="animate-reveal delay-500">
                <a href={data.primaryHref} className="global-button w-full" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                  {data.primaryButton}
                </a>
              </div>
            </div>
          </div>
          
          {/* Strict Image Container */}
          <div className="aspect-square md:aspect-auto md:flex-1 p-6 md:p-12 bg-white flex items-center justify-center">
            <div className="nb-media w-full h-full overflow-hidden shadow-nordic">
              <img src={data.imageSrc} alt={data.imageAlt} className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700" loading="lazy" />
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}

// V3: Dark Mode Swiss (Inverted, Extreme Negative Space)
export function HeroSwissV3(props: { data: HeroSwissData; viewMode: ProtoViewMode }) {
  const { data } = props

  return (
    <section className="bg-night min-h-[90vh] flex flex-col relative overflow-hidden">
      <style>{revealStyles}</style>

      {/* Subtle Grid Lines for Dark Mode */}
      <div className="absolute inset-0 pointer-events-none flex justify-between px-6 max-w-[1400px] mx-auto w-full opacity-20">
        <div className="w-[1px] h-full bg-white"></div>
        <div className="w-[1px] h-full bg-white hidden md:block"></div>
        <div className="w-[1px] h-full bg-white hidden lg:block"></div>
        <div className="w-[1px] h-full bg-white"></div>
      </div>

      <div className="flex-1 flex flex-col max-w-[1400px] mx-auto w-full px-6 py-12 md:py-16 relative z-10">
        
        {/* Top: Kicker & Button */}
        <div className="flex justify-between items-start mb-auto">
          <div className="overflow-hidden">
            <div className="text-xs font-bold tracking-[0.2em] text-white/60 uppercase animate-reveal">
              {data.kicker}
            </div>
          </div>
          <div className="hidden md:block overflow-hidden">
            <div className="animate-reveal delay-500">
              <a href={data.primaryHref} className="global-button bg-white text-night hover:bg-white/90" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                {data.primaryButton}
              </a>
            </div>
          </div>
        </div>

        {/* Middle: Massive Typography aligned to the right */}
        <div className="flex flex-col items-end text-right my-16 md:my-24">
          <div className="overflow-hidden">
            <h1 className="nb-h1 text-white font-black tracking-tighter leading-[0.85] uppercase animate-reveal delay-100" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 11vw, 10rem)' }}>
              {data.titleLine1}
            </h1>
          </div>
          <div className="overflow-hidden">
            <h1 className="nb-h1 text-white font-black tracking-tighter leading-[0.85] uppercase animate-reveal delay-200 mr-0 md:mr-[10%]" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 11vw, 10rem)' }}>
              {data.titleLine2}
            </h1>
          </div>
          <div className="overflow-hidden">
            <h1 className="nb-h1 text-white font-black tracking-tighter leading-[0.85] uppercase animate-reveal delay-300 mr-0 md:mr-[20%]" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 11vw, 10rem)' }}>
              {data.titleLine3}
            </h1>
          </div>
        </div>

        {/* Bottom: Compact Subtitle */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end mt-auto">
          <div className="col-span-1 md:col-span-4 flex flex-col items-start">
            <div className="overflow-hidden">
              <p className="nb-h2 text-white/80 leading-relaxed animate-reveal delay-400" style={{ ['--nb-font-size' as any]: 'clamp(1rem, 2vw, 1.1rem)' }}>
                {data.subtitle}
              </p>
            </div>
            <div className="md:hidden overflow-hidden w-full mt-8">
              <div className="animate-reveal delay-500">
                <a href={data.primaryHref} className="global-button w-full bg-white text-night hover:bg-white/90" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                  {data.primaryButton}
                </a>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}
