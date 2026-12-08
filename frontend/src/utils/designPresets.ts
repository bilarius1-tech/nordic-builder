export type PalettePreset = {
  id: string
  name: string
  primary: string
  hover: string
  text: string
  category?: 'universal' | 'business' | 'creative' | 'niche'
}

export type TypographyPreset = {
  id: string
  name: string
  headingFont: string
  subheadingFont: string
  headingWeight?: number
  subheadingWeight?: number
  headingLineHeight?: number
  textLineHeight?: number
}

export type CardStylePreset = {
  id: string
  name: string
  cardColor: string
  cardOpacity: number
  borderRadius: 'none' | 'small' | 'medium' | 'large' | 'full'
  borderWidthPx: number
  shadowStrength: number
}

// Комбо-пресет: объединяет всё в один клик
export type StylePreset = {
  id: string
  name: string
  description: string
  icon: string
  palette: string // ID палитры
  typography: string // ID типографики
  cardStyle: string // ID стиля карточек
  buttonRadius: 'none' | 'small' | 'medium' | 'large' | 'full'
}

// =============================================
// ПАЛИТРЫ (расширенный набор)
// =============================================
export const PALETTE_PRESETS: PalettePreset[] = [
  // Универсальные
  { id: 'forest', name: 'Nordic Forest', primary: '#2C5F2D', hover: '#1f4420', text: '#FFFFFF', category: 'universal' },
  { id: 'night', name: 'Nordic Night', primary: '#1A1A1A', hover: '#000000', text: '#FFFFFF', category: 'universal' },
  { id: 'ocean', name: 'Nordic Ocean', primary: '#17E6E6', hover: '#12bcbc', text: '#0E2E2E', category: 'universal' },
  { id: 'blue', name: 'Nordic Blue', primary: '#293ACC', hover: '#1f2ea1', text: '#FFFFFF', category: 'universal' },
  { id: 'light', name: 'Light', primary: '#FFFFFF', hover: '#f2f2f2', text: '#1A1A1A', category: 'universal' },
  
  // Бизнес / Консалтинг
  { id: 'corporate', name: 'Corporate', primary: '#0F172A', hover: '#1E293B', text: '#FFFFFF', category: 'business' },
  { id: 'trust', name: 'Trust Blue', primary: '#1E40AF', hover: '#1E3A8A', text: '#FFFFFF', category: 'business' },
  { id: 'gold', name: 'Premium Gold', primary: '#B8860B', hover: '#996F00', text: '#FFFFFF', category: 'business' },
  
  // Креатив / Блогеры
  { id: 'violet', name: 'Tech Violet', primary: '#7C3AED', hover: '#6D28D9', text: '#FFFFFF', category: 'creative' },
  { id: 'rose', name: 'Soft Rose', primary: '#EC4899', hover: '#DB2777', text: '#FFFFFF', category: 'creative' },
  { id: 'coral', name: 'Coral', primary: '#F97316', hover: '#EA580C', text: '#FFFFFF', category: 'creative' },
  { id: 'gradient-blue', name: 'Sky Blue', primary: '#0EA5E9', hover: '#0284C7', text: '#FFFFFF', category: 'creative' },
  
  // Нишевые
  { id: 'mint', name: 'Fresh Mint', primary: '#10B981', hover: '#059669', text: '#FFFFFF', category: 'niche' },
  { id: 'burgundy', name: 'Burgundy', primary: '#881337', hover: '#701A3B', text: '#FFFFFF', category: 'niche' },
  { id: 'sand', name: 'Warm Sand', primary: '#D4A574', hover: '#C4956A', text: '#1A1A1A', category: 'niche' },
]

