/**
 * Products Blocks Export Module
 * 
 * Блоки:
 * - product-card-01..05 (renderProductCard01)
 * - products-catalog-01 (renderProductsCatalog01) - включает inline JS для фильтров
 * 
 * Фильтры каталога поддерживают:
 * - Chip-фильтры по формату/бейджу
 * - Поиск по тексту
 * - Фильтр по диапазону цен
 * - Сортировка
 * - Пагинация "Показать ещё"
 * - Сохранение состояния в URL
 */

import { registry, registerExporter } from '../registry.mjs'
import {
  escapeHtml,
  computeTextBlockSkin
} from '../utils.mjs'

// Local helper for JSON stringify with safety
function safeJsonStringify(obj) {
  try {
    return JSON.stringify(obj)
  } catch {
    return null
  }
}

// ───────────────────────────────────────────────────────────────
// Helper: Clamp Integer
// ───────────────────────────────────────────────────────────────
function clampInt(value, min, max, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  const i = Math.round(n)
  return Math.max(min, Math.min(max, i))
}

// ───────────────────────────────────────────────────────────────
// Helper: Parse number from string (price)
// ───────────────────────────────────────────────────────────────
function toNumber(raw) {
  const s = String(raw || '').trim()
  if (!s) return null
  const cleaned = s.replace(/[^0-9.,\s]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!cleaned) return null
  const token = (cleaned.split(' ')[0] || '').trim()
  if (!token) return null
  const normalized = token.replace(/\s/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '')
  const n = parseFloat(normalized)
  return Number.isFinite(n) ? n : null
}

// ───────────────────────────────────────────────────────────────
// Helper: Format money
// ───────────────────────────────────────────────────────────────
function formatMoney(n, currency) {
  try {
    return new Intl.NumberFormat('ru-RU', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n)
  } catch {
    const s = String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
    return `${s} ${currency}`
  }
}

// ───────────────────────────────────────────────────────────────
// Helper: Format label
// ───────────────────────────────────────────────────────────────
function formatLabel(format) {
  switch (String(format || 'other')) {
    case 'book': return 'Книга'
    case 'course': return 'Курс'
    case 'file': return 'Файл'
    case 'consultation': return 'Консультация'
    case 'subscription': return 'Подписка'
    case 'other':
    default: return 'Другое'
  }
}

// ───────────────────────────────────────────────────────────────
// Helper: Badge classes
// ───────────────────────────────────────────────────────────────
function badgeClasses(kind, size) {
  const s = String(size || 'md')
  const sizeCls = s === 'lg'
    ? 'px-3 py-1.5 text-xs'
    : s === 'sm'
      ? 'px-2 py-0.5 text-[10px]'
      : 'px-2.5 py-1 text-[11px]'

  const k = String(kind || 'none')
  const colorCls = (() => {
    if (k === 'new') return 'bg-red-500/10 text-red-700 border border-red-500/20'
    if (k === 'popular') return 'bg-emerald-500/12 text-emerald-800 border border-emerald-500/25'
    if (k === 'sale') return 'bg-yellow-500/15 text-yellow-900 border border-yellow-500/25'
    return 'bg-black/5 text-slate border border-black/10'
  })()

  return `${sizeCls} ${colorCls}`
}

// ───────────────────────────────────────────────────────────────
// Helper: Aspect ratio style
// ───────────────────────────────────────────────────────────────
function aspectRatioStyle(ratio) {
  const r = String(ratio || '4:3')
  if (r === '1:1') return 'aspect-ratio:1/1;'
  if (r === '3:4') return 'aspect-ratio:3/4;'
  if (r === '16:9') return 'aspect-ratio:16/9;'
  return 'aspect-ratio:4/3;'
}

// ───────────────────────────────────────────────────────────────
// Helper: Hover class
// ───────────────────────────────────────────────────────────────
function hoverClass(hover) {
  switch (String(hover || 'none')) {
    case 'lift': return 'transition will-change-transform hover:-translate-y-1 hover:shadow-lg'
    case 'glow': return 'transition hover:shadow-[0_10px_40px_rgba(0,0,0,0.12)]'
    case 'none':
    default: return ''
  }
}

// ───────────────────────────────────────────────────────────────
// Helper: Line clamp style
// ───────────────────────────────────────────────────────────────
function lineClampStyle(lines) {
  const n = clampInt(lines, 0, 6, 2)
  if (!n) return ''
  return `display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${n};overflow:hidden;`
}

// ───────────────────────────────────────────────────────────────
// Helper: Coerce features list
// ───────────────────────────────────────────────────────────────
function coerceFeatures(features, fallbackAttributes) {
  const list = Array.isArray(features) ? features : []
  const fromNew = list
    .map((x) => (typeof x === 'string' ? x : x?.text))
    .map((t) => String(t || '').trim())
    .filter(Boolean)

  if (fromNew.length) return fromNew

  const attrs = Array.isArray(fallbackAttributes) ? fallbackAttributes : []
  return attrs
    .map((a) => {
      const k = String(a?.key || '').trim()
      const v = String(a?.value || '').trim()
      if (k && v) return `${k}: ${v}`
      return k || v
    })
    .map((t) => String(t || '').trim())
    .filter(Boolean)
}

// ───────────────────────────────────────────────────────────────
// Helper: Render features list
// ───────────────────────────────────────────────────────────────
function renderFeaturesList(items, toneMutedClass, mutedStyle) {
  const arr = Array.isArray(items) ? items : []
  const textItems = arr.map((t) => String(t || '').trim()).filter(Boolean).slice(0, 6)
  if (!textItems.length) return ''

  return `
    <ul class="mt-3 space-y-1 ${toneMutedClass}" style="${mutedStyle}">
      ${textItems
        .map((t) => `<li class="text-sm flex gap-2"><span class="mt-[7px] w-1.5 h-1.5 rounded-full bg-black/25"></span><span>${escapeHtml(t)}</span></li>`)
        .join('')}
    </ul>
  `.trim()
}

// ───────────────────────────────────────────────────────────────
// Helper: Link helpers
// ───────────────────────────────────────────────────────────────
function pickHref(link) {
  if (!link) return ''
  if (typeof link === 'string') return link.trim()
  const href = String(link?.href || '').trim()
  return href
}

function pickTarget(link) {
  if (!link) return ''
  if (typeof link === 'string') return /^https?:\/\//i.test(link.trim()) ? '_blank' : ''
  const t = String(link?.target || '').trim()
  if (t === '_blank') return '_blank'
  return ''
}

