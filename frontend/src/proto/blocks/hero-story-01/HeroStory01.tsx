import type { ProtoViewMode } from '@/proto/registry'
import NbIcon from '@/components/UI/NbIcon'

export type HeroStoryData = {
  kicker: string
  titleLine1: string
  titleLine2: string
  titleLine3: string
  subtitle: string
  primaryButton: string
  primaryHref: string
  secondaryButton: string
  secondaryHref: string
  imageSrc: string
  imageAlt: string
  markers: Array<{ id: string; label: string }>
}

export function getHeroStoryDefaultData(): HeroStoryData {
  return {
    kicker: '01 // Введение',
    titleLine1: 'Создавайте',
    titleLine2: 'истории, которые',
    titleLine3: 'оживают',
    subtitle: 'Интерактивные превью, кинетическая типографика и асимметричный дизайн. Ваш продукт заслуживает первого экрана, который запоминается навсегда.',
    primaryButton: 'Начать проект',
    primaryHref: '/editor',
    secondaryButton: 'Смотреть шоурил',
    secondaryHref: '/__block-previews',
    imageSrc: '/1.jpg',
    imageAlt: 'Арт-превью продукта',
    markers: [
      { id: '01', label: 'Кинетика' },
      { id: '02', label: 'Асимметрия' },
      { id: '03', label: 'Интерактив' },
    ],
  }
}

