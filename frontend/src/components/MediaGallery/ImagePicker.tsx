import { useEffect, useRef, useState } from 'react'

import { addAssetFromFile, listAssets } from '@utils/assetDb'
import { assetRef, isAssetRef, parseAssetRef } from '@utils/assetRef'
import { useAssetStore } from '@store/assetStore'
import { optimizeImageFile } from '@utils/optimizeImage'
import NbIcon from '@components/UI/NbIcon'

interface ImagePickerProps {
  value?: string
  onSelect: (url: string) => void
}

type UploadedImageMeta = { id: string; name: string; createdAt: number }

// Список дефолтных изображений из папки fotos (скопируется в publicDir при билде)
const DEFAULT_IMAGES = [
  '/1.jpg',
  '/2.jpg',
  '/3.jpg',
  '/4.jpg',
  '/5.jpg',
  '/6.jpg',
  '/7.jpg',
  '/8.jpg',
  '/10.jpg',
  '/2148518417.jpg',
  '/2148518429.jpg',
  '/2148518432.jpg',
  '/2148763899.jpg',
  '/2148831192.jpg',
  '/2149429041.jpg',
  '/8589.jpg',
  '/8603.jpg',
]

export default function ImagePicker({ value, onSelect }: ImagePickerProps) {
  const [selectedTab, setSelectedTab] = useState<'gallery' | 'upload' | 'url'>('gallery')
  const [uploadedImages, setUploadedImages] = useState<UploadedImageMeta[]>([])
  const [urlInput, setUrlInput] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const assetUrls = useAssetStore((s) => s.assetUrls)
  const resolve = useAssetStore((s) => s.resolve)

  const selectedAssetId = value ? parseAssetRef(value) : null
  const selectedResolved = value ? resolve(value) : ''
  const previewSrc = isAssetRef(value || '') ? selectedResolved : value || ''

  useEffect(() => {
    void loadUploadedImages()
  }, [])

  const loadUploadedImages = async () => {
    try {
      const metas = await listAssets('image')
      const items = metas.map((m) => ({ id: m.id, name: m.name, createdAt: m.createdAt }))
      setUploadedImages(items)
      for (const it of items) {
        // Триггерим ленивую загрузку blob -> objectURL
        resolve(assetRef(it.id))
      }
    } catch (error) {
      console.error('Ошибка загрузки изображений:', error)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      if (!file.type.startsWith('image/')) continue

      try {
        const optimized = await optimizeImageFile(file, { mime: 'image/webp', quality: 0.82, maxSide: 2400, keepPng: true })
        const meta = await addAssetFromFile(optimized, 'image')
        useAssetStore.getState().registerBlob(meta.id, optimized, { ...meta, kind: 'image' })
        onSelect(assetRef(meta.id))
      } catch (error) {
        console.error('Ошибка сохранения изображения:', error)
      }
    }

    await loadUploadedImages()
    setSelectedTab('upload')
  }

  const handleUrlSubmit = () => {
    const trimmed = urlInput.trim()
    if (!trimmed) return
    onSelect(trimmed)
    setUrlInput('')
    setSelectedTab('url')
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const files = e.dataTransfer.files
    if (!files || files.length === 0) return

    const fakeEvent = {
      target: { files },
    } as unknown as React.ChangeEvent<HTMLInputElement>

    void handleFileUpload(fakeEvent)
  }

  return (
    <div className="space-y-4">
      {/* Текущее изображение */}
      {value && (
        <div className="relative aspect-video bg-light-gray rounded-lg overflow-hidden">
          <img
            src={previewSrc || 'https://via.placeholder.com/800x450?text=Loading'}
            alt="Выбранное изображение"
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://via.placeholder.com/800x450?text=Image+Error'
            }}
          />
          <div className="absolute bottom-2 right-2 bg-night/70 text-white px-2 py-1 rounded text-xs">
            <NbIcon icon="check" className="inline-block mr-1" size={14} />
            Выбрано
          </div>
        </div>
      )}

      {/* Табы */}
      <div className="flex gap-2 border-b border-light-gray">
        <button
          onClick={() => setSelectedTab('gallery')}
          className={`px-4 py-2 font-medium text-sm transition ${
            selectedTab === 'gallery' ? 'text-pine border-b-2 border-pine' : 'text-slate hover:text-night'
          }`}
        >
          <NbIcon icon="image" className="inline-block mr-2" size={16} />
          Галерея
        </button>
        <button
          onClick={() => setSelectedTab('upload')}
          className={`px-4 py-2 font-medium text-sm transition ${
            selectedTab === 'upload' ? 'text-pine border-b-2 border-pine' : 'text-slate hover:text-night'
          }`}
        >
          <NbIcon icon="upload" className="inline-block mr-2" size={16} />
          Загрузить
        </button>
        <button
          onClick={() => setSelectedTab('url')}
          className={`px-4 py-2 font-medium text-sm transition ${
            selectedTab === 'url' ? 'text-pine border-b-2 border-pine' : 'text-slate hover:text-night'
          }`}
        >
          <NbIcon icon="link" className="inline-block mr-2" size={16} />
          URL
        </button>
      </div>

      {/* Контент */}
      <div className="max-h-96 overflow-y-auto">
        {selectedTab === 'gallery' && (
          <div className="grid grid-cols-3 gap-3">
            {DEFAULT_IMAGES.map((img, index) => (
              <button
                key={index}
                onClick={() => onSelect(img)}
                className={
                  `
                  aspect-video rounded-lg overflow-hidden border-2 transition
                  ${value === img ? 'border-pine' : 'border-transparent hover:border-pine/30'}
                `
                }
              >
                <img
                  src={img}
                  alt={`Фото из галереи: ${String(img).replace(/^\//, '')}`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=No+Image'
                  }}
                />
              </button>
            ))}
          </div>
        )}

        {selectedTab === 'upload' && (
          <div className="space-y-4">
            {/* Зона загрузки */}
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-light-gray rounded-lg p-8 text-center cursor-pointer hover:border-pine hover:bg-pine/5 transition"
            >
              <NbIcon icon="cloud-upload" className="mx-auto mb-3 text-slate" size={44} />
              <p className="text-sm font-medium text-night mb-1">Перетащите изображения сюда</p>
              <p className="text-xs text-slate">или нажмите для выбора файлов</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {/* Загруженные изображения */}
            {uploadedImages.length > 0 && (
              <>
                <div className="text-sm font-medium text-slate">Загруженные ({uploadedImages.length})</div>
                <div className="grid grid-cols-3 gap-3">
                  {uploadedImages.map((img) => {
                    const ref = assetRef(img.id)
                    const thumb = assetUrls[img.id] || resolve(ref)
                    const isSelected = selectedAssetId === img.id
                    return (
                      <button
                        key={img.id}
                        onClick={() => onSelect(ref)}
                        className={
                          `
                          aspect-video rounded-lg overflow-hidden border-2 transition
                          ${isSelected ? 'border-pine' : 'border-transparent hover:border-pine/30'}
                        `
                        }
                        title={img.name}
                      >
                        <img
                          src={thumb || 'https://via.placeholder.com/400x300?text=Loading'}
                          alt={img.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=No+Image'
                          }}
                        />
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {selectedTab === 'url' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate mb-2">URL изображения</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleUrlSubmit()}
                  placeholder="https://example.com/image.jpg"
                  className="flex-1 px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                />
                <button
                  onClick={handleUrlSubmit}
                  className="px-4 py-2 bg-pine text-white rounded-lg hover:bg-pine/90 transition"
                >
                  <NbIcon icon="check" className="inline-block" size={18} />
                </button>
              </div>
            </div>

            {urlInput && (
              <div className="aspect-video bg-light-gray rounded-lg overflow-hidden">
                <img
                  src={urlInput}
                  alt="Предпросмотр по URL"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://via.placeholder.com/800x450?text=Invalid+URL'
                  }}
                />
              </div>
            )}

            <div className="bg-sky/10 border border-sky/20 rounded-lg p-3">
              <p className="text-xs text-slate">
                <NbIcon icon="info" className="inline-block text-sky mr-1" size={14} />
                Вставьте прямую ссылку на изображение (jpg, png, webp)
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
