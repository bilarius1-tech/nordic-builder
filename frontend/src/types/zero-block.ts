// Zero-Block Element Types
// Универсальная система элементов для конструктора блоков

export type ElementType = 
  | 'heading' 
  | 'subheading' 
  | 'text' 
  | 'button' 
  | 'image' 
  | 'icon' 
  | 'shape'
  | 'group'

export type PositionType = 'relative' | 'absolute'

export type ResponsiveBreakpoint = 'desktop' | 'tablet' | 'mobile'

// Базовая позиция элемента
export interface ElementPosition {
  type: PositionType
  x: number
  xUnit: 'px' | '%' | 'vw'
  y: number
  yUnit: 'px' | '%' | 'vh'
  zIndex: number
  rotate: number // градусы
  scale: number // 1 = 100%
}

// Размеры элемента
export interface ElementSize {
  width: number
  widthUnit: 'px' | '%' | 'auto'
  height: number
  heightUnit: 'px' | '%' | 'auto'
  minWidth?: number
  maxWidth?: number
  minHeight?: number
  maxHeight?: number
  aspectRatio?: string // '16/9', '4/3', etc
}

// Отступы
export interface ElementSpacing {
  paddingTop: number
  paddingRight: number
  paddingBottom: number
  paddingLeft: number
  marginTop: number
  marginRight: number
  marginBottom: number
  marginLeft: number
}

// Стили оформления
export interface ElementStyle {
  color?: string
  backgroundColor?: string
  backgroundImage?: string
  backgroundSize?: 'cover' | 'contain' | 'auto'
  backgroundPosition?: string
  
  // Границы
  borderWidth: number
  borderStyle: 'none' | 'solid' | 'dashed' | 'dotted'
  borderColor: string
  borderRadius: number
  
  // Тени
  boxShadow?: string
  textShadow?: string
  
  // Прозрачность
  opacity: number
  
  // Фильтры
  blur?: number
  brightness?: number
  contrast?: number
  saturate?: number
}

// Типографика (для текстовых элементов)
export interface ElementTypography {
  fontFamily: string
  fontSize: number
  fontWeight: number | string
  lineHeight: number
  letterSpacing: number
  textAlign: 'left' | 'center' | 'right' | 'justify'
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize'
  textDecoration?: 'none' | 'underline' | 'line-through'
}

// Действия (для кликабельных элементов)
export interface ElementAction {
  type: 'link' | 'scroll' | 'modal' | 'popup' | 'form' | 'custom'
  value: string // URL, block ID, modal ID, etc
  target?: '_blank' | '_self'
  scrollOffset?: number
  customJS?: string
}

// Адаптивные настройки
export interface ResponsiveSettings {
  desktop: Partial<ElementPosition & ElementSize & ElementStyle & ElementTypography>
  tablet: Partial<ElementPosition & ElementSize & ElementStyle & ElementTypography>
  mobile: Partial<ElementPosition & ElementSize & ElementStyle & ElementTypography>
  hideOn?: ResponsiveBreakpoint[]
}

// Контент элемента (зависит от типа)
export type ElementContent = 
  | { type: 'heading'; text: string; level: 1 | 2 | 3 | 4 | 5 | 6 }
  | { type: 'subheading'; text: string }
  | { type: 'text'; text: string; html?: boolean }
  | { type: 'button'; text: string; icon?: string; iconPosition?: 'left' | 'right' }
  | { type: 'image'; src: string; alt: string; lazy?: boolean }
  | { type: 'icon'; icon: string; style: 'fas' | 'far' | 'fab' }
  | { type: 'shape'; shape: 'rectangle' | 'circle' | 'ellipse' | 'triangle' | 'custom'; svg?: string }
  | { type: 'group'; elements: ZeroElement[] }

// Универсальный элемент
export interface ZeroElement {
  id: string
  type: ElementType
  name: string // для удобства в панели
  
  // Контент
  content: ElementContent
  
  // Позиционирование и размеры
  position: ElementPosition
  size: ElementSize
  spacing: ElementSpacing
  
  // Стили
  style: ElementStyle
  typography?: ElementTypography // только для текстовых
  
  // Адаптивность
  responsive?: ResponsiveSettings
  
  // Действия
  action?: ElementAction
  
  // Метаданные
  locked?: boolean
  visible?: boolean
  createdAt: number
  updatedAt: number
}

// Настройки фона блока
export interface ZeroBlockBackground {
  type: 'none' | 'color' | 'gradient' | 'image' | 'video' | 'pattern'
  
  // Цвет
  color?: string
  
  // Градиент
  gradient?: {
    angle: number
    colorStart: string
    colorEnd: string
    startOpacity: number
    endOpacity: number
  }
  
  // Изображение
  image?: string
  imageSize?: 'cover' | 'contain' | 'auto'
  imagePosition?: string
  imageRepeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y'
  
  // Видео
  video?: string
  videoOpacity?: number
  
  // Паттерн
  pattern?: string
  
  // Оверлей
  overlay?: {
    color: string
    opacity: number
    blur?: number
  }
  
  // Эффекты
  parallax?: boolean
  blur?: number
  brightness?: number
  contrast?: number
  saturate?: number
}

// Сетка (опционально)
export interface ZeroBlockGrid {
  enabled: boolean
  columns: number
  gap: number
  type: 'fixed' | 'flexible'
  maxWidth?: number
}

// Настройки блока
export interface ZeroBlockSettings {
  id: string
  anchor?: string // для якорных ссылок
  
  // Видимость
  visible: boolean
  hideOnDesktop: boolean
  hideOnTablet: boolean
  hideOnMobile: boolean
  
  // Размеры
  paddingTop: number
  paddingRight: number
  paddingBottom: number
  paddingLeft: number
  
  minHeight: number
  maxHeight?: number
  heightType: 'auto' | 'fixed' | 'min' | 'max' | 'viewport'
  
  // Выравнивание контента
  alignItems: 'flex-start' | 'center' | 'flex-end' | 'stretch'
  justifyContent: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around'
  
  // Адаптивные настройки
  responsivePadding?: {
    tablet?: { top: number; right: number; bottom: number; left: number }
    mobile?: { top: number; right: number; bottom: number; left: number }
  }
  
  responsiveHeight?: {
    tablet?: number
    mobile?: number
  }
}

// Главная структура Zero-Block
export interface ZeroBlockData {
  settings: ZeroBlockSettings
  background: ZeroBlockBackground
  grid?: ZeroBlockGrid
  elements: ZeroElement[]
}

// Экспортные форматы
export type ExportFormat = 'html' | 'react' | 'vue' | 'blade'

export interface ExportOptions {
  format: ExportFormat
  inlineStyles: boolean
  useTailwind: boolean
  minify: boolean
  includeComments: boolean
}
