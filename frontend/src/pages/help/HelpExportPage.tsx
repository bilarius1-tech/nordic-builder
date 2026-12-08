import { Link } from 'react-router-dom'
import HelpLayout from '@components/HelpCenter/HelpLayout'
import InfoCard from '@components/HelpCenter/InfoCard'

export default function HelpExportPage() {
  return (
    <HelpLayout title="Экспорт">
      <p>
        Экспорт в Nordic Builder выдаёт статический сайт. Цель — чтобы результат не зависел от React‑редактора и мог
        открываться локально или публиковаться на обычном хостинге.
      </p>

      <h2>Ключевая идея</h2>
      <p>
        Экспорт — это HTML + CSS + ассеты. Интерактивность (если она нужна) делается отдельно, через небольшой runtime.
      </p>

      <h3>Два подхода (обычно используются вместе)</h3>
      <ul>
        <li>«Статический блок»: блок рендерит разметку и стили, которые работают в экспорте без editor‑обвязок.</li>
        <li>
          Runtime JS: интерактив обеспечивается скриптом <code>site.js</code>, который навешивает обработчики по
          <code>data-*</code> атрибутам.
        </li>
      </ul>

      <pre>
        <code>{`/export/
  index.html
  /assets/...
  /pages/...
  robots.txt
  sitemap.xml
  404.html`}</code>
      </pre>

      <h2>Режим ссылок: portable vs pretty</h2>
      <p>
        В настройках сайта есть режим ссылок экспорта. Он влияет на то, как будут выглядеть URL и где сайт сможет
        работать.
      </p>

      <h3>Portable</h3>
      <ul>
        <li>
          Ссылки вида <code>/slug/index.html</code>.
        </li>
        <li>
          Самый надёжный режим: работает в <code>file://</code> и при размещении в подпапке.
        </li>
      </ul>

      <h3>Pretty</h3>
      <ul>
        <li>
          Ссылки вида <code>/slug/</code>.
        </li>
        <li>
          Нужен сервер, который отдаёт <code>index.html</code> внутри папок.
        </li>
      </ul>

      <InfoCard tone="important" title="Практическое правило">
        Если хотите «работает везде без настройки сервера» — выбирайте <code>portable</code>. Если контролируете сервер и
        хотите красивые URL — выбирайте <code>pretty</code>.
      </InfoCard>

      <h2>Runtime: зачем нужен site.js</h2>
      <p>
        В ZIP‑экспорте шаблон может быть очищен от исходных <code>&lt;script&gt;</code>. Поэтому интерактивность должна
        обеспечиваться подключаемым runtime‑скриптом <code>site.js</code>.
      </p>

      <h3>Что делает runtime</h3>
      <ul>
        <li>Находит элементы по предсказуемым <code>data-*</code> атрибутам.</li>
        <li>Навешивает обработчики (гамбургер, табы, аккордеоны, модалки и т.п.).</li>
        <li>Сохраняет экспорт независимым от React.</li>
      </ul>

      <InfoCard tone="tip" title="Если интерактив “умер” в экспорте">
        Частая причина — синтаксическая ошибка в <code>site.js</code>. В таком случае сайт в экспорте становится “немым”:
        обработчики не навешиваются.
      </InfoCard>

      <h2>Сценарии (коротко)</h2>

      <h3>1) Нужен file:// (открывать с диска)</h3>
      <ul>
        <li>Что сделать: выбрать <code>portable</code>.</li>
        <li>Как проверить: открыть экспорт локально и пройтись по ссылкам.</li>
      </ul>

      <h3>2) Хостинг “как есть”, без сложных конфигов</h3>
      <ul>
        <li>Что сделать: чаще всего тоже <code>portable</code>.</li>
        <li>Как проверить: убедиться, что ссылки ведут на существующие HTML‑файлы.</li>
      </ul>

      <h3>3) Сайт в подпапке (например, /site/)</h3>
      <ul>
        <li>Что сделать: выбрать <code>portable</code> (устойчивее).</li>
        <li>Как проверить: развернуть в подпапке и проверить навигацию + ассеты.</li>
      </ul>

      <h3>4) Нормальная 404‑страница</h3>
      <ul>
        <li>В ZIP‑экспорте есть <code>404.html</code>.</li>
        <li>На сервере нужно настроить отдачу <code>404.html</code> как error_page.</li>
      </ul>

      <h3>5) Шрифты (офлайн vs онлайн)</h3>
      <ul>
        <li>По умолчанию упор на self‑hosted шрифты (офлайн‑дружелюбно).</li>
        <li>Онлайн‑шрифты поддерживаются как opt‑in режим (чтобы не тянуть внешние зависимости “случайно”).</li>
      </ul>

      <h2>Дальше</h2>
      <p>
        Если вы делаете публикацию и индексацию, продолжайте с{' '}
        <Link to="/help/seo-prerender" className="text-wood font-semibold hover:underline">
          «SEO и prerender»
        </Link>
        . Если важно «почему так устроено» — полезно перечитать{' '}
        <Link to="/help/architecture" className="text-wood font-semibold hover:underline">
          «Архитектуру»
        </Link>
        .
      </p>
    </HelpLayout>
  )
}
