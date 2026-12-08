import { Link } from 'react-router-dom'

export type BreadcrumbItem = {
  href: string
  label: string
}

export default function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const list = (items || []).filter((i) => i && i.href && i.label)
  if (list.length < 2) return null

  return (
    <nav aria-label="Хлебные крошки" className="text-sm text-slate">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {list.map((it, idx) => {
          const isLast = idx === list.length - 1
          return (
            <li key={`${it.href}:${idx}`} className="flex items-center">
              {idx ? <span className="mx-2 text-slate/50">/</span> : null}
              {isLast ? (
                <span className="text-slate" aria-current="page">{it.label}</span>
              ) : (
                <Link to={it.href} className="text-pine font-semibold hover:underline">
                  {it.label}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
