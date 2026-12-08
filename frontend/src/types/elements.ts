/**
 * 🧱 Element-Based Block Architecture
 * 
 * Ключевая идея: Блок = набор управляемых элементов
 * Каждый элемент имеет type, content, props
 * 
 * Двухконтурное редактирование:
 * - InlineToolbar (быстрое: Bold, Italic, Link)
 * - Sidebar (полное: fontSize, margin, color)
 */

// ============================================
// 🎨 Element Types (базовые примитивы)
// ============================================

export type ElementType = 
  | 'text'      // Заголовки, параграфы, списки
  | 'button'    // Кнопки, ссылки
  | 'image'     // Картинки
  | 'icon'      // Иконки Font Awesome
  | 'container' // Группировка элементов
  | 'spacer'    // Отступы между элементами

// ============================================
// 🎯 Base Element (общая структура)
// ============================================

export interface BaseElement {
  id: string
  type: ElementType
  visible: boolean
}

// ============================================
// 📝 Text Element (h1, h2, p, ul, ol)
// ============================================

export interface TextElementProps {
  tag: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'ul' | 'ol'
  fontFamily?: string
  fontWeight?: 300 | 400 | 500 | 600 | 700 | 800 | 900
  fontSize?: number // px
  /**
   * Optional mobile font size (px) for responsive clamp.
   * If set, renderer will use clamp(fontSizeMobile..fontSize).
   */
  fontSizeMobile?: number // px
  lineHeight?: number // px или %
  letterSpacing?: number // px
  color?: string
  textAlign?: 'left' | 'center' | 'right' | 'justify'
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize'
  textDecoration?: 'none' | 'underline' | 'line-through'
  textShadow?: string
  margin?: [number, number, number, number] // top, right, bottom, left
  padding?: [number, number, number, number]
  maxWidth?: number // px или %
}

export interface TextElement extends BaseElement {
  type: 'text'
  content: string // HTML content (для bold, italic, links)
  props: TextElementProps
}

// ============================================
// 🔘 Button Element
// ============================================

export interface ButtonElementProps {
  text: string
  icon?: string // Font Awesome class
  iconPosition?: 'left' | 'right'
  link?: string
  linkType?: 'external' | 'internal' | 'modal' | 'scroll'
  target?: '_self' | '_blank'
  
  // Design
  backgroundColor?: string
  textColor?: string
  fontSize?: number
  /** Optional mobile font size (px) for responsive clamp. */
  fontSizeMobile?: number
  fontWeight?: 300 | 400 | 500 | 600 | 700
  padding?: [number, number, number, number]
  borderRadius?: number | string
  borderWidth?: number
  borderColor?: string
  boxShadow?: string
  
  // Hover
  hoverBackgroundColor?: string
  hoverTextColor?: string
  hoverTransform?: string // scale(1.05)
  transition?: string // all 0.3s ease
  
  // Spacing
  margin?: [number, number, number, number]
  width?: number | 'auto' | 'full'
}

export interface ButtonElement extends BaseElement {
  type: 'button'
  props: ButtonElementProps
}

// ============================================
// 🖼️ Image Element
// ============================================

export interface ImageElementProps {
  src: string
  alt?: string
  width?: number | '100%'
  height?: number | 'auto'
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down'
  borderRadius?: number | string
  boxShadow?: string
  margin?: [number, number, number, number]
  filter?: string // grayscale(100%), blur(5px)
  opacity?: number // 0-1
  
  // Lazy loading
  loading?: 'lazy' | 'eager'
  
  // Link wrapper
  link?: string
  linkTarget?: '_self' | '_blank'
}

export interface ImageElement extends BaseElement {
  type: 'image'
  props: ImageElementProps
}

// ============================================
// ⭐ Icon Element
// ============================================

export interface IconElementProps {
  icon: string // fa-rocket
  iconStyle: 'fas' | 'far' | 'fab' // solid, regular, brands
  size?: number // px
  color?: string
  backgroundColor?: string
  borderRadius?: number | string // для круглых иконок
  padding?: number
  margin?: [number, number, number, number]
  rotation?: number // degrees
  animation?: 'spin' | 'pulse' | 'none'
}

export interface IconElement extends BaseElement {
  type: 'icon'
  props: IconElementProps
}

// ============================================
// 📦 Container Element (группировка)
// ============================================

export interface ContainerElementProps {
  layout: 'flex' | 'grid' | 'stack'
  direction?: 'row' | 'column'
  alignItems?: 'start' | 'center' | 'end' | 'stretch'
  justifyContent?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'
  gap?: number // px
  gridColumns?: number
  backgroundColor?: string
  padding?: [number, number, number, number]
  borderRadius?: number | string
  boxShadow?: string
  maxWidth?: number
}

export interface ContainerElement extends BaseElement {
  type: 'container'
  children: Element[] // Вложенные элементы
  props: ContainerElementProps
}

// ============================================
// ↔️ Spacer Element (отступы)
// ============================================

export interface SpacerElementProps {
  height?: number // px
  width?: number // px или 100%
}

export interface SpacerElement extends BaseElement {
  type: 'spacer'
  props: SpacerElementProps
}

// ============================================
// 🧩 Union Type для всех элементов
// ============================================

export type Element = 
  | TextElement
  | ButtonElement
  | ImageElement
  | IconElement
  | ContainerElement
  | SpacerElement

// ============================================
// 📋 Element Schema (для schema-driven UI)
// ============================================

export interface ElementSchema {
  type: ElementType
  label: string
  icon: string
  defaultProps: any
  propsSchema: Record<string, any> // Schema для автогенерации UI
}

// ============================================
// 🎯 Block Structure (element-based)
// ============================================

export interface ElementBasedBlock {
  id: string
  type: string // 'hero-01', 'features-grid', etc.
  version: string
  
  // Элементы блока (ключевое!)
  elements: Record<string, Element>
  
  // Настройки контейнера блока
  layout: {
    contentWidth: number
    contentWidthUnit: 'px' | '%' | 'vw'
    padding: [number, number, number, number]
    minHeight?: number
    background: {
      type: 'color' | 'gradient' | 'image'
      color?: string
      gradient?: string
      image?: string
    }
  }
  
  visible: boolean
}

// ============================================
// 🎨 Selected Element State (для редактирования)
// ============================================

export interface SelectedElement {
  blockId: string
  elementId: string
  element: Element
}

// ============================================
// 🛠️ Inline Toolbar Actions
// ============================================

export type InlineAction = 
  | 'bold'
  | 'italic'
  | 'underline'
  | 'link'
  | 'unlink'
  | 'list-ul'
  | 'list-ol'
  | 'align-left'
  | 'align-center'
  | 'align-right'
  | 'clear-format'

// ============================================
// 📊 Element Registry (типы элементов)
// ============================================

export interface ElementRegistry {
  [key: string]: ElementSchema
}
