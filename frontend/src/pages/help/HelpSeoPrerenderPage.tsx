import { Link } from 'react-router-dom'
import HelpLayout from '@components/HelpCenter/HelpLayout'
import InfoCard from '@components/HelpCenter/InfoCard'

export default function HelpSeoPrerenderPage() {
  return (
    <HelpLayout title="SEO и prerender">
      <p>
        Здесь — всё, что относится к индексации и “первому HTML”: canonical/robots/sitemap/JSON‑LD, а также зачем
        нужен SEO‑prerender в этом проекте.
      </p>

      <h2>SEO в экспорте: что важно</h2>
      <p>
        Экспорт старается быть предсказуемым: мета‑данные и структура страниц рассчитываются из настроек сайта и страниц.
        Важно понимать, какие настройки являются «источником правды».
      </p>

      <h3>Canonical</h3>
      <p>
        Canonical помогает поисковикам понять “главный” адрес страницы. Особенно полезно, когда у страницы потенциально
        несколько вариантов URL.
      </p>

      <h3>robots и noindex</h3>
      <ul>
        <li>
          <code>noindex</code> запрещает индексацию — удобно для сервисных страниц/черновиков.
        </li>
        <li>
          Важно: если включить <code>noindex</code> на ключевых страницах — поисковики их не проиндексируют.
        </li>
      </ul>

      <h3>sitemap.xml</h3>
      <p>
        Sitemap помогает поисковикам быстрее находить страницы. Обычно в sitemap попадают опубликованные страницы;
        страницы с <code>noindex</code> могут исключаться.
      </p>

      <h3>JSON‑LD</h3>
      <p>
        JSON‑LD — структурированные данные (Schema.org). Они помогают поисковым системам (и другим системам анализа)
        понимать тип страницы и сайт.
      </p>

      <InfoCard tone="important" title="Критичная настройка: URL сайта">
        Для корректных <code>canonical</code>, <code>sitemap.xml</code> и JSON‑LD нужен “URL сайта” в настройках. Если он
        не задан — экспорт будет неполным по SEO‑метаданным.
      </InfoCard>

      <InfoCard tone="tip" title="Где быстро проверить">
        В проекте есть аудит SEO. Откройте{' '}
        <Link to="/__seo-audit" className="text-wood font-semibold hover:underline">
          /__seo-audit
        </Link>
        , чтобы увидеть сводку по страницам: noindex, canonical, JSON‑LD и базовые предупреждения.
      </InfoCard>

      <h2>SEO‑prerender: зачем он нужен</h2>
      <p>
        Nordic Builder — SPA (React). Для пользователя это быстро и удобно, но для SEO иногда важно,
        чтобы “первый HTML” уже содержал мета‑теги и читаемый текст.
      </p>

      <p>
        Поэтому при деплое используется prerender: сборка создаёт отдельные <code>index.html</code> для выбранных маршрутов
        (white‑list).
      </p>

      <h3>Что попадает в prerender</h3>
      <ul>
        <li>title/description/robots/canonical</li>
        <li>OpenGraph/Twitter мета‑теги</li>
        <li>JSON‑LD</li>
        <li>простой “SEO fallback” текст внутри <code>#root</code>, чтобы страница не была пустой без JS</li>
      </ul>

      <h3>Ограничения</h3>
      <ul>
        <li>Это не SSR: страница всё равно “оживает” на клиенте через JS.</li>
        <li>
          В prerender попадут только маршруты, которые явно добавлены в список.
        </li>
      </ul>

      <h2>Про “поиск ИИ” и SEO‑Assistant</h2>
      <p>
        Сейчас в проекте нет внешнего LLM‑поиска по справке (эмбеддинги/векторная база/чат по документам). То, что
        называется “AI‑консультант”, — это эвристики и чеклист: типичные SEO‑проблемы и подсказки действий.
      </p>

      <InfoCard tone="important" title="В разработке">
        Семантический «ИИ‑поиск по справке» ещё не сделан. Сейчас фокус — писать статьи и держать структуру справки
        понятной.
      </InfoCard>

      <h2>Мини‑чеклист перед индексацией</h2>
      <ul>
        <li>Задан “URL сайта” в настройках.</li>
        <li>На важных страницах выключен <code>noindex</code>.</li>
        <li>Есть корректные <code>title</code> и <code>description</code> для главной и ключевых страниц.</li>
        <li>Пререндер включает нужные публичные маршруты (white‑list актуален).</li>
      </ul>

      <h2>Связанные статьи</h2>
      <ul>
        <li>
          <Link to="/help/export" className="text-wood font-semibold hover:underline">
            Экспорт
          </Link>
        </li>
        <li>
          <Link to="/help/architecture" className="text-wood font-semibold hover:underline">
            Архитектура
          </Link>
        </li>
      </ul>
    </HelpLayout>
  )
}
