import { useEffect } from 'react'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  useEffect(() => {
    const prevTitle = document.title
    document.title = '404 — Страница не найдена'

    const existing = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null
    const prevRobotsContent = existing?.getAttribute('content')
    const meta = existing || document.createElement('meta')
    meta.setAttribute('name', 'robots')
    meta.setAttribute('content', 'noindex,nofollow')
    if (!existing) document.head.appendChild(meta)

    return () => {
      document.title = prevTitle
      if (existing) {
        if (prevRobotsContent != null) existing.setAttribute('content', prevRobotsContent)
        else existing.removeAttribute('content')
      } else {
        meta.remove()
      }
    }
  }, [])

  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-snow px-4">
      <div className="w-full max-w-xl nb-surface border border-light-gray bg-white shadow-nordic p-8 text-center">
        <div className="text-3xl nb-h1 text-night">404</div>
        <div className="mt-2 text-night nb-strong">Страница не найдена</div>
        <div className="mt-3 text-sm text-slate">Возможно, ссылка устарела или страница ещё не создана.</div>
        <div className="mt-6">
          <Link to="/" className="nb-cta global-button inline-flex items-center justify-center">
            На главную
          </Link>
        </div>
      </div>
    </div>
  )
}
