import { Link } from 'react-router-dom'
import HelpLayout from '@components/HelpCenter/HelpLayout'
import InfoCard from '@components/HelpCenter/InfoCard'

export default function HelpExportSeoPage() {
  return (
    <HelpLayout title="Экспорт и SEO">
      <p>
        Для удобства и “логистики” мы разделили тему на две отдельные статьи: отдельно экспорт, отдельно SEO + prerender.
        Этот URL оставлен как переходник, чтобы старые ссылки не ломались.
      </p>

      <h2>Куда идти дальше</h2>
      <ul>
        <li>
          <Link to="/help/export" className="text-wood font-semibold hover:underline">
            Экспорт
          </Link>
          : portable/pretty, runtime <code>site.js</code>, сценарии публикации.
        </li>
        <li>
          <Link to="/help/seo-prerender" className="text-wood font-semibold hover:underline">
            SEO и prerender
          </Link>
          : canonical/robots/sitemap/JSON‑LD и как работает prerender.
        </li>
      </ul>

      <InfoCard tone="tip" title="Быстрая проверка">
        В проекте есть аудит SEO. Откройте{' '}
        <Link to="/__seo-audit" className="text-wood font-semibold hover:underline">
          /__seo-audit
        </Link>
        , чтобы посмотреть noindex/canonical/JSON‑LD по всем страницам.
      </InfoCard>

      <InfoCard tone="important" title="В разработке">
        Семантический «ИИ‑поиск по справке» пока не сделан: сейчас фокус на контенте статей и понятной структуре.
      </InfoCard>
    </HelpLayout>
  )
}
