import { Link } from 'react-router-dom'
import SiteHeader from '@components/SiteChrome/SiteHeader'
import SiteFooter from '@components/SiteChrome/SiteFooter'

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-snow">
      <SiteHeader subtitle="Документация" />

      <main className="container mx-auto px-6 py-14 max-w-4xl">
        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-4xl font-heading font-bold text-night">Документация</h1>
            <p className="mt-3 text-slate">
              Быстрый старт и понятный экспорт. Nordic Builder делает статический сайт: HTML/CSS + небольшой JS там, где
              это нужно (галерея/оверлеи).
            </p>
          </div>

          <div className="card">
            <div className="text-xs text-slate">Содержание</div>
            <div className="mt-3 flex flex-wrap gap-3">
              <a href="#quick-start" className="text-pine font-semibold hover:underline">Quick Start</a>
              <a href="#proto" className="text-pine font-semibold hover:underline">PROTO</a>
              <a href="#export" className="text-pine font-semibold hover:underline">Export</a>
              <a href="#publish" className="text-pine font-semibold hover:underline">Publish</a>
              <a href="#faq" className="text-pine font-semibold hover:underline">FAQ</a>
            </div>
          </div>

          <section id="quick-start" className="card">
            <h2 className="text-2xl font-heading font-bold text-night">Quick Start</h2>
            <ol className="mt-4 space-y-2 text-slate">
              <li>
                <span className="font-semibold text-night">1)</span> Откройте{' '}
                <Link to="/editor" className="text-pine font-semibold hover:underline">редактор</Link>.
              </li>
              <li><span className="font-semibold text-night">2)</span> Создайте проект, добавьте страницы и блоки.</li>
              <li><span className="font-semibold text-night">3)</span> Настройте стили (цвета/шрифты/отступы) и контент.</li>
              <li>
                <span className="font-semibold text-night">4)</span> Нажмите кнопку{' '}
                <span className="font-semibold text-night">«Экспорт»</span> и скачайте ZIP.
              </li>
              <li><span className="font-semibold text-night">5)</span> Распакуйте ZIP на компьютере.</li>
            </ol>

            <div className="mt-6 rounded-2xl border border-light-gray bg-white px-4 py-4">
              <div className="text-xs text-slate">Подсказка</div>
              <div className="mt-1 text-sm text-slate">
                Чтобы быстро проверить экспорт локально, откройте <span className="font-semibold text-night">index.html</span>
                из распакованной папки.
              </div>
            </div>
          </section>

          <section id="proto" className="card">
            <h2 className="text-2xl font-heading font-bold text-night">PROTO (прототипирование блоков)</h2>
            <p className="mt-3 text-slate">
              PROTO — сервисная витрина для быстрого прототипирования новых блоков: сначала делаем 3 варианта (v1/v2/v3),
              выбираем лучший визуально (desktop/tablet/mobile), и только потом «promote» в настоящий блок конструктора.
            </p>
            <ul className="mt-4 space-y-2 text-slate">
              <li>• Витрина: <span className="font-semibold text-night">/__proto</span> (прямые ссылки сохраняют выбранный вариант и viewport).</li>
              <li>• Канва desktop по умолчанию: <span className="font-semibold text-night">1140px</span>.</li>
              <li>• Одиночный предпросмотр — «резиновый» (Fit без горизонтального скролла), есть режим сравнения v1/v2/v3 рядом.</li>
              <li>• Архивирование прототипов: статус <span className="font-semibold text-night">archived</span> скрывает их по умолчанию.</li>
            </ul>
            <div className="mt-6 rounded-2xl border border-light-gray bg-white px-4 py-4">
              <div className="text-xs text-slate">Доступ</div>
              <div className="mt-1 text-sm text-slate">
                На production витрина скрыта от обычных пользователей и доступна admin (или при включении флага сборки).
              </div>
              <div className="mt-3 flex flex-wrap gap-3 text-sm">
                <Link to="/__proto" className="text-pine font-semibold hover:underline">Открыть /__proto</Link>
                <Link to="/admin" className="text-pine font-semibold hover:underline">Открыть админку</Link>
              </div>
            </div>
          </section>

          <section id="export" className="card">
            <h2 className="text-2xl font-heading font-bold text-night">Export</h2>
            <p className="mt-3 text-slate">
              Экспорт — это статический сайт, который можно размещать на любом обычном хостинге.
            </p>
            <ul className="mt-4 space-y-2 text-slate">
              <li>• ZIP содержит HTML‑страницы, стили и ассеты (картинки/шрифты).</li>
              <li>• Небольшой JS добавляется только для интерактивных частей (например, галерея, оверлеи).</li>
              <li>• Ссылки внутри сайта остаются предсказуемыми и работают на хостинге и локально.</li>
            </ul>
          </section>

          <section id="publish" className="card">
            <h2 className="text-2xl font-heading font-bold text-night">Publish</h2>
            <p className="mt-3 text-slate">Самый простой способ: загрузить распакованные файлы на ваш хостинг.</p>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-light-gray bg-white px-4 py-4">
                <div className="text-sm font-semibold text-night">В корень домена</div>
                <div className="mt-2 text-sm text-slate">
                  Загрузите содержимое ZIP так, чтобы <span className="font-semibold text-night">index.html</span> лежал в
                  корне сайта (public_html/www).
                </div>
              </div>
              <div className="rounded-2xl border border-light-gray bg-white px-4 py-4">
                <div className="text-sm font-semibold text-night">В подпапку</div>
                <div className="mt-2 text-sm text-slate">
                  Можно разместить сайт в подпапке (например, <span className="font-semibold text-night">/promo/</span>):
                  просто загрузите файлы в папку и откройте URL этой папки.
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-light-gray bg-white px-4 py-4">
              <div className="text-xs text-slate">Рекомендации</div>
              <ul className="mt-2 space-y-2 text-sm text-slate">
                <li>• Включите сжатие (gzip/brotli) и кеширование статических файлов на сервере.</li>
                <li>• Если используете CDN — это обычно даёт лучший TTFB и стабильный кеш.</li>
              </ul>
            </div>
          </section>

          <section id="faq" className="card">
            <h2 className="text-2xl font-heading font-bold text-night">FAQ</h2>

            <div className="mt-4 space-y-4">
              <div>
                <div className="text-lg font-heading font-bold text-night">Можно ли смотреть экспорт через file://?</div>
                <p className="mt-2 text-slate">
                  Да. Экспорт рассчитан на открытие локально и на публикацию на хостинге.
                </p>
              </div>

              <div>
                <div className="text-lg font-heading font-bold text-night">Нужен ли хостинг Nordic Builder?</div>
                <p className="mt-2 text-slate">
                  Нет. Идея в том, что вы владеете файлами и публикуете сайт где угодно.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
