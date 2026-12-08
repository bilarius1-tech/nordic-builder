import { create } from 'zustand'
import { Project, Page, Block, GlobalDesign, FavoriteBlock, HistoryState, SelectedElement, Element } from '@/types'
import { v4 as uuidv4 } from 'uuid'
import toast from 'react-hot-toast'
import { ensureUniqueSlug, sanitizeSlugPath, slugFromTitle } from '@/utils/slug'
import { getAssetBlob, listAssets, putAssetRecord } from '@utils/assetDb'
import { useAssetStore } from '@store/assetStore'
import { useAdminStore } from '@store/adminStore'
import { addToHistory } from './editor/history'
import { MIGRATION_VERSION, STORAGE_KEY, normalizePages, saveToLocalStorage, normalizedInitialProject } from './editor/persistence'
import { sanitizeProjectForSerialization } from '@/utils/projectSerialization'
import { createProjectSnapshot, pruneProjectSnapshots } from '@/utils/projectSnapshotsDb'
import { DEFAULT_TOKENS } from '@utils/designTokens'

interface EditorStore {
  project: Project | null
  currentPageId: string | null
  blockAddTargetPageId: string | null
  blockAddInsertAfterBlockId: string | null
  selectedBlockId: string | null
  selectedElement: SelectedElement | null
  selectedOverrideElement: { blockId: string; elementKey: string } | null
  settingsFocus: {
    blockId: string
    panelTab: 'content' | 'layout'
    section: 'background' | 'content' | 'media' | 'links' | 'other'
    nonce: number
  } | null
  history: HistoryState[]
  historyIndex: number
  
  // Действия
  createNewProject: (name: string) => void
  loadProject: (project: Project) => void
  saveProject: () => void
  saveProjectWithAssets: () => Promise<void>
  importProjectFile: (file: File) => Promise<void>
  autoSave: () => void
  updateGlobalDesign: (design: Partial<GlobalDesign>) => void
  updateProjectSettings: (settings: Record<string, any>) => void
  updateCurrentPageSeo: (seo: Record<string, any>) => void

  // Bulk update (single history entry)
  applyProject: (updater: (project: Project) => Project) => void
  
  // История
  undo: () => void
  redo: () => void
  canUndo: () => boolean
  canRedo: () => boolean
  
  // View mode
  setViewMode: (mode: 'desktop' | 'mobile') => void
  
  // Страницы
  addPage: (name: string) => void
  removePage: (pageId: string) => void
  setCurrentPage: (pageId: string) => void
  setBlockAddTargetPageId: (pageId: string | null) => void
  setBlockAddInsertAfterBlockId: (blockId: string | null) => void
  updatePage: (pageId: string, patch: Partial<Page>) => void
  
  // Блоки
  addBlock: (blockType: string) => Promise<void>
  removeBlock: (blockId: string) => void
  updateBlock: (blockId: string, data: any) => void
  moveBlock: (blockId: string, newIndex: number) => void
  selectBlock: (blockId: string | null) => void
  duplicateBlock: (blockId: string) => void
  toggleBlockVisibility: (blockId: string) => void

  // Sidebar focus helpers
  focusBlockSettingsSection: (
    blockId: string,
    panelTab: 'content' | 'layout',
    section: 'background' | 'content' | 'media' | 'links' | 'other'
  ) => void
  
  // Элементы (Element-based architecture)
  selectElement: (blockId: string, elementId: string) => void
  updateElement: (blockId: string, elementId: string, updater: (element: Element) => Partial<Element>) => void
  deselectElement: () => void

  // Переопределения (schema-driven overrides)
  setOverrideElement: (blockId: string, elementKey: string) => void
  clearOverrideElement: () => void
  
  // Избранное
  addToFavorites: (blockId: string, name: string) => Promise<void>
  removeFromFavorites: (favoriteId: string) => void
  addBlockFromFavorite: (favoriteId: string) => void
  // Reset project
  resetProject: () => void
}

const GLOBAL_HEADER_BLOCK_ID = '__global_header__'
const GLOBAL_FOOTER_BLOCK_ID = '__global_footer__'


