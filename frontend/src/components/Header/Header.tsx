import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEditorStore } from '@store/editorStore'
import NbIcon from '@components/UI/NbIcon'

const GlobalDesignModal = lazy(() => import('@components/GlobalDesignModal/GlobalDesignModal'))
const FavoritesModal = lazy(() => import('@components/FavoritesModal/FavoritesModal'))
const SiteSettingsModal = lazy(() => import('@components/SiteSettingsModal/SiteSettingsModal'))
const PagesModal = lazy(() => import('@components/PagesModal/PagesModal'))
const FormsModal = lazy(() => import('@components/FormsModal/FormsModal'))
const ExportSiteWizard = lazy(() => import('@components/ExportSiteWizard/ExportSiteWizard'))
const EditorTourModal = lazy(() => import('@components/EditorTour/EditorTourModal'))
const ProjectHistoryModal = lazy(() => import('@components/ProjectHistoryModal/ProjectHistoryModal'))
const InstantTemplatePublishModal = lazy(() => import('@components/InstantCms/InstantTemplatePublishModal'))

interface HeaderProps {
  isPropertiesOpen?: boolean
  onToggleProperties?: () => void
}

const TOUR_SEEN_KEY = 'nb-editor:tour:seen'

export default function Header({ isPropertiesOpen, onToggleProperties }: HeaderProps) {
  const navigate = useNavigate()
  const { 
    project, 
    importProjectFile,
    undo, 
    redo, 
    canUndo, 
    canRedo, 
    setViewMode,
    currentPageId,
    setCurrentPage,
  } = useEditorStore()
  const [isGlobalDesignOpen, setIsGlobalDesignOpen] = useState(false)
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false)
  const [isSiteSettingsOpen, setIsSiteSettingsOpen] = useState(false)
  const [siteSettingsInitialTab, setSiteSettingsInitialTab] = useState<'main' | 'seo' | 'analytics' | 'overlays' | undefined>(undefined)
  const [siteSettingsAutoAddOverlayType, setSiteSettingsAutoAddOverlayType] = useState<string | undefined>(undefined)
  const [siteSettingsAutoAddRequestId, setSiteSettingsAutoAddRequestId] = useState<string | undefined>(undefined)
  const [isPagesOpen, setIsPagesOpen] = useState(false)
  const [isFormsOpen, setIsFormsOpen] = useState(false)
  const [isSiteZipWizardOpen, setIsSiteZipWizardOpen] = useState(false)
  const [isInstantTemplatePublishOpen, setIsInstantTemplatePublishOpen] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isTourOpen, setIsTourOpen] = useState(false)
  const [tourStep, setTourStep] = useState(0)
  const viewMode = project?.viewMode || 'desktop'
  const favoritesCount = project?.favoriteBlocks?.length || 0
  const importInputRef = useRef<HTMLInputElement>(null)

  const handleImportClick = () => {
    importInputRef.current?.click()
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    // allow re-selecting same file
    e.target.value = ''
    if (!file) return

    const confirmText = project
      ? 'Импорт заменит текущий проект и локальные медиа в редакторе. Продолжить?'
      : 'Импортировать проект?'
    if (!confirm(confirmText)) return

    await importProjectFile(file)
  }

  // Клавиатурные сокращения
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === 'z') {
        e.preventDefault()
        undo()
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z') {
        e.preventDefault()
        redo()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [undo, redo])

  // Allow other UI parts to open Site Settings via a global event
  useEffect(() => {
    const onOpen = (e: Event) => {
      const ce = e as CustomEvent
      const d: any = ce?.detail || {}
      const tab = String(d.tab || '').trim() as any
      const autoAdd = String(d.autoAddOverlayType || '').trim()
      const requestId = String(d.requestId || '').trim()
      if (tab === 'main' || tab === 'seo' || tab === 'analytics' || tab === 'overlays') {
        setSiteSettingsInitialTab(tab)
      } else {
        setSiteSettingsInitialTab(undefined)
      }
      setSiteSettingsAutoAddOverlayType(autoAdd || undefined)
      setSiteSettingsAutoAddRequestId(requestId || undefined)
      setIsSiteSettingsOpen(true)
    }
    window.addEventListener('nb:open-site-settings', onOpen as any)
    return () => window.removeEventListener('nb:open-site-settings', onOpen as any)
  }, [])

  useEffect(() => {
    // One-time auto-tour for newcomers
    try {
      const seen = localStorage.getItem(TOUR_SEEN_KEY)
      if (seen === '1') return
      const isSmall = window.matchMedia?.('(max-width: 768px)')?.matches ?? window.innerWidth <= 768
      if (!isSmall) return
      const t = window.setTimeout(() => {
        setIsTourOpen(true)
        setTourStep(0)
      }, 600)
      return () => window.clearTimeout(t)
    } catch {
      // ignore
    }
  }, [])

  const closeTour = () => {
    setIsTourOpen(false)
    try {
      localStorage.setItem(TOUR_SEEN_KEY, '1')
    } catch {
      // ignore
    }
  }

  const finishTour = () => {
    closeTour()
  }

  const openTour = () => {
    setTourStep(0)
    setIsTourOpen(true)
  }

  return (
    <header className="bg-night text-white px-3 sm:px-6 py-3 flex items-center justify-between shadow-nordic-lg">
      {/* Left: logo + mobile hamburger */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((v) => !v)}
          className="md:hidden w-10 h-10 rounded-lg bg-white/10 hover:bg-white/15 transition flex items-center justify-center"
          aria-label={isMobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
          title={isMobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
        >
          <NbIcon icon={isMobileMenuOpen ? 'fa-times' : 'fa-bars'} className="w-5 h-5" />
        </button>

        <a href="/" className="flex items-center gap-2 hover:opacity-80 transition min-w-0">
          <div className="w-8 h-8 bg-pine rounded flex items-center justify-center font-bold shrink-0">N</div>
          <div className="min-w-0">
            <div className="font-heading font-bold text-lg leading-tight truncate">Nordic Builder</div>
            <div className="text-[11px] text-mist leading-tight">Редактор</div>
          </div>
        </a>

        {project?.pages?.length ? (
          <div className="hidden lg:flex items-center gap-2 ml-4">
            <span className="text-xs text-mist">Страница:</span>
            <select
              className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-pine"
              value={currentPageId || project.pages[0]?.id}
              onChange={(e) => setCurrentPage(e.target.value)}
              title="Переключить страницу (холст)"
            >
              {project.pages.map((p) => (
                <option key={p.id} value={p.id} className="text-night">
                  {p.name || 'Без названия'}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {/* Превью устройств */}
      <div className="hidden md:flex items-center gap-2 bg-white/10 rounded-lg p-1">
        <button 
          onClick={() => setViewMode('desktop')}
          className={`px-3 py-1 rounded text-sm font-medium transition ${
            viewMode === 'desktop' 
              ? 'bg-white text-night' 
              : 'text-white hover:bg-white/10'
          }`}
        >
          <NbIcon icon="fa-desktop" className="w-4 h-4 mr-2 inline-block" />
          Desktop
        </button>
        <button 
          onClick={() => setViewMode('mobile')}
          className={`px-3 py-1 rounded text-sm font-medium transition ${
            viewMode === 'mobile' 
              ? 'bg-white text-night' 
              : 'text-white hover:bg-white/10'
          }`}
        >
          <NbIcon icon="fa-mobile-screen" className="w-4 h-4 mr-2 inline-block" />
          Mobile
        </button>
      </div>

      {/* Действия */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Mobile quick actions */}
        {onToggleProperties ? (
          <button
            type="button"
            onClick={onToggleProperties}
            className="md:hidden w-10 h-10 rounded-lg bg-white/10 hover:bg-white/15 transition flex items-center justify-center"
            title={isPropertiesOpen ? 'Скрыть настройки' : 'Показать настройки'}
            aria-label={isPropertiesOpen ? 'Скрыть настройки' : 'Показать настройки'}
          >
            <NbIcon icon="fa-sliders-h" className="w-5 h-5" />
          </button>
        ) : null}

        <button
          type="button"
          onClick={openTour}
          className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/15 transition flex items-center justify-center"
          title="Тур по редактору"
          aria-label="Тур по редактору"
        >
          <NbIcon icon="fa-question-circle" className="w-5 h-5" />
        </button>

        <button 
          onClick={() => {
            if (confirm('⚠️ ВНИМАНИЕ! Это удалит весь проект и создаст новый.\n\nПродолжить?')) {
              localStorage.clear()
              window.location.reload()
            }
          }}
          className="text-red-400 hover:text-red-300 transition" 
          title="Сбросить проект (УДАЛИТ ВСЁ)"
        >
          <NbIcon icon="fa-trash-restore" className="w-5 h-5" />
        </button>
        
        <div className="hidden md:block w-px h-6 bg-white/20"></div>

        {/* Desktop actions */}
        <div className="hidden md:flex items-center gap-3">
          <button
            onClick={() => setIsPagesOpen(true)}
            className="text-white hover:text-pine transition"
            title="Страницы"
          >
            <NbIcon icon="fa-file-lines" className="w-5 h-5" />
          </button>

            <button
              onClick={() => navigate('/__seo-audit')}
              className="text-white hover:text-pine transition"
              title="SEO аудит (все страницы)"
            >
              <NbIcon icon="fa-chart-line" className="w-5 h-5" />
            </button>

          <button
            onClick={() => setIsFormsOpen(true)}
            className="text-white hover:text-pine transition"
            title="Формы"
          >
            <NbIcon icon="fa-clipboard-list" className="w-5 h-5" />
          </button>

          <button
            onClick={() => setIsSiteSettingsOpen(true)}
            className="text-white hover:text-pine transition"
            title="Настройки сайта (SEO/аналитика)"
          >
            <NbIcon icon="fa-gear" className="w-5 h-5" />
          </button>
          
          <button 
            onClick={() => setIsGlobalDesignOpen(true)}
            className="text-white hover:text-pine transition" 
            title="Глобальные настройки дизайна"
          >
            <NbIcon icon="fa-palette" className="w-5 h-5" />
          </button>
          
          <button 
            onClick={() => setIsFavoritesOpen(true)}
            className="text-white hover:text-pine transition relative" 
            title="Избранные блоки"
          >
            <NbIcon icon="fa-star" className="w-5 h-5" />
            {favoritesCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-pine text-white text-xs w-4 h-4 rounded-full flex items-center justify-center">
                {favoritesCount}
              </span>
            )}
          </button>
        </div>
        
        <button 
          onClick={undo}
          disabled={!canUndo()}
          className={`hidden md:inline-flex transition text-lg ${
            canUndo() 
              ? 'text-white hover:text-pine' 
              : 'text-white/30 cursor-not-allowed'
          }`}
          title="Отменить (Ctrl+Z)"
        >
          <NbIcon icon="fa-undo" className="w-5 h-5" />
        </button>
        <button 
          onClick={redo}
          disabled={!canRedo()}
          className={`hidden md:inline-flex transition text-lg ${
            canRedo() 
              ? 'text-white hover:text-pine' 
              : 'text-white/30 cursor-not-allowed'
          }`}
          title="Повторить (Ctrl+Shift+Z)"
        >
          <NbIcon icon="fa-redo" className="w-5 h-5" />
        </button>
        
        <div className="hidden md:block w-px h-6 bg-white/20"></div>
        
        <div className="hidden md:flex gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept=".nordic,.zip,.nordic.zip,.json,application/zip,application/json"
            className="hidden"
            onChange={(e) => {
              void handleImportFile(e)
            }}
          />

          <button
            onClick={handleImportClick}
            className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white rounded-lg font-medium transition flex items-center gap-2"
            title="Импорт проекта (.nordic / .nordic.zip / nordic-template.json / site.json из экспортного ZIP)"
          >
            <NbIcon icon="fa-upload" className="w-4 h-4" />
            Импорт
          </button>

          <button
            onClick={() => setIsHistoryOpen(true)}
            disabled={!project}
            className={`px-4 py-2 bg-white/10 hover:bg-white/15 text-white rounded-lg font-medium transition flex items-center gap-2 ${
              !project ? 'opacity-60 cursor-not-allowed' : ''
            }`}
            title="История / точки восстановления"
          >
            <NbIcon icon="fa-clock-rotate-left" className="w-4 h-4" />
            История
          </button>

          <button
            onClick={() => setIsInstantTemplatePublishOpen(true)}
            disabled={!project}
            className={`px-4 py-2 bg-white/10 hover:bg-white/15 text-white rounded-lg font-medium transition flex items-center gap-2 ${
              !project ? 'opacity-60 cursor-not-allowed' : ''
            }`}
            title="Import from InstantCMS schema или publish current page back to native InstantCMS template schema"
          >
            <NbIcon icon="fa-sitemap" className="w-4 h-4" />
            InstantCMS
          </button>

          <button
            onClick={() => setIsSiteZipWizardOpen(true)}
            disabled={!project}
            className={`px-4 py-2 bg-pine hover:bg-pine/90 text-white rounded-lg font-medium transition flex items-center gap-2 ${
              !project ? 'opacity-60 cursor-not-allowed' : ''
            }`}
            title="Экспорт готового сайта (ZIP)"
          >
            <NbIcon icon="fa-download" className="w-4 h-4" />
            Экспорт
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen ? (
        <div className="md:hidden fixed inset-0 z-[110000]">
          <div
            className="absolute inset-0 bg-night/40"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setIsMobileMenuOpen(false)
            }}
          />

          <div className="absolute left-0 right-0 top-[56px] px-3">
            <div className="bg-white text-night rounded-2xl shadow-nordic-lg border border-light-gray overflow-hidden">
              <div className="px-4 py-3 border-b border-light-gray flex items-center justify-between">
                <div className="text-sm font-semibold">Меню редактора</div>
                <button
                  type="button"
                  className="btn btn-secondary px-4 py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Закрыть
                </button>
              </div>

              <div className="px-4 py-4 grid gap-3">
                <button
                  type="button"
                  className="btn btn-secondary justify-between"
                  onClick={() => {
                    setIsPagesOpen(true)
                    setIsMobileMenuOpen(false)
                  }}
                >
                  <span>Страницы</span>
                  <NbIcon icon="fa-file-lines" className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  className="btn btn-secondary justify-between"
                  onClick={() => {
                    setIsFormsOpen(true)
                    setIsMobileMenuOpen(false)
                  }}
                >
                  <span>Формы</span>
                  <NbIcon icon="fa-clipboard-list" className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  className="btn btn-secondary justify-between"
                  onClick={() => {
                    navigate('/__seo-audit')
                    setIsMobileMenuOpen(false)
                  }}
                >
                  <span>SEO аудит</span>
                  <NbIcon icon="fa-chart-line" className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  className="btn btn-secondary justify-between"
                  onClick={() => {
                    setIsSiteSettingsOpen(true)
                    setIsMobileMenuOpen(false)
                  }}
                >
                  <span>Настройки сайта</span>
                  <NbIcon icon="fa-gear" className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  className="btn btn-secondary justify-between"
                  onClick={() => {
                    setIsGlobalDesignOpen(true)
                    setIsMobileMenuOpen(false)
                  }}
                >
                  <span>Дизайн</span>
                  <NbIcon icon="fa-palette" className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  className="btn btn-secondary justify-between"
                  onClick={() => {
                    setIsFavoritesOpen(true)
                    setIsMobileMenuOpen(false)
                  }}
                >
                  <span>Избранные блоки</span>
                  <span className="inline-flex items-center gap-2">
                    {favoritesCount ? (
                      <span className="px-2 py-0.5 text-xs rounded-full bg-pine text-white">{favoritesCount}</span>
                    ) : null}
                    <NbIcon icon="fa-star" className="w-4 h-4" />
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary justify-between"
                    onClick={() => {
                      setIsHistoryOpen(true)
                      setIsMobileMenuOpen(false)
                    }}
                    disabled={!project}
                    title="История / точки восстановления"
                  >
                    <span>История</span>
                    <NbIcon icon="fa-clock-rotate-left" className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setViewMode('desktop')
                      setIsMobileMenuOpen(false)
                    }}
                  >
                    Desktop
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setViewMode('mobile')
                      setIsMobileMenuOpen(false)
                    }}
                  >
                    Mobile
                  </button>
                </div>

                <div className="pt-2 border-t border-light-gray flex gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary flex-1"
                    onClick={handleImportClick}
                  >
                    Импорт
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary flex-1"
                    onClick={() => {
                      setIsInstantTemplatePublishOpen(true)
                      setIsMobileMenuOpen(false)
                    }}
                  >
                    InstantCMS
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary flex-1"
                    onClick={() => {
                      setIsSiteZipWizardOpen(true)
                      setIsMobileMenuOpen(false)
                    }}
                  >
                    Экспорт
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Модальные окна */}
      <Suspense fallback={null}>
        {isGlobalDesignOpen ? (
          <GlobalDesignModal
            isOpen={isGlobalDesignOpen}
            onClose={() => setIsGlobalDesignOpen(false)}
          />
        ) : null}

        {isSiteZipWizardOpen ? (
          <ExportSiteWizard
            isOpen={isSiteZipWizardOpen}
            onClose={() => setIsSiteZipWizardOpen(false)}
            onOpenSiteSettings={() => {
              setIsSiteZipWizardOpen(false)
              setIsSiteSettingsOpen(true)
            }}
          />
        ) : null}

        {isInstantTemplatePublishOpen ? (
          <InstantTemplatePublishModal
            isOpen={isInstantTemplatePublishOpen}
            onClose={() => setIsInstantTemplatePublishOpen(false)}
          />
        ) : null}

        {isFavoritesOpen ? (
          <FavoritesModal
            isOpen={isFavoritesOpen}
            onClose={() => setIsFavoritesOpen(false)}
          />
        ) : null}

        {isPagesOpen ? (
          <PagesModal
            isOpen={isPagesOpen}
            onClose={() => setIsPagesOpen(false)}
          />
        ) : null}

        {isFormsOpen ? (
          <FormsModal
            isOpen={isFormsOpen}
            onClose={() => setIsFormsOpen(false)}
          />
        ) : null}

        {isSiteSettingsOpen ? (
          <SiteSettingsModal
            isOpen={isSiteSettingsOpen}
            onClose={() => {
              setIsSiteSettingsOpen(false)
              setSiteSettingsInitialTab(undefined)
              setSiteSettingsAutoAddOverlayType(undefined)
              setSiteSettingsAutoAddRequestId(undefined)
            }}
            initialTab={siteSettingsInitialTab}
            autoAddOverlayType={siteSettingsAutoAddOverlayType}
            autoAddRequestId={siteSettingsAutoAddRequestId}
          />
        ) : null}

        {isHistoryOpen ? (
          <ProjectHistoryModal
            isOpen={isHistoryOpen}
            onClose={() => setIsHistoryOpen(false)}
          />
        ) : null}

        {isTourOpen ? (
          <EditorTourModal
            isOpen={isTourOpen}
            stepIndex={tourStep}
            onClose={closeTour}
            onBack={() => setTourStep((s) => Math.max(0, s - 1))}
            onNext={() => setTourStep((s) => s + 1)}
            onFinish={finishTour}
          />
        ) : null}
      </Suspense>
    </header>
  )
}