// V1: Kinetic Typography (Floating/Easing) + Asymmetric
export function HeroStoryV1(props: { data: HeroStoryData; viewMode: ProtoViewMode }) {
  const { data } = props

  return (
    <section className="bg-snow overflow-hidden relative min-h-[90vh] flex items-center">
      <style>{`
        @keyframes float-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-15px); }
        }
        @keyframes float-medium {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-25px); }
        }
        @keyframes float-fast {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-35px); }
        }
        .animate-float-1 { animation: float-slow 6s ease-in-out infinite; }
        .animate-float-2 { animation: float-medium 7s ease-in-out infinite; }
        .animate-float-3 { animation: float-fast 8s ease-in-out infinite; }
        
        @media (prefers-reduced-motion: reduce) {
          .animate-float-1, .animate-float-2, .animate-float-3 {
            animation: none !important;
            transform: none !important;
          }
        }
      `}</style>

      <div className="max-w-[1200px] mx-auto px-6 w-full py-20 md:py-32 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-8 items-end">
          
          {/* Left: Kinetic Typography */}
          <div className="col-span-1 md:col-span-7 flex flex-col items-start">
            <div className="text-xs font-bold tracking-[0.2em] text-slate uppercase mb-12 flex items-center gap-4">
              <span className="w-8 h-[1px] bg-slate"></span>
              {data.kicker}
            </div>

            <div className="flex flex-col gap-2 mb-12">
              <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.9] animate-float-1" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 7vw, 6rem)' }}>
                {data.titleLine1}
              </h1>
              <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.9] animate-float-2 ml-0 md:ml-16" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 7vw, 6rem)' }}>
                {data.titleLine2}
              </h1>
              <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.9] animate-float-3" style={{ ['--nb-font-size' as any]: 'clamp(3.5rem, 7vw, 6rem)' }}>
                {data.titleLine3}
              </h1>
            </div>

            <p className="nb-h2 text-slate mb-12 max-w-[480px] leading-relaxed ml-0 md:ml-16" style={{ ['--nb-font-size' as any]: 'clamp(1.1rem, 2vw, 1.25rem)' }}>
              {data.subtitle}
            </p>

            <div className="flex flex-col md:flex-row w-full md:w-auto gap-4 ml-0 md:ml-16">
              <a href={data.primaryHref} className="global-button w-full md:w-auto" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                {data.primaryButton}
              </a>
              <a href={data.secondaryHref} className="global-button w-full md:w-auto" data-variant="secondary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                <NbIcon icon="lucide:play" className="mr-2" />
                {data.secondaryButton}
              </a>
            </div>
          </div>

          {/* Right: Image & Markers */}
          <div className="col-span-1 md:col-span-5 relative">
            <div className="nb-media border border-light-gray shadow-nordic-lg rounded-[var(--surface-radius)] overflow-hidden aspect-[3/4] relative z-10 group">
              <img src={data.imageSrc} alt={data.imageAlt} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" loading="lazy" />
            </div>
            
            {/* Decorative Markers */}
            <div className="hidden md:flex absolute -right-12 top-1/4 flex-col gap-8 z-20">
              {data.markers.map((marker, idx) => (
                <div key={idx} className="flex items-center gap-3 transform rotate-90 origin-left translate-x-full">
                  <span className="text-xs font-bold text-night">{marker.id}</span>
                  <span className="w-4 h-[1px] bg-slate"></span>
                  <span className="text-xs tracking-widest text-slate uppercase">{marker.label}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}

// V2: Art Magazine (Editorial Grid, Overlapping)
export function HeroStoryV2(props: { data: HeroStoryData; viewMode: ProtoViewMode }) {
  const { data } = props

  return (
    <section className="bg-white overflow-hidden relative">
      <div className="max-w-[1200px] mx-auto px-6 py-16 md:py-24">
        
        {/* Top Header / Kicker */}
        <div className="flex justify-between items-center border-b border-light-gray pb-6 mb-12">
          <div className="text-sm font-bold tracking-widest text-night uppercase">{data.kicker}</div>
          <div className="flex gap-6">
            {data.markers.map((m, i) => (
              <div key={i} className="hidden md:flex items-center gap-2 text-xs text-slate">
                <span className="w-1.5 h-1.5 rounded-full bg-night"></span>
                {m.label}
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          {/* Massive Background-like Typography */}
          <div className="relative z-20 pointer-events-none">
            <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.85] uppercase" style={{ ['--nb-font-size' as any]: 'clamp(4rem, 10vw, 8rem)' }}>
              {data.titleLine1}
            </h1>
            <h1 className="nb-h1 text-night font-black tracking-tighter leading-[0.85] uppercase ml-0 md:ml-32" style={{ ['--nb-font-size' as any]: 'clamp(4rem, 10vw, 8rem)' }}>
              {data.titleLine2}
            </h1>
          </div>

          {/* Content Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-8 mt-8 md:-mt-16 relative z-10">
            
            {/* Left: Text & Buttons */}
            <div className="col-span-1 md:col-span-5 md:col-start-2 flex flex-col justify-end pt-8 md:pt-32">
              <p className="nb-h2 text-slate mb-10 leading-relaxed" style={{ ['--nb-font-size' as any]: 'clamp(1.1rem, 2vw, 1.2rem)' }}>
                {data.subtitle}
              </p>
              <div className="flex flex-col md:flex-row w-full md:w-auto gap-4">
                <a href={data.primaryHref} className="global-button w-full md:w-auto" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                  {data.primaryButton}
                </a>
                <a href={data.secondaryHref} className="global-button w-full md:w-auto" data-variant="secondary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                  {data.secondaryButton}
                </a>
              </div>
            </div>

            {/* Right: Image */}
            <div className="col-span-1 md:col-span-5 md:col-start-8">
              <div className="nb-media border border-light-gray shadow-nordic rounded-[var(--surface-radius)] overflow-hidden aspect-[4/5] group">
                <img src={data.imageSrc} alt={data.imageAlt} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100" loading="lazy" />
              </div>
              <div className="mt-6 flex justify-between items-center">
                <span className="text-xs font-bold text-night uppercase tracking-widest">{data.titleLine3}</span>
                <NbIcon icon="lucide:arrow-down-right" className="text-slate" />
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  )
}

// V3: Dark Mode Story (Immersive, Interactive-looking preview)
export function HeroStoryV3(props: { data: HeroStoryData; viewMode: ProtoViewMode }) {
  const { data } = props

  return (
    <section className="bg-night overflow-hidden relative">
      <div className="max-w-[1200px] mx-auto px-6 pt-20 pb-16 md:pt-32 md:pb-24 relative z-10">
        
        <div className="flex flex-col items-center text-center max-w-[900px] mx-auto mb-20">
          <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-white/10 border border-white/10 text-sm font-medium text-white mb-8">
            <span className="w-2 h-2 rounded-full bg-white mr-3 animate-pulse motion-reduce:animate-none"></span>
            {data.kicker}
          </div>

          <h1 className="nb-h1 text-white font-extrabold tracking-tight leading-[1.05] mb-8" style={{ ['--nb-font-size' as any]: 'clamp(3rem, 6vw, 5.5rem)' }}>
            {data.titleLine1} {data.titleLine2} {data.titleLine3}
          </h1>

          <p className="nb-h2 text-white/80 mb-12 max-w-[680px] leading-relaxed" style={{ ['--nb-font-size' as any]: 'clamp(1.1rem, 2vw, 1.3rem)' }}>
            {data.subtitle}
          </p>

          <div className="flex flex-col md:flex-row w-full md:w-auto gap-4">
            <a href={data.primaryHref} className="global-button w-full md:w-auto" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
              {data.primaryButton}
            </a>
            <a href={data.secondaryHref} className="global-button w-full md:w-auto bg-white/10 text-white border-white/20 hover:bg-white/20" data-variant="secondary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
              {data.secondaryButton}
            </a>
          </div>
        </div>

        {/* Interactive-looking Preview */}
        <div className="relative mx-auto w-full max-w-[1060px] group">
          <div className="nb-media border border-white/20 shadow-nordic-lg rounded-[var(--surface-radius)] overflow-hidden bg-night transition-transform duration-500 group-hover:-translate-y-2 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
            {/* Fake Browser Header */}
            <div className="h-12 border-b border-white/10 flex items-center px-6 bg-white/5">
              <div className="flex gap-2">
                <div className="w-3 h-3 rounded-full bg-white/20"></div>
                <div className="w-3 h-3 rounded-full bg-white/20"></div>
                <div className="w-3 h-3 rounded-full bg-white/20"></div>
              </div>
            </div>
            <div className="aspect-[16/9] relative">
              <img src={data.imageSrc} alt={data.imageAlt} className="w-full h-full object-cover opacity-70 transition-opacity duration-500 group-hover:opacity-100 motion-reduce:transition-none motion-reduce:opacity-100" loading="lazy" />
              
              {/* Floating UI Elements (CSS only) */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20 cursor-pointer transition-transform duration-300 hover:scale-110 motion-reduce:transition-none motion-reduce:hover:scale-100">
                <NbIcon icon="lucide:play" size={32} className="text-white ml-1" />
              </div>

              <div className="hidden md:flex absolute bottom-8 left-8 nb-surface bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-xl items-center gap-4 transform translate-y-4 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:transition-none motion-reduce:translate-y-0 motion-reduce:opacity-100">
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                  <NbIcon icon="lucide:mouse-pointer-2" className="text-white" />
                </div>
                <div>
                  <div className="text-white font-bold text-sm">Интерактивно</div>
                  <div className="text-white/60 text-xs">Наведите для просмотра</div>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}
