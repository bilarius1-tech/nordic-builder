import type { ProtoViewMode } from '@/proto/registry'

export type HeroIdeas02Data = {
  title: string
  subtitle: string
  ctaLabel: string
  ctaHref: string
  points: Array<{ title: string; text: string }>
}

export function getHeroIdeas02DefaultData(): HeroIdeas02Data {
  return {
    title: 'Соберите сайт за вечер — без “зоопарка” настроек',
    subtitle: 'PROTO-режим помогает быстро выбрать верстку. Потом переносим в конструктор по стандарту.',
    ctaLabel: 'Открыть редактор',
    ctaHref: '/editor',
    points: [
      { title: 'Быстро', text: '3 варианта → выбор → доработка.' },
      { title: 'Адаптив', text: 'Проверка mobile/tablet/desktop сразу.' },
      { title: 'Дальше в систему', text: 'Promote в полноценный блок со schema/overrides.' },
    ],
  }
}

function padY(viewMode: ProtoViewMode) {
  if (viewMode === 'mobile') return 'py-10'
  if (viewMode === 'tablet') return 'py-14'
  return 'py-20'
}

export function HeroIdeas02V1(props: { data: HeroIdeas02Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const isMobile = viewMode === 'mobile'

  return (
    <section className={`bg-snow ${padY(viewMode)} px-6`}>
      <div className="max-w-[1100px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          <div className="space-y-4">
            <div className="nb-h1" style={{ ['--nb-font-size' as any]: isMobile ? '2.1rem' : '3.0rem' }}>
              {data.title}
            </div>
            <div className="nb-h2 text-slate" style={{ ['--nb-font-size' as any]: isMobile ? '1rem' : '1.125rem' }}>
              {data.subtitle}
            </div>
            <div className="pt-2">
              <a href={data.ctaHref} className="btn btn-primary">{data.ctaLabel}</a>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
            {data.points.map((p, idx) => (
              <div key={idx} className="nb-card p-5">
                <div className="text-sm font-semibold text-night">{p.title}</div>
                <div className="text-sm text-slate mt-1">{p.text}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export function HeroIdeas02V2(props: { data: HeroIdeas02Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const isMobile = viewMode === 'mobile'

  return (
    <section className={`bg-white ${padY(viewMode)} px-6`}>
      <div className="max-w-[1100px] mx-auto">
        <div className="nb-surface p-6 sm:p-10 rounded-[var(--surface-radius)] shadow-nordic">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <div className="nb-h1" style={{ ['--nb-font-size' as any]: isMobile ? '2.0rem' : '2.7rem' }}>
                {data.title}
              </div>
              <div className="nb-h2 text-slate" style={{ ['--nb-font-size' as any]: isMobile ? '1rem' : '1.125rem' }}>
                {data.subtitle}
              </div>
              <a href={data.ctaHref} className="btn btn-primary">{data.ctaLabel}</a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 gap-3">
              {data.points.map((p, idx) => (
                <div key={idx} className="border border-light-gray rounded-xl p-4 bg-white">
                  <div className="text-sm font-semibold text-night">{p.title}</div>
                  <div className="text-sm text-slate mt-1">{p.text}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function HeroIdeas02V3(props: { data: HeroIdeas02Data; viewMode: ProtoViewMode }) {
  const { data, viewMode } = props
  const isMobile = viewMode === 'mobile'

  return (
    <section className={`bg-snow ${padY(viewMode)} px-6`}>
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center max-w-[900px] mx-auto space-y-4">
          <div className="nb-h1" style={{ ['--nb-font-size' as any]: isMobile ? '2.2rem' : '3.2rem' }}>
            {data.title}
          </div>
          <div className="nb-h2 text-slate" style={{ ['--nb-font-size' as any]: isMobile ? '1rem' : '1.2rem' }}>
            {data.subtitle}
          </div>
          <div>
            <a href={data.ctaHref} className="btn btn-primary">{data.ctaLabel}</a>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {data.points.map((p, idx) => (
            <div key={idx} className="nb-card p-6">
              <div className="text-sm font-semibold text-night">{p.title}</div>
              <div className="text-sm text-slate mt-2">{p.text}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
