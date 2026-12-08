import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '@components/SiteChrome/SiteHeader'
import SiteFooter from '@components/SiteChrome/SiteFooter'
import Breadcrumbs from '@components/SiteChrome/Breadcrumbs'
import { SEO_LANDINGS } from '@/seo/landings'
import { useAdminStore } from '@store/adminStore'

function normalize(s: string) {
  return String(s || '').trim().toLowerCase()
}

export default function SiteMapPage() {
  const state = useAdminStore((s) => s.state)
  const [q, setQ] = useState('')

  const posts = useMemo(() => {
    const list: any[] = Array.isArray((state as any)?.devlog) ? ((state as any).devlog as any[]) : []
    return list
      .filter((p) => p && p.published && !p.deletedAt)
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
  }, [state])

  const landings = SEO_LANDINGS

  const query = normalize(q)

  const filteredLandings = useMemo(() => {
    if (!query) return landings
    return landings.filter((l) => normalize([l.h1, l.title, l.description, l.keywords || ''].join(' ')).includes(query))
  }, [landings, query])

  const filteredPosts = useMemo(() => {
    if (!query) return posts
    return posts.filter((p) => normalize([p.title, p.slug, p.excerpt, p.date].join(' ')).includes(query))
  }, [posts, query])

  return (
    <div className="min-h-screen bg-snow">
      <SiteHeader subtitle="Карта сайта" />

      <main className="container mx-auto px-6 py-14 max-w-5xl">
        <Breadcrumbs
          items={[
            { href: '/', label: 'Главная' },
            { href: '/karta-saita', label: 'Карта сайта' },
          ]}
        />

        <h1 className="mt-4 text-4xl font-heading font-bold text-night">Карта сайта</h1>
        <p className="mt-3 text-slate max-w-3xl">
          Страница со ссылками на основные разделы, посадочные страницы и публикации Devlog.
        </p>

        <div className="mt-8 card">
          <label className="text-xs text-slate">Поиск по карте сайта</label>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Например: скачать, лендинг, бесплатно, экспорт…"
            className="mt-2 w-full rounded-xl border border-light-gray bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-pine/30"
          />
        </div>

        <section className="mt-10">
          <h2 className="text-2xl font-heading font-bold text-night">Основные разделы</h2>
          <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link className="card hover:border-pine/30 transition" to="/">Главная</Link>
            <Link className="card hover:border-pine/30 transition" to="/editor">Редактор</Link>
            <Link className="card hover:border-pine/30 transition" to="/pro">Экспорт и импорт</Link>
            <Link className="card hover:border-pine/30 transition" to="/docs">Документация</Link>
            <Link className="card hover:border-pine/30 transition" to="/blog">Devlog</Link>
            <Link className="card hover:border-pine/30 transition" to="/konstruktor-saitov">Страницы под запросы</Link>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-heading font-bold text-night">Посадочные страницы</h2>
          <div className="mt-4 grid lg:grid-cols-2 gap-4">
            {filteredLandings.map((l) => (
              <Link key={l.path} to={l.path} className="card hover:border-pine/30 transition">
                <div className="text-xs text-slate">Страница</div>
                <div className="mt-1 text-lg font-heading font-bold text-night">{l.h1}</div>
                <div className="mt-2 text-sm text-slate">{l.description}</div>
              </Link>
            ))}
            {!filteredLandings.length ? <div className="card text-slate">Ничего не найдено.</div> : null}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-heading font-bold text-night">Devlog</h2>
          <div className="mt-4 grid lg:grid-cols-2 gap-4">
            {filteredPosts.map((p) => (
              <Link
                key={String(p.id || p.slug)}
                to={`/blog/${encodeURIComponent(String(p.slug || ''))}`}
                className="card hover:border-pine/30 transition"
              >
                <div className="text-xs text-slate tabular-nums">{p.date}</div>
                <div className="mt-1 text-lg font-heading font-bold text-night">{p.title}</div>
                {p.excerpt ? <div className="mt-2 text-sm text-slate">{p.excerpt}</div> : null}
              </Link>
            ))}
            {!filteredPosts.length ? <div className="card text-slate">Пока нет записей.</div> : null}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
