import { useMediaGalleryStore } from '@store/mediaGalleryStore'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import ImagePicker from './ImagePicker'
import IconPicker from './IconPicker'
import FilePicker from './FilePicker'
import NbIcon from '@components/UI/NbIcon'

export default function MediaGalleryModals() {
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null)

  useEffect(() => {
    if (typeof document === 'undefined') return

    const id = 'nb-media-gallery-portal-root'
    let el = document.getElementById(id) as HTMLElement | null
    if (!el) {
      el = document.createElement('div')
      el.id = id
      document.body.appendChild(el)
    }
    setPortalRoot(el)
  }, [])

  const {
    isImagePickerOpen,
    currentImage,
    onImageSelect,
    closeImagePicker,

    isFilePickerOpen,
    currentFile,
    onFileSelect,
    closeFilePicker,
    
    isIconPickerOpen,
    currentIcon,
    currentIconStyle,
    currentIconColor,
    currentIconSize,
    onIconSelect,
    closeIconPicker,
    updateIconPickerState
  } = useMediaGalleryStore()

  const content = (
    <>
      {/* Image Picker Modal */}
      {isImagePickerOpen && (
        <div className="fixed inset-0 z-[200000] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-night/50 backdrop-blur-sm"
            onClick={closeImagePicker}
          />
          <div className="relative bg-white rounded-2xl shadow-nordic-lg w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-light-gray">
              <div>
                <h3 className="text-2xl font-heading font-bold text-night">
                  Медиа галерея
                </h3>
                <p className="text-sm text-slate mt-1">Выберите изображение из галереи или загрузите свое</p>
              </div>
              <button
                onClick={closeImagePicker}
                className="text-slate hover:text-night transition p-2"
              >
                <NbIcon icon="fa-times" className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <ImagePicker
                value={currentImage}
                onSelect={(url) => {
                  onImageSelect?.(url)
                  closeImagePicker()
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Icon Picker Modal */}
      {isIconPickerOpen && (
        <div className="fixed inset-0 z-[200000] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-night/50 backdrop-blur-sm"
            onClick={closeIconPicker}
          />
          <div className="relative bg-white rounded-2xl shadow-nordic-lg w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-light-gray">
              <div>
                <h3 className="text-2xl font-heading font-bold text-night">
                  Выбор иконки
                </h3>
                <p className="text-sm text-slate mt-1">Выберите SVG-иконку и настройте цвет и размер</p>
              </div>
              <button
                onClick={closeIconPicker}
                className="text-slate hover:text-night transition p-2"
              >
                <NbIcon icon="fa-times" className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <IconPicker
                value={currentIcon}
                iconStyle={currentIconStyle as any}
                color={currentIconColor}
                size={currentIconSize}
                onSelect={(icon) => {
                  updateIconPickerState(icon, undefined, undefined)
                }}
                onStyleChange={(style) => {
                  updateIconPickerState(undefined, style, undefined)
                }}
                onColorChange={(color) => {
                  updateIconPickerState(undefined, undefined, color)
                }}
                onSizeChange={(size) => {
                  updateIconPickerState(undefined, undefined, undefined, size)
                }}
              />
            </div>
            <div className="p-6 border-t border-light-gray flex justify-end gap-3">
              <button
                onClick={closeIconPicker}
                className="px-6 py-2 border border-light-gray text-slate rounded-lg hover:bg-light-gray transition"
              >
                Отмена
              </button>
              <button
                onClick={() => {
                  onIconSelect?.(currentIcon, currentIconStyle, currentIconColor, currentIconSize)
                  closeIconPicker()
                }}
                className="px-6 py-2 bg-pine text-white rounded-lg hover:bg-pine/90 transition"
              >
                <NbIcon icon="fa-check" className="w-4 h-4 mr-2 inline-block align-[-2px]" />
                Применить
              </button>
            </div>
          </div>
        </div>
      )}

      {/* File Picker Modal */}
      {isFilePickerOpen && (
        <div className="fixed inset-0 z-[200000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-night/50 backdrop-blur-sm" onClick={closeFilePicker} />
          <div className="relative bg-white rounded-2xl shadow-nordic-lg w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-light-gray">
              <div>
                <h3 className="text-2xl font-heading font-bold text-night">Файлы</h3>
                <p className="text-sm text-slate mt-1">Выберите файл или загрузите новый</p>
              </div>
              <button onClick={closeFilePicker} className="text-slate hover:text-night transition p-2">
                <NbIcon icon="fa-times" className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <FilePicker
                value={currentFile}
                onSelect={(url) => {
                  onFileSelect?.(url)
                  closeFilePicker()
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  )

  if (!portalRoot) return null
  return createPortal(content, portalRoot)
}