export const useEditorStore = create<EditorStore>((set, get) => ({
  project: normalizedInitialProject,
  currentPageId: normalizedInitialProject?.pages[0]?.id || null,
  blockAddTargetPageId: normalizedInitialProject?.pages[0]?.id || null,
  blockAddInsertAfterBlockId: null,
  selectedBlockId: null,
  selectedElement: null,
  selectedOverrideElement: null,
  settingsFocus: null,
  history: [],
  historyIndex: -1,

  createNewProject: (name: string) => {
    const page: Page = {
      id: uuidv4(),
      name: 'Главная',
      slug: 'index',
      blocks: [],
    }

    const defaults = (useAdminStore.getState().state?.projectDefaults || {}) as Record<string, any>
    const project: Project = {
      version: '1.0.0',
      projectName: name,
      created: new Date().toISOString(),
      modified: new Date().toISOString(),
      pages: [page],
      _migrationVersion: MIGRATION_VERSION, // Добавляем версию миграции
      globalDesign: {
        version: 1,
        tokens: DEFAULT_TOKENS,
        fonts: [],
        site: {
          backgroundMode: 'white',
          backgroundColor: '#FFFFFF',
        },
        effects: {
          enableShadows: true,
          enableRoundedCorners: true,
          animationSpeed: 'normal',
          enableSurfaceTransitions: true,
          revealOnScroll: false,
          revealStyle: 'fade-up',
          revealDistancePx: 16,
          revealDurationMs: 700,
          revealStaggerMs: 90,
          revealEasing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
          revealDesktopOnly: true
        }
      }
      ,
      settings: {
        siteDescription: '',
        siteKeywords: '',
        ogImage: '',
        yandexWebmasterVerification: '',
        googleSiteVerification: '',
        yandexMetrikaId: '',
        googleAnalyticsId: '',
        noindex: false,
        nofollow: false,
        customHtml: {
          head: '',
          body: '',
          deferScripts: false,
        },
        ...defaults,
        siteTitle: String(defaults.siteTitle || name),
      }
    }

    set({ project, currentPageId: page.id, blockAddTargetPageId: page.id })
    saveToLocalStorage(project)
    toast.success('Новый проект создан', { icon: '✨' })
  },

  loadProject: (project: Project) => {
    const normalized = normalizePages(project as any)
    const firstId = normalized.pages[0]?.id || null
    set({ project: normalized, currentPageId: firstId, blockAddTargetPageId: firstId, blockAddInsertAfterBlockId: null })
  },

  saveProject: () => {
    const { project } = get()
    if (!project) return

    project.modified = new Date().toISOString()
    
    // Сохранение в localStorage
    saveToLocalStorage(project)
    
    // Скачивание файла
    const clean = sanitizeProjectForSerialization(project)
    const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${project.projectName}.nordic`
    a.click()
    URL.revokeObjectURL(url)
  },

  saveProjectWithAssets: async () => {
    const { project } = get()
    if (!project) return

    try {
      project.modified = new Date().toISOString()
      saveToLocalStorage(project)

      const clean = sanitizeProjectForSerialization(project)

      const { default: JSZip } = await import('jszip')
      const zip = new JSZip()

      const projectFileName = `${project.projectName || 'project'}.nordic`
      zip.file(projectFileName, JSON.stringify(clean, null, 2))

      const assetsMeta = await listAssets()
      const files: Array<{
        id: string
        kind: string
        name: string
        mime: string
        size: number
        createdAt: number
        fileName: string
      }> = []

      const guessExt = (name: string, mime: string) => {
        const n = String(name || '')
        const dot = n.lastIndexOf('.')
        if (dot > 0 && dot < n.length - 1) {
          const ext = n.slice(dot).toLowerCase()
          if (/^\.[a-z0-9]{1,10}$/.test(ext)) return ext
        }
        const m = String(mime || '').toLowerCase()
        if (m === 'image/jpeg') return '.jpg'
        if (m === 'image/png') return '.png'
        if (m === 'image/webp') return '.webp'
        if (m === 'image/gif') return '.gif'
        if (m === 'image/svg+xml') return '.svg'
        if (m === 'application/pdf') return '.pdf'
        if (m === 'application/zip') return '.zip'
        if (m === 'text/plain') return '.txt'
        return ''
      }

      for (const meta of assetsMeta) {
        const rec = await getAssetBlob(meta.id)
        if (!rec?.blob) continue

        const ext = guessExt(rec.name, rec.mime) || '.bin'
        const safeExt = /^\.[a-z0-9]{1,10}$/.test(ext) ? ext : '.bin'
        const fileName = `${rec.id}${safeExt}`

        zip.file(`assets/${fileName}`, rec.blob)
        files.push({
          id: rec.id,
          kind: rec.kind,
          name: rec.name,
          mime: rec.mime,
          size: rec.size,
          createdAt: rec.createdAt,
          fileName,
        })
      }

      zip.file('assets/manifest.json', JSON.stringify({ version: 1, projectFileName, files }, null, 2))

      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 9 } })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${project.projectName || 'project'}.nordic.zip`
      a.click()
      URL.revokeObjectURL(url)

      toast.success('Проект + медиа экспортированы (ZIP)', { icon: '📦' })
    } catch (e) {
      console.error(e)
      toast.error('Не удалось экспортировать ZIP с медиа')
    }
  },

  importProjectFile: async (file: File) => {
    const lowerName = String(file?.name || '').toLowerCase()
    if (!file) return

    const tId = toast.loading('Импортирую проект…')
    try {
      // Safety: точка восстановления перед импортом (если есть текущий проект)
      try {
        const current = get().project
        if (current) {
          await createProjectSnapshot({ project: current, label: 'Перед импортом (авто)', reason: 'auto:import' })
          await pruneProjectSnapshots(80)
        }
      } catch {
        // ignore
      }

      if (lowerName.endsWith('.zip')) {
        const { default: JSZip } = await import('jszip')
        const zip = await JSZip.loadAsync(file)

        let manifest: any = null
        const manifestEntry = zip.file('assets/manifest.json')
        if (manifestEntry) {
          try {
            manifest = JSON.parse(await manifestEntry.async('string'))
          } catch {
            manifest = null
          }
        }

        const preferredProjectFile = String(manifest?.projectFileName || '').trim()
        const projectEntry =
          (preferredProjectFile ? zip.file(preferredProjectFile) : null) ||
          zip.file('project.nordic') ||
          // fallback: first *.nordic in root
          Object.values(zip.files).find((f: any) => !f.dir && String(f.name || '').toLowerCase().endsWith('.nordic')) ||
          null

        const templateEntry =
          zip.file('nordic-template.json') ||
          Object.values(zip.files).find((f: any) => !f.dir && String(f.name || '').toLowerCase().endsWith('nordic-template.json')) ||
          // fallback: site.json (legacy export format)
          zip.file('site.json') ||
          Object.values(zip.files).find((f: any) => !f.dir && String(f.name || '').toLowerCase() === 'site.json') ||
          null

        const pickedEntry: any = projectEntry || templateEntry
        const pickedKind: 'nordic' | 'template' | 'none' = projectEntry ? 'nordic' : (templateEntry ? 'template' : 'none')

        if (!pickedEntry || pickedKind === 'none') {
          toast.error('В ZIP не найден файл проекта (*.nordic, nordic-template.json или site.json)')
          return
        }

        const projectRaw = await (pickedEntry as any).async('string')
        const project = sanitizeProjectForSerialization(JSON.parse(projectRaw) as any)
        const normalized = normalizePages(project as any)

        const files: any[] = Array.isArray(manifest?.files) ? manifest.files : []
        let importedCount = 0

        // Media are importable only from a builder ZIP with manifest.
        if (pickedKind === 'nordic') {
          for (const f of files) {
            const id = String(f?.id || '').trim()
            if (!id) continue

            const entryName = f?.fileName ? `assets/${String(f.fileName)}` : null
            const fileEntry =
              (entryName ? zip.file(entryName) : null) ||
              Object.values(zip.files).find((e: any) => !e.dir && String(e.name || '').startsWith(`assets/${id}.`)) ||
              Object.values(zip.files).find((e: any) => !e.dir && String(e.name || '') === `assets/${id}`) ||
              null

            if (!fileEntry) continue

            const blob = await (fileEntry as any).async('blob')
            const mime = String(f?.mime || (blob as any)?.type || 'application/octet-stream')
            const name = String(f?.name || id)
            const kind = String(f?.kind || 'file')
            const size = Number(f?.size || (blob as any)?.size || 0)
            const createdAt = Number(f?.createdAt || Date.now())

            await putAssetRecord({
              id,
              kind,
              name,
              mime,
              size,
              createdAt,
              blob,
            } as any)
            importedCount++
          }
        }

        normalized.modified = new Date().toISOString()
        set({ project: normalized, currentPageId: normalized.pages[0]?.id || null, blockAddTargetPageId: normalized.pages[0]?.id || null })
        saveToLocalStorage(normalized as any)

        try {
          await createProjectSnapshot({ project: normalized as any, label: 'После импорта (авто)', reason: 'auto:import' })
          await pruneProjectSnapshots(80)
        } catch {
          // ignore
        }

        // Refresh asset store metas for pickers/resolver
        await useAssetStore.getState().init()

        if (pickedKind === 'template') {
          toast.success('Импортирован шаблон из экспортного ZIP (nordic-template.json)', { id: tId, icon: '📥' })
        } else {
          toast.success(`Импортировано: проект + ${importedCount} медиа`, { id: tId, icon: '📥' })
        }
        return
      }

      // Plain .nordic (JSON)
      const text = await file.text()
      const project = sanitizeProjectForSerialization(JSON.parse(text) as any)
      const normalized = normalizePages(project as any)
      normalized.modified = new Date().toISOString()
      set({ project: normalized, currentPageId: normalized.pages[0]?.id || null, blockAddTargetPageId: normalized.pages[0]?.id || null })
      saveToLocalStorage(normalized as any)

      try {
        await createProjectSnapshot({ project: normalized as any, label: 'После импорта (авто)', reason: 'auto:import' })
        await pruneProjectSnapshots(80)
      } catch {
        // ignore
      }

      toast.success('Проект импортирован', { id: tId, icon: '📥' })
    } catch (e) {
      console.error(e)
      toast.error('Не удалось импортировать проект', { id: tId })
    }
  },

  addPage: (name: string) => {
    const { project } = get()
    if (!project) return

    const base = slugFromTitle(name, { allowSlashes: true })
    const desired = sanitizeSlugPath(base, { allowSlashes: true })
    const unique = ensureUniqueSlug(desired || 'page', project.pages.map((p) => p.slug))

    const newPage: Page = {
      id: uuidv4(),
      name,
      slug: unique,
      blocks: [],
      published: true,
      adaptive: true,
      seo: {},
      html: {},
    }

    set({
      project: {
        ...project,
        pages: [...project.pages, newPage],
      },
    })
  },

  updatePage: (pageId: string, patch: Partial<Page>) => {
    const { project, currentPageId } = get()
    if (!project) return

    const pages = project.pages
    const existingSlugs = pages.map((p) => p.slug)
    const updatedPages = pages.map((p, idx) => {
      if (p.id !== pageId) return p

      const isHome = idx === 0
      const nextName = (patch.name ?? p.name) as any
      const nextSlugRaw = (patch.slug ?? p.slug) as any
      const nextSlug = isHome
        ? 'index'
        : ensureUniqueSlug(
            sanitizeSlugPath(String(nextSlugRaw || ''), { allowSlashes: true }) || slugFromTitle(String(nextName || ''), { allowSlashes: true }) || 'page',
            existingSlugs,
            p.slug
          )

      return {
        ...p,
        ...patch,
        name: String(nextName || '').trim() || 'Без названия',
        slug: nextSlug,
        published: (patch as any).published !== false,
        adaptive: (patch as any).adaptive !== false,
        seo: {
          ...(p.seo || {}),
          ...((patch as any).seo || {}),
        },
        html: {
          ...(p as any).html,
          ...((patch as any).html || {}),
        },
      }
    })

    const updatedProject = { ...project, pages: updatedPages, modified: new Date().toISOString() }
    set({ project: updatedProject, currentPageId: currentPageId || updatedPages[0]?.id || null })
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
  },

  removePage: (pageId: string) => {
    const { project, currentPageId, blockAddTargetPageId } = get()
    if (!project) return

    const newPages = project.pages.filter(p => p.id !== pageId)
    const nextCurrent = currentPageId === pageId ? (newPages[0]?.id || null) : currentPageId
    const nextTarget = blockAddTargetPageId === pageId ? nextCurrent : blockAddTargetPageId
    
    set({
      project: {
        ...project,
        pages: newPages,
      },
      currentPageId: nextCurrent,
      blockAddTargetPageId: nextTarget,
    })
  },

  setCurrentPage: (pageId: string) => {
    set({ currentPageId: pageId, blockAddTargetPageId: pageId, blockAddInsertAfterBlockId: null, selectedBlockId: null })
  },

  setBlockAddTargetPageId: (pageId: string | null) => {
    set({ blockAddTargetPageId: pageId, blockAddInsertAfterBlockId: null })
  },

  setBlockAddInsertAfterBlockId: (blockId: string | null) => {
    set({ blockAddInsertAfterBlockId: blockId })
  },

  addBlock: async (blockType: string) => {
    console.log(`\n🚀 [addBlock] Начало добавления блока: ${blockType}`)
    
    const { project, currentPageId, blockAddTargetPageId, blockAddInsertAfterBlockId } = get()
    if (!project || !currentPageId) {
      console.error('❌ [addBlock] Нет проекта или currentPageId')
      return
    }

    const { blockRegistry } = await import('@/core/BlockRegistry')

    const targetPageId =
      (blockAddTargetPageId && project.pages.some((p) => p.id === blockAddTargetPageId)
        ? blockAddTargetPageId
        : currentPageId)

    // Контекст вставки актуален только когда добавляем в текущую страницу
    const insertAfterId = targetPageId === currentPageId ? blockAddInsertAfterBlockId : null

    console.log(`📥 [addBlock] Загружаем блок ${blockType}...`)
    // Загружаем блок если ещё не загружен
    const loadedBlock = await blockRegistry.loadBlock(blockType)
    if (!loadedBlock) {
      console.error(`❌ [addBlock] Не удалось загрузить блок ${blockType}`)
      return
    }
    console.log(`✅ [addBlock] Блок загружен, schema:`, loadedBlock.schema)

    console.log(`📋 [addBlock] Получаем defaults из schema...`)
    // Получаем дефолтные данные из schema
    const defaultData = blockRegistry.getDefaultData(blockType)
    console.log(`📦 [addBlock] Полученные defaults:`, defaultData)

    const newBlock: Block = {
      id: uuidv4(),
      type: blockType,
      version: '1.0.0',
      data: defaultData, // Заполняем из schema defaults
      contentMode: 'manual',
      visible: true,
      layout: {
        contentWidth: 1140,
        contentWidthUnit: 'px',
        paddingTop: 80,
        paddingRight: 20,
        paddingBottom: 80,
        paddingLeft: 20,
        minHeight: 0,
        heightUnit: 'auto',
        background: {
          type: 'color',
          color: '#ffffff'
        }
      }
    }

    // Спец-дефолты layout для некоторых блоков
    if (blockType === 'hero-02-magic' && newBlock.layout) {
      newBlock.layout.minHeight = 100
      newBlock.layout.heightUnit = 'vh'
    }

    // ✅ Сквозное меню: сохраняем как глобальный header в настройках проекта
    if ((loadedBlock as any)?.category === 'menu' || String(blockType).startsWith('menu-')) {
      const globalHeader: Block = {
        ...newBlock,
        id: GLOBAL_HEADER_BLOCK_ID,
        // Для меню обычно не нужны большие отступы как у секций
        layout: {
          ...newBlock.layout!,
          paddingTop: 0,
          paddingRight: 0,
          paddingBottom: 0,
          paddingLeft: 0,
          minHeight: undefined,
        },
      }

      const updatedProject: Project = {
        ...project,
        settings: {
          ...(project.settings || {}),
          globalHeaderBlock: globalHeader,
        },
        modified: new Date().toISOString(),
      }

      set({
        project: updatedProject,
        selectedBlockId: GLOBAL_HEADER_BLOCK_ID,
        blockAddInsertAfterBlockId: null,
      })

      saveToLocalStorage(updatedProject)
      const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
      set({ history, historyIndex })
      toast.success('Меню установлено на всех страницах', { duration: 2200, icon: '🧭' })
      return
    }

    // ✅ Сквозной подвал: сохраняем как глобальный footer в настройках проекта
    if ((loadedBlock as any)?.category === 'footer' || String(blockType).startsWith('footer-')) {
      const globalFooter: Block = {
        ...newBlock,
        id: GLOBAL_FOOTER_BLOCK_ID,
      }

      const updatedProject: Project = {
        ...project,
        settings: {
          ...(project.settings || {}),
          globalFooterBlock: globalFooter,
        },
        modified: new Date().toISOString(),
      }

      set({
        project: updatedProject,
        selectedBlockId: GLOBAL_FOOTER_BLOCK_ID,
        blockAddInsertAfterBlockId: null,
      })

      saveToLocalStorage(updatedProject)
      const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
      set({ history, historyIndex })
      toast.success('Подвал установлен на всех страницах', { duration: 2200, icon: '🧱' })
      return
    }
    
    console.log('✅ [addBlock] Создан блок:', {
      id: newBlock.id,
      type: blockType,
      hasLayout: !!newBlock.layout,
      dataKeys: Object.keys(newBlock.data),
      data: newBlock.data,
      title: newBlock.data.title,
      subtitle: newBlock.data.subtitle,
      buttonText: newBlock.data.buttonText
    })

    const newPages = project.pages.map((page) => {
      if (page.id !== targetPageId) return page

      const blocks = Array.isArray(page.blocks) ? page.blocks : []
      if (!insertAfterId) {
        return { ...page, blocks: [...blocks, newBlock] }
      }

      const idx = blocks.findIndex((b) => b?.id === insertAfterId)
      if (idx === -1) {
        return { ...page, blocks: [...blocks, newBlock] }
      }

      return {
        ...page,
        blocks: [...blocks.slice(0, idx + 1), newBlock, ...blocks.slice(idx + 1)],
      }
    })

    const updatedProject = {
      ...project,
      pages: newPages,
      modified: new Date().toISOString()
    }

    const shouldSelect = targetPageId === currentPageId
    set({
      project: updatedProject,
      selectedBlockId: shouldSelect ? newBlock.id : get().selectedBlockId,
      blockAddInsertAfterBlockId: null,
    })
    
    // Автосохранение и добавление в историю
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
    if (shouldSelect) {
      toast.success('Блок добавлен', { duration: 2000, icon: '✅' })
    } else {
      const pageName = project.pages.find((p) => p.id === targetPageId)?.name
      toast.success(`Блок добавлен в страницу: ${pageName || 'страница'}`, { duration: 2500, icon: '📄' })
    }
  },

  removeBlock: (blockId: string) => {
    const { project, currentPageId, selectedBlockId } = get()
    if (!project || !currentPageId) return

    // ✅ Сквозное меню
    if (blockId === GLOBAL_HEADER_BLOCK_ID) {
      const settings: any = { ...(project.settings || {}) }
      delete settings.globalHeaderBlock
      const updatedProject: Project = {
        ...project,
        settings,
        modified: new Date().toISOString(),
      }
      set({ project: updatedProject, selectedBlockId: selectedBlockId === blockId ? null : selectedBlockId })
      saveToLocalStorage(updatedProject)
      const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
      set({ history, historyIndex })
      toast.success('Меню удалено', { duration: 2000, icon: '🗑️' })
      return
    }

    // ✅ Сквозной подвал
    if (blockId === GLOBAL_FOOTER_BLOCK_ID) {
      const settings: any = { ...(project.settings || {}) }
      delete settings.globalFooterBlock
      const updatedProject: Project = {
        ...project,
        settings,
        modified: new Date().toISOString(),
      }
      set({ project: updatedProject, selectedBlockId: selectedBlockId === blockId ? null : selectedBlockId })
      saveToLocalStorage(updatedProject)
      const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
      set({ history, historyIndex })
      toast.success('Подвал удалён', { duration: 2000, icon: '🗑️' })
      return
    }

    const newPages = project.pages.map(page => {
      if (page.id === currentPageId) {
        return {
          ...page,
          blocks: page.blocks.filter(b => b.id !== blockId),
        }
      }
      return page
    })

    const updatedProject = {
      ...project,
      pages: newPages,
      modified: new Date().toISOString()
    }

    set({
      project: updatedProject,
      selectedBlockId: selectedBlockId === blockId ? null : selectedBlockId,
    })
    
    // Автосохранение и добавление в историю
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
    toast.success('Блок удалён', { duration: 2000, icon: '🗑️' })
  },

  updateBlock: (blockId: string, updates: any) => {
    const { project, currentPageId } = get()
    if (!project || !currentPageId) return

    // ✅ Сквозное меню
    if (blockId === GLOBAL_HEADER_BLOCK_ID) {
      const current = (project.settings as any)?.globalHeaderBlock as Block | undefined
      if (!current) return

      const { layout, designOverrides, block: blockUpdates, ...dataUpdates } = updates || {}
      const next: Block = {
        ...current,
        ...(blockUpdates && typeof blockUpdates === 'object' ? blockUpdates : {}),
        ...(layout && { layout }),
        ...(designOverrides !== undefined && { designOverrides }),
        ...(Object.keys(dataUpdates).length > 0 ? { data: { ...(current.data || {}), ...dataUpdates } } : {}),
      }

      const updatedProject: Project = {
        ...project,
        settings: {
          ...(project.settings || {}),
          globalHeaderBlock: next,
        },
        modified: new Date().toISOString(),
      }

      set({ project: updatedProject })
      saveToLocalStorage(updatedProject)
      const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
      set({ history, historyIndex })
      return
    }

    // ✅ Сквозной подвал
    if (blockId === GLOBAL_FOOTER_BLOCK_ID) {
      const current = (project.settings as any)?.globalFooterBlock as Block | undefined
      if (!current) return

      const { layout, designOverrides, block: blockUpdates, ...dataUpdates } = updates || {}
      const next: Block = {
        ...current,
        ...(blockUpdates && typeof blockUpdates === 'object' ? blockUpdates : {}),
        ...(layout && { layout }),
        ...(designOverrides !== undefined && { designOverrides }),
        ...(Object.keys(dataUpdates).length > 0 ? { data: { ...(current.data || {}), ...dataUpdates } } : {}),
      }

      const updatedProject: Project = {
        ...project,
        settings: {
          ...(project.settings || {}),
          globalFooterBlock: next,
        },
        modified: new Date().toISOString(),
      }

      set({ project: updatedProject })
      saveToLocalStorage(updatedProject)
      const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
      set({ history, historyIndex })
      return
    }

    const newPages = project.pages.map(page => {
      if (page.id === currentPageId) {
        return {
          ...page,
          blocks: page.blocks.map(block => {
            if (block.id === blockId) {
              // Разделяем updates на layout, designOverrides и data
              const { layout, designOverrides, block: blockUpdates, ...dataUpdates } = updates
              
              return {
                ...block,
                // Обновляем поля блока (anchor/seo/visible и т.д.) если переданы
                ...(blockUpdates && typeof blockUpdates === 'object' ? blockUpdates : {}),
                // Обновляем layout если передан
                ...(layout && { layout }),
                // Обновляем designOverrides если передан
                ...(designOverrides !== undefined && { designOverrides }),
                // Обновляем data только если есть dataUpdates
                ...(Object.keys(dataUpdates).length > 0 && { 
                  data: { ...block.data, ...dataUpdates } 
                })
              }
            }
            return block
          }),
        }
      }
      return page
    })

    const updatedProject = {
      ...project,
      pages: newPages,
      modified: new Date().toISOString()
    }

    set({ project: updatedProject })
    
    // Автосохранение и добавление в историю
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
  },

  moveBlock: (blockId: string, newIndex: number) => {
    const { project, currentPageId } = get()
    if (!project || !currentPageId) return

    const newPages = project.pages.map(page => {
      if (page.id === currentPageId) {
        const blocks = [...page.blocks]
        const blockIndex = blocks.findIndex(b => b.id === blockId)
        const [block] = blocks.splice(blockIndex, 1)
        blocks.splice(newIndex, 0, block)
        
        return { ...page, blocks }
      }
      return page
    })

    const updatedProject = {
      ...project,
      pages: newPages,
      modified: new Date().toISOString()
    }

    set({ project: updatedProject })
    
    // Автосохранение и добавление в историю
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
  },

  selectBlock: (blockId: string | null) => {
    if (blockId === null) {
      set({ selectedBlockId: null, selectedElement: null, selectedOverrideElement: null })
      return
    }

    if (blockId === GLOBAL_HEADER_BLOCK_ID || blockId === GLOBAL_FOOTER_BLOCK_ID) {
      set({ selectedBlockId: blockId, selectedElement: null, selectedOverrideElement: null })
      return
    }

    const { project, currentPageId } = get()
    set({ selectedBlockId: blockId, selectedOverrideElement: null })

    // Автовыбор первого элемента для element-based блоков
    if (project && currentPageId) {
      const currentPage = project.pages.find(p => p.id === currentPageId)
      const block = currentPage?.blocks.find(b => b.id === blockId)
      if (block && (block as any).elements) {
        const elements: Record<string, any> = (block as any).elements
        const firstElementId = Object.keys(elements)[0]
        if (firstElementId) {
          const element = elements[firstElementId]
          set({ selectedElement: { blockId, elementId: firstElementId, element } })
        }
      } else {
        // Для schema-driven блоков оставляем selectedElement пустым
        set({ selectedElement: null })
      }
    }
  },

  updateGlobalDesign: (design: Partial<GlobalDesign>) => {
    const { project } = get()
    if (!project) return

    const nextStyleSlots = (() => {
      if ((design as any).styleSlots === undefined) return (project.globalDesign as any)?.styleSlots
      const prev = (project.globalDesign as any)?.styleSlots
      const patch = (design as any).styleSlots

      const prevRoles = prev && typeof prev === 'object' ? (prev as any).roles : undefined
      const patchRoles = patch && typeof patch === 'object' ? (patch as any).roles : undefined

      return {
        ...(prev && typeof prev === 'object' ? prev : {}),
        ...(patch && typeof patch === 'object' ? patch : {}),
        roles: {
          ...(prevRoles && typeof prevRoles === 'object' ? prevRoles : {}),
          ...(patchRoles && typeof patchRoles === 'object' ? patchRoles : {}),
        },
      }
    })()

    const updatedProject = {
      ...project,
      globalDesign: {
        ...project.globalDesign,
        ...(design.tokens !== undefined ? { tokens: design.tokens } : {}),
        ...(design.fonts !== undefined ? { fonts: design.fonts } : {}),
        ...((design as any).styleSlots !== undefined ? { styleSlots: nextStyleSlots } : {}),
        site: {
          ...(project.globalDesign as any)?.site,
          ...(design as any).site,
        },
        effects: {
          ...project.globalDesign?.effects,
          ...design.effects
        }
      } as GlobalDesign,
      modified: new Date().toISOString()
    }
    
    set({ project: updatedProject })
    
    // Автосохранение и добавление в историю
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
  },

  updateProjectSettings: (settings: Record<string, any>) => {
    const { project } = get()
    if (!project) return

    const updatedProject = {
      ...project,
      settings: {
        ...(project.settings || {}),
        ...(settings || {})
      },
      modified: new Date().toISOString()
    }

    set({ project: updatedProject })
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
  },

  updateCurrentPageSeo: (seo: Record<string, any>) => {
    const { project, currentPageId } = get()
    if (!project || !currentPageId) return

    const newPages = project.pages.map((p: any) => {
      if (p.id !== currentPageId) return p
      return {
        ...p,
        seo: {
          ...(p.seo || {}),
          ...(seo || {})
        }
      }
    })

    const updatedProject = { ...project, pages: newPages, modified: new Date().toISOString() }
    set({ project: updatedProject })
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
  },

  applyProject: (updater: (project: Project) => Project) => {
    const { project, currentPageId } = get()
    if (!project) return

    const next = updater(project)
    const normalized = normalizePages(next as any)
    const updatedProject = { ...normalized, modified: new Date().toISOString() } as Project

    set({ project: updatedProject, currentPageId: currentPageId || updatedProject.pages[0]?.id || null })
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
  },

  // ===== НОВЫЕ МЕТОДЫ =====

  // Автосохранение
  autoSave: () => {
    const { project } = get()
    if (project) {
      saveToLocalStorage(project)
    }
  },

  // Undo/Redo
  undo: () => {
    const { history, historyIndex } = get()
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1]
      set({ project: prevState.project, historyIndex: historyIndex - 1 })
      toast.success('Отменено', { duration: 1500, icon: '↶' })
    }
  },

  redo: () => {
    const { history, historyIndex } = get()
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1]
      set({ project: nextState.project, historyIndex: historyIndex + 1 })
      toast.success('Повторено', { duration: 1500, icon: '↷' })
    }
  },

  canUndo: () => get().historyIndex > 0,

  canRedo: () => get().historyIndex < get().history.length - 1,

  // Переключение Desktop/Mobile
  setViewMode: (mode: 'desktop' | 'mobile') => {
    const { project } = get()
    if (project) {
      set({ project: { ...project, viewMode: mode } })
    }
  },

  // Дублирование блока
  duplicateBlock: (blockId: string) => {
    const { project, currentPageId } = get()
    if (!project || !currentPageId) return

    const currentPage = project.pages.find(p => p.id === currentPageId)
    const blockToDuplicate = currentPage?.blocks.find(b => b.id === blockId)
    if (!blockToDuplicate) return

    const newBlock: Block = {
      ...blockToDuplicate,
      id: uuidv4(),
      data: JSON.parse(JSON.stringify(blockToDuplicate.data)),
      binding: blockToDuplicate.binding ? JSON.parse(JSON.stringify(blockToDuplicate.binding)) : undefined,
      layout: blockToDuplicate.layout ? JSON.parse(JSON.stringify(blockToDuplicate.layout)) : undefined,
      resolvedData: undefined,
      visible: true,
    }

    const blockIndex = currentPage!.blocks.findIndex(b => b.id === blockId)
    const newPages = project.pages.map(page => {
      if (page.id === currentPageId) {
        const blocks = [...page.blocks]
        blocks.splice(blockIndex + 1, 0, newBlock)
        return { ...page, blocks }
      }
      return page
    })

    const updatedProject = { ...project, pages: newPages, modified: new Date().toISOString() }
    
    set({ project: updatedProject, selectedBlockId: newBlock.id })
    
    // Автосохранение и добавление в историю
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
    toast.success('Блок продублирован', { duration: 2000, icon: '📋' })
  },

  // Скрытие/показ блока
  toggleBlockVisibility: (blockId: string) => {
    const { project, currentPageId } = get()
    if (!project || !currentPageId) return

    const viewMode = ((project as any)?.viewMode === 'mobile' ? 'mobile' : 'desktop') as 'desktop' | 'mobile'

    const newPages = project.pages.map(page => {
      if (page.id === currentPageId) {
        return {
          ...page,
          blocks: page.blocks.map(block =>
              block.id === blockId
                ? (() => {
                    const legacy = block.visible !== false
                    const currentDesktop = typeof (block as any)?.visibility?.desktop === 'boolean' ? (block as any).visibility.desktop : legacy
                    const currentMobile = typeof (block as any)?.visibility?.mobile === 'boolean' ? (block as any).visibility.mobile : legacy

                    const nextDesktop = viewMode === 'desktop' ? !currentDesktop : currentDesktop
                    const nextMobile = viewMode === 'mobile' ? !currentMobile : currentMobile

                    const nextVisibility = { desktop: nextDesktop, mobile: nextMobile }
                    const nextVisible = nextDesktop || nextMobile

                    return {
                      ...block,
                      visibility: nextVisibility,
                      // Legacy flag stays in sync for older parts of the app/export:
                      // false only when hidden everywhere.
                      visible: nextVisible,
                    }
                  })()
                : block
          )
        }
      }
      return page
    })

    const updatedProject = { ...project, pages: newPages, modified: new Date().toISOString() }
    
    set({ project: updatedProject })
    
    // Автосохранение и добавление в историю
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
    
    const block = newPages.find(p => p.id === currentPageId)?.blocks.find(b => b.id === blockId)
    const legacy = block?.visible !== false
    const isVisibleInMode = (() => {
      if (!block) return true
      const v = (block as any)?.visibility
      const desktop = typeof v?.desktop === 'boolean' ? v.desktop : legacy
      const mobile = typeof v?.mobile === 'boolean' ? v.mobile : legacy
      return viewMode === 'mobile' ? mobile : desktop
    })()
    toast.success(isVisibleInMode ? 'Блок показан' : 'Блок скрыт', { duration: 2000, icon: isVisibleInMode ? '👁️' : '🙈' })
  },

    focusBlockSettingsSection: (blockId, panelTab, section) => {
      set({
        settingsFocus: {
          blockId,
          panelTab,
          section,
          nonce: Date.now(),
        },
      })
    },

  // Добавить в избранное
  addToFavorites: async (blockId: string, name: string) => {
    const { project, currentPageId } = get()
    if (!project || !currentPageId) return

    const currentPage = project.pages.find(p => p.id === currentPageId)
    const block = currentPage?.blocks.find(b => b.id === blockId)
    if (!block) return

    // Захват миниатюры блока
    let thumbnail: string | undefined
    try {
      const blockElement = document.querySelector(`[data-block-id="${blockId}"]`) as HTMLElement
      if (blockElement) {
        const { default: html2canvas } = await import('html2canvas')
        const canvas = await html2canvas(blockElement, {
          scale: 1,
          logging: false,
          backgroundColor: '#ffffff',
          windowWidth: blockElement.scrollWidth,
          windowHeight: blockElement.scrollHeight,
          useCORS: true,
        })
        thumbnail = canvas.toDataURL('image/jpeg', 0.92)
      }
    } catch (e) {
      console.error('Ошибка создания миниатюры:', e)
    }

    const favoriteBlock: FavoriteBlock = {
      id: uuidv4(),
      name,
      type: block.type,
      data: JSON.parse(JSON.stringify(block.data)),
      contentMode: block.contentMode === 'binding' ? 'binding' : 'manual',
      binding: block.binding ? JSON.parse(JSON.stringify(block.binding)) : undefined,
      thumbnail,
      createdAt: new Date().toISOString()
    }

    const updatedProject = {
      ...project,
      favoriteBlocks: [...(project.favoriteBlocks || []), favoriteBlock],
      modified: new Date().toISOString()
    }

    set({ project: updatedProject })
    saveToLocalStorage(updatedProject)
    toast.success(`Сохранено в избранное: ${name}`, { duration: 2000, icon: '⭐' })
  },

  // Удалить из избранного
  removeFromFavorites: (favoriteId: string) => {
    const { project } = get()
    if (!project) return

    const updatedProject = {
      ...project,
      favoriteBlocks: (project.favoriteBlocks || []).filter(f => f.id !== favoriteId),
      modified: new Date().toISOString()
    }

    set({ project: updatedProject })
    saveToLocalStorage(updatedProject)
    toast.success('Удалено из избранного', { duration: 2000, icon: '🗑️' })
  },

  // Добавить блок из избранного
  addBlockFromFavorite: (favoriteId: string) => {
    const { project, currentPageId } = get()
    if (!project || !currentPageId) return

    const favorite = project.favoriteBlocks?.find(f => f.id === favoriteId)
    if (!favorite) return

    const newBlock: Block = {
      id: uuidv4(),
      type: favorite.type,
      version: '1.0.0',
      data: JSON.parse(JSON.stringify(favorite.data)),
      contentMode: favorite.contentMode === 'binding' ? 'binding' : 'manual',
      binding: favorite.binding ? JSON.parse(JSON.stringify(favorite.binding)) : undefined,
      visible: true,
    }

    const newPages = project.pages.map(page => {
      if (page.id === currentPageId) {
        return {
          ...page,
          blocks: [...page.blocks, newBlock]
        }
      }
      return page
    })

    const updatedProject = { ...project, pages: newPages, modified: new Date().toISOString() }
    
    set({ project: updatedProject, selectedBlockId: newBlock.id })
    
    // Автосохранение и добавление в историю
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
    toast.success('Блок добавлен из избранного', { duration: 2000, icon: '⭐' })
  },

  // 🔥 ELEMENT-BASED ARCHITECTURE - новые методы для работы с элементами
  
  /**
   * Выбрать элемент для редактирования
   * Показывает inline toolbar и обновляет PropertiesPanel
   */
  selectElement: (blockId: string, elementId: string) => {
    const { project, currentPageId } = get()
    if (!project || !currentPageId) return

    const currentPage = project.pages.find(p => p.id === currentPageId)
    const block = currentPage?.blocks.find(b => b.id === blockId)
    
    if (!block) return

    // Проверяем, есть ли элементы в блоке (Element-based блоки)
    const elements = (block as any).elements
    if (!elements) {
      console.warn('⚠️ Блок не поддерживает Element-based архитектуру')
      return
    }

    const element = elements[elementId]
    if (!element) {
      console.warn(`⚠️ Элемент ${elementId} не найден в блоке ${blockId}`)
      return
    }

    set({ 
      selectedElement: { blockId, elementId, element },
      selectedBlockId: blockId, // Также выбираем блок
      selectedOverrideElement: null,
    })
    
    console.log(`✅ Выбран элемент: ${elementId} в блоке ${blockId}`, element)
  },

  /**
   * Обновить свойства элемента
   * Использует функцию-updater для типобезопасного обновления
   */
  updateElement: (blockId: string, elementId: string, updater: (element: Element) => Partial<Element>) => {
    const { project, currentPageId } = get()
    if (!project || !currentPageId) return

    const newPages = project.pages.map(page => {
      if (page.id === currentPageId) {
        return {
          ...page,
          blocks: page.blocks.map(block => {
            if (block.id === blockId) {
              const elements = (block as any).elements
              if (!elements || !elements[elementId]) return block

              // Применяем updater к текущему элементу
              const currentElement = elements[elementId]
              const updates = updater(currentElement)
              
              return {
                ...block,
                elements: {
                  ...elements,
                  [elementId]: {
                    ...currentElement,
                    ...updates
                  }
                }
              }
            }
            return block
          })
        }
      }
      return page
    })

    const updatedProject = {
      ...project,
      pages: newPages,
      modified: new Date().toISOString()
    }

    set({ project: updatedProject })
    
    // Автосохранение и добавление в историю
    saveToLocalStorage(updatedProject)
    const { history, historyIndex } = addToHistory(updatedProject, get().history, get().historyIndex)
    set({ history, historyIndex })
    
    console.log(`✅ Обновлён элемент: ${elementId}`)
  },

  /**
   * Снять выделение с элемента
   */
  deselectElement: () => {
    set({ selectedElement: null })
    console.log('✅ Снято выделение с элемента')
  },

  setOverrideElement: (blockId: string, elementKey: string) => {
    set({
      selectedOverrideElement: { blockId, elementKey },
      selectedBlockId: blockId,
      selectedElement: null,
    })
  },

  clearOverrideElement: () => {
    set({ selectedOverrideElement: null })
  },

  // Полный сброс проекта: очищает store и localStorage
  resetProject: () => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch (e) {
      console.error('Ошибка очистки localStorage:', e)
    }
    set({
      project: null,
      currentPageId: null,
      selectedBlockId: null,
      selectedElement: null,
      selectedOverrideElement: null,
      history: [],
      historyIndex: -1
    })
    toast.success('Проект сброшен', { duration: 2000, icon: '🧹' })
  }
}))

