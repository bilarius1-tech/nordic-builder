import type { Page, Project, ProjectSettings } from '@/types'

export type SeoIssue = {
  id: string
  severity: 'good' | 'warn' | 'bad'
  title: string
  detail?: string
  points: number
}

export function normalizeSiteUrl(input: string): {
  normalized: string
  isValid: boolean
  error?: string
} {
  const raw = String(input || '').trim()
  if (!raw) return { normalized: '', isValid: false, error: 'Не задан' }

  // auto-prefix https:// if scheme missing
  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw) ? raw : `https://${raw}`

  try {
    const url = new URL(withScheme)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return { normalized: raw, isValid: false, error: 'Только http/https' }
    }
    if (!url.hostname) {
      return { normalized: raw, isValid: false, error: 'Нет домена' }
    }
    // Keep pathname (allows hosting in subfolders), strip query/hash.
    const path = url.pathname && url.pathname !== '/' ? String(url.pathname).replace(/\/+$/g, '') : ''
    const normalized = `${url.protocol}//${url.host}${path}`.replace(/\/+$/g, '')
    return { normalized, isValid: true }
  } catch {
    return { normalized: raw, isValid: false, error: 'Некорректный URL' }
  }
}

export function canonicalFrom({ siteUrl, slug }: { siteUrl: string; slug: string }): string {
  const base = String(siteUrl || '').trim().replace(/\/+$/g, '')
  if (!base) return ''
  const s = String(slug || '').trim()
  const dir = !s || s === 'index' ? '' : s.replace(/^\/+|\/+$/g, '')
  return dir ? `${base}/${dir}/` : `${base}/`
}

