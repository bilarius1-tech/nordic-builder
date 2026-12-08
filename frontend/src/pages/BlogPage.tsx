import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchAdminStatePublic, getPublishedDevlogPosts } from '@utils/adminStatePublic'
import type { AdminStateV1 } from '@utils/adminApi'
import SiteHeader from '@components/SiteChrome/SiteHeader'
import SiteFooter from '@components/SiteChrome/SiteFooter'
import Breadcrumbs from '@components/SiteChrome/Breadcrumbs'

export default function BlogPage() {
  const [state, setState] = useState<AdminStateV1 | null>(null)

  useEffect(() => {
    void fetchAdminStatePublic().then(setState)
  }, [])

  const posts = useMemo(() => getPublishedDevlogPosts(state), [state])

  const blogContent: any = state?.site?.pages?.['/blog']?.content || {}
  const h1 = String(blogContent.h1 || 'Блог разработки').trim()
  const subtitle = String(blogContent.subtitle || 'Короткие заметки о том, как развивается Nordic Builder.').trim()

  return (
    <div className="min-h-screen bg-snow">
      <SiteHeader subtitle="Блог" />

      <main className="container mx-auto px-6 py-14 max-w-4xl">
        <Breadcrumbs
          items={[
            { href: '/', label: 'Главная' },
            { href: '/blog', label: 'Devlog' },
          ]}
        />
        <h1 className="text-4xl font-heading font-bold text-night">{h1}</h1>
        <p className="mt-3 text-slate">{subtitle}</p>

        <div className="mt-10 space-y-5">
          {posts.length ? (
            posts.map((p) => (
              <article key={p.id} className="card">
                <div className="text-xs text-slate tabular-nums">{p.date}</div>
                <h2 className="mt-2 text-2xl font-heading font-bold text-night">
                  <Link to={`/blog/${encodeURIComponent(p.slug)}`} className="hover:text-pine transition">{p.title}</Link>
                </h2>
                <p className="mt-3 text-slate">{p.excerpt}</p>
                <div className="mt-4">
                  <Link to={`/blog/${encodeURIComponent(p.slug)}`} className="text-pine font-semibold hover:underline">Читать →</Link>
                </div>
              </article>
            ))
          ) : (
            <div className="card text-slate">Пока нет записей.</div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
