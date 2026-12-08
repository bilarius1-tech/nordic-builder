import { create } from 'zustand'

interface MediaGalleryState {
  // Image Picker
  isImagePickerOpen: boolean
  currentImage: string
  onImageSelect: ((url: string) => void) | null

  // File Picker
  isFilePickerOpen: boolean
  currentFile: string
  onFileSelect: ((url: string) => void) | null
  
  // Icon Picker
  isIconPickerOpen: boolean
  currentIcon: string
  currentIconStyle: string
  currentIconColor: string
  currentIconSize?: number | null
  onIconSelect: ((icon: string, style: string, color: string, size?: number | null) => void) | null
  
  // Actions
  openImagePicker: (value: string, onSelect: (url: string) => void) => void
  closeImagePicker: () => void

  openFilePicker: (value: string, onSelect: (url: string) => void) => void
  closeFilePicker: () => void
  
  openIconPicker: (
    icon: string, 
    style: string, 
    color: string,
    onSelect: (icon: string, style: string, color: string, size?: number | null) => void,
    size?: number
  ) => void
  closeIconPicker: () => void
  
  // Icon state update during modal editing
  updateIconPickerState: (icon?: string, style?: string, color?: string, size?: number | null) => void
}

export const useMediaGalleryStore = create<MediaGalleryState>((set) => ({
  // Image Picker
  isImagePickerOpen: false,
  currentImage: '',
  onImageSelect: null,

  // File Picker
  isFilePickerOpen: false,
  currentFile: '',
  onFileSelect: null,
  
  // Icon Picker
  isIconPickerOpen: false,
  currentIcon: 'fa-star',
  currentIconStyle: 'fas',
  currentIconColor: '#2C5F2D',
  currentIconSize: undefined,
  onIconSelect: null,
  
  // Actions
  openImagePicker: (value, onSelect) => set({
    isImagePickerOpen: true,
    currentImage: value,
    onImageSelect: onSelect
  }),
  
  closeImagePicker: () => set({
    isImagePickerOpen: false,
    currentImage: '',
    onImageSelect: null
  }),

  openFilePicker: (value, onSelect) => set({
    isFilePickerOpen: true,
    currentFile: value,
    onFileSelect: onSelect
  }),

  closeFilePicker: () => set({
    isFilePickerOpen: false,
    currentFile: '',
    onFileSelect: null
  }),
  
  openIconPicker: (icon, style, color, onSelect, size) => set({
    isIconPickerOpen: true,
    currentIcon: icon,
    currentIconStyle: style,
    currentIconColor: color,
    currentIconSize: typeof size === 'number' ? size : undefined,
    onIconSelect: onSelect
  }),
  
  closeIconPicker: () => set({
    isIconPickerOpen: false,
    currentIcon: 'fa-star',
    currentIconStyle: 'fas',
    currentIconColor: '#2C5F2D',
    currentIconSize: undefined,
    onIconSelect: null
  }),
  
  updateIconPickerState: (icon, style, color, size) => set((state) => ({
    currentIcon: icon ?? state.currentIcon,
    currentIconStyle: style ?? state.currentIconStyle,
    currentIconColor: color ?? state.currentIconColor,
    currentIconSize: size === null ? null : typeof size === 'number' ? size : state.currentIconSize
  }))
}))
