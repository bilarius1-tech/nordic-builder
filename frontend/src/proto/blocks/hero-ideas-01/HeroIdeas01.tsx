import type { ProtoViewMode } from '@/proto/registry'

export type HeroIdeas01Data = {
  kicker: string
  title: string
  subtitle: string
  primaryCtaLabel: string
  primaryCtaHref: string
  secondaryCtaLabel: string
  secondaryCtaHref: string
  imageSrc: string
  imageAlt: string
}

export function getHeroIdeas01DefaultData(): HeroIdeas01Data {
  return {
    kicker: 'Херо (прототип)',
    title: 'Чистый скандинавский дизайн для вашего сайта',
    subtitle: 'Быстрый конструктор: соберите страницу, проверьте адаптив и экспортируйте на свой хостинг.',
    primaryCtaLabel: 'Попробовать редактор',
    primaryCtaHref: '/editor',
    secondaryCtaLabel: 'Посмотреть примеры',
    secondaryCtaHref: '/__block-previews',
    imageSrc: '/1.jpg',
    imageAlt: 'Пример херо-изображения',
  }
}

function padY(viewMode: ProtoViewMode) {
  if (viewMode === 'mobile') return 'py-10'
  if (viewMode === 'tablet') return 'py-14'
  return 'py-20'
}

export function HeroIdeas01V1(props: { data: HeroIdeas01Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const isMobile = viewMode === 'mobile'

  return (
    <section className={`bg-white ${padY(viewMode)} px-6`}>
      <div className="max-w-[1100px] mx-auto">
        <div className="text-center space-y-4">
          <div className="text-xs uppercase tracking-widest text-slate">{data.kicker}</div>
          <div className="nb-h1" style={{ ['--nb-font-size' as any]: isMobile ? '2.2rem' : '3.2rem' }}>
            {data.title}
          </div>
          <div className="nb-h2 text-slate max-w-[780px] mx-auto" style={{ ['--nb-font-size' as any]: isMobile ? '1rem' : '1.2rem' }}>
            {data.subtitle}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a href={data.primaryCtaHref} className="btn btn-primary">{data.primaryCtaLabel}</a>
            <a href={data.secondaryCtaHref} className="btn btn-secondary">{data.secondaryCtaLabel}</a>
          </div>
        </div>

        <div className="mt-10">
          <div className="nb-media overflow-hidden">
            <img src={data.imageSrc} alt={data.imageAlt} className="w-full h-[260px] sm:h-[380px] object-cover" />
          </div>
        </div>
      </div>
    </section>
  )
}

export function HeroIdeas01V2(props: { data: HeroIdeas01Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const isMobile = viewMode === 'mobile'

  return (
    <section className={`bg-white ${padY(viewMode)} px-6`}>
      <div className="max-w-[1200px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <div className="text-xs uppercase tracking-widest text-slate">{data.kicker}</div>
            <div className="nb-h1" style={{ ['--nb-font-size' as any]: isMobile ? '2.2rem' : '3.1rem' }}>
              {data.title}
            </div>
            <div className="nb-h2 text-slate" style={{ ['--nb-font-size' as any]: isMobile ? '1rem' : '1.125rem' }}>
              {data.subtitle}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-start gap-3">
              <a href={data.primaryCtaHref} className="btn btn-primary">{data.primaryCtaLabel}</a>
              <a href={data.secondaryCtaHref} className="btn btn-secondary">{data.secondaryCtaLabel}</a>
            </div>
          </div>

          <div className="nb-media overflow-hidden">
            <img src={data.imageSrc} alt={data.imageAlt} className="w-full h-[260px] sm:h-[360px] object-cover" />
          </div>
        </div>
      </div>
    </section>
  )
}

export function HeroIdeas01V3(props: { data: HeroIdeas01Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const isMobile = viewMode === 'mobile'

  return (
    <section className={`relative ${padY(viewMode)} px-6`}>
      <div className="absolute inset-0">
        <img src={data.imageSrc} alt="" aria-hidden="true" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/40" />
      </div>

      <div className="relative max-w-[1100px] mx-auto">
        <div className="nb-surface p-6 sm:p-10 rounded-[var(--surface-radius)] shadow-nordic max-w-[760px]">
          <div className="text-xs uppercase tracking-widest text-slate">{data.kicker}</div>
          <div className="mt-3 nb-h1" style={{ ['--nb-font-size' as any]: isMobile ? '2.0rem' : '2.8rem' }}>
            {data.title}
          </div>
          <div className="mt-3 nb-h2 text-slate" style={{ ['--nb-font-size' as any]: isMobile ? '1rem' : '1.125rem' }}>
            {data.subtitle}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-start gap-3">
            <a href={data.primaryCtaHref} className="btn btn-primary">{data.primaryCtaLabel}</a>
            <a href={data.secondaryCtaHref} className="btn btn-secondary">{data.secondaryCtaLabel}</a>
          </div>
        </div>
      </div>
    </section>
  )
}
