import { useEffect, useState } from 'react'
import { useEditorStore } from '@store/editorStore'
import { blockRegistry } from '@core/BlockRegistry'
import { computeSeoReport } from '@utils/seoAssistant'
import { ensureBlockPreview, getCachedBlockPreview } from '@utils/blockPreviewCache'
import { useAdminStore } from '@store/adminStore'
import { applyBlockAdminOverrides, isMetaHidden } from '@utils/blockAdminOverrides'
import { getUiCategoriesStrict, normalizeCategoryId } from '@core/blockCategories'
import NbIcon from '@components/UI/NbIcon'

interface MetaItem {
  id: string
  name: string
  category: string
  description: string
  premium?: boolean
  preview?: string
}

export default function Sidebar() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [blocks, setBlocks] = useState<MetaItem[]>([])
  const [previewById, setPreviewById] = useState<Record<string, string>>({})
  const { addBlock, project, currentPageId, blockAddTargetPageId, setBlockAddTargetPageId, setCurrentPage } = useEditorStore()
  const adminState = useAdminStore((s) => s.state)

  useEffect(() => {
    blockRegistry.loadAllBlockMetas().then((metas) => {
      const next = (metas as any[])
        .map((m) => applyBlockAdminOverrides(m as any, adminState) as any)
        .filter((m) => !isMetaHidden(m as any, adminState))
      setBlocks(next as MetaItem[])
    })
  }, [adminState])

  // Мгновенно подставляем кэш (если уже есть)
  useEffect(() => {
    if (!blocks.length) return
    const next: Record<string, string> = {}
    for (const b of blocks) {
      const cached = getCachedBlockPreview(b.id)
      if (cached) next[b.id] = cached
    }
    if (Object.keys(next).length) setPreviewById(prev => ({ ...next, ...prev }))
  }, [blocks])

  const filteredBlocks = selectedCategory
    ? blocks.filter(b => normalizeCategoryId(b.category) === selectedCategory)
    : blocks

  const categories = (() => {
    return getUiCategoriesStrict()
  })()

  // Догенерируем превью для текущего списка (последовательно)
  useEffect(() => {
    if (!filteredBlocks.length) return

    let cancelled = false
    const run = async () => {
      // не грузим всё сразу — ограничим первыми 18 карточками
      const queue = filteredBlocks.slice(0, 18)
      for (const b of queue) {
        if (cancelled) return
        const existing = getCachedBlockPreview(b.id) || b.preview
        if (existing) continue
        const dataUrl = await ensureBlockPreview(b.id)
        if (cancelled) return
        if (dataUrl) setPreviewById(prev => ({ ...prev, [b.id]: dataUrl }))
        await new Promise<void>((resolve) => setTimeout(() => resolve(), 40))
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [filteredBlocks])

  const currentPage = project?.pages.find(p => p.id === currentPageId) || project?.pages[0] || null
  const seo = project && currentPage ? computeSeoReport(project as any, currentPage.id) : null
  const pageBlocks = Array.isArray((currentPage as any)?.blocks) ? (currentPage as any).blocks : []
  const hasHero = pageBlocks.some((b: any) => String(b?.type || '').startsWith('hero-'))
  const hasAdvantages = pageBlocks.some((b: any) => String(b?.type || '').startsWith('advantages-'))

  return (
    <aside className="w-80 bg-white border-r border-light-gray flex flex-col">
      {/* Куда добавлять блоки */}
      {project?.pages?.length ? (
        <div className="p-4 border-b border-light-gray">
          <label className="block text-xs font-semibold text-slate mb-2">ДОБАВЛЯТЬ БЛОКИ В</label>
          <select
            className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine text-sm"
            value={blockAddTargetPageId || currentPageId || project.pages[0]?.id}
            onChange={(e) => setBlockAddTargetPageId(e.target.value)}
          >
            {project.pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}{p.id === currentPageId ? ' (текущая)' : ''}
              </option>
            ))}
          </select>

          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                const target = blockAddTargetPageId || currentPageId || project.pages[0]?.id
                if (target) setCurrentPage(target)
              }}
              className="flex-1 px-3 py-2 rounded-lg bg-light-gray text-night hover:bg-light-gray/70 transition text-xs"
              title="Открыть страницу, куда добавляются блоки"
            >
              <NbIcon icon="fa-arrow-right" className="w-4 h-4 mr-2 inline-block" />
              Перейти
            </button>
            <button
              type="button"
              onClick={() => {
                if (currentPageId) setBlockAddTargetPageId(currentPageId)
              }}
              className="px-3 py-2 rounded-lg border border-light-gray text-slate hover:text-night hover:bg-light-gray/40 transition text-xs"
              title="Сделать текущую страницу целью добавления"
            >
              <NbIcon icon="fa-bullseye" className="w-4 h-4" />
            </button>
          </div>

          <div className="text-[11px] text-slate mt-2">
            Можно добавлять блоки в другую страницу, не переключаясь.
          </div>
        </div>
      ) : null}

      {/* Поиск */}
      <div className="p-4 border-b border-light-gray">
        <div className="relative">
          <input
            type="text"
            placeholder="Поиск по блокам..."
            className="w-full pl-10 pr-4 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
          />
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
      </div>

      {/* AI SEO ассистент (контекст страницы) */}
      {seo && currentPage && (
        <div className="p-4 border-b border-light-gray">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-night">AI SEO-ассистент</div>
              <div className="text-[11px] text-slate mt-0.5">{currentPage.name}: {seo.overall}%</div>
            </div>
            <div className="w-20 h-2 rounded bg-light-gray overflow-hidden">
              <div className="h-2 bg-pine" style={{ width: `${seo.overall}%` }} />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {!hasHero && (
              <button
                type="button"
                onClick={() => addBlock('hero-magazine-01')}
                className="px-3 py-2 rounded-lg bg-night text-white hover:bg-night/90 transition text-xs"
              >
                + Hero
              </button>
            )}
            {!hasAdvantages && (
              <button
                type="button"
                onClick={() => addBlock('advantages-magazine-01')}
                className="px-3 py-2 rounded-lg border border-light-gray hover:bg-light-gray/60 transition text-xs"
              >
                + Преимущества
              </button>
            )}
          </div>

          <div className="text-[11px] text-slate mt-3">
            Подсказки: Title 10–60, Description 50–160, canonical через URL сайта.
          </div>
        </div>
      )}

      {/* Категории */}
      <div className="p-4 border-b border-light-gray">
        <h3 className="text-sm font-semibold text-slate mb-3">КАТЕГОРИИ</h3>
        <div className="grid grid-cols-2 gap-2">
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id === selectedCategory ? null : cat.id)}
              className={`
                p-3 rounded-lg border text-left transition
                ${selectedCategory === cat.id
                  ? 'border-pine bg-pine/5 text-pine'
                  : 'border-light-gray hover:border-pine/30'
                }
              `}
            >
              <div className="text-xl mb-1">{(cat as any).emoji}</div>
              <div className="text-xs font-medium">{cat.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Блоки */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-3">
          {filteredBlocks.map(block => (
            (
              <div
                key={block.id}
                onClick={() => {
                  console.log(`🖱️ [Sidebar] Клик на блок: ${block.id} (${block.name})`)
                  addBlock(block.id)
                }}
                className={'card transition group cursor-pointer hover:shadow-nordic-lg'}
              >
              <div className="relative aspect-video bg-light-gray rounded mb-3 flex items-center justify-center text-4xl overflow-hidden">
                {(() => {
                  const cached = previewById[block.id] || getCachedBlockPreview(block.id)
                  const src = cached || block.preview
                  if (src) return <img src={src} alt={block.name} className="w-full h-full object-cover rounded" />
                  return <>📄</>
                })()}
              </div>
              <h4 className="font-semibold text-sm mb-1 group-hover:text-pine transition">
                {block.name}
              </h4>
              <p className="text-xs text-slate">{block.description}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(block as any).isNew ? (
                  <span className="px-2 py-1 bg-pine/10 text-pine text-[11px] font-semibold rounded">NEW</span>
                ) : null}
                {(block as any).isPopular ? (
                  <span className="px-2 py-1 bg-night/10 text-night text-[11px] font-semibold rounded">POPULAR</span>
                ) : null}
              </div>
            </div>
            )
          ))}
        </div>
      </div>

      {/* Быстрое создание “Дизайн блока” */}
      <div className="p-4 border-t border-light-gray bg-white">
        <button
          type="button"
          onClick={() => addBlock('design-block-01')}
          className="w-full rounded-2xl p-[1px] bg-gradient-to-r from-pine via-emerald-600 to-night shadow-sm hover:shadow-nordic-lg transition"
          title="Добавить секцию “Дизайн блок” (Zero)"
        >
          <div className="w-full rounded-2xl bg-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-pine/10 text-pine flex items-center justify-center">
                <NbIcon icon="fa-pen-ruler" className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-sm font-semibold text-night">+ Дизайн блок</div>
                <div className="text-[11px] text-slate">Секция с нуля • адаптив 768/480</div>
              </div>
            </div>
            <div className="text-pine text-sm font-semibold">Создать</div>
          </div>
        </button>
      </div>
    </aside>
  )
}
