import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import Header from '@components/Header/Header'
import { useEditorStore } from '@store/editorStore'
import { computePageSeoIssues, computeSiteSeoIssues } from '@utils/seoAssistant'
import { listAssets } from '@utils/assetDb'
import { ASSET_REF_PREFIX, parseAssetRef } from '@utils/assetRef'
import { renderPageBodyHtml } from '@utils/renderPageStaticHtml'

type AssetMetaLite = {
  id: string
  kind: string
  name: string
  mime: string
  size: number
}

type PageAudit = {
  pageId: string
  name: string
  slug: string
  published: boolean
  effectiveNoindex: boolean
  sitemapExcluded: boolean
  seoScore: number
  seoBadCount: number
  seoWarnCount: number
  canonical: string
  exportCanonical: string
  exportJsonLdOk: boolean
  exportCanonicalMatchesComputed: boolean
  imagesTotal: number
  imagesMissingAlt: number
  assetsTotalBytes: number
  topAssets: Array<{ id: string; name: string; size: number; mime: string }>
  suggestedTitle: string
  suggestedDescription: string
}

type SchemaStatus = 'missing' | 'partial' | 'ok'

function formatBytes(bytes: number): string {
  const b = Number.isFinite(bytes) ? Math.max(0, bytes) : 0
  if (b < 1024) return `${b} B`
  const kb = b / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  const mb = kb / 1024
  if (mb < 1024) return `${mb.toFixed(2)} MB`
  const gb = mb / 1024
  return `${gb.toFixed(2)} GB`
}

function clampText(s: string, maxLen: number): string {
  const t = String(s || '').replace(/\s+/g, ' ').trim()
  if (t.length <= maxLen) return t
  return `${t.slice(0, Math.max(0, maxLen - 1)).trim()}…`
}

function collectAssetIdsFromUnknown(value: unknown, out: Set<string>) {
  if (value == null) return

  if (typeof value === 'string') {
    const s = value
    if (s.startsWith(ASSET_REF_PREFIX)) {
      const id = parseAssetRef(s)
      if (id) out.add(id)
      return
    }

    if (s.includes(ASSET_REF_PREFIX)) {
      const re = /nb-asset:\/\/[a-zA-Z0-9\-_]+/g
      const matches = s.match(re) || []
      for (const m of matches) {
        const id = parseAssetRef(m)
        if (id) out.add(id)
      }
    }
    return
  }

  if (Array.isArray(value)) {
    for (const v of value) collectAssetIdsFromUnknown(v, out)
    return
  }

  if (typeof value === 'object') {
    for (const v of Object.values(value as any)) collectAssetIdsFromUnknown(v, out)
  }
}

function parseHtmlAudit(html: string): { imagesTotal: number; imagesMissingAlt: number; text: string } {
  try {
    const parser = new DOMParser()
    const doc = parser.parseFromString(String(html || ''), 'text/html')
    const imgs = Array.from(doc.querySelectorAll('img'))

    let missing = 0
    for (const img of imgs) {
      const alt = img.getAttribute('alt')
      if (!alt || !alt.trim()) missing += 1
    }

    const text = String(doc.body?.textContent || '')
      .replace(/\s+/g, ' ')
      .trim()

    return { imagesTotal: imgs.length, imagesMissingAlt: missing, text }
  } catch {
    return { imagesTotal: 0, imagesMissingAlt: 0, text: '' }
  }
}

function computeSuggestedTitle(pageName: string, siteTitle: string): string {
  const p = String(pageName || '').trim() || 'Страница'
  const s = String(siteTitle || '').trim()
  const raw = s ? `${p} — ${s}` : p
  return clampText(raw, 60)
}

function computeSuggestedDescription({ pageText, siteDescription }: { pageText: string; siteDescription: string }): string {
  const base = String(pageText || '').trim()
  const fallback = String(siteDescription || '').trim()
  const pick = base.length >= 40 ? base : fallback
  const out = clampText(pick, 160)
  return out
}

