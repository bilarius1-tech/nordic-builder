import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import SiteHeader from '@components/SiteChrome/SiteHeader'
import SiteFooter from '@components/SiteChrome/SiteFooter'
import NbIcon from '@components/UI/NbIcon'
import SearchBar from './SearchBar'
import { HELP_ARTICLES, HELP_TAGS } from './helpCenterArticles'

type Crumb = { label: string; href?: string }

type TocItem = {
  id: string
  title: string
  level: 2 | 3
}

function slugifyHeading(text: string) {
  const base = String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9а-яё]+/gi, '-')
    .replace(/(^-+|-+$)/g, '')

  return base || 'section'
}

function getCrumbs(pathname: string): Crumb[] {
  const byPath = new Map(HELP_ARTICLES.map((a) => [a.path, a]))
  const current = byPath.get(pathname)

  const base: Crumb[] = [{ label: 'Справочный центр', href: '/help' }]

  if (!current || current.path === '/help') return base
  return [...base, { label: current.title }]
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const location = useLocation()
  const navigate = useNavigate()

  const selectedTag = useMemo(() => {
    const params = new URLSearchParams(location.search)
    const raw = String(params.get('tag') || '').trim()
    if (!raw) return null
    return HELP_TAGS.includes(raw) ? raw : null
  }, [location.search])

  const items = useMemo(
    () => ({
      quickStart: [
        { label: 'Быстрый старт', href: '/help/quick-start', icon: 'lucide:rocket', enabled: true, priority: true },
      ],
      basics: [
        { label: 'Главная', href: '/help', icon: 'lucide:home', enabled: true },
        { label: 'Философия', href: '/help/philosophy', icon: 'lucide:brain', enabled: true, priority: true },
        { label: 'Архитектура', href: '/help/architecture', icon: 'lucide:settings', enabled: true, priority: true },
        { label: 'Экспорт', href: '/help/export', icon: 'lucide:download', enabled: true, priority: true },
        { label: 'SEO и prerender', href: '/help/seo-prerender', icon: 'lucide:search', enabled: true, priority: true },
        { label: 'Дизайн‑система', href: '/help/design-system', icon: 'lucide:palette', enabled: true },
      ],
      upcoming: [
        { label: 'Блоки и страницы', href: '/help/blocks', icon: 'lucide:layers', enabled: false },
      ],
    }),
    [],
  )

  return (
    <div className="space-y-4">
      <SearchBar onNavigate={onNavigate} selectedTag={selectedTag} />

      <details className="group rounded-2xl border border-border bg-card" open>
        <summary className="flex items-center justify-between px-3 py-2.5 cursor-pointer select-none">
          <div className="text-xs font-semibold text-foreground">Меню</div>
          <NbIcon
            icon="lucide:chevron-down"
            className="text-muted-foreground transition-transform group-open:rotate-180"
            size={16}
          />
        </summary>
        <div className="px-2 pb-2">
          <div className="px-2 pt-2 pb-1 text-[11px] font-semibold text-muted-foreground">Быстрый старт</div>
          {items.quickStart.map((it) => {
            const isActive = it.enabled && location.pathname === it.href
            const menuHref = selectedTag ? `${it.href}?tag=${encodeURIComponent(selectedTag)}` : it.href
            return (
              <div key={it.href} className="py-0.5">
                {it.enabled ? (
                  <Link
                    to={menuHref}
                    className={clsx(
                      'w-full flex items-center gap-2 px-2.5 py-2 rounded-xl transition',
                      isActive ? 'bg-wood/15 text-wood' : 'text-muted-foreground hover:text-foreground hover:bg-muted/40',
                    )}
                    onClick={() => onNavigate?.()}
                  >
                    <NbIcon icon={it.icon} size={16} />
                    <span className={clsx('text-sm font-semibold', isActive ? 'text-wood' : 'text-foreground')}>
                      {it.label}
                    </span>
                    {it.priority ? (
                      <span className="ml-auto inline-flex items-center rounded-full border border-border bg-card px-2 py-0.5 text-[10px] text-muted-foreground">
                        приоритет
                      </span>
                    ) : null}
                  </Link>
                ) : (
                  <div className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl opacity-70">
                    <NbIcon icon={it.icon} size={16} className="text-muted-foreground" />
                    <span className="text-sm font-semibold text-muted-foreground">{it.label}</span>
                    <span className="ml-auto inline-flex items-center rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] text-muted-foreground">
                      скоро
                    </span>
                  </div>
                )}
              </div>
            )
          })}

          <div className="px-2 pt-2 pb-1 text-[11px] font-semibold text-muted-foreground">Основы</div>
          {items.basics.map((it) => {
            const isActive = it.enabled && location.pathname === it.href
            const menuHref = selectedTag ? `${it.href}?tag=${encodeURIComponent(selectedTag)}` : it.href
            return (
              <div key={it.href} className="py-0.5">
                {it.enabled ? (
                  <Link
                    to={menuHref}
                    className={clsx(
                      'w-full flex items-center gap-2 px-2.5 py-2 rounded-xl transition',
                      isActive ? 'bg-wood/15 text-wood' : 'text-muted-foreground hover:text-foreground hover:bg-muted/40',
                    )}
                    onClick={() => onNavigate?.()}
                  >
                    <NbIcon icon={it.icon} size={16} />
                    <span className={clsx('text-sm font-semibold', isActive ? 'text-wood' : 'text-foreground')}>
                      {it.label}
                    </span>
                    {it.priority ? (
                      <span className="ml-auto inline-flex items-center rounded-full border border-border bg-card px-2 py-0.5 text-[10px] text-muted-foreground">
                        приоритет
                      </span>
                    ) : null}
                  </Link>
                ) : (
                  <div className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl opacity-70">
                    <NbIcon icon={it.icon} size={16} className="text-muted-foreground" />
                    <span className="text-sm font-semibold text-muted-foreground">{it.label}</span>
                    <span className="ml-auto inline-flex items-center rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] text-muted-foreground">
                      скоро
                    </span>
                  </div>
                )}
              </div>
            )
          })}

          <div className="mt-2 px-2 pt-2 pb-1 text-[11px] font-semibold text-muted-foreground">Скоро</div>
          {items.upcoming.map((it) => {
            return (
              <div key={it.href} className="py-0.5">
                <div className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl opacity-70">
                  <NbIcon icon={it.icon} size={16} className="text-muted-foreground" />
                  <span className="text-sm font-semibold text-muted-foreground">{it.label}</span>
                  <span className="ml-auto inline-flex items-center rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] text-muted-foreground">
                    скоро
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </details>

      <div className="rounded-2xl border border-border bg-card p-3">
        <div className="text-[11px] font-semibold text-muted-foreground">Теги</div>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            className={clsx(
              'h-7 px-2.5 rounded-full border text-xs transition',
              !selectedTag
                ? 'bg-muted/50 border-border text-foreground'
                : 'bg-card border-border text-muted-foreground hover:text-foreground',
            )}
            onClick={() => {
              const params = new URLSearchParams(location.search)
              params.delete('tag')
              const search = params.toString()
              navigate({ pathname: location.pathname, search: search ? `?${search}` : '' })
              onNavigate?.()
            }}
          >
            #все
          </button>
          {HELP_TAGS.map((t) => {
            const active = selectedTag === t
            return (
              <button
                key={t}
                type="button"
                className={clsx(
                  'h-7 px-2.5 rounded-full border text-xs transition',
                  active
                    ? 'bg-muted/50 border-border text-foreground'
                    : 'bg-card border-border text-muted-foreground hover:text-foreground',
                )}
                onClick={() => {
                  const params = new URLSearchParams(location.search)
                  if (active) params.delete('tag')
                  else params.set('tag', t)
                  const search = params.toString()
                  navigate({ pathname: location.pathname, search: search ? `?${search}` : '' })
                  onNavigate?.()
                }}
              >
                #{t}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default function HelpLayout({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  const location = useLocation()
  const crumbs = useMemo(() => getCrumbs(location.pathname), [location.pathname])

  const articleRef = useRef<HTMLElement | null>(null)
  const [toc, setToc] = useState<TocItem[]>([])

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)

  useEffect(() => {
    const root = articleRef.current
    if (!root) return

    const headings = Array.from(root.querySelectorAll('h2, h3')) as HTMLHeadingElement[]
    const usedIds = new Set<string>()

    const nextToc: TocItem[] = headings
      .map((h) => {
        const tag = String(h.tagName || '').toUpperCase()
        const level = tag === 'H2' ? 2 : tag === 'H3' ? 3 : null
        if (!level) return null

        const title = String(h.textContent || '').trim()
        if (!title) return null

        let id = String(h.getAttribute('id') || '').trim()
        if (!id) {
          id = slugifyHeading(title)
          let candidate = id
          let i = 2
          while (usedIds.has(candidate) || document.getElementById(candidate)) {
            candidate = `${id}-${i}`
            i += 1
          }
          id = candidate
          h.setAttribute('id', id)
        }

        usedIds.add(id)
        return { id, title, level } as TocItem
      })
      .filter(Boolean) as TocItem[]

    setToc(nextToc)
  }, [location.pathname, children])

  return (
    <div className="min-h-screen">
      <SiteHeader subtitle="Справочный центр" />

      <div className="nb-help bg-background text-foreground">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-10">
          <div className="md:hidden mb-4 flex items-center gap-2">
            <button
              type="button"
              className="h-10 px-3 rounded-xl border border-border bg-card text-foreground inline-flex items-center gap-2"
              onClick={() => setIsMobileSidebarOpen(true)}
            >
              <NbIcon icon="lucide:menu" size={18} />
              Меню
            </button>

            <Link to="/" className="h-10 px-3 rounded-xl border border-border bg-card text-foreground inline-flex items-center gap-2">
              <NbIcon icon="lucide:home" size={18} />
              На главную
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] lg:grid-cols-[260px_minmax(0,1fr)_220px] gap-6">
            <aside className="hidden md:block">
              <div className="sticky top-6">
                <SidebarNav />
              </div>
            </aside>

            <main className="min-w-0">
              <div className="flex items-center justify-between gap-4">
                <nav className="text-xs text-muted-foreground">
                  {crumbs.map((c, idx) => (
                    <span key={`${c.label}-${idx}`}>
                      {idx ? <span className="mx-2">/</span> : null}
                      {c.href ? (
                        <Link to={c.href} className="hover:underline underline-offset-4">
                          {c.label}
                        </Link>
                      ) : (
                        <span className="text-foreground">{c.label}</span>
                      )}
                    </span>
                  ))}
                </nav>

                <div className="hidden md:flex items-center gap-2">
                  <Link to="/" className="h-9 px-3 rounded-xl border border-border bg-card text-foreground inline-flex items-center gap-2">
                    <NbIcon icon="lucide:home" size={16} />
                    На главную
                  </Link>
                </div>
              </div>

              <h1 className="mt-4 text-3xl sm:text-4xl font-heading font-bold text-foreground">{title}</h1>

              <div className="mt-6 rounded-2xl border border-border bg-card p-4 sm:p-6">
                <article ref={articleRef} className="nb-help-article">{children}</article>
              </div>
            </main>

            <aside className="hidden lg:block">
              <div className="sticky top-6">
                <div className="rounded-2xl border border-border bg-card p-4">
                  <div className="text-xs font-semibold text-foreground">На этой странице</div>

                  {toc.length ? (
                    <div className="mt-3 space-y-2">
                      {toc.map((it) => (
                        <a
                          key={it.id}
                          href={`#${it.id}`}
                          className={clsx(
                            'block text-sm text-muted-foreground hover:text-foreground hover:underline underline-offset-4',
                            it.level === 3 ? 'pl-3' : null,
                          )}
                        >
                          {it.title}
                        </a>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-2 text-xs text-muted-foreground">Нет заголовков для навигации.</div>
                  )}
                </div>
              </div>
            </aside>
          </div>
        </div>

        {isMobileSidebarOpen ? (
          <div className="md:hidden">
            <div
              className="fixed inset-0 z-[90] bg-night/60"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) setIsMobileSidebarOpen(false)
              }}
            />

            <div className="fixed z-[100] left-0 top-0 bottom-0 w-[86vw] max-w-sm bg-background text-foreground border-r border-border p-4 overflow-auto">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-foreground">Справочный центр</div>
                <button
                  type="button"
                  className="h-9 px-3 rounded-xl border border-border bg-card text-foreground"
                  onClick={() => setIsMobileSidebarOpen(false)}
                >
                  Закрыть
                </button>
              </div>

              <div className="mt-4">
                <SidebarNav onNavigate={() => setIsMobileSidebarOpen(false)} />
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <SiteFooter />
    </div>
  )
}
