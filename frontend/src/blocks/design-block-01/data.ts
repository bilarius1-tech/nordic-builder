export type DesignBreakpoint = 'desktop' | 'mobile'

export type DesignElementType = 'text' | 'image' | 'button' | 'shape' | 'icon'

export type Box = {
  x: number
  y: number
  w: number
  h: number
}

export type CommonStyleProps = {
  /** Degrees. Applied via CSS transform on the element wrapper. */
  rotate?: number

  /** CSS box-shadow string, applied to the most suitable node (type-specific). */
  boxShadow?: string

  /** Border (stroke) settings, applied type-specifically (button/img/shape/wrapper). */
  borderWidth?: number
  borderColor?: string
  borderStyle?: 'solid' | 'dashed' | 'dotted'
}

export type TextElementProps = CommonStyleProps & {
  text: string
  fontFamily: string
  color: string
  fontSize: number
  fontWeight: number
  lineHeight: number
  letterSpacing?: number
  textAlign: 'left' | 'center' | 'right'
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize'
  fontStyle?: 'normal' | 'italic'
  textDecoration?: 'none' | 'underline' | 'line-through'
}

export type ImageElementProps = CommonStyleProps & {
  src: string
  alt: string
  objectFit: 'cover' | 'contain'
  borderRadius: number
}

export type LinkKind = 'none' | 'external' | 'internal' | 'scroll' | 'phone' | 'email' | 'file' | 'custom'

export type LinkValue = {
  kind: LinkKind
  href?: string
  target?: '_self' | '_blank'
}

export type ButtonElementProps = CommonStyleProps & {
  text: string
  // Backward compat: старые проекты могли хранить строку href
  href?: string
  // Unified link model (как в LinkFieldRenderer)
  link?: string | LinkValue
  textColor: string
  backgroundColor: string
  /** Optional: allows CSS gradients / advanced backgrounds while keeping backgroundColor for color picker + states. */
  backgroundCss?: string
  /** Optional: CSS background for hover (e.g., gradients). If set, takes precedence over hoverBackgroundColor. */
  hoverBackgroundCss?: string
  /** Optional: CSS background for active (e.g., gradients). If set, takes precedence over activeBackgroundColor. */
  activeBackgroundCss?: string
  borderRadius: number
  fontSize: number
  fontWeight: number

  // Layout
  paddingX?: number
  paddingY?: number

  // States (optional, чтобы старые проекты работали без миграции)
  hoverTextColor?: string
  hoverBackgroundColor?: string
  activeTextColor?: string
  activeBackgroundColor?: string
  disabled?: boolean
  disabledTextColor?: string
  disabledBackgroundColor?: string
}

export type ShapeElementProps = CommonStyleProps & {
  shape: 'rect' | 'circle'
  fill: string
  /** Optional: allows CSS gradients / advanced fills while keeping fill for color picker. */
  fillCss?: string
  borderRadius: number

  // Visual effects
  opacity?: number // 0..100
  blur?: number // px (blur the shape itself)

  // Glass / frosted effect (blur what's behind the shape)
  glass?: boolean
  backdropBlur?: number // px
}

export type IconElementProps = CommonStyleProps & {
  iconClass: string
  color: string
  size: number
}

export type ElementProps = TextElementProps | ImageElementProps | ButtonElementProps | ShapeElementProps | IconElementProps

export type ElementPatch = {
  box?: Partial<Box>
  props?: Partial<ElementProps>
}

export type DesignElement = {
  id: string
  type: DesignElementType
  name: string
  zIndex: number
  hidden?: boolean
  locked?: boolean
  groupId?: string

  desktop: { box: Box; props: ElementProps }
  mobile?: ElementPatch
}

export type DesignBlockData = {
  backgroundColor: string
  minHeightDesktop: number
  minHeightMobile: number

  // Editor UX
  snapToGrid?: boolean
  gridSize?: number
  snapThreshold?: number
  showGuides?: boolean
  showColumnsGrid?: boolean

  elements: DesignElement[]
}

const uid = () => `el_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`

export const designBlock01Default: DesignBlockData = {
  backgroundColor: '#ffffff',
  minHeightDesktop: 520,
  minHeightMobile: 520,
  snapToGrid: true,
  gridSize: 8,
  snapThreshold: 6,
  showGuides: true,
  showColumnsGrid: false,
  elements: [
    {
      id: uid(),
      type: 'text',
      name: 'Заголовок',
      zIndex: 1,
      desktop: {
        box: { x: 64, y: 64, w: 720, h: 140 },
        props: {
          text: 'Дизайн блок — секция с нуля',
          fontFamily: 'Inter',
          color: '#0f172a',
          fontSize: 54,
          fontWeight: 800,
          lineHeight: 1.05,
          textAlign: 'left',
        } satisfies TextElementProps,
      },
      mobile: {
        box: { x: 40, y: 56, w: 688, h: 140 },
        props: { fontSize: 44 } as any,
      },
    },
    {
      id: uid(),
      type: 'text',
      name: 'Подзаголовок',
      zIndex: 2,
      desktop: {
        box: { x: 64, y: 220, w: 720, h: 120 },
        props: {
          text: 'Добавляйте элементы (текст/кнопка/картинка/фигуры/иконки), двигайте мышкой и настраивайте под mobile/phone.',
          fontFamily: 'Inter',
          color: '#334155',
          fontSize: 18,
          fontWeight: 500,
          lineHeight: 1.5,
          textAlign: 'left',
        } satisfies TextElementProps,
      },
      mobile: {
        box: { x: 40, y: 200, w: 688, h: 140 },
      },
    },
    {
      id: uid(),
      type: 'button',
      name: 'Кнопка',
      zIndex: 3,
      desktop: {
        box: { x: 64, y: 370, w: 260, h: 56 },
        props: {
          text: 'Нажми меня',
          link: { kind: 'scroll', href: '#' },
          textColor: '#ffffff',
          backgroundColor: '#14532d',
          hoverTextColor: '#ffffff',
          hoverBackgroundColor: '#166534',
          activeTextColor: '#ffffff',
          activeBackgroundColor: '#14532d',
          disabled: false,
          disabledTextColor: '#ffffff',
          disabledBackgroundColor: '#94a3b8',
          borderRadius: 14,
          fontSize: 16,
          fontWeight: 700,
          paddingX: 22,
          paddingY: 14,
        } satisfies ButtonElementProps,
      },
      mobile: { box: { x: 40, y: 360, w: 280, h: 56 } },
    },
  ],
}
