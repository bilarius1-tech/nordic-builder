import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '@components/SiteChrome/SiteHeader'
import SiteFooter from '@components/SiteChrome/SiteFooter'
import Breadcrumbs from '@components/SiteChrome/Breadcrumbs'
import { SEO_LANDINGS } from '@/seo/landings'

function normalize(s: string) {
  return String(s || '').trim().toLowerCase()
}

export default function SeoLandingsIndexPage() {
  const [query, setQuery] = useState('')
  const [audience, setAudience] = useState<string>('')

  const audiences = useMemo(() => {
    const set = new Set<string>()
    for (const l of SEO_LANDINGS) {
      const list = Array.isArray(l.audiences) ? l.audiences : []
      for (const a of list) {
        const t = String(a || '').trim()
        if (t) set.add(t)
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ru'))
  }, [])

  const filtered = useMemo(() => {
    const q = normalize(query)
    return SEO_LANDINGS.filter((l) => {
      if (audience) {
        const aud = Array.isArray(l.audiences) ? l.audiences : []
        if (!aud.some((a) => String(a).trim() === audience)) return false
      }
      if (!q) return true
      const hay = normalize([l.h1, l.title, l.description, (l.keywords || ''), ...(l.audiences || [])].join(' '))
      return hay.includes(q)
    })
  }, [query, audience])

  return (
    <div className="min-h-screen bg-snow">
      <SiteHeader subtitle="Страницы" />

      <main className="container mx-auto px-6 py-14 max-w-5xl">
        <Breadcrumbs
          items={[
            { href: '/', label: 'Главная' },
            { href: '/konstruktor-saitov', label: 'Страницы под запросы' },
          ]}
        />
        <h1 className="text-4xl font-heading font-bold text-night">Конструктор сайтов — сценарии и запросы</h1>
        <p className="mt-3 text-slate max-w-3xl">
          Здесь собраны страницы под разные задачи: сделать сайт бесплатно, собрать и скачать ZIP, сохранить проект на компьютер,
          быстро собрать лендинг или прототип и передать фрилансеру.
        </p>

        <div className="mt-8 card">
          <div className="grid md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="text-xs text-slate">Поиск по страницам</label>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Например: скачать, лендинг, бесплатно, компьютер…"
                className="mt-2 w-full rounded-xl border border-light-gray bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-pine/30"
              />
            </div>
            <div>
              <label className="text-xs text-slate">Аудитория</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="mt-2 w-full rounded-xl border border-light-gray bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-pine/30"
              >
                <option value="">Все</option>
                {audiences.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <a href="/editor" className="btn btn-primary">Начать бесплатно</a>
            <a href="/pro" className="btn btn-secondary">Экспорт и импорт</a>
            <a href="/docs" className="btn btn-secondary">Документация</a>
          </div>
        </div>

        <div className="mt-10 grid lg:grid-cols-2 gap-6">
          {filtered.map((l) => (
            <article key={l.path} className="card">
              <div className="text-xs text-slate">Страница</div>
              <h2 className="mt-2 text-2xl font-heading font-bold text-night">
                <Link to={l.path} className="hover:text-pine transition">
                  {l.h1}
                </Link>
              </h2>
              <p className="mt-3 text-slate">{l.description}</p>

              {Array.isArray(l.audiences) && l.audiences.length ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {l.audiences.slice(0, 6).map((a) => (
                    <button
                      key={`${l.path}:${a}`}
                      type="button"
                      onClick={() => setAudience(String(a))}
                      className="px-3 py-1 rounded-full border border-light-gray bg-white text-xs text-slate hover:border-pine/40 hover:text-night"
                    >
                      {a}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="mt-5">
                <Link to={l.path} className="text-pine font-semibold hover:underline">Открыть →</Link>
              </div>
            </article>
          ))}

          {!filtered.length ? <div className="card text-slate">Ничего не найдено.</div> : null}
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
