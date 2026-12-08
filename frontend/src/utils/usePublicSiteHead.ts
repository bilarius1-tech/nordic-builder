import { useEffect, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { useAdminStore } from '@store/adminStore'
import { normalizeVerificationCode } from '@utils/seoAssistant'
import { getSeoLandingByPath, SEO_LANDINGS } from '@/seo/landings'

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

function upsertMetaByNameMulti(name: string, content: string) {
  // Some metas are better supported as name=... (e.g. twitter:*).
  upsertMetaByName(name, content)
}

function ensureScriptTag(id: string, textContent: string) {
  const next = String(textContent || '').trim()
  const existing = document.getElementById(id)
  if (!next) {
    if (existing) existing.remove()
    return
  }

  let el: HTMLScriptElement
  if (existing && existing.tagName.toLowerCase() === 'script') {
    el = existing as HTMLScriptElement
  } else {
    if (existing) existing.remove()
    el = document.createElement('script')
    el.id = id
    document.head.appendChild(el)
  }

  // Avoid re-setting if identical (reduces flicker)
  const prev = (el as any).__nb_prevText as string | undefined
  if (prev === next) return

  el.type = 'text/javascript'
  el.text = next
  ;(el as any).__nb_prevText = next
}

function ensureJsonLd(id: string, obj: any) {
  const json = obj ? JSON.stringify(obj) : ''
  const existing = document.getElementById(id)
  if (!json) {
    if (existing) existing.remove()
    return
  }

  let el: HTMLScriptElement
  if (existing && existing.tagName.toLowerCase() === 'script') {
    el = existing as HTMLScriptElement
  } else {
    if (existing) existing.remove()
    el = document.createElement('script')
    el.id = id
    document.head.appendChild(el)
  }
  el.type = 'application/ld+json'
  const prev = (el as any).__nb_prevJson as string | undefined
  if (prev === json) return
  el.text = json
  ;(el as any).__nb_prevJson = json
}

function ensureHtmlRange(root: HTMLElement, startId: string, endId: string, html: string) {
  const nextHtml = String(html || '').trim()
  const find = (id: string) => {
    const nodes = Array.from(root.childNodes)
    return nodes.find((n) => n.nodeType === Node.COMMENT_NODE && (n as Comment).data === id) as Comment | undefined
  }

  let start = find(startId)
  let end = find(endId)
  if (!start || !end) {
    if (start && start.parentNode) start.parentNode.removeChild(start)
    if (end && end.parentNode) end.parentNode.removeChild(end)
    start = document.createComment(startId)
    end = document.createComment(endId)
    root.appendChild(start)
    root.appendChild(end)
  }

  const last = (start as any).__nb_lastHtml as string | undefined
  if (last === nextHtml) return

  let n = start.nextSibling
  while (n && n !== end) {
    const next = n.nextSibling
    n.parentNode?.removeChild(n)
    n = next
  }

  if (nextHtml) {
    const tpl = document.createElement('template')
    tpl.innerHTML = nextHtml
    const frag = document.createDocumentFragment()
    frag.appendChild(tpl.content)
    root.insertBefore(frag, end)
  }

  (start as any).__nb_lastHtml = nextHtml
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

function normalizeBaseUrl(url: string) {
  return String(url || '').trim().replace(/\/+$/g, '')
}

function buildCanonical(baseUrl: string, pathname: string) {
  const base = normalizeBaseUrl(baseUrl)
  if (!base) return ''
  const p = String(pathname || '/').trim()
  // Keep trailing slash for non-root for consistency with static hosting
  const normalized = p === '/' ? '/' : `/${p.replace(/^\/+/, '').replace(/\/+$/, '')}/`
  return `${base}${normalized}`
}

function sanitizeAnalyticsId(raw: string) {
  const v = String(raw || '').trim()
  if (!v) return ''
  // Allow common GA/Ads-like IDs: G-XXXX, UA-XXXX-Y, AW-XXXX, etc.
  if (!/^[A-Za-z0-9._-]+$/.test(v)) return ''
  return v
}

type DeferredScript = {
  place: 'head' | 'body'
  src?: string
  code?: string
  attrs?: Record<string, string>
}

function parseHtmlAttributes(rawAttrs: string): Record<string, string> {
  const out: Record<string, string> = {}
  const s = String(rawAttrs || '')
  const rx = /([:\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g
  let m: RegExpExecArray | null
  while ((m = rx.exec(s))) {
    const k = String(m[1] || '').trim().toLowerCase()
    if (!k) continue
    const v = m[2] ?? m[3] ?? m[4] ?? ''
    out[k] = String(v)
  }
  return out
}

function extractDeferableScriptsFromHtml(html: string, place: 'head' | 'body') {
  const input = String(html || '')
  if (!input.trim()) return { html: '', scripts: [] as DeferredScript[] }

  const scripts: DeferredScript[] = []
  const outHtml = input.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (full, rawAttrs, rawCode) => {
    const attrs = parseHtmlAttributes(String(rawAttrs || ''))

    // Per-script opt-out
    if ('data-nb-no-defer' in attrs) return full

    // Do not defer non-JS types (JSON-LD, JSON, etc.)
    const type = String(attrs.type || '').trim().toLowerCase()
    if (
      type &&
      (type === 'application/ld+json' || type === 'application/json' || type === 'application/manifest+json')
    ) {
      return full
    }

    const src = String(attrs.src || '').trim()
    const code = String(rawCode || '').trim()

    const cleanedAttrs: Record<string, string> = { ...attrs }
    delete cleanedAttrs['data-nb-no-defer']
    delete cleanedAttrs.src

    if (!src && !code) return ''

    scripts.push({
      place,
      src: src || undefined,
      code: code || undefined,
      attrs: Object.keys(cleanedAttrs).length ? cleanedAttrs : undefined,
    })
    return ''
  })

  return { html: outHtml.trim(), scripts }
}

function buildDeferredScriptsLoader(scripts: DeferredScript[], key: string) {
  if (!Array.isArray(scripts) || !scripts.length) return ''
  const json = JSON.stringify(scripts).replace(/</g, '\\u003c')
  const safeKey = JSON.stringify(String(key || 'nb-custom-scripts'))
  return `(function(){
  var key=${safeKey};
  var list=${json};
  if(!list||!list.length) return;
  var g=window;
  g.__nbDeferredCustomScripts=g.__nbDeferredCustomScripts||{};
  if(g.__nbDeferredCustomScripts[key]) return;
  g.__nbDeferredCustomScripts[key]=true;

  function applyAttrs(el, attrs){
    if(!attrs) return;
    for(var k in attrs){
      if(!Object.prototype.hasOwnProperty.call(attrs,k)) continue;
      if(k==='src') continue;
      var v=attrs[k];
      try{
        if(v===null||v===undefined||v==='') el.setAttribute(k,'');
        else el.setAttribute(k,String(v));
      }catch(e){}
    }
  }

  function injectOne(s, done){
    try{
      var el=document.createElement('script');
      var attrs=s&&s.attrs?s.attrs:null;
      if(attrs&&attrs.type) el.type=String(attrs.type);
      if(s&&s.src){
        el.src=String(s.src);
        // Keep execution order if the original tag did not explicitly request async.
        if(!(attrs&&('async' in attrs))) el.async=false;
      }
      applyAttrs(el, attrs);
      if(s&&s.code){ el.text=String(s.code); }
      if(s&&s.src){
        el.onload=function(){done&&done();};
        el.onerror=function(){done&&done();};
      }
      var target=(s&&s.place==='body')?document.body:document.head;
      if(!target) target=document.head;
      target.appendChild(el);
      if(!s||!s.src) done&&done();
    } catch(e){
      done&&done();
    }
  }

  function run(i){
    if(i>=list.length) return;
    injectOne(list[i], function(){run(i+1);});
  }

  function start(){ run(0); }
  function schedule(){
    if('requestIdleCallback' in window){
      window.requestIdleCallback(function(){start();},{timeout:2000});
    } else {
      setTimeout(start,1);
    }
  }
  if(document.readyState==='complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
})();`
}

export function usePublicSiteHead() {
  const state = useAdminStore((s) => s.state)
  const { pathname } = useLocation()

  const ctx = useMemo(() => {
    const globalSeo: any = state?.site?.globalSeo || {}
    const pages: any = state?.site?.pages || {}

    const pageKeyExact = String(pathname || '/')
    const pageCfgExact = pages?.[pageKeyExact] || null

    const isBlogPost = /^\/blog\/.+/.test(pageKeyExact)
    const slug = isBlogPost ? pageKeyExact.replace(/^\/blog\//, '').replace(/\/+$/, '') : ''

    const pageCfgTemplate = isBlogPost ? pages?.['/blog/:slug'] || null : null

    // Blog post fallback from devlog (если нет явной настройки страницы)
    let post: any = null
    if (isBlogPost && slug && Array.isArray(state?.devlog)) {
      post =
        state.devlog.find((p: any) => p && !p.deletedAt && !!p.published && String(p.slug) === slug) || null
    }

    const pageCfg = pageCfgExact || pageCfgTemplate || null

    const seoLanding = getSeoLandingByPath(pageKeyExact)
    const isLandingsIndex = pageKeyExact === '/konstruktor-saitov'
    const isSiteMapPage = pageKeyExact === '/karta-saita'

    const title = String(
      pageCfg?.title ||
        post?.title ||
        seoLanding?.title ||
        (isLandingsIndex ? `Конструктор сайтов — страницы под запросы` : '') ||
        (isSiteMapPage ? 'Карта сайта — Nordic Builder' : '') ||
        globalSeo.siteTitle ||
        'Nordic Builder'
    ).trim()
    const description = String(
      pageCfg?.description ||
        post?.excerpt ||
        seoLanding?.description ||
        (isLandingsIndex
          ? 'Каталог страниц Nordic Builder под разные задачи и запросы: бесплатно, скачать ZIP, сохранить на компьютер, лендинги и прототипы.'
          : '') ||
        (isSiteMapPage
          ? 'HTML карта сайта Nordic Builder: основные разделы, посадочные страницы и публикации Devlog.'
          : '') ||
        globalSeo.siteDescription ||
        ''
    ).trim()
    const keywords = String(pageCfg?.keywords || seoLanding?.keywords || globalSeo.siteKeywords || '').trim()

    const privateDefaultNoindex =
      pathname.startsWith('/admin') ||
      pathname.startsWith('/account') ||
      pathname.startsWith('/users') ||
      pathname.startsWith('/__block-previews')

    const noindex = !!(pageCfg?.noindex ?? (privateDefaultNoindex ? true : globalSeo.noindex))
    const nofollow = !!(pageCfg?.nofollow ?? (privateDefaultNoindex ? true : globalSeo.nofollow))

    const canonical = String(pageCfg?.canonical || buildCanonical(globalSeo.siteUrl || '', pageKeyExact)).trim()

    const ogImage = String(pageCfg?.ogImage || globalSeo.ogImage || '').trim()

    const ogType = isBlogPost ? 'article' : 'website'
    const publishedTime = post?.date ? String(post.date).trim() : ''

    const customHeadHtml = String(globalSeo?.customHtml?.head || '').trim()
    const customBodyHtml = String(globalSeo?.customHtml?.body || '').trim()
    const customDeferScripts = !!globalSeo?.customHtml?.deferScripts

    const metrikaId = String(globalSeo?.yandexMetrikaId || '').trim()
    const gaId = sanitizeAnalyticsId(String(globalSeo?.googleAnalyticsId || ''))

    const baseUrl = String(globalSeo.siteUrl || '').trim().replace(/\/+$/g, '')

    const makeBreadcrumbs = (items: Array<{ href: string; label: string }>) => {
      const base = normalizeBaseUrl(String(globalSeo.siteUrl || ''))
      const toUrl = (href: string) => {
        const h = String(href || '').trim()
        if (!h) return ''
        if (/^https?:\/\//i.test(h)) return h
        if (!base) return h
        return `${base}${h.startsWith('/') ? h : `/${h}`}`
      }
      const list = items
        .map((it) => ({ href: String(it.href || '').trim(), label: String(it.label || '').trim() }))
        .filter((it) => it.href && it.label)
        .map((it, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: it.label,
          item: toUrl(it.href) || undefined,
        }))

      if (list.length < 2) return null
      return {
        '@type': 'BreadcrumbList',
        itemListElement: list,
      }
    }

    let jsonLd: any = null
    if (isBlogPost && post) {
      const crumbs = makeBreadcrumbs([
        { href: '/', label: 'Главная' },
        { href: '/blog', label: 'Devlog' },
        { href: `/blog/${slug}`, label: title },
      ])
      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'BlogPosting',
            headline: title,
            description,
            datePublished: publishedTime || undefined,
            dateModified: publishedTime || undefined,
            mainEntityOfPage: canonical || undefined,
            url: canonical || undefined,
            author: { '@type': 'Organization', name: String(globalSeo.siteTitle || 'Nordic Builder') },
            publisher: { '@type': 'Organization', name: String(globalSeo.siteTitle || 'Nordic Builder') },
          },
          ...(crumbs ? [crumbs] : []),
        ],
      }
    } else if (pageKeyExact === '/blog') {
      const crumbs = makeBreadcrumbs([
        { href: '/', label: 'Главная' },
        { href: '/blog', label: 'Devlog' },
      ])
      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Blog',
            name: title,
            description,
            url: canonical || undefined,
          },
          ...(crumbs ? [crumbs] : []),
        ],
      }
    } else if (seoLanding) {
      const crumbs = makeBreadcrumbs([
        { href: '/', label: 'Главная' },
        { href: '/konstruktor-saitov', label: 'Страницы под запросы' },
        { href: String(seoLanding.path || pageKeyExact), label: String(seoLanding.h1 || title) },
      ])
      const faq = Array.isArray((seoLanding as any).faq) ? (seoLanding as any).faq : []
      const faqItems = faq
        .map((it: any) => ({ q: String(it?.q || '').trim(), a: String(it?.a || '').trim() }))
        .filter((it: any) => it.q && it.a)

      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: title,
            description,
            url: canonical || undefined,
          },
          ...(crumbs ? [crumbs] : []),
          ...(faqItems.length
            ? [
                {
                  '@type': 'FAQPage',
                  mainEntity: faqItems.map((it: any) => ({
                    '@type': 'Question',
                    name: it.q,
                    acceptedAnswer: { '@type': 'Answer', text: it.a },
                  })),
                },
              ]
            : []),
        ],
      }
    } else if (isLandingsIndex) {
      const crumbs = makeBreadcrumbs([
        { href: '/', label: 'Главная' },
        { href: '/konstruktor-saitov', label: 'Страницы под запросы' },
      ])
      const items = SEO_LANDINGS.slice(0, 24).map((l, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: buildCanonical(globalSeo.siteUrl || '', String(l.path || '')) || undefined,
        name: String(l.h1 || l.title || '').trim() || undefined,
      }))

      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: title,
            description,
            url: canonical || undefined,
          },
          ...(crumbs ? [crumbs] : []),
          {
            '@type': 'ItemList',
            itemListElement: items,
          },
        ],
      }
    } else if (isSiteMapPage) {
      const crumbs = makeBreadcrumbs([
        { href: '/', label: 'Главная' },
        { href: '/karta-saita', label: 'Карта сайта' },
      ])
      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: title,
            description,
            url: canonical || undefined,
          },
          ...(crumbs ? [crumbs] : []),
        ],
      }
    } else {
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: String(globalSeo.siteTitle || 'Nordic Builder'),
        url: baseUrl || undefined,
        description: String(globalSeo.siteDescription || ''),
      }
    }

    return {
      globalSeo,
      title,
      description,
      keywords,
      noindex,
      nofollow,
      canonical,
      ogImage,
      ogType,
      publishedTime,
      metrikaId,
      gaId,
      customHeadHtml,
      customBodyHtml,
      customDeferScripts,
      jsonLd,
    }
  }, [state, pathname])

  useEffect(() => {
    // Do not fight the editor preview head logic.
    if (pathname.startsWith('/editor')) return

    const title = ctx.title
    if (title) document.title = title

    upsertMetaByName('description', ctx.description)
    upsertMetaByName('keywords', ctx.keywords)

    const robots = `${ctx.noindex ? 'noindex' : 'index'},${ctx.nofollow ? 'nofollow' : 'follow'}`
    upsertMetaByName('robots', robots)

    // Webmasters verification (global)
    upsertMetaByName(
      'yandex-verification',
      normalizeVerificationCode(String(ctx.globalSeo?.yandexWebmasterVerification || '1dc0af7f57b4aaa5'))
    )
    upsertMetaByName('google-site-verification', normalizeVerificationCode(String(ctx.globalSeo?.googleSiteVerification || '')))

    // OpenGraph
    upsertMetaByProperty('og:title', title)
    upsertMetaByProperty('og:description', ctx.description)
    upsertMetaByProperty('og:type', ctx.ogType)

    if (ctx.ogImage) {
      upsertMetaByProperty('og:image', ctx.ogImage)
    } else {
      const existing = document.head.querySelector('meta[property="og:image"]')
      if (existing) existing.remove()
    }

    upsertLink('canonical', ctx.canonical)
    upsertMetaByProperty('og:url', ctx.canonical)

    // Article meta (for blog posts)
    if (ctx.ogType === 'article' && ctx.publishedTime) {
      upsertMetaByProperty('article:published_time', ctx.publishedTime)
    } else {
      const existing = document.head.querySelector('meta[property="article:published_time"]')
      if (existing) existing.remove()
    }

    // Twitter card (simple)
    upsertMetaByNameMulti('twitter:card', ctx.ogImage ? 'summary_large_image' : 'summary')
    upsertMetaByNameMulti('twitter:title', title)
    upsertMetaByNameMulti('twitter:description', ctx.description)
    if (ctx.ogImage) {
      upsertMetaByNameMulti('twitter:image', ctx.ogImage)
    } else {
      const existing = document.head.querySelector('meta[name="twitter:image"]')
      if (existing) existing.remove()
    }

    // JSON-LD
    ensureJsonLd('nb-jsonld', ctx.jsonLd)

    // Custom HTML injections (public site)
    try {
      if (ctx.customDeferScripts) {
        const h = extractDeferableScriptsFromHtml(ctx.customHeadHtml, 'head')
        const b = extractDeferableScriptsFromHtml(ctx.customBodyHtml, 'body')
        ensureHtmlRange(document.head, 'nb-site-custom-head:start', 'nb-site-custom-head:end', h.html)
        ensureHtmlRange(document.body, 'nb-site-custom-body:start', 'nb-site-custom-body:end', b.html)
        const loader = buildDeferredScriptsLoader([...h.scripts, ...b.scripts], 'nb-site-custom-deferred')
        ensureScriptTag('nb-site-custom-deferred', loader)
      } else {
        ensureHtmlRange(document.head, 'nb-site-custom-head:start', 'nb-site-custom-head:end', ctx.customHeadHtml)
        ensureHtmlRange(document.body, 'nb-site-custom-body:start', 'nb-site-custom-body:end', ctx.customBodyHtml)
        const s = document.getElementById('nb-site-custom-deferred')
        if (s) s.remove()
      }
    } catch {
      // noop
    }

    // Google Analytics (lazy)
    if (ctx.gaId) {
      const id = ctx.gaId
      ensureScriptTag(
        'nb-ga-gtag',
        `(function(){
  var id=${JSON.stringify(id)};
  if(!id) return;
  window.__nbGaLoadedIds=window.__nbGaLoadedIds||{};
  if(window.__nbGaLoadedIds[id]) return;
  function load(){
    if(window.__nbGaLoadedIds[id]) return;
    window.__nbGaLoadedIds[id]=true;
    window.dataLayer=window.dataLayer||[];
    function gtag(){dataLayer.push(arguments);} 
    window.gtag=window.gtag||gtag;
    try{ gtag('js', new Date()); gtag('config', id); }catch(e){}
    try{
      for(var j=0;j<document.scripts.length;j++){
        if(document.scripts[j].src && document.scripts[j].src.indexOf('googletagmanager.com/gtag/js')!==-1) return;
      }
    }catch(e){}
    var s=document.createElement('script');
    s.async=true;
    s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);
    document.head.appendChild(s);
  }
  function schedule(){
    if('requestIdleCallback' in window){
      window.requestIdleCallback(function(){load();},{timeout:2000});
    } else {
      setTimeout(load,1);
    }
  }
  if(document.readyState==='complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
})();`
      )
    } else {
      const s = document.getElementById('nb-ga-gtag')
      if (s) s.remove()
    }

    // Yandex Metrika
    if (ctx.metrikaId) {
      const id = ctx.metrikaId.replace(/[^0-9]/g, '')
      if (id) {
        ensureScriptTag(
          'nb-ya-metrika',
          `(function(){
  var id=${id};
  if(!id) return;
  function load(){
    if(window.__nbYaMetrikaLoaded) return;
    window.__nbYaMetrikaLoaded=true;
    (function(m,e,t,r,i,k,a){
      m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
      m[i].l=1*new Date();
      for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}
      k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
    })(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");
    try{ window.ym(id,"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:true}); }catch(e){}
  }
  function schedule(){
    if("requestIdleCallback" in window){
      window.requestIdleCallback(function(){load();},{timeout:2000});
    } else {
      setTimeout(load,1);
    }
  }
  if(document.readyState==="complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
})();`
        )

        // noscript fallback
        let ns = document.getElementById('nb-ya-metrika-noscript')
        if (!ns) {
          ns = document.createElement('div')
          ns.id = 'nb-ya-metrika-noscript'
          ns.style.position = 'absolute'
          ns.style.left = '-9999px'
          document.body.appendChild(ns)
        }
        ns.innerHTML = `<noscript><div><img src="https://mc.yandex.ru/watch/${id}" style="position:absolute;left:-9999px;" alt="" /></div></noscript>`
      }
    } else {
      const s = document.getElementById('nb-ya-metrika')
      if (s) s.remove()
      const ns = document.getElementById('nb-ya-metrika-noscript')
      if (ns) ns.remove()
    }
  }, [ctx, pathname])
}
