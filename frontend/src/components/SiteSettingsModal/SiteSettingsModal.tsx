import { useEffect, useMemo, useRef, useState } from 'react'
import { useEditorStore } from '@store/editorStore'
import { normalizeSiteUrl, normalizeVerificationCode } from '@utils/seoAssistant'
import { aiSeoGenerate } from '@utils/aiSeoApi'
import { renderPageBodyHtml } from '@utils/renderPageStaticHtml'
import { stripHtmlToText } from '@utils/exportHtml'
import { useMediaGalleryStore } from '@store/mediaGalleryStore'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { listOverlayDefinitions, getOverlayDefinition } from '@/overlays/registry'
import { SchemaBasedSettings } from '@components/SchemaBasedSettings'
import NbIcon from '@components/UI/NbIcon'
import { v4 as uuidv4 } from 'uuid'
import { getProjectDiagnostics } from '@utils/projectDiagnostics'

interface SiteSettingsModalProps {
  isOpen: boolean
  onClose: () => void
  initialTab?: 'main' | 'seo' | 'analytics' | 'code' | 'overlays'
  autoAddOverlayType?: string
  autoAddRequestId?: string
}

type TabId = 'main' | 'seo' | 'analytics' | 'code' | 'overlays'

export default function SiteSettingsModal({
  isOpen,
  onClose,
  initialTab,
  autoAddOverlayType,
  autoAddRequestId,
}: SiteSettingsModalProps) {
  const { project, currentPageId, updateProjectSettings, updateCurrentPageSeo } = useEditorStore()
  const [tab, setTab] = useState<TabId>('main')
  const prevIsOpen = useRef(false)

  const collectTextFromBlocks = (blocks: any[]): string => {
    const parts: string[] = []
    const push = (v: any) => {
      const s = String(v || '').trim()
      if (!s) return
      // skip obvious URLs
      if (/^https?:\/\//i.test(s)) return
      parts.push(s)
    }

    const walk = (v: any) => {
      if (!v) return
      if (typeof v === 'string' || typeof v === 'number') {
        push(v)
        return
      }
      if (Array.isArray(v)) {
        v.forEach(walk)
        return
      }
      if (typeof v === 'object') {
        Object.keys(v).forEach((k) => {
          if (k === 'id' || k === 'type' || k === 'url' || k === 'src' || k === 'image' || k === 'icon') return
          walk(v[k])
        })
      }
    }

    walk(blocks)
    return parts.join(' ')
  }

  const diagnostics = useMemo(() => {
    if (!project) return []
    return getProjectDiagnostics(project)
  }, [project])

  const openImagePicker = useMediaGalleryStore((s) => s.openImagePicker)
  const resolveAssetUrl = useAssetUrlResolver()

  const currentPage = useMemo(() => {
    if (!project) return null
    return project.pages.find(p => p.id === currentPageId) || project.pages[0] || null
  }, [project, currentPageId])

  const [siteTitle, setSiteTitle] = useState('')
  const [siteUrl, setSiteUrl] = useState('')
  const [language, setLanguage] = useState('ru')
  const [exportMode, setExportMode] = useState<'portable' | 'pretty'>('portable')
  const [siteDescription, setSiteDescription] = useState('')
  const [siteKeywords, setSiteKeywords] = useState('')
  const [ogImage, setOgImage] = useState('')
  const [globalNoindex, setGlobalNoindex] = useState(false)
  const [globalNofollow, setGlobalNofollow] = useState(false)

  const [schemaOrgType, setSchemaOrgType] = useState<'Organization' | 'LocalBusiness'>('Organization')
  const [schemaOrgName, setSchemaOrgName] = useState('')
  const [schemaOrgLogo, setSchemaOrgLogo] = useState('')
  const [schemaOrgTelephone, setSchemaOrgTelephone] = useState('')
  const [schemaOrgEmail, setSchemaOrgEmail] = useState('')
  const [schemaOrgSameAs, setSchemaOrgSameAs] = useState('')
  const [schemaOrgAddressCountry, setSchemaOrgAddressCountry] = useState('')
  const [schemaOrgAddressRegion, setSchemaOrgAddressRegion] = useState('')
  const [schemaOrgAddressLocality, setSchemaOrgAddressLocality] = useState('')
  const [schemaOrgAddressStreet, setSchemaOrgAddressStreet] = useState('')
  const [schemaOrgAddressPostalCode, setSchemaOrgAddressPostalCode] = useState('')

  const [faviconEnabled, setFaviconEnabled] = useState<boolean>(false)
  const [faviconText, setFaviconText] = useState<string>('')
  const [faviconBg, setFaviconBg] = useState<string>('#2C5F2D')
  const [faviconFg, setFaviconFg] = useState<string>('#FFFFFF')
  const [faviconShape, setFaviconShape] = useState<'rounded' | 'circle' | 'square'>('rounded')

  const [pageTitle, setPageTitle] = useState('')
  const [pageDescription, setPageDescription] = useState('')
  const [pageKeywords, setPageKeywords] = useState('')
  const [pageNoindex, setPageNoindex] = useState(false)
  const [pageNofollow, setPageNofollow] = useState(false)

  const [isSeoGenerating, setIsSeoGenerating] = useState(false)
  const [seoGenError, setSeoGenError] = useState<string | null>(null)
  const [seoPrompt, setSeoPrompt] = useState('')
  const [seoPromptResult, setSeoPromptResult] = useState('')

  const seoAutoSaveTimer = useRef<number | null>(null)
  const seoAutoSaveReady = useRef(false)

  const [yandexMetrikaId, setYandexMetrikaId] = useState('')
  const [googleAnalyticsId, setGoogleAnalyticsId] = useState('')
  const [yandexWebmasterVerification, setYandexWebmasterVerification] = useState('')
  const [googleSiteVerification, setGoogleSiteVerification] = useState('')

  const [customHeadHtml, setCustomHeadHtml] = useState('')
  const [customBodyHtml, setCustomBodyHtml] = useState('')
  const [customDeferScripts, setCustomDeferScripts] = useState(false)

  const [overlays, setOverlays] = useState<any[]>([])
  const [selectedOverlayId, setSelectedOverlayId] = useState<string>('')

  const siteUrlInfo = useMemo(() => normalizeSiteUrl(siteUrl), [siteUrl])

  const ogPreviewSrc = useMemo(() => {
    const v = String(ogImage || '').trim()
    if (!v) return ''
    return resolveAssetUrl(v)
  }, [ogImage, resolveAssetUrl])

  const orgLogoPreviewSrc = useMemo(() => {
    const v = String(schemaOrgLogo || '').trim()
    if (!v) return ''
    return resolveAssetUrl(v)
  }, [schemaOrgLogo, resolveAssetUrl])

  const buildSchemaOrgSettings = () => {
    const type = schemaOrgType === 'LocalBusiness' ? 'LocalBusiness' : 'Organization'
    const name = String(schemaOrgName || '').trim()
    const logo = String(schemaOrgLogo || '').trim()
    const telephone = String(schemaOrgTelephone || '').trim()
    const email = String(schemaOrgEmail || '').trim()

    const sameAs = String(schemaOrgSameAs || '')
      .split(/\s*,\s*/g)
      .map((s) => s.trim())
      .filter(Boolean)

    const address = {
      country: String(schemaOrgAddressCountry || '').trim() || undefined,
      region: String(schemaOrgAddressRegion || '').trim() || undefined,
      locality: String(schemaOrgAddressLocality || '').trim() || undefined,
      streetAddress: String(schemaOrgAddressStreet || '').trim() || undefined,
      postalCode: String(schemaOrgAddressPostalCode || '').trim() || undefined,
    }
    const hasAddress = Object.values(address).some(Boolean)

    const hasAny = !!(name || logo || telephone || email || sameAs.length || hasAddress)
    if (!hasAny) return undefined

    return {
      type,
      name: name || undefined,
      logo: logo || undefined,
      telephone: telephone || undefined,
      email: email || undefined,
      sameAs: sameAs.length ? sameAs : undefined,
      address: hasAddress ? address : undefined,
    }
  }

  // IMPORTANT: hooks must be called unconditionally (even when modal is closed)
  const overlayDefs = useMemo(() => listOverlayDefinitions(), [])
  const selectedOverlay = useMemo(() => {
    const id = String(selectedOverlayId || '')
    if (!id) return null
    return overlays.find((o) => String(o?.id || '') === id) || null
  }, [overlays, selectedOverlayId])

  const selectedOverlayDef = useMemo(() => {
    const type = String(selectedOverlay?.type || '')
    return type ? getOverlayDefinition(type) : null
  }, [selectedOverlay])

  useEffect(() => {
    if (!isOpen) {
      prevIsOpen.current = false
      return
    }
    if (!prevIsOpen.current) {
      setTab((initialTab as any) || 'main')
    }
    prevIsOpen.current = true
  }, [isOpen, initialTab])

  useEffect(() => {
    if (!isOpen) return

    const s: any = project?.settings || {}
    setSiteTitle(s.siteTitle || project?.projectName || '')
    setSiteUrl(s.siteUrl || '')
    setLanguage(String(s.language || 'ru') || 'ru')
    setExportMode((s.exportMode === 'pretty' ? 'pretty' : 'portable') as any)
    setSiteDescription(s.siteDescription || '')
    setSiteKeywords(s.siteKeywords || '')
    setOgImage(s.ogImage || '')
    setGlobalNoindex(!!s.noindex)
    setGlobalNofollow(!!s.nofollow)

    const org: any = s.schemaOrg || {}
    setSchemaOrgType(org.type === 'LocalBusiness' ? 'LocalBusiness' : 'Organization')
    setSchemaOrgName(String(org.name || s.siteTitle || project?.projectName || ''))
    setSchemaOrgLogo(String(org.logo || ''))
    setSchemaOrgTelephone(String(org.telephone || ''))
    setSchemaOrgEmail(String(org.email || ''))
    setSchemaOrgSameAs(Array.isArray(org.sameAs) ? org.sameAs.filter(Boolean).join(', ') : String(org.sameAs || ''))

    const addr: any = org.address || {}
    setSchemaOrgAddressCountry(String(addr.country || ''))
    setSchemaOrgAddressRegion(String(addr.region || ''))
    setSchemaOrgAddressLocality(String(addr.locality || ''))
    setSchemaOrgAddressStreet(String(addr.streetAddress || ''))
    setSchemaOrgAddressPostalCode(String(addr.postalCode || ''))

    const fav: any = s.favicon || {}
    const derivedLetter = String((s.siteTitle || project?.projectName || 'N') || 'N')
      .trim()
      .slice(0, 1)
      .toUpperCase()
    setFaviconEnabled(!!fav.enabled)
    setFaviconText(String(fav.text || derivedLetter || 'N'))
    setFaviconBg(String(fav.bgColor || '#2C5F2D'))
    setFaviconFg(String(fav.textColor || '#FFFFFF'))
    setFaviconShape(((fav.shape as any) || 'rounded') as any)
    setYandexMetrikaId(s.yandexMetrikaId || '')
    setGoogleAnalyticsId(s.googleAnalyticsId || '')
    setYandexWebmasterVerification(s.yandexWebmasterVerification || '')
    setGoogleSiteVerification(s.googleSiteVerification || '')
    setSeoPrompt(String(s.seoPrompt || ''))

    const ch: any = s.customHtml || {}
    setCustomHeadHtml(String(ch.head || ''))
    setCustomBodyHtml(String(ch.body || ''))
    setCustomDeferScripts(!!ch.deferScripts)

    const ovs = Array.isArray(s.overlays) ? s.overlays : []

    // Optional: auto-create an overlay when opening the modal
    const shouldAutoAdd = String(initialTab || '') === 'overlays' && String(autoAddOverlayType || '').trim()
    if (shouldAutoAdd) {
      const type = String(autoAddOverlayType || '').trim()
      const def = getOverlayDefinition(type)
      if (def) {
        const id = uuidv4()
        const baseData: any = { ...(def.defaults || {}) }
        const next = [
          ...ovs,
          {
            id,
            type: def.type,
            enabled: true,
            data: baseData,
          },
        ]
        setOverlays(next)
        setSelectedOverlayId(id)

        // Notify the UI that an overlay was auto-created (used to auto-select popup link targets)
        try {
          window.dispatchEvent(
            new CustomEvent('nb:overlay-created', {
              detail: {
                requestId: String(autoAddRequestId || '').trim() || undefined,
                id,
                type: def.type,
              },
            })
          )
        } catch {
          // noop
        }
      } else {
        setOverlays(ovs)
        setSelectedOverlayId(String(ovs[0]?.id || ''))
      }
    } else {
      setOverlays(ovs)
      setSelectedOverlayId(String(ovs[0]?.id || ''))
    }

    const pSeo: any = currentPage?.seo || {}
    setPageTitle(pSeo.title || '')
    setPageDescription(pSeo.description || '')
    setPageKeywords(Array.isArray(pSeo.keywords) ? pSeo.keywords.join(', ') : '')
    setPageNoindex(!!pSeo.noindex)
    setPageNofollow(!!pSeo.nofollow)
  }, [isOpen, project, currentPageId, currentPage, autoAddOverlayType, autoAddRequestId])

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  useEffect(() => {
    if (!isOpen) {
      seoAutoSaveReady.current = false
      return
    }
    if (tab !== 'seo') return
    if (!project || !currentPage) return

    if (!seoAutoSaveReady.current) {
      seoAutoSaveReady.current = true
      return
    }

    if (seoAutoSaveTimer.current) window.clearTimeout(seoAutoSaveTimer.current)
    seoAutoSaveTimer.current = window.setTimeout(() => {
      updateProjectSettings({
        siteKeywords: (siteKeywords || '').trim(),
        ogImage: (ogImage || '').trim(),
        noindex: !!globalNoindex,
        nofollow: !!globalNofollow,
        schemaOrg: buildSchemaOrgSettings(),
        seoPrompt: (seoPrompt || '').trim(),
      })

      const parsedKeywords = (pageKeywords || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

      updateCurrentPageSeo({
        title: (pageTitle || '').trim(),
        description: (pageDescription || '').trim(),
        keywords: parsedKeywords,
        noindex: !!pageNoindex,
        nofollow: !!pageNofollow,
      })
    }, 600)

    return () => {
      if (seoAutoSaveTimer.current) window.clearTimeout(seoAutoSaveTimer.current)
    }
  }, [
    isOpen,
    tab,
    project,
    currentPage,
    siteKeywords,
    ogImage,
    globalNoindex,
    globalNofollow,
    schemaOrgType,
    schemaOrgName,
    schemaOrgLogo,
    schemaOrgTelephone,
    schemaOrgEmail,
    schemaOrgSameAs,
    schemaOrgAddressCountry,
    schemaOrgAddressRegion,
    schemaOrgAddressLocality,
    schemaOrgAddressStreet,
    schemaOrgAddressPostalCode,
    pageTitle,
    pageDescription,
    pageKeywords,
    pageNoindex,
    pageNofollow,
    seoPrompt,
    updateProjectSettings,
    updateCurrentPageSeo,
  ])

  if (!isOpen) return null

  const handleSave = () => {
    const parseKeywords = (raw: string) =>
      (raw || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

    const normalizeLetter = (raw: string) => {
      const s = String(raw || '').trim()
      if (!s) return ''
      // keep only first 2 visible chars
      return s.slice(0, 2).toUpperCase()
    }

    updateProjectSettings({
      siteTitle: (siteTitle || '').trim(),
      siteUrl: (siteUrl || '').trim(),
      language: (language || 'ru').trim(),
      exportMode,
      siteDescription: (siteDescription || '').trim(),
      siteKeywords: (siteKeywords || '').trim(),
      ogImage: (ogImage || '').trim(),
      noindex: globalNoindex,
      nofollow: globalNofollow,
      schemaOrg: buildSchemaOrgSettings(),
      yandexMetrikaId: (yandexMetrikaId || '').trim(),
      googleAnalyticsId: (googleAnalyticsId || '').trim(),
      yandexWebmasterVerification: normalizeVerificationCode(yandexWebmasterVerification),
      googleSiteVerification: normalizeVerificationCode(googleSiteVerification),
      seoPrompt: (seoPrompt || '').trim(),

      favicon: {
        enabled: !!faviconEnabled,
        text: normalizeLetter(faviconText) || undefined,
        bgColor: String(faviconBg || '').trim() || undefined,
        textColor: String(faviconFg || '').trim() || undefined,
        shape: faviconShape || 'rounded',
      },

      customHtml: {
        head: String(customHeadHtml || '').trim(),
        body: String(customBodyHtml || '').trim(),
        deferScripts: !!customDeferScripts,
      },

      overlays,
    })

    const parsedKeywords = parseKeywords(pageKeywords || '')

    updateCurrentPageSeo({
      title: (pageTitle || '').trim(),
      description: (pageDescription || '').trim(),
      keywords: parsedKeywords,
      noindex: pageNoindex,
      nofollow: pageNofollow,
    })

    onClose()
  }

  const handleGenerateSeo = async (target: 'site' | 'page' | 'both') => {
    if (!project || !currentPage) return
    if (isSeoGenerating) return

    setIsSeoGenerating(true)
    setSeoGenError(null)
    const customPrompt = (seoPrompt || '').trim()

    const getPageContentText = async (page: any) => {
      let text = ''
      try {
        const html = await renderPageBodyHtml({
          project,
          page,
          viewMode: 'desktop',
          globalHeaderBlock: (project as any)?.settings?.globalHeaderBlock,
          globalFooterBlock: (project as any)?.settings?.globalFooterBlock,
          sitePages: project.pages,
        })
        text = stripHtmlToText(html).slice(0, 4000)
      } catch {
        text = ''
      }

      if (text.length < 80) {
        const blocksText = collectTextFromBlocks(page?.blocks || [])
        const pageMeta = `${page?.title || ''} ${page?.name || ''}`.trim()
        text = `${pageMeta} ${blocksText}`.trim().slice(0, 4000)
      }

      return text
    }

    const homePage = project.pages?.[0] || currentPage
    const pageContentText = await getPageContentText(currentPage)
    const homeContentText = await getPageContentText(homePage)

    let contentText = ''
    if (target === 'site') {
      contentText = homeContentText
    } else if (target === 'page') {
      contentText = pageContentText
    } else {
      contentText = [homeContentText, pageContentText].filter(Boolean).join('\n\n').slice(0, 4000)
    }

    try {
      const result = await aiSeoGenerate({
        target,
        prompt: customPrompt || undefined,
        site: {
          title: siteTitle,
          description: siteDescription,
          keywords: siteKeywords,
          url: siteUrl,
          language,
        },
        page: {
          title: pageTitle,
          description: pageDescription,
          keywords: pageKeywords,
          slug: String(currentPage.slug || ''),
          contentText,
        },
      })

      if (result.site?.title) setSiteTitle(String(result.site.title))
      if (result.site?.description) setSiteDescription(String(result.site.description))
      if (Array.isArray(result.site?.keywords)) setSiteKeywords(result.site?.keywords.filter(Boolean).join(', '))

      if (result.page?.title) setPageTitle(String(result.page.title))
      if (result.page?.description) setPageDescription(String(result.page.description))
      if (Array.isArray(result.page?.keywords)) setPageKeywords(result.page?.keywords.filter(Boolean).join(', '))

      if (customPrompt) {
        const lines: string[] = []
        if (result.site) {
          lines.push('SITE')
          if (result.site.title) lines.push(`Title: ${result.site.title}`)
          if (result.site.description) lines.push(`Description: ${result.site.description}`)
          if (Array.isArray(result.site.keywords)) lines.push(`Keywords: ${result.site.keywords.filter(Boolean).join(', ')}`)
        }
        if (result.page) {
          if (lines.length) lines.push('')
          lines.push('PAGE')
          if (result.page.title) lines.push(`Title: ${result.page.title}`)
          if (result.page.description) lines.push(`Description: ${result.page.description}`)
          if (Array.isArray(result.page.keywords)) lines.push(`Keywords: ${result.page.keywords.filter(Boolean).join(', ')}`)
        }
        setSeoPromptResult(lines.join('\n'))
      }
    } catch (e: any) {
      const msg = String(e?.message || '')
      setSeoGenError(msg || 'Ошибка генерации')
    } finally {
      setIsSeoGenerating(false)
    }
  }

  const addOverlay = (type: string) => {
    const def = getOverlayDefinition(type)
    if (!def) return

    const id = uuidv4()
    const enabled = true

    const baseData: any = { ...(def.defaults || {}) }

    const next = [
      ...overlays,
      {
        id,
        type: def.type,
        enabled,
        data: baseData,
      },
    ]
    setOverlays(next)
    setSelectedOverlayId(id)
  }

  const removeOverlay = (id: string) => {
    const next = overlays.filter((o) => String(o?.id || '') !== String(id || ''))
    setOverlays(next)
    if (String(selectedOverlayId || '') === String(id || '')) {
      setSelectedOverlayId(String(next[0]?.id || ''))
    }
  }

  const patchOverlay = (id: string, patch: any) => {
    setOverlays((prev) =>
      prev.map((o) => {
        if (String(o?.id || '') !== String(id || '')) return o
        return { ...o, ...(patch || {}) }
      })
    )
  }

  const NavItem = ({ id, label, icon }: { id: TabId; label: string; icon: string }) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${
        tab === id ? 'bg-light-gray text-night' : 'text-slate hover:bg-light-gray/60'
      }`}
    >
      <NbIcon icon={icon} className="w-5 h-5" />
      <span>{label}</span>
    </button>
  )

  return (
    <div className="fixed inset-0 z-[100000] flex">
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Modal - Fullscreen */}
      <div className="relative bg-white text-night w-full h-full overflow-hidden flex" onClick={(e) => e.stopPropagation()}>
        {/* Left nav */}
        <aside className="w-64 border-r border-light-gray p-3 bg-white">
          <div className="px-3 py-2">
            <div className="text-sm font-semibold text-night">Настройки сайта</div>
            <div className="text-xs text-slate mt-1">Глобально для проекта</div>
          </div>
          <div className="mt-2 space-y-1">
            <NavItem id="main" label="Основные" icon="fas fa-gear" />
            <NavItem id="seo" label="SEO" icon="fas fa-magnifying-glass" />
            <NavItem id="analytics" label="Аналитика" icon="fas fa-chart-line" />
            <NavItem id="code" label="Код" icon="fas fa-code" />
            <NavItem id="overlays" label="Оверлеи" icon="fas fa-layer-group" />
          </div>
        </aside>

        {/* Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="sticky top-0 bg-white border-b border-light-gray px-6 py-4 flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-night">
                {tab === 'main'
                  ? 'Основные'
                  : tab === 'seo'
                    ? 'SEO'
                    : tab === 'analytics'
                      ? 'Аналитика'
                      : tab === 'code'
                        ? 'Код'
                        : 'Оверлеи'}
              </div>
              {currentPage && tab === 'seo' && (
                <div className="text-xs text-slate mt-1">Текущая страница: {currentPage.name}</div>
              )}
            </div>
            <div className="flex items-center gap-2">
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
              >
                Сохранить
              </button>
            </div>
          </div>

          <div className="p-6 space-y-8">
            {diagnostics.length ? (
              <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="text-sm font-semibold text-amber-900">Подсказки перед публикацией</div>
                <div className="mt-1 text-xs text-amber-900/80">
                  Это не ошибки редактора — просто типичные вещи, которые часто забывают перед экспортом.
                </div>
                <div className="mt-3 space-y-2">
                  {diagnostics.map((d) => (
                    <div key={d.id} className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-amber-900">{d.title}</div>
                        {d.detail ? <div className="text-xs text-amber-800/80">{d.detail}</div> : null}
                      </div>
                      {d.action?.tab ? (
                        <button
                          type="button"
                          className="btn btn-secondary whitespace-nowrap"
                          onClick={() => setTab(d.action!.tab as any)}
                          title="Перейти к настройке"
                        >
                          {d.action?.label || 'Перейти'}
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {tab === 'main' && (
              <section className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate mb-2">Название сайта</label>
                  <input
                    className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                    value={siteTitle}
                    onChange={(e) => setSiteTitle(e.target.value)}
                    placeholder="Nordic Builder"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate mb-2">URL сайта (для canonical/sitemap)</label>
                  <input
                    className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                    value={siteUrl}
                    onChange={(e) => setSiteUrl(e.target.value)}
                    onBlur={() => {
                      const n = normalizeSiteUrl(siteUrl)
                      if (n.isValid && n.normalized !== siteUrl.trim()) setSiteUrl(n.normalized)
                    }}
                    placeholder="https://example.com"
                  />
                  <p className="text-xs mt-1">
                    <span className="text-slate">Укажите базовый адрес сайта. Canonical и sitemap будут построены автоматически. </span>
                    {siteUrlInfo.isValid ? (
                      <span className="text-pine">Ок: {siteUrlInfo.normalized}</span>
                    ) : (
                      <span className="text-amber-700">Проверьте: {siteUrlInfo.error}</span>
                    )}
                  </p>
                  <p className="text-xs text-slate mt-1">
                    Пример: <span className="font-mono">https://example.com</span> (или <span className="font-mono">https://example.com/subdir</span>, если сайт в подпапке). Для страницы со slug <span className="font-mono">catalog</span> canonical будет <span className="font-mono">.../catalog/</span>.
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate mb-2">Язык (lang)</label>
                  <select
                    className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-pine"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    <option value="ru">ru</option>
                    <option value="en">en</option>
                  </select>
                </div>

                <div className="rounded-xl border border-light-gray bg-light-gray/30 p-4">
                  <div className="text-sm font-semibold text-slate">Экспорт</div>
                  <div className="text-xs text-slate mt-1">Как формировать ссылки внутри ZIP</div>

                  <div className="mt-3">
                    <label className="block text-sm font-medium text-slate mb-2">Режим ссылок</label>
                    <select
                      className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-pine"
                      value={exportMode}
                      onChange={(e) => setExportMode((e.target.value === 'pretty' ? 'pretty' : 'portable') as any)}
                    >
                      <option value="portable">Портативный (file:// и подпапки): /slug/index.html</option>
                      <option value="pretty">Красивые папки: /slug/ (нужен серверный index.html)</option>
                    </select>
                    <p className="text-xs text-slate mt-2">
                      Рекомендуется оставить <span className="font-semibold">Портативный</span>: он работает даже при открытии из папок и при размещении сайта в подпапке.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-light-gray bg-white p-4">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <div className="text-sm font-semibold text-slate">Фавикон</div>
                      <div className="text-xs text-slate mt-1">Сгенерируем favicon для экспортируемого сайта (буква + цвета)</div>
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate">
                      <input type="checkbox" checked={faviconEnabled} onChange={(e) => setFaviconEnabled(!!e.target.checked)} />
                      Включить
                    </label>
                  </div>

                  <div className={`mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 ${!faviconEnabled ? 'opacity-60' : ''}`}>
                    <div>
                      <label className="block text-sm font-medium text-slate mb-2">Буква</label>
                      <input
                        className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                        value={faviconText}
                        onChange={(e) => setFaviconText(e.target.value)}
                        placeholder="N"
                        disabled={!faviconEnabled}
                      />
                      <p className="text-xs text-slate mt-1">Обычно первая буква названия. Можно 1–2 символа.</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate mb-2">Цвет фона</label>
                      <div className="flex items-center gap-3">
                        <input type="color" value={faviconBg} onChange={(e) => setFaviconBg(e.target.value)} disabled={!faviconEnabled} />
                        <input
                          className="flex-1 px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                          value={faviconBg}
                          onChange={(e) => setFaviconBg(e.target.value)}
                          disabled={!faviconEnabled}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate mb-2">Цвет буквы</label>
                      <div className="flex items-center gap-3">
                        <input type="color" value={faviconFg} onChange={(e) => setFaviconFg(e.target.value)} disabled={!faviconEnabled} />
                        <input
                          className="flex-1 px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                          value={faviconFg}
                          onChange={(e) => setFaviconFg(e.target.value)}
                          disabled={!faviconEnabled}
                        />
                      </div>
                    </div>
                  </div>

                  <div className={`mt-4 flex items-center gap-6 flex-wrap ${!faviconEnabled ? 'opacity-60' : ''}`}>
                    <div>
                      <label className="block text-sm font-medium text-slate mb-2">Форма</label>
                      <select
                        className="px-3 py-2 border border-light-gray rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-pine"
                        value={faviconShape}
                        onChange={(e) => setFaviconShape((e.target.value as any) || 'rounded')}
                        disabled={!faviconEnabled}
                      >
                        <option value="rounded">Скруглённый квадрат</option>
                        <option value="circle">Круг</option>
                        <option value="square">Квадрат</option>
                      </select>
                    </div>

                    <div>
                      <div className="text-sm font-medium text-slate mb-2">Превью</div>
                      <div
                        className="w-12 h-12 flex items-center justify-center font-extrabold text-lg select-none border border-light-gray"
                        style={{
                          background: faviconBg,
                          color: faviconFg,
                          borderRadius: faviconShape === 'circle' ? '9999px' : faviconShape === 'square' ? '0px' : '10px',
                        }}
                        title="Так будет выглядеть фавикон"
                      >
                        {String(faviconText || 'N').trim().slice(0, 2).toUpperCase()}
                      </div>
                      <div className="text-xs text-slate mt-2">Применяется при экспорте ZIP (в head и в файлах favicon).</div>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate mb-2">Описание сайта (по умолчанию)</label>
                  <textarea
                    className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                    rows={3}
                    value={siteDescription}
                    onChange={(e) => setSiteDescription(e.target.value)}
                    placeholder="Короткое описание для поисковиков"
                  />
                  <p className="text-xs text-slate mt-1">Используется, если у страницы не задано своё описание.</p>
                </div>
              </section>
            )}

            {tab === 'overlays' && (
              <section className="space-y-4">
                <div className="rounded-xl border border-light-gray bg-light-gray/30 p-4">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <div className="text-sm font-semibold text-slate">Оверлеи</div>
                      <div className="text-xs text-slate mt-1">Глобальные элементы поверх всех страниц (работают в экспорте)</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {overlayDefs.map((d) => (
                        <button
                          key={d.type}
                          type="button"
                          onClick={() => addOverlay(d.type)}
                          className="px-3 py-2 rounded-lg bg-white border border-light-gray text-night hover:border-pine/40 hover:bg-light-gray/40 transition text-sm"
                        >
                          <span className="font-semibold">+</span> {d.title}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* List */}
                  <div className="rounded-xl border border-light-gray bg-white p-3">
                    <div className="text-xs text-slate mb-2">Список</div>
                    {overlays.length === 0 ? (
                      <div className="text-sm text-slate">Оверлеев пока нет. Добавьте сверху.</div>
                    ) : (
                      <div className="space-y-2">
                        {overlays.map((o) => {
                          const def = getOverlayDefinition(String(o?.type || ''))
                          const isSelected = String(o?.id || '') === String(selectedOverlayId || '')
                          return (
                            <button
                              key={String(o?.id || '')}
                              type="button"
                              onClick={() => setSelectedOverlayId(String(o?.id || ''))}
                              className={`w-full text-left rounded-lg border px-3 py-2 transition ${
                                isSelected ? 'border-pine bg-pine/5' : 'border-light-gray hover:bg-light-gray/40'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="text-sm font-semibold text-night">
                                  {def?.title || o?.type || 'Overlay'}
                                </div>
                              </div>
                              <div className="mt-2 flex items-center justify-between">
                                <label className="flex items-center gap-2 text-xs text-slate">
                                  <input
                                    type="checkbox"
                                    checked={!!o?.enabled}
                                    onChange={(e) => {
                                      const v = !!e.target.checked
                                      patchOverlay(String(o?.id || ''), { enabled: v })
                                    }}
                                  />
                                  Включен
                                </label>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    removeOverlay(String(o?.id || ''))
                                  }}
                                  className="text-xs text-rose-700 hover:text-rose-800"
                                >
                                  Удалить
                                </button>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* Editor */}
                  <div className="lg:col-span-2 rounded-xl border border-light-gray bg-white p-3">
                    {!selectedOverlay || !selectedOverlayDef ? (
                      <div className="text-sm text-slate">Выберите оверлей слева, чтобы настроить.</div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-semibold text-night">{selectedOverlayDef.title}</div>
                            <div className="text-xs text-slate mt-1">ID: {String(selectedOverlay.id)}</div>
                          </div>
                        </div>

                        {(() => {
                          const OverlayEditor: any = selectedOverlayDef.Editor as any
                          return <OverlayEditor data={selectedOverlay.data || {}} project={project} />
                        })()}

                        <SchemaBasedSettings
                          title="Настройки оверлея"
                          schema={selectedOverlayDef.schema}
                          data={selectedOverlay.data || {}}
                          onChange={(nextData) => patchOverlay(String(selectedOverlay.id), { data: nextData })}
                        />

                        {selectedOverlayDef.type === 'popup-lead-form' ? (
                          <div className="rounded-xl border border-light-gray bg-snow p-4">
                            <div className="text-sm font-semibold text-night">Telegram (получатели)</div>
                            <div className="text-xs text-slate mt-1">
                              Получатели подключаются в меню «Формы» (по <span className="font-mono">formKey</span>). Здесь оверлей только использует выбранную форму.
                            </div>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {tab === 'seo' && (
              <>
                <section className="rounded-2xl border border-light-gray bg-gradient-to-br from-white to-light-gray/30 p-4">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <div className="text-sm font-semibold text-night">AI генерация SEO</div>
                      <div className="text-xs text-slate mt-1">
                        Генерируются только SEO‑поля (Title/Description/Keywords) для сайта или выбранной страницы. Контент блоков не меняется.
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleGenerateSeo('site')}
                        disabled={isSeoGenerating}
                        className="px-3 py-2 rounded-lg border border-light-gray bg-white text-slate hover:text-night hover:border-pine/40 hover:bg-pine/5 transition disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        Только сайт
                      </button>
                      <button
                        type="button"
                        onClick={() => handleGenerateSeo('page')}
                        disabled={isSeoGenerating}
                        className="px-3 py-2 rounded-lg border border-light-gray bg-white text-slate hover:text-night hover:border-pine/40 hover:bg-pine/5 transition disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        Только страница
                      </button>
                      <button
                        type="button"
                        onClick={() => handleGenerateSeo('both')}
                        disabled={isSeoGenerating}
                        className="px-4 py-2 rounded-lg bg-pine text-white shadow-sm hover:bg-pine/90 hover:shadow transition disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isSeoGenerating ? 'Генерирую…' : 'Сгенерировать всё'}
                      </button>
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-slate mb-2">Промпт для AI (необязательно)</label>
                    <textarea
                      className="w-full min-h-[90px] px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                      value={seoPrompt}
                      onChange={(e) => {
                        setSeoPrompt(e.target.value)
                        if (seoPromptResult) setSeoPromptResult('')
                      }}
                      placeholder="Например: Сайт о строительстве деревянных домов в скандинавском стиле. Сконцентрируйся на услугах проектирования и строительства под ключ."
                    />
                    <div className="text-xs text-slate mt-2">
                      Если промпт заполнен — он будет использован как дополнительная инструкция при генерации.
                    </div>
                  </div>
                  {seoGenError ? (
                    <div className="mt-3 text-xs text-red-600">Ошибка: {seoGenError}</div>
                  ) : null}
                  {seoPromptResult ? (
                    <div className="mt-3">
                      <label className="block text-xs font-semibold text-slate mb-2">Результат (можно копировать)</label>
                      <textarea
                        readOnly
                        className="w-full min-h-[120px] px-3 py-2 border border-light-gray rounded-lg bg-white text-slate"
                        value={seoPromptResult}
                      />
                    </div>
                  ) : null}
                </section>

                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate">SEO сайта (по умолчанию)</h3>
                  <div>
                    <label className="block text-sm font-medium text-slate mb-2">Ключевые слова (keywords)</label>
                    <input
                      className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                      value={siteKeywords}
                      onChange={(e) => setSiteKeywords(e.target.value)}
                      placeholder="например: мебель, скандинавский стиль, каталог"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate mb-2">OpenGraph изображение (og:image)</label>
                    <div className="flex items-start gap-3 flex-wrap">
                      <div className="w-40 aspect-video bg-light-gray rounded-lg overflow-hidden border border-light-gray">
                        {ogPreviewSrc ? (
                          <img
                            src={ogPreviewSrc}
                            alt="OG изображение"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const img = e.target as HTMLImageElement
                              img.src = 'https://via.placeholder.com/800x450?text=Image+Error'
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-slate">Не задано</div>
                        )}
                      </div>

                      <div className="flex-1 min-w-[260px] space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => openImagePicker(String(ogImage || ''), (url) => setOgImage(url))}
                            className="px-3 py-2 rounded-lg bg-white border border-light-gray text-slate hover:text-night hover:bg-light-gray/40 transition"
                          >
                            Выбрать / загрузить
                          </button>
                          <button
                            type="button"
                            onClick={() => setOgImage('')}
                            disabled={!String(ogImage || '').trim()}
                            className="px-3 py-2 rounded-lg bg-white border border-light-gray text-slate hover:text-night hover:bg-light-gray/40 transition disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Очистить
                          </button>
                        </div>

                        <input
                          className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                          value={ogImage}
                          onChange={(e) => setOgImage(e.target.value)}
                          placeholder="nb-asset://... или https://.../og.jpg"
                        />
                        <p className="text-xs text-slate">
                          Рекомендуется 1200×630 (≈1.91:1). Можно загрузить в медиатеку (nb-asset://...) или указать прямой URL.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <label className="text-sm text-slate">Глобально: Noindex</label>
                      <div className="text-xs text-slate/80 mt-1">
                        Запрещает индексировать <span className="font-semibold">все</span> страницы сайта. Для одной страницы используйте настройку «Эта страница: Noindex» ниже.
                      </div>
                    </div>
                    <input type="checkbox" className="w-5 h-5 mt-0.5" checked={globalNoindex} onChange={(e) => setGlobalNoindex(e.target.checked)} />
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <label className="text-sm text-slate">Глобально: Nofollow</label>
                      <div className="text-xs text-slate/80 mt-1">
                        Запрещает поисковым роботам переходить по ссылкам на всех страницах сайта.
                      </div>
                    </div>
                    <input type="checkbox" className="w-5 h-5 mt-0.5" checked={globalNofollow} onChange={(e) => setGlobalNofollow(e.target.checked)} />
                  </div>
                </section>

                <div className="border-t border-light-gray" />

                <section className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate">Микроразметка (schema.org): организация</h3>
                    <div className="text-xs text-slate mt-1">
                      Эти данные добавляются в JSON‑LD при экспорте ZIP (если задан <span className="font-mono">URL сайта</span> в «Основные»).
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate mb-2">Тип</label>
                      <select
                        className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-pine"
                        value={schemaOrgType}
                        onChange={(e) => setSchemaOrgType(e.target.value === 'LocalBusiness' ? 'LocalBusiness' : 'Organization')}
                      >
                        <option value="Organization">Organization</option>
                        <option value="LocalBusiness">LocalBusiness</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate mb-2">Название</label>
                      <input
                        className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                        value={schemaOrgName}
                        onChange={(e) => setSchemaOrgName(e.target.value)}
                        placeholder={siteTitle || project?.projectName || 'Название организации'}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate mb-2">Логотип (logo)</label>
                    <div className="flex items-start gap-3 flex-wrap">
                      <div className="w-40 aspect-video bg-light-gray rounded-lg overflow-hidden border border-light-gray">
                        {orgLogoPreviewSrc ? (
                          <img
                            src={orgLogoPreviewSrc}
                            alt="Logo"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const img = e.target as HTMLImageElement
                              img.src = 'https://via.placeholder.com/800x450?text=Image+Error'
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-slate">Не задано</div>
                        )}
                      </div>

                      <div className="flex-1 min-w-[260px] space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => openImagePicker(String(schemaOrgLogo || ''), (url) => setSchemaOrgLogo(url))}
                            className="px-3 py-2 rounded-lg bg-white border border-light-gray text-slate hover:text-night hover:bg-light-gray/40 transition"
                          >
                            Выбрать / загрузить
                          </button>
                          <button
                            type="button"
                            onClick={() => setSchemaOrgLogo('')}
                            disabled={!String(schemaOrgLogo || '').trim()}
                            className="px-3 py-2 rounded-lg bg-white border border-light-gray text-slate hover:text-night hover:bg-light-gray/40 transition disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Очистить
                          </button>
                        </div>

                        <input
                          className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                          value={schemaOrgLogo}
                          onChange={(e) => setSchemaOrgLogo(e.target.value)}
                          placeholder="nb-asset://... или https://.../logo.png"
                        />
                        <p className="text-xs text-slate">
                          Можно загрузить в медиатеку (nb-asset://...). В ZIP‑экспорте ссылка будет преобразована в файл.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate mb-2">Телефон</label>
                      <input
                        className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                        value={schemaOrgTelephone}
                        onChange={(e) => setSchemaOrgTelephone(e.target.value)}
                        placeholder="+7 999 123-45-67"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate mb-2">Email</label>
                      <input
                        className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                        value={schemaOrgEmail}
                        onChange={(e) => setSchemaOrgEmail(e.target.value)}
                        placeholder="hello@example.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate mb-2">Ссылки (sameAs, через запятую)</label>
                    <input
                      className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                      value={schemaOrgSameAs}
                      onChange={(e) => setSchemaOrgSameAs(e.target.value)}
                      placeholder="https://t.me/..., https://vk.com/..., https://instagram.com/..."
                    />
                  </div>

                  <div className="rounded-xl border border-light-gray bg-white p-4">
                    <div className="text-sm font-semibold text-slate">Адрес (PostalAddress)</div>
                    <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate mb-2">Страна</label>
                        <input
                          className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                          value={schemaOrgAddressCountry}
                          onChange={(e) => setSchemaOrgAddressCountry(e.target.value)}
                          placeholder="Россия"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate mb-2">Регион</label>
                        <input
                          className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                          value={schemaOrgAddressRegion}
                          onChange={(e) => setSchemaOrgAddressRegion(e.target.value)}
                          placeholder="Московская область"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate mb-2">Город</label>
                        <input
                          className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                          value={schemaOrgAddressLocality}
                          onChange={(e) => setSchemaOrgAddressLocality(e.target.value)}
                          placeholder="Москва"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate mb-2">Индекс</label>
                        <input
                          className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                          value={schemaOrgAddressPostalCode}
                          onChange={(e) => setSchemaOrgAddressPostalCode(e.target.value)}
                          placeholder="123456"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-slate mb-2">Улица, дом</label>
                        <input
                          className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                          value={schemaOrgAddressStreet}
                          onChange={(e) => setSchemaOrgAddressStreet(e.target.value)}
                          placeholder="ул. Примерная, д. 1"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                <div className="border-t border-light-gray" />

                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate">SEO текущей страницы</h3>
                  <div>
                    <label className="block text-sm font-medium text-slate mb-2">Title</label>
                    <input
                      className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                      value={pageTitle}
                      onChange={(e) => setPageTitle(e.target.value)}
                      placeholder="Заголовок страницы для поисковиков"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate mb-2">Description</label>
                    <textarea
                      className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                      rows={4}
                      value={pageDescription}
                      onChange={(e) => setPageDescription(e.target.value)}
                      placeholder="Описание страницы"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate mb-2">Keywords (через запятую)</label>
                    <input
                      className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                      value={pageKeywords}
                      onChange={(e) => setPageKeywords(e.target.value)}
                      placeholder="keyword1, keyword2, ..."
                    />
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <label className="text-sm text-slate">Эта страница: Noindex</label>
                      <div className="text-xs text-slate/80 mt-1">
                        Запрещает индексировать только эту страницу (остальные страницы сайта остаются доступными для поиска).
                      </div>
                    </div>
                    <input type="checkbox" className="w-5 h-5 mt-0.5" checked={pageNoindex} onChange={(e) => setPageNoindex(e.target.checked)} />
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <label className="text-sm text-slate">Эта страница: Nofollow</label>
                      <div className="text-xs text-slate/80 mt-1">
                        Не передаёт вес ссылкам на этой странице. Полезно для служебных или тестовых страниц.
                      </div>
                    </div>
                    <input type="checkbox" className="w-5 h-5 mt-0.5" checked={pageNofollow} onChange={(e) => setPageNofollow(e.target.checked)} />
                  </div>
                </section>
              </>
            )}

            {tab === 'analytics' && (
              <>
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate">Аналитика</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate mb-2">Яндекс.Метрика ID</label>
                      <input
                        className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                        value={yandexMetrikaId}
                        onChange={(e) => setYandexMetrikaId(e.target.value)}
                        placeholder="например: 12345678"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate mb-2">Google Analytics ID (GA4)</label>
                      <input
                        className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                        value={googleAnalyticsId}
                        onChange={(e) => setGoogleAnalyticsId(e.target.value)}
                        placeholder="например: G-XXXXXXXXXX"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-slate">Сейчас сохраняем настройки в проект. Подключение в экспорт/публикацию — следующим шагом.</p>
                </section>

                <div className="border-t border-light-gray" />

                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate">Вебмастеры (верификация)</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate mb-2">Yandex Webmaster</label>
                      <input
                        className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                        value={yandexWebmasterVerification}
                        onChange={(e) => setYandexWebmasterVerification(e.target.value)}
                        placeholder="код из meta yandex-verification"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate mb-2">Google Search Console</label>
                      <input
                        className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                        value={googleSiteVerification}
                        onChange={(e) => setGoogleSiteVerification(e.target.value)}
                        placeholder="код из meta google-site-verification"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-slate">Эти коды уже применяются в head в режиме превью.</p>
                </section>
              </>
            )}

            {tab === 'code' && (
              <>
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate">Глобальные вставки кода</h3>
                  <div className="text-xs text-slate">
                    Это HTML/JS, который добавится на <span className="font-semibold">все</span> страницы при экспорте (и будет сохранён в импорте).
                  </div>

                  <label className="flex items-start gap-3 text-xs text-slate select-none">
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={customDeferScripts}
                      onChange={(e) => setCustomDeferScripts(e.target.checked)}
                    />
                    <span>
                      Отложить выполнение <span className="font-semibold">скриптов</span> из этих вставок (после загрузки страницы + idle). Это помогает speed‑чекерам,
                      но некоторые виджеты могут требовать ранней загрузки. Для точечного исключения добавьте атрибут{' '}
                      <span className="font-mono">data-nb-no-defer</span> на нужный <span className="font-mono">&lt;script&gt;</span>.
                    </span>
                  </label>

                  <div>
                    <label className="block text-sm font-medium text-slate mb-2">HTML в &lt;head&gt; (все страницы)</label>
                    <textarea
                      className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine font-mono text-xs"
                      rows={10}
                      value={customHeadHtml}
                      onChange={(e) => setCustomHeadHtml(e.target.value)}
                      placeholder={'<!-- например: дополнительные meta / пиксели / виджеты -->'}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate mb-2">HTML перед &lt;/body&gt; (все страницы)</label>
                    <textarea
                      className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine font-mono text-xs"
                      rows={10}
                      value={customBodyHtml}
                      onChange={(e) => setCustomBodyHtml(e.target.value)}
                      placeholder={'<!-- например: чат / формы / трекеры -->'}
                    />
                  </div>

                  <div className="text-xs text-amber-700">
                    Важно: вставляемый код должен быть безопасным. В статическом экспорте он попадёт в итоговые HTML файлы.
                  </div>
                </section>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
