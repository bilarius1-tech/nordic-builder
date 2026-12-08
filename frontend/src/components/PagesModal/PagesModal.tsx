import { useMemo, useState } from 'react'
import { useEditorStore } from '@store/editorStore'
import PageSettingsModal from '@components/PageSettingsModal/PageSettingsModal'
import NbIcon from '@components/UI/NbIcon'

interface PagesModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function PagesModal({ isOpen, onClose }: PagesModalProps) {
  const {
    project,
    currentPageId,
    setCurrentPage,
    addPage,
    removePage,
    blockAddTargetPageId,
    setBlockAddTargetPageId,
  } = useEditorStore()
  const [isPageSettingsOpen, setIsPageSettingsOpen] = useState(false)
  const [settingsPageId, setSettingsPageId] = useState<string | null>(null)

  const pages = project?.pages || []

  const currentPage = useMemo(() => {
    if (!project) return null
    return project.pages.find((p) => p.id === currentPageId) || project.pages[0] || null
  }, [project, currentPageId])

  const targetPage = useMemo(() => {
    if (!project) return null
    const id = blockAddTargetPageId || currentPageId
    return project.pages.find((p) => p.id === id) || project.pages[0] || null
  }, [project, currentPageId, blockAddTargetPageId])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100000]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-3xl mx-4 h-[80vh] overflow-hidden flex"
        onClick={(e) => e.stopPropagation()}
      >
        <aside className="w-72 border-r border-light-gray p-3 bg-white">
          <div className="px-3 py-2">
            <div className="text-sm font-semibold text-night">Страницы</div>
            <div className="text-xs text-slate mt-1">Многостраничная структура</div>
          </div>

          <div className="mt-2 space-y-1">
            {pages.map((p) => {
              const isActive = p.id === currentPage?.id
              const published = (p as any).published !== false
              const isTarget = p.id === (blockAddTargetPageId || currentPageId)
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCurrentPage(p.id)}
                  className={`w-full flex items-center justify-between gap-2 px-4 py-3 rounded-lg text-sm transition ${
                    isActive ? 'bg-light-gray text-night' : 'text-slate hover:bg-light-gray/60'
                  }`}
                >
                  <span className="truncate flex items-center gap-2">
                    {p.name || 'Без названия'}
                    {isTarget && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-pine/10 text-pine font-semibold">цель</span>
                    )}
                  </span>
                  <span className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        setBlockAddTargetPageId(p.id)
                      }}
                      className={`w-8 h-8 rounded-lg border transition ${
                        isTarget
                          ? 'border-pine text-pine bg-pine/5'
                          : 'border-light-gray text-slate hover:text-night hover:bg-light-gray/60'
                      }`}
                      title="Сделать целью добавления блоков"
                    >
                      <NbIcon icon="fa-bullseye" className="w-4 h-4 mx-auto" />
                    </button>
                    <span className={`text-xs ${published ? 'text-slate' : 'text-red-500'}`}>{published ? '' : 'draft'}</span>
                  </span>
                </button>
              )
            })}
          </div>

          <div className="mt-3 px-3">
            <button
              type="button"
              onClick={() => {
                const name = prompt('Название новой страницы:')
                if (name) addPage(name)
              }}
              className="w-full px-3 py-2 rounded-lg bg-pine text-white hover:bg-pine/90 transition text-sm"
            >
              <NbIcon icon="fa-plus" className="w-4 h-4 mr-2 inline-block" />
              Добавить страницу
            </button>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto">
          <div className="sticky top-0 bg-white border-b border-light-gray px-6 py-4 flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-night">{currentPage?.name || 'Страница'}</div>
              <div className="text-xs text-slate mt-1">/{(currentPage as any)?.slug || 'index'}</div>
              {targetPage && targetPage.id !== currentPage?.id && (
                <div className="text-[11px] text-slate mt-1">
                  Цель добавления блоков: <span className="font-semibold text-night">{targetPage.name}</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {targetPage && (
                <button
                  type="button"
                  onClick={() => setCurrentPage(targetPage.id)}
                  className="px-3 py-2 rounded-lg bg-light-gray text-night hover:bg-light-gray/70 transition"
                  title="Открыть страницу-цель добавления блоков"
                >
                  <NbIcon icon="fa-arrow-right" className="w-4 h-4 mr-2 inline-block" />
                  Открыть цель
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-lg border border-light-gray text-slate hover:text-night hover:bg-light-gray/60 transition"
              >
                Закрыть
              </button>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div className="rounded-xl border border-light-gray p-4 bg-snow">
              <div className="text-sm font-semibold text-night mb-1">Настройки страницы</div>
              <div className="text-xs text-slate mb-4">Название, URL (ЧПУ), SEO, вставка HTML.</div>
              <button
                type="button"
                onClick={() => {
                  setSettingsPageId(currentPage?.id || null)
                  setIsPageSettingsOpen(true)
                }}
                className="px-4 py-2 rounded-lg bg-night text-white hover:bg-night/90 transition"
                disabled={!currentPage}
              >
                <NbIcon icon="fa-gear" className="w-4 h-4 mr-2 inline-block" />
                Открыть настройки
              </button>
            </div>

            <div className="rounded-xl border border-light-gray p-4 bg-white">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-night">Удалить страницу</div>
                  <div className="text-xs text-slate mt-1">Удалит страницу и все её блоки.</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!currentPage) return
                    if (pages.length <= 1) {
                      alert('Нельзя удалить последнюю страницу')
                      return
                    }
                    if (confirm(`Удалить страницу "${currentPage.name}"?`)) {
                      removePage(currentPage.id)
                    }
                  }}
                  className="px-4 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition"
                  disabled={!currentPage}
                >
                  <NbIcon icon="fa-trash" className="w-4 h-4 mr-2 inline-block" />
                  Удалить
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      <PageSettingsModal
        isOpen={isPageSettingsOpen}
        onClose={() => setIsPageSettingsOpen(false)}
        pageId={settingsPageId}
      />
    </div>
  )
}
