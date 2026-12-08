import type { ProtoViewMode } from '@/proto/registry'
import NbIcon from '@/components/UI/NbIcon'

export type HeroIconShowcase01Data = {
  kicker: string
  title: string
  subtitle: string
  primaryButton: string
  primaryHref: string
  secondaryButton: string
  secondaryHref: string
  videoSrc: string
  videoPoster: string
  badge1Text: string
  badge1Icon: string
  badge2Text: string
  badge2Icon: string
  badge3Text: string
  badge3Icon: string
  badge4Text: string
  badge4Icon: string
}

export function getHeroIconShowcase01DefaultData(): HeroIconShowcase01Data {
  return {
    kicker: 'NORDIC BUILDER / 2026',
    title: 'Все инструменты в одном месте',
    subtitle: 'Мощный набор функций для создания современных веб-приложений.',
    primaryButton: 'Начать проект',
    primaryHref: '/editor',
    secondaryButton: 'Смотреть демо',
    secondaryHref: '#demo',
    videoSrc: '/video.mp4',
    videoPoster: '/1.jpg',
    badge1Text: 'Компоненты',
    badge1Icon: 'lucide:blocks',
    badge2Text: 'Анимации',
    badge2Icon: 'lucide:sparkles',
    badge3Text: 'Интеграции',
    badge3Icon: 'lucide:plug',
    badge4Text: 'Аналитика',
    badge4Icon: 'lucide:bar-chart-3',
  }
}

export function HeroIconShowcase01V1(props: { data: HeroIconShowcase01Data; viewMode: ProtoViewMode }) {
  const { data } = props
  return (
    <section className="relative w-full min-h-screen flex flex-col items-center justify-center bg-black text-white overflow-hidden py-20">
      <div className="absolute inset-0 z-0">
        <video src={data.videoSrc} poster={data.videoPoster} autoPlay loop muted playsInline className="w-full h-full object-cover opacity-20" />
        <div className="absolute inset-0 bg-black/70" />
      </div>
      
      <div className="relative z-10 container mx-auto px-4 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-8">
          <NbIcon icon="lucide:sparkles" className="w-5 h-5 text-white" />
          <span className="text-sm font-medium tracking-wider uppercase">{data.kicker}</span>
        </div>
        
        <h1 className="font-bold leading-tight mb-6 max-w-5xl" style={{ fontSize: 'clamp(3rem, 6vw + 1rem, 6rem)' }}>
          {data.title}
        </h1>
        
        <p className="text-white/80 max-w-2xl mx-auto mb-12" style={{ fontSize: 'clamp(1.125rem, 2vw, 1.5rem)' }}>
          {data.subtitle}
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20">
          <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
          <a href={data.secondaryHref} className="global-button bg-white/10 text-white border-white/20 hover:bg-white/20" data-variant="secondary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            <NbIcon icon="lucide:play" className="w-5 h-5 mr-2" />
            {data.secondaryButton}
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 w-full max-w-5xl">
          {[
            { text: data.badge1Text, icon: data.badge1Icon },
            { text: data.badge2Text, icon: data.badge2Icon },
            { text: data.badge3Text, icon: data.badge3Icon },
            { text: data.badge4Text, icon: data.badge4Icon },
          ].map((badge, i) => (
            <div key={i} className="flex flex-col items-center justify-center gap-4 p-8 rounded-3xl bg-white/5 backdrop-blur-lg border border-white/10 hover:bg-white/10 transition-colors group">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <NbIcon icon={badge.icon} className="w-8 h-8 text-white" />
              </div>
              <span className="font-medium text-lg">{badge.text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HeroIconShowcase01V2(props: { data: HeroIconShowcase01Data; viewMode: ProtoViewMode }) {
  const { data } = props
  return (
    <section className="relative w-full min-h-screen flex flex-col items-center justify-center bg-white text-black overflow-hidden py-20">
      <div className="container mx-auto px-4 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/5 border border-black/10 mb-8">
          <NbIcon icon="lucide:zap" className="w-4 h-4 text-wood" />
          <span className="text-sm font-medium tracking-wider uppercase text-black/80">{data.kicker}</span>
        </div>
        
        <h1 className="font-bold leading-tight mb-6 max-w-5xl" style={{ fontSize: 'clamp(3rem, 6vw + 1rem, 6rem)' }}>
          {data.title}
        </h1>
        
        <p className="text-black/60 max-w-2xl mx-auto mb-12" style={{ fontSize: 'clamp(1.125rem, 2vw, 1.5rem)' }}>
          {data.subtitle}
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20">
          <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 w-full max-w-5xl">
          {[
            { text: data.badge1Text, icon: data.badge1Icon },
            { text: data.badge2Text, icon: data.badge2Icon },
            { text: data.badge3Text, icon: data.badge3Icon },
            { text: data.badge4Text, icon: data.badge4Icon },
          ].map((badge, i) => (
            <div key={i} className="flex flex-col items-center justify-center gap-4 p-8 rounded-3xl bg-black/5 border border-black/10 hover:bg-black/10 transition-colors group">
              <div className="w-16 h-16 rounded-2xl bg-black/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <NbIcon icon={badge.icon} className="w-8 h-8 text-black" />
              </div>
              <span className="font-medium text-lg">{badge.text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HeroIconShowcase01V3(props: { data: HeroIconShowcase01Data; viewMode: ProtoViewMode }) {
  const { data } = props
  return (
    <section className="relative w-full min-h-screen flex flex-col items-center justify-center bg-night text-white overflow-hidden py-20">
      <div className="container mx-auto px-4 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-8">
          <NbIcon icon="lucide:star" className="w-4 h-4 text-white" />
          <span className="text-sm font-medium tracking-wider uppercase">{data.kicker}</span>
        </div>
        
        <h1 className="font-bold leading-tight mb-6 max-w-5xl" style={{ fontSize: 'clamp(3rem, 6vw + 1rem, 6rem)' }}>
          {data.title}
        </h1>
        
        <p className="text-white/60 max-w-2xl mx-auto mb-12" style={{ fontSize: 'clamp(1.125rem, 2vw, 1.5rem)' }}>
          {data.subtitle}
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20">
          <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 w-full max-w-5xl">
          {[
            { text: data.badge1Text, icon: data.badge1Icon },
            { text: data.badge2Text, icon: data.badge2Icon },
            { text: data.badge3Text, icon: data.badge3Icon },
            { text: data.badge4Text, icon: data.badge4Icon },
          ].map((badge, i) => (
            <div key={i} className="flex flex-col items-center justify-center gap-4 p-8 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors group">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <NbIcon icon={badge.icon} className="w-8 h-8 text-white" />
              </div>
              <span className="font-medium text-lg">{badge.text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
