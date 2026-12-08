import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT = path.resolve(__dirname, '..')
const DIST = path.resolve(ROOT, 'dist')

function htmlEscape(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function stripTags(s) {
  return String(s ?? '').replace(/<[^>]*>/g, ' ')
}

function clampText(s, maxLen = 500) {
  const t = String(s ?? '').trim().replace(/\s+/g, ' ')
  if (t.length <= maxLen) return t
  return t.slice(0, maxLen).replace(/\s+\S*$/g, '').trim() + '…'
}

function buildCanonical(baseUrl, pathname) {
  const base = String(baseUrl || '').trim().replace(/\/+$/g, '')
  const p = String(pathname || '/').trim()
  const normalized = p === '/' ? '/' : `/${p.replace(/^\/+/, '').replace(/\/+$/, '')}`
  return base ? `${base}${normalized}` : normalized
}

function readState() {
  const candidates = [
    path.resolve(ROOT, 'dist/assets/nb-admin-state.json'),
    path.resolve(ROOT, 'admin-data/admin-state.json'),
  ]
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      try {
        const json = fs.readFileSync(p, 'utf8')
        const data = JSON.parse(json || '{}')
        if (data && typeof data === 'object') return data
      } catch {
        // ignore
      }
    }
  }
  return null
}

function getPublishedPosts(state) {
  const list = Array.isArray(state?.devlog) ? state.devlog : []
  return list
    .filter((p) => p && p.published && !p.deletedAt)
    .slice()
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
}

function upsertPrerenderBlock(html, startMarker, endMarker, content) {
  const start = `<!-- ${startMarker} -->`
  const end = `<!-- ${endMarker} -->`
  const block = `${start}\n${content}\n${end}`

  const re = new RegExp(`${start}[\\s\\S]*?${end}`, 'm')
  if (re.test(html)) return html.replace(re, block)

  // insert before </head> by default
  if (html.includes('</head>')) {
    return html.replace('</head>', `${block}\n</head>`)
  }

  return `${block}\n${html}`
}

function injectIntoRootDiv(html, innerHtml) {
  const re = /<div\s+id="root"\s*>[\s\S]*?<\/div>/m
  const replacement = `<div id="root">\n${innerHtml}\n</div>`
  if (re.test(html)) return html.replace(re, replacement)
  return html
}

function setTitle(html, title) {
  const next = `<title>${htmlEscape(title)}</title>`
  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    return html.replace(/<title>[\s\S]*?<\/title>/i, next)
  }
  if (html.includes('</head>')) return html.replace('</head>', `${next}\n</head>`)
  return `${next}\n${html}`
}

function setMetaDescription(html, description) {
  const content = String(description || '').trim()
  const next = `<meta name="description" content="${htmlEscape(content)}">`
  const re = /<meta\s+name="description"\s+content="[^"]*"\s*\/?\s*>/i
  if (re.test(html)) return html.replace(re, next)
  if (html.includes('</head>')) return html.replace('</head>', `${next}\n</head>`)
  return `${next}\n${html}`
}

function makeExtraHead({ canonical, robots, ogImage, ogType, jsonLd, title, description }) {
  const lines = []
  if (robots) lines.push(`<meta name="robots" content="${htmlEscape(robots)}">`)
  // Webmasters verification (Yandex/Google)
  const yandexVerification = '1dc0af7f57b4aaa5'
  lines.push(`<meta name="yandex-verification" content="${htmlEscape(yandexVerification)}">`)
  if (canonical) lines.push(`<link rel="canonical" href="${htmlEscape(canonical)}">`)

  // OpenGraph
  if (title) lines.push(`<meta property="og:title" content="${htmlEscape(title)}">`)
  if (description) lines.push(`<meta property="og:description" content="${htmlEscape(description)}">`)
  if (canonical) lines.push(`<meta property="og:url" content="${htmlEscape(canonical)}">`)
  if (ogType) lines.push(`<meta property="og:type" content="${htmlEscape(ogType)}">`)
  if (ogImage) lines.push(`<meta property="og:image" content="${htmlEscape(ogImage)}">`)

  // Twitter (basic)
  lines.push(`<meta name="twitter:card" content="${ogImage ? 'summary_large_image' : 'summary'}">`)
  if (title) lines.push(`<meta name="twitter:title" content="${htmlEscape(title)}">`)
  if (description) lines.push(`<meta name="twitter:description" content="${htmlEscape(description)}">`)
  if (ogImage) lines.push(`<meta name="twitter:image" content="${htmlEscape(ogImage)}">`)

  if (jsonLd) {
    lines.push(`<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`)
  }

  return lines.join('\n')
}

