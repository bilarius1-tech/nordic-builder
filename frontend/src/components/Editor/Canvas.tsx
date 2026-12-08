import { useEditorStore } from '@store/editorStore'
import { useState, useEffect, useRef } from 'react'
import BlockGalleryModal from '@components/Gallery/BlockGalleryModal'
import { blockRegistry } from '@core/BlockRegistry'
import { useDesignBlock01UiStore } from '@/blocks/design-block-01/uiStore'
import NbIcon from '@components/UI/NbIcon'
import InlineElementOverridesPopover from '@components/Overrides/InlineElementOverridesPopover'
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'
import CanvasInteractivityRuntime from '@/components/Editor/CanvasInteractivityRuntime'
import { useMediaGalleryStore } from '@store/mediaGalleryStore'
import { SectionBackgroundMediaLayer } from '@/blocks/_shared/SectionBackgroundMediaLayer'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import BlockRuntimeRenderer from '@/components/BlockRuntime/BlockRuntimeRenderer'

function getByPath(obj: any, path: string): any {
  const parts = String(path || '').split('.').filter(Boolean)
  let cur: any = obj
  for (const p of parts) {
    if (cur == null) return undefined
    const key: any = /^[0-9]+$/.test(p) ? Number(p) : p
    cur = cur?.[key]
  }
  return cur
}

function setByPath(obj: any, path: string, value: any): any {
  const parts = String(path || '').split('.').filter(Boolean)
  if (!parts.length) return obj

  const root = Array.isArray(obj) ? [...obj] : { ...(obj && typeof obj === 'object' ? obj : {}) }
  let cur: any = root

  for (let i = 0; i < parts.length; i++) {
    const raw = parts[i]
    const key: any = /^[0-9]+$/.test(raw) ? Number(raw) : raw
    const isLast = i === parts.length - 1

    if (isLast) {
      cur[key] = value
      break
    }

    const nextRaw = cur?.[key]
    const nextSeg = parts[i + 1]
    const shouldBeArray = /^[0-9]+$/.test(String(nextSeg || ''))

    const next =
      nextRaw == null
        ? (shouldBeArray ? [] : {})
        : Array.isArray(nextRaw)
          ? [...nextRaw]
          : { ...(nextRaw && typeof nextRaw === 'object' ? nextRaw : {}) }
    cur[key] = next
    cur = next
  }

  return root
}

function getMediaUrl(cur: any): string {
  if (!cur) return ''
  if (typeof cur === 'string') return cur
  if (typeof cur === 'object') {
    const v: any = cur
    if (typeof v.src === 'string') return v.src
    if (typeof v.url === 'string') return v.url
    if (typeof v.href === 'string') return v.href
  }
  return ''
}

function setMediaUrlPreservingShape(cur: any, url: string): any {
  if (!cur) return url
  if (typeof cur === 'string') return url
  if (typeof cur === 'object') {
    const v: any = cur
    if (typeof v.src === 'string' || 'src' in v) return { ...v, src: url }
    if (typeof v.url === 'string' || 'url' in v) return { ...v, url }
    if (typeof v.href === 'string' || 'href' in v) return { ...v, href: url }
  }
  return url
}