function normalizeHrefForExport(link) {
  if (!link) return ''
  if (typeof link === 'string') return link.trim()

  const href = String(link?.href || '').trim()
  if (!href || String(link?.kind || '') === 'none') return ''

  const kind = String(link?.kind || '')
  if (kind === 'phone') {
    const raw = href.replace(/^tel:/i, '').replace(/\s+/g, '').trim()
    return raw ? `tel:${raw}` : ''
  }
  if (kind === 'email') {
    const raw = href.replace(/^mailto:/i, '').trim()
    return raw ? `mailto:${raw}` : ''
  }
  if (kind === 'scroll') {
    const raw = href.replace(/^#/, '').trim()
    return raw ? `#${raw}` : ''
  }

  return href
}

function normalizeTargetForExport(link) {
  const t = pickTarget(link)
  if (t === '_blank') return '_blank'
  const href = pickHref(link)
  return /^https?:\/\//i.test(href) ? '_blank' : ''
}

// ───────────────────────────────────────────────────────────────
// Helper: Render CTA button
// ───────────────────────────────────────────────────────────────
function renderCtaButton({ label, link, secondary }) {
  const text = String(label || '').trim()
  if (!text) return ''
  const href = normalizeHrefForExport(link)
  if (!href) return ''
  const target = normalizeTargetForExport(link)
  const rel = target === '_blank' ? ' rel="nofollow noopener noreferrer"' : ''
  const targetAttr = target ? ` target="${escapeHtml(target)}"` : ''
  const cls = secondary ? 'global-button global-button--secondary nb-cta' : 'global-button nb-cta'
  return `<a class="${cls}" href="${escapeHtml(href)}"${targetAttr}${rel}>${escapeHtml(text)}</a>`
}

// ───────────────────────────────────────────────────────────────
// Helper: Render format icon
// ───────────────────────────────────────────────────────────────
function renderFormat({ format, formatIcon, showFormatIcon, toneMutedClass, mutedStyle }) {
  const f = String(format || 'other')
  const iconOk = showFormatIcon !== false && !!String(formatIcon?.icon || '').trim()
  const visible = iconOk || f !== 'other'
  if (!visible) return ''

  const iconHtml = iconOk
    ? `<i class="${escapeHtml(formatIcon?.style || 'fas')} ${escapeHtml(formatIcon?.icon || 'fa-tag')}" style="color:${escapeHtml(formatIcon?.color || 'currentColor')}"></i>`
    : ''

  return `
    <div class="inline-flex items-center gap-2 ${toneMutedClass}" style="${mutedStyle}">
      ${iconHtml}
      <span class="text-xs">${escapeHtml(formatLabel(f))}</span>
    </div>
  `.trim()
}

// ───────────────────────────────────────────────────────────────
// Helper: Availability to Schema.org URL
// ───────────────────────────────────────────────────────────────
function availabilityToSchemaUrl(availability) {
  const a = String(availability || 'InStock')
  if (a === 'InStock') return 'https://schema.org/InStock'
  if (a === 'OutOfStock') return 'https://schema.org/OutOfStock'
  if (a === 'PreOrder') return 'https://schema.org/PreOrder'
  if (a === 'Discontinued') return 'https://schema.org/Discontinued'
  return 'https://schema.org/InStock'
}

// ───────────────────────────────────────────────────────────────
// Helper: Build product JSON-LD
// ───────────────────────────────────────────────────────────────
function buildProductJsonLd({ title, description, url, imageUrl, price, currency, availabilityUrl }) {
  if (!title) return ''
  const node = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: title,
  }
  if (description) node.description = description
  if (url) node.url = url
  if (imageUrl) node.image = imageUrl
  if (typeof price === 'number' && Number.isFinite(price)) {
    node.offers = {
      '@type': 'Offer',
      price: String(price),
      priceCurrency: currency || 'RUB',
      availability: availabilityUrl || 'https://schema.org/InStock',
    }
  }
  const json = safeJsonStringify(node)
  return json ? `<script type="application/ld+json">${json}</script>` : ''
}

// ───────────────────────────────────────────────────────────────
// Helper: Absolutize URL (placeholder - в реальном коде может использовать EXPORT_BASE_URL)
// ───────────────────────────────────────────────────────────────
function absolutizeUrlMaybe(url) {
  // В production здесь может быть логика с EXPORT_BASE_URL
  return url
}

