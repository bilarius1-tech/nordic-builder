import React from 'react'
import { SchemaField } from '@/types'
import { useMediaGalleryStore } from '@store/mediaGalleryStore'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'

interface ImageFieldRendererProps {
  field: SchemaField
  value?: string
  onChange: (value: string) => void
  disabled?: boolean
}

export const ImageFieldRenderer: React.FC<ImageFieldRendererProps> = ({
  field,
  value,
  onChange,
  disabled = false,
}) => {
  const openImagePicker = useMediaGalleryStore((s) => s.openImagePicker)
  const resolveUrl = useAssetUrlResolver()

  const img = value || ''
  const previewSrc = img ? resolveUrl(img) : ''

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <label className="nb-sidebar-label">
            {field.label}
            {field.required && <span className="text-red-500 ml-1">*</span>}
          </label>
          {(field.recommendedSize || field.aspectRatio || field.maxFileSize) && (
            <div className="text-xs text-gray-500 space-y-1">
              {field.recommendedSize && <div>Рекомендуемый размер: {field.recommendedSize}</div>}
              {typeof field.aspectRatio === 'number' && (
                <div>Соотношение сторон: {field.aspectRatio}</div>
              )}
              {typeof field.maxFileSize === 'number' && (
                <div>Макс. размер файла: {Math.round(field.maxFileSize / 1024 / 1024)}MB</div>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => openImagePicker(img, (url) => onChange(url))}
            className="nb-sidebar-btn"
          >
            Выбрать
          </button>
          <button
            type="button"
            disabled={disabled || !img}
            onClick={() => onChange('')}
            className="nb-sidebar-btn"
          >
            Очистить
          </button>
        </div>
      </div>

      {img ? (
        <div className="mt-3 rounded-xl overflow-hidden border border-light-gray bg-gray-50">
          <div className="aspect-video">
            <img
              src={previewSrc || 'https://via.placeholder.com/800x450?text=Loading'}
              alt={field?.label ? `Предпросмотр: ${field.label}` : 'Предпросмотр изображения'}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.opacity = '0.3'
              }}
            />
          </div>
          <div className="px-3 py-2 text-xs text-gray-500 border-t border-light-gray bg-white">
            Изображение выбрано
          </div>
        </div>
      ) : (
        <div className="mt-3 text-xs text-gray-500">
          Изображение не выбрано
        </div>
      )}

      {field.description && <p className="nb-sidebar-help">{field.description}</p>}
    </div>
  )
}