function inferIconStyleFromRef(iconRef: string): string {
  const raw = String(iconRef || '').trim()
  if (!raw) return 'lucide'
  if (raw.startsWith('lucide:')) return 'lucide'
  if (raw.startsWith('fa-') || /\bfa-/.test(raw)) return 'fas'
  if (raw.startsWith('nb-asset://') || /^data:image\//i.test(raw) || /\.svg(?:[?#].*)?$/i.test(raw)) return 'svg'
  if (raw.startsWith('svg:')) return 'svg'
  return 'lucide'
}

type MediaPickEvent = {
  target: EventTarget | null
  preventDefault: () => void
  stopPropagation: () => void
}

function findBlockById(project: any, currentPageId: string | null, blockId: string): any | null {
  if (!project || !blockId) return null
  const globalHeader = (project as any)?.settings?.globalHeaderBlock
  if (globalHeader && globalHeader.id === blockId) return globalHeader
  const globalFooter = (project as any)?.settings?.globalFooterBlock
  if (globalFooter && globalFooter.id === blockId) return globalFooter

  const page = (project.pages || []).find((p: any) => p?.id === currentPageId)
  const found = page?.blocks?.find((b: any) => b?.id === blockId)
  return found || null
}

function tryHandleCanvasMediaPickClick(args: {
  event: MediaPickEvent
  blockId: string
  blockData: any
  selectBlock: (id: string) => void
  updateBlock: (id: string, nextData: any) => void
  openImagePicker: (value: string, onSelect: (url: string) => void) => void
  openFilePicker: (value: string, onSelect: (url: string) => void) => void
  openIconPicker: (
    icon: string,
    style: string,
    color: string,
    onSelect: (icon: string, style: string, color: string, size?: number | null) => void,
    size?: number,
  ) => void
}): boolean {
  const t = args.event.target as HTMLElement | null
  const el = t?.closest?.('[data-nb-media-path][data-nb-media-kind]') as HTMLElement | null
  if (!el) return false

  const path = String(el.getAttribute('data-nb-media-path') || '').trim()
  const kind = String(el.getAttribute('data-nb-media-kind') || '').trim()
  if (!path || !kind) return false

  args.event.preventDefault()
  args.event.stopPropagation()
  args.selectBlock(args.blockId)

  const cur = getByPath(args.blockData, path)

  if (kind === 'image') {
    const currentUrl = getMediaUrl(cur)
    args.openImagePicker(String(currentUrl || ''), (url) => {
      const nextValue = setMediaUrlPreservingShape(cur, url)
      args.updateBlock(args.blockId, setByPath(args.blockData, path, nextValue))
    })
    return true
  }

  if (kind === 'file') {
    const currentUrl = getMediaUrl(cur)
    args.openFilePicker(String(currentUrl || ''), (url) => {
      const nextValue = setMediaUrlPreservingShape(cur, url)
      args.updateBlock(args.blockId, setByPath(args.blockData, path, nextValue))
    })
    return true
  }

  if (kind === 'icon') {
    const shouldWriteObject = !!cur && typeof cur === 'object'
    const v = shouldWriteObject ? (cur as any) : {}
    const icon = shouldWriteObject ? String(v?.icon || 'fa-star') : String(cur || 'fa-star')
    const style = shouldWriteObject ? String(v?.style || inferIconStyleFromRef(icon) || 'fas') : inferIconStyleFromRef(icon)
    const color = shouldWriteObject ? String(v?.color || '#2C5F2D') : '#2C5F2D'
    const size = shouldWriteObject && typeof v?.size === 'number' ? (v.size as number) : undefined

    args.openIconPicker(
      icon,
      style,
      color,
      (nextIcon, nextStyle, nextColor, nextSize) => {
        if (!shouldWriteObject) {
          // Preserve string storage for legacy blocks (e.g. `lucide:star` or `nb-asset://...`).
          args.updateBlock(args.blockId, setByPath(args.blockData, path, String(nextIcon || '')))
          return
        }

        const base: any = { icon: nextIcon, style: nextStyle, color: nextColor }
        if (nextSize === null) {
          args.updateBlock(args.blockId, setByPath(args.blockData, path, base))
          return
        }
        if (typeof nextSize === 'number') {
          args.updateBlock(args.blockId, setByPath(args.blockData, path, { ...base, size: nextSize }))
          return
        }
        if (typeof size === 'number') {
          args.updateBlock(args.blockId, setByPath(args.blockData, path, { ...base, size }))
          return
        }
        args.updateBlock(args.blockId, setByPath(args.blockData, path, base))
      },
      size,
    )

    return true
  }

  return false
}

export default function Canvas() {
  const {
    project,
    currentPageId,
    blockAddTargetPageId,
    setCurrentPage,
    selectedBlockId,
    removeBlock,
    setBlockAddInsertAfterBlockId,
  } = useEditorStore()
  const [isGalleryOpen, setIsGalleryOpen] = useState(false)
  const viewMode = project?.viewMode || 'desktop'

  // Global (capture phase) media picker: works even when inner elements stopPropagation().
  useEffect(() => {
    const onClickCapture = (e: MouseEvent) => {
      try {
        const t = e.target as HTMLElement | null
        const mediaEl = t?.closest?.('[data-nb-media-path][data-nb-media-kind]') as HTMLElement | null
        if (!mediaEl) return

        const blockEl = mediaEl.closest?.('[data-block-id]') as HTMLElement | null
        const blockId = String(blockEl?.getAttribute('data-block-id') || '').trim()
        if (!blockId) return

        const state = useEditorStore.getState()
        const proj = state.project
        const currentId = state.currentPageId
        const block = findBlockById(proj as any, currentId, blockId)
        if (!block) return

            // Если блок скрыт в текущем viewMode — не даём открывать media-pick.
            // В этом режиме клик должен только выделять блок, чтобы его можно было «показать» обратно.
            const viewMode = (proj as any)?.viewMode || 'desktop'
            const legacyVisible = block?.visible !== false
            const v = (block as any)?.visibility
            const desktopVisible = typeof v?.desktop === 'boolean' ? v.desktop : legacyVisible
            const mobileVisible = typeof v?.mobile === 'boolean' ? v.mobile : legacyVisible
            const isVisibleInView = viewMode === 'mobile' ? mobileVisible : desktopVisible
            if (!isVisibleInView) return

        const media = useMediaGalleryStore.getState()
        const handled = tryHandleCanvasMediaPickClick({
          event: e as any,
          blockId,
          blockData: block.data,
          selectBlock: state.selectBlock,
          updateBlock: state.updateBlock,
          openImagePicker: media.openImagePicker,
          openFilePicker: media.openFilePicker,
          openIconPicker: media.openIconPicker,
        })

        if (handled) {
          // Prevent React onClick handlers from firing (they're bubble-phase delegated).
          e.preventDefault()
          e.stopPropagation()
        }
      } catch {
        // ignore
      }
    }

    window.addEventListener('click', onClickCapture, true)
    return () => window.removeEventListener('click', onClickCapture, true)
  }, [])

  // Предзагрузка известных блоков
  useEffect(() => {
    blockRegistry.loadBlock('hero-magazine-01')
  }, [])

  const currentPage = project?.pages.find(p => p.id === currentPageId)
  const targetPageId = blockAddTargetPageId || currentPageId
  const targetPage = project?.pages.find((p) => p.id === targetPageId) || null
  const isAddingToCurrentPage = !!currentPageId && targetPageId === currentPageId

  const globalHeaderBlock = (project as any)?.settings?.globalHeaderBlock
  const globalFooterBlock = (project as any)?.settings?.globalFooterBlock
  
  const pageBlocks = currentPage?.blocks || []

  if (!currentPage) {
    return <div className="flex-1 flex items-center justify-center">
      <p className="text-slate">Страница не найдена</p>
    </div>
  }

  if (pageBlocks.length === 0) {
    return (
      <>
        <main data-view-mode={viewMode} className="flex-1 min-w-0 bg-light-gray overflow-y-auto nb-scrollbar-thin py-6 px-3 sm:px-4">
          <div
            className={`mx-auto transition-all ${
              viewMode === 'mobile' ? 'max-w-[375px]' : 'max-w-[1600px]'
            } relative`}
            data-nb-canvas-root
          >
            {globalHeaderBlock && (
              <>
                {(() => {
                  const legacy = globalHeaderBlock?.visible !== false
                  const v = globalHeaderBlock?.visibility
                  const desktop = typeof v?.desktop === 'boolean' ? v.desktop : legacy
                  const mobile = typeof v?.mobile === 'boolean' ? v.mobile : legacy
                  const isVisibleInView = viewMode === 'mobile' ? mobile : desktop

                  return (
                    <div className={`relative ${!isVisibleInView ? 'opacity-60' : ''}`} data-block-id={globalHeaderBlock.id}>
                      <GlobalHeaderPreview block={globalHeaderBlock} />
                      {!isVisibleInView ? (
                        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                          <div className="px-3 py-1 rounded-lg bg-white/90 border border-light-gray text-xs font-semibold text-slate shadow-sm">
                            Скрыт
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )
                })()}

                {viewMode !== 'mobile' && selectedBlockId === globalHeaderBlock.id && (
                  <div className="mt-2 mb-6 flex justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        if (confirm('Удалить глобальное меню?')) removeBlock(globalHeaderBlock.id)
                      }}
                      className="px-3 py-2 rounded-lg bg-white border border-light-gray shadow-sm text-sm text-red-700 hover:bg-red-50 hover:border-red-200 transition"
                      title="Удалить глобальное меню"
                    >
                      <NbIcon icon="fa-trash" className="w-4 h-4 mr-2 inline-block" />
                      Удалить глобальное меню
                    </button>
                  </div>
                )}

                {/* spacing below header in empty-page state */}
                <div className="h-4" />
              </>
            )}

            <div className="text-center max-w-md mx-auto py-10">
              <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-nordic">
                <NbIcon icon="fa-cubes" className="w-10 h-10 text-slate" />
              </div>
              <h3 className="text-2xl font-heading font-semibold text-night mb-3">Тут почему-то пусто</h3>
              <p className="text-slate mb-6">У вас еще нет ни одного блока, создайте первый блок, кликнув по кнопке</p>
              <button
                onClick={() => {
                  setBlockAddInsertAfterBlockId(null)
                  setIsGalleryOpen(true)
                }}
                className="btn btn-primary"
              >
                <NbIcon icon="fa-plus" className="w-4 h-4 mr-2 inline-block" />
                Выбрать блок
              </button>

              {targetPage && targetPage.id !== currentPageId && (
                <div className="mt-3 text-xs text-slate">
                  Блоки добавятся в:{' '}
                  <button
                    type="button"
                    onClick={() => setCurrentPage(targetPage.id)}
                    className="font-semibold text-night hover:text-pine underline underline-offset-2"
                    title="Открыть страницу-цель добавления блоков"
                  >
                    {targetPage.name}
                  </button>
                </div>
              )}
            </div>

            {globalFooterBlock && (
              <div className="mt-10">
                {viewMode !== 'mobile' && selectedBlockId === globalFooterBlock.id && (
                  <div className="mb-2 flex justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        if (confirm('Удалить глобальный подвал?')) removeBlock(globalFooterBlock.id)
                      }}
                      className="px-3 py-2 rounded-lg bg-white border border-light-gray shadow-sm text-sm text-red-700 hover:bg-red-50 hover:border-red-200 transition"
                      title="Удалить глобальный подвал"
                    >
                      <NbIcon icon="fa-trash" className="w-4 h-4 mr-2 inline-block" />
                      Удалить глобальный подвал
                    </button>
                  </div>
                )}

                {(() => {
                  const legacy = globalFooterBlock?.visible !== false
                  const v = globalFooterBlock?.visibility
                  const desktop = typeof v?.desktop === 'boolean' ? v.desktop : legacy
                  const mobile = typeof v?.mobile === 'boolean' ? v.mobile : legacy
                  const isVisibleInView = viewMode === 'mobile' ? mobile : desktop

                  return (
                    <div className={`relative ${!isVisibleInView ? 'opacity-60' : ''}`} data-block-id={globalFooterBlock.id}>
                      <GlobalFooterPreview block={globalFooterBlock} />
                      {!isVisibleInView ? (
                        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                          <div className="px-3 py-1 rounded-lg bg-white/90 border border-light-gray text-xs font-semibold text-slate shadow-sm">
                            Скрыт
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )
                })()}
              </div>
            )}
          </div>
        </main>

        <CanvasInteractivityRuntime />

        {/* Mobile: always-visible add button */}
        <button
          type="button"
          onClick={() => {
            setBlockAddInsertAfterBlockId(null)
            setIsGalleryOpen(true)
          }}
          className="sm:hidden fixed bottom-4 right-4 z-[75] w-14 h-14 rounded-full bg-pine text-white shadow-nordic-lg flex items-center justify-center hover:bg-pine/90 transition"
          aria-label="Добавить блок"
          title="Добавить блок"
        >
          <NbIcon icon="fa-plus" className="w-5 h-5" />
        </button>

        <BlockGalleryModal
          isOpen={isGalleryOpen}
          onClose={() => {
            setIsGalleryOpen(false)
            setBlockAddInsertAfterBlockId(null)
          }}
        />
      </>
    )
  }

  return (
    <>
      <main data-view-mode={viewMode} className="flex-1 min-w-0 bg-light-gray overflow-y-auto nb-scrollbar-thin py-6 px-3 sm:px-4">
        <div className={`mx-auto transition-all ${
          viewMode === 'mobile' ? 'max-w-[375px]' : 'max-w-[1600px]'
        } relative`} data-nb-canvas-root>
          {globalHeaderBlock && (
            <>
              {(() => {
                const legacy = globalHeaderBlock?.visible !== false
                const v = globalHeaderBlock?.visibility
                const desktop = typeof v?.desktop === 'boolean' ? v.desktop : legacy
                const mobile = typeof v?.mobile === 'boolean' ? v.mobile : legacy
                const isVisibleInView = viewMode === 'mobile' ? mobile : desktop

                return (
                  <div className={`relative ${!isVisibleInView ? 'opacity-60' : ''}`} data-block-id={globalHeaderBlock.id}>
                    <GlobalHeaderPreview block={globalHeaderBlock} />
                    {!isVisibleInView ? (
                      <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                        <div className="px-3 py-1 rounded-lg bg-white/90 border border-light-gray text-xs font-semibold text-slate shadow-sm">
                          Скрыт
                        </div>
                      </div>
                    ) : null}
                  </div>
                )
              })()}

              {viewMode !== 'mobile' && selectedBlockId === globalHeaderBlock.id && (
                <div className="mt-2 mb-2 flex justify-end">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      if (confirm('Удалить глобальное меню?')) removeBlock(globalHeaderBlock.id)
                    }}
                    className="px-3 py-2 rounded-lg bg-white border border-light-gray shadow-sm text-sm text-red-700 hover:bg-red-50 hover:border-red-200 transition"
                    title="Удалить глобальное меню"
                  >
                    <NbIcon icon="fa-trash" className="w-4 h-4 mr-2 inline-block" />
                    Удалить глобальное меню
                  </button>
                </div>
              )}
            </>
          )}
          {/* Индикатор целевой страницы если отличается от текущей */}
          {targetPage && targetPage.id !== currentPageId && (
            <div className="flex items-center justify-center gap-3 mb-4">
              <button
                type="button"
                onClick={() => setCurrentPage(targetPage.id)}
                className="relative z-20 px-3 py-2 rounded-full bg-white border border-light-gray shadow-sm text-xs text-slate hover:text-night hover:border-pine/40 transition"
                title="Блоки добавляются в другую страницу — кликните для перехода"
              >
                <span className="font-semibold text-night">Добавляем в:</span> {targetPage.name}
                <NbIcon icon="fa-arrow-right" className="w-4 h-4 ml-2 text-slate inline-block" />
              </button>
            </div>
          )}

          <div className="relative">
            {pageBlocks.map((block, index) => (
              <div key={block.id} className="relative group/block">
                <BlockPreview block={block} index={index} />
                {/* Кнопка добавления на границе между блоками (поверх) */}
                {index < pageBlocks.length - 1 && (
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-0 translate-y-1/2 z-20 opacity-0 group-hover/block:opacity-100 transition-opacity">
                    <div className="relative">
                      <button
                        onClick={() => {
                          setBlockAddInsertAfterBlockId(isAddingToCurrentPage ? block.id : null)
                          setIsGalleryOpen(true)
                        }}
                        className="global-button global-button--fab"
                        title="Добавить блок"
                      >
                        <NbIcon icon="fa-plus" className="w-5 h-5" />
                      </button>

                      {targetPage && targetPage.id !== currentPageId && (
                        <button
                          type="button"
                          onClick={() => setCurrentPage(targetPage.id)}
                          className="absolute left-1/2 -translate-x-1/2 top-full mt-2 px-2 py-1 rounded-full bg-white border border-light-gray shadow-sm text-[11px] text-slate hover:text-night hover:border-pine/40 transition whitespace-nowrap"
                          title="Блоки добавляются в другую страницу — кликните для перехода"
                        >
                          <span className="font-semibold text-night">В:</span> {targetPage.name}
                          <NbIcon icon="fa-arrow-right" className="w-4 h-4 ml-2 text-slate inline-block" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
            {/* Кнопка добавления после последнего блока */}

          <InlineElementOverridesPopover />
            {pageBlocks.length > 0 && (
              <div className="flex justify-center mt-0 relative z-20">
                <div className="relative -translate-y-1/2">
                  <button
                    onClick={() => {
                      const last = pageBlocks[pageBlocks.length - 1]
                      setBlockAddInsertAfterBlockId(isAddingToCurrentPage ? (last?.id || null) : null)
                      setIsGalleryOpen(true)
                    }}
                    className="global-button global-button--fab"
                    title="Добавить блок"
                  >
                    <NbIcon icon="fa-plus" className="w-5 h-5" />
                  </button>

                  {targetPage && targetPage.id !== currentPageId && (
                    <button
                      type="button"
                      onClick={() => setCurrentPage(targetPage.id)}
                      className="absolute left-1/2 -translate-x-1/2 top-full mt-2 px-2 py-1 rounded-full bg-white border border-light-gray shadow-sm text-[11px] text-slate hover:text-night hover:border-pine/40 transition whitespace-nowrap"
                      title="Блоки добавляются в другую страницу — кликните для перехода"
                    >
                      <span className="font-semibold text-night">В:</span> {targetPage.name}
                      <NbIcon icon="fa-arrow-right" className="w-4 h-4 ml-2 text-slate inline-block" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {globalFooterBlock && (
              <div className="mt-6">
                {viewMode !== 'mobile' && selectedBlockId === globalFooterBlock.id && (
                  <div className="mb-2 flex justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        if (confirm('Удалить глобальный подвал?')) removeBlock(globalFooterBlock.id)
                      }}
                      className="px-3 py-2 rounded-lg bg-white border border-light-gray shadow-sm text-sm text-red-700 hover:bg-red-50 hover:border-red-200 transition"
                      title="Удалить глобальный подвал"
                    >
                      <NbIcon icon="fa-trash" className="w-4 h-4 mr-2 inline-block" />
                      Удалить глобальный подвал
                    </button>
                  </div>
                )}
                {(() => {
                  const legacy = globalFooterBlock?.visible !== false
                  const v = globalFooterBlock?.visibility
                  const desktop = typeof v?.desktop === 'boolean' ? v.desktop : legacy
                  const mobile = typeof v?.mobile === 'boolean' ? v.mobile : legacy
                  const isVisibleInView = viewMode === 'mobile' ? mobile : desktop

                  return (
                    <div className={`relative ${!isVisibleInView ? 'opacity-60' : ''}`} data-block-id={globalFooterBlock.id}>
                      <GlobalFooterPreview block={globalFooterBlock} />
                      {!isVisibleInView ? (
                        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                          <div className="px-3 py-1 rounded-lg bg-white/90 border border-light-gray text-xs font-semibold text-slate shadow-sm">
                            Скрыт
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )
                })()}
              </div>
            )}
          </div>
        </div>
      </main>

      <CanvasInteractivityRuntime />

      {/* Mobile: always-visible add button */}
      <button
        type="button"
        onClick={() => {
          setBlockAddInsertAfterBlockId(null)
          setIsGalleryOpen(true)
        }}
        className="sm:hidden fixed bottom-4 right-4 z-[75] w-14 h-14 rounded-full bg-pine text-white shadow-nordic-lg flex items-center justify-center hover:bg-pine/90 transition"
        aria-label="Добавить блок"
        title="Добавить блок"
      >
        <NbIcon icon="fa-plus" className="w-5 h-5" />
      </button>

      <BlockGalleryModal
        isOpen={isGalleryOpen}
        onClose={() => {
          setIsGalleryOpen(false)
          setBlockAddInsertAfterBlockId(null)
        }}
      />
    </>
  )
}

function GlobalHeaderPreview({ block }: { block: any }) {
  const { selectedBlockId, selectBlock, updateBlock, project, currentPageId } = useEditorStore()
  const openImagePicker = useMediaGalleryStore((s) => s.openImagePicker)
  const openFilePicker = useMediaGalleryStore((s) => s.openFilePicker)
  const openIconPicker = useMediaGalleryStore((s) => s.openIconPicker)
  const [blockDef, setBlockDef] = useState<any>(null)
  const [blockLoadError, setBlockLoadError] = useState<string | null>(null)
  const isSelected = selectedBlockId === block.id
  const viewMode = project?.viewMode || 'desktop'

  const isVisibleInView = (() => {
    const legacy = block?.visible !== false
    const v = block?.visibility
    const desktop = typeof v?.desktop === 'boolean' ? v.desktop : legacy
    const mobile = typeof v?.mobile === 'boolean' ? v.mobile : legacy
    return viewMode === 'mobile' ? mobile : desktop
  })()

  useEffect(() => {
    setBlockLoadError(null)
    blockRegistry
      .loadBlock(block.type)
      .then((def) => {
        if (def) setBlockDef(def)
        else setBlockLoadError(`Блок "${block.type}" не найден`)
      })
      .catch((err) => setBlockLoadError(`Ошибка загрузки: ${err.message}`))
  }, [block.type])

  if (blockLoadError) {
    return <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded">{blockLoadError}</div>
  }
  if (!blockDef) {
    return <div className="p-6 bg-white border border-light-gray rounded shadow-sm text-slate">Загрузка глобального меню…</div>
  }

  const EditorComponent = blockDef.Editor || blockDef.EditorComponent
  if (!EditorComponent && typeof blockDef?.toNodes !== 'function') {
    return <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded">❌ Editor компонент не найден для блока {block.type}</div>
  }

  const layout = block.layout || {
    contentWidth: 1140,
    contentWidthUnit: 'px',
    paddingTop: 0,
    paddingRight: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    minHeight: 0,
    heightUnit: 'px',
  }

  const isMobile = viewMode === 'mobile'

  const basePaddingTop = Array.isArray(layout.padding) ? layout.padding[0] : (layout.paddingTop ?? 0)
  const basePaddingRight = Array.isArray(layout.padding) ? layout.padding[1] : (layout.paddingRight ?? 0)
  const basePaddingBottom = Array.isArray(layout.padding) ? layout.padding[2] : (layout.paddingBottom ?? 0)
  const basePaddingLeft = Array.isArray(layout.padding) ? layout.padding[3] : (layout.paddingLeft ?? 0)

  const effectivePaddingTop = isMobile && layout.mobile?.paddingTop !== undefined ? layout.mobile.paddingTop : basePaddingTop
  const effectivePaddingRight = isMobile && layout.mobile?.paddingRight !== undefined ? layout.mobile.paddingRight : basePaddingRight
  const effectivePaddingBottom = isMobile && layout.mobile?.paddingBottom !== undefined ? layout.mobile.paddingBottom : basePaddingBottom
  const effectivePaddingLeft = isMobile && layout.mobile?.paddingLeft !== undefined ? layout.mobile.paddingLeft : basePaddingLeft

  const baseMinHeight = layout.minHeight
  const effectiveMinHeight = isMobile && layout.mobile?.minHeight !== undefined ? layout.mobile.minHeight : baseMinHeight

  const effectiveLayout = {
    ...layout,
    paddingTop: effectivePaddingTop,
    paddingRight: effectivePaddingRight,
    paddingBottom: effectivePaddingBottom,
    paddingLeft: effectivePaddingLeft,
    minHeight: effectiveMinHeight,
  }

  // В редакторе vw даёт ширину окна (вместе с панелями) и ломает пресеты.
  // Нормализуем только для превью: 100vw -> 100% внутри канваса.
  const previewLayout = {
    ...effectiveLayout,
    contentWidth: effectiveLayout.contentWidth ?? 1140,
    contentWidthUnit: effectiveLayout.contentWidthUnit === 'vw' ? '%' : (effectiveLayout.contentWidthUnit || 'px'),
  }

  const currentPage = project?.pages?.find((p: any) => p?.id === currentPageId)

  const cardSurface = computeCardSurfaceStyle(block?.data || {})

  return (
    <div
      data-block-id={block.id}
      data-nb-card-bg={cardSurface.dataNbCardBg}
      onClick={(e) => {
        if (!isVisibleInView) {
          selectBlock(block.id)
          return
        }

        if (
          tryHandleCanvasMediaPickClick({
            event: e,
            blockId: block.id,
            blockData: block.data,
            selectBlock,
            updateBlock,
            openImagePicker,
            openFilePicker,
            openIconPicker,
          })
        ) {
          return
        }

        const t = e.target as HTMLElement | null
        const isOverrideClick = !!t?.closest?.('[data-nb-override-key]')
        if (isOverrideClick) return

        selectBlock(block.id)
      }}
      className="contents"
      style={{ ...cardSurface.cssVars }}
    >
      <BlockRuntimeRenderer
        block={block}
        blockDef={blockDef}
        renderProps={{
          data: block.data,
          project,
          layout: previewLayout,
          onUpdate: (newData: any) => updateBlock(block.id, newData),
          isSelected,
          viewMode,
          blockId: block.id,
          sitePages: project?.pages || [],
          currentPageId,
          pageBlocks: currentPage?.blocks || [],
        }}
      />
    </div>
  )
}

function GlobalFooterPreview({ block }: { block: any }) {
  const { selectedBlockId, selectBlock, updateBlock, project, currentPageId } = useEditorStore()
  const openImagePicker = useMediaGalleryStore((s) => s.openImagePicker)
  const openFilePicker = useMediaGalleryStore((s) => s.openFilePicker)
  const openIconPicker = useMediaGalleryStore((s) => s.openIconPicker)
  const [blockDef, setBlockDef] = useState<any>(null)
  const [blockLoadError, setBlockLoadError] = useState<string | null>(null)
  const isSelected = selectedBlockId === block.id
  const viewMode = project?.viewMode || 'desktop'

  const isVisibleInView = (() => {
    const legacy = block?.visible !== false
    const v = block?.visibility
    const desktop = typeof v?.desktop === 'boolean' ? v.desktop : legacy
    const mobile = typeof v?.mobile === 'boolean' ? v.mobile : legacy
    return viewMode === 'mobile' ? mobile : desktop
  })()

  useEffect(() => {
    setBlockLoadError(null)
    blockRegistry
      .loadBlock(block.type)
      .then((def) => {
        if (def) setBlockDef(def)
        else setBlockLoadError(`Блок "${block.type}" не найден`)
      })
      .catch((err) => setBlockLoadError(`Ошибка загрузки: ${err.message}`))
  }, [block.type])

  if (blockLoadError) {
    return <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded">{blockLoadError}</div>
  }
  if (!blockDef) {
    return <div className="p-6 bg-white border border-light-gray rounded shadow-sm text-slate">Загрузка глобального подвала…</div>
  }

  const EditorComponent = blockDef.Editor || blockDef.EditorComponent
  if (!EditorComponent && typeof blockDef?.toNodes !== 'function') {
    return <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded">❌ Editor компонент не найден для блока {block.type}</div>
  }

  const layout = block.layout || {
    contentWidth: 1140,
    contentWidthUnit: 'px',
    paddingTop: 80,
    paddingRight: 20,
    paddingBottom: 80,
    paddingLeft: 20,
    minHeight: 0,
    heightUnit: 'px',
  }

  const isMobile = viewMode === 'mobile'

  const basePaddingTop = Array.isArray(layout.padding) ? layout.padding[0] : (layout.paddingTop ?? 80)
  const basePaddingRight = Array.isArray(layout.padding) ? layout.padding[1] : (layout.paddingRight ?? 20)
  const basePaddingBottom = Array.isArray(layout.padding) ? layout.padding[2] : (layout.paddingBottom ?? 80)
  const basePaddingLeft = Array.isArray(layout.padding) ? layout.padding[3] : (layout.paddingLeft ?? 20)

  const effectivePaddingTop = isMobile && layout.mobile?.paddingTop !== undefined ? layout.mobile.paddingTop : basePaddingTop
  const effectivePaddingRight = isMobile && layout.mobile?.paddingRight !== undefined ? layout.mobile.paddingRight : basePaddingRight
  const effectivePaddingBottom = isMobile && layout.mobile?.paddingBottom !== undefined ? layout.mobile.paddingBottom : basePaddingBottom
  const effectivePaddingLeft = isMobile && layout.mobile?.paddingLeft !== undefined ? layout.mobile.paddingLeft : basePaddingLeft

  const baseMinHeight = layout.minHeight
  const effectiveMinHeight = isMobile && layout.mobile?.minHeight !== undefined ? layout.mobile.minHeight : baseMinHeight

  const effectiveLayout = {
    ...layout,
    paddingTop: effectivePaddingTop,
    paddingRight: effectivePaddingRight,
    paddingBottom: effectivePaddingBottom,
    paddingLeft: effectivePaddingLeft,
    minHeight: effectiveMinHeight,
  }

  const previewLayout = {
    ...effectiveLayout,
    contentWidth: effectiveLayout.contentWidth ?? 1140,
    contentWidthUnit: effectiveLayout.contentWidthUnit === 'vw' ? '%' : (effectiveLayout.contentWidthUnit || 'px'),
  }

  const cardSurface = computeCardSurfaceStyle(block?.data || {})

  return (
    <div
      data-block-id={block.id}
      data-nb-card-bg={cardSurface.dataNbCardBg}
      onClick={(e) => {
        if (!isVisibleInView) {
          selectBlock(block.id)
          return
        }

        if (
          tryHandleCanvasMediaPickClick({
            event: e,
            blockId: block.id,
            blockData: block.data,
            selectBlock,
            updateBlock,
            openImagePicker,
            openFilePicker,
            openIconPicker,
          })
        ) {
          return
        }

        const t = e.target as HTMLElement | null
        const isOverrideClick = !!t?.closest?.('[data-nb-override-key]')
        if (isOverrideClick) return

        selectBlock(block.id)
      }}
      className="contents"
      style={{ ...cardSurface.cssVars }}
    >
      <BlockRuntimeRenderer
        block={block}
        blockDef={blockDef}
        renderProps={{
          data: block.data,
          project,
          layout: previewLayout,
          onUpdate: (newData: any) => updateBlock(block.id, newData),
          isSelected,
          viewMode,
          blockId: block.id,
          sitePages: project?.pages || [],
          currentPageId,
        }}
      />
    </div>
  )
}

function BlockPreview({ block, index }: { block: any; index: number }) {
  const { 
    selectedBlockId, 
    selectBlock, 
    removeBlock, 
    updateBlock, 
    moveBlock,
    duplicateBlock,
    toggleBlockVisibility,
    focusBlockSettingsSection,
    addToFavorites,
    project,
    currentPageId
  } = useEditorStore()
  const openImagePicker = useMediaGalleryStore((s) => s.openImagePicker)
  const openFilePicker = useMediaGalleryStore((s) => s.openFilePicker)
  const openIconPicker = useMediaGalleryStore((s) => s.openIconPicker)
  const resolveAssetUrl = useAssetUrlResolver()
  const [blockDef, setBlockDef] = useState<any>(null)
  const [blockLoadError, setBlockLoadError] = useState<string | null>(null)
  const [isResizing, setIsResizing] = useState(false)
  const [tempHeight, setTempHeight] = useState<number | null>(null)
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const isSelected = selectedBlockId === block.id
  
  const currentPage = project?.pages.find(p => p.id === currentPageId)
  const blocksCount = currentPage?.blocks.length || 0
  const viewMode = project?.viewMode || 'desktop'
  const isDesignBlock01 = block.type === 'design-block-01'

  const isVisibleInView = (() => {
    const legacy = block?.visible !== false
    const v = block?.visibility
    const desktop = typeof v?.desktop === 'boolean' ? v.desktop : legacy
    const mobile = typeof v?.mobile === 'boolean' ? v.mobile : legacy
    return viewMode === 'mobile' ? mobile : desktop
  })()

  // Дефолтные значения layout
  const layout = block.layout || {
    contentWidth: 1140,
    contentWidthUnit: 'px',
    paddingTop: 80,
    paddingRight: 20,
    paddingBottom: 80,
    paddingLeft: 20,
    minHeight: 600,
    heightUnit: 'px'
  }

  useEffect(() => {
    setBlockLoadError(null)
    blockRegistry.loadBlock(block.type).then((def) => {
      if (def) {
        setBlockDef(def)
      } else {
        setBlockLoadError(`Блок "${block.type}" не найден`)
      }
    }).catch((err) => {
      setBlockLoadError(`Ошибка загрузки: ${err.message}`)
    })
  }, [block.type])

  // Обработка изменения высоты
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsResizing(true)
    const startY = e.clientY
    const startHeight = (() => {
      // Стартуем от реальной высоты в px (особенно важно, если раньше стояло 100vh/auto)
      const el = wrapperRef.current
      if (el) {
        const rect = el.getBoundingClientRect()
        const h = Math.round(rect.height)
        if (Number.isFinite(h) && h > 0) return h
      }
      return effectiveMinHeight || 600 // Фоллбек
    })()
    let lastHeight = startHeight

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.clientY - startY
      const newHeight = Math.max(100, startHeight + delta)
      lastHeight = newHeight
      setTempHeight(newHeight)
    }

    const handleMouseUp = () => {
      setIsResizing(false)
      // ✅ DesignBlock01 хранит высоты внутри data (desktop/mobile)
      if (isDesignBlock01) {
        const bp = useDesignBlock01UiStore.getState().bp
        if (bp === 'mobile') updateBlock(block.id, { minHeightMobile: lastHeight })
        else updateBlock(block.id, { minHeightDesktop: lastHeight })
      } else {
        // Сохраняем в desktop или mobile layout в зависимости от режима
        const newLayout = { ...layout }

        if (isMobile) {
          newLayout.mobile = {
            ...layout.mobile,
            minHeight: lastHeight,
          }
        } else {
          newLayout.minHeight = lastHeight
          newLayout.heightUnit = 'px'
        }

        updateBlock(block.id, { layout: newLayout })
      }
      setTempHeight(null)

      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  // Если есть ошибка загрузки блока
  if (blockLoadError) {
    return (
      <div 
        className={`p-12 bg-red-50 border-2 border-red-300 rounded-lg flex flex-col items-center justify-center ${isSelected ? 'ring-2 ring-red-500' : ''}`}
        onClick={() => selectBlock(block.id)}
      >
        <NbIcon icon="fa-exclamation-triangle" className="w-10 h-10 text-red-500 mb-3" />
        <p className="text-red-700 font-semibold mb-2">{blockLoadError}</p>
        <p className="text-red-600 text-sm mb-4">Тип блока: {block.type}</p>
        <button
          onClick={(e) => {
            e.stopPropagation()
            if (confirm(`Удалить несуществующий блок "${block.type}"?`)) {
              removeBlock(block.id)
            }
          }}
          className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
        >
          <NbIcon icon="fa-trash" className="w-4 h-4 mr-2 inline-block" />
          Удалить блок
        </button>
      </div>
    )
  }

  if (!blockDef) {
    return (
      <div className="p-12 bg-light-gray flex items-center justify-center">
        <NbIcon icon="fa-spinner" className="w-7 h-7 text-slate mr-3 animate-spin" />
        <span className="text-slate">Загрузка блока...</span>
      </div>
    )
  }

  const EditorComponent = blockDef.Editor || blockDef.EditorComponent // Поддержка новой и старой структуры

  if (!EditorComponent && typeof blockDef?.toNodes !== 'function') {
    return (
      <div className="p-12 bg-red-50 text-red-600">
        ❌ Editor компонент не найден для блока {block.type}
      </div>
    )
  }

  // Применяем мобильные или десктоп настройки
  const isMobile = viewMode === 'mobile'

  const basePaddingTop = Array.isArray(layout.padding) ? layout.padding[0] : (layout.paddingTop ?? 80)
  const basePaddingRight = Array.isArray(layout.padding) ? layout.padding[1] : (layout.paddingRight ?? 20)
  const basePaddingBottom = Array.isArray(layout.padding) ? layout.padding[2] : (layout.paddingBottom ?? 80)
  const basePaddingLeft = Array.isArray(layout.padding) ? layout.padding[3] : (layout.paddingLeft ?? 20)

  const effectivePaddingTop = isMobile && layout.mobile?.paddingTop !== undefined
    ? layout.mobile.paddingTop
    : basePaddingTop
  const effectivePaddingRight = isMobile && layout.mobile?.paddingRight !== undefined
    ? layout.mobile.paddingRight
    : basePaddingRight
  const effectivePaddingBottom = isMobile && layout.mobile?.paddingBottom !== undefined
    ? layout.mobile.paddingBottom
    : basePaddingBottom
  const effectivePaddingLeft = isMobile && layout.mobile?.paddingLeft !== undefined
    ? layout.mobile.paddingLeft
    : basePaddingLeft

  const baseMinHeight = layout.minHeight
  const effectiveMinHeight = isMobile && layout.mobile?.minHeight !== undefined
    ? layout.mobile.minHeight
    : baseMinHeight

  const effectiveHeightUnit = (() => {
    // Пока тянем — всегда px, чтобы блоки не интерпретировали число как vh
    if (tempHeight !== null) return 'px'
    // Мобильный override minHeight у нас всегда в px
    if (isMobile && layout.mobile?.minHeight !== undefined) return 'px'
    return layout.heightUnit || 'px'
  })()

  // Формируем эффективный layout для передачи в компонент
  const effectiveLayout = {
    ...layout,
    paddingTop: effectivePaddingTop,
    paddingRight: effectivePaddingRight,
    paddingBottom: effectivePaddingBottom,
    paddingLeft: effectivePaddingLeft,
    minHeight: tempHeight !== null ? tempHeight : effectiveMinHeight,
    heightUnit: effectiveHeightUnit,
    ...(isDesignBlock01 ? { __nbTempStageMinHeight: tempHeight } : null),
  }

  const previewLayout = {
    ...effectiveLayout,
    contentWidth: effectiveLayout.contentWidth ?? 1140,
    contentWidthUnit: effectiveLayout.contentWidthUnit === 'vw' ? '%' : (effectiveLayout.contentWidthUnit || 'px'),
  }

  const wrapperMinHeight = (() => {
    const unit = String((effectiveLayout as any)?.heightUnit || 'px')
    const raw = (effectiveLayout as any)?.minHeight
    const n = typeof raw === 'number' ? raw : raw != null ? Number(raw) : NaN

    if (unit === 'auto') return undefined
    if (!Number.isFinite(n) || n <= 0) return undefined
    return unit === 'vh' ? `${n}vh` : n
  })()

  const cardSurface = computeCardSurfaceStyle(block?.data || {})

  const hasVideoBg = String(block?.data?.backgroundMode || '').trim() === 'video' && !!String(block?.data?.sectionBgVideoSrc || '').trim()

  return (
    <div
      ref={wrapperRef}
      data-block-id={block.id}
      data-nb-card-bg={cardSurface.dataNbCardBg}
      id={block.anchor || undefined}
      onClick={(e) => {
        if (!isVisibleInView) {
          selectBlock(block.id)
          return
        }

        if (
          tryHandleCanvasMediaPickClick({
            event: e,
            blockId: block.id,
            blockData: block.data,
            selectBlock,
            updateBlock,
            openImagePicker,
            openFilePicker,
            openIconPicker,
          })
        ) {
          return
        }

        const t = e.target as HTMLElement | null
        const isOverrideClick = !!t?.closest?.('[data-nb-override-key]')
        if (isOverrideClick) return

        selectBlock(block.id)
      }}
      style={{ minHeight: wrapperMinHeight, ...cardSurface.cssVars }}
      className={`
        relative cursor-pointer transition
        ${isSelected ? 'ring-2 ring-pine ring-inset' : 'hover:ring-1 hover:ring-slate/30 hover:ring-inset'}
        ${isResizing ? 'select-none' : ''}
        ${!isVisibleInView ? 'opacity-60' : ''}
      `}
    >
      {hasVideoBg ? <SectionBackgroundMediaLayer data={block.data} resolveUrl={resolveAssetUrl} /> : null}

      <div className={hasVideoBg ? 'relative z-[1]' : undefined}>
        <BlockRuntimeRenderer
          block={block}
          blockDef={blockDef}
          renderProps={{
            data: block.data,
            project,
            layout: previewLayout,
            onUpdate: (newData: any) => updateBlock(block.id, newData),
            isSelected,
            viewMode,
            blockId: block.id,
          }}
        />
      </div>

      {!isVisibleInView ? (
        <div
          className="absolute inset-0 flex items-center justify-center z-10 cursor-pointer"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            selectBlock(block.id)
          }}
        >
          <div className="px-3 py-1 rounded-lg bg-white/90 border border-light-gray text-xs font-semibold text-slate shadow-sm">
            Скрыт
          </div>
        </div>
      ) : null}

      {/* Индикатор изменения высоты (внизу блока) */}
      {isSelected && (
        <div
          onMouseDown={handleMouseDown}
          className="absolute bottom-0 left-0 right-0 h-4 cursor-ns-resize hover:bg-blue-500/10 transition flex items-center justify-center group/resize z-10"
        >
          <div className="w-20 h-1 bg-slate/40 rounded-full group-hover/resize:bg-blue-500 group-hover/resize:h-1.5 transition-all"></div>
        </div>
      )}

      {/* Панель управления (справа вверху при выделении) */}
      {isSelected && (
        <div className="absolute top-4 right-4 flex items-center gap-2 bg-white shadow-nordic rounded-lg p-1 z-10">
          <button 
            onClick={(e) => {
              e.stopPropagation()
              const name = prompt('Введите название для шаблона:')
              if (name) addToFavorites(block.id, name)
            }}
            className="p-2 hover:bg-light-gray rounded transition text-slate hover:text-night" 
            title="Добавить в избранное"
          >
            <NbIcon icon="fa-star" className="w-4 h-4" />
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              if (index > 0) moveBlock(block.id, index - 1)
            }}
            disabled={index === 0}
            className={`p-2 hover:bg-light-gray rounded transition ${
              index === 0 ? 'opacity-30 cursor-not-allowed' : 'text-slate hover:text-night'
            }`}
            title="Переместить вверх"
          >
            <NbIcon icon="fa-arrow-up" className="w-4 h-4" />
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              if (index < blocksCount - 1) moveBlock(block.id, index + 1)
            }}
            disabled={index === blocksCount - 1}
            className={`p-2 hover:bg-light-gray rounded transition ${
              index === blocksCount - 1 ? 'opacity-30 cursor-not-allowed' : 'text-slate hover:text-night'
            }`}
            title="Переместить вниз"
          >
            <NbIcon icon="fa-arrow-down" className="w-4 h-4" />
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              duplicateBlock(block.id)
            }}
            className="p-2 hover:bg-light-gray rounded transition text-slate hover:text-night" 
            title="Дублировать"
          >
            <NbIcon icon="fa-copy" className="w-4 h-4" />
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              removeBlock(block.id)
            }}
            className="p-2 hover:bg-red-50 text-red-600 rounded transition"
            title="Удалить"
          >
            <NbIcon icon="fa-trash-alt" className="w-4 h-4" />
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              toggleBlockVisibility(block.id)
            }}
            className="p-2 hover:bg-light-gray rounded transition text-slate hover:text-night" 
            title={isVisibleInView ? 'Скрыть блок' : 'Показать блок'}
          >
            <NbIcon icon={isVisibleInView ? 'fa-eye' : 'fa-eye-slash'} className="w-4 h-4" />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation()
              focusBlockSettingsSection(block.id, 'content', 'background')
            }}
            className="p-2 hover:bg-light-gray rounded transition text-slate hover:text-night"
            title="Настроить фон блока"
          >
            <NbIcon icon="fa-palette" className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}
