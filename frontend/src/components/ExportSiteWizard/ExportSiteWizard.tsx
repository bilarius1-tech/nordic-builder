import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { useEditorStore } from '@store/editorStore'
import NbIcon from '@components/UI/NbIcon'
import { exportSiteZipFromBrowser, getSiteZipFontsPreflight, type SiteZipExportProgress, type SiteZipFontMode } from '@utils/siteZipExport'
import { openPreviewFromZipBlob } from '@utils/sitePreview'
import { renderPageBodyHtml } from '@utils/renderPageStaticHtml'
import { normalizeSiteUrl } from '@utils/seoAssistant'
import { createProjectSnapshot, pruneProjectSnapshots } from '@utils/projectSnapshotsDb'

type PagesMode = 'published' | 'all'

interface ExportSiteWizardProps {
  isOpen: boolean
  onClose: () => void
  onOpenSiteSettings?: () => void
}

export default function ExportSiteWizard({ isOpen, onClose, onOpenSiteSettings }: ExportSiteWizardProps) {
  const project = useEditorStore((s) => s.project)
  const navigate = useNavigate()

  const OFFLINE_ONLY_BUILD = import.meta.env.VITE_OFFLINE_ONLY === '1'

  const [pagesMode, setPagesMode] = useState<PagesMode>('published')
  const [includeAnalytics, setIncludeAnalytics] = useState(true)
  const [checkSiteUrl, setCheckSiteUrl] = useState(true)
  const [fontMode, setFontMode] = useState<SiteZipFontMode>('offline-only')

  const [isGenerating, setIsGenerating] = useState(false)
  const [progress, setProgress] = useState<SiteZipExportProgress | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)

  const siteUrlRaw = String((project as any)?.settings?.siteUrl || '').trim()
  const siteUrlCheck = useMemo(() => normalizeSiteUrl(siteUrlRaw), [siteUrlRaw])

  const pagesInfo = useMemo(() => {
    const pages = project?.pages || []
    const published = pages.filter((p) => (p as any)?.published !== false)
    return { total: pages.length, published: published.length }
  }, [project])

  const fontsPreflight = useMemo(() => {
    if (!project) return null
    return getSiteZipFontsPreflight(project, fontMode)
  }, [project, fontMode])

  // В offline-only сборке онлайн-режим шрифтов недоступен — принудительно держим offline-only.
  useEffect(() => {
    if (!OFFLINE_ONLY_BUILD) return
    if (fontMode !== 'offline-only') setFontMode('offline-only')
  }, [OFFLINE_ONLY_BUILD, fontMode])

  // Сбрасываем прогресс/ошибку при закрытии модалки (иначе при повторном открытии остаётся «полная» шкала)
  useEffect(() => {
    if (isOpen) return
    setIsGenerating(false)
    setProgress(null)
    setExportError(null)
  }, [isOpen])

  const canExport = useMemo(() => {
    if (!project) return false
    if (isGenerating) return false
    if (!checkSiteUrl) return true
    return siteUrlCheck.isValid
  }, [project, isGenerating, checkSiteUrl, siteUrlCheck.isValid])

  const handleExport = async () => {
    if (!project) {
      toast.error('Проект не найден')
      return
    }

    if (checkSiteUrl && !siteUrlCheck.isValid) {
      toast.error('Проверьте Site URL в настройках сайта')
      return
    }

    setIsGenerating(true)
    setProgress({ step: 'prepare', percent: 0, message: 'Подготовка…' })
    setExportError(null)

    const prevState = useEditorStore.getState()

    try {
      // Safety: точка восстановления перед экспортом
      try {
        await createProjectSnapshot({ project, label: 'Перед экспортом (авто)', reason: 'auto:before-export' })
        await pruneProjectSnapshots(80)
      } catch {
        // ignore
      }

      // Убираем выделения/inline UI, чтобы не просочились в экспорт
      useEditorStore.setState({ selectedBlockId: null, selectedElement: null })

      const siteUrl = siteUrlCheck.isValid ? siteUrlCheck.normalized : undefined
      const includeUnpublishedPages = pagesMode === 'all'

      const blob = await exportSiteZipFromBrowser({
        project,
        siteUrl,
        options: {
          includeUnpublishedPages,
          includeAnalytics,
          fontMode,
        },
        renderPageHtml: async (pageId: string) => {
          const page = project.pages.find((p) => p.id === pageId)
          if (!page) return ''
          return await renderPageBodyHtml({
            project,
            page,
            viewMode: 'desktop',
            responsiveVariants: 'dual',
            globalHeaderBlock: (project as any)?.settings?.globalHeaderBlock,
            globalFooterBlock: (project as any)?.settings?.globalFooterBlock,
            sitePages: project.pages,
          })
        },
        onProgress: (p) => setProgress(p),
      })

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${project.projectName || 'site'}.site.zip`
      a.click()
      URL.revokeObjectURL(url)

      toast.success('Сайт экспортирован (ZIP)')
      onClose()
    } catch (e: any) {
      console.error(e)
      const msg = String(e?.message || '')
      setExportError(msg || 'Неизвестная ошибка')

      if (msg.includes('HTTP 404') || msg.includes('HTTP 500')) {
        toast.error('Не удалось собрать ZIP. Проверьте доступность сайта и попробуйте ещё раз.')
      } else {
        toast.error('Не удалось экспортировать сайт (ZIP)')
      }
    } finally {
      useEditorStore.setState({
        selectedBlockId: (prevState as any).selectedBlockId ?? null,
        selectedElement: (prevState as any).selectedElement ?? null,
      })
      setIsGenerating(false)
    }
  }

  const handlePreview = async () => {
    if (!project) {
      toast.error('Проект не найден')
      return
    }

    if (checkSiteUrl && !siteUrlCheck.isValid) {
      toast.error('Проверьте Site URL в настройках сайта')
      return
    }

    setIsGenerating(true)
    setProgress({ step: 'prepare', percent: 0, message: 'Подготовка…' })
    setExportError(null)

    const prevState = useEditorStore.getState()

    try {
      // Safety: точка восстановления перед предпросмотром экспорта
      try {
        await createProjectSnapshot({ project, label: 'Перед предпросмотром (авто)', reason: 'auto:before-export' })
        await pruneProjectSnapshots(80)
      } catch {
        // ignore
      }

      useEditorStore.setState({ selectedBlockId: null, selectedElement: null })

      const siteUrl = siteUrlCheck.isValid ? siteUrlCheck.normalized : undefined
      const includeUnpublishedPages = pagesMode === 'all'

      const blob = await exportSiteZipFromBrowser({
        project,
        siteUrl,
        options: {
          includeUnpublishedPages,
          includeAnalytics,
          fontMode,
        },
        renderPageHtml: async (pageId: string) => {
          const page = project.pages.find((p) => p.id === pageId)
          if (!page) return ''
          return await renderPageBodyHtml({
            project,
            page,
            viewMode: 'desktop',
            responsiveVariants: 'dual',
            globalHeaderBlock: (project as any)?.settings?.globalHeaderBlock,
            globalFooterBlock: (project as any)?.settings?.globalFooterBlock,
            sitePages: project.pages,
          })
        },
        onProgress: (p) => setProgress(p),
      })

      await openPreviewFromZipBlob(blob)
      toast.success('Открыл предпросмотр в новой вкладке')
    } catch (e: any) {
      console.error(e)
      const msg = String(e?.message || '')
      setExportError(msg || 'Неизвестная ошибка')
      toast.error('Не удалось открыть предпросмотр')
    } finally {
      useEditorStore.setState({
        selectedBlockId: (prevState as any).selectedBlockId ?? null,
        selectedElement: (prevState as any).selectedElement ?? null,
      })
      setIsGenerating(false)
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[100000] flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={() => onClose()}
    >
      <div className="absolute inset-0 bg-black/50" />
      <div
        className="relative bg-white rounded-xl shadow-xl w-[560px] max-w-[96vw] max-h-[92dvh] overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-night">Экспорт сайта (ZIP)</div>
            <div className="text-xs text-slate">Быстрый мастер — без CLI и без SaaS</div>
          </div>
          <button onClick={onClose} className="text-slate hover:text-night" title="Закрыть">
            <NbIcon icon="x" size={18} />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm text-night">
          <div className="rounded-lg border border-light-gray p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate">SEO аудит</div>
                <div className="mt-1 text-[11px] text-slate">Проверка OG/мета/robots/sitemap и других SEO-настроек.</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  navigate('/__seo-audit')
                }}
                className="px-3 py-2 rounded-lg border border-light-gray bg-white text-night hover:border-pine/40 hover:text-pine transition text-xs"
              >
                Пройти SEO аудит
              </button>
            </div>
          </div>
          <div className="rounded-lg border border-light-gray p-3">
            <div className="text-xs font-semibold text-slate">1) Какие страницы экспортировать</div>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setPagesMode('published')}
                className={`flex-1 px-3 py-2 rounded-lg border text-sm transition ${
                  pagesMode === 'published'
                    ? 'border-pine bg-pine text-white'
                    : 'border-light-gray bg-white text-night hover:border-pine/40'
                }`}
              >
                Опубликованные
                <span className="ml-2 text-xs opacity-80 tabular-nums">({pagesInfo.published})</span>
              </button>
              <button
                type="button"
                onClick={() => setPagesMode('all')}
                className={`flex-1 px-3 py-2 rounded-lg border text-sm transition ${
                  pagesMode === 'all'
                    ? 'border-night bg-night text-white'
                    : 'border-light-gray bg-white text-night hover:border-night/40'
                }`}
                title="Draft страницы попадут в ZIP, но не в sitemap.xml"
              >
                Все страницы
                <span className="ml-2 text-xs opacity-80 tabular-nums">({pagesInfo.total})</span>
              </button>
            </div>
            <div className="mt-2 text-[11px] text-slate">
              Draft страницы можно экспортировать для теста/черновика. По умолчанию они не публикуются.
            </div>
          </div>

          <div className="rounded-lg border border-light-gray p-3">
            <div className="text-xs font-semibold text-slate">4) Шрифты в ZIP</div>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setFontMode('offline-only')}
                disabled={isGenerating}
                className={`flex-1 px-3 py-2 rounded-lg border text-sm transition ${
                  fontMode === 'offline-only'
                    ? 'border-night bg-night text-white'
                    : 'border-light-gray bg-white text-night hover:border-night/40'
                }`}
                title="Не используем онлайн-шрифты во время экспорта"
              >
                Только офлайн
              </button>
              {OFFLINE_ONLY_BUILD ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 px-3 py-2 rounded-lg border text-sm border-light-gray bg-white text-slate cursor-not-allowed"
                  title="Недоступно в offline-only сборке"
                >
                  Офлайн + онлайн fallback
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setFontMode('offline+online')}
                  disabled={isGenerating}
                  className={`flex-1 px-3 py-2 rounded-lg border text-sm transition ${
                    fontMode === 'offline+online'
                      ? 'border-pine bg-pine text-white'
                      : 'border-light-gray bg-white text-night hover:border-pine/40'
                  }`}
                  title="Если выбранный шрифт не в офлайн-наборе — попробуем подтянуть онлайн-версию и положить в ZIP"
                >
                  Офлайн + онлайн fallback
                </button>
              )}
            </div>

            {fontsPreflight ? (
              <div className="mt-3 rounded-lg border border-light-gray bg-light-gray/30 p-3">
                <div className="text-[11px] text-slate">Preflight: какие шрифты попадут в ZIP</div>
                <div className="mt-2 space-y-1 text-xs">
                  {fontsPreflight.roles.map((r) => {
                    const name = (r.familyName || r.raw || '').trim() || 'не задан'
                    const badge =
                      r.status === 'bundled'
                        ? { t: 'офлайн', cls: 'bg-pine/10 text-pine border-pine/20' }
                        : r.status === 'online'
                          ? { t: 'онлайн', cls: 'bg-sky/10 text-sky border-sky/20' }
                          : r.status === 'custom-or-unknown'
                            ? { t: 'фолбэк', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
                            : { t: 'по умолч.', cls: 'bg-white/70 text-slate border-white/60' }

                    return (
                      <div key={r.role} className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-slate">{r.label}:</span>{' '}
                          <span className="text-night font-semibold truncate">{name}</span>
                        </div>
                        <span className={`shrink-0 px-2 py-0.5 rounded border text-[11px] ${badge.cls}`}>{badge.t}</span>
                      </div>
                    )
                  })}
                </div>

                {fontMode === 'offline-only' && fontsPreflight.onlineFontsNeeded.length ? (
                  <div className="mt-2 text-[11px] text-amber-800">
                    В проекте выбраны шрифты вне офлайн-набора: {fontsPreflight.onlineFontsNeeded.join(', ')}. В ZIP они будут через системные фолбэки.
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="mt-2 text-[11px] text-slate">
              Подсказка: офлайн-набор уже встроен в сборку (без онлайн-зависимостей): Oswald, Roboto, Inter, Playfair Display, Merriweather, Cormorant, Literata.
            </div>
          </div>

          <div className="rounded-lg border border-light-gray p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate">2) Аналитика</div>
                <div className="mt-1 text-[11px] text-slate">
                  Google Analytics / Яндекс.Метрика (если указаны в настройках)
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm select-none">
                <input
                  type="checkbox"
                  className="w-5 h-5"
                  checked={includeAnalytics}
                  onChange={(e) => setIncludeAnalytics(e.target.checked)}
                  disabled={isGenerating}
                />
                <span>Включать</span>
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-light-gray p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate">3) Site URL</div>
                <div className="mt-1 text-[11px] text-slate break-words">
                  {siteUrlRaw ? siteUrlRaw : 'Не задан'}
                </div>
                {checkSiteUrl ? (
                  <div className={`mt-2 text-[11px] ${siteUrlCheck.isValid ? 'text-pine' : 'text-red-700'}`}>
                    {siteUrlCheck.isValid ? `OK: ${siteUrlCheck.normalized}` : `Проблема: ${siteUrlCheck.error || 'некорректно'}`}
                  </div>
                ) : (
                  <div className="mt-2 text-[11px] text-slate">Проверка отключена — robots/sitemap/canonical могут быть неполными.</div>
                )}
              </div>
              <div className="shrink-0 flex flex-col items-end gap-2">
                <label className="flex items-center gap-2 text-sm select-none">
                  <input
                    type="checkbox"
                    className="w-5 h-5"
                    checked={checkSiteUrl}
                    onChange={(e) => setCheckSiteUrl(e.target.checked)}
                    disabled={isGenerating}
                  />
                  <span>Проверять</span>
                </label>
                {onOpenSiteSettings ? (
                  <button
                    type="button"
                    onClick={onOpenSiteSettings}
                    className="px-3 py-2 rounded-lg border border-light-gray bg-white text-night hover:border-pine/40 hover:text-pine transition text-xs"
                    disabled={isGenerating}
                  >
                    Настройки сайта
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-light-gray bg-light-gray/40 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate">Статус</div>
                <div className="mt-1 text-[11px] text-slate">
                  {isGenerating ? (
                    <span>
                      <span className="font-semibold text-night">{progress?.percent ?? 0}%</span>
                      {progress?.message ? ` — ${progress.message}` : ''}
                    </span>
                  ) : (
                    <span>Нажмите «Скачать ZIP».</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handlePreview()}
                  disabled={!canExport}
                  className={`px-3 py-2 rounded-lg border transition ${
                    canExport
                      ? 'border-light-gray bg-white text-night hover:border-pine/40 hover:text-pine'
                      : 'border-light-gray bg-white/70 text-slate cursor-not-allowed'
                  }`}
                  title={
                    !project
                      ? 'Нет проекта'
                      : checkSiteUrl && !siteUrlCheck.isValid
                        ? 'Site URL не задан/некорректный'
                        : ''
                  }
                >
                  {isGenerating ? 'Готовлю…' : 'Предпросмотр'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleExport()}
                  disabled={!canExport}
                  className={`px-3 py-2 rounded-lg text-white transition ${
                    canExport ? 'bg-pine hover:bg-pine/90' : 'bg-slate/40 cursor-not-allowed'
                  }`}
                  title={
                    !project
                      ? 'Нет проекта'
                      : checkSiteUrl && !siteUrlCheck.isValid
                        ? 'Site URL не задан/некорректный'
                        : ''
                  }
                >
                  {isGenerating ? 'Генерирую…' : 'Скачать ZIP'}
                </button>
              </div>
            </div>

            <div className="mt-2 h-2 rounded-full bg-white/70 overflow-hidden">
              <div
                className="h-full bg-pine transition-all"
                style={{ width: `${progress?.percent ?? 0}%` }}
              />
            </div>

            {exportError ? (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <div className="font-semibold">Ошибка экспорта</div>
                <div className="mt-1 break-words">{exportError}</div>
              </div>
            ) : null}

            <div className="mt-3 text-[11px] text-slate">
              Экспорт выполняется локально в браузере — проект никуда не отправляется.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
