import React from 'react'
import { SchemaField } from '@/types'
import { useMediaGalleryStore } from '@store/mediaGalleryStore'
import NbIcon from '@components/UI/NbIcon'

type IconValue = {
  icon?: string
  style?: string
  color?: string
  size?: number
}

function coerceIconValue(value?: IconValue | string): IconValue {
  if (!value) return {}
  if (typeof value === 'string') {
    const raw = value.trim()
    if (!raw) return {}
    if (raw.startsWith('nb-asset://') || /^data:image\//i.test(raw) || /\.svg(?:[?#].*)?$/i.test(raw)) {
      return { icon: raw, style: 'svg' }
    }
    if (raw.startsWith('lucide:')) return { icon: raw, style: 'lucide' }
    if (raw.startsWith('fa-')) return { icon: raw, style: 'fas' }
    return { icon: raw, style: 'lucide' }
  }
  if (value && typeof value === 'object') {
    const icon = typeof (value as any).icon === 'string' ? String((value as any).icon) : ''
    const style = typeof (value as any).style === 'string' ? String((value as any).style) : ''
    if (icon && !style && icon.startsWith('lucide:')) {
      return { ...(value as any), style: 'lucide' }
    }
    return value
  }
  return {}
}

interface IconFieldRendererProps {
  field: SchemaField
  value?: IconValue
  onChange: (value: IconValue) => void
  disabled?: boolean
}

export const IconFieldRenderer: React.FC<IconFieldRendererProps> = ({
  field,
  value,
  onChange,
  disabled = false,
}) => {
  const openIconPicker = useMediaGalleryStore((s) => s.openIconPicker)

  const v: IconValue = coerceIconValue(value as any)
  const icon = v.icon || 'fa-star'
  const style = v.style || 'fas'
  const color = v.color || '#2C5F2D'
  const size = typeof v.size === 'number' ? v.size : undefined

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <label className="nb-sidebar-label">
            {field.label}
            {field.required && <span className="text-red-500 ml-1">*</span>}
          </label>
          {field.description && <p className="nb-sidebar-help">{field.description}</p>}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              openIconPicker(icon, style, color, (nextIcon, nextStyle, nextColor, nextSize) => {
                const base: IconValue = { icon: nextIcon, style: nextStyle, color: nextColor }
                if (nextSize === null) {
                  onChange(base)
                  return
                }
                if (typeof nextSize === 'number') {
                  onChange({ ...base, size: nextSize })
                  return
                }
                if (typeof size === 'number') {
                  onChange({ ...base, size })
                  return
                }
                onChange(base)
              }, size)
            }
            className="nb-sidebar-btn"
          >
            Выбрать
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange({ icon: '', style: style || 'fas', color })}
            className="nb-sidebar-btn"
          >
            Очистить
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-xl border border-light-gray bg-white px-3 py-2">
        <div
          className="w-10 h-10 rounded-lg bg-gray-50 border border-light-gray flex items-center justify-center"
          title={icon}
        >
          {icon ? <NbIcon icon={style ? `${style} ${icon}` : icon} style={{ color }} size={18} /> : <span className="text-gray-400">—</span>}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs text-gray-600 truncate">{icon ? `${style} ${icon}` : 'Иконка не выбрана'}</div>
          <div className="text-[11px] text-gray-400 truncate">Цвет: {color}{typeof size === 'number' ? ` • Размер: ${size}px` : ''}</div>
        </div>
      </div>
    </div>
  )
}
