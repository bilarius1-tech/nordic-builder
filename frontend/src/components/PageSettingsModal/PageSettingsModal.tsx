import { useEffect, useMemo, useState } from 'react'
import { useEditorStore } from '@store/editorStore'
import { ensureUniqueSlug, sanitizeSlugPath, slugFromTitle } from '@utils/slug'
import SeoAssistantPanel from '@components/SeoAssistant/SeoAssistantPanel'
import { canonicalFrom, normalizeSiteUrl } from '@utils/seoAssistant'
import NbIcon from '@components/UI/NbIcon'

interface PageSettingsModalProps {
  isOpen: boolean
  onClose: () => void
  pageId: string | null
}

type TabId = 'main' | 'html' | 'seo' | 'actions'

export default function PageSettingsModal({ isOpen, onClose, pageId }: PageSettingsModalProps) {
  const { project, updatePage, removePage } = useEditorStore() as any
  const [tab, setTab] = useState<TabId>('main')

  const page = useMemo(() => {
    if (!project) return null
    const p = project.pages.find((x: any) => x.id === pageId) || null
    return p
  }, [project, pageId])

  const allSlugs = useMemo(() => (project?.pages || []).map((p: any) => p.slug), [project])

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [published, setPublished] = useState(true)
  const [adaptive, setAdaptive] = useState(true)

  const [seoTitle, setSeoTitle] = useState('')
  const [seoDescription, setSeoDescription] = useState('')
  const [seoKeywords, setSeoKeywords] = useState('')
  const [seoNoindex, setSeoNoindex] = useState(false)
  const [seoNofollow, setSeoNofollow] = useState(false)

  const [htmlHead, setHtmlHead] = useState('')
  const [htmlBody, setHtmlBody] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setTab('main')
    setSlugTouched(false)

    const p: any = page || {}
    setName(p.name || '')
    setSlug(p.slug || 'index')
    setPublished(p.published !== false)
    setAdaptive(p.adaptive !== false)

    const seo: any = p.seo || {}
    setSeoTitle(seo.title || '')
    setSeoDescription(seo.description || '')
    setSeoKeywords(Array.isArray(seo.keywords) ? seo.keywords.filter(Boolean).join(', ') : '')
    setSeoNoindex(!!seo.noindex)
    setSeoNofollow(!!seo.nofollow)

    const html: any = p.html || {}
    setHtmlHead(html.head || '')
    setHtmlBody(html.body || '')
  }, [isOpen, page])

  const NavItem = ({ id, label }: { id: TabId; label: string }) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={`px-3 py-2 text-sm font-medium border-b-2 transition ${
        tab === id ? 'border-pine text-night' : 'border-transparent text-slate hover:text-night'
      }`}
    >
      {label}
    </button>
  )

  const normalizeSlug = (raw: string) => {
    const isHome = (page?.id && project?.pages?.[0]?.id === page.id) || raw === 'index'
    if (isHome) return 'index'
    return sanitizeSlugPath(raw, { allowSlashes: true })
  }

  const suggestFromName = (n: string) => {
    const isHome = page?.id && project?.pages?.[0]?.id === page.id
    if (isHome) return 'index'
    return slugFromTitle(n, { allowSlashes: true })
  }

  const handleNameChange = (v: string) => {
    setName(v)
    if (!slugTouched) {
      setSlug(suggestFromName(v) || slug)
    }
  }

  const computedUniqueSlug = (() => {
    const isHome = page?.id && project?.pages?.[0]?.id === page.id
    const desired = normalizeSlug(slug || suggestFromName(name))
    if (isHome) return 'index'
    return ensureUniqueSlug(desired, allSlugs, page?.slug)
  })()

  const slugIsTaken = computedUniqueSlug !== normalizeSlug(slug)

  const canonicalPreview = (() => {
    const base = normalizeSiteUrl(String((project as any)?.settings?.siteUrl || ''))
    const finalSlug = computedUniqueSlug || normalizeSlug(slug)
    return base.isValid ? canonicalFrom({ siteUrl: base.normalized, slug: finalSlug }) : ''
  })()

  if (!isOpen) return null

  const canDelete = (project?.pages?.length || 0) > 1

  const handleSave = () => {
    if (!page) return
    const isHome = project?.pages?.[0]?.id === page.id
    const finalSlug = isHome ? 'index' : computedUniqueSlug

    updatePage(page.id, {
      name: (name || '').trim() || 'Без названия',
      slug: finalSlug,
      published,
      adaptive,
      seo: {
        title: (seoTitle || '').trim(),
        description: (seoDescription || '').trim(),
        keywords: (seoKeywords || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        noindex: !!seoNoindex,
        nofollow: !!seoNofollow,
      },
      html: {
        head: String(htmlHead || ''),
        body: String(htmlBody || ''),
      },
    })

    onClose()
  }

  return (
    <div className="fixed inset-0 z-[110000] flex" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50" />
      <div
        className="relative bg-white text-night rounded-xl shadow-2xl w-full max-w-3xl mx-4 overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-light-gray flex items-center justify-between">
          <div>
            <div className="text-lg font-bold text-night">Настройки страницы</div>
            <div className="text-xs text-slate mt-1">{page?.name || ''}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-lg border border-light-gray text-slate hover:text-night hover:bg-light-gray/60 transition"
            aria-label="Закрыть"
          >
            <NbIcon icon="fa-xmark" className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 border-b border-light-gray flex gap-2">
          <NavItem id="main" label="Главное" />
          <NavItem id="html" label="HTML" />
          <NavItem id="seo" label="SEO" />
          <NavItem id="actions" label="Действия" />
        </div>

        <div className="p-6 space-y-6">
          {tab === 'main' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate mb-2">Название страницы</label>
                <input
                  className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine text-night placeholder:text-slate"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Например: О компании"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate mb-2">Адрес страницы</label>
                <div className="flex">
                  <div className="px-3 py-2 border border-light-gray rounded-l-lg bg-snow text-slate select-none">/</div>
                  <input
                    className="flex-1 px-3 py-2 border border-light-gray border-l-0 rounded-r-lg focus:outline-none focus:ring-2 focus:ring-pine font-mono text-sm text-night placeholder:text-slate"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true)
                      setSlug(e.target.value)
                    }}
                    onBlur={() => {
                      setSlug((v) => normalizeSlug(v))
                    }}
                    placeholder="page2"
                  />
                </div>
                <div className="mt-2 text-xs text-slate">
                  ЧПУ генерируется автоматически из названия (рус→лат).{' '}
                  {slugIsTaken ? (
                    <span className="text-amber-700">Этот URL занят — будет сохранено как: /{computedUniqueSlug}</span>
                  ) : (
                    <span>Текущий URL: /{normalizeSlug(slug) || 'page'}</span>
                  )}
                </div>

                <div className="mt-1 text-xs">
                  {canonicalPreview ? (
                    <span className="text-slate">Canonical (превью): <span className="font-mono">{canonicalPreview}</span></span>
                  ) : (
                    <span className="text-amber-700">Для canonical задайте URL сайта в настройках проекта.</span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-light-gray p-4">
                <div>
                  <div className="text-sm font-semibold text-night">Состояние публикации</div>
                  <div className="text-xs text-slate mt-1">По умолчанию draft страницы не попадают в экспорт и sitemap (но их можно включить в быстром экспорте).</div>
                </div>
                <input type="checkbox" className="w-5 h-5" checked={published} onChange={(e) => setPublished(e.target.checked)} />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-light-gray p-4">
                <div>
                  <div className="text-sm font-semibold text-night">Адаптивная версия</div>
                  <div className="text-xs text-slate mt-1">Флаг на будущее (влияет на экспорт/рендер позже).</div>
                </div>
                <input type="checkbox" className="w-5 h-5" checked={adaptive} onChange={(e) => setAdaptive(e.target.checked)} />
              </div>
            </>
          )}

          {tab === 'seo' && (
            <>
              {project && page ? <SeoAssistantPanel project={project} page={page as any} /> : null}

              <div>
                <label className="block text-sm font-medium text-slate mb-2">Title</label>
                <input
                  className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine text-night placeholder:text-slate"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="Заголовок страницы для поисковиков"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate mb-2">Description</label>
                <textarea
                  className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine text-night placeholder:text-slate"
                  rows={4}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder="Описание страницы"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate mb-2">Keywords</label>
                <input
                  className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine text-night placeholder:text-slate"
                  value={seoKeywords}
                  onChange={(e) => setSeoKeywords(e.target.value)}
                  placeholder="через запятую: мебель, скандинавский стиль"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <label className="text-sm text-slate">Noindex</label>
                <input type="checkbox" className="w-5 h-5" checked={seoNoindex} onChange={(e) => setSeoNoindex(e.target.checked)} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <label className="text-sm text-slate">Nofollow</label>
                <input type="checkbox" className="w-5 h-5" checked={seoNofollow} onChange={(e) => setSeoNofollow(e.target.checked)} />
              </div>
              <div className="text-xs text-slate">
                Для AI/поисковиков важнее всего: уникальный Title/Description + понятный URL + структурированный контент.
              </div>
            </>
          )}

          {tab === 'html' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate mb-2">HTML в &lt;head&gt;</label>
                <textarea
                  className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine font-mono text-xs text-night placeholder:text-slate"
                  rows={7}
                  value={htmlHead}
                  onChange={(e) => setHtmlHead(e.target.value)}
                  placeholder={'<!-- например: дополнительные meta / скрипты -->'}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate mb-2">HTML перед &lt;/body&gt;</label>
                <textarea
                  className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine font-mono text-xs text-night placeholder:text-slate"
                  rows={7}
                  value={htmlBody}
                  onChange={(e) => setHtmlBody(e.target.value)}
                  placeholder={'<!-- например: чат/виджеты -->'}
                />
              </div>
              <div className="text-xs text-amber-700">
                Важно: вставляемый HTML должен быть безопасным. В статическом экспорте он попадёт в итоговую страницу.
              </div>
            </>
          )}

          {tab === 'actions' && (
            <>
              <div className="rounded-lg border border-light-gray p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-night">Удалить страницу</div>
                    <div className="text-xs text-slate mt-1">Удалит страницу и все её блоки.</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!page) return
                      if (!canDelete) {
                        alert('Нельзя удалить последнюю страницу')
                        return
                      }
                      if (confirm(`Удалить страницу "${page.name}"?`)) {
                        removePage(page.id)
                        onClose()
                      }
                    }}
                    className="px-4 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition"
                  >
                    Удалить
                  </button>
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-light-gray">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-lg border border-light-gray text-slate hover:text-night hover:bg-light-gray/60 transition"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-lg bg-pine text-white hover:bg-pine/90 transition"
              disabled={!page}
            >
              Сохранить
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