// =============================================
// ТИПОГРАФИКА
// =============================================
export const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
  { 
    id: 'editorial', 
    name: 'Editorial', 
    headingFont: 'Playfair Display', 
    subheadingFont: 'Merriweather',
    headingWeight: 700,
    subheadingWeight: 400,
    headingLineHeight: 1.1,
    textLineHeight: 1.7
  },
  { 
    id: 'modern', 
    name: 'Modern', 
    headingFont: 'Oswald', 
    subheadingFont: 'Inter',
    headingWeight: 600,
    subheadingWeight: 400,
    headingLineHeight: 1.15,
    textLineHeight: 1.6
  },
  { 
    id: 'classic', 
    name: 'Classic', 
    headingFont: 'Cormorant', 
    subheadingFont: 'Literata',
    headingWeight: 700,
    subheadingWeight: 400,
    headingLineHeight: 1.2,
    textLineHeight: 1.8
  },
  { 
    id: 'minimal', 
    name: 'Minimal', 
    headingFont: 'Inter', 
    subheadingFont: 'Inter',
    headingWeight: 700,
    subheadingWeight: 400,
    headingLineHeight: 1.2,
    textLineHeight: 1.6
  },
  { 
    id: 'bold', 
    name: 'Bold', 
    headingFont: 'Oswald', 
    subheadingFont: 'Roboto',
    headingWeight: 800,
    subheadingWeight: 400,
    headingLineHeight: 1.05,
    textLineHeight: 1.6
  },
]

// =============================================
// СТИЛИ КАРТОЧЕК
// =============================================
export const CARD_STYLE_PRESETS: CardStylePreset[] = [
  { 
    id: 'clean', 
    name: 'Чистый', 
    cardColor: '#FFFFFF', 
    cardOpacity: 100,
    borderRadius: 'large',
    borderWidthPx: 0,
    shadowStrength: 0.8
  },
  { 
    id: 'glass', 
    name: 'Стекло', 
    cardColor: '#FFFFFF', 
    cardOpacity: 70,
    borderRadius: 'large',
    borderWidthPx: 1,
    shadowStrength: 0.5
  },
  { 
    id: 'solid', 
    name: 'Плотный', 
    cardColor: '#F8FAFC', 
    cardOpacity: 100,
    borderRadius: 'medium',
    borderWidthPx: 1,
    shadowStrength: 0
  },
  { 
    id: 'dark', 
    name: 'Тёмный', 
    cardColor: '#1E293B', 
    cardOpacity: 95,
    borderRadius: 'large',
    borderWidthPx: 0,
    shadowStrength: 1.2
  },
  { 
    id: 'minimal', 
    name: 'Минимал', 
    cardColor: '#FFFFFF', 
    cardOpacity: 100,
    borderRadius: 'small',
    borderWidthPx: 1,
    shadowStrength: 0
  },
]

// =============================================
// КОМБО-ПРЕСЕТЫ (стили "в один клик")
// =============================================
export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'business',
    name: 'Бизнес',
    description: 'Строгий корпоративный стиль',
    icon: 'fas fa-briefcase',
    palette: 'corporate',
    typography: 'modern',
    cardStyle: 'solid',
    buttonRadius: 'small'
  },
  {
    id: 'creative',
    name: 'Креатив',
    description: 'Яркий и современный',
    icon: 'fas fa-palette',
    palette: 'violet',
    typography: 'bold',
    cardStyle: 'glass',
    buttonRadius: 'large'
  },
  {
    id: 'editorial',
    name: 'Журнальный',
    description: 'Классический редакционный',
    icon: 'fas fa-newspaper',
    palette: 'night',
    typography: 'editorial',
    cardStyle: 'clean',
    buttonRadius: 'medium'
  },
  {
    id: 'minimal',
    name: 'Минимал',
    description: 'Чистый и простой',
    icon: 'fas fa-minus',
    palette: 'light',
    typography: 'minimal',
    cardStyle: 'minimal',
    buttonRadius: 'none'
  },
  {
    id: 'nature',
    name: 'Природа',
    description: 'Спокойный и естественный',
    icon: 'fas fa-leaf',
    palette: 'forest',
    typography: 'classic',
    cardStyle: 'clean',
    buttonRadius: 'large'
  },
  {
    id: 'luxury',
    name: 'Премиум',
    description: 'Роскошный и элегантный',
    icon: 'fas fa-gem',
    palette: 'gold',
    typography: 'editorial',
    cardStyle: 'dark',
    buttonRadius: 'small'
  },
]