// ───────────────────────────────────────────────────────────────
// renderProductCard01 (shared for product-card-01..05)
// ───────────────────────────────────────────────────────────────
function renderProductCard01(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 48
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 24
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 48
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 24

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const cardLayout = String(d.layout || 'vertical')
  const coverRatio = String(d.coverRatio || '4:3')
  const hover = String(d.hover || 'none')
  const titleLines = clampInt(d.titleLines, 0, 6, 2)
  const subtitleLines = clampInt(d.subtitleLines, 0, 6, 2)

  const showCover = d.showCover !== false
  const showBadge = d.showBadge !== false
  const showPrice = d.showPrice !== false
  const showOldPrice = d.showOldPrice !== false
  const showFeatures = d.showFeatures !== false
  const showSecondaryButton = d.showSecondaryButton !== false
  const showFormatIcon = d.showFormatIcon !== false
  const badgeSize = String(d.badgeSize || 'md')

  const titleRaw = String(d.title || '').trim() || 'Товар'
  const subtitleRaw = String(d.subtitle || '').trim()

  const imgFromNew = String(d.image || '').trim()
  const galleryRaw = Array.isArray(d.gallery) ? d.gallery : []
  const gallery = galleryRaw.map((it) => ({ image: String(it?.image || '').trim(), alt: String(it?.alt || '').trim() })).filter((it) => !!it.image)
  const img = imgFromNew || gallery[0]?.image || ''
  const imgAlt = String(d.imageAlt || '').trim() || gallery[0]?.alt || titleRaw

  const badgeKind = String(d.badgeKind || '').trim() || (String(d.badgeTone || '').trim() === 'new'
    ? 'new'
    : (String(d.badgeTone || '').trim() === 'sale'
      ? 'sale'
      : (String(d.badgeTone || '').trim() === 'hit' ? 'popular' : 'none'))
  )

  const badgeText = String(d.badgeText || '').trim()
  const badgeNumber = String(d.badgeNumber || '').trim()

  const format = d.format
  const formatIcon = d.formatIcon
  const formatHtml = renderFormat({ format, formatIcon, showFormatIcon, toneMutedClass, mutedStyle })

  const currency = String(d.currency || '').trim().toUpperCase() || 'RUB'

  const priceTextRaw = String(d.priceText || '').trim() || (String(d.priceMode || '') === 'onRequest'
    ? 'По запросу'
    : (String(d.priceMode || '') === 'free' ? 'Бесплатно' : String(d.price || '').trim()))
  const priceValueNum = (typeof d.priceValue === 'number' && Number.isFinite(d.priceValue))
    ? d.priceValue
    : (toNumber(d.priceValue) ?? (priceTextRaw ? toNumber(priceTextRaw) : null))
  const priceText = priceTextRaw ? priceTextRaw : (typeof priceValueNum === 'number' ? formatMoney(priceValueNum, currency) : '')

  const oldPriceTextRaw = String(d.oldPriceText || '').trim() || String(d.oldPrice || '').trim()
  const oldPriceValueNum = (typeof d.oldPriceValue === 'number' && Number.isFinite(d.oldPriceValue))
    ? d.oldPriceValue
    : (toNumber(d.oldPriceValue) ?? (oldPriceTextRaw ? toNumber(oldPriceTextRaw) : null))
  const oldPriceText = oldPriceTextRaw ? oldPriceTextRaw : (typeof oldPriceValueNum === 'number' ? formatMoney(oldPriceValueNum, currency) : '')

  const discountPercentRaw = toNumber(d.discountPercent)
  const discountPercent = (typeof discountPercentRaw === 'number' && Number.isFinite(discountPercentRaw) && discountPercentRaw > 0)
    ? Math.max(1, Math.min(99, Math.round(discountPercentRaw)))
    : ((typeof priceValueNum === 'number' && typeof oldPriceValueNum === 'number' && oldPriceValueNum > 0 && oldPriceValueNum > priceValueNum)
      ? Math.max(1, Math.min(99, Math.round((1 - priceValueNum / oldPriceValueNum) * 100)))
      : null)

  const badgeVisible = showBadge && badgeKind !== 'none' && !!badgeText
  const badgeSuffix = badgeKind === 'sale'
    ? (badgeNumber ? ` ${badgeNumber}` : (discountPercent ? ` -${discountPercent}%` : ''))
    : ''
  const badgeHtml = badgeVisible
    ? `<div class="mb-2"><span class="inline-flex items-center rounded-full ${badgeClasses(badgeKind, badgeSize)}">${escapeHtml(badgeText)}${escapeHtml(badgeSuffix)}</span></div>`
    : ''

  const buttons = Array.isArray(d.buttons) ? d.buttons : []
  const primaryLabel = String(d.primaryLabel || '').trim() || String(buttons?.[0]?.label || '').trim() || 'Написать в Telegram'
  const primaryLink = d.primaryLink || buttons?.[0]?.link
  const secondaryLabel = String(d.secondaryLabel || '').trim() || String(buttons?.[1]?.label || '').trim() || 'Позвонить'
  const secondaryLink = d.secondaryLink || buttons?.[1]?.link

  const primaryBtn = renderCtaButton({ label: primaryLabel, link: primaryLink, secondary: false })
  const secondaryBtn = showSecondaryButton ? renderCtaButton({ label: secondaryLabel, link: secondaryLink, secondary: true }) : ''

  const availabilityUrl = availabilityToSchemaUrl(d.availability)
  const hrefForSchema = (() => {
    const href = normalizeHrefForExport(primaryLink)
    if (!href || href.startsWith('#')) return ''
    return absolutizeUrlMaybe(href)
  })()
  const imageForSchema = (() => {
    const u = String(img || '').trim()
    if (!u) return ''
    if (/^https?:\/\//i.test(u)) return u
    if (u.startsWith('/')) return absolutizeUrlMaybe(u)
    return ''
  })()
  const schemaHtml = buildProductJsonLd({
    title: titleRaw,
    description: subtitleRaw,
    url: hrefForSchema,
    imageUrl: imageForSchema,
    price: (typeof priceValueNum === 'number' && Number.isFinite(priceValueNum)) ? priceValueNum : null,
    currency,
    availabilityUrl,
  })

  const features = coerceFeatures(d.features, d.attributes)
  const featuresHtml = showFeatures ? renderFeaturesList(features, toneMutedClass, mutedStyle) : ''

  const coverHtml = showCover
    ? `
      <div class="nb-media bg-black/5">
        <div style="${aspectRatioStyle(coverRatio)}">
          ${img
            ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(imgAlt)}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />`
            : `<div class="w-full h-full flex items-center justify-center ${toneMutedClass}" style="${mutedStyle}">Обложка</div>`}
        </div>
      </div>
    `.trim()
    : ''

  const titleHtml = `<div class="nb-strong ${toneTitleClass}" style="${titleStyle}${lineClampStyle(titleLines)}">${escapeHtml(titleRaw)}</div>`
  const subtitleVisible = subtitleLines > 0 && !!subtitleRaw
  const subtitleHtml = subtitleVisible
    ? `<div class="nb-body text-sm mt-1 ${toneMutedClass}" style="${mutedStyle}${lineClampStyle(subtitleLines)}">${escapeHtml(subtitleRaw)}</div>`
    : ''

  const priceHtml = showPrice && priceText
    ? `
      <div>
        <div class="nb-strong ${toneTitleClass}" style="${titleStyle}">${escapeHtml(priceText)}</div>
        ${showOldPrice && oldPriceText ? `<div class="nb-body text-sm line-through ${toneMutedClass}" style="${mutedStyle}">${escapeHtml(oldPriceText)}</div>` : ''}
      </div>
    `.trim()
    : ''

  const buttonsHtml = primaryBtn || secondaryBtn
    ? `<div class="mt-4 flex flex-wrap" style="gap:10px;">${primaryBtn}${secondaryBtn}</div>`
    : ''

  const contentHtml = `
    ${badgeHtml}
    <div class="flex items-start justify-between gap-3">
      <div style="min-width:0;flex:1;">${titleHtml}${subtitleHtml}</div>
      ${formatHtml ? `<div style="flex-shrink:0;">${formatHtml}</div>` : ''}
    </div>
    ${featuresHtml}
    <div class="mt-4">
      <div class="flex items-end justify-between gap-3">${priceHtml}</div>
      ${buttonsHtml}
    </div>
  `.trim()

  const cardCls = [
    'nb-card nb-surface border border-black/10 bg-white/70 backdrop-blur shadow-nordic',
    hoverClass(hover),
  ].filter(Boolean).join(' ')

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `background:${escapeHtml(background)};padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;`

  if (cardLayout === 'horizontal') {
    return `
<section${anchorAttr} class="product-card-01" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <article class="${cardCls}">
      ${schemaHtml}
      <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div class="md:col-span-5">${coverHtml}</div>
        <div class="md:col-span-7"><div class="mt-4">${contentHtml}</div></div>
      </div>
    </article>
  </div>
</section>
    `.trim()
  }

  return `
<section${anchorAttr} class="product-card-01" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <article class="${cardCls}">
      ${schemaHtml}
      ${coverHtml}
      <div class="mt-4">${contentHtml}</div>
    </article>
  </div>
</section>
  `.trim()
}

// ───────────────────────────────────────────────────────────────
// renderProductsCatalog01 - Каталог с фильтрами
// ───────────────────────────────────────────────────────────────
function renderProductsCatalog01(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 64
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 24
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 64
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 24

  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const title = escapeHtml(String(d.title || ''))
  const subtitle = escapeHtml(String(d.subtitle || ''))

  const columns = clampInt(d.columnsDesktop, 1, 6, 3)
  const columnsMobile = clampInt(d.columnsMobile, 1, 2, 1)
  const gapPx = clampInt(d.gap, 8, 48, 16)

  const equalHeight = d.equalHeight !== false

  const filterMode = String(d.filterMode || 'none')
  const chips = Array.isArray(d.chips) ? d.chips : []

  const controlsEnabled = d.controlsEnabled === true
  const controlsSearchEnabled = controlsEnabled && d.controlsSearchEnabled !== false
  const controlsSearchPlaceholder = String(d.controlsSearchPlaceholder || 'Поиск…')
  const controlsPriceEnabled = controlsEnabled && d.controlsPriceEnabled === true
  const controlsPriceLabel = String(d.controlsPriceLabel || 'Цена')
  const controlsBadgesEnabled = controlsEnabled && d.controlsBadgesEnabled === true
  const controlsBadgesIncludeNone = d.controlsBadgesIncludeNone === true
  const controlsSticky = controlsEnabled && d.controlsSticky !== false

  const sortingEnabled = d.sortingEnabled !== false
  const sortingDefault = String(d.sortingDefault || 'none')

  const paginationEnabled = d.paginationEnabled === true
  const paginationPageSize = clampInt(d.paginationPageSize, 1, 200, 9)
  const paginationInitialCount = clampInt(d.paginationInitialCount, 1, 200, paginationPageSize)
  const paginationMoreLabel = String(d.paginationMoreLabel || 'Показать ещё')

  const cardLayout = String(d.cardLayout || 'vertical')
  const cardCoverRatio = String(d.cardCoverRatio || '4:3')
  const cardHover = String(d.cardHover || 'none')
  const cardTitleLines = clampInt(d.cardTitleLines, 0, 6, 2)
  const cardSubtitleLines = clampInt(d.cardSubtitleLines, 0, 6, 2)
  const cardShowCover = d.cardShowCover !== false
  const cardShowBadge = d.cardShowBadge !== false
  const cardShowPrice = d.cardShowPrice !== false
  const cardShowOldPrice = d.cardShowOldPrice !== false
  const cardShowFeatures = d.cardShowFeatures !== false
  const cardShowSecondaryButton = d.cardShowSecondaryButton !== false
  const cardShowFormatIcon = d.cardShowFormatIcon !== false
  const cardBadgeSize = String(d.cardBadgeSize || 'md')

  const products = Array.isArray(d.products) ? d.products : []

  const schemaItems = []

  const catalogId = escapeHtml(String(block?.id || block?.anchor || 'nb-catalog'))
  const chipsVisible = filterMode !== 'none' && chips.length > 0

  const chipClsOn = 'inline-flex items-center rounded-full px-3 py-1 text-xs border border-black/15 bg-black/10 text-night'
  const chipClsOff = 'inline-flex items-center rounded-full px-3 py-1 text-xs border border-black/10 bg-white/60 text-slate hover:bg-white/80'

  // Chips HTML
  const chipsHtml = chipsVisible
    ? `
      <div class="flex items-center gap-2 overflow-x-auto max-w-full" style="-webkit-overflow-scrolling:touch;">
        <button type="button" data-chip="1" data-value="__all__" data-cls-on="${escapeHtml(chipClsOn)}" data-cls-off="${escapeHtml(chipClsOff)}" aria-pressed="true" class="${chipClsOn}">Все</button>
        ${chips
          .map((c) => {
            const label = String(c?.label || '').trim()
            const value = String(c?.value || '').trim()
            if (!label || !value) return ''
            return `<button type="button" data-chip="1" data-value="${escapeHtml(value)}" data-cls-on="${escapeHtml(chipClsOn)}" data-cls-off="${escapeHtml(chipClsOff)}" aria-pressed="false" class="${chipClsOff}">${escapeHtml(label)}</button>`
          })
          .filter(Boolean)
          .join('')}
      </div>
    `.trim()
    : ''

  // Sort dropdown HTML
  const sortHtml = sortingEnabled
    ? `
      <div class="flex items-center gap-2">
        <span class="text-sm ${toneMutedClass}" style="${mutedStyle}">Сортировка:</span>
        <select data-nb-catalog-sort="1" data-nb-catalog-sort-default="${escapeHtml(sortingDefault)}" class="h-9 px-3 rounded-xl border border-black/10 bg-white/70 text-night text-sm">
          <option value="none"${sortingDefault === 'none' ? ' selected' : ''}>По умолчанию</option>
          <option value="priceAsc"${sortingDefault === 'priceAsc' ? ' selected' : ''}>Сначала дешёвые</option>
          <option value="priceDesc"${sortingDefault === 'priceDesc' ? ' selected' : ''}>Сначала дорогие</option>
          <option value="newFirst"${sortingDefault === 'newFirst' ? ' selected' : ''}>Сначала новые</option>
          <option value="popularFirst"${sortingDefault === 'popularFirst' ? ' selected' : ''}>Сначала популярные</option>
          <option value="saleFirst"${sortingDefault === 'saleFirst' ? ' selected' : ''}>Сначала акции</option>
        </select>
      </div>
    `.trim()
    : ''

  // Controls panel HTML
  const controlsPanelHtml = controlsEnabled
    ? (() => {
        const searchHtml = controlsSearchEnabled
          ? `<input type="text" placeholder="${escapeHtml(controlsSearchPlaceholder)}" data-nb-catalog-search="1" class="h-10 px-4 rounded-xl border border-black/10 bg-white/70 text-night w-full md:w-64" />`
          : ''

        const priceHtml = controlsPriceEnabled
          ? `
            <div class="flex items-center gap-2">
              <span class="text-sm ${toneMutedClass}" style="${mutedStyle}">${escapeHtml(controlsPriceLabel)}</span>
              <input type="number" placeholder="от" data-nb-catalog-price-min="1" class="h-10 w-24 px-3 rounded-xl border border-black/10 bg-white/70 text-night text-sm" />
              <span class="text-sm ${toneMutedClass}" style="${mutedStyle}">—</span>
              <input type="number" placeholder="до" data-nb-catalog-price-max="1" class="h-10 w-24 px-3 rounded-xl border border-black/10 bg-white/70 text-night text-sm" />
            </div>
          `.trim()
          : ''

        const badgeToggleClsOn = 'h-9 px-3 rounded-xl border border-black/15 bg-black/10 text-night text-sm'
        const badgeToggleClsOff = 'h-9 px-3 rounded-xl border border-black/10 bg-white/60 text-slate text-sm hover:bg-white/80'

        const badgesHtml = controlsBadgesEnabled
          ? `
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" data-nb-catalog-badge="1" data-value="new" data-cls-on="${escapeHtml(badgeToggleClsOn)}" data-cls-off="${escapeHtml(badgeToggleClsOff)}" aria-pressed="false" class="${badgeToggleClsOff}">Новинки</button>
              <button type="button" data-nb-catalog-badge="1" data-value="popular" data-cls-on="${escapeHtml(badgeToggleClsOn)}" data-cls-off="${escapeHtml(badgeToggleClsOff)}" aria-pressed="false" class="${badgeToggleClsOff}">Хиты</button>
              <button type="button" data-nb-catalog-badge="1" data-value="sale" data-cls-on="${escapeHtml(badgeToggleClsOn)}" data-cls-off="${escapeHtml(badgeToggleClsOff)}" aria-pressed="false" class="${badgeToggleClsOff}">Акции</button>
              ${controlsBadgesIncludeNone ? `<button type="button" data-nb-catalog-badge="1" data-value="none" data-cls-on="${escapeHtml(badgeToggleClsOn)}" data-cls-off="${escapeHtml(badgeToggleClsOff)}" aria-pressed="false" class="${badgeToggleClsOff}">Без бейджа</button>` : ''}
            </div>
          `.trim()
          : ''

        const resetBtnHtml = `<button type="button" data-nb-catalog-reset="1" class="h-10 px-4 rounded-xl border border-black/10 bg-white/60 text-slate text-sm hover:bg-white/80">Сбросить</button>`

        const stickyClass = controlsSticky ? 'sticky top-0 z-10' : ''

        return `
          <button type="button" data-nb-catalog-controls-toggle="1" class="md:hidden h-10 px-4 rounded-xl border border-black/10 bg-white/70 text-night text-sm mb-4">Фильтры</button>
          <div data-nb-catalog-panel="1" class="hidden md:block ${stickyClass} mt-4 p-4 rounded-2xl border border-black/10 bg-white/60 backdrop-blur">
            <div class="flex flex-wrap items-center gap-4">
              ${searchHtml}
              ${priceHtml}
              ${badgesHtml}
              ${resetBtnHtml}
            </div>
          </div>
        `.trim()
      })()
    : ''

  // Top bar with chips, sort
  const barHtml = (chipsVisible || sortingEnabled || controlsEnabled)
    ? `
      <div class="mt-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          ${chipsHtml}
          ${sortHtml}
        </div>
        ${controlsPanelHtml}
        <div class="mt-4 flex items-center gap-2 text-sm ${toneMutedClass}" style="${mutedStyle}">
          <span>Показано:</span>
          <span data-nb-catalog-shown-value="1">-</span>
          <span>из</span>
          <span data-nb-catalog-count-value="1">-</span>
        </div>
      </div>
    `.trim()
    : ''

  // Render product cards
  const currency = String(d.currency || '').trim().toUpperCase() || 'RUB'

  const cards = products.map((p, idx) => {
    const prod = p || {}
    const ptitle = String(prod.title || '').trim() || `Товар ${idx + 1}`
    const psubtitle = String(prod.subtitle || '').trim()

    const pimgFromNew = String(prod.image || '').trim()
    const pgalleryRaw = Array.isArray(prod.gallery) ? prod.gallery : []
    const pgallery = pgalleryRaw.map((it) => ({ image: String(it?.image || '').trim(), alt: String(it?.alt || '').trim() })).filter((it) => !!it.image)
    const pimg = pimgFromNew || pgallery[0]?.image || ''
    const pimgAlt = String(prod.imageAlt || '').trim() || pgallery[0]?.alt || ptitle

    const pbadgeKind = String(prod.badgeKind || '').trim() || (String(prod.badgeTone || '').trim() === 'new'
      ? 'new'
      : (String(prod.badgeTone || '').trim() === 'sale'
        ? 'sale'
        : (String(prod.badgeTone || '').trim() === 'hit' ? 'popular' : 'none'))
    )
    const pbadgeText = String(prod.badgeText || '').trim()
    const pbadgeNumber = String(prod.badgeNumber || '').trim()

    const pformat = prod.format
    const pformatIcon = prod.formatIcon
    const pformatHtml = cardShowFormatIcon ? renderFormat({ format: pformat, formatIcon: pformatIcon, showFormatIcon: cardShowFormatIcon, toneMutedClass, mutedStyle }) : ''

    const ppriceTextRaw = String(prod.priceText || '').trim() || (String(prod.priceMode || '') === 'onRequest'
      ? 'По запросу'
      : (String(prod.priceMode || '') === 'free' ? 'Бесплатно' : String(prod.price || '').trim()))
    const ppriceValueNum = (typeof prod.priceValue === 'number' && Number.isFinite(prod.priceValue))
      ? prod.priceValue
      : (toNumber(prod.priceValue) ?? (ppriceTextRaw ? toNumber(ppriceTextRaw) : null))
    const ppriceText = ppriceTextRaw ? ppriceTextRaw : (typeof ppriceValueNum === 'number' ? formatMoney(ppriceValueNum, currency) : '')

    const poldPriceTextRaw = String(prod.oldPriceText || '').trim() || String(prod.oldPrice || '').trim()
    const poldPriceValueNum = (typeof prod.oldPriceValue === 'number' && Number.isFinite(prod.oldPriceValue))
      ? prod.oldPriceValue
      : (toNumber(prod.oldPriceValue) ?? (poldPriceTextRaw ? toNumber(poldPriceTextRaw) : null))
    const poldPriceText = poldPriceTextRaw ? poldPriceTextRaw : (typeof poldPriceValueNum === 'number' ? formatMoney(poldPriceValueNum, currency) : '')

    const pdiscountPercentRaw = toNumber(prod.discountPercent)
    const pdiscountPercent = (typeof pdiscountPercentRaw === 'number' && Number.isFinite(pdiscountPercentRaw) && pdiscountPercentRaw > 0)
      ? Math.max(1, Math.min(99, Math.round(pdiscountPercentRaw)))
      : ((typeof ppriceValueNum === 'number' && typeof poldPriceValueNum === 'number' && poldPriceValueNum > 0 && poldPriceValueNum > ppriceValueNum)
        ? Math.max(1, Math.min(99, Math.round((1 - ppriceValueNum / poldPriceValueNum) * 100)))
        : null)

    const pbadgeVisible = cardShowBadge && pbadgeKind !== 'none' && !!pbadgeText
    const pbadgeSuffix = pbadgeKind === 'sale'
      ? (pbadgeNumber ? ` ${pbadgeNumber}` : (pdiscountPercent ? ` -${pdiscountPercent}%` : ''))
      : ''
    const pbadgeHtml = pbadgeVisible
      ? `<div class="mb-2"><span class="inline-flex items-center rounded-full ${badgeClasses(pbadgeKind, cardBadgeSize)}">${escapeHtml(pbadgeText)}${escapeHtml(pbadgeSuffix)}</span></div>`
      : ''

    const pbuttons = Array.isArray(prod.buttons) ? prod.buttons : []
    const pprimaryLabel = String(prod.primaryLabel || '').trim() || String(pbuttons?.[0]?.label || '').trim() || 'Подробнее'
    const pprimaryLink = prod.primaryLink || pbuttons?.[0]?.link
    const psecondaryLabel = String(prod.secondaryLabel || '').trim() || String(pbuttons?.[1]?.label || '').trim()
    const psecondaryLink = prod.secondaryLink || pbuttons?.[1]?.link

    const pprimaryBtn = renderCtaButton({ label: pprimaryLabel, link: pprimaryLink, secondary: false })
    const psecondaryBtn = cardShowSecondaryButton ? renderCtaButton({ label: psecondaryLabel, link: psecondaryLink, secondary: true }) : ''

    const pfeatures = coerceFeatures(prod.features, prod.attributes)
    const pfeaturesHtml = cardShowFeatures ? renderFeaturesList(pfeatures, toneMutedClass, mutedStyle) : ''

    const pcoverHtml = cardShowCover
      ? `
        <div class="nb-media bg-black/5">
          <div style="${aspectRatioStyle(cardCoverRatio)}">
            ${pimg
              ? `<img src="${escapeHtml(pimg)}" alt="${escapeHtml(pimgAlt)}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />`
              : `<div class="w-full h-full flex items-center justify-center ${toneMutedClass}" style="${mutedStyle}">Обложка</div>`}
          </div>
        </div>
      `.trim()
      : ''

    const ptitleHtml = `<div class="nb-strong ${toneTitleClass}" style="${titleStyle}${lineClampStyle(cardTitleLines)}">${escapeHtml(ptitle)}</div>`
    const psubtitleVisible = cardSubtitleLines > 0 && !!psubtitle
    const psubtitleHtml = psubtitleVisible
      ? `<div class="nb-body text-sm mt-1 ${toneMutedClass}" style="${mutedStyle}${lineClampStyle(cardSubtitleLines)}">${escapeHtml(psubtitle)}</div>`
      : ''

    const ppriceHtml = cardShowPrice && ppriceText
      ? `
        <div>
          <div class="nb-strong ${toneTitleClass}" style="${titleStyle}">${escapeHtml(ppriceText)}</div>
          ${cardShowOldPrice && poldPriceText ? `<div class="nb-body text-sm line-through ${toneMutedClass}" style="${mutedStyle}">${escapeHtml(poldPriceText)}</div>` : ''}
        </div>
      `.trim()
      : ''

    const pbuttonsHtml = pprimaryBtn || psecondaryBtn
      ? `<div class="mt-4 flex flex-wrap" style="gap:10px;">${pprimaryBtn}${psecondaryBtn}</div>`
      : ''

    const pcontentHtml = `
      ${pbadgeHtml}
      <div class="flex items-start justify-between gap-3">
        <div style="min-width:0;flex:1;">${ptitleHtml}${psubtitleHtml}</div>
        ${pformatHtml ? `<div style="flex-shrink:0;">${pformatHtml}</div>` : ''}
      </div>
      ${pfeaturesHtml}
      <div class="mt-4">
        <div class="flex items-end justify-between gap-3">${ppriceHtml}</div>
        ${pbuttonsHtml}
      </div>
    `.trim()

    const cardCls = [
      'nb-card nb-surface border border-black/10 bg-white/70 backdrop-blur shadow-nordic',
      hoverClass(cardHover),
    ].filter(Boolean).join(' ')

    // Data attributes for filtering
    const dataFormat = escapeHtml(String(pformat || 'other'))
    const dataBadge = escapeHtml(pbadgeKind || 'none')
    const dataTitle = escapeHtml(ptitle)
    const dataSubtitle = escapeHtml(psubtitle)
    const priceValue = (typeof ppriceValueNum === 'number' && Number.isFinite(ppriceValueNum)) ? ppriceValueNum : ''
    const dataPriceText = escapeHtml(ppriceText)
    const dataOldPriceValue = (typeof poldPriceValueNum === 'number' && Number.isFinite(poldPriceValueNum)) ? poldPriceValueNum : ''
    const dataOldPriceText = escapeHtml(poldPriceText)

    // Schema.org for each product
    const phrefForSchema = (() => {
      const href = normalizeHrefForExport(pprimaryLink)
      if (!href || href.startsWith('#')) return ''
      return absolutizeUrlMaybe(href)
    })()
    const pimageForSchema = (() => {
      const u = String(pimg || '').trim()
      if (!u) return ''
      if (/^https?:\/\//i.test(u)) return u
      if (u.startsWith('/')) return absolutizeUrlMaybe(u)
      return ''
    })()

    if (ptitle) {
      schemaItems.push({
        name: ptitle,
        description: psubtitle || undefined,
        url: phrefForSchema || undefined,
        image: pimageForSchema || undefined,
        offers: (typeof ppriceValueNum === 'number' && Number.isFinite(ppriceValueNum))
          ? {
              '@type': 'Offer',
              price: String(ppriceValueNum),
              priceCurrency: currency,
              availability: availabilityToSchemaUrl(prod.availability),
            }
          : undefined,
      })
    }

    return `
<article class="${cardCls}" data-product-card="1" data-format="${dataFormat}" data-badge="${dataBadge}" data-title="${dataTitle}" data-subtitle="${dataSubtitle}" data-price="${escapeHtml(String(priceValue))}" data-price-text="${dataPriceText}" data-old-price="${escapeHtml(String(dataOldPriceValue))}" data-old-price-text="${dataOldPriceText}">
  ${pcoverHtml}
  <div class="mt-4 ${equalHeight ? 'flex flex-col h-full' : ''}">${pcontentHtml}</div>
</article>
    `.trim()
  }).join('\n')

  // Schema.org ItemList
  const schemaListJsonLd = (() => {
    if (!schemaItems.length) return ''
    const node = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      itemListElement: schemaItems.map((it, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Product',
          name: it.name,
          description: it.description,
          url: it.url,
          image: it.image,
          offers: it.offers,
        },
      })),
    }
    const json = safeJsonStringify(node)
    return json ? `<script type="application/ld+json">${json}</script>` : ''
  })()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `background:${escapeHtml(background)};padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;`

  // Inline filter JS module
  const filterScript = buildProductsCatalogFiltersModuleScript()

  return `
<section${anchorAttr} class="products-catalog-01" data-nb-catalog="1" data-mode="${escapeHtml(filterMode)}" data-nb-catalog-id="${catalogId}" data-nb-catalog-pagination="${paginationEnabled ? '1' : '0'}" data-nb-catalog-page-size="${paginationPageSize}" data-nb-catalog-initial="${paginationInitialCount}" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    ${schemaListJsonLd}
    <div class="max-w-3xl">
      <h2 class="nb-h1 ${toneTitleClass}" style="${titleStyle}--nb-font-size:clamp(1.6rem,2.4vw,2.4rem);line-height:1.1;letter-spacing:-0.02em;">${title}</h2>
      ${subtitle ? `<p class="nb-h2 mt-3 ${toneMutedClass}" style="${mutedStyle}--nb-font-size:clamp(1rem,1.15vw,1.15rem);line-height:1.6;">${subtitle}</p>` : ''}
    </div>
    ${barHtml}
    <div class="mt-8 hidden md:grid" data-nb-catalog-grid="desktop" style="grid-template-columns:repeat(${columns},minmax(0,1fr));gap:${gapPx}px;">
      ${cards}
    </div>
    <div class="mt-8 grid md:hidden" data-nb-catalog-grid="mobile" style="grid-template-columns:repeat(${columnsMobile},minmax(0,1fr));gap:${gapPx}px;">
      ${cards}
    </div>

    <div class="mt-6 rounded-2xl border border-black/10 bg-white/60 p-4 text-slate" style="border-radius:16px;display:none;" data-nb-catalog-empty="1">
      <div class="text-sm text-night">Ничего не найдено</div>
      <div class="text-xs mt-1">Попробуйте изменить запрос или сбросить фильтры.</div>
      <div class="mt-3"><button type="button" data-nb-catalog-empty-reset="1" class="h-10 px-4 border border-black/10 bg-white/60 text-slate hover:bg-white/80" style="border-radius:12px;">Сбросить</button></div>
    </div>

    ${paginationEnabled ? `
      <div class="mt-8 flex justify-center">
        <button type="button" data-nb-catalog-more="1" class="h-11 px-6 border border-black/10 bg-white/70 text-night hover:bg-white" style="border-radius:14px;display:${products.length > paginationInitialCount ? '' : 'none'};">${escapeHtml(paginationMoreLabel)}</button>
      </div>
    `.trim() : ''}
  </div>
</section>
${filterScript}
  `.trim()
}

// ───────────────────────────────────────────────────────────────
// Inline filter module script for products-catalog
// ~~~200 lines of client-side JS для фильтрации, сортировки, пагинации
// ───────────────────────────────────────────────────────────────
function buildProductsCatalogFiltersModuleScript() {
  return `
<script type="module">
(() => {
  const parsePrice = (raw) => {
    const s = String(raw || '').trim();
    if (!s) return null;
    const cleaned = s.replace(/[^0-9.,\\s]/g, ' ').replace(/\\s+/g, ' ').trim();
    if (!cleaned) return null;
    const token = (cleaned.split(' ')[0] || '').trim();
    if (!token) return null;
    const normalized = token.replace(/\\s/g, '').replace(/,(?=\\d{1,2}$)/, '.').replace(/,/g, '');
    const n = parseFloat(normalized);
    return Number.isFinite(n) ? n : null;
  };

  const safeKey = (raw) => {
    const s = String(raw || '').toLowerCase().replace(/[^a-z0-9_\\-]+/g, '_').slice(0, 48);
    return s || 'catalog';
  };

  const getCatalogId = (section) => {
    const raw = section.getAttribute('data-nb-catalog-id') || section.getAttribute('id') || 'catalog';
    return safeKey(raw);
  };

  const initCatalog = (section) => {
    if (!section || section.__nbCatalogInited) return;
    section.__nbCatalogInited = true;

    const mode = (section.getAttribute('data-mode') || 'none');
    const chipBtns = Array.from(section.querySelectorAll('[data-chip][data-value]'));

    const searchInput = section.querySelector('[data-nb-catalog-search]');
    const minInput = section.querySelector('[data-nb-catalog-price-min]');
    const maxInput = section.querySelector('[data-nb-catalog-price-max]');
    const badgeBtns = Array.from(section.querySelectorAll('[data-nb-catalog-badge][data-value]'));
    const resetBtn = section.querySelector('[data-nb-catalog-reset]');
    const sortSelect = section.querySelector('[data-nb-catalog-sort]');

    const moreBtn = section.querySelector('[data-nb-catalog-more]');
    const emptyEl = section.querySelector('[data-nb-catalog-empty]');
    const emptyReset = section.querySelector('[data-nb-catalog-empty-reset]');
    const countEl = section.querySelector('[data-nb-catalog-count-value]');
    const shownEl = section.querySelector('[data-nb-catalog-shown-value]');

    const mobileToggle = section.querySelector('[data-nb-catalog-controls-toggle]');
    const mobilePanel = section.querySelector('[data-nb-catalog-panel]');

    const catalogId = getCatalogId(section);
    const paramName = (k) => 'nbc_' + catalogId + '_' + k;
    const getParam = (k) => {
      try {
        const p = new URLSearchParams(window.location.search || '');
        return p.get(paramName(k));
      } catch (_) {
        return null;
      }
    };

    const paginationOn = String(section.getAttribute('data-nb-catalog-pagination') || '0') === '1';
    const pageSize = (() => {
      const n = parseInt(String(section.getAttribute('data-nb-catalog-page-size') || '9'), 10);
      return Number.isFinite(n) && n > 0 ? n : 9;
    })();
    const initialCount = (() => {
      const n = parseInt(String(section.getAttribute('data-nb-catalog-initial') || String(pageSize)), 10);
      return Number.isFinite(n) && n > 0 ? n : pageSize;
    })();

    let activeChip = '__all__';
    let visibleCount = initialCount;

    const setChipActive = (btn, isOn) => {
      if (!btn) return;
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      const clsOn = btn.getAttribute('data-cls-on');
      const clsOff = btn.getAttribute('data-cls-off');
      if (clsOn && clsOff) btn.className = isOn ? clsOn : clsOff;
    };

    const setAllChip = (value) => {
      activeChip = value || '__all__';
      chipBtns.forEach((b) => setChipActive(b, String(b.getAttribute('data-value') || '__all__') === activeChip));
    };

    const setToggle = (btn, isOn) => {
      if (!btn) return;
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      const clsOn = btn.getAttribute('data-cls-on');
      const clsOff = btn.getAttribute('data-cls-off');
      if (clsOn && clsOff) btn.className = isOn ? clsOn : clsOff;
    };

    const readBadges = () => {
      if (!badgeBtns.length) return null;
      const set = {};
      let any = false;
      badgeBtns.forEach((b) => {
        const k = String(b.getAttribute('data-value') || '');
        if (!k) return;
        const on = String(b.getAttribute('aria-pressed') || '') === 'true';
        if (on) {
          set[k] = true;
          any = true;
        }
      });
      return any ? set : null;
    };

    const readExtra = () => {
      const q = searchInput ? String(searchInput.value || '').trim().toLowerCase() : '';
      const minRaw = minInput ? String(minInput.value || '').trim() : '';
      const maxRaw = maxInput ? String(maxInput.value || '').trim() : '';
      const min = minRaw !== '' ? parseFloat(minRaw) : null;
      const max = maxRaw !== '' ? parseFloat(maxRaw) : null;
      const hasMin = min != null && Number.isFinite(min);
      const hasMax = max != null && Number.isFinite(max);
      const sort = sortSelect ? String(sortSelect.value || 'none') : 'none';
      return {
        q,
        min: hasMin ? min : null,
        max: hasMax ? max : null,
        badges: readBadges(),
        sort,
      };
    };

    const isMatch = (card, chipValue, extra) => {
      const key = mode === 'badge' ? (card.getAttribute('data-badge') || '') : (card.getAttribute('data-format') || '');
      let ok = (chipValue === '__all__' || key === chipValue);

      if (ok && extra.q) {
        const t = String(card.getAttribute('data-title') || '');
        const s = String(card.getAttribute('data-subtitle') || '');
        const hay = (t + ' ' + s).toLowerCase();
        if (hay.indexOf(extra.q) === -1) ok = false;
      }

      if (ok && extra.badges) {
        const b = String(card.getAttribute('data-badge') || 'none');
        if (!extra.badges[b]) ok = false;
      }

      if (ok && (extra.min != null || extra.max != null)) {
        const pvRaw = String(card.getAttribute('data-price') || '').trim();
        const pv = pvRaw ? parseFloat(pvRaw) : NaN;
        const price = Number.isFinite(pv) ? pv : parsePrice(card.getAttribute('data-price-text') || '');
        if (price == null) {
          ok = false;
        } else {
          if (extra.min != null && price < extra.min) ok = false;
          if (extra.max != null && price > extra.max) ok = false;
        }
      }

      return ok;
    };

    const sortList = (cards, sortMode) => {
      const mode = String(sortMode || 'none');
      if (mode === 'none') return cards;

      const list = cards.slice();
      list.forEach((c, i) => {
        if (c && c.__nbOrigIdx == null) c.__nbOrigIdx = i;
      });

      const priceOf = (c) => {
        const pvRaw = String(c.getAttribute('data-price') || '').trim();
        const pv = pvRaw ? parseFloat(pvRaw) : NaN;
        if (Number.isFinite(pv)) return pv;
        return parsePrice(c.getAttribute('data-price-text') || '');
      };

      const isSale = (c) => {
        const b = String(c.getAttribute('data-badge') || '');
        if (b === 'sale') return true;
        const old = String(c.getAttribute('data-old-price') || '').trim();
        if (old && Number.isFinite(parseFloat(old))) return true;
        const oldText = String(c.getAttribute('data-old-price-text') || '').trim();
        return !!oldText;
      };

      const isNew = (c) => String(c.getAttribute('data-badge') || '') === 'new';
      const isPopular = (c) => String(c.getAttribute('data-badge') || '') === 'popular';

      list.sort((a, b) => {
        const ai = a.__nbOrigIdx || 0;
        const bi = b.__nbOrigIdx || 0;

        if (mode === 'priceAsc' || mode === 'priceDesc') {
          const ap = priceOf(a);
          const bp = priceOf(b);
          const aHas = ap != null && Number.isFinite(ap);
          const bHas = bp != null && Number.isFinite(bp);
          if (aHas && bHas) return mode === 'priceAsc' ? ap - bp : bp - ap;
          if (aHas !== bHas) return aHas ? -1 : 1;
          return ai - bi;
        }

        if (mode === 'newFirst') {
          const an = isNew(a);
          const bn = isNew(b);
          if (an !== bn) return an ? -1 : 1;
          return ai - bi;
        }

        if (mode === 'popularFirst') {
          const an = isPopular(a);
          const bn = isPopular(b);
          if (an !== bn) return an ? -1 : 1;
          return ai - bi;
        }

        if (mode === 'saleFirst') {
          const an = isSale(a);
          const bn = isSale(b);
          if (an !== bn) return an ? -1 : 1;
          return ai - bi;
        }

        return ai - bi;
      });
      return list;
    };

    const updateUrl = (extra) => {
      try {
        const p = new URLSearchParams(window.location.search || '');
        const set = (k, v) => {
          const name = paramName(k);
          if (v == null || v === '' || v === '__all__') p.delete(name);
          else p.set(name, String(v));
        };
        set('chip', activeChip);
        set('q', extra.q || '');
        set('min', extra.min != null ? String(extra.min) : '');
        set('max', extra.max != null ? String(extra.max) : '');
        set('sort', extra.sort && extra.sort !== 'none' ? extra.sort : '');
        if (extra.badges) set('badges', Object.keys(extra.badges).join(','));
        else set('badges', '');
        if (paginationOn) set('shown', String(visibleCount));
        else set('shown', '');
        const qs = p.toString();
        const next = window.location.pathname + (qs ? '?' + qs : '') + (window.location.hash || '');
        if (window.history && window.history.replaceState) window.history.replaceState(null, '', next);
      } catch (_) {}
    };

    const applyAll = () => {
      const extra = readExtra();
      const grids = Array.from(section.querySelectorAll('[data-nb-catalog-grid]'));
      const allCards = Array.from(section.querySelectorAll('[data-product-card]'));

      const desktopGrid = section.querySelector('[data-nb-catalog-grid="desktop"]') || grids[0] || null;
      const baseCards = desktopGrid ? Array.from(desktopGrid.querySelectorAll('[data-product-card]')) : allCards;
      const baseMatches = baseCards.filter((c) => isMatch(c, activeChip, extra));
      const total = baseMatches.length;

      grids.forEach((grid) => {
        const cards = Array.from(grid.querySelectorAll('[data-product-card]'));
        const matches = cards.filter((c) => isMatch(c, activeChip, extra));
        const sorted = sortList(matches, extra.sort);
        sorted.forEach((c) => {
          try { grid.appendChild(c); } catch (_) {}
        });

        const matchSet = new Set(matches);
        let shown = 0;
        cards.forEach((c) => {
          const ok = matchSet.has(c);
          let show = ok;
          if (show && paginationOn) {
            if (shown >= visibleCount) show = false;
          }
          c.style.display = show ? '' : 'none';
          if (show) shown++;
        });
      });

      const shownNow = paginationOn ? Math.min(total, visibleCount) : total;
      if (countEl) countEl.textContent = String(total);
      if (shownEl) shownEl.textContent = String(shownNow);

      if (emptyEl) emptyEl.style.display = total ? 'none' : '';
      if (moreBtn) moreBtn.style.display = (paginationOn && total > visibleCount) ? '' : 'none';

      updateUrl(extra);
    };

    // Restore URL state
    const chipFromUrl = getParam('chip');
    if (chipFromUrl && chipBtns.length) {
      setAllChip(String(chipFromUrl));
    } else {
      setAllChip('__all__');
    }

    const qFromUrl = getParam('q');
    if (qFromUrl != null && searchInput) searchInput.value = String(qFromUrl);
    const minFromUrl = getParam('min');
    if (minFromUrl != null && minInput) minInput.value = String(minFromUrl);
    const maxFromUrl = getParam('max');
    if (maxFromUrl != null && maxInput) maxInput.value = String(maxFromUrl);
    const sortFromUrl = getParam('sort');
    if (sortFromUrl != null && sortSelect) sortSelect.value = String(sortFromUrl || 'none');

    const badgesFromUrl = getParam('badges');
    if (badgesFromUrl && badgeBtns.length) {
      const set = {};
      String(badgesFromUrl).split(',').map((s) => String(s || '').trim()).filter(Boolean).forEach((k) => { set[k] = true; });
      badgeBtns.forEach((b) => {
        const k = String(b.getAttribute('data-value') || '');
        setToggle(b, !!set[k]);
      });
    }

    const shownFromUrl = getParam('shown');
    const shownN = shownFromUrl != null ? parseInt(String(shownFromUrl), 10) : NaN;
    if (paginationOn && Number.isFinite(shownN) && shownN > 0) visibleCount = shownN;

    // Events
    chipBtns.forEach((b) => {
      b.addEventListener('click', (e) => {
        e.preventDefault();
        visibleCount = initialCount;
        setAllChip(b.getAttribute('data-value') || '__all__');
        applyAll();
      });
    });

    if (searchInput) searchInput.addEventListener('input', () => { visibleCount = initialCount; applyAll(); });
    if (minInput) minInput.addEventListener('input', () => { visibleCount = initialCount; applyAll(); });
    if (maxInput) maxInput.addEventListener('input', () => { visibleCount = initialCount; applyAll(); });

    if (badgeBtns.length) {
      badgeBtns.forEach((b) => {
        b.addEventListener('click', (e) => {
          e.preventDefault();
          visibleCount = initialCount;
          const isOn = String(b.getAttribute('aria-pressed') || '') === 'true';
          setToggle(b, !isOn);
          applyAll();
        });
      });
    }

    if (sortSelect) sortSelect.addEventListener('change', () => { visibleCount = initialCount; applyAll(); });

    if (resetBtn) {
      resetBtn.addEventListener('click', (e) => {
        e.preventDefault();
        visibleCount = initialCount;
        if (searchInput) searchInput.value = '';
        if (minInput) minInput.value = '';
        if (maxInput) maxInput.value = '';
        if (sortSelect) {
          const def = String(sortSelect.getAttribute('data-nb-catalog-sort-default') || 'none');
          sortSelect.value = def || 'none';
        }
        if (badgeBtns.length) badgeBtns.forEach((b) => setToggle(b, false));
        setAllChip('__all__');
        applyAll();
      });
    }

    if (emptyReset && resetBtn) {
      emptyReset.addEventListener('click', (e) => {
        e.preventDefault();
        try { resetBtn.click(); } catch (_) {}
      });
    }

    if (moreBtn && paginationOn) {
      moreBtn.addEventListener('click', (e) => {
        e.preventDefault();
        visibleCount = visibleCount + pageSize;
        applyAll();
      });
    }

    if (mobileToggle && mobilePanel) {
      mobileToggle.addEventListener('click', (e) => {
        e.preventDefault();
        const isHidden = mobilePanel.classList.contains('hidden');
        if (isHidden) mobilePanel.classList.remove('hidden');
        else mobilePanel.classList.add('hidden');
      });
    }

    applyAll();
  };

  const initAll = () => {
    document.querySelectorAll('section[data-nb-catalog][data-mode]').forEach(initCatalog);
  };

  initAll();

  const mo = new MutationObserver(() => initAll());
  mo.observe(document.documentElement, { childList: true, subtree: true });
})();
</script>
  `.trim()
}

// ───────────────────────────────────────────────────────────────
// Register exporters
// ───────────────────────────────────────────────────────────────

// Product cards 01-05 share the same renderer
registerExporter('product-card-01', renderProductCard01)
registerExporter('product-card-02', renderProductCard01)
registerExporter('product-card-03', renderProductCard01)
registerExporter('product-card-04', renderProductCard01)
registerExporter('product-card-05', renderProductCard01)

// Products catalog with filters
registerExporter('products-catalog-01', renderProductsCatalog01)

console.log('✓ Products exporters registered (6 blocks)')
