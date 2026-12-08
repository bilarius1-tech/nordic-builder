import React, { useMemo } from 'react'
import { SchemaField } from '@/types'
import { useMediaGalleryStore } from '@store/mediaGalleryStore'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import NbIcon from '@components/UI/NbIcon'

interface FileFieldRendererProps {
  field: SchemaField
  value?: string
  onChange: (value: string) => void
  disabled?: boolean
}

function isProbablyVideo(urlOrLabel: string): boolean {
  const s = String(urlOrLabel || '').toLowerCase()
  return /\.(mp4|webm|mov|m4v|ogv|ogg)(\?|#|$)/.test(s) || s.includes('видео') || s.includes('video')
}

function getDirectVideoUrlWarning(value: string): string | null {
  const raw = String(value || '').trim()
  if (!raw) return null

  // nb-asset:// is fine (resolved inside the editor)
  if (raw.startsWith('nb-asset://')) return null

  // If it's an http(s) URL but not a direct media file, warn.
  const lower = raw.toLowerCase()
  const isHttp = lower.startsWith('http://') || lower.startsWith('https://')
  const isDirectFile = /\.(mp4|webm)(\?|#|$)/.test(lower)
  if (!isHttp) return null
  if (isDirectFile) return null

  const looksLikeVideoPage =
    lower.includes('vkvideo.ru') ||
    lower.includes('youtube.com') ||
    lower.includes('youtu.be') ||
    lower.includes('vimeo.com') ||
    lower.includes('rutube.ru')

  if (looksLikeVideoPage) {
    return 'Для фонового видео нужна прямая ссылка на файл .mp4/.webm (или загрузка через nb-asset://). Ссылки на страницы VK/YouTube/Vimeo и т.п. не проигрываются как <video>.'
  }

  return 'Похоже, это не прямая ссылка на .mp4/.webm. Для фонового видео вставьте прямой URL на файл или загрузите видео в медиатеку (nb-asset://...).'
}

export const FileFieldRenderer: React.FC<FileFieldRendererProps> = ({ field, value, onChange, disabled = false }) => {
  const openFilePicker = useMediaGalleryStore((s) => s.openFilePicker)
  const resolveUrl = useAssetUrlResolver()

  const v = String(value || '')
  const resolved = v ? resolveUrl(v) : ''

  const canOpen = !!resolved && !disabled

  const showVideoPreview = useMemo(() => {
    if (!resolved) return false
    return isProbablyVideo(v) || isProbablyVideo(field.label)
  }, [resolved, v, field.label])

  const warning = useMemo(() => getDirectVideoUrlWarning(v), [v])

  const label = (
    <label className="nb-sidebar-label">
      {field.label}
      {field.required && <span className="text-red-500 ml-1">*</span>}
    </label>
  )

  const controlClass = 'nb-sidebar-control'

  const iconBtnClass = 'nb-sidebar-icon-btn'

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {label}

          <div className="flex items-center gap-2">
            <input
              className={controlClass}
              value={v}
              placeholder={field.placeholder || 'nb-asset://... или https://...'}
              disabled={disabled}
              onChange={(e) => onChange(e.target.value)}
            />

            <button
              type="button"
              className={iconBtnClass}
              disabled={disabled}
              title="Выбрать файл"
              onClick={() => {
                if (disabled) return
                openFilePicker(v, (url) => onChange(url))
              }}
            >
              <NbIcon icon="fa-paperclip" className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              className={iconBtnClass}
              disabled={disabled || !v}
              title="Очистить"
              onClick={() => {
                if (disabled) return
                onChange('')
              }}
            >
              <NbIcon icon="fa-times" className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              className={iconBtnClass}
              disabled={!canOpen}
              title="Открыть"
              onClick={() => {
                if (!canOpen) return
                try {
                  window.open(resolved, '_blank', 'noopener,noreferrer')
                } catch {
                  // noop
                }
              }}
            >
              <NbIcon icon="fa-arrow-up-right-from-square" className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {field.description ? <p className="nb-sidebar-help">{field.description}</p> : null}
          {warning ? <p className="mt-2 text-xs text-amber-700">{warning}</p> : null}
        </div>
      </div>

      {showVideoPreview ? (
        <div className="mt-3 rounded-xl border border-light-gray overflow-hidden bg-black">
          <div className="w-full aspect-video">
            <video className="w-full h-full" src={resolved} controls muted playsInline preload="metadata" />
          </div>
        </div>
      ) : null}
    </div>
  )
}
