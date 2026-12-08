import { useMemo, useState, useEffect } from 'react'
import JSZip from 'jszip'
import { blockRegistry } from '@core/BlockRegistry'
import { getBlockTriageStatus } from '@core/generatedBlocksTriage'
import type { BlockMeta } from '@/types'
import { useEditorStore } from '@store/editorStore'
import { ensureBlockPreview, getCachedBlockPreview } from '@utils/blockPreviewCache'
import { useAdminStore } from '@store/adminStore'
import { applyBlockAdminOverrides, isMetaHidden } from '@utils/blockAdminOverrides'
import { getUiCategoriesStrict, normalizeCategoryId } from '@core/blockCategories'
import NbIcon from '@components/UI/NbIcon'

interface BlockGalleryModalProps {
  isOpen: boolean
  onClose: () => void
}

const PINNED_BLOCK_IDS = ['menu-magazine-01', 'menu-magazine-02']

const normalizeForSearch = (value: string) => {
  return (value || '')
    .toLowerCase()
    .normalize('NFKD')
    // разные тире/минусы
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    // разделители → пробелы
    .replace(/[_-]+/g, ' ')
    // убираем пунктуацию (оставляем латиницу/цифры/кириллицу/пробелы)
    .replace(/[^a-z0-9а-яё\s]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export default function BlockGalleryModal({ isOpen, onClose }: BlockGalleryModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [availableBlocks, setAvailableBlocks] = useState<BlockMeta[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [previewById, setPreviewById] = useState<Record<string, string>>({})
  const [generatingById, setGeneratingById] = useState<Record<string, boolean>>({})
  const [isExporting, setIsExporting] = useState(false)
  const [exportStatus, setExportStatus] = useState<string | null>(null)

  const { project, currentPageId, blockAddTargetPageId, setBlockAddTargetPageId, addBlock } = useEditorStore()
  const adminState = useAdminStore((s) => s.state)

  // Загружаем блоки из реестра
  useEffect(() => {
    if (!isOpen) return

    let cancelled = false

    // Если часть блоков уже загружена (например, модалку уже открывали) — покажем сразу.
    const immediate = blockRegistry.getAllBlocks()
    if (immediate.length) {
      const next = immediate
        .map((b) => applyBlockAdminOverrides(b, adminState))
        .filter((b) => !isMetaHidden(b, adminState))
      setAvailableBlocks(next)
      setIsLoading(false)
    } else {
      setIsLoading(true)
    }

    blockRegistry.loadAllBlockMetas().then((blocks) => {
      if (cancelled) return
      const next = blocks
        .map((b) => applyBlockAdminOverrides(b, adminState))
        .filter((b) => !isMetaHidden(b, adminState))
      setAvailableBlocks(next)
      setIsLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [isOpen, adminState])

  // Мгновенно подставляем закешированные превью (если они уже есть)
  useEffect(() => {
    if (!isOpen || !availableBlocks.length) return

    const next: Record<string, string> = {}
    for (const b of availableBlocks) {
      const cached = getCachedBlockPreview(b.id)
      if (cached) next[b.id] = cached
    }

    if (Object.keys(next).length) {
      setPreviewById(prev => ({ ...next, ...prev }))
    }
  }, [isOpen, availableBlocks])

  const triageVisibleBlocks = useMemo(() => {
    return availableBlocks.filter((block) => {
      const status = getBlockTriageStatus(block.id)
      if (status === 'DELETE') return false

      // В библиотеке блоков не показываем triage-архив по умолчанию.
      // Новые/неразмеченные блоки не должны «пропадать».
      if (status === 'KEEP') return true
      if (status === 'UNKNOWN') return true
      if (block.isNew) return true
      return false
    })
  }, [availableBlocks])

  const filteredBlocks = useMemo(() => {
    const q = normalizeForSearch(searchQuery)
    const base = triageVisibleBlocks.filter((block) => {
      const matchesCategory = !selectedCategory || normalizeCategoryId((block as any).category) === selectedCategory
      if (!q) return matchesCategory

      const haystack = normalizeForSearch(
        [block.id, block.name, block.description ?? '', block.category ?? ''].join(' ')
      )
      const matchesSearch = haystack.includes(q)
      return matchesCategory && matchesSearch
    })
    const shouldPin = !selectedCategory || selectedCategory === 'menu'
    if (!shouldPin) return base

    // Пинним меню-блоки вверху (остальных не пересортировываем)
    return [...base].sort((a, b) => {
      const ai = PINNED_BLOCK_IDS.indexOf(a.id)
      const bi = PINNED_BLOCK_IDS.indexOf(b.id)
      const ap = ai !== -1
      const bp = bi !== -1
      if (ap && bp) return ai - bi
      if (ap) return -1
      if (bp) return 1
      return 0
    })
  }, [triageVisibleBlocks, selectedCategory, searchQuery])

  const categories = useMemo(() => {
    return getUiCategoriesStrict()
  }, [])

  // Генерируем превью последовательно (с приоритетом текущего фильтра)
  useEffect(() => {
    if (!isOpen || !availableBlocks.length) return

    let cancelled = false

    const requestIdle: ((cb: () => void) => any) = (cb) => {
      const w = window as any
      if (typeof w.requestIdleCallback === 'function') return w.requestIdleCallback(cb, { timeout: 600 })
      return window.setTimeout(cb, 0)
    }

    const cancelIdle: ((id: any) => void) = (id) => {
      const w = window as any
      if (typeof w.cancelIdleCallback === 'function') return w.cancelIdleCallback(id)
      window.clearTimeout(id)
    }

    let idleHandle: any

    const run = async () => {
      const MAX_AUTO_PREVIEWS = 24
      const queue = filteredBlocks.slice(0, MAX_AUTO_PREVIEWS)

      for (const b of queue) {
        if (cancelled) return

        const already = getCachedBlockPreview(b.id) || b.preview
        if (already) continue

        setGeneratingById(prev => (prev[b.id] ? prev : { ...prev, [b.id]: true }))

        try {
          const dataUrl = await ensureBlockPreview(b.id)
          if (cancelled) return
          if (dataUrl) setPreviewById(prev => ({ ...prev, [b.id]: dataUrl }))
        } finally {
          if (!cancelled) {
            setGeneratingById(prev => {
              if (!prev[b.id]) return prev
              const next = { ...prev }
              delete next[b.id]
              return next
            })
          }
        }

        // маленькая пауза, чтобы не подвесить UI
        await new Promise<void>((resolve) => setTimeout(() => resolve(), 16))
      }
    }

    idleHandle = requestIdle(() => {
      void run()
    })

    return () => {
      cancelled = true
      if (idleHandle) cancelIdle(idleHandle)
    }
  }, [isOpen, availableBlocks, filteredBlocks])

  const handleSelectBlock = async (blockId: string) => {
    await addBlock(blockId)
    onClose()
  }

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const dataUrlToZipFile = (zip: JSZip, blockId: string, dataUrl: string) => {
    const match = /^data:([^;]+);base64,(.*)$/i.exec(dataUrl)
    if (!match) return

    const mime = match[1].toLowerCase()
    const base64 = match[2]

    const ext = mime.includes('png') ? 'png' : 'jpg'
    zip.file(`screenshots/${blockId}.${ext}`, base64, { base64: true })
  }

  const handleExportPreviewsZip = async () => {
    if (isExporting) return
    setIsExporting(true)
    setExportStatus('Подготовка…')

    try {
      const blocks = availableBlocks
      if (!blocks.length) {
        setExportStatus('Нет блоков для экспорта')
        return
      }

      const zip = new JSZip()
      const total = blocks.length
      let done = 0

      for (const b of blocks) {
        setExportStatus(`Генерирую превью: ${++done}/${total} — ${b.id}`)

        // 1) Пытаемся взять из кэша
        const cached = getCachedBlockPreview(b.id)
        const dataUrl = cached || (await ensureBlockPreview(b.id))

        if (dataUrl) {
          dataUrlToZipFile(zip, b.id, dataUrl)
        }

        await new Promise<void>((resolve) => setTimeout(() => resolve(), 30))
      }

      setExportStatus('Собираю ZIP…')
      const blob = await zip.generateAsync({ type: 'blob' })
      const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
      downloadBlob(blob, `block-previews-${ts}.zip`)
      setExportStatus('Готово: ZIP скачан')
    } catch (e) {
      console.error(e)
      setExportStatus('Ошибка экспорта превью (см. консоль)')
    } finally {
      setIsExporting(false)
      // Спрячем статус через пару секунд
      window.setTimeout(() => setExportStatus(null), 3500)
    }
  }

  if (!isOpen) return null

  const totalBlocksCount = triageVisibleBlocks.length

  return (
    <div className="fixed inset-0 z-[100000] flex">
      {/* Overlay */}
      <div 
        className="absolute inset-0 bg-night/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal - Fullscreen */}
      <div className="relative bg-white w-full h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-light-gray bg-white shrink-0">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-heading font-bold text-night">Дизайн-блок</h2>
              <span className="text-sm text-slate hidden sm:inline">Выберите блок для добавления</span>
            </div>

            {project?.pages?.length ? (
              <div className="hidden lg:flex items-center gap-2">
                <span className="text-xs font-semibold text-slate">В СТРАНИЦУ:</span>
                <select
                  className="px-3 py-2 border border-light-gray rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pine"
                  value={blockAddTargetPageId || currentPageId || project.pages[0]?.id}
                  onChange={(e) => setBlockAddTargetPageId(e.target.value)}
                >
                  {project.pages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}{p.id === currentPageId ? ' (текущая)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            {/* Total blocks counter */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-2 bg-pine/10 text-pine rounded-lg text-sm font-medium">
              <NbIcon icon="fa-cube" className="w-4 h-4" />
              <span>Всего {totalBlocksCount} блоков</span>
            </div>

            <button
              type="button"
              onClick={() => void handleExportPreviewsZip()}
              disabled={isExporting || isLoading || !availableBlocks.length}
              className={
                `px-3 py-2 rounded-lg text-sm transition border hidden lg:flex items-center ` +
                (isExporting || isLoading || !availableBlocks.length
                  ? 'border-light-gray text-slate bg-light-gray/40 cursor-not-allowed'
                  : 'border-light-gray text-night hover:bg-light-gray/60')
              }
              title="Сгенерировать превью всех блоков и скачать ZIP (screenshots/<id>.jpg)"
            >
              <NbIcon
                icon={isExporting ? 'fa-spinner' : 'fa-file-arrow-down'}
                className={`w-4 h-4 mr-2 ${isExporting ? 'animate-spin' : ''}`}
              />
              Экспорт превью
            </button>

            <button
              onClick={onClose}
              className="p-2 hover:bg-light-gray rounded-lg transition text-slate hover:text-night"
            >
              <NbIcon icon="fa-times" className="w-5 h-5" />
            </button>
          </div>
        </div>

        {exportStatus ? (
          <div className="px-6 py-3 border-b border-light-gray bg-snow text-sm text-slate shrink-0">
            {exportStatus}
            <span className="ml-2 text-xs text-slate/70">
              (распакуй в <b>fotos/screenshots</b> и запусти <b>npm run deploy</b>)
            </span>
          </div>
        ) : null}

        {/* Main content - Sidebar + Grid */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left Sidebar - Categories */}
          <div className="w-64 shrink-0 border-r border-light-gray bg-snow/50 flex flex-col overflow-hidden">
            {/* Search */}
            <div className="p-4 border-b border-light-gray">
              <div className="relative">
                <NbIcon icon="fa-search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Поиск по id/названию/описанию..."
                  className="w-full pl-9 pr-8 py-2.5 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine text-sm bg-white"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate hover:text-night"
                  >
                    <NbIcon icon="fa-times-circle" className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Categories List */}
            <div className="flex-1 overflow-y-auto py-2">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 text-left text-sm font-medium transition
                  ${!selectedCategory 
                    ? 'bg-pine/10 text-pine border-l-4 border-pine' 
                    : 'text-slate hover:bg-light-gray/50 border-l-4 border-transparent'
                  }
                `}
              >
                <NbIcon icon="fa-th-large" className="w-5 h-5" />
                <span>Все блоки</span>
                <span className="ml-auto text-xs bg-light-gray/80 px-2 py-0.5 rounded-full">{totalBlocksCount}</span>
              </button>
              {categories.map(cat => {
                const catCount = availableBlocks.filter(b => normalizeCategoryId((b as any).category) === cat.id).length
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id === selectedCategory ? null : cat.id)}
                    className={`
                      w-full flex items-center gap-3 px-4 py-3 text-left text-sm font-medium transition
                      ${selectedCategory === cat.id
                        ? 'bg-pine/10 text-pine border-l-4 border-pine'
                        : 'text-slate hover:bg-light-gray/50 border-l-4 border-transparent'
                      }
                    `}
                  >
                    <NbIcon icon={(cat as any).faIcon} className="w-5 h-5" />
                    <span className="flex-1 min-w-0">
                      <span className="block truncate">{cat.name}</span>
                      <span className="block text-[10px] leading-4 text-slate/60 truncate">{cat.id}</span>
                    </span>
                    <span className="ml-auto text-xs bg-light-gray/80 px-2 py-0.5 rounded-full">{catCount}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right Content - Blocks Grid */}
          <div className="flex-1 overflow-y-auto p-6 bg-snow/30">
            {/* Quick action */}
            <div className="sticky top-0 z-20 -mx-6 px-6 pb-4 bg-snow/30 backdrop-blur supports-[backdrop-filter]:bg-snow/60">
              <button
                type="button"
                onClick={() => handleSelectBlock('design-block-01')}
                className="w-full rounded-2xl p-[1px] bg-gradient-to-r from-pine via-emerald-600 to-night shadow-sm hover:shadow-nordic-lg transition"
                title="Добавить секцию “Дизайн блок” (Zero)"
              >
                <div className="w-full rounded-2xl bg-white px-5 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-pine/10 text-pine flex items-center justify-center">
                      <NbIcon icon="fa-pen-ruler" className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <div className="text-base font-semibold text-night">+ Дизайн блок</div>
                      <div className="text-[11px] text-slate">Секция с нуля • адаптив 768/480</div>
                    </div>
                  </div>
                  <div className="text-pine text-sm font-semibold">Создать</div>
                </div>
              </button>
            </div>

            {isLoading ? (
              <div className="text-center py-20">
                <NbIcon icon="fa-spinner" className="w-12 h-12 text-pine mb-4 mx-auto animate-spin" />
                <p className="text-slate text-lg">Загрузка блоков...</p>
              </div>
            ) : filteredBlocks.length === 0 ? (
              <div className="text-center py-20">
                <NbIcon icon="fa-inbox" className="w-12 h-12 text-slate/30 mb-4 mx-auto" />
                <p className="text-slate text-lg">Блоки не найдены</p>
                <p className="text-slate/60 text-sm mt-2">Попробуйте изменить фильтры или поиск</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredBlocks.map(block => (
                  (() => {
                    const rawCategory = String((block as any).category || '')
                    return (
                      <div
                        key={block.id}
                        onClick={() => handleSelectBlock(block.id)}
                        className={
                          'bg-white rounded-xl p-4 transition group border border-light-gray ' +
                          'cursor-pointer hover:shadow-nordic-lg hover:border-pine'
                        }
                      >
                        <div className="relative aspect-[16/10] bg-gradient-to-br from-light-gray to-snow rounded-lg mb-3 overflow-hidden flex items-center justify-center text-4xl text-slate/30 group-hover:text-pine/50 transition">
                          {(() => {
                            const cached = previewById[block.id] || getCachedBlockPreview(block.id)
                            const src = cached || block.preview

                            if (src) {
                              return <img src={src} alt={block.name} className="absolute inset-0 w-full h-full object-cover object-top" />
                            }

                            return <NbIcon icon="fa-cube" className="w-10 h-10" />
                          })()}

                          {generatingById[block.id] ? (
                            <div className="absolute inset-0 bg-night/10 backdrop-blur-[1px] flex items-center justify-center">
                              <div className="px-3 py-1.5 rounded-lg bg-white/85 text-night text-xs font-medium shadow">
                                Генерация превью…
                              </div>
                            </div>
                          ) : null}

                        </div>
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div className="min-w-0">
                            <div className="text-[10px] leading-4 text-slate/60 truncate">{rawCategory || '—'}</div>
                            <h4 className="font-semibold text-sm group-hover:text-pine transition line-clamp-2">
                              {block.name}
                            </h4>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {(block as any).isNew ? (
                              <span className="px-1.5 py-0.5 bg-pine/10 text-pine text-[10px] font-bold rounded">NEW</span>
                            ) : null}
                            {(block as any).isPopular ? (
                              <span className="px-1.5 py-0.5 bg-night/10 text-night text-[10px] font-bold rounded">POPULAR</span>
                            ) : null}
                          </div>
                        </div>
                        <p className="text-xs text-slate line-clamp-2">{block.description}</p>
                      </div>
                    )
                  })()
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
