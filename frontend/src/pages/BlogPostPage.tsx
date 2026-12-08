import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchAdminStatePublic, getPublishedDevlogPosts } from '@utils/adminStatePublic'
import type { AdminStateV1 } from '@utils/adminApi'
import SiteHeader from '@components/SiteChrome/SiteHeader'
import SiteFooter from '@components/SiteChrome/SiteFooter'
import DevlogContent from '@components/Public/DevlogContent'
import Breadcrumbs from '@components/SiteChrome/Breadcrumbs'

export default function BlogPostPage() {
  const { slug } = useParams()
  const [state, setState] = useState<AdminStateV1 | null>(null)

  useEffect(() => {
    void fetchAdminStatePublic().then(setState)
  }, [])

  const post = useMemo(() => {
    const posts = getPublishedDevlogPosts(state)
    return posts.find((p) => p.slug === slug) || null
  }, [state, slug])

  return (
    <div className="min-h-screen bg-snow">
      <SiteHeader subtitle="Блог" />

      <main className="container mx-auto px-6 py-14 max-w-3xl">
        <Breadcrumbs
          items={[
            { href: '/', label: 'Главная' },
            { href: '/blog', label: 'Devlog' },
            { href: `/blog/${encodeURIComponent(String(slug || ''))}`, label: String(post?.title || 'Запись') },
          ]}
        />
        {post ? (
          <article className="card">
            <div className="text-xs text-slate tabular-nums">{post.date}</div>
            <h1 className="mt-2 text-3xl font-heading font-bold text-night">{post.title}</h1>
            <div className="mt-6">
              <DevlogContent doc={(post as any).contentDoc} legacyText={post.content} />
            </div>
          </article>
        ) : (
          <div className="card">
            <div className="text-slate">Запись не найдена.</div>
            <div className="mt-4">
              <Link to="/blog" className="text-pine font-semibold hover:underline">← В блог</Link>
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  )
}
