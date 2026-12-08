import type { ProtoViewMode } from '@/proto/registry'
import NbIcon from '@/components/UI/NbIcon'

export type HeroSplitVideo01Data = {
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
}

export function getHeroSplitVideo01DefaultData(): HeroSplitVideo01Data {
  return {
    kicker: 'NORDIC BUILDER / 2026',
    title: 'Разделяй и властвуй',
    subtitle: 'Идеальный баланс между текстом и видео-контентом.',
    primaryButton: 'Начать проект',
    primaryHref: '/editor',
    secondaryButton: 'Смотреть демо',
    secondaryHref: '#demo',
    videoSrc: '/video.mp4',
    videoPoster: '/1.jpg',
    badge1Text: 'Адаптивность',
    badge1Icon: 'lucide:smartphone',
    badge2Text: 'Производительность',
    badge2Icon: 'lucide:gauge',
    badge3Text: 'Безопасность',
    badge3Icon: 'lucide:lock',
  }
}

export function HeroSplitVideo01V1(props: { data: HeroSplitVideo01Data; viewMode: ProtoViewMode }) {
  const { data } = props
  return (
    <section className="relative w-full min-h-screen flex items-center bg-night text-white overflow-hidden">
      <div className="container mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center py-20">
        <div className="relative z-10 flex flex-col items-start text-left">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-8">
            <NbIcon icon="lucide:zap" className="w-4 h-4 text-wood" />
            <span className="text-sm font-medium tracking-wider uppercase text-white/80">{data.kicker}</span>
          </div>
          
          <h1 className="font-bold leading-tight mb-6" style={{ fontSize: 'clamp(2.5rem, 5vw + 1rem, 5rem)' }}>
            {data.title}
          </h1>
          
          <p className="text-white/60 max-w-xl mb-10" style={{ fontSize: 'clamp(1.125rem, 2vw, 1.25rem)' }}>
            {data.subtitle}
          </p>
          
          <div className="flex flex-wrap gap-4 mb-12">
            <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
              {data.primaryButton}
            </a>
            <a href={data.secondaryHref} className="global-button bg-white/10 text-white border-white/20 hover:bg-white/20" data-variant="secondary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
              <NbIcon icon="lucide:play" className="w-5 h-5 mr-2" />
              {data.secondaryButton}
            </a>
          </div>

          <div className="flex flex-col gap-4 w-full max-w-md">
            {[
              { text: data.badge1Text, icon: data.badge1Icon },
              { text: data.badge2Text, icon: data.badge2Icon },
              { text: data.badge3Text, icon: data.badge3Icon },
            ].map((badge, i) => (
              <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                  <NbIcon icon={badge.icon} className="w-5 h-5 text-white" />
                </div>
                <span className="font-medium text-lg">{badge.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative w-full h-[60vh] lg:h-[80vh] rounded-3xl overflow-hidden border border-white/10">
          <video src={data.videoSrc} poster={data.videoPoster} autoPlay loop muted playsInline className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/60" />
          <div className="absolute bottom-8 left-8 right-8">
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-black/40 backdrop-blur-xl border border-white/20">
              <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shrink-0">
                <NbIcon icon={data.badge3Icon} className="w-6 h-6 text-black" />
              </div>
              <div>
                <div className="font-bold text-white">{data.badge3Text}</div>
                <div className="text-sm text-white/60">Премиум качество</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function HeroSplitVideo01V2(props: { data: HeroSplitVideo01Data; viewMode: ProtoViewMode }) {
  const { data } = props
  return (
    <section className="relative w-full min-h-screen flex items-center bg-white text-black overflow-hidden">
      <div className="container mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center py-20">
        <div className="relative w-full h-[60vh] lg:h-[80vh] rounded-3xl overflow-hidden border border-black/10 order-2 lg:order-1">
          <video src={data.videoSrc} poster={data.videoPoster} autoPlay loop muted playsInline className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/60" />
          <div className="absolute bottom-8 left-8 right-8">
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/90 backdrop-blur-xl border border-black/10 shadow-nordic-lg">
              <div className="w-12 h-12 rounded-full bg-black flex items-center justify-center shrink-0">
                <NbIcon icon={data.badge3Icon} className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="font-bold text-black">{data.badge3Text}</div>
                <div className="text-sm text-black/60">Премиум качество</div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-col items-start text-left order-1 lg:order-2">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/5 border border-black/10 mb-8">
            <NbIcon icon="lucide:zap" className="w-4 h-4 text-wood" />
            <span className="text-sm font-medium tracking-wider uppercase text-black/80">{data.kicker}</span>
          </div>
          
          <h1 className="font-bold leading-tight mb-6" style={{ fontSize: 'clamp(2.5rem, 5vw + 1rem, 5rem)' }}>
            {data.title}
          </h1>
          
          <p className="text-black/60 max-w-xl mb-10" style={{ fontSize: 'clamp(1.125rem, 2vw, 1.25rem)' }}>
            {data.subtitle}
          </p>
          
          <div className="flex flex-wrap gap-4 mb-12">
            <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
              {data.primaryButton}
            </a>
          </div>

          <div className="flex flex-col gap-4 w-full max-w-md">
            {[
              { text: data.badge1Text, icon: data.badge1Icon },
              { text: data.badge2Text, icon: data.badge2Icon },
              { text: data.badge3Text, icon: data.badge3Icon },
            ].map((badge, i) => (
              <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-black/5 border border-black/10 hover:bg-black/10 transition-colors">
                <div className="w-10 h-10 rounded-full bg-black/10 flex items-center justify-center shrink-0">
                  <NbIcon icon={badge.icon} className="w-5 h-5 text-black" />
                </div>
                <span className="font-medium text-lg">{badge.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export function HeroSplitVideo01V3(props: { data: HeroSplitVideo01Data; viewMode: ProtoViewMode }) {
  const { data } = props
  return (
    <section className="relative w-full min-h-screen flex flex-col items-center justify-center bg-snow text-black overflow-hidden py-20">
      <div className="container mx-auto px-4 text-center mb-12">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/5 border border-black/10 mb-6">
          <NbIcon icon="lucide:star" className="w-4 h-4 text-black" />
          <span className="text-sm font-medium tracking-wider uppercase">{data.kicker}</span>
        </div>
        <h1 className="font-bold leading-tight mb-6 max-w-4xl mx-auto" style={{ fontSize: 'clamp(2.5rem, 5vw + 1rem, 4.5rem)' }}>
          {data.title}
        </h1>
      </div>

      <div className="container mx-auto px-4">
        <div className="relative w-full aspect-video rounded-[2rem] overflow-hidden border border-black/10 shadow-nordic-lg">
          <video src={data.videoSrc} poster={data.videoPoster} autoPlay loop muted playsInline className="w-full h-full object-cover" />
          
          <div className="absolute top-6 left-6 flex flex-col gap-3">
            {[
              { text: data.badge1Text, icon: data.badge1Icon },
              { text: data.badge2Text, icon: data.badge2Icon },
            ].map((badge, i) => (
              <div key={i} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 backdrop-blur-md shadow-nordic">
                <NbIcon icon={badge.icon} className="w-4 h-4 text-black" />
                <span className="text-sm font-bold text-black">{badge.text}</span>
              </div>
            ))}
          </div>

          <div className="absolute bottom-6 right-6">
            <a href={data.primaryHref} className="global-button shadow-nordic-lg" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
              <NbIcon icon="lucide:play" className="w-5 h-5 mr-2" />
              {data.primaryButton}
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