export function normalizeVerificationCode(input: string): string {
  const raw = String(input || '').trim()
  if (!raw) return ''

  const contentMatch = raw.match(/content\s*=\s*["']([^"']+)["']/i)
  if (contentMatch?.[1]) return String(contentMatch[1]).trim()

  const keyMatch = raw.match(/(?:yandex-verification|google-site-verification)\s*[:=]\s*([a-zA-Z0-9_-]+)/i)
  if (keyMatch?.[1]) return String(keyMatch[1]).trim()

  return raw
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

function scoreTextLength(text: string, min: number, max: number) {
  const len = String(text || '').trim().length
  if (len === 0) return { ok: false, len }
  return { ok: len >= min && len <= max, len }
}

export function computeSiteSeoIssues(settings: ProjectSettings | undefined, projectName: string | undefined): {
  score: number
  issues: SeoIssue[]
} {
  const s: any = settings || {}
  const issues: SeoIssue[] = []

  // 100pt model (site-only)
  let score = 0

  // siteUrl (25)
  const siteUrlCheck = normalizeSiteUrl(String(s.siteUrl || ''))
  if (siteUrlCheck.isValid) {
    score += 25
    issues.push({ id: 'siteUrl', severity: 'good', title: 'URL сайта задан', detail: siteUrlCheck.normalized, points: 25 })
  } else {
    issues.push({
      id: 'siteUrl',
      severity: 'bad',
      title: 'Не задан URL сайта',
      detail: 'Настройки сайта → Основные → URL сайта (нужен для canonical и sitemap.xml)',
      points: 25,
    })
  }

  // siteTitle (25)
  const title = String(s.siteTitle || projectName || '').trim()
  const titleCheck = scoreTextLength(title, 10, 60)
  if (titleCheck.ok) {
    score += 25
    issues.push({ id: 'siteTitle', severity: 'good', title: 'Название сайта ок', detail: `${titleCheck.len} символов`, points: 25 })
  } else {
    issues.push({
      id: 'siteTitle',
      severity: titleCheck.len === 0 ? 'bad' : 'warn',
      title: 'Название сайта не оптимально',
      detail: titleCheck.len === 0 ? 'Заполните siteTitle' : `Сейчас ${titleCheck.len} символов (лучше 10–60)`,
      points: 25,
    })
    if (titleCheck.len > 0) score += 10
  }

  // siteDescription (25)
  const desc = String(s.siteDescription || '').trim()
  const descCheck = scoreTextLength(desc, 50, 160)
  if (descCheck.ok) {
    score += 25
    issues.push({ id: 'siteDescription', severity: 'good', title: 'Описание сайта ок', detail: `${descCheck.len} символов`, points: 25 })
  } else {
    issues.push({
      id: 'siteDescription',
      severity: descCheck.len === 0 ? 'warn' : 'warn',
      title: 'Описание сайта можно улучшить',
      detail: descCheck.len === 0 ? 'Добавьте описание по умолчанию' : `Сейчас ${descCheck.len} символов (лучше 50–160)`,
      points: 25,
    })
    if (descCheck.len > 0) score += 10
  }

  // ogImage (15)
  const ogImage = String(s.ogImage || '').trim()
  if (ogImage) {
    score += 15
    issues.push({ id: 'ogImage', severity: 'good', title: 'OG изображение задано', points: 15 })
  } else {
    issues.push({
      id: 'ogImage',
      severity: 'warn',
      title: 'Нет OG изображения',
      detail: 'Настройки сайта → SEO → OpenGraph изображение (рекомендуется для соцсетей и сниппетов)',
      points: 15,
    })
    score += 5
  }

  // language (10)
  const lang = String(s.language || 'ru').trim() || 'ru'
  if (lang) {
    score += 10
    issues.push({ id: 'language', severity: 'good', title: 'Язык сайта задан', detail: lang, points: 10 })
  }

  score = clamp(Math.round(score), 0, 100)
  return { score, issues }
}

export function computePageSeoIssues(project: Project, page: Page): {
  score: number
  issues: SeoIssue[]
  canonical: string
} {
  const settings: any = project?.settings || {}
  const siteUrlNorm = normalizeSiteUrl(String(settings.siteUrl || ''))
  const canonical = siteUrlNorm.isValid ? canonicalFrom({ siteUrl: siteUrlNorm.normalized, slug: page.slug }) : ''

  const issues: SeoIssue[] = []
  let score = 0

  // publish (10)
  if ((page as any).published !== false) {
    score += 10
    issues.push({ id: 'published', severity: 'good', title: 'Страница публикуется', points: 10 })
  } else {
    issues.push({ id: 'published', severity: 'bad', title: 'Страница draft', detail: 'Не попадёт в экспорт и sitemap', points: 10 })
  }

  // slug (10)
  const slug = String(page.slug || '').trim()
  if (slug) {
    score += 10
    issues.push({ id: 'slug', severity: 'good', title: 'URL страницы задан', detail: `/${slug}`, points: 10 })
  } else {
    issues.push({ id: 'slug', severity: 'bad', title: 'Нет URL (slug)', points: 10 })
  }

  // canonical (10)
  if (canonical) {
    score += 10
    issues.push({ id: 'canonical', severity: 'good', title: 'Canonical будет корректным', detail: canonical, points: 10 })
  } else {
    issues.push({ id: 'canonical', severity: 'warn', title: 'Canonical не рассчитан', detail: 'Задайте URL сайта в настройках', points: 10 })
    score += 2
  }

  // title (25)
  const seo: any = page.seo || {}
  const title = String(seo.title || '').trim()
  const titleCheck = scoreTextLength(title, 10, 60)
  if (titleCheck.ok) {
    score += 25
    issues.push({ id: 'title', severity: 'good', title: 'Title ок', detail: `${titleCheck.len} символов`, points: 25 })
  } else {
    issues.push({
      id: 'title',
      severity: titleCheck.len === 0 ? 'bad' : 'warn',
      title: 'Title не оптимален',
      detail: titleCheck.len === 0 ? 'Заполните title' : `Сейчас ${titleCheck.len} символов (лучше 10–60)`,
      points: 25,
    })
    if (titleCheck.len > 0) score += 10
  }

  // description (25)
  const description = String(seo.description || '').trim()
  const descCheck = scoreTextLength(description, 50, 160)
  if (descCheck.ok) {
    score += 25
    issues.push({ id: 'description', severity: 'good', title: 'Description ок', detail: `${descCheck.len} символов`, points: 25 })
  } else {
    issues.push({
      id: 'description',
      severity: descCheck.len === 0 ? 'warn' : 'warn',
      title: 'Description можно улучшить',
      detail: descCheck.len === 0 ? 'Добавьте описание страницы' : `Сейчас ${descCheck.len} символов (лучше 50–160)`,
      points: 25,
    })
    if (descCheck.len > 0) score += 10
  }

  // robots (10)
  const noindex = !!(seo.noindex ?? settings.noindex)
  if (!noindex) {
    score += 10
    issues.push({ id: 'noindex', severity: 'good', title: 'Indexing разрешена', points: 10 })
  } else {
    issues.push({ id: 'noindex', severity: 'bad', title: 'Noindex включён', detail: 'Поисковики не будут индексировать', points: 10 })
  }

  // content structure (10)
  const blocks = Array.isArray((page as any).blocks) ? (page as any).blocks : []
  const hasHero = blocks.some((b: any) => String(b?.type || '').startsWith('hero-'))
  if (hasHero) {
    score += 10
    issues.push({ id: 'hero', severity: 'good', title: 'Есть обложка/hero', points: 10 })
  } else {
    issues.push({ id: 'hero', severity: 'warn', title: 'Нет Hero блока', detail: 'Обычно это H1 и главный оффер', points: 10 })
    score += 3
  }

  score = clamp(Math.round(score), 0, 100)
  return { score, issues, canonical }
}

export function computeSeoReport(project: Project | null, pageId: string | null): {
  overall: number
  site: number
  page: number
  canonical: string
  issues: SeoIssue[]
} {
  if (!project) return { overall: 0, site: 0, page: 0, canonical: '', issues: [] }
  const page = project.pages.find((p: Page) => p.id === pageId) || project.pages[0]
  const sitePart = computeSiteSeoIssues(project.settings, project.projectName)
  const pagePart = page ? computePageSeoIssues(project, page) : { score: 0, issues: [], canonical: '' }

  const overall = clamp(Math.round(sitePart.score * 0.4 + pagePart.score * 0.6), 0, 100)

  // show most important issues first
  const rank: Record<SeoIssue['severity'], number> = { bad: 0, warn: 1, good: 2 }
  const issues = [...sitePart.issues, ...pagePart.issues].sort((a, b) => {
    const r = rank[a.severity] - rank[b.severity]
    if (r !== 0) return r
    return b.points - a.points
  })

  return { overall, site: sitePart.score, page: pagePart.score, canonical: pagePart.canonical, issues }
}
