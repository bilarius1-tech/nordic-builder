import { useEffect, useMemo } from 'react'
import NbIcon from '@components/UI/NbIcon'

export type LightboxItem = {
  src: string
  alt?: string
  caption?: string
  subcaption?: string
}

interface LightboxModalProps {
  isOpen: boolean
  items: LightboxItem[]
  index: number
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
}

export function LightboxModal({ isOpen, items, index, onClose, onPrev, onNext }: LightboxModalProps) {
  const item = items[index]

  const hasPrev = typeof onPrev === 'function' && items.length > 1
  const hasNext = typeof onNext === 'function' && items.length > 1

  const title = useMemo(() => {
    if (!item) return 'Просмотр изображения'
    const parts = [item.caption, item.subcaption].filter(Boolean)
    return parts.length ? parts.join(' — ') : 'Просмотр изображения'
  }, [item])

  useEffect(() => {
    if (!isOpen) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'ArrowLeft' && hasPrev) {
        e.preventDefault()
        onPrev?.()
        return
      }
      if (e.key === 'ArrowRight' && hasNext) {
        e.preventDefault()
        onNext?.()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose, onPrev, onNext, hasPrev, hasNext])

  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen])

  if (!isOpen || !item) return null

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full max-w-5xl max-h-[92vh] overflow-hidden rounded-2xl bg-night shadow-nordic-lg border border-white/10"
      >
        <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-white grid place-items-center transition"
            title="Закрыть"
          >
            <NbIcon icon="fa-times" className="w-5 h-5" />
          </button>
        </div>

        {hasPrev ? (
          <button
            type="button"
            onClick={onPrev}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-white grid place-items-center transition"
            title="Предыдущее"
          >
            <NbIcon icon="fa-chevron-left" className="w-5 h-5" />
          </button>
        ) : null}

        {hasNext ? (
          <button
            type="button"
            onClick={onNext}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-white grid place-items-center transition"
            title="Следующее"
          >
            <NbIcon icon="fa-chevron-right" className="w-5 h-5" />
          </button>
        ) : null}

        <div className="bg-black">
          <img src={item.src} alt={item.alt || ''} className="w-full h-[72vh] object-contain" />
        </div>

        {(item.caption || item.subcaption) && (
          <div className="px-5 py-4 bg-night border-t border-white/10">
            {item.caption ? <div className="text-white font-semibold">{item.caption}</div> : null}
            {item.subcaption ? <div className="mt-1 text-white/75 text-sm">{item.subcaption}</div> : null}
            <div className="mt-2 text-white/40 text-xs">Esc — закрыть, ←/→ — листать</div>
          </div>
        )}
      </div>
    </div>
  )
}
