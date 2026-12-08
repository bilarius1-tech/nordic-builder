function decodeHtmlEntities(input: string) {
  return String(input || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

export function stripScripts(html: string) {
  return String(html).replace(/<script\b[\s\S]*?<\/script>/gi, '')
}

export function stripCrossorigin(html: string) {
  // В file://-контексте атрибут crossorigin у локальных файлов может блокировать загрузку CSS/шрифтов.
  // Для статического экспорта он не нужен.
  return String(html).replace(/\scrossorigin(?:=("[^"]*"|'[^']*'|[^\s>]+))?/gi, '')
}

export function stripHtmlToText(html: string) {
  const raw = String(html || '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
  return decodeHtmlEntities(raw).replace(/\s+/g, ' ').trim()
}

export function derivePageTitle(page: any) {
  const seoTitle = String(page?.seo?.title || '').trim()
  if (seoTitle) return seoTitle
  const explicit = String(page?.title || page?.name || '').trim()
  if (explicit) return explicit
  const slugRaw = String(page?.slug || '').trim().replace(/^\/+|\/+$/g, '')
  if (!slugRaw) return 'Главная'
  const human = slugRaw.replace(/[-_]+/g, ' ').trim()
  return human ? human.charAt(0).toUpperCase() + human.slice(1) : 'Страница'
}