function makeRootHtml({ h1, lead, links = [] }) {
  const linkHtml = links.length
    ? `<ul>${links
        .map((l) => `<li><a href="${htmlEscape(l.href)}">${htmlEscape(l.label)}</a></li>`)
        .join('')}</ul>`
    : ''

  return `
<main style="max-width:960px;margin:40px auto;padding:0 16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;line-height:1.45;">
  <h1>${htmlEscape(h1)}</h1>
  ${lead ? `<p>${htmlEscape(lead)}</p>` : ''}
  ${linkHtml}
  <noscript>Сайт работает лучше с JavaScript, но эта страница уже содержит текст для поисковых систем.</noscript>
</main>
`.trim()
}

function makeHomeRootHtml({ h1, lead, links = [] }) {
  const navLinks = Array.isArray(links) ? links.slice(0, 6) : []
  const navHtml = navLinks.length
    ? navLinks
        .map(
          (l) =>
            `<a class="nb-navLink" href="${htmlEscape(l.href)}">${htmlEscape(l.label)}</a>`
        )
        .join('')
    : ''

  const safeLead = clampText(stripTags(String(lead || '')), 260)

  const features = [
    {
      title: 'Экспорт в ZIP',
      text: 'Получаете статический сайт (HTML/CSS) и загружаете на свой хостинг.',
    },
    {
      title: 'Быстрый редактор',
      text: 'Собираете страницы из блоков и настраиваете дизайн без тяжёлых рантаймов.',
    },
    {
      title: 'SEO‑структура',
      text: 'Семантика и мета‑данные помогают индексировать и понимать контент.',
    },
    {
      title: 'Проект — ваш файл',
      text: 'Можно переносить, хранить локально и делать бэкапы без привязки к платформе.',
    },
    {
      title: 'Оверлеи и формы',
      text: 'Cookie bar и формы заявок работают и в редакторе, и в экспорте.',
    },
    {
      title: 'Чистая структура',
      text: 'Контент без “шумных” обёрток: заголовки, списки, ссылки — как в нормальном HTML.',
    },
  ]

  const featuresHtml = features
    .map(
      (f) => `
        <div class="nb-card">
          <div class="nb-cardTitle">${htmlEscape(f.title)}</div>
          <div class="nb-cardText">${htmlEscape(f.text)}</div>
        </div>`.trim()
    )
    .join('')

  return `
<main class="nb-wrap" aria-label="Nordic Builder — лендинг">
  <style>
    .nb-wrap{max-width:1040px;margin:40px auto;padding:0 16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;line-height:1.45;color:#0f172a;}
    .nb-top{display:flex;align-items:center;justify-content:space-between;gap:16px;}
    .nb-brand{display:flex;align-items:baseline;gap:10px;text-decoration:none;color:inherit;}
    .nb-logo{width:10px;height:10px;border-radius:999px;background:#2C5F2D;display:inline-block;}
    .nb-name{font-weight:700;letter-spacing:-0.01em;}
    .nb-nav{display:none;gap:14px;flex-wrap:wrap;justify-content:flex-end;}
    .nb-navLink{color:#334155;text-decoration:none;font-size:14px;}
    .nb-navLink:hover{text-decoration:underline;}

    .nb-hero{margin-top:40px;display:grid;grid-template-columns:1fr;gap:18px;align-items:start;}
    .nb-h1{font-size:40px;line-height:1.05;margin:0;letter-spacing:-0.03em;}
    .nb-lead{margin-top:12px;color:#334155;font-size:18px;max-width:62ch;}
    .nb-ctaRow{margin-top:18px;display:flex;gap:10px;flex-wrap:wrap;}
    .nb-btn{display:inline-block;padding:12px 14px;border-radius:12px;border:1px solid #e5e7eb;text-decoration:none;font-weight:600;}
    .nb-btnPrimary{background:#2C5F2D;color:#fff;border-color:#2C5F2D;}
    .nb-btnSecondary{background:#fff;color:#0f172a;}
    .nb-btn:focus{outline:2px solid #93c5fd;outline-offset:2px;}

    .nb-aside{border:1px solid #e5e7eb;border-radius:16px;background:#fff;padding:14px;}
    .nb-asideKicker{font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:0.14em;}
    .nb-asideTitle{margin-top:10px;font-size:14px;font-weight:700;}
    .nb-asideList{margin:10px 0 0 0;padding:0 0 0 18px;color:#334155;font-size:14px;}

    .nb-bullets{margin-top:28px;display:grid;grid-template-columns:1fr;gap:10px;}
    .nb-pill{border:1px solid #e5e7eb;border-radius:14px;background:#fff;padding:12px 12px;}
    .nb-pillTitle{font-weight:700;font-size:14px;margin:0;}
    .nb-pillText{margin-top:4px;color:#334155;font-size:13px;}

    .nb-section{margin-top:56px;}
    .nb-h2{font-size:22px;letter-spacing:-0.02em;margin:0;}
    .nb-sub{margin-top:10px;color:#334155;max-width:74ch;}
    .nb-grid{margin-top:18px;display:grid;grid-template-columns:1fr;gap:12px;}
    .nb-card{border:1px solid #e5e7eb;border-radius:16px;background:#fff;padding:14px;}
    .nb-cardTitle{font-weight:700;font-size:14px;}
    .nb-cardText{margin-top:6px;color:#334155;font-size:14px;}

    .nb-cta{margin-top:56px;border:1px solid #e5e7eb;border-radius:18px;background:#fff;padding:18px;display:flex;flex-direction:column;gap:14px;}
    .nb-ctaTitle{font-weight:800;letter-spacing:-0.02em;font-size:18px;margin:0;}
    .nb-ctaText{margin:0;color:#334155;max-width:72ch;}

    .nb-footer{margin-top:56px;padding-top:18px;border-top:1px solid #e5e7eb;display:flex;flex-direction:column;gap:10px;}
    .nb-footerLinks{display:flex;flex-wrap:wrap;gap:12px;}
    .nb-muted{color:#64748b;font-size:12px;}

    @media (min-width: 860px){
      .nb-nav{display:flex;}
      .nb-hero{grid-template-columns:1.2fr 0.8fr;gap:24px;align-items:center;}
      .nb-h1{font-size:54px;}
      .nb-bullets{grid-template-columns:repeat(3, 1fr);}
      .nb-grid{grid-template-columns:repeat(3, 1fr);}
      .nb-cta{flex-direction:row;align-items:center;justify-content:space-between;}
      .nb-ctaRow{margin-top:0;}
    }
  </style>

  <header class="nb-top">
    <a class="nb-brand" href="/" aria-label="Nordic Builder">
      <span class="nb-logo" aria-hidden="true"></span>
      <span class="nb-name">Nordic Builder</span>
    </a>
    <nav class="nb-nav" aria-label="Навигация">
      ${navHtml}
    </nav>
  </header>

  <section class="nb-hero" aria-label="Hero">
    <div>
      <h1 class="nb-h1">${htmlEscape(h1)}</h1>
      <p class="nb-lead">${htmlEscape(safeLead)}</p>
      <div class="nb-ctaRow">
        <a class="nb-btn nb-btnPrimary" href="/editor">Начать бесплатно</a>
        <a class="nb-btn nb-btnSecondary" href="#features">Узнать больше</a>
      </div>
    </div>

    <aside class="nb-aside" aria-label="Коротко">
      <div class="nb-asideKicker">Суть</div>
      <div class="nb-asideTitle">Статический сайт без привязки к платформе</div>
      <ul class="nb-asideList">
        <li>Собираете страницу из блоков</li>
        <li>Скачиваете ZIP</li>
        <li>Размещаете на своём хостинге</li>
      </ul>
    </aside>
  </section>

  <section class="nb-bullets" aria-label="Короткие преимущества">
    <div class="nb-pill">
      <div class="nb-pillTitle">Экспорт</div>
      <div class="nb-pillText">Работает на вашем хостинге как обычные файлы.</div>
    </div>
    <div class="nb-pill">
      <div class="nb-pillTitle">Скорость</div>
      <div class="nb-pillText">Меньше лишнего кода — быстрее загрузка и правки.</div>
    </div>
    <div class="nb-pill">
      <div class="nb-pillTitle">Контроль</div>
      <div class="nb-pillText">Проект можно хранить локально и переносить.</div>
    </div>
  </section>

  <section id="features" class="nb-section" aria-label="Преимущества">
    <h2 class="nb-h2">Преимущества</h2>
    <p class="nb-sub">Собираете страницы, приводите дизайн к единому виду и получаете предсказуемый результат в экспорте.</p>
    <div class="nb-grid">${featuresHtml}</div>
  </section>

  <section class="nb-cta" aria-label="Финальный призыв">
    <div>
      <p class="nb-ctaTitle">Попробуйте собрать страницу за вечер</p>
      <p class="nb-ctaText">Начните с готовых блоков, настройте дизайн и скачайте ZIP. Дальше — публикуете где удобно.</p>
    </div>
    <div class="nb-ctaRow">
      <a class="nb-btn nb-btnPrimary" href="/editor">Начать бесплатно</a>
      <a class="nb-btn nb-btnSecondary" href="/pro">Экспорт и импорт</a>
    </div>
  </section>

  <footer class="nb-footer" aria-label="Footer">
    <div class="nb-footerLinks">
      ${navHtml}
    </div>
    <div class="nb-muted">Без JavaScript доступен упрощённый, но полный HTML‑снимок для поисковых систем.</div>
    <noscript class="nb-muted">JavaScript отключён — отображается статическая версия страницы.</noscript>
  </footer>
</main>
  `.trim()
}

