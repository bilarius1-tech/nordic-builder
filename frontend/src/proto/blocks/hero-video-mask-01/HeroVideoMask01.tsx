import type { ProtoViewMode } from '@/proto/registry'
import NbIcon from '@/components/UI/NbIcon'

export type HeroVideoMask01Data = {
  title: string
  subtitle: string
  kicker: string
  videoSrc: string
  videoPoster: string
  primaryButton: string
  primaryHref: string
}

export function getHeroVideoMask01DefaultData(): HeroVideoMask01Data {
  return {
    title: 'CINEMATIC\nVISION',
    subtitle: 'Погружение в контент через призму типографики. Видео-маски и кинематографичный минимализм.',
    kicker: 'NORDIC BUILDER',
    videoSrc: '/videos.mp4',
    videoPoster: '/1.jpg',
    primaryButton: 'Смотреть шоурил',
    primaryHref: '/editor',
  }
}

// V1: Видео внутри текста, фон статичный (Темная тема, mix-blend-multiply)
export function HeroVideoMask01V1(props: { data: HeroVideoMask01Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const disableVideo = viewMode === 'mobile'

  return (
    <section className="relative min-h-screen flex flex-col bg-night overflow-hidden">
      {/* Video Layer (Background) */}
      {!disableVideo ? (
        <div className="absolute inset-0 z-0">
          <video 
            autoPlay 
            loop 
            muted 
            playsInline 
            poster={data.videoPoster} 
            className="w-full h-full object-cover opacity-90"
          >
            <source src={data.videoSrc} type="video/mp4" />
          </video>
        </div>
      ) : (
        <div className="absolute inset-0 z-0">
          <img 
            src={data.videoPoster} 
            alt="Background fallback" 
            className="w-full h-full object-cover opacity-50 grayscale"
          />
        </div>
      )}

      {/* Mask Layer (Multiply) */}
      <div className={`absolute inset-0 z-20 bg-night ${!disableVideo ? 'mix-blend-multiply' : ''} flex flex-col items-center justify-center pointer-events-none`}>
        <h1 
          className="text-white font-black tracking-tighter leading-[0.85] uppercase text-center whitespace-pre-line"
          style={{ fontSize: 'clamp(4rem, 16vw, 18rem)' }}
        >
          {data.title}
        </h1>
      </div>

      {/* Content Layer (Top) */}
      <div className="relative z-30 flex-1 flex flex-col justify-between p-6 md:p-12 max-w-[1600px] mx-auto w-full">
        <div className="flex justify-between items-start">
          <div className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
            {data.kicker}
          </div>
        </div>
        
        <div className="mt-auto flex flex-col md:flex-row justify-between items-end gap-8">
          <p className="text-white/80 max-w-md text-sm md:text-base leading-relaxed">
            {data.subtitle}
          </p>
          <a href={data.primaryHref} className="global-button bg-white text-night hover:bg-white/90 w-full md:w-auto" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
            <NbIcon icon="lucide:play" className="ml-2 w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  )
}

// V2: Видео внутри текста + декоративные круги/линии (Светлая тема, mix-blend-screen)
export function HeroVideoMask01V2(props: { data: HeroVideoMask01Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const disableVideo = viewMode === 'mobile'

  return (
    <section className="relative min-h-screen flex flex-col bg-white overflow-hidden">
      {/* Video Layer (Background) */}
      {!disableVideo ? (
        <div className="absolute inset-0 z-0">
          <video 
            autoPlay 
            loop 
            muted 
            playsInline 
            poster={data.videoPoster} 
            className="w-full h-full object-cover grayscale opacity-80"
          >
            <source src={data.videoSrc} type="video/mp4" />
          </video>
        </div>
      ) : (
        <div className="absolute inset-0 z-0">
          <img 
            src={data.videoPoster} 
            alt="Background fallback" 
            className="w-full h-full object-cover opacity-30 grayscale"
          />
        </div>
      )}

      {/* Mask Layer (Screen) */}
      <div className={`absolute inset-0 z-20 bg-white ${!disableVideo ? 'mix-blend-screen' : ''} flex flex-col items-center justify-center pointer-events-none`}>
        <h1 
          className="text-night font-black tracking-tighter leading-[0.85] uppercase text-center whitespace-pre-line"
          style={{ fontSize: 'clamp(4rem, 16vw, 18rem)' }}
        >
          {data.title}
        </h1>
      </div>

      {/* Decorative Layer */}
      <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden flex items-center justify-center">
        <div className="w-[60vw] h-[60vw] border border-light-gray rounded-full absolute top-[-10vw] left-[-10vw] opacity-50" />
        <div className="w-[40vw] h-[40vw] border border-light-gray rounded-full absolute bottom-[-5vw] right-[-5vw] opacity-50" />
      </div>

      {/* Content Layer (Top) */}
      <div className="relative z-30 flex-1 flex flex-col justify-between p-6 md:p-12 max-w-[1600px] mx-auto w-full">
        <div className="flex justify-between items-start">
          <div className="text-xs font-bold tracking-[0.2em] text-slate uppercase">
            {data.kicker}
          </div>
        </div>
        
        <div className="mt-auto flex flex-col md:flex-row justify-between items-end gap-8">
          <p className="text-slate max-w-md text-sm md:text-base leading-relaxed">
            {data.subtitle}
          </p>
          <a href={data.primaryHref} className="global-button w-full md:w-auto" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
            <NbIcon icon="lucide:arrow-right" className="ml-2 w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  )
}

// V3: Видео внутри текста + эффект «жидкого искажения» при наведении (CSS filter)
export function HeroVideoMask01V3(props: { data: HeroVideoMask01Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const disableVideo = viewMode === 'mobile'

  return (
    <section className="relative min-h-screen flex flex-col bg-night overflow-hidden group">

      {/* Video Layer (Background) */}
      {!disableVideo ? (
        <div className="absolute inset-0 z-0 transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
          <video 
            autoPlay 
            loop 
            muted 
            playsInline 
            poster={data.videoPoster} 
            className="w-full h-full object-cover opacity-90"
          >
            <source src={data.videoSrc} type="video/mp4" />
          </video>
        </div>
      ) : (
        <div className="absolute inset-0 z-0">
          <img 
            src={data.videoPoster} 
            alt="Background fallback" 
            className="w-full h-full object-cover opacity-50 grayscale"
          />
        </div>
      )}

      {/* Mask Layer (Multiply) */}
      <div className={`absolute inset-0 z-20 bg-night ${!disableVideo ? 'mix-blend-multiply' : ''} flex flex-col items-center justify-center pointer-events-none`}>
        <h1 
          className="text-white font-black tracking-tighter leading-[0.85] uppercase text-center whitespace-pre-line"
          style={{ fontSize: 'clamp(4rem, 16vw, 18rem)' }}
        >
          {data.title}
        </h1>
      </div>

      {/* Content Layer (Top) */}
      <div className="relative z-30 flex-1 flex flex-col justify-between p-6 md:p-12 max-w-[1600px] mx-auto w-full">
        <div className="flex justify-between items-start">
          <div className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
            {data.kicker}
          </div>
          <div className="text-xs font-mono text-white/30 uppercase hidden md:block">
            HOVER TO DISTORT
          </div>
        </div>
        
        <div className="mt-auto flex flex-col md:flex-row justify-between items-end gap-8">
          <p className="text-white/80 max-w-md text-sm md:text-base leading-relaxed">
            {data.subtitle}
          </p>
          <a href={data.primaryHref} className="global-button bg-white text-night hover:bg-white/90 w-full md:w-auto" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
            {data.primaryButton}
          </a>
        </div>
      </div>
    </section>
  )
}
