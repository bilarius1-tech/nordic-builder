import { Link } from 'react-router-dom'
import SiteHeader from '@components/SiteChrome/SiteHeader'
import SiteFooter from '@components/SiteChrome/SiteFooter'
import NbIcon from '@components/UI/NbIcon'

export default function ProPage() {
  return (
    <div className="min-h-screen bg-snow">
      <SiteHeader subtitle="Экспорт / Импорт" />

      <main className="container mx-auto px-6 py-12 max-w-5xl">
        <div className="grid lg:grid-cols-2 gap-10 items-start">
          <div>
            <h1 className="text-5xl font-heading font-bold text-night">Экспорт и импорт проектов</h1>
            <p className="mt-4 text-slate text-lg">
              Редактор, блоки и оверлеи — бесплатные.
              Платная часть — экспорт проекта (ZIP) и импорт обратно в редактор.
            </p>

            <div className="mt-6 grid gap-3">
              {[ 
                'Экспорт проекта в ZIP для размещения на любом хостинге',
                'Импорт ZIP обратно в редактор (перенос между устройствами)',
                'Удобно для команды и передачи проекта клиенту',
              ].map((t) => (
                <div key={t} className="flex items-start gap-3">
                  <div className="mt-0.5 w-6 h-6 rounded-full bg-pine/10 text-pine flex items-center justify-center">
                    <NbIcon icon="fa-check" className="w-4 h-4" />
                  </div>
                  <div className="text-night">{t}</div>
                </div>
              ))}
            </div>

            <div className="mt-8 p-4 rounded-lg border border-amber-200 bg-amber-50">
              <div className="font-semibold text-amber-900">Оплата скоро</div>
              <div className="mt-1 text-sm text-amber-900/80">
                Сейчас это “витрина” и точка входа. Кнопка оплаты появится после подключения ЮKassa.
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button className="btn btn-primary" disabled title="Скоро подключим оплату">
                Оплатить экспорт/импорт (скоро)
              </button>
              <Link to="/account" className="btn btn-secondary">Личный кабинет</Link>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate">План</div>
                <div className="text-2xl font-heading font-bold text-night">Экспорт / Импорт</div>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-sm font-semibold">Для публикации</div>
            </div>

            <div className="mt-4">
              <div className="text-4xl font-heading font-bold text-night">299 ₽</div>
              <div className="text-sm text-slate">в месяц (планируемая цена)</div>
            </div>

            <div className="mt-6 grid gap-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate">Экспорт ZIP</span>
                <span className="font-semibold text-night">Да</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate">Импорт проекта</span>
                <span className="font-semibold text-night">Да</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate">Оплата онлайн</span>
                <span className="font-semibold text-night">Скоро</span>
              </div>
            </div>

            <div className="mt-6">
              <button className="btn btn-primary w-full" disabled title="Скоро подключим оплату">
                Оплатить
              </button>
              <div className="mt-3 text-xs text-slate">
                Пока оплата не подключена, страница служит описанием платной части.
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
