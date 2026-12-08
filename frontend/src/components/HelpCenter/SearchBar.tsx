import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import NbIcon from '@components/UI/NbIcon'
import { filterHelpArticles, HELP_ARTICLES } from './helpCenterArticles'

export default function SearchBar({
  className,
  onNavigate,
  selectedTag,
}: {
  className?: string
  onNavigate?: () => void
  selectedTag?: string | null
}) {
  const navigate = useNavigate()
  const location = useLocation()

  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)

  const boxRef = useRef<HTMLDivElement | null>(null)

  const results = useMemo(
    () => filterHelpArticles({ query, tag: selectedTag ?? null }),
    [query, selectedTag],
  )

  useEffect(() => {
    setIsOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      const el = boxRef.current
      if (!el) return
      if (e.target instanceof Node && !el.contains(e.target)) setIsOpen(false)
    }
    document.addEventListener('mousedown', onDocDown)
    return () => document.removeEventListener('mousedown', onDocDown)
  }, [])

  const onGo = (path: string) => {
    const tag = String(selectedTag || '').trim()
    const search = tag ? `?tag=${encodeURIComponent(tag)}` : ''
    navigate({ pathname: path, search })
    setIsOpen(false)
    onNavigate?.()
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const first = results[0] || null
    if (first?.path) onGo(first.path)
  }

  const hasFilters = !!String(query || '').trim() || !!String(selectedTag || '').trim()

  return (
    <div ref={boxRef} className={clsx('space-y-3', className)}>
      <form onSubmit={onSubmit} className="relative">
        <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
          <NbIcon icon="lucide:search" size={16} />
        </div>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setIsOpen(true)
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Поиск по статьям..."
          className={clsx(
            'w-full h-10 rounded-xl border border-border bg-card pl-10 pr-3 text-sm text-foreground',
            'placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-wood/35',
          )}
        />

        {isOpen ? (
          <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-border bg-card shadow-nordic-lg">
            <div className="max-h-64 overflow-auto">
              {(results.length ? results : HELP_ARTICLES).slice(0, 8).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={clsx(
                    'w-full text-left px-3 py-2 flex items-start gap-2',
                    'hover:bg-muted/40 transition',
                    location.pathname === a.path ? 'bg-muted/40' : null,
                  )}
                  onClick={() => onGo(a.path)}
                >
                  <div className="mt-0.5 text-muted-foreground">
                    <NbIcon icon={a.icon} size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-foreground truncate">{a.title}</div>
                    <div className="text-xs text-muted-foreground leading-snug line-clamp-2">{a.description}</div>
                  </div>
                </button>
              ))}

              {!results.length && hasFilters ? (
                <div className="px-3 py-3 text-xs text-muted-foreground">Ничего не найдено. Попробуйте другое слово или тег.</div>
              ) : null}
            </div>
          </div>
        ) : null}
      </form>
    </div>
  )
}
