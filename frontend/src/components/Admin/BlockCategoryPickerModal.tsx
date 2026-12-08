import type { ReactNode } from 'react'
import NbIcon from '@components/UI/NbIcon'

export type UiCategory = {
  id: string
  name: string
  faIcon?: string
}

type Props = {
  isOpen: boolean
  title?: string
  categories: UiCategory[]
  countsById: Record<string, number>
  selectedCategory: string | null
  onSelect: (categoryId: string | null) => void
  onClose: () => void
  footer?: ReactNode
}

export default function BlockCategoryPickerModal({
  isOpen,
  title = 'Категории',
  categories,
  countsById,
  selectedCategory,
  onSelect,
  onClose,
  footer,
}: Props) {
  if (!isOpen) return null

  const total = Object.values(countsById).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0)

  return (
    <div className="fixed inset-0 z-[100000]">
      <div className="absolute inset-0 bg-night/40" onClick={onClose} />
      <div className="absolute right-6 top-24 w-[360px] max-w-[calc(100vw-48px)] card p-0 overflow-hidden">
        <div className="px-4 py-3 border-b" style={{ borderColor: '#c3c4c7' }}>
          <div className="flex items-center justify-between gap-3">
            <div className="font-semibold">{title}</div>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Закрыть
            </button>
          </div>
        </div>

        <div className="py-2">
          <button
            type="button"
            onClick={() => onSelect(null)}
            className={
              'w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm transition border-l-4 ' +
              (!selectedCategory ? 'bg-snow border-pine text-night' : 'border-transparent hover:bg-snow')
            }
          >
            <NbIcon icon="fa-th-large" className="w-5 h-5" />
            <span>Все</span>
            <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-light-gray/70">{total}</span>
          </button>

          {categories.map((c) => {
            const count = countsById[c.id] || 0
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelect(c.id === selectedCategory ? null : c.id)}
                className={
                  'w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm transition border-l-4 ' +
                  (selectedCategory === c.id ? 'bg-snow border-pine text-night' : 'border-transparent hover:bg-snow')
                }
              >
                <NbIcon icon={c.faIcon || 'fa-layer-group'} className="w-5 h-5" />
                <span className="truncate">{c.name}</span>
                <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-light-gray/70">{count}</span>
              </button>
            )
          })}
        </div>

        {footer ? (
          <div className="px-4 py-3 border-t" style={{ borderColor: '#c3c4c7' }}>
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}
