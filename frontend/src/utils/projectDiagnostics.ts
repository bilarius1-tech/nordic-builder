import type { Project } from '@/types'
import { normalizeSiteUrl } from '@/utils/seoAssistant'

export type ProjectDiagnosticSeverity = 'info' | 'warn' | 'error'

export type ProjectDiagnostic = {
  id: string
  severity: ProjectDiagnosticSeverity
  title: string
  detail?: string
  action?: { label: string; tab?: 'main' | 'seo' | 'analytics' | 'overlays' }
}

export function getProjectDiagnostics(project: Project): ProjectDiagnostic[] {
  const issues: ProjectDiagnostic[] = []
  const settings: any = (project as any)?.settings || {}

  const siteUrlRaw = String(settings.siteUrl || '').trim()
  const siteUrl = normalizeSiteUrl(siteUrlRaw)
  if (siteUrlRaw && !siteUrl.isValid) {
    issues.push({
      id: 'siteUrl.invalid',
      severity: 'warn',
      title: 'Site URL выглядит некорректно',
      detail: 'Это влияет на canonical, robots.txt и sitemap.xml в экспорте.',
      action: { label: 'Открыть настройки сайта', tab: 'seo' },
    })
  }

  const noindex = !!settings.noindex
  const hasAnalytics =
    String(settings.yandexMetrikaId || '').trim() ||
    String(settings.googleAnalyticsId || '').trim() ||
    String(settings.googleSiteVerification || '').trim() ||
    String(settings.yandexWebmasterVerification || '').trim()

  if (noindex && hasAnalytics) {
    issues.push({
      id: 'seo.noindex.analytics',
      severity: 'warn',
      title: 'Включён noindex, но настроена аналитика/верификация',
      detail: 'Если это тестовый сайт — ок. Если нет — отключите noindex или уберите лишние коды.',
      action: { label: 'Открыть настройки', tab: 'analytics' },
    })
  }

  const og = String(settings.ogImage || '').trim()
  if (!og) {
    issues.push({
      id: 'seo.og.missing',
      severity: 'info',
      title: 'Не задана OG-картинка',
      detail: 'В соцсетях и мессенджерах превью будет хуже. Можно выбрать в настройках сайта.',
      action: { label: 'Открыть настройки', tab: 'seo' },
    })
  }

  const pages = Array.isArray(project.pages) ? project.pages : []
  const published = pages.filter((p: any) => (p as any)?.published !== false)
  if (!published.length) {
    issues.push({
      id: 'pages.nonePublished',
      severity: 'warn',
      title: 'Нет опубликованных страниц',
      detail: 'Экспорт “Опубликованные” будет пустым. Опубликуйте хотя бы главную.',
      action: { label: 'Открыть страницы', tab: 'main' },
    })
  }

  return issues
}