function readSeoLandings() {
  const p = path.resolve(ROOT, 'frontend/src/seo/landings.json')
  if (!fs.existsSync(p)) return []
  try {
    const json = fs.readFileSync(p, 'utf8')
    const data = JSON.parse(json || '[]')
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

function makeLandingRootHtml(landing) {
  const h1 = String(landing?.h1 || '').trim() || 'Nordic Builder'
  const lead = String(landing?.lead || landing?.description || '').trim()
  const faq = Array.isArray(landing?.faq) ? landing.faq : []

  const steps = `
  <h2 style="margin-top:28px;font-size:20px;">Как это работает</h2>
  <ol>
    <li>Соберите страницу в редакторе</li>
    <li>Скачайте ZIP с файлами сайта</li>
    <li>Разместите на своём хостинге или передайте фрилансеру</li>
  </ol>`.trim()

  const faqHtml = faq.length
    ? `
  <h2 style="margin-top:28px;font-size:20px;">FAQ</h2>
  <div>
    ${faq
      .slice(0, 6)
      .map(
        (it) => `
      <div style="margin:10px 0;padding:12px 14px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;">
        <div style="font-weight:600;">${htmlEscape(String(it?.q || '').trim())}</div>
        <div style="margin-top:6px;color:#334155;">${htmlEscape(String(it?.a || '').trim())}</div>
      </div>`
      )
      .join('')}
  </div>`.trim()
    : ''

  return `
<main style="max-width:960px;margin:40px auto;padding:0 16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;line-height:1.45;">
  <h1>${htmlEscape(h1)}</h1>
  ${lead ? `<p>${htmlEscape(lead)}</p>` : ''}
  <p><a href="/editor">Начать бесплатно</a> • <a href="/pro">Экспорт и импорт</a> • <a href="/blog">Devlog</a> • <a href="/konstruktor-saitov">Страницы под запросы</a> • <a href="/karta-saita">Карта сайта</a></p>
  ${steps}
  ${faqHtml}
  <noscript>Сайт работает лучше с JavaScript, но эта страница уже содержит текст для поисковых систем.</noscript>
</main>
`.trim()
}

function makeLandingsIndexRootHtml(landings) {
  const links = Array.isArray(landings) ? landings : []
  const listHtml = links.length
    ? `<ul>${links
        .map((l) => {
          const href = String(l?.path || '').trim()
          const label = String(l?.h1 || l?.title || '').trim()
          if (!href || !label) return ''
          return `<li><a href="${htmlEscape(href)}">${htmlEscape(label)}</a></li>`
        })
        .filter(Boolean)
        .join('')}</ul>`
    : ''

  return `
<main style="max-width:960px;margin:40px auto;padding:0 16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;line-height:1.45;">
  <h1>Конструктор сайтов — страницы под запросы</h1>
  <p>Каталог страниц Nordic Builder под разные задачи: бесплатно, скачать ZIP, сохранить на компьютер, лендинги и прототипы.</p>
  <p><a href="/editor">Начать бесплатно</a> • <a href="/pro">Экспорт и импорт</a> • <a href="/docs">Документация</a> • <a href="/karta-saita">Карта сайта</a></p>
  ${listHtml}
  <noscript>Сайт работает лучше с JavaScript, но эта страница уже содержит текст для поисковых систем.</noscript>
</main>
`.trim()
}

function makeSiteMapRootHtml({ landings, posts }) {
  const landingList = Array.isArray(landings) ? landings : []
  const postList = Array.isArray(posts) ? posts : []

  const landingsHtml = landingList.length
    ? `<ul>${landingList
        .map((l) => {
          const href = String(l?.path || '').trim()
          const label = String(l?.h1 || l?.title || '').trim()
          if (!href || !label) return ''
          return `<li><a href="${htmlEscape(href)}">${htmlEscape(label)}</a></li>`
        })
        .filter(Boolean)
        .join('')}</ul>`
    : ''

  const postsHtml = postList.length
    ? `<ul>${postList
        .slice(0, 40)
        .map((p) => {
          const slug = String(p?.slug || '').trim()
          const title = String(p?.title || slug || '').trim()
          if (!slug || !title) return ''
          return `<li><a href="/blog/${htmlEscape(encodeURIComponent(slug))}">${htmlEscape(title)}</a>${p?.date ? ` <span style="color:#64748b;">(${htmlEscape(String(p.date))})</span>` : ''}</li>`
        })
        .filter(Boolean)
        .join('')}</ul>`
    : ''

  return `
<main style="max-width:960px;margin:40px auto;padding:0 16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;line-height:1.45;">
  <h1>Карта сайта</h1>
  <p>Ссылки на основные разделы, посадочные страницы и публикации Devlog.</p>

  <h2 style="margin-top:28px;font-size:20px;">Разделы</h2>
  <ul>
    <li><a href="/">Главная</a></li>
    <li><a href="/konstruktor-saitov">Страницы под запросы</a></li>
    <li><a href="/blog">Devlog</a></li>
    <li><a href="/editor">Редактор</a></li>
    <li><a href="/docs">Документация</a></li>
    <li><a href="/pro">Экспорт и импорт</a></li>
  </ul>

  <h2 style="margin-top:28px;font-size:20px;">Посадочные страницы</h2>
  ${landingsHtml}

  <h2 style="margin-top:28px;font-size:20px;">Devlog</h2>
  ${postsHtml}

  <noscript>Сайт работает лучше с JavaScript, но эта страница уже содержит ссылки для поисковых систем.</noscript>
</main>
`.trim()
}

async function writeRouteHtml(routePath, html) {
  const p = String(routePath || '/').trim()
  if (p === '/' || p === '') {
    await fsp.writeFile(path.join(DIST, 'index.html'), html)
    return
  }

  const clean = p.replace(/^\/+/, '').replace(/\/+$/, '')
  const outDir = path.join(DIST, clean)
  await fsp.mkdir(outDir, { recursive: true })
  await fsp.writeFile(path.join(outDir, 'index.html'), html)
}

async function main() {
  const templatePath = path.join(DIST, 'index.html')
  const template = await fsp.readFile(templatePath, 'utf8')

  const state = readState() || {}
  const globalSeo = state?.site?.globalSeo || {}
  const pages = state?.site?.pages || {}

  const siteUrl = String(process.env.NB_SITE_URL || globalSeo.siteUrl || 'https://nordic-builder.ru').trim()
  const siteTitle = String(globalSeo.siteTitle || 'Nordic Builder').trim()
  const siteDescription = String(globalSeo.siteDescription || 'Nordic Builder — конструктор сайтов').trim()
  const ogImage = String(globalSeo.ogImage || '').trim()

  const requestedSeoH1 = 'Nordic Builder — Новый Российский конструктор сайтов'

  const posts = getPublishedPosts(state)
  const seoLandings = readSeoLandings()

  /** @type {{ path: string, title: string, description: string, h1: string, lead: string, ogType: string, jsonLd: any, links?: Array<{href:string,label:string}> }[]} */
  const routes = []

  // Home
  {
    const cfg = pages?.['/'] || null
    const title = String(cfg?.title || `${siteTitle}`).trim() || siteTitle
    const description = String(cfg?.description || siteDescription).trim()
    const canonical = buildCanonical(siteUrl, '/')
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteTitle,
      url: String(siteUrl).replace(/\/+$/g, ''),
      description,
    }

    routes.push({
      path: '/',
      title,
      description,
      h1: requestedSeoH1,
      lead: description,
      ogType: 'website',
      jsonLd,
      __nbHome: true,
      links: [
        { href: '/blog', label: 'Devlog' },
        { href: '/konstruktor-saitov', label: 'Страницы под запросы' },
        { href: '/karta-saita', label: 'Карта сайта' },
        { href: '/pro', label: 'Экспорт и импорт' },
        { href: '/docs', label: 'Документация' },
      ],
      canonical,
    })
  }

  // Help Center (public docs-like section)
  {
    const helpBaseTitle = `Справочный центр — ${siteTitle}`
    const helpOverviewDescription =
      'Справочный центр Nordic Builder: короткие объяснения про философию, архитектуру, экспорт, SEO и дизайн‑систему.'

    const helpLinks = [
      { href: '/help', label: 'Главная справки' },
      { href: '/help/quick-start', label: 'Быстрый старт' },
      { href: '/help/philosophy', label: 'Философия' },
      { href: '/help/architecture', label: 'Архитектура' },
      { href: '/help/export', label: 'Экспорт' },
      { href: '/help/seo-prerender', label: 'SEO и prerender' },
      { href: '/help/export-seo', label: 'Экспорт и SEO (переходник)' },
      { href: '/help/design-system', label: 'Дизайн‑система' },
    ]

    const helpRoutes = [
      {
        path: '/help',
        title: helpBaseTitle,
        description: helpOverviewDescription,
        h1: 'Справочный центр',
        ogType: 'website',
        links: helpLinks.slice(1),
      },
      {
        path: '/help/quick-start',
        title: `Быстрый старт — Справочный центр — ${siteTitle}`,
        description:
          'Сценарий для новичка: собрать мини‑сайт и подготовить публикацию (экспорт + базовое SEO).',
        h1: 'Быстрый старт',
        ogType: 'article',
        links: helpLinks,
      },
      {
        path: '/help/philosophy',
        title: `Философия — Справочный центр — ${siteTitle}`,
        description:
          '«Дизайн сначала, код потом». Как использовать глобальные стили и роли, чтобы быстро менять дизайн всего сайта.',
        h1: 'Философия',
        ogType: 'article',
        links: helpLinks,
      },
      {
        path: '/help/architecture',
        title: `Архитектура — Справочный центр — ${siteTitle}`,
        description:
          'Почему экспорт — это статический сайт, как устроены блоки и оверрайды, и как это помогает скорости и SEO.',
        h1: 'Архитектура',
        ogType: 'article',
        links: helpLinks,
      },
      {
        path: '/help/export',
        title: `Экспорт — Справочный центр — ${siteTitle}`,
        description:
          'Экспорт статического сайта: portable/pretty ссылки, runtime site.js и сценарии публикации на хостинг/в подпапку/file://.',
        h1: 'Экспорт',
        ogType: 'article',
        links: helpLinks,
      },
      {
        path: '/help/seo-prerender',
        title: `SEO и prerender — Справочный центр — ${siteTitle}`,
        description:
          'Canonical/robots/sitemap/JSON‑LD и зачем нужен SEO‑prerender: первый HTML, мета‑теги и ограничения.',
        h1: 'SEO и prerender',
        ogType: 'article',
        links: helpLinks,
      },
      {
        path: '/help/export-seo',
        title: `Экспорт и SEO — Справочный центр — ${siteTitle}`,
        description:
          'Тема разделена на две статьи: «Экспорт» и «SEO и prerender». Этот URL оставлен как переходник для старых ссылок.',
        h1: 'Экспорт и SEO',
        ogType: 'article',
        links: helpLinks,
      },
      {
        path: '/help/design-system',
        title: `Дизайн‑система — Справочный центр — ${siteTitle}`,
        description:
          'Токены и роли как единый визуальный язык: как держать стиль цельным и быстро обновлять весь проект.',
        h1: 'Дизайн‑система',
        ogType: 'article',
        links: helpLinks,
      },
    ]

    for (const hr of helpRoutes) {
      const canonical = buildCanonical(siteUrl, hr.path)
      const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: hr.title,
        description: hr.description,
        url: canonical,
      }

      routes.push({
        path: hr.path,
        title: hr.title,
        description: hr.description,
        h1: hr.h1,
        lead: hr.description,
        ogType: hr.ogType,
        jsonLd,
        links: hr.links,
        canonical,
      })
    }
  }

  // Blog list
  {
    const cfg = pages?.['/blog'] || null
    const title = String(cfg?.title || `Devlog — ${siteTitle}`).trim()
    const description = String(cfg?.description || 'Новости и заметки о разработке Nordic Builder.').trim()
    const canonical = buildCanonical(siteUrl, '/blog')
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: title,
      description,
      url: canonical,
    }

    routes.push({
      path: '/blog',
      title,
      description,
      h1: String(cfg?.h1 || 'Devlog').trim() || 'Devlog',
      lead: description,
      ogType: 'website',
      jsonLd,
      links: [
        { href: '/', label: 'Главная' },
        { href: '/konstruktor-saitov', label: 'Страницы под запросы' },
        { href: '/karta-saita', label: 'Карта сайта' },
        ...posts.slice(0, 20).map((p) => ({
          href: `/blog/${encodeURIComponent(String(p.slug || ''))}`,
          label: `${String(p.title || p.slug || '').trim()}${p.date ? ` (${p.date})` : ''}`,
        })),
      ],
      canonical,
    })
  }

  // Blog posts
  for (const post of posts) {
    const slug = String(post.slug || '').trim()
    if (!slug) continue

    const cfgTemplate = pages?.['/blog/:slug'] || null

    const title = String(cfgTemplate?.title || post.title || `${siteTitle} — Devlog`).trim()
    const description = String(cfgTemplate?.description || post.excerpt || siteDescription).trim()
    const canonical = buildCanonical(siteUrl, `/blog/${slug}`)

    const bodyText = clampText(stripTags(post.content || ''), 900)

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: title,
      description,
      datePublished: post.date || undefined,
      dateModified: post.date || undefined,
      mainEntityOfPage: canonical,
      url: canonical,
      author: { '@type': 'Organization', name: siteTitle },
      publisher: { '@type': 'Organization', name: siteTitle },
    }

    routes.push({
      path: `/blog/${slug}`,
      title,
      description,
      h1: String(post.title || slug).trim(),
      lead: post.excerpt ? String(post.excerpt).trim() : bodyText,
      ogType: 'article',
      jsonLd,
      links: [{ href: '/blog', label: '← Все записи' }],
      canonical,
    })
  }

  // SEO landings
  for (const landing of seoLandings) {
    const landingPath = String(landing?.path || '').trim()
    if (!landingPath || !landingPath.startsWith('/')) continue

    const title = String(landing?.title || siteTitle).trim() || siteTitle
    const description = String(landing?.description || siteDescription).trim()
    const canonical = buildCanonical(siteUrl, landingPath)

    const faq = Array.isArray(landing?.faq) ? landing.faq : []
    const faqItems = faq
      .map((it) => ({ q: String(it?.q || '').trim(), a: String(it?.a || '').trim() }))
      .filter((it) => it.q && it.a)

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: title,
          description,
          url: canonical,
        },
        ...(faqItems.length
          ? [
              {
                '@type': 'FAQPage',
                mainEntity: faqItems.map((it) => ({
                  '@type': 'Question',
                  name: it.q,
                  acceptedAnswer: { '@type': 'Answer', text: it.a },
                })),
              },
            ]
          : []),
      ],
    }

    routes.push({
      path: landingPath,
      title,
      description,
      h1: String(landing?.h1 || title).trim() || title,
      lead: String(landing?.lead || description).trim(),
      ogType: 'website',
      jsonLd,
      canonical,
      __nbLanding: landing,
    })
  }

  // SEO landings index
  {
    const canonical = buildCanonical(siteUrl, '/konstruktor-saitov')
    const title = 'Конструктор сайтов — страницы под запросы'
    const description = 'Каталог страниц Nordic Builder под разные задачи и запросы: бесплатно, скачать ZIP, сохранить на компьютер, лендинги и прототипы.'
    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'CollectionPage', name: title, description, url: canonical },
        {
          '@type': 'ItemList',
          itemListElement: (seoLandings || []).slice(0, 24).map((l, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: buildCanonical(siteUrl, String(l?.path || '')),
            name: String(l?.h1 || l?.title || '').trim() || undefined,
          })),
        },
      ],
    }

    routes.push({
      path: '/konstruktor-saitov',
      title,
      description,
      h1: title,
      lead: description,
      ogType: 'website',
      jsonLd,
      canonical,
      __nbLandingsIndex: true,
      __nbLandings: seoLandings,
    })
  }

  // HTML site map
  {
    const canonical = buildCanonical(siteUrl, '/karta-saita')
    const title = 'Карта сайта — Nordic Builder'
    const description = 'HTML карта сайта Nordic Builder: основные разделы, посадочные страницы и публикации Devlog.'
    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'CollectionPage', name: title, description, url: canonical },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Главная', item: buildCanonical(siteUrl, '/') },
            { '@type': 'ListItem', position: 2, name: 'Карта сайта', item: canonical },
          ],
        },
      ],
    }

    routes.push({
      path: '/karta-saita',
      title,
      description,
      h1: 'Карта сайта',
      lead: description,
      ogType: 'website',
      jsonLd,
      canonical,
      __nbSiteMap: true,
      __nbLandings: seoLandings,
      __nbPosts: posts,
    })
  }

  for (const r of routes) {
    let html = template

    const robots = 'index,follow'

    html = setTitle(html, r.title)
    html = setMetaDescription(html, r.description)

    const headBlock = makeExtraHead({
      canonical: r.canonical,
      robots,
      ogImage,
      ogType: r.ogType,
      jsonLd: r.jsonLd,
      title: r.title,
      description: r.description,
    })

    html = upsertPrerenderBlock(html, 'nb:prerender-head:start', 'nb:prerender-head:end', headBlock)

    const rootBlock = r.__nbHome
      ? makeHomeRootHtml({
          h1: r.h1,
          lead: r.lead,
          links: r.links || [],
        })
      : r.__nbLanding
      ? makeLandingRootHtml(r.__nbLanding)
      : r.__nbLandingsIndex
        ? makeLandingsIndexRootHtml(r.__nbLandings)
        : r.__nbSiteMap
          ? makeSiteMapRootHtml({ landings: r.__nbLandings, posts: r.__nbPosts })
          : makeRootHtml({
              h1: r.h1,
              lead: r.lead,
              links: r.links || [],
            })

    html = injectIntoRootDiv(html, rootBlock)

    await writeRouteHtml(r.path, html)
  }

  // Ensure robots.txt and sitemap.xml are present in dist for deploy
  try {
    const robotsSrc = path.resolve(ROOT, 'fotos/robots.txt')
    if (fs.existsSync(robotsSrc)) {
      await fsp.copyFile(robotsSrc, path.join(DIST, 'robots.txt'))
    }
  } catch {
    // ignore
  }

  console.log(`Prerendered: ${routes.length} routes`) // eslint-disable-line no-console
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
