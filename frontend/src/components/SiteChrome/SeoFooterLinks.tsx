import { Link } from 'react-router-dom'
import { SEO_LANDINGS } from '@/seo/landings'

export default function SeoFooterLinks() {
  const links = SEO_LANDINGS.map((l) => ({ href: l.path, label: l.h1 }))
    .filter((l) => l.href && l.label)
    .slice(0, 16)

  if (!links.length) return null

  return (
    <div className="mt-8 border-t border-white/10 pt-6">
      <div className="text-xs text-mist/80">Популярные запросы</div>
      <div className="mt-2">
        <Link
          to="/konstruktor-saitov"
          className="text-xs text-white/90 hover:text-white transition underline-offset-4 hover:underline"
        >
          Все страницы →
        </Link>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 justify-center">
        {links.map((l) => (
          <Link
            key={l.href}
            to={l.href}
            className="text-xs text-mist hover:text-white transition underline-offset-4 hover:underline"
          >
            {l.label}
          </Link>
        ))}
      </div>
    </div>
  )
}
