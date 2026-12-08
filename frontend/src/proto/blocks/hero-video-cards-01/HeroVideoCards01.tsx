import type { ProtoViewMode } from '@/proto/registry'
import NbIcon from '@/components/UI/NbIcon'

export type HeroVideoCards01Data = {
  kicker: string
  title: string
  subtitle: string
  primaryButton: string
  primaryHref: string
  secondaryButton: string
  secondaryHref: string
  videoSrc1: string
  videoPoster1: string
  card1Title: string
  card1Icon: string
  videoSrc2: string
  videoPoster2: string
  card2Title: string
  card2Icon: string
  videoSrc3: string
  videoPoster3: string
  card3Title: string
  card3Icon: string
}

export function getHeroVideoCards01DefaultData(): HeroVideoCards01Data {
  return {
    kicker: 'NORDIC BUILDER / 2026',
    title: 'Интерактивные карточки',
    subtitle: 'Используйте видео-карточки для демонстрации ваших лучших проектов.',
    primaryButton: 'Начать проект',
    primaryHref: '/editor',
    secondaryButton: 'Смотреть демо',
    secondaryHref: '#demo',
    videoSrc1: '/video.mp4',
    videoPoster1: '/1.jpg',
    card1Title: 'Дизайн',
    card1Icon: 'lucide:pen-tool',
    videoSrc2: '/video.mp4',
    videoPoster2: '/2.jpg',
    card2Title: 'Разработка',
    card2Icon: 'lucide:code',
    videoSrc3: '/video.mp4',
    videoPoster3: '/3.jpg',
    card3Title: 'Маркетинг',
    card3Icon: 'lucide:trending-up',
  }
}

export function HeroVideoCards01V1(props: { data: HeroVideoCards01Data; viewMode: ProtoViewMode }) {
  const { data } = props
  return (
    <section className="relative w-full min-h-screen flex flex-col items-center justify-center bg-night text-white overflow-hidden py-20">
      <div className="container mx-auto px-4 flex flex-col items-center text-center mb-16">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-8">
          <NbIcon icon="lucide:sparkles" className="w-5 h-5 text-white" />
          <span className="text-sm font-medium tracking-wider uppercase">{data.kicker}</span>
        </div>
        
        <h1 className="font-bold leading-tight mb-6 max-w-5xl" style={{ fontSize: 'clamp(3rem, 6vw + 1rem, 6rem)' }}>
          {data.title}
        </h1>
        
        <p className="text-white/60 max-w-2xl mx-auto mb-12" style={{ fontSize: 'clamp(1.125rem, 2vw, 1.5rem)' }}>
          {data.subtitle}
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
          <a href={data.secondaryHref} className="global-button bg-white/10 text-white border-white/20 hover:bg-white/20" data-variant="secondary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            <NbIcon icon="lucide:play" className="w-5 h-5 mr-2" />
            {data.secondaryButton}
          </a>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { video: data.videoSrc1, poster: data.videoPoster1, title: data.card1Title, icon: data.card1Icon },
            { video: data.videoSrc2, poster: data.videoPoster2, title: data.card2Title, icon: data.card2Icon },
            { video: data.videoSrc3, poster: data.videoPoster3, title: data.card3Title, icon: data.card3Icon },
          ].map((card, i) => (
            <div key={i} className="relative w-full aspect-[4/5] rounded-3xl overflow-hidden border border-white/10 group">
              <video src={card.video} poster={card.poster} autoPlay loop muted playsInline className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-black/60" />
              
              <div className="absolute bottom-6 left-6 right-6 flex items-center gap-4 p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20">
                <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shrink-0">
                  <NbIcon icon={card.icon} className="w-6 h-6 text-black" />
                </div>
                <span className="font-bold text-xl text-white">{card.title}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HeroVideoCards01V2(props: { data: HeroVideoCards01Data; viewMode: ProtoViewMode }) {
  const { data } = props
  return (
    <section className="relative w-full min-h-screen flex flex-col items-center justify-center bg-white text-black overflow-hidden py-20">
      <div className="container mx-auto px-4 flex flex-col items-center text-center mb-16">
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
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { video: data.videoSrc1, poster: data.videoPoster1, title: data.card1Title, icon: data.card1Icon },
            { video: data.videoSrc2, poster: data.videoPoster2, title: data.card2Title, icon: data.card2Icon },
            { video: data.videoSrc3, poster: data.videoPoster3, title: data.card3Title, icon: data.card3Icon },
          ].map((card, i) => (
            <div key={i} className="relative w-full aspect-[4/5] rounded-3xl overflow-hidden border border-black/10 group shadow-nordic-lg">
              <video src={card.video} poster={card.poster} autoPlay loop muted playsInline className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-black/60" />
              
              <div className="absolute bottom-6 left-6 right-6 flex items-center gap-4 p-4 rounded-2xl bg-white/90 backdrop-blur-md border border-black/10 shadow-nordic">
                <div className="w-12 h-12 rounded-full bg-black flex items-center justify-center shrink-0">
                  <NbIcon icon={card.icon} className="w-6 h-6 text-white" />
                </div>
                <span className="font-bold text-xl text-black">{card.title}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HeroVideoCards01V3(props: { data: HeroVideoCards01Data; viewMode: ProtoViewMode }) {
  const { data } = props
  return (
    <section className="relative w-full min-h-screen flex flex-col items-center justify-center bg-snow text-black overflow-hidden py-20">
      <div className="container mx-auto px-4 flex flex-col items-center text-center mb-16">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/5 border border-black/10 mb-8">
          <NbIcon icon="lucide:star" className="w-4 h-4 text-black" />
          <span className="text-sm font-medium tracking-wider uppercase">{data.kicker}</span>
        </div>
        
        <h1 className="font-bold leading-tight mb-6 max-w-5xl" style={{ fontSize: 'clamp(3rem, 6vw + 1rem, 6rem)' }}>
          {data.title}
        </h1>
        
        <p className="text-black/60 max-w-2xl mx-auto mb-12" style={{ fontSize: 'clamp(1.125rem, 2vw, 1.5rem)' }}>
          {data.subtitle}
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { video: data.videoSrc1, poster: data.videoPoster1, title: data.card1Title, icon: data.card1Icon },
            { video: data.videoSrc2, poster: data.videoPoster2, title: data.card2Title, icon: data.card2Icon },
            { video: data.videoSrc3, poster: data.videoPoster3, title: data.card3Title, icon: data.card3Icon },
          ].map((card, i) => (
            <div key={i} className="relative w-full aspect-[4/5] rounded-3xl overflow-hidden border border-black/10 group shadow-nordic-lg">
              <video src={card.video} poster={card.poster} autoPlay loop muted playsInline className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-black/60" />
              
              <div className="absolute bottom-6 left-6 right-6 flex items-center gap-4 p-4 rounded-2xl bg-white/90 backdrop-blur-md border border-black/10 shadow-nordic">
                <div className="w-12 h-12 rounded-full bg-black flex items-center justify-center shrink-0">
                  <NbIcon icon={card.icon} className="w-6 h-6 text-white" />
                </div>
                <span className="font-bold text-xl text-black">{card.title}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
