import type { ProtoViewMode } from '@/proto/registry'
import NbIcon from '@/components/UI/NbIcon'

export type HeroBento01Data = {
  kicker: string
  title: string
  subtitle: string
  primaryButton: string
  primaryHref: string
  secondaryButton: string
  secondaryHref: string
  imageSrc: string
  imageAlt: string
  statValue: string
  statLabel: string
  featureTitle: string
  featureDesc: string
}

export function getHeroBento01DefaultData(): HeroBento01Data {
  return {
    kicker: 'NORDIC BUILDER 2.0',
    title: 'Создавайте сайты быстрее, чем когда-либо',
    subtitle: 'Интуитивный конструктор с фокусом на дизайн-систему и чистый код. Никаких компромиссов между скоростью и качеством.',
    primaryButton: 'Начать бесплатно',
    primaryHref: '/editor',
    secondaryButton: 'Смотреть демо',
    secondaryHref: '/demo',
    imageSrc: '/1.jpg',
    imageAlt: 'Интерфейс конструктора',
    statValue: '99.9%',
    statLabel: 'Uptime & Reliability',
    featureTitle: 'Schema-Driven',
    featureDesc: 'Архитектура, основанная на строгих JSON-схемах.',
  }
}

// V1: Видимые границы карточек (1px border), светлый фон (Tech / SaaS)
export function HeroBento01V1(props: { data: HeroBento01Data; viewMode: ProtoViewMode }) {
  const { data } = props

  return (
    <section className="bg-white min-h-screen flex flex-col justify-center py-12 md:py-24">
      <div className="max-w-[1400px] mx-auto w-full px-6">
        
        <div className="grid grid-cols-1 md:grid-cols-3 md:grid-rows-[auto_auto] gap-4 md:gap-6">
          
          {/* Card 1: Main Hero (col-span-2, row-span-2) */}
          <div className="md:col-span-2 md:row-span-2 border border-light-gray p-8 md:p-12 flex flex-col justify-between bg-snow">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 border border-light-gray rounded-full text-xs font-bold tracking-wider text-night uppercase mb-8">
                <span className="w-2 h-2 rounded-full bg-night animate-pulse motion-reduce:animate-none"></span>
                {data.kicker}
              </div>
              <h1 className="nb-h1 text-night font-black tracking-tight leading-[1.1] mb-6" style={{ ['--nb-font-size' as any]: 'clamp(2.5rem, 6vw, 4.5rem)' }}>
                {data.title}
              </h1>
              <p className="nb-h2 text-slate max-w-xl mb-10">
                {data.subtitle}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
              <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                {data.primaryButton}
              </a>
              <a href={data.secondaryHref} className="global-button" data-variant="secondary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                <NbIcon icon="lucide:play-circle" className="mr-2 w-5 h-5" />
                {data.secondaryButton}
              </a>
            </div>
          </div>

          {/* Card 2: Product Image (col-span-1, row-span-1) */}
          <div className="border border-light-gray p-4 flex flex-col bg-snow aspect-square md:aspect-auto">
            <div className="nb-media w-full h-full overflow-hidden rounded-sm">
              <img src={data.imageSrc} alt={data.imageAlt} className="w-full h-full object-cover" loading="lazy" />
            </div>
          </div>

          {/* Card 3: Stats / Social Proof (col-span-1, row-span-1) */}
          <div className="border border-light-gray p-8 flex flex-col justify-center bg-snow">
            <div className="text-4xl md:text-5xl font-black text-night tracking-tighter mb-2">
              {data.statValue}
            </div>
            <div className="text-sm font-bold text-slate uppercase tracking-wider mb-8">
              {data.statLabel}
            </div>
            
            <div className="mt-auto pt-8 border-t border-light-gray">
              <div className="flex items-center gap-3 mb-2">
                <NbIcon icon="lucide:zap" className="w-5 h-5 text-night" />
                <h3 className="font-bold text-night">{data.featureTitle}</h3>
              </div>
              <p className="text-sm text-slate leading-relaxed">
                {data.featureDesc}
              </p>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}

// V2: Карточки с легким фоном (nb-surface), тень shadow-nordic (Modern Product)
export function HeroBento01V2(props: { data: HeroBento01Data; viewMode: ProtoViewMode }) {
  const { data } = props

  return (
    <section className="bg-snow min-h-screen flex flex-col justify-center py-12 md:py-24">
      <div className="max-w-[1400px] mx-auto w-full px-6">
        
        <div className="grid grid-cols-1 md:grid-cols-12 md:grid-rows-[minmax(300px,auto)_minmax(250px,auto)] gap-6">
          
          {/* Card 1: Main Hero (col-span-8, row-span-2) */}
          <div className="md:col-span-8 md:row-span-2 nb-surface shadow-nordic p-8 md:p-16 flex flex-col justify-center rounded-2xl">
            <div className="text-sm font-bold tracking-[0.2em] text-slate uppercase mb-6">
              {data.kicker}
            </div>
            <h1 className="nb-h1 text-night font-black tracking-tight leading-[1.05] mb-6" style={{ ['--nb-font-size' as any]: 'clamp(3rem, 7vw, 5rem)' }}>
              {data.title}
            </h1>
            <p className="nb-h2 text-slate max-w-2xl mb-12 text-lg">
              {data.subtitle}
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                {data.primaryButton}
              </a>
              <a href={data.secondaryHref} className="global-button" data-variant="secondary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                {data.secondaryButton}
              </a>
            </div>
          </div>

          {/* Card 2: Product Image (col-span-4, row-span-1) */}
          <div className="md:col-span-4 md:row-span-1 nb-surface shadow-nordic p-2 rounded-2xl flex flex-col">
            <div className="nb-media w-full h-full overflow-hidden rounded-xl">
              <img src={data.imageSrc} alt={data.imageAlt} className="w-full h-full object-cover" loading="lazy" />
            </div>
          </div>

          {/* Card 3: Stats / Social Proof (col-span-4, row-span-1) */}
          <div className="md:col-span-4 md:row-span-1 nb-surface shadow-nordic p-8 rounded-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-snow flex items-center justify-center">
                  <NbIcon icon="lucide:shield-check" className="w-5 h-5 text-night" />
                </div>
                <h3 className="font-bold text-night">{data.featureTitle}</h3>
              </div>
              <p className="text-slate leading-relaxed">
                {data.featureDesc}
              </p>
            </div>
            
            <div className="mt-8">
              <div className="text-5xl font-black text-night tracking-tighter">
                {data.statValue}
              </div>
              <div className="text-sm font-bold text-slate uppercase tracking-wider mt-1">
                {data.statLabel}
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}

// V3: Карточки с hover-эффектом (scale 1.02 + border color change) (Interactive Tech)
export function HeroBento01V3(props: { data: HeroBento01Data; viewMode: ProtoViewMode }) {
  const { data } = props

  return (
    <section className="bg-night min-h-screen flex flex-col justify-center py-12 md:py-24">
      <style>{`
        .bento-card-v3 {
          transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.4s ease;
        }
        .bento-card-v3:hover {
          transform: scale(1.02);
          border-color: rgba(255, 255, 255, 0.3);
        }
        @media (prefers-reduced-motion: reduce) {
          .bento-card-v3 {
            transition: none !important;
          }
          .bento-card-v3:hover {
            transform: none !important;
          }
        }
      `}</style>

      <div className="max-w-[1400px] mx-auto w-full px-6">
        
        <div className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-[minmax(250px,auto)_minmax(250px,auto)] gap-4">
          
          {/* Card 1: Main Hero (col-span-3, row-span-2) */}
          <div className="md:col-span-3 md:row-span-2 bento-card-v3 border border-white/10 bg-white/5 p-8 md:p-16 flex flex-col justify-between rounded-3xl backdrop-blur-sm">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full text-xs font-bold tracking-wider text-white uppercase mb-8">
                <NbIcon icon="lucide:sparkles" className="w-4 h-4" />
                {data.kicker}
              </div>
              <h1 className="nb-h1 text-white font-black tracking-tight leading-[1.05] mb-6" style={{ ['--nb-font-size' as any]: 'clamp(2.5rem, 7vw, 5rem)' }}>
                {data.title}
              </h1>
              <p className="nb-h2 text-white/70 max-w-2xl mb-10 text-lg">
                {data.subtitle}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
              <a href={data.primaryHref} className="global-button bg-white text-night hover:bg-white/90" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                {data.primaryButton}
              </a>
              <a href={data.secondaryHref} className="global-button border-white/20 text-white hover:bg-white/10" data-variant="secondary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                {data.secondaryButton}
              </a>
            </div>
          </div>

          {/* Card 2: Stats (col-span-1, row-span-1) */}
          <div className="bento-card-v3 border border-white/10 bg-white/5 p-8 flex flex-col justify-center items-center text-center rounded-3xl backdrop-blur-sm">
            <div className="text-5xl md:text-6xl font-black text-white tracking-tighter mb-2">
              {data.statValue}
            </div>
            <div className="text-xs font-bold text-white/50 uppercase tracking-widest">
              {data.statLabel}
            </div>
          </div>

          {/* Card 3: Feature (col-span-1, row-span-1) */}
          <div className="bento-card-v3 border border-white/10 bg-white/5 p-8 flex flex-col justify-between rounded-3xl backdrop-blur-sm">
            <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center mb-6">
              <NbIcon icon="lucide:layers" className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-white text-xl mb-2">{data.featureTitle}</h3>
              <p className="text-sm text-white/60 leading-relaxed">
                {data.featureDesc}
              </p>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}
