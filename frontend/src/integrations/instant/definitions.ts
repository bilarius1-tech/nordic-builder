import type { InstantCategoryOption, InstantContentTypeOption } from './types'

export const FALLBACK_INSTANT_CONTENT_TYPES: InstantContentTypeOption[] = [
  { id: 'news', label: 'Новости', entityType: 'news' },
  { id: 'articles', label: 'Статьи', entityType: 'articles' },
  { id: 'catalog', label: 'Каталог', entityType: 'catalog' },
  { id: 'team', label: 'Команда', entityType: 'team' },
]

export const FALLBACK_INSTANT_CATEGORIES: InstantCategoryOption[] = [
  { id: 'company-news', label: 'Новости компании', entityType: 'news' },
  { id: 'promotions', label: 'Акции', entityType: 'news' },
  { id: 'guides', label: 'Гайды', entityType: 'articles' },
  { id: 'cases', label: 'Кейсы', entityType: 'articles' },
  { id: 'featured', label: 'Популярное', entityType: 'catalog' },
  { id: 'stairs', label: 'Лестницы', entityType: 'catalog' },
  { id: 'management', label: 'Руководство', entityType: 'team' },
  { id: 'field-team', label: 'Монтажная команда', entityType: 'team' },
]
