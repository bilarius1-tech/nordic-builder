export type HelpArticle = {
  id: string
  title: string
  path: string
  icon: string
  tags: string[]
  description: string
}

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'quick-start',
    title: 'Быстрый старт',
    path: '/help/quick-start',
    icon: 'lucide:rocket',
    tags: ['старт'],
    description: 'Сценарий для новичка: собрать мини‑сайт и подготовить публикацию (экспорт + базовое SEO).',
  },
  {
    id: 'overview',
    title: 'Главная',
    path: '/help',
    icon: 'lucide:home',
    tags: ['старт'],
    description: 'Коротко: что такое Nordic Builder и как пользоваться справочным центром.',
  },
  {
    id: 'philosophy',
    title: 'Философия',
    path: '/help/philosophy',
    icon: 'lucide:brain',
    tags: ['старт', 'дизайн'],
    description: '«Дизайн сначала, код потом». Глобальные стили как пульт управления сайтом.',
  },
  {
    id: 'architecture',
    title: 'Архитектура',
    path: '/help/architecture',
    icon: 'lucide:settings',
    tags: ['старт', 'seo', 'скорость'],
    description: 'Надёжный фундамент: SEO‑подготовка, чистая структура и скорость загрузки.',
  },
  {
    id: 'export',
    title: 'Экспорт',
    path: '/help/export',
    icon: 'lucide:download',
    tags: ['экспорт', 'скорость'],
    description: 'Portable/Pretty ссылки, runtime site.js и сценарии публикации на хостинг/в подпапку/file://.',
  },
  {
    id: 'seo-prerender',
    title: 'SEO и prerender',
    path: '/help/seo-prerender',
    icon: 'lucide:search',
    tags: ['seo', 'ии', 'скорость'],
    description: 'Canonical/robots/sitemap/JSON‑LD и как устроен SEO‑prerender при деплое.',
  },
  {
    id: 'design-system',
    title: 'Дизайн‑система',
    path: '/help/design-system',
    icon: 'lucide:palette',
    tags: ['дизайн', 'старт'],
    description: 'Токены, роли и единый визуальный язык: как быстро менять стиль всего сайта.',
  },
]

export const HELP_TAGS: string[] = Array.from(
  new Set(
    HELP_ARTICLES.flatMap((a) => (Array.isArray(a.tags) ? a.tags : [])).map((t) => String(t || '').trim()).filter(Boolean),
  ),
).sort((a, b) => a.localeCompare(b, 'ru'))

export function filterHelpArticles({
  query,
  tag,
}: {
  query: string
  tag: string | null
}): HelpArticle[] {
  const q = String(query || '').trim().toLowerCase()
  const selectedTag = tag ? String(tag).trim().toLowerCase() : ''

  return HELP_ARTICLES.filter((a) => {
    const matchesTag = selectedTag
      ? (a.tags || []).some((t) => String(t).trim().toLowerCase() === selectedTag)
      : true

    if (!matchesTag) return false
    if (!q) return true

    const hay = `${a.title}\n${a.description}\n${(a.tags || []).join(' ')}`.toLowerCase()
    return hay.includes(q)
  })
}