export default function SeoAuditPage() {
  const navigate = useNavigate()
  const project = useEditorStore((s) => s.project)
  const setCurrentPage = useEditorStore((s) => s.setCurrentPage)
  const applyProject = useEditorStore((s) => s.applyProject)

  const [isLoading, setIsLoading] = useState(false)
  const [siteScore, setSiteScore] = useState(0)
  const [siteIssues, setSiteIssues] = useState<any[]>([])
  const [pages, setPages] = useState<PageAudit[]>([])
  const [assetsById, setAssetsById] = useState<Record<string, AssetMetaLite>>({})

  const schemaSummary = useMemo(() => {
    if (!project) return { status: 'missing' as SchemaStatus, siteUrlOk: false, hasEntity: false, details: '' }

    const settings: any = (project as any)?.settings || {}
    const siteUrl = String(settings.siteUrl || '').trim()
    const siteUrlOk = !!siteUrl

    const org: any = settings.schemaOrg || {}
    const sameAs = Array.isArray(org.sameAs) ? org.sameAs.filter(Boolean) : []
    const addr: any = org.address || {}
    const hasAddress = !!(
      String(addr.country || '').trim() ||
      String(addr.region || '').trim() ||
      String(addr.locality || '').trim() ||
      String(addr.streetAddress || '').trim() ||
      String(addr.postalCode || '').trim()
    )

    const hasEntity = !!(
      String(org.name || '').trim() ||
      String(org.logo || '').trim() ||
      String(org.telephone || '').trim() ||
      String(org.email || '').trim() ||
      sameAs.length ||
      hasAddress
    )

    const status: SchemaStatus = !siteUrlOk ? 'missing' : hasEntity ? 'ok' : 'partial'
    const details =
      status === 'missing'
        ? 'Не задан URL сайта — JSON‑LD и canonical/sitemap будут неполными в экспорте.'
        : status === 'partial'
          ? 'URL сайта задан, но организация не заполнена — добавьте entity (Organization/LocalBusiness) для GEO.'
          : 'URL сайта и организация заполнены — JSON‑LD будет богаче в экспорте.'

    return { status, siteUrlOk, hasEntity, details }
  }, [project])

  const auditByPageId = useMemo(() => {
    const m: Record<string, PageAudit> = {}
    for (const p of pages) m[p.pageId] = p
    return m
  }, [pages])

  const totals = useMemo(() => {
    const totalMissingAlt = pages.reduce((acc, p) => acc + p.imagesMissingAlt, 0)
    const totalImages = pages.reduce((acc, p) => acc + p.imagesTotal, 0)
    const totalBytes = pages.reduce((acc, p) => acc + p.assetsTotalBytes, 0)
    const badPages = pages.filter((p) => p.seoBadCount > 0).length
    const warnPages = pages.filter((p) => p.seoWarnCount > 0).length
    return { totalMissingAlt, totalImages, totalBytes, badPages, warnPages }
  }, [pages])

  const exportTotals = useMemo(() => {
    // Export checks are meaningful mainly for pages intended to be indexed.
    // We exclude drafts and pages with effective noindex.
    const indexable = pages.filter((p) => p.published && !p.effectiveNoindex)
    const missingCanonical = indexable.filter((p) => !String(p.exportCanonical || '').trim()).length
    const missingJsonLd = indexable.filter((p) => !p.exportJsonLdOk).length
    const canonicalMismatch = indexable.filter(
      (p) =>
        !p.exportCanonicalMatchesComputed &&
        String(p.exportCanonical || '').trim() &&
        String(p.canonical || '').trim()
    ).length

    const drafts = pages.filter((p) => !p.published).length
    const noindex = pages.filter((p) => p.published && p.effectiveNoindex).length

    return {
      missingCanonical,
      missingJsonLd,
      canonicalMismatch,
      indexableCount: indexable.length,
      drafts,
      noindex,
    }
  }, [pages])

  const runIdRef = useRef(0)

  useEffect(() => {
    if (!project) {
      setPages([])
      setSiteScore(0)
      setSiteIssues([])
      setAssetsById({})
      return
    }

    let canceled = false
    const runId = ++runIdRef.current

    const run = async () => {
      setIsLoading(true)

      try {
        const assets = await listAssets()
        const byId: Record<string, AssetMetaLite> = {}
        for (const a of assets as any[]) {
          if (!a?.id) continue
          byId[String(a.id)] = {
            id: String(a.id),
            kind: String(a.kind || ''),
            name: String(a.name || ''),
            mime: String(a.mime || ''),
            size: Number(a.size || 0) || 0,
          }
        }

        const site = computeSiteSeoIssues(project.settings as any, project.projectName)

        const globalHeaderBlock = (project.settings as any)?.globalHeaderBlock
        const globalFooterBlock = (project.settings as any)?.globalFooterBlock

        const siteTitle = String((project.settings as any)?.siteTitle || project.projectName || '').trim()
        const siteDescription = String((project.settings as any)?.siteDescription || '').trim()

        const globalNoindex = !!(project.settings as any)?.noindex

        const exportBaseUrl = String((project.settings as any)?.siteUrl || '')
          .trim()
          .replace(/\/+$/g, '')

        const audits = await Promise.all(
          (project.pages || []).map(async (page: any, idx: number) => {
            const seo = computePageSeoIssues(project as any, page)

            const html = await renderPageBodyHtml({
              project: project as any,
              page,
              globalHeaderBlock,
              globalFooterBlock,
              sitePages: project.pages as any,
              viewMode: 'desktop',
            })

            const htmlAudit = parseHtmlAudit(html)

            const assetIds = new Set<string>()
            collectAssetIdsFromUnknown(page, assetIds)
            collectAssetIdsFromUnknown(globalHeaderBlock, assetIds)
            collectAssetIdsFromUnknown(globalFooterBlock, assetIds)

            const assetList = Array.from(assetIds)
              .map((id) => byId[id])
              .filter(Boolean)
              .map((a) => ({ id: a.id, name: a.name || a.id, size: a.size || 0, mime: a.mime || '' }))
              .sort((a, b) => (b.size || 0) - (a.size || 0))

            const assetsTotalBytes = assetList.reduce((acc, a) => acc + (Number(a.size) || 0), 0)

            const suggestedTitle = computeSuggestedTitle(String(page?.name || ''), siteTitle)
            const suggestedDescription = computeSuggestedDescription({ pageText: htmlAudit.text, siteDescription })

            const bad = seo.issues.filter((i) => i.severity === 'bad').length
            const warn = seo.issues.filter((i) => i.severity === 'warn').length

            const pageSeo: any = page?.seo || {}
            const published = (page as any).published !== false
            const pageNoindex = !!pageSeo.noindex
            const effectiveNoindex = !!(pageNoindex || globalNoindex)
            // Align with sitemap builder: it excludes only per-page noindex.
            const sitemapExcluded = !!pageNoindex

            const exportSlug = String(page?.slug || (idx === 0 ? 'index' : '')).trim()
            const exportDir = exportSlug === 'index' || exportSlug === '' ? '' : exportSlug.replace(/^\/+/, '').replace(/\/+$/g, '')
            const exportCanonical = exportBaseUrl ? (exportDir ? `${exportBaseUrl}/${exportDir}/` : `${exportBaseUrl}/`) : ''
            const canonicalComputed = String(seo.canonical || '').trim()
            const exportCanonicalMatchesComputed = !exportBaseUrl ? canonicalComputed === '' : exportCanonical === canonicalComputed
            const exportJsonLdOk = published && !effectiveNoindex ? !!exportBaseUrl : false

            return {
              pageId: String(page.id),
              name: String(page.name || ''),
              slug: String(page.slug || ''),
              published,
              effectiveNoindex,
              sitemapExcluded,
              seoScore: seo.score,
              seoBadCount: bad,
              seoWarnCount: warn,
              canonical: seo.canonical,
              exportCanonical,
              exportJsonLdOk,
              exportCanonicalMatchesComputed,
              imagesTotal: htmlAudit.imagesTotal,
              imagesMissingAlt: htmlAudit.imagesMissingAlt,
              assetsTotalBytes,
              topAssets: assetList.slice(0, 3),
              suggestedTitle,
              suggestedDescription,
            } satisfies PageAudit
          })
        )

        if (canceled || runId !== runIdRef.current) return
        setAssetsById(byId)
        setSiteScore(site.score)
        setSiteIssues(site.issues)
        setPages(audits)
      } catch (e: any) {
        if (!canceled) {
          console.error(e)
          toast.error('Не удалось собрать SEO-аудит')
        }
      } finally {
        if (!canceled && runId === runIdRef.current) setIsLoading(false)
      }
    }

    void run()
    return () => {
      canceled = true
    }
  }, [project])

  const fixAllSafe = async () => {
    if (!project) return

    const pageSuggestions = auditByPageId

    applyProject((prev) => {
      const nextSettings: any = { ...(prev.settings || {}) }
      const currentSiteTitle = String(nextSettings.siteTitle || prev.projectName || '').trim()
      const currentSiteDescription = String(nextSettings.siteDescription || '').trim()

      if (!currentSiteTitle) nextSettings.siteTitle = String(prev.projectName || 'Сайт').trim() || 'Сайт'

      // Only fill siteDescription if it is truly empty
      if (!currentSiteDescription) {
        const first = prev.pages?.[0]
        const hint = first ? pageSuggestions[String(first.id)]?.suggestedDescription : ''
        nextSettings.siteDescription = String(hint || '').trim()
      }

      const siteTitle = String(nextSettings.siteTitle || '').trim()
      const siteDescription = String(nextSettings.siteDescription || '').trim()

      const nextPages = (prev.pages || []).map((p: any) => {
        const seoPrev: any = p.seo || {}
        const nextSeo: any = { ...seoPrev }

        const title = String(seoPrev.title || '').trim()
        const description = String(seoPrev.description || '').trim()

        if (!title) {
          const sugg = pageSuggestions[String(p.id)]?.suggestedTitle
          nextSeo.title = String(sugg || computeSuggestedTitle(String(p.name || ''), siteTitle)).trim()
        }

        if (!description) {
          const sugg = pageSuggestions[String(p.id)]?.suggestedDescription
          const out = String(sugg || computeSuggestedDescription({ pageText: '', siteDescription })).trim()
          nextSeo.description = out
        }

        return { ...p, seo: nextSeo }
      })

      return { ...prev, settings: nextSettings, pages: nextPages }
    })

    toast.success('SEO заполнено (safe)')
  }

  const openSiteSettingsSeo = () => {
    window.dispatchEvent(new CustomEvent('nb:open-site-settings', { detail: { tab: 'seo' } }))
  }

  const openSiteSettingsMain = () => {
    window.dispatchEvent(new CustomEvent('nb:open-site-settings', { detail: { tab: 'main' } }))
  }

  const openPageInEditor = (pageId: string) => {
    setCurrentPage(pageId)
    navigate('/editor')
  }

  const heavyThresholdWarn = 500 * 1024
  const heavyThresholdBad = 1500 * 1024

  return (
    <div className="h-screen flex flex-col bg-snow">
      <Header />

      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto px-4 sm:px-6 py-6 max-w-6xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-3xl sm:text-4xl font-heading font-bold text-night">SEO аудит</h1>
              <div className="mt-1 text-sm text-slate">Отчёт по всем страницам: title/description/canonical, alt у картинок и вес медиа.</div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/editor')}>
                Назад в редактор
              </button>
              <button type="button" className="btn btn-secondary" onClick={openSiteSettingsSeo}>
                Настройки сайта (SEO)
              </button>
              <button type="button" className="btn btn-primary" onClick={() => void fixAllSafe()} disabled={!project} title="Заполнит пустые title/description (и siteTitle/siteDescription если пусто)">
                Исправить SEO (safe)
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="card">
              <div className="text-xs text-slate">SEO сайта</div>
              <div className="mt-1 text-3xl font-heading font-bold text-night">{siteScore}/100</div>
              <div className="mt-2 text-sm text-slate">{siteIssues.filter((i) => i.severity !== 'good').length} замечаний</div>
            </div>

            <div className="card">
              <div className="text-xs text-slate">Страницы</div>
              <div className="mt-1 text-3xl font-heading font-bold text-night">{pages.length}</div>
              <div className="mt-2 text-sm text-slate">bad: {totals.badPages}, warn: {totals.warnPages}</div>
            </div>

            <div className="card">
              <div className="text-xs text-slate">Изображения без alt</div>
              <div className="mt-1 text-3xl font-heading font-bold text-night">{totals.totalMissingAlt}</div>
              <div className="mt-2 text-sm text-slate">из {totals.totalImages} картинок</div>
            </div>

            <div className="card">
              <div className="text-xs text-slate">Вес медиа (оценка)</div>
              <div className="mt-1 text-3xl font-heading font-bold text-night">{formatBytes(totals.totalBytes)}</div>
              <div className="mt-2 text-sm text-slate">сумма ассетов по страницам</div>
            </div>

            <div className="card">
              <div className="text-xs text-slate">Schema.org</div>
              <div className="mt-1 text-3xl font-heading font-bold text-night">
                {schemaSummary.status === 'ok' ? 'OK' : schemaSummary.status === 'partial' ? 'частично' : 'нет'}
              </div>
              <div className="mt-2 text-sm text-slate">{schemaSummary.details}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {!schemaSummary.siteUrlOk ? (
                  <button type="button" className="btn btn-secondary" onClick={openSiteSettingsMain}>
                    Заполнить URL
                  </button>
                ) : null}
                {schemaSummary.siteUrlOk && !schemaSummary.hasEntity ? (
                  <button type="button" className="btn btn-secondary" onClick={openSiteSettingsSeo}>
                    Заполнить организацию
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-6 card">
            <div className="flex items-center justify-between gap-3">
              <div className="text-xl font-heading font-bold text-night">Замечания по сайту</div>
              {isLoading ? <div className="text-sm text-slate">Сканирование…</div> : null}
            </div>

            <div className="mt-4 grid gap-2">
              {siteIssues.length || schemaSummary.status !== 'ok' ? (
                [
                  ...(
                    schemaSummary.status === 'ok'
                      ? []
                      : [
                          !schemaSummary.siteUrlOk
                            ? {
                                id: 'schema:siteUrl',
                                severity: 'bad',
                                title: 'Schema.org: не задан URL сайта',
                                detail: 'Укажите URL сайта в «Настройки сайта → Основные». Без него JSON‑LD/Canonical/Sitemap будут неполными в экспорте.',
                                points: 0,
                                action: { label: 'Открыть «Основные»', onClick: openSiteSettingsMain },
                              }
                            : {
                                id: 'schema:entity',
                                severity: 'warn',
                                title: 'Schema.org: не заполнена организация (Entity layer)',
                                detail: 'Заполните Organization/LocalBusiness в «Настройки сайта → SEO». Это усиливает GEO/LLM‑понимание бренда.',
                                points: 0,
                                action: { label: 'Открыть «SEO»', onClick: openSiteSettingsSeo },
                              },
                        ]
                  ),
                    ...(schemaSummary.siteUrlOk && exportTotals.indexableCount
                      ? [
                          exportTotals.missingCanonical
                            ? {
                                id: 'export:canonical-missing',
                                severity: 'bad',
                                title: 'Экспорт: canonical отсутствует на некоторых страницах',
                                detail: `Страниц для индексации без canonical: ${exportTotals.missingCanonical}. Проверьте «URL сайта» и slug страниц.`,
                                points: 0,
                                action: { label: 'Открыть «Основные»', onClick: openSiteSettingsMain },
                              }
                            : null,
                          exportTotals.missingJsonLd
                            ? {
                                id: 'export:jsonld-missing',
                                severity: 'bad',
                                title: 'Экспорт: JSON‑LD отсутствует на некоторых страницах',
                                detail: `Страниц для индексации без JSON‑LD: ${exportTotals.missingJsonLd}. Обычно причина — пустой URL сайта.`,
                                points: 0,
                                action: { label: 'Открыть «Основные»', onClick: openSiteSettingsMain },
                              }
                            : null,
                          exportTotals.canonicalMismatch
                            ? {
                                id: 'export:canonical-mismatch',
                                severity: 'warn',
                                title: 'Экспорт: canonical отличается от рассчитанного в аудите',
                                detail: `Страниц с расхождением canonical: ${exportTotals.canonicalMismatch}. Это может сбивать поисковики; проверьте «URL сайта» и слуги.`,
                                points: 0,
                                action: { label: 'Открыть «Основные»', onClick: openSiteSettingsMain },
                              }
                            : null,
                          exportTotals.noindex
                            ? {
                                id: 'export:noindex-pages',
                                severity: 'good',
                                title: 'Страницы с noindex исключены из проверок индексации',
                                detail: `Опубликованных страниц с effective noindex: ${exportTotals.noindex}. Они не считаются в экспорт‑проверках canonical/JSON‑LD.`,
                                points: 0,
                              }
                            : null,
                        ].filter(Boolean)
                      : []),
                  ...siteIssues,
                ].map((i: any) => (
                  <div key={i.id} className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-night">
                        {i.severity === 'good' ? '✅' : i.severity === 'warn' ? '⚠️' : '⛔'} {i.title}
                      </div>
                      {i.detail ? <div className="text-sm text-slate mt-0.5">{i.detail}</div> : null}

                      {i.action?.onClick ? (
                        <div className="mt-2">
                          <button type="button" className="btn btn-secondary" onClick={i.action.onClick}>
                            {String(i.action.label || 'Открыть настройки')}
                          </button>
                        </div>
                      ) : null}
                    </div>
                    <div className="text-sm text-slate shrink-0">+{i.points}</div>
                  </div>
                ))
              ) : (
                <div className="text-slate">Нет данных</div>
              )}
            </div>
          </div>

          <div className="mt-6 card">
            <div className="text-xl font-heading font-bold text-night">Страницы</div>
            <div className="mt-1 text-sm text-slate">Кликните “Открыть” чтобы сразу перейти к странице в редакторе.</div>

            <div className="mt-4 grid gap-3">
              {pages
                .slice()
                .sort((a, b) => (b.seoBadCount - a.seoBadCount) || (b.imagesMissingAlt - a.imagesMissingAlt) || (b.assetsTotalBytes - a.assetsTotalBytes))
                .map((p) => {
                  const heavyTop = p.topAssets.find((a) => a.size >= heavyThresholdWarn)
                  const heavyBadge = heavyTop
                    ? heavyTop.size >= heavyThresholdBad
                      ? { cls: 'bg-red-100 text-red-800', text: `Тяжёлое: ${formatBytes(heavyTop.size)}` }
                      : { cls: 'bg-amber-100 text-amber-900', text: `Крупное: ${formatBytes(heavyTop.size)}` }
                    : null

                  return (
                    <div key={p.pageId} className="p-4 rounded-xl border border-light-gray bg-white">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="text-lg font-heading font-bold text-night truncate">{p.name || 'Без названия'}</div>
                            <div className="text-xs text-slate">/{p.slug || '—'}</div>
                            {p.published ? (
                              <span className="px-2 py-0.5 text-xs rounded-full bg-pine/10 text-pine">published</span>
                            ) : (
                              <span className="px-2 py-0.5 text-xs rounded-full bg-red-100 text-red-800">draft</span>
                            )}
                            {heavyBadge ? <span className={`px-2 py-0.5 text-xs rounded-full ${heavyBadge.cls}`}>{heavyBadge.text}</span> : null}
                          </div>

                          <div className="mt-2 flex flex-wrap gap-2 text-sm">
                            <span className="px-2 py-1 rounded-lg bg-light-gray/50 text-night">SEO: {p.seoScore}/100</span>
                            <span className={`px-2 py-1 rounded-lg ${p.seoBadCount ? 'bg-red-100 text-red-800' : 'bg-pine/10 text-pine'}`}>
                              bad: {p.seoBadCount}
                            </span>
                            <span className={`px-2 py-1 rounded-lg ${p.seoWarnCount ? 'bg-amber-100 text-amber-900' : 'bg-pine/10 text-pine'}`}>
                              warn: {p.seoWarnCount}
                            </span>
                            <span className={`px-2 py-1 rounded-lg ${p.imagesMissingAlt ? 'bg-amber-100 text-amber-900' : 'bg-pine/10 text-pine'}`}>
                              alt: {p.imagesMissingAlt}/{p.imagesTotal}
                            </span>
                            <span className="px-2 py-1 rounded-lg bg-light-gray/50 text-night">вес: {formatBytes(p.assetsTotalBytes)}</span>

                            {p.effectiveNoindex ? (
                              <span className="px-2 py-1 rounded-lg bg-amber-100 text-amber-900">noindex</span>
                            ) : null}
                            {p.sitemapExcluded ? (
                              <span className="px-2 py-1 rounded-lg bg-light-gray/50 text-night">sitemap: нет</span>
                            ) : null}

                            {p.published && !p.effectiveNoindex ? (
                              <span className={`px-2 py-1 rounded-lg ${p.exportJsonLdOk ? 'bg-pine/10 text-pine' : 'bg-red-100 text-red-800'}`}>
                                JSON‑LD: {p.exportJsonLdOk ? 'ok' : 'нет'}
                              </span>
                            ) : (
                              <span className="px-2 py-1 rounded-lg bg-light-gray/50 text-night">JSON‑LD: n/a</span>
                            )}

                            {p.published && !p.effectiveNoindex ? (
                              <span
                                className={`px-2 py-1 rounded-lg ${
                                  !p.exportCanonical
                                    ? 'bg-red-100 text-red-800'
                                    : p.exportCanonicalMatchesComputed
                                      ? 'bg-pine/10 text-pine'
                                      : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                canonical: {!p.exportCanonical ? 'нет' : p.exportCanonicalMatchesComputed ? 'ok' : 'расхождение'}
                              </span>
                            ) : (
                              <span className="px-2 py-1 rounded-lg bg-light-gray/50 text-night">canonical: n/a</span>
                            )}
                          </div>

                          {p.topAssets.length ? (
                            <div className="mt-2 text-xs text-slate">
                              Топ медиа: {p.topAssets.map((a) => `${a.name || a.id} (${formatBytes(a.size)})`).join(' · ')}
                            </div>
                          ) : null}

                          {p.sitemapExcluded ? (
                            <div className="mt-1 text-xs text-slate">Sitemap: страница исключена из sitemap.xml из‑за noindex.</div>
                          ) : null}

                          {p.canonical ? <div className="mt-1 text-xs text-slate">Canonical (аудит): {p.canonical}</div> : null}
                          {p.published && !p.effectiveNoindex ? (
                            p.exportCanonical ? (
                              <div className="mt-1 text-xs text-slate">Canonical (экспорт): {p.exportCanonical}</div>
                            ) : (
                              <div className="mt-1 text-xs text-amber-900">Canonical (экспорт): нет — проверьте slug страницы.</div>
                            )
                          ) : null}
                        </div>

                        <div className="flex gap-2">
                          <button type="button" className="btn btn-secondary" onClick={() => openPageInEditor(p.pageId)}>
                            Открыть
                          </button>
                        </div>
                      </div>

                      <details className="mt-3">
                        <summary className="cursor-pointer text-sm text-slate">Показать подсказки (safe)</summary>
                        <div className="mt-2 grid gap-2 text-sm">
                          <div>
                            <div className="text-xs text-slate">Title (предложение)</div>
                            <div className="text-night">{p.suggestedTitle}</div>
                          </div>
                          <div>
                            <div className="text-xs text-slate">Description (предложение)</div>
                            <div className="text-night">{p.suggestedDescription}</div>
                          </div>
                        </div>
                      </details>
                    </div>
                  )
                })}
            </div>
          </div>

          {Object.keys(assetsById).length === 0 && project ? (
            <div className="mt-6 text-sm text-slate">
              Медиатека пуста или недоступна. Вес страниц считается только по `nb-asset://...`.
            </div>
          ) : null}
        </div>
      </main>
    </div>
  )
}
