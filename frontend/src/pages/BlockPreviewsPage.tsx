import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { blockRegistry } from '@core/BlockRegistry'
import type { BlockMeta } from '@/types'
import { SectionBackgroundMediaFrame } from '@/blocks/_shared/SectionBackgroundMediaFrame'

const PREVIEW_WIDTH = 1200
const PREVIEW_HEIGHT = 675

const DEFAULT_LAYOUT: Record<string, any> = {
  paddingTop: 80,
  paddingRight: 80,
  paddingBottom: 80,
  paddingLeft: 80,
  minHeight: PREVIEW_HEIGHT,
}

export default function BlockPreviewsPage() {
  const location = useLocation()
  const [metas, setMetas] = useState<BlockMeta[]>([])

  useEffect(() => {
    const search = new URLSearchParams(location.search)
    const idsParam = String(search.get('ids') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    if (idsParam.length) {
      Promise.all(idsParam.map((id) => blockRegistry.loadBlock(id))).then((blocks) => {
        const nextMetas: BlockMeta[] = blocks
          .filter(Boolean)
          .map((b) => {
            const block = b as any
            return {
              id: block.id,
              name: block.name,
              category: block.category,
              premium: Boolean(block.premium || block.isPremium),
              description: block.description || '',
              version: block.version || '1.0.0',
              tags: block.tags,
              preview: block.preview || block.screenshot || `/screenshots/${block.id}.jpg`,
            }
          })

        setMetas(nextMetas)
      })
      return
    }

    blockRegistry.loadAllBlocks().then((m) => setMetas(m))
  }, [location.search])

  const ids = useMemo(() => metas.map((m) => m.id), [metas])

  return (
    <div className="min-h-screen bg-white text-night">
      <div className="px-10 py-8 border-b border-light-gray">
        <div className="text-sm text-slate">Block previews (service route)</div>
        <div className="text-lg font-semibold">Всего блоков: {ids.length}</div>
      </div>

      <div className="px-10 py-10 space-y-10">
        {metas.map((meta) => {
          const def = blockRegistry.getBlock(meta.id)
          const Render = def?.Preview || def?.Editor

          return (
            <div key={meta.id} data-preview-block-id={meta.id} className="space-y-3">
              <div className="flex items-baseline justify-between">
                <div className="text-sm font-medium text-night">{meta.name}</div>
                <div className="text-xs text-slate">{meta.id}</div>
              </div>

              <div
                data-preview-canvas={meta.id}
                className="border border-light-gray rounded-xl overflow-hidden shadow-nordic"
                style={{ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT, background: '#fff' }}
              >
                {Render ? (
                  <div data-preview-frame={meta.id} className="w-full h-full">
                    {(() => {
                      const data = blockRegistry.getDefaultData(meta.id)
                      return (
                        <SectionBackgroundMediaFrame data={data}>
                          <Render data={data} layout={DEFAULT_LAYOUT} onUpdate={() => {}} isSelected={false} viewMode="preview" />
                        </SectionBackgroundMediaFrame>
                      )
                    })()}
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate">
                    Нет компонента превью
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
