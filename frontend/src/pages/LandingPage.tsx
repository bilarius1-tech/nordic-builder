import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { AdminStateV1 } from '@utils/adminApi'
import { fetchAdminStatePublic, getPublishedDevlogPosts } from '@utils/adminStatePublic'
import SiteHeader from '@components/SiteChrome/SiteHeader'
import SiteFooter from '@components/SiteChrome/SiteFooter'
import NbIcon from '@components/UI/NbIcon'

function renderMultiline(text: string) {
  const lines = String(text || '').split(/\n/g)
  return lines.map((line, idx) => (
    <span key={idx}>
      {idx ? <br /> : null}
      {line}
    </span>
  ))
}

export default function LandingPage() {
  const [adminState, setAdminState] = useState<AdminStateV1 | null>(null)
  const [isPolicyOpen, setIsPolicyOpen] = useState(false)
  const baseUrl = import.meta.env.BASE_URL

  useEffect(() => {
    // Yandex OAuth redirect: user returns to https://nordic-builder.ru/?code=...&state=...
    // Forward to server-side callback handler.
    const sp = new URLSearchParams(window.location.search)
    const code = sp.get('code')
    const state = sp.get('state')
    if (code && state) {
      const url = `/__auth_api.php?action=yandexCallback&code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`
      window.location.replace(url)
      return
    }

    void fetchAdminStatePublic().then(setAdminState)
  }, [])

  const posts = useMemo(() => getPublishedDevlogPosts(adminState).slice(0, 4), [adminState])

  const landingContent: any = adminState?.site?.pages?.['/']?.content || {}
  const requestedSeoH1 = 'Nordic Builder — Новый Российский конструктор сайтов'
  const rawHeroTitle = String(landingContent.heroTitle || '').trim()
  const legacyHeroDefaults = new Set([
    '',
    'Сайт за вечер.\nКод — лёгкий.\nХостинг — ваш.',
    'Сайт за вечер.\nКод — легкий.\nХостинг — ваш.',
    'Nordic Builder',
  ])
  const heroTitle = legacyHeroDefaults.has(rawHeroTitle) ? requestedSeoH1 : rawHeroTitle
  const heroSubtitle = String(
    landingContent.heroSubtitle ||
      'Nordic Builder — локальный конструктор: собираете страницы из блоков, настраиваете дизайн и экспортируете статический сайт в ZIP. Никакой привязки к платформе — просто загружаете на свой хостинг.'
  ).trim()
  const primaryCtaLabel = String(landingContent.primaryCtaLabel || 'Начать бесплатно').trim()
  const primaryCtaHref = String(landingContent.primaryCtaHref || '/editor').trim() || '/editor'
  const secondaryCtaLabel = String(landingContent.secondaryCtaLabel || 'Узнать больше').trim()
  const secondaryCtaHref = String(landingContent.secondaryCtaHref || '#features').trim() || '#features'

  const featuresTitle = String(landingContent.featuresTitle || 'Преимущества').trim()
  const featuresSubtitle = String(
    landingContent.featuresSubtitle ||
      'Главная идея: вы получаете быстрый редактор и чистый статический сайт, который можно разместить где угодно.'
  ).trim()

  const defaultFeatureCards = [
    { iconClass: 'fas fa-feather', title: 'Лёгкий код', text: 'Экспорт — статический HTML/CSS, без лишней “магии” и тяжёлых рантаймов.' },
    { iconClass: 'fas fa-server', title: 'Ваш хостинг', text: 'Сайт не привязан к платформе: выгрузили ZIP → загрузили на свой сервер.' },
    { iconClass: 'fas fa-bolt', title: 'Скорость', text: 'Быстро редактировать и быстро отдавать: меньше кода — больше пользы.' },
    { iconClass: 'fas fa-file-arrow-down', title: 'Локальное хранение', text: 'Проект — это файл. Его можно переносить, бэкапить и хранить у себя.' },
    { iconClass: 'fas fa-magnifying-glass', title: 'SEO + AI‑доступность', text: 'Семантика, мета‑теги и чистая структура страниц: проще индексировать и понимать контент.' },
    { iconClass: 'fas fa-layer-group', title: 'Оверлеи', text: 'Cookie bar и плавающие кнопки — настраиваются и работают в экспорте.' },
    { iconClass: 'fas fa-calculator', title: 'Калькуляторы', text: 'Готовые калькуляторы (лестницы, универсальный, смета) — в редакторе и в экспорте.' },
    { iconClass: 'fas fa-icons', title: 'Фавикон уже продуман', text: 'Не нужно искать размеры и форматы: фавиконы и webmanifest уже есть и настраиваются.' },
    { iconClass: 'fas fa-palette', title: 'Глобальная дизайн‑система', text: 'Единые стили кнопок и цветов: всё выглядит одинаково аккуратно, без “бардака”.' },
  ]

  const featureCards = Array.isArray(landingContent.featureCards) ? landingContent.featureCards : defaultFeatureCards

  useEffect(() => {
    if (!isPolicyOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPolicyOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isPolicyOpen])

  return (
    <div className="min-h-screen bg-snow">
      <SiteHeader />

      {/* Hero */}
      <section className="py-20 px-6">
        <div className="container mx-auto max-w-4xl text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-night mb-6 leading-[1.05]">
            {renderMultiline(heroTitle)}
          </h1>
          <p className="text-xl text-slate mb-10 max-w-3xl mx-auto">{heroSubtitle}</p>
          <div className="flex gap-4 justify-center">
            <a href={primaryCtaHref} className="btn btn-primary text-lg">{primaryCtaLabel}</a>
            <a href={secondaryCtaHref} className="btn btn-secondary text-lg">{secondaryCtaLabel}</a>
          </div>

          <div className="mt-6 flex flex-wrap gap-2 justify-center">
            <span className="px-3 py-1 rounded-full border border-light-gray bg-white text-xs text-slate">Static ZIP export</span>
            <span className="px-3 py-1 rounded-full border border-light-gray bg-white text-xs text-slate">SEO‑friendly</span>
            <span className="px-3 py-1 rounded-full border border-light-gray bg-white text-xs text-slate">AI‑доступность</span>
            <span className="px-3 py-1 rounded-full border border-light-gray bg-white text-xs text-slate">Ваш хостинг</span>
            <Link
              to="/konstruktor-saitov"
              className="px-3 py-1 rounded-full border border-light-gray bg-white text-xs text-pine font-semibold hover:underline"
            >
              Страницы под запросы →
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <div className="rounded-2xl border border-light-gray bg-white/70 backdrop-blur px-4 py-4">
              <div className="text-xs text-slate">Экспорт</div>
              <div className="mt-1 text-sm font-semibold text-night">Работает на вашем хостинге</div>
              <div className="mt-1 text-xs text-slate">Отдаёте как обычные HTML/CSS файлы</div>
            </div>
            <div className="rounded-2xl border border-light-gray bg-white/70 backdrop-blur px-4 py-4">
              <div className="text-xs text-slate">Скорость</div>
              <div className="mt-1 text-sm font-semibold text-night">Быстрый редактор</div>
              <div className="mt-1 text-xs text-slate">Без лишней тяжести и зависимостей</div>
            </div>
            <div className="rounded-2xl border border-light-gray bg-white/70 backdrop-blur px-4 py-4">
              <div className="text-xs text-slate">Контроль</div>
              <div className="mt-1 text-sm font-semibold text-night">Проект — ваш файл</div>
              <div className="mt-1 text-xs text-slate">Можно хранить локально и переносить</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-6 bg-white">
        <div className="container mx-auto max-w-6xl">
          <h3 className="text-4xl font-heading font-bold text-center mb-4">{featuresTitle}</h3>
          <p className="text-center text-slate max-w-3xl mx-auto mb-14">{featuresSubtitle}</p>

          <div className="grid md:grid-cols-3 gap-8">
            {(featureCards || []).slice(0, 9).map((c: any, idx: number) => (
              <div key={idx} className="card text-center">
                <div className="w-16 h-16 bg-pine/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <NbIcon icon={String(c?.iconClass || 'fas fa-feather')} className="w-8 h-8 text-pine" />
                </div>
                <h4 className="text-xl font-heading font-semibold mb-3">{String(c?.title || '')}</h4>
                <p className="text-slate">{String(c?.text || '')}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations */}
      <section className="py-20 px-6 bg-night text-white">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <div className="text-xs uppercase tracking-[0.2em] text-white/60">Интеграции</div>
            <h3 className="mt-3 text-4xl font-heading font-bold">Умные функции для роста</h3>
            <p className="mt-4 text-white/70 max-w-3xl mx-auto">
              Встроенные интеграции помогают быстро запустить AI‑SEO и получать заявки без потерь.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                  <NbIcon icon="fa-robot" className="w-5 h-5 text-white" />
                </div>
                <div className="text-sm text-white/70">AI‑интеграция</div>
              </div>
              <h4 className="mt-4 text-2xl font-heading font-semibold">GigaChat на вашем сайте</h4>
              <p className="mt-3 text-white/70">
                Генерируйте Title/Description/Keywords по реальному контенту страницы. Без воды про «настройки» — только по теме сайта.
              </p>
              <ul className="mt-5 space-y-2 text-sm text-white/70">
                <li>• Учитывает контент главной и выбранной страницы</li>
                <li>• Можно добавить собственный промпт для точности</li>
                <li>• Результат сразу готов к копированию</li>
              </ul>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                  <NbIcon icon="fa-paper-plane" className="w-5 h-5 text-white" />
                </div>
                <div className="text-sm text-white/70">Лиды и формы</div>
              </div>
              <h4 className="mt-4 text-2xl font-heading font-semibold">Заявки сразу в Telegram</h4>
              <p className="mt-3 text-white/70">
                Все заявки из форм моментально приходят в Telegram. Не нужно CRM, не теряются лиды, всё под рукой.
              </p>
              <ul className="mt-5 space-y-2 text-sm text-white/70">
                <li>• Уведомления в режиме реального времени</li>
                <li>• Поддержка нескольких получателей</li>
                <li>• Готово к использованию без сложной настройки</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Why speed */}
      <section className="py-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-8 items-start">
            <div className="card">
              <h3 className="text-3xl font-heading font-bold text-night">Почему сайты быстрые</h3>
              <p className="mt-3 text-slate">
                Мы делаем ставку на статический экспорт и предсказуемый фронт. Это часто даёт заметно лучшую скорость
                загрузки, чем у многих SaaS‑конструкторов (например, Tilda/Wix), где на странице бывает больше скриптов.
              </p>
              <ul className="mt-5 space-y-2 text-slate">
                <li>• Статический HTML/CSS + минимальный JS только там, где нужен (галерея, оверлеи)</li>
                <li>• Контроль над хостингом и кешированием: CDN/HTTP‑заголовки — на вашей стороне</li>
                <li>• Чистая структура контента: заголовки, списки, ссылки — без “шумных” обёрток</li>
              </ul>
            </div>

            <div className="card">
              <div className="text-xs text-slate">Для SEO и “AI‑поиска” важно</div>
              <div className="mt-2 text-lg font-heading font-bold text-night">Понятная разметка + доступность</div>
              <p className="mt-2 text-slate">
                Когда контент структурирован и доступен, его проще интерпретируют и поисковые роботы, и ассистенты.
              </p>
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-light-gray bg-white px-4 py-4">
                  <div className="text-xs text-slate">Семантика</div>
                  <div className="mt-1 text-sm font-semibold text-night">Заголовки и секции</div>
                  <div className="mt-1 text-xs text-slate">Логичная иерархия H1–H3</div>
                </div>
                <div className="rounded-2xl border border-light-gray bg-white px-4 py-4">
                  <div className="text-xs text-slate">Доступность</div>
                  <div className="mt-1 text-sm font-semibold text-night">Тексты и alt</div>
                  <div className="mt-1 text-xs text-slate">Понятные подписи и описания</div>
                </div>
                <div className="rounded-2xl border border-light-gray bg-white px-4 py-4">
                  <div className="text-xs text-slate">Трекинг</div>
                  <div className="mt-1 text-sm font-semibold text-night">Без мусора</div>
                  <div className="mt-1 text-xs text-slate">Подключаете только нужное</div>
                </div>
                <div className="rounded-2xl border border-light-gray bg-white px-4 py-4">
                  <div className="text-xs text-slate">Контроль</div>
                  <div className="mt-1 text-sm font-semibold text-night">Ваши файлы</div>
                  <div className="mt-1 text-xs text-slate">Никакого vendor lock‑in</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 grid lg:grid-cols-2 gap-8 items-start">
            <div className="card">
              <div className="text-xs text-slate">Сравнение</div>
              <h3 className="mt-2 text-3xl font-heading font-bold text-night">Nordic Builder vs SaaS‑конструкторы</h3>
              <p className="mt-3 text-slate">
                Без токсичности: просто разные подходы. Мы — про контроль и лёгкий экспорт.
              </p>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-xs text-slate">
                      <th className="py-2 pr-3">Критерий</th>
                      <th className="py-2 px-3">Nordic Builder</th>
                      <th className="py-2 pl-3">SaaS‑конструкторы</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm text-night">
                    <tr className="border-t border-light-gray">
                      <td className="py-3 pr-3 text-slate">Хостинг</td>
                      <td className="py-3 px-3">Ваш</td>
                      <td className="py-3 pl-3">Обычно внутри платформы</td>
                    </tr>
                    <tr className="border-t border-light-gray">
                      <td className="py-3 pr-3 text-slate">Экспорт</td>
                      <td className="py-3 px-3">ZIP со статикой</td>
                      <td className="py-3 pl-3">Часто ограничен / отсутствует</td>
                    </tr>
                    <tr className="border-t border-light-gray">
                      <td className="py-3 pr-3 text-slate">Скорость</td>
                      <td className="py-3 px-3">Часто быстрее за счёт меньшего JS</td>
                      <td className="py-3 pl-3">Часто больше скриптов и виджетов</td>
                    </tr>
                    <tr className="border-t border-light-gray">
                      <td className="py-3 pr-3 text-slate">SEO/структура</td>
                      <td className="py-3 px-3">Семантика и контроль разметки</td>
                      <td className="py-3 pl-3">Зависит от шаблонов и платформы</td>
                    </tr>
                    <tr className="border-t border-light-gray">
                      <td className="py-3 pr-3 text-slate">Vendor lock‑in</td>
                      <td className="py-3 px-3">Минимальный</td>
                      <td className="py-3 pl-3">Обычно выше</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <div className="text-xs text-slate">Мокап</div>
              <h3 className="mt-2 text-3xl font-heading font-bold text-night">Как выглядит редактор</h3>
              <p className="mt-3 text-slate">Структура блоков, настройки и предпросмотр — всё в одном окне.</p>

              <div className="mt-5 rounded-2xl border border-light-gray overflow-hidden bg-white">
                <img
                  src={`${baseUrl}screenshots/landing-editor.png`}
                  alt="Скрин редактора Nordic Builder"
                  className="w-full h-auto block"
                  loading="lazy"
                />
              </div>

              <div className="mt-5 flex gap-3">
                <a href="/editor" className="btn btn-primary">Попробовать</a>
                <a href="#pricing" className="btn btn-secondary">Посмотреть планы</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Blocks */}
      <section id="blocks" className="py-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="flex items-end justify-between gap-6 mb-10">
            <div>
              <h3 className="text-4xl font-heading font-bold">Блоки</h3>
              <p className="mt-3 text-slate max-w-2xl">Собирайте страницы из готовых секций и настраивайте контент.</p>
            </div>
            <a href="/editor" className="btn btn-secondary">Открыть библиотеку</a>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="card">
              <div className="text-xs text-slate">Меню</div>
              <div className="mt-2 text-lg font-heading font-bold text-night">Глобальные хедеры</div>
              <p className="mt-2 text-slate">Один раз настроили — применяется ко всем страницам и экспортируется.</p>
            </div>
            <div className="card">
              <div className="text-xs text-slate">Галерея</div>
              <div className="mt-2 text-lg font-heading font-bold text-night">Lightbox в экспорте</div>
              <p className="mt-2 text-slate">Клики по фото работают даже в статическом ZIP.</p>
            </div>
            <div className="card">
              <div className="text-xs text-slate">Дизайн</div>
              <div className="mt-2 text-lg font-heading font-bold text-night">Единый стиль</div>
              <p className="mt-2 text-slate">Глобальная типографика и аккуратные пресеты под скандинавскую эстетику.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Project News */}
      <section id="news" className="py-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="flex items-end justify-between gap-6 mb-10">
            <div>
              <h3 className="text-4xl font-heading font-bold">Новости проекта</h3>
              <p className="mt-3 text-slate max-w-2xl">
                Дневник разработки: что мы добавили и куда движемся дальше.
              </p>
            </div>
            <Link to="/blog" className="btn btn-secondary">Весь блог</Link>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {posts.length ? (
              posts.map((p) => (
                <article key={p.id} className="card">
                  <div className="text-xs text-slate tabular-nums">{p.date}</div>
                  <h4 className="mt-2 text-2xl font-heading font-bold text-night">
                    <Link to={`/blog/${encodeURIComponent(p.slug)}`} className="hover:text-pine transition">
                      {p.title}
                    </Link>
                  </h4>
                  <p className="mt-3 text-slate">{p.excerpt}</p>
                  <div className="mt-4">
                    <Link to={`/blog/${encodeURIComponent(p.slug)}`} className="text-pine font-semibold hover:underline">
                      Читать →
                    </Link>
                  </div>
                </article>
              ))
            ) : (
              <div className="card text-slate">Загружаю новости…</div>
            )}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 px-6 bg-white">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h3 className="text-4xl font-heading font-bold">Цены</h3>
            <p className="mt-3 text-slate max-w-2xl mx-auto">База — бесплатно. Платно только экспорт и импорт проектов.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="card">
              <div className="text-xs text-slate">БЕСПЛАТНО</div>
              <div className="mt-2 text-2xl font-heading font-bold text-night">Для старта</div>
              <ul className="mt-4 space-y-2 text-slate">
                <li>• Редактор</li>
                <li>• Блоки и оверлеи</li>
                <li>• Хостинг где угодно (после экспорта)</li>
              </ul>
              <div className="mt-6">
                <a href="/editor" className="btn btn-primary">Начать</a>
              </div>
            </div>

            <div className="card border border-pine/30">
              <div className="text-xs text-slate">ПЛАТНО</div>
              <div className="mt-2 text-2xl font-heading font-bold text-night">Экспорт / Импорт</div>
              <ul className="mt-4 space-y-2 text-slate">
                <li>• Экспорт проекта в ZIP (для размещения на хостинге)</li>
                <li>• Импорт проекта обратно в редактор</li>
                <li>• Перенос между компьютерами/командой</li>
              </ul>
              <div className="mt-6">
                <Link to="/pro" className="btn btn-secondary">Подробнее</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter onOpenPolicy={() => setIsPolicyOpen(true)} />

      {isPolicyOpen ? (
        <div
          className="fixed inset-0 z-[100] bg-night/60 backdrop-blur-sm px-4 py-8 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Политика обработки персональных данных"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsPolicyOpen(false)
          }}
        >
          <div className="mx-auto w-full max-w-3xl rounded-2xl bg-white shadow-xl border border-light-gray">
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-light-gray">
              <div>
                <div className="text-xs text-slate">Документ</div>
                <div className="text-lg font-heading font-bold text-night">Политика обработки персональных данных</div>
              </div>
              <div className="flex items-center gap-2">
                <Link to="/poll" className="btn btn-secondary" onClick={() => setIsPolicyOpen(false)}>
                  Открыть страницу
                </Link>
                <button type="button" className="btn btn-secondary" onClick={() => setIsPolicyOpen(false)}>
                  Закрыть
                </button>
              </div>
            </div>

            <div className="px-6 py-6 max-h-[75vh] overflow-y-auto">
              <div className="prose prose-slate max-w-none">
                <h1>Политика в отношении обработки персональных данных</h1>
                <h2>1. Общие положения</h2>
                <p>
                  Настоящая политика обработки персональных данных составлена в соответствии с требованиями Федерального закона от
                  27.07.2006. № 152-ФЗ «О персональных данных» (далее — Закон о персональных данных) и определяет порядок обработки
                  персональных данных и меры по обеспечению безопасности персональных данных, предпринимаемые Nordic-Builder (далее — Оператор).
                </p>
                <p>
                  1.1. Оператор ставит своей важнейшей целью и условием осуществления своей деятельности соблюдение прав и свобод человека и гражданина при обработке его персональных данных, в том числе защиты прав на неприкосновенность частной жизни, личную и семейную тайну.
                </p>
                <p>
                  1.2. Настоящая политика Оператора в отношении обработки персональных данных (далее — Политика) применяется ко всей информации, которую Оператор может получить о посетителях веб-сайта https://nordic-builder.ru.
                </p>

                <h2>2. Основные понятия, используемые в Политике</h2>
                <p>2.1. Автоматизированная обработка персональных данных — обработка персональных данных с помощью средств вычислительной техники.</p>
                <p>2.2. Блокирование персональных данных — временное прекращение обработки персональных данных (за исключением случаев, если обработка необходима для уточнения персональных данных).</p>
                <p>2.3. Веб-сайт — совокупность графических и информационных материалов, а также программ для ЭВМ и баз данных, обеспечивающих их доступность в сети интернет по сетевому адресу https://nordic-builder.ru.</p>
                <p>2.4. Информационная система персональных данных — совокупность содержащихся в базах данных персональных данных и обеспечивающих их обработку информационных технологий и технических средств.</p>
                <p>2.5. Обезличивание персональных данных — действия, в результате которых невозможно определить без использования дополнительной информации принадлежность персональных данных конкретному Пользователю или иному субъекту персональных данных.</p>
                <p>2.6. Обработка персональных данных — любое действие (операция) или совокупность действий (операций), совершаемых с использованием средств автоматизации или без использования таких средств с персональными данными, включая сбор, запись, систематизацию, накопление, хранение, уточнение (обновление, изменение), извлечение, использование, передачу (распространение, предоставление, доступ), обезличивание, блокирование, удаление, уничтожение персональных данных.</p>
                <p>2.7. Оператор — государственный орган, муниципальный орган, юридическое или физическое лицо, самостоятельно или совместно с другими лицами организующие и/или осуществляющие обработку персональных данных, а также определяющие цели обработки персональных данных, состав персональных данных, подлежащих обработке, действия (операции), совершаемые с персональными данными.</p>
                <p>2.8. Персональные данные — любая информация, относящаяся прямо или косвенно к определенному или определяемому Пользователю веб-сайта https://nordic-builder.ru.</p>
                <p>2.9. Персональные данные, разрешенные субъектом персональных данных для распространения, — персональные данные, доступ неограниченного круга лиц к которым предоставлен субъектом персональных данных путем дачи согласия на обработку персональных данных, разрешенных субъектом персональных данных для распространения в порядке, предусмотренном Законом о персональных данных (далее — персональные данные, разрешенные для распространения).</p>
                <p>2.10. Пользователь — любой посетитель веб-сайта https://nordic-builder.ru.</p>
                <p>2.11. Предоставление персональных данных — действия, направленные на раскрытие персональных данных определенному лицу или определенному кругу лиц.</p>
                <p>2.12. Распространение персональных данных — любые действия, направленные на раскрытие персональных данных неопределенному кругу лиц (передача персональных данных) или на ознакомление с персональными данными неограниченного круга лиц, в том числе обнародование персональных данных в средствах массовой информации, размещение в информационно-телекоммуникационных сетях или предоставление доступа к персональным данным каким-либо иным способом.</p>
                <p>2.13. Трансграничная передача персональных данных — передача персональных данных на территорию иностранного государства органу власти иностранного государства, иностранному физическому или иностранному юридическому лицу.</p>
                <p>2.14. Уничтожение персональных данных — любые действия, в результате которых персональные данные уничтожаются безвозвратно с невозможностью дальнейшего восстановления содержания персональных данных в информационной системе персональных данных и/или уничтожаются материальные носители персональных данных.</p>

                <h2>3. Основные права и обязанности Оператора</h2>
                <p>3.1. Оператор имеет право: — получать от субъекта персональных данных достоверные информацию и/или документы, содержащие персональные данные; — в случае отзыва субъектом персональных данных согласия на обработку персональных данных, а также, направления обращения с требованием о прекращении обработки персональных данных, Оператор вправе продолжить обработку персональных данных без согласия субъекта персональных данных при наличии оснований, указанных в Законе о персональных данных; — самостоятельно определять состав и перечень мер, необходимых и достаточных для обеспечения выполнения обязанностей, предусмотренных Законом о персональных данных и принятыми в соответствии с ним нормативными правовыми актами, если иное не предусмотрено Законом о персональных данных или другими федеральными законами.</p>
                <p>3.2. Оператор обязан: — предоставлять субъекту персональных данных по его просьбе информацию, касающуюся обработки его персональных данных; — организовывать обработку персональных данных в порядке, установленном действующим законодательством РФ; — отвечать на обращения и запросы субъектов персональных данных и их законных представителей в соответствии с требованиями Закона о персональных данных; — сообщать в уполномоченный орган по защите прав субъектов персональных данных по запросу этого органа необходимую информацию в течение 10 дней с даты получения такого запроса; — публиковать или иным образом обеспечивать неограниченный доступ к настоящей Политике в отношении обработки персональных данных; — принимать правовые, организационные и технические меры для защиты персональных данных от неправомерного или случайного доступа к ним, уничтожения, изменения, блокирования, копирования, предоставления, распространения персональных данных, а также от иных неправомерных действий в отношении персональных данных; — прекратить передачу (распространение, предоставление, доступ) персональных данных, прекратить обработку и уничтожить персональные данные в порядке и случаях, предусмотренных Законом о персональных данных; — исполнять иные обязанности, предусмотренные Законом о персональных данных.</p>

                <h2>4. Основные права и обязанности субъектов персональных данных</h2>
                <p>4.1. Субъекты персональных данных имеют право: — получать информацию, касающуюся обработки его персональных данных, за исключением случаев, предусмотренных федеральными законами. Сведения предоставляются субъекту персональных данных Оператором в доступной форме, и в них не должны содержаться персональные данные, относящиеся к другим субъектам персональных данных, за исключением случаев, когда имеются законные основания для раскрытия таких персональных данных. Перечень информации и порядок ее получения установлен Законом о персональных данных; — требовать от оператора уточнения его персональных данных, их блокирования или уничтожения в случае, если персональные данные являются неполными, устаревшими, неточными, незаконно полученными или не являются необходимыми для заявленной цели обработки, а также принимать предусмотренные законом меры по защите своих прав; — выдвигать условие предварительного согласия при обработке персональных данных в целях продвижения на рынке товаров, работ и услуг; — на отзыв согласия на обработку персональных данных, а также, на направление требования о прекращении обработки персональных данных; — обжаловать в уполномоченный орган по защите прав субъектов персональных данных или в судебном порядке неправомерные действия или бездействие Оператора при обработке его персональных данных; — на осуществление иных прав, предусмотренных законодательством РФ.</p>
                <p>4.2. Субъекты персональных данных обязаны: — предоставлять Оператору достоверные данные о себе; — сообщать Оператору об уточнении (обновлении, изменении) своих персональных данных.</p>
                <p>4.3. Лица, передавшие Оператору недостоверные сведения о себе, либо сведения о другом субъекте персональных данных без согласия последнего, несут ответственность в соответствии с законодательством РФ.</p>

                <h2>5. Принципы обработки персональных данных</h2>
                <p>5.1. Обработка персональных данных осуществляется на законной и справедливой основе.</p>
                <p>5.2. Обработка персональных данных ограничивается достижением конкретных, заранее определенных и законных целей. Не допускается обработка персональных данных, несовместимая с целями сбора персональных данных.</p>
                <p>5.3. Не допускается объединение баз данных, содержащих персональные данные, обработка которых осуществляется в целях, несовместимых между собой.</p>
                <p>5.4. Обработке подлежат только персональные данные, которые отвечают целям их обработки.</p>
                <p>5.5. Содержание и объем обрабатываемых персональных данных соответствуют заявленным целям обработки. Не допускается избыточность обрабатываемых персональных данных по отношению к заявленной цели обработки.</p>
                <p>5.6. При обработке персональных данных обеспечивается точность персональных данных, их достаточность, а в необходимых случаях и актуальность по отношению к целям обработки персональных данных. Оператор принимает необходимые меры и/или обеспечивает их принятие по удалению или уточнению неполных или неточных данных.</p>
                <p>5.7. Хранение персональных данных осуществляется в форме, позволяющей определить субъекта персональных данных, не дольше, чем этого требуют цели обработки персональных данных, если срок хранения персональных данных не установлен федеральным законом, договором, стороной которого, выгодоприобретателем или поручителем по которому является субъект персональных данных. Обрабатываемые персональные данные уничтожаются либо обезличиваются по достижении целей обработки или в случае утраты необходимости в достижении этих целей, если иное не предусмотрено федеральным законом.</p>

                <h2>6. Цели обработки персональных данных</h2>
                <p><strong>Цель обработки</strong> — информирование Пользователя посредством отправки электронных писем.</p>
                <p><strong>Персональные данные</strong> — электронный адрес.</p>
                <p><strong>Правовые основания</strong> — Федеральный закон «Об информации, информационных технологиях и о защите информации» от 27.07.2006 N 149-ФЗ.</p>
                <p><strong>Виды обработки персональных данных</strong> — передача персональных данных.</p>

                <h2>7. Условия обработки персональных данных</h2>
                <p>7.1. Обработка персональных данных осуществляется с согласия субъекта персональных данных на обработку его персональных данных.</p>
                <p>7.2. Обработка персональных данных необходима для достижения целей, предусмотренных международным договором Российской Федерации или законом, для осуществления возложенных законодательством Российской Федерации на оператора функций, полномочий и обязанностей.</p>
                <p>7.3. Обработка персональных данных необходима для осуществления правосудия, исполнения судебного акта, акта другого органа или должностного лица, подлежащих исполнению в соответствии с законодательством Российской Федерации об исполнительном производстве.</p>
                <p>7.4. Обработка персональных данных необходима для исполнения договора, стороной которого либо выгодоприобретателем или поручителем по которому является субъект персональных данных, а также для заключения договора по инициативе субъекта персональных данных или договора, по которому субъект персональных данных будет являться выгодоприобретателем или поручителем.</p>
                <p>7.5. Обработка персональных данных необходима для осуществления прав и законных интересов оператора или третьих лиц либо для достижения общественно значимых целей при условии, что при этом не нарушаются права и свободы субъекта персональных данных.</p>
                <p>7.6. Осуществляется обработка персональных данных, доступ неограниченного круга лиц к которым предоставлен субъектом персональных данных либо по его просьбе (далее — общедоступные персональные данные).</p>
                <p>7.7. Осуществляется обработка персональных данных, подлежащих опубликованию или обязательному раскрытию в соответствии с федеральным законом.</p>

                <h2>8. Порядок сбора, хранения, передачи и других видов обработки персональных данных</h2>
                <p>Безопасность персональных данных, которые обрабатываются Оператором, обеспечивается путем реализации правовых, организационных и технических мер, необходимых для выполнения в полном объеме требований действующего законодательства в области защиты персональных данных.</p>
                <p>8.1. Оператор обеспечивает сохранность персональных данных и принимает все возможные меры, исключающие доступ к персональным данным неуполномоченных лиц.</p>
                <p>8.2. Персональные данные Пользователя никогда, ни при каких условиях не будут переданы третьим лицам, за исключением случаев, связанных с исполнением действующего законодательства либо в случае, если субъектом персональных данных дано согласие Оператору на передачу данных третьему лицу для исполнения обязательств по гражданско-правовому договору.</p>
                <p>8.3. В случае выявления неточностей в персональных данных, Пользователь может актуализировать их самостоятельно, путем направления Оператору уведомление на адрес электронной почты Оператора privacy@example.com с пометкой «Актуализация персональных данных».</p>
                <p>8.4. Срок обработки персональных данных определяется достижением целей, для которых были собраны персональные данные, если иной срок не предусмотрен договором или действующим законодательством.</p>
                <p>Пользователь может в любой момент отозвать свое согласие на обработку персональных данных, направив Оператору уведомление посредством электронной почты на электронный адрес Оператора privacy@example.com с пометкой «Отзыв согласия на обработку персональных данных».</p>
                <p>8.5. Вся информация, которая собирается сторонними сервисами, в том числе платежными системами, средствами связи и другими поставщиками услуг, хранится и обрабатывается указанными лицами (Операторами) в соответствии с их Пользовательским соглашением и Политикой конфиденциальности. Субъект персональных данных и/или с указанными документами. Оператор не несет ответственность за действия третьих лиц, в том числе указанных в настоящем пункте поставщиков услуг.</p>
                <p>8.6. Установленные субъектом персональных данных запреты на передачу (кроме предоставления доступа), а также на обработку или условия обработки (кроме получения доступа) персональных данных, разрешенных для распространения, не действуют в случаях обработки персональных данных в государственных, общественных и иных публичных интересах, определенных законодательством РФ.</p>
                <p>8.7. Оператор при обработке персональных данных обеспечивает конфиденциальность персональных данных.</p>
                <p>8.8. Оператор осуществляет хранение персональных данных в форме, позволяющей определить субъекта персональных данных, не дольше, чем этого требуют цели обработки персональных данных, если срок хранения персональных данных не установлен федеральным законом, договором, стороной которого, выгодоприобретателем или поручителем по которому является субъект персональных данных.</p>
                <p>8.9. Условием прекращения обработки персональных данных может являться достижение целей обработки персональных данных, истечение срока действия согласия субъекта персональных данных или требование о прекращении обработки персональных данных, а также выявление неправомерной обработки персональных данных.</p>

                <h2>9. Перечень действий, производимых Оператором с полученными персональными данными</h2>
                <p>9.1. Оператор осуществляет сбор, запись, систематизацию, накопление, хранение, уточнение (обновление, изменение), извлечение, использование, передачу (распространение, предоставление, доступ), обезличивание, блокирование, удаление и уничтожение персональных данных.</p>
                <p>9.2. Оператор осуществляет автоматизированную обработку персональных данных с получением и/или передачей полученной информации по информационно-телекоммуникационным сетям или без таковой.</p>

                <h2>10. Трансграничная передача персональных данных</h2>
                <p>10.1. Оператор до начала осуществления деятельности по трансграничной передаче персональных данных обязан уведомить уполномоченный орган по защите прав субъектов персональных данных о своем намерении осуществлять трансграничную передачу персональных данных (такое уведомление направляется отдельно от уведомления о намерении осуществлять обработку персональных данных).</p>
                <p>10.2. Оператор до подачи вышеуказанного уведомления, обязан получить от органов власти иностранного государства, иностранных физических лиц, иностранных юридических лиц, которым планируется трансграничная передача персональных данных, соответствующие сведения.</p>

                <h2>11. Конфиденциальность персональных данных</h2>
                <p>Оператор и иные лица, получившие доступ к персональным данным, обязаны не раскрывать третьим лицам и не распространять персональные данные без согласия субъекта персональных данных, если иное не предусмотрено федеральным законом.</p>

                <h2>12. Заключительные положения</h2>
                <p>12.1. Пользователь может получить любые разъяснения по интересующим вопросам, касающимся обработки его персональных данных, обратившись к Оператору с помощью электронной почты privacy@example.com.</p>
                <p>12.2. В данном документе будут отражены любые изменения политики обработки персональных данных Оператором. Политика действует бессрочно до замены ее новой версией.</p>
                <p>12.3. Актуальная версия Политики в свободном доступе расположена в сети Интернет по адресу https://nordic-builder.ru/poll.</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
