import type { ProtoViewMode } from '@/proto/registry'
import NbIcon from '@/components/UI/NbIcon'

type SampleData = {
  badge: string
  title: string
  subtitle: string
  primaryButton: string
  primaryHref: string
  secondaryButton: string
  secondaryHref: string
  imageSrc: string
  imageAlt: string
  videoSrc: string
  videoPoster: string
  videoPosterAlt: string
  items: Array<{ icon: string; title: string; text: string }>
}

export function getSampleDefaultData(): SampleData {
  return {
    badge: 'Примитивы Nordic Builder',
    title: 'Sample proto — витрина дизайн-системы',
    subtitle: 'Этот прототип — наглядный пример: из каких примитивов строятся блоки (поверхности, текст, кнопки, медиа, иконки, плашки, разделители). Можно копировать кусками.',
    primaryButton: 'Primary CTA',
    primaryHref: '/editor',
    secondaryButton: 'Secondary CTA',
    secondaryHref: '/__proto',
    imageSrc: '/1.jpg',
    imageAlt: 'Пример изображения',
    videoSrc: '/videos.mp4',
    videoPoster: '/2.jpg',
    videoPosterAlt: 'Постер видео (fallback)',
    items: [
      { icon: 'lucide:layers', title: 'Поверхности', text: 'Используй nb-surface / nb-card / nb-media.' },
      { icon: 'lucide:mouse-pointer-click', title: 'Кнопки', text: 'CTA — global-button (primary/secondary), без кастомных цветов.' },
      { icon: 'lucide:shield-check', title: 'Правила', text: 'Без hex/градиентов/запрещённых теней; иконки — через NbIcon.' },
    ],
  }
}

export function SampleProtoVariant(props: { data: SampleData; viewMode: ProtoViewMode; layout: 'grid' | 'stack' | 'wide' }) {
  const { data, viewMode, layout } = props
  const isMobile = viewMode === 'mobile'
  const isTablet = viewMode === 'tablet'

  const padY = isMobile ? 'py-14' : isTablet ? 'py-18' : 'py-22'

  return (
    <section className={`bg-snow text-night px-6 ${padY}`}>
      <div className="max-w-[1140px] mx-auto">
        <div className={`grid ${isMobile ? 'grid-cols-1 gap-8' : 'grid-cols-12 gap-8'} items-start`}>
          <div className={isMobile ? '' : 'col-span-7'}>
            <div className="inline-flex items-center gap-2 nb-surface border border-light-gray shadow-nordic px-3 py-1 rounded-full">
              <NbIcon icon="lucide:sparkles" className="text-night" />
              <div className="text-xs font-semibold text-night">{data.badge}</div>
            </div>

            <div className="mt-4 nb-h1" style={{ ['--nb-font-size' as any]: isMobile ? '2.1rem' : '3rem' }}>
              {data.title}
            </div>
            <div className="mt-2 nb-h2 text-slate" style={{ ['--nb-font-size' as any]: isMobile ? '1rem' : '1.125rem' }}>
              {data.subtitle}
            </div>

            <div className={`mt-6 flex ${isMobile ? 'flex-col w-full' : 'flex-row'} gap-3`}>
              <a href={data.primaryHref} className="global-button" data-variant="primary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                {data.primaryButton}
              </a>
              <a href={data.secondaryHref} className="global-button" data-variant="secondary" style={{ padding: '0.95rem 1.35rem', fontSize: '1rem' }}>
                {data.secondaryButton}
              </a>
            </div>

            <div className="mt-8 border-t border-light-gray" />

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {data.items.map((it, idx) => (
                <div key={idx} className="nb-card p-5">
                  <div className="flex items-start gap-3">
                    <div className="nb-surface border border-light-gray shadow-nordic w-10 h-10 rounded-full flex items-center justify-center">
                      <NbIcon icon={it.icon} className="text-night" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-night">{it.title}</div>
                      <div className="text-sm text-slate mt-1">{it.text}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={isMobile ? '' : 'col-span-5'}>
            <div className="nb-card p-5">
              <div className="text-sm font-semibold text-night">Медиа: изображение (nb-media)</div>
              <div className="text-sm text-slate mt-1">Картинка — локальная (/1.jpg), alt задан, loading=lazy.</div>

              <div className="mt-4 nb-media border border-light-gray shadow-nordic-lg overflow-hidden">
                <img src={data.imageSrc} alt={data.imageAlt} className="w-full h-full object-cover aspect-[16/10]" loading="lazy" />
              </div>

              <div className="mt-6 border-t border-light-gray" />

              <div className="mt-6 text-sm font-semibold text-night">Медиа: видео-паттерн (poster fallback)</div>
              <div className="text-sm text-slate mt-1">
                В PROTO можно показать правильный шаблон: если videoSrc пустой — рендерим постер + overlay.
              </div>

              <div className="mt-4 nb-media border border-light-gray shadow-nordic-lg overflow-hidden relative">
                {String(data.videoSrc || '').trim() ? (
                  <video
                    className="w-full h-full object-cover aspect-[16/10]"
                    src={data.videoSrc}
                    poster={data.videoPoster}
                    autoPlay
                    muted
                    loop
                    playsInline
                    controls={false}
                  />
                ) : (
                  <>
                    <img
                      src={data.videoPoster}
                      alt={data.videoPosterAlt}
                      className="w-full h-full object-cover aspect-[16/10]"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="nb-surface border border-light-gray shadow-nordic w-16 h-16 rounded-full flex items-center justify-center">
                        <NbIcon icon="lucide:play" size={26} className="text-night" />
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="mt-3 nb-surface border border-light-gray shadow-nordic px-3 py-2 rounded-lg">
                <div className="text-xs font-semibold text-night">Подсказка</div>
                <div className="text-xs text-slate mt-1">
                  Для реального видео вставь <span className="font-mono">nb-asset://...</span> или прямую ссылку на <span className="font-mono">.mp4/.webm</span> в поле <span className="font-mono">videoSrc</span>.
                </div>
              </div>
            </div>

            {layout !== 'stack' && (
              <div className="mt-4 nb-card p-5 bg-night text-white border border-white/10">
                <div className="flex items-center gap-2">
                  <NbIcon icon="lucide:moon" className="text-white" />
                  <div className="text-sm font-semibold">Тёмная поверхность</div>
                </div>
                <div className="text-sm text-white/80 mt-1">
                  Для тёмных секций: <span className="font-mono">bg-night</span> + <span className="font-mono">text-white</span> и белый с прозрачностью (white/..), без “цветных” акцентов.
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-semibold">Плашка</span>
                  <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-semibold">Ещё плашка</span>
                  <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-semibold">И ещё</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 border-t border-light-gray" />

        <div className="mt-6 text-xs text-slate">
          Layout: <span className="font-mono">{layout}</span>. ViewMode: <span className="font-mono">{viewMode}</span>.
        </div>
      </div>
    </section>
  )
}
