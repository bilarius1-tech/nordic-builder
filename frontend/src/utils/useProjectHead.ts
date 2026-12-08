import { useEffect } from 'react'
import { useEditorStore } from '@store/editorStore'
import { normalizeVerificationCode } from '@utils/seoAssistant'

function ensureCommentRange(root: ParentNode, startId: string, endId: string) {
  const find = (id: string) => {
    const nodes = Array.from(root.childNodes)
    return nodes.find((n) => n.nodeType === Node.COMMENT_NODE && (n as Comment).data === id) as Comment | undefined
  }

  let start = find(startId)
  let end = find(endId)

  if (!start || !end) {
    // Clean any partial leftovers
    if (start && start.parentNode) start.parentNode.removeChild(start)
    if (end && end.parentNode) end.parentNode.removeChild(end)

    start = document.createComment(startId)
    end = document.createComment(endId)
    root.appendChild(start)
    root.appendChild(end)
  }

  return { start, end }
}

function replaceBetweenComments(root: ParentNode, start: Comment, end: Comment, html: string) {
  const nextHtml = String(html || '').trim()
  const last = (start as any).__nb_lastHtml as string | undefined
  if (last === nextHtml) return

  // Remove everything between markers
  let n = start.nextSibling
  while (n && n !== end) {
    const next = n.nextSibling
    const parent = n.parentNode || root
    parent.removeChild(n)
    n = next
  }

  if (!nextHtml) {
    const startAny = start as any
    startAny.__nb_lastHtml = nextHtml
    return
  }

  const tpl = document.createElement('template')
  tpl.innerHTML = nextHtml

  // Insert nodes before end marker
  const frag = document.createDocumentFragment()
  frag.appendChild(tpl.content)
  root.insertBefore(frag, end)

  const startAny = start as any
  startAny.__nb_lastHtml = nextHtml
}

function stripScripts(html: string) {
  const s = String(html || '')
  // Prevent custom scripts from breaking the editor runtime.
  // Export still injects user HTML as-is.
  return s
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<script\b[^>]*\/\s*>/gi, '')
}

function upsertMetaByName(name: string, content: string) {
  const trimmed = (content || '').trim()
  if (!trimmed) {
    const existing = document.head.querySelector(`meta[name="${name}"]`)
    if (existing) existing.remove()
    return
  }

  let meta = document.head.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute('name', name)
    document.head.appendChild(meta)
  }
  meta.setAttribute('content', trimmed)
}

function upsertMetaByProperty(property: string, content: string) {
  const trimmed = (content || '').trim()
  if (!trimmed) {
    const existing = document.head.querySelector(`meta[property="${property}"]`)
    if (existing) existing.remove()
    return
  }

  let meta = document.head.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute('property', property)
    document.head.appendChild(meta)
  }
  meta.setAttribute('content', trimmed)
}

function upsertLink(rel: string, href: string) {
  const trimmed = (href || '').trim()
  if (!trimmed) {
    const existing = document.head.querySelector(`link[rel="${rel}"]`)
    if (existing) existing.remove()
    return
  }

  let link = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', rel)
    document.head.appendChild(link)
  }
  link.setAttribute('href', trimmed)
}

export function useProjectHead() {
  const project = useEditorStore(s => s.project)
  const currentPageId = useEditorStore(s => s.currentPageId)

  useEffect(() => {
    if (!project) return

    const settings: any = project.settings || {}
    const currentPage = project.pages.find(p => p.id === currentPageId) || project.pages[0]
    const pageSeo: any = currentPage?.seo || {}

    const title = (pageSeo.title || settings.siteTitle || project.projectName || 'Nordic Builder').trim()
    if (title) document.title = title

    const description = (pageSeo.description || settings.siteDescription || '').trim()
    upsertMetaByName('description', description)

    const keywords = Array.isArray(pageSeo.keywords)
      ? pageSeo.keywords.filter(Boolean).join(', ')
      : (settings.siteKeywords || '')
    upsertMetaByName('keywords', (keywords || '').trim())

    const noindex = !!(pageSeo.noindex ?? settings.noindex)
    const nofollow = !!(pageSeo.nofollow ?? settings.nofollow)
    const robots = `${noindex ? 'noindex' : 'index'},${nofollow ? 'nofollow' : 'follow'}`
    upsertMetaByName('robots', robots)

    // Webmasters verification
    upsertMetaByName('yandex-verification', normalizeVerificationCode(settings.yandexWebmasterVerification || ''))
    upsertMetaByName('google-site-verification', normalizeVerificationCode(settings.googleSiteVerification || ''))

    // OpenGraph (минимальный набор)
    upsertMetaByProperty('og:title', title)
    upsertMetaByProperty('og:description', description)
    upsertMetaByProperty('og:type', 'website')
    if (settings.ogImage) upsertMetaByProperty('og:image', settings.ogImage)

    // Canonical/URL (для статического SEO обычно важнее, но и в превью полезно)
    const baseUrl = String(settings.siteUrl || '').trim().replace(/\/+$/g, '')
    const slug = String(currentPage?.slug || 'index').trim()
    const dir = slug === 'index' ? '' : slug.replace(/^\/+/, '').replace(/\/+$/g, '')
    const canonical = baseUrl ? (dir ? `${baseUrl}/${dir}/` : `${baseUrl}/`) : ''
    upsertLink('canonical', canonical)
    upsertMetaByProperty('og:url', canonical)

    // ===== Custom HTML injections (preview) =====
    // Keep in sync with export order: global first, then per-page.
    const globalHead = String(settings?.customHtml?.head || '').trim()
    const globalBody = String(settings?.customHtml?.body || '').trim()
    const pageHead = String((currentPage as any)?.html?.head || '').trim()
    const pageBody = String((currentPage as any)?.html?.body || '').trim()

    const headHtml = stripScripts([globalHead, pageHead].filter(Boolean).join('\n'))
    const bodyHtml = stripScripts([globalBody, pageBody].filter(Boolean).join('\n'))

    try {
      const headRange = ensureCommentRange(document.head, 'nb-custom-html-head:start', 'nb-custom-html-head:end')
      replaceBetweenComments(document.head, headRange.start, headRange.end, headHtml)
    } catch {
      // noop
    }

    try {
      const bodyRange = ensureCommentRange(document.body, 'nb-custom-html-body:start', 'nb-custom-html-body:end')
      replaceBetweenComments(document.body, bodyRange.start, bodyRange.end, bodyHtml)
    } catch {
      // noop
    }
  }, [project, currentPageId])
}
