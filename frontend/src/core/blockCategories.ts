export type BlockCategory = {
  id: string
  name: string
  emoji: string
  faIcon: string
}

// Единый источник правды для категорий блоков.
// Используется в UI (emoji + NbIcon). Иконка поддерживает:
// - "lucide:<name>" (предпочтительно)
// - legacy "fa-..." (маппится на Lucide)
// - SVG refs (например: nb-asset://brand.svg)
export const BASE_BLOCK_CATEGORIES: BlockCategory[] = [
  { id: 'menu', name: 'Меню', emoji: '🍔', faIcon: 'lucide:menu' },
  { id: 'hero', name: 'Обложки', emoji: '🎯', faIcon: 'lucide:flag' },
  { id: 'about', name: 'О компании', emoji: '🏢', faIcon: 'lucide:building-2' },
  { id: 'advantages', name: 'Преимущества', emoji: '⭐', faIcon: 'lucide:star' },
  { id: 'features', name: 'Возможности', emoji: '✨', faIcon: 'lucide:wand' },
  { id: 'team', name: 'Команда', emoji: '👥', faIcon: 'lucide:users' },
  { id: 'partners', name: 'Партнёры', emoji: '🤝', faIcon: 'lucide:handshake' },
  { id: 'grids', name: 'Сетки', emoji: '🧱', faIcon: 'lucide:layout-grid' },
  { id: 'steps', name: 'Этапы', emoji: '🧭', faIcon: 'lucide:compass' },
  { id: 'testimonials', name: 'Отзывы', emoji: '💬', faIcon: 'lucide:message-circle' },
  { id: 'text', name: 'Текст', emoji: '📰', faIcon: 'lucide:pilcrow' },
  { id: 'page', name: 'Страницы', emoji: '📄', faIcon: 'lucide:file-text' },
  { id: 'gallery', name: 'Галерея', emoji: '🖼️', faIcon: 'lucide:image' },
  { id: 'sliders', name: 'Слайдеры', emoji: '🎞️', faIcon: 'lucide:sliders-horizontal' },
  { id: 'media', name: 'Медиа', emoji: '🎬', faIcon: 'lucide:video' },
  { id: 'code', name: 'Код', emoji: '🧩', faIcon: 'lucide:code-2' },
  { id: 'shop', name: 'Товары', emoji: '🛍️', faIcon: 'lucide:shopping-cart' },
  { id: 'pricing', name: 'Прайсы', emoji: '💳', faIcon: 'lucide:tag' },
  { id: 'divider', name: 'Разделитель', emoji: '➖', faIcon: 'lucide:grip-horizontal' },
  { id: 'form', name: 'Формы', emoji: '🧮', faIcon: 'lucide:calculator' },
  { id: 'faq', name: 'Вопросы', emoji: '❓', faIcon: 'lucide:circle-help' },
  { id: 'contacts', name: 'Контакты', emoji: '📞', faIcon: 'lucide:phone' },
  { id: 'footer', name: 'Подвал', emoji: '🦶', faIcon: 'lucide:footprints' },
  { id: 'custom', name: 'Дизайн', emoji: '🎨', faIcon: 'lucide:palette' },
]

const CATEGORY_BY_ID = new Map(BASE_BLOCK_CATEGORIES.map((c) => [c.id, c]))

/**
 * Строгий список категорий — только из реестра, в заданном порядке.
 * Используйте в UI, где важна стабильная навигация (модалка добавления блоков и т.п.).
 */
export function getUiCategoriesStrict(): BlockCategory[] {
  return BASE_BLOCK_CATEGORIES
}

export function isKnownCategoryId(categoryId: string | null | undefined): boolean {
  const id = String(categoryId || '').trim()
  return !!id && CATEGORY_BY_ID.has(id)
}

/**
 * Нормализует категорию блока для UI-фильтрации.
 * - известные категории остаются как есть
 * - неизвестные/пустые уходят в 'custom'
 */
export function normalizeCategoryId(categoryId: string | null | undefined): string {
  const id = String(categoryId || '').trim()
  if (!id) return 'custom'
  return CATEGORY_BY_ID.has(id) ? id : 'custom'
}

export function getCategoryMeta(categoryId: string | null | undefined): BlockCategory | null {
  const id = String(categoryId || '').trim()
  return (id && CATEGORY_BY_ID.get(id)) || null
}

export function getUiCategoriesFromBlocks(blocks: Array<{ category?: string }>, fallbackIcon?: Partial<BlockCategory>) {
  const known = new Map(BASE_BLOCK_CATEGORIES.map((c) => [c.id, c]))
  const present = new Set(blocks.map((b) => String((b as any)?.category || 'custom')))
  const result = [...BASE_BLOCK_CATEGORIES]

  for (const id of Array.from(present).sort((a, b) => a.localeCompare(b))) {
    if (!known.has(id)) {
      result.push({
        id,
        name: id,
        emoji: fallbackIcon?.emoji || '🧩',
        faIcon: fallbackIcon?.faIcon || 'lucide:layers',
      })
    }
  }

  return result
}
