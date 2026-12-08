import { Link, useLocation } from 'react-router-dom'
import SiteHeader from '@components/SiteChrome/SiteHeader'
import SiteFooter from '@components/SiteChrome/SiteFooter'
import { getSeoLandingByPath } from '@/seo/landings'
import Breadcrumbs from '@components/SiteChrome/Breadcrumbs'

function Faq({ items }: { items: Array<{ q: string; a: string }> }) {
  if (!items.length) return null
  return (
    <section className="py-16 px-6 bg-white">
      <div className="container mx-auto max-w-4xl">
        <h2 className="text-3xl font-heading font-bold text-night">FAQ</h2>
        <div className="mt-6 space-y-3">
          {items.map((it, idx) => (
            <details key={idx} className="card">
              <summary className="cursor-pointer select-none text-lg font-heading font-semibold text-night">
                {it.q}
              </summary>
              <div className="mt-3 text-slate">{it.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function SeoLandingPage() {
  const { pathname } = useLocation()
  const landing = getSeoLandingByPath(pathname)

  if (!landing) {
    return (
      <div className="min-h-screen bg-snow">
        <SiteHeader subtitle="Страница" />
        <main className="container mx-auto px-6 py-14 max-w-3xl">
          <div className="card">
            <div className="text-slate">Страница не найдена.</div>
            <div className="mt-4">
              <Link to="/" className="text-pine font-semibold hover:underline">← На главную</Link>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  const audiences = Array.isArray(landing.audiences) ? landing.audiences : []
  const faq = Array.isArray(landing.faq) ? landing.faq : []

  return (
    <div className="min-h-screen bg-snow">
      <SiteHeader subtitle="Конструктор сайтов" />

      <section className="py-16 px-6">
        <div className="container mx-auto max-w-5xl">
          <Breadcrumbs
            items={[
              { href: '/', label: 'Главная' },
              { href: '/konstruktor-saitov', label: 'Страницы под запросы' },
              { href: landing.path, label: landing.h1 },
            ]}
          />
          <div className="card">
            <h1 className="text-4xl sm:text-5xl font-heading font-bold text-night leading-[1.1]">
              {landing.h1}
            </h1>
            <p className="mt-4 text-lg text-slate max-w-3xl">{landing.lead}</p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/editor" className="btn btn-primary">Начать бесплатно</a>
              <a href="/pro" className="btn btn-secondary">Экспорт и импорт</a>
              <a href="/docs" className="btn btn-secondary">Документация</a>
            </div>

            {audiences.length ? (
              <div className="mt-8">
                <div className="text-xs text-slate">Подходит для</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {audiences.map((a) => (
                    <span key={a} className="px-3 py-1 rounded-full border border-light-gray bg-white text-xs text-slate">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-8 grid lg:grid-cols-3 gap-6">
            <div className="card">
              <div className="text-xs text-slate">Шаг 1</div>
              <div className="mt-1 text-lg font-heading font-bold text-night">Соберите</div>
              <p className="mt-2 text-slate">Выберите блоки, заполните контент, настройте стили и кнопки.</p>
            </div>
            <div className="card">
              <div className="text-xs text-slate">Шаг 2</div>
              <div className="mt-1 text-lg font-heading font-bold text-night">Скачайте</div>
              <p className="mt-2 text-slate">Экспортируйте готовый сайт в ZIP: страницы и все ресурсы.</p>
            </div>
            <div className="card">
              <div className="text-xs text-slate">Шаг 3</div>
              <div className="mt-1 text-lg font-heading font-bold text-night">Разместите</div>
              <p className="mt-2 text-slate">Загрузите на свой хостинг или отдайте архив фрилансеру/разработчику.</p>
            </div>
          </div>

          <div className="mt-8 grid lg:grid-cols-2 gap-6">
            <div className="card">
              <h2 className="text-2xl font-heading font-bold text-night">Почему это удобно</h2>
              <ul className="mt-4 space-y-2 text-slate">
                <li>• Контроль: ваши файлы и ваш хостинг</li>
                <li>• Переносимость: можно хранить, бэкапить и передавать</li>
                <li>• Скорость: статические страницы обычно быстрее грузятся</li>
                <li>• Прототипирование: быстро проверяете гипотезу и улучшаете позже</li>
              </ul>
            </div>
            <div className="card">
              <h2 className="text-2xl font-heading font-bold text-night">Что делать дальше</h2>
              <p className="mt-3 text-slate">
                Начните с простого: один оффер → один лендинг → экспорт → публикация. А затем добавьте блог, кейсы и FAQ.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/blog" className="text-pine font-semibold hover:underline">Devlog →</Link>
                <Link to="/docs" className="text-pine font-semibold hover:underline">Документация →</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Faq items={faq} />

      <SiteFooter />
    </div>
  )
}
