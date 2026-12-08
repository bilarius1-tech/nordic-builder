import { useEditorStore } from '@store/editorStore'
import { useEffect, useState } from 'react'
import { useProjectHead } from '@utils/useProjectHead'
import Header from '@components/Header/Header'
import Canvas from '@components/Editor/Canvas'
import PropertiesPanel from '@components/PropertiesPanel/PropertiesPanel'
import NbIcon from '@components/UI/NbIcon'
import toast from 'react-hot-toast'
import { createProjectSnapshot, importMigrationBackupAsSnapshot, pruneProjectSnapshots } from '@utils/projectSnapshotsDb'

const UI_KEY_DESKTOP = 'nb-ui:properties-panel:open:desktop'
const UI_KEY_MOBILE = 'nb-ui:properties-panel:open:mobile'

function getIsMobileLayout(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(max-width: 1024px)')?.matches ?? window.innerWidth <= 1024
}

export default function EditorPage() {
  const { project, createNewProject } = useEditorStore()

  const [isMobileLayout, setIsMobileLayout] = useState(getIsMobileLayout())
  const [isPropertiesOpen, setIsPropertiesOpen] = useState(() => {
    try {
      const key = getIsMobileLayout() ? UI_KEY_MOBILE : UI_KEY_DESKTOP
      const raw = localStorage.getItem(key)
      if (raw === '1') return true
      if (raw === '0') return false
    } catch {
      // ignore
    }
    // Default: mobile скрываем, desktop показываем
    return !getIsMobileLayout()
  })
  
  useProjectHead()

  useEffect(() => {
    // При первом открытии создаем новый проект только если нет сохраненного
    if (!project) {
      createNewProject('Проект')
    }
  }, [])

  useEffect(() => {
    // Автоснапшот на старт сессии + импорт бэкапа перед миграцией (если был)
    if (!project) return

    const sessionKey = 'nb:snapshots:session-start:done'
    const run = async () => {
      try {
        const res = await importMigrationBackupAsSnapshot()
        if (res.importedCount > 0) {
          toast.success(
            res.importedCount === 1
              ? 'Создана точка восстановления перед миграцией'
              : `Создано точек восстановления перед миграцией: ${res.importedCount}`,
            { id: 'nb-migration-snapshot' }
          )
        }

        const done = sessionStorage.getItem(sessionKey)
        if (done === '1') return
        sessionStorage.setItem(sessionKey, '1')

        await createProjectSnapshot({
          project: project as any,
          label: 'Старт сессии (авто)',
          reason: 'auto:session-start',
        })
        await pruneProjectSnapshots(80)
      } catch {
        // ignore
      }
    }

    void run()
  }, [project])

  useEffect(() => {
    try {
      const key = isMobileLayout ? UI_KEY_MOBILE : UI_KEY_DESKTOP
      const raw = localStorage.getItem(key)
      if (raw === null) return
      setIsPropertiesOpen(raw === '1')
    } catch {
      // ignore
    }
  }, [isMobileLayout])

  useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 1024px)')
    if (!mq) return
    const onChange = () => {
      const nextIsMobile = mq.matches
      setIsMobileLayout(nextIsMobile)
      // При переходе на мобилку по умолчанию прячем панель, если пользователь не сохранял явное состояние
      try {
        const raw = localStorage.getItem(nextIsMobile ? UI_KEY_MOBILE : UI_KEY_DESKTOP)
        if (raw === null) setIsPropertiesOpen(!nextIsMobile)
      } catch {
        // ignore
      }
    }
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    try {
      const key = isMobileLayout ? UI_KEY_MOBILE : UI_KEY_DESKTOP
      localStorage.setItem(key, isPropertiesOpen ? '1' : '0')
    } catch {
      // ignore
    }
  }, [isPropertiesOpen, isMobileLayout])

  if (!project) {
    return (
      <div className="h-screen flex items-center justify-center bg-snow">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-pine border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-slate">Загрузка редактора...</p>
        </div>
      </div>
    )
  }
  return (
    <div className="h-screen flex flex-col bg-snow">
      <Header isPropertiesOpen={isPropertiesOpen} onToggleProperties={() => setIsPropertiesOpen((v) => !v)} />
      <div className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 min-w-0 min-h-0 flex">
          <Canvas />
        </div>

        {/* Правая панель настроек (сворачиваемая) */}
        {isMobileLayout ? (
          <>
            {isPropertiesOpen ? (
              <div
                className="absolute inset-0 z-[70] bg-night/30"
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) setIsPropertiesOpen(false)
                }}
              />
            ) : null}

            <div
              className={`fixed right-0 bottom-0 z-[80] w-[92vw] max-w-sm h-[calc(100vh-56px)] overflow-hidden transition-transform duration-200 ${
                isPropertiesOpen ? 'translate-x-0' : 'translate-x-full'
              }`}
              style={{ top: 56 }}
              aria-hidden={!isPropertiesOpen}
            >
              <div className="h-full bg-white border-l border-light-gray shadow-nordic-lg">
                <PropertiesPanel />
              </div>
            </div>
          </>
        ) : (
          <>
            <div className={`h-full overflow-hidden transition-[width] duration-200 ${isPropertiesOpen ? 'w-80' : 'w-0'}`}>
              <div
                className={`h-full transition-transform duration-200 ${isPropertiesOpen ? 'translate-x-0' : 'translate-x-full'}`}
                aria-hidden={!isPropertiesOpen}
                style={{ visibility: isPropertiesOpen ? 'visible' : 'hidden' }}
              >
                <PropertiesPanel />
              </div>
            </div>

            {/* Ручка: на десктопе */}
            <div className="absolute top-1/2 -translate-y-1/2 z-[60] pointer-events-none" style={{ right: isPropertiesOpen ? '20rem' : 0 }}>
              <button
                type="button"
                onClick={() => setIsPropertiesOpen((v) => !v)}
                className="pointer-events-auto px-2 py-3 rounded-l-xl border border-light-gray bg-white shadow-nordic hover:bg-light-gray/40 transition"
                title={isPropertiesOpen ? 'Скрыть панель настроек' : 'Показать панель настроек'}
                aria-label={isPropertiesOpen ? 'Скрыть панель настроек' : 'Показать панель настроек'}
                aria-expanded={isPropertiesOpen}
              >
                <NbIcon icon={isPropertiesOpen ? 'fa-chevron-right' : 'fa-chevron-left'} className="w-4 h-4 text-slate" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
