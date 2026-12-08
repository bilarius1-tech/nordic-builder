import { useEffect, useId, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

type SiteHeaderProps = {
  subtitle?: string
}

function hashLink(pathname: string, hash: string) {
  return pathname === '/' ? `#${hash}` : `/#${hash}`
}

export default function SiteHeader({ subtitle }: SiteHeaderProps) {
  const location = useLocation()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuId = useId()

  useEffect(() => {
    setIsMenuOpen(false)
  }, [location.pathname, location.hash])

  useEffect(() => {
    if (!isMenuOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isMenuOpen])

  return (
    <header className="bg-white shadow-nordic">
      <div className="container mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition">
          <div className="w-10 h-10 bg-pine rounded-lg flex items-center justify-center text-white font-bold text-xl">N</div>
          <div>
            <div className="text-2xl font-heading font-bold text-night">Nordic Builder</div>
            {subtitle ? <div className="text-xs text-slate">{subtitle}</div> : null}
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          <a href={hashLink(location.pathname, 'features')} className="text-slate hover:text-night transition">
            Возможности
          </a>
          <a href={hashLink(location.pathname, 'news')} className="text-slate hover:text-night transition">
            Новости
          </a>
          <a href={hashLink(location.pathname, 'pricing')} className="text-slate hover:text-night transition">
            Цены
          </a>
          <Link to="/help" className="text-slate hover:text-night transition">
            Справка
          </Link>
          <Link to="/docs" className="text-slate hover:text-night transition">
            Документация
          </Link>
          <Link to="/blog" className="text-slate hover:text-night transition">
            Блог
          </Link>
          <Link to="/account" className="text-slate hover:text-night transition">
            Кабинет
          </Link>
          <a href="/editor" className="btn btn-primary">
            Открыть редактор
          </a>
        </nav>

        <div className="md:hidden flex items-center gap-2">
          <a href="/editor" className="btn btn-primary">Редактор</a>
          <button
            type="button"
            className="btn btn-secondary px-4"
            aria-label={isMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={isMenuOpen}
            aria-controls={menuId}
            onClick={() => setIsMenuOpen((v) => !v)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 6h16M4 12h16M4 18h16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {isMenuOpen ? (
        <div className="md:hidden" id={menuId}>
          <div
            className="fixed inset-0 z-[80] bg-night/40"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setIsMenuOpen(false)
            }}
          />

          <div className="fixed z-[90] left-0 right-0 top-[72px] px-4">
            <div className="mx-auto w-full max-w-lg rounded-2xl border border-light-gray bg-white shadow-nordic-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-light-gray flex items-center justify-between">
                <div className="text-sm font-semibold text-night">Меню</div>
                <button
                  type="button"
                  className="btn btn-secondary px-4 py-2"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Закрыть
                </button>
              </div>

              <div className="px-4 py-4 grid gap-3">
                <a
                  href={hashLink(location.pathname, 'features')}
                  className="text-night font-semibold"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Возможности
                </a>
                <a
                  href={hashLink(location.pathname, 'news')}
                  className="text-night font-semibold"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Новости
                </a>
                <a
                  href={hashLink(location.pathname, 'pricing')}
                  className="text-night font-semibold"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Цены
                </a>
                <Link to="/help" className="text-night font-semibold" onClick={() => setIsMenuOpen(false)}>
                  Справка
                </Link>
                <Link to="/docs" className="text-night font-semibold" onClick={() => setIsMenuOpen(false)}>
                  Документация
                </Link>
                <Link to="/blog" className="text-night font-semibold" onClick={() => setIsMenuOpen(false)}>
                  Блог
                </Link>
                <Link to="/account" className="text-night font-semibold" onClick={() => setIsMenuOpen(false)}>
                  Кабинет
                </Link>

                <div className="pt-2 border-t border-light-gray flex gap-2">
                  <a href="/editor" className="btn btn-primary flex-1" onClick={() => setIsMenuOpen(false)}>
                    Открыть редактор
                  </a>
                  <Link to="/docs" className="btn btn-secondary" onClick={() => setIsMenuOpen(false)}>
                    Docs
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  )
}
