/**
 * Экспортёры Hero блоков (hero-magazine-01..09)
 * 
 * Все 9 Hero блоков для журнального стиля
 */

import { registerExporter } from '../registry.mjs'
import { 
  escapeHtml, 
  styleObjToString, 
  normalizeLink, 
  validateHeadingTag 
} from '../utils.mjs'

// =============================================
// Вспомогательные функции для Hero блоков
// =============================================

export function getLayoutValues(layout = {}) {
  return {
    contentWidth: typeof layout.contentWidth === 'number' 
      ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` 
      : '1140px',
    paddingTop: typeof layout.paddingTop === 'number' ? layout.paddingTop : 80,
    paddingRight: typeof layout.paddingRight === 'number' ? layout.paddingRight : 20,
    paddingBottom: typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80,
    paddingLeft: typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20,
    minHeight: typeof layout.minHeight === 'number' ? layout.minHeight : undefined,
  }
}

export function hero01BgStyle(d) {
  if (d?.backgroundType === 'image' && d?.backgroundImage) {
    const opacity = Math.max(0, Math.min(100, parseInt(d.imageOverlayOpacity || '40', 10)))
    const overlay = d.imageOverlay ? `linear-gradient(rgba(0,0,0,${opacity / 100}), rgba(0,0,0,${opacity / 100}))` : ''
    const bg = overlay ? `${overlay}, url(${d.backgroundImage})` : `url(${d.backgroundImage})`
    return { backgroundImage: bg, backgroundSize: 'cover', backgroundPosition: 'center' }
  }
  if (d?.backgroundType === 'color') {
    return { backgroundColor: d.backgroundColor || '#F6F7F5' }
  }
  return { backgroundImage: `linear-gradient(135deg, ${d.gradientStart || '#F6F7F5'}, ${d.gradientEnd || '#E7ECE8'})` }
}

export function hero02BgStyle(d) {
  if (d?.backgroundType === 'image' && d?.backgroundImage) {
    const opacity = Math.max(0, Math.min(100, parseInt(d.imageOverlayOpacity || '55', 10)))
    return {
      backgroundImage: `linear-gradient(rgba(7, 12, 20, ${opacity / 100}), rgba(7, 12, 20, ${opacity / 100})), url(${d.backgroundImage})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    }
  }
  if (d?.backgroundType === 'color') {
    return { backgroundColor: d.backgroundColor || '#0B1220' }
  }
  return { backgroundImage: `linear-gradient(135deg, ${d.gradientStart || '#0B1220'}, ${d.gradientEnd || '#1E293B'})` }
}

export function iconHtml(iconValue, fallbackColor) {
  const icon = String(iconValue?.icon || '').trim()
  if (!icon) return `<span class="text-slate">—</span>`
  const style = String(iconValue?.style || 'fas').trim() || 'fas'
  const color = String(iconValue?.color || fallbackColor || '#2C5F2D').trim() || (fallbackColor || '#2C5F2D')
  return `<i class="${escapeHtml(style)} ${escapeHtml(icon)}" style="color:${escapeHtml(color)}"></i>`
}

// =============================================
// Hero Magazine 01 - Журнальный с обложкой справа
// =============================================

registerExporter('hero-magazine-01', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const highlights = Array.isArray(d.highlights) ? d.highlights : []

  const tag = validateHeadingTag(d.titleTag, 'h1')
  const { href, target } = normalizeLink(d.buttonLink)
  
  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const kicker = d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''
  const metaLine = d.metaLine ? `<div class="mt-4 text-sm text-slate">${escapeHtml(d.metaLine)}</div>` : ''
  const subtitle = d.subtitle ? `<p class="nb-h2 mt-5 text-slate max-w-[52ch]" style="--nb-font-size:clamp(1rem, 1.3vw, 1.125rem);line-height:1.6">${escapeHtml(d.subtitle)}</p>` : ''

  const button = d.showButton && href
    ? `<div class="mt-8 flex items-center gap-3"><a href="${escapeHtml(href)}" target="${escapeHtml(target || '_self')}"${target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta inline-flex items-center rounded-xl bg-[var(--button-bg,#2C5F2D)] text-white hover:bg-[var(--btn-hover-bg,#254f25)] transition" style="font-family:var(--button-text-font)">${escapeHtml(d.buttonText || 'Читать выпуск')}<span class="ml-3 opacity-80">→</span></a></div>`
    : ''

  const highlightsHtml = d.showHighlights && highlights.length > 0
    ? `<div class="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">${highlights.slice(0, 6).map((h, idx) => {
        const hl = h || {}
        const l = normalizeLink(hl.link)
        const content = `<div class="nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic"><div class="text-slate" style="font-size:calc(0.75rem * var(--card-scale, 1))">${escapeHtml(String(idx + 1).padStart(2, '0'))}</div><div class="mt-1 font-semibold text-night" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(hl.title || 'Хайлайт')}</div>${hl.text ? `<div class="mt-1 text-slate leading-relaxed" style="font-size:calc(0.75rem * var(--card-scale, 1))">${escapeHtml(hl.text)}</div>` : ''}</div>`
        return l.href ? `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''}>${content}</a>` : `<div>${content}</div>`
      }).join('')}</div>`
    : ''

  const coverImg = d.coverImage
    ? `<img src="${escapeHtml(d.coverImage)}" alt="${escapeHtml(d.coverAlt || '')}" class="w-full h-full object-cover" loading="lazy" />`
    : `<div class="w-full h-full"></div>`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="md:py-6">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div class="lg:col-span-6">
          ${kicker}
          <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(2rem, 3.8vw, 3.75rem);line-height:1.05;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
          ${metaLine}${subtitle}${button}${highlightsHtml}
        </div>
        <div class="lg:col-span-6">
          <div class="relative">
            <div class="absolute -inset-4 bg-white/50 blur-2xl rounded-[2.5rem]"></div>
            <div class="relative rounded-[2rem] overflow-hidden border border-light-gray shadow-nordic-lg bg-white">
              <div class="aspect-[7/8] bg-light-gray">${coverImg}</div>
              <div class="p-4 border-t border-light-gray bg-white">
                <div class="text-xs text-slate">Обложка</div>
                <div class="text-sm font-medium text-night truncate">${escapeHtml(d.title || '')}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Hero Magazine 02 - Тёмный с градиентом
// =============================================

registerExporter('hero-magazine-02', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const tag = validateHeadingTag(d.titleTag, 'h1')
  const cta = normalizeLink(d.ctaLink)
  const secondary = normalizeLink(d.secondaryLink)

  const sectionStyle = styleObjToString({
    ...hero02BgStyle(d),
    paddingTop: layout.paddingTop, paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom, paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const tagChip = d.tag ? `<div class="nb-chip inline-flex items-center gap-2 rounded-full bg-white/10 text-white tracking-[0.18em] uppercase backdrop-blur border border-white/10"><span class="w-1.5 h-1.5 rounded-full bg-pine"></span>${escapeHtml(d.tag)}</div>` : ''
  const subtitle = d.subtitle ? `<p class="nb-h2 mt-5 text-white/85" style="--nb-font-size:clamp(1rem, 1.4vw, 1.25rem);line-height:1.65">${escapeHtml(d.subtitle)}</p>` : ''
  const authorDate = `<div class="mt-6 flex flex-wrap items-center gap-3 text-white/70">${d.author ? `<span class="nb-chip rounded-full bg-white/10 border border-white/10">${escapeHtml(d.author)}</span>` : ''}${d.date ? `<span class="nb-chip rounded-full bg-white/10 border border-white/10">${escapeHtml(d.date)}</span>` : ''}</div>`
  const ctaBtn = cta.href ? `<a href="${escapeHtml(cta.href)}" target="${escapeHtml(cta.target || '_self')}"${cta.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta inline-flex items-center rounded-xl bg-white text-night hover:bg-white/90 transition" style="font-family:var(--button-text-font)">${escapeHtml(d.ctaText || 'Смотреть')}<span class="ml-3">→</span></a>` : ''
  const secondaryBtn = d.showSecondary && secondary.href ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center px-1 py-2 text-white/90 hover:text-white transition"><span class="border-b border-white/30 hover:border-white/70">${escapeHtml(d.secondaryText || 'Подробнее')}</span></a>` : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="max-w-2xl">
      ${tagChip}
      <${tag} class="nb-h1 mt-6 text-white font-bold" style="--nb-font-size:clamp(2.25rem, 4.2vw, 4rem);line-height:1.03;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${subtitle}${authorDate}
      <div class="mt-10 flex flex-wrap items-center gap-4">${ctaBtn}${secondaryBtn}</div>
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Hero Magazine 03 - Светлый с большим изображением
// =============================================

registerExporter('hero-magazine-03', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const align = d.align === 'left' ? 'left' : 'center'
  const stats = Array.isArray(d.stats) ? d.stats : []
  const tag = validateHeadingTag(d.titleTag, 'h1')

  const sectionStyle = styleObjToString({
    backgroundColor: '#ffffff',
    paddingTop: layout.paddingTop, paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom, paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const subtitle = d.subtitle ? `<p class="${align === 'center' ? 'nb-h2 mt-4 text-slate max-w-[62ch] mx-auto' : 'nb-h2 mt-4 text-slate max-w-[62ch]'}" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''

  const statsHtml = stats.length > 0
    ? `<div class="${align === 'center' ? 'mt-8 flex flex-wrap justify-center gap-3' : 'mt-8 flex flex-wrap gap-3'}">${stats.slice(0, 6).map((s) => `<div class="nb-chip rounded-full border border-light-gray bg-light-gray/30"><span class="text-slate mr-2">${escapeHtml(s?.label || 'Факт')}</span><span class="font-semibold text-night">${escapeHtml(s?.value || '')}</span></div>`).join('')}</div>`
    : ''

  const img = d.leadImage ? `<img src="${escapeHtml(d.leadImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />` : `<div class="w-full h-full"></div>`
  const caption = d.caption ? `<div class="px-5 py-4 bg-white border-t border-light-gray"><div class="text-xs text-slate">${escapeHtml(d.caption)}</div></div>` : ''

  return `
<section${anchorAttr} class="bg-white" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="${align === 'center' ? 'text-center' : 'text-left'}">
      <${tag} class="nb-h1 font-bold text-night" style="--nb-font-size:clamp(2rem, 3.4vw, 3.25rem);line-height:1.08;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${subtitle}${statsHtml}
    </div>
    <div class="mt-10">
      <div class="rounded-[1.75rem] overflow-hidden border border-light-gray shadow-nordic bg-light-gray">
        <div class="aspect-video">${img}</div>
        ${caption}
      </div>
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Hero Magazine 04-09 (компактная версия)
// =============================================

registerExporter('hero-magazine-04', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []
  const tag = validateHeadingTag(d.titleTag, 'h1')
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const sectionStyle = styleObjToString({ ...hero01BgStyle(d), paddingTop: layout.paddingTop, paddingRight: layout.paddingRight, paddingBottom: layout.paddingBottom, paddingLeft: layout.paddingLeft, minHeight: layout.minHeight })
  const kicker = d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''
  const subtitle = d.subtitle ? `<p class="nb-h2 mt-4 text-slate max-w-[64ch]" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''

  const itemsHtml = items.length ? `<div class="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3">${items.slice(0, 6).map((it) => {
    const hasIcon = !!String(it?.icon?.icon || '').trim()
    const icon = it?.iconImage ? `<img src="${escapeHtml(it.iconImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />` : hasIcon ? `<span style="font-size:18px;line-height:1">${iconHtml(it.icon, accent)}</span>` : `<div class="w-full h-full" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, ${escapeHtml(accent)}06)"></div>`
    const text = it?.text ? `<div class="mt-1 text-slate leading-relaxed" style="font-size:0.875rem">${escapeHtml(it.text)}</div>` : ''
    return `<div class="rounded-2xl border border-light-gray bg-light-gray/30 p-4"><div class="flex items-start gap-3"><div class="w-11 h-11 rounded-xl bg-white border border-black/5 flex items-center justify-center overflow-hidden">${icon}</div><div class="min-w-0"><div class="nb-strong text-night">${escapeHtml(it?.title || 'Пункт')}</div>${text}</div></div></div>`
  }).join('')}</div>` : ''

  const primaryBtn = d.showPrimary && primary.href ? `<a href="${escapeHtml(primary.href)}" target="${escapeHtml(primary.target || '_self')}"${primary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta global-button inline-flex items-center">${escapeHtml(d.primaryText || 'Скачать')}<span class="ml-3">→</span></a>` : ''
  const secondaryBtn = d.showSecondary && secondary.href ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center px-1 py-2 text-night hover:text-night/80 transition"><span class="border-b border-black/20 hover:border-black/50">${escapeHtml(d.secondaryText || 'Подробнее')}</span></a>` : ''
  const caption = d.imageCaption ? `<div class="rounded-xl bg-white/85 backdrop-blur border border-white/40 px-3 py-2 text-xs text-slate">${escapeHtml(d.imageCaption)}</div>` : ''
  const img = d.mainImage ? `<img src="${escapeHtml(d.mainImage)}" alt="${escapeHtml(d.mainImageAlt || '')}" class="w-full h-full object-cover min-h-[420px]" loading="lazy" />` : `<div class="h-full min-h-[420px]"></div>`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="md:py-6">
      <div class="p-2 rounded-[2rem] bg-white/30 border border-white/30">
        <div class="rounded-[1.75rem] overflow-hidden border border-light-gray shadow-nordic-lg bg-white">
          <div class="grid grid-cols-1 lg:grid-cols-12">
            <div class="lg:col-span-5 order-2">
              <div class="relative h-full bg-light-gray">
                <div class="absolute inset-0" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, transparent 55%)"></div>
                ${img}
                ${caption ? `<div class="absolute left-6 bottom-6 right-6">${caption}</div>` : ''}
              </div>
            </div>
            <div class="lg:col-span-7 order-1 p-8">
              <div class="flex items-center gap-3"><div class="h-[3px] w-12 rounded-full" style="background-color:${escapeHtml(accent)}"></div>${kicker}</div>
              <${tag} class="nb-h1 mt-4 text-night" style="--nb-font-size:clamp(2rem, 3.4vw, 3.25rem);line-height:1.06;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
              ${subtitle}${itemsHtml}
              <div class="mt-8 flex flex-wrap items-center gap-4">${primaryBtn}${secondaryBtn}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
})

registerExporter('hero-magazine-05', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  layout.paddingTop = typeof block?.layout?.paddingTop === 'number' ? block.layout.paddingTop : 90
  layout.paddingBottom = typeof block?.layout?.paddingBottom === 'number' ? block.layout.paddingBottom : 90
  const items = Array.isArray(d.items) ? d.items : []
  const tag = validateHeadingTag(d.titleTag, 'h1')
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const sectionStyle = styleObjToString({ ...hero02BgStyle(d), paddingTop: layout.paddingTop, paddingRight: layout.paddingRight, paddingBottom: layout.paddingBottom, paddingLeft: layout.paddingLeft, minHeight: layout.minHeight })
  const kicker = d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''
  const subtitle = d.subtitle ? `<p class="nb-h2 mt-4 text-slate text-center mx-auto max-w-[64ch]" style="--nb-font-size:clamp(1rem, 1.1vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''
  const primaryBtn = d.showPrimary && primary.href ? `<a href="${escapeHtml(primary.href)}" target="${escapeHtml(primary.target || '_self')}"${primary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta global-button inline-flex items-center justify-center">${escapeHtml(d.primaryText || 'Открыть')}<span class="ml-3">→</span></a>` : ''
  const secondaryBtn = d.showSecondary && secondary.href ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center px-1 py-2 text-night hover:text-night/80 transition"><span class="border-b border-black/20 hover:border-black/50">${escapeHtml(d.secondaryText || 'Подробнее')}</span></a>` : ''

  const itemsHtml = items.length ? `<div class="mt-9 grid grid-cols-2 lg:grid-cols-4 gap-3">${items.slice(0, 8).map((it) => {
    const hasIcon = !!String(it?.icon?.icon || '').trim()
    const icon = it?.iconImage ? `<img src="${escapeHtml(it.iconImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />` : hasIcon ? `<span style="font-size:18px;line-height:1">${iconHtml(it.icon, accent)}</span>` : `<div class="w-full h-full" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, ${escapeHtml(accent)}06)"></div>`
    return `<div class="rounded-2xl border border-black/5 bg-white/70 px-4 py-4"><div class="flex items-start gap-3"><div class="w-10 h-10 rounded-xl overflow-hidden border border-black/5 bg-light-gray flex items-center justify-center">${icon}</div><div class="min-w-0"><div class="nb-strong text-night">${escapeHtml(it?.title || 'Фича')}</div><div class="mt-1 text-slate" style="font-size:0.8125rem;line-height:1.35">${escapeHtml(it?.text || '')}</div></div></div></div>`
  }).join('')}</div>` : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto w-full max-w-3xl">
      <div class="rounded-[1.75rem] bg-white/85 backdrop-blur border border-white/20 shadow-nordic-lg overflow-hidden">
        <div class="p-10">
          <div class="flex items-center justify-center gap-3"><div class="h-[3px] w-10 rounded-full" style="background-color:${escapeHtml(accent)}"></div>${kicker}</div>
          <${tag} class="nb-h1 mt-5 text-night text-center" style="--nb-font-size:clamp(2rem, 3.2vw, 3.25rem);line-height:1.08;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
          ${subtitle}
          <div class="mt-8 flex flex-wrap items-center justify-center gap-4">${primaryBtn}${secondaryBtn}</div>
          ${itemsHtml}
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
})

registerExporter('hero-magazine-06', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  layout.paddingTop = typeof block?.layout?.paddingTop === 'number' ? block.layout.paddingTop : 90
  layout.paddingBottom = typeof block?.layout?.paddingBottom === 'number' ? block.layout.paddingBottom : 90
  const cards = Array.isArray(d.cards) ? d.cards : []
  const tag = validateHeadingTag(d.titleTag, 'h1')
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const accent = String(d.accentColor || '#2563EB').trim() || '#2563EB'
  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const sectionStyle = styleObjToString({ ...hero02BgStyle(d), paddingTop: layout.paddingTop, paddingRight: layout.paddingRight, paddingBottom: layout.paddingBottom, paddingLeft: layout.paddingLeft, minHeight: layout.minHeight })
  const kicker = d.kicker ? `<div class="text-xs tracking-[0.24em] uppercase text-white/80">${escapeHtml(d.kicker)}</div>` : ''
  const subtitle = d.subtitle ? `<p class="nb-h2 mt-4 text-white/80 max-w-[62ch]" style="--nb-font-size:clamp(1rem, 1.1vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''

  const cardsHtml = cards.length ? `<div class="mt-8 grid grid-cols-1 md:grid-cols-3 gap-3">${cards.slice(0, 6).map((c) => {
    const hasIcon = !!String(c?.icon?.icon || '').trim()
    const icon = c?.iconImage ? `<img src="${escapeHtml(c.iconImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />` : hasIcon ? `<span style="font-size:18px;line-height:1">${iconHtml(c.icon, accent)}</span>` : `<div class="w-full h-full" style="background:linear-gradient(135deg, ${escapeHtml(accent)}55, ${escapeHtml(accent)}11)"></div>`
    return `<div class="rounded-2xl bg-white/10 border border-white/15 backdrop-blur px-4 py-4"><div class="flex items-start gap-3"><div class="w-10 h-10 rounded-xl overflow-hidden bg-white/10 border border-white/10 flex items-center justify-center">${icon}</div><div class="min-w-0"><div class="nb-strong text-white">${escapeHtml(c?.title || 'Фича')}</div><div class="mt-1 text-white/75" style="font-size:0.8125rem;line-height:1.35">${escapeHtml(c?.text || '')}</div></div></div></div>`
  }).join('')}</div>` : ''

  const primaryBtn = d.showPrimary && primary.href ? `<a href="${escapeHtml(primary.href)}" target="${escapeHtml(primary.target || '_self')}"${primary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta global-button inline-flex items-center justify-center">${escapeHtml(d.primaryText || 'Скачать шаблон')}<span class="ml-3">→</span></a>` : ''
  const secondaryBtn = d.showSecondary && secondary.href ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center px-1 py-2 text-white hover:text-white/85 transition"><span class="border-b border-white/30 hover:border-white/60">${escapeHtml(d.secondaryText || 'Посмотреть примеры')}</span></a>` : ''
  const photo = d.photo ? `<img src="${escapeHtml(d.photo)}" alt="" class="w-full h-[360px] object-cover" loading="lazy" />` : ''
  const caption = d.photoCaption ? `<div class="absolute left-5 right-5 bottom-5"><div class="text-white/90" style="font-size:0.875rem;letter-spacing:0.01em">${escapeHtml(d.photoCaption)}</div></div>` : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div class="lg:col-span-7">
        <div class="inline-flex items-center gap-3"><div class="h-[10px] w-[10px] rounded-full" style="background-color:${escapeHtml(accent)}"></div>${kicker}</div>
        <${tag} class="nb-h1 mt-5 text-white" style="--nb-font-size:clamp(2.1rem, 3.6vw, 3.6rem);line-height:1.05;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
        ${subtitle}${cardsHtml}
        <div class="mt-9 flex flex-wrap items-center gap-4">${primaryBtn}${secondaryBtn}</div>
      </div>
      <div class="lg:col-span-5">
        <div class="rounded-[1.75rem] overflow-hidden border border-white/15 shadow-nordic-lg bg-white/5">
          <div class="relative">${photo}<div class="absolute inset-0" style="background:linear-gradient(180deg, rgba(0,0,0,0.05), rgba(0,0,0,0.45))"></div>${caption}</div>
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
})

registerExporter('hero-magazine-07', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  layout.paddingTop = typeof block?.layout?.paddingTop === 'number' ? block.layout.paddingTop : 86
  layout.paddingBottom = typeof block?.layout?.paddingBottom === 'number' ? block.layout.paddingBottom : 86
  const items = Array.isArray(d.items) ? d.items : []
  const tag = validateHeadingTag(d.titleTag, 'h1')
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const accent = String(d.accentColor || '#2563EB').trim() || '#2563EB'
  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const sectionStyle = styleObjToString({ ...hero01BgStyle(d), paddingTop: layout.paddingTop, paddingRight: layout.paddingRight, paddingBottom: layout.paddingBottom, paddingLeft: layout.paddingLeft, minHeight: layout.minHeight })
  const kicker = d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''
  const subtitle = d.subtitle ? `<p class="nb-h2 mt-4 text-slate max-w-[64ch]" style="--nb-font-size:clamp(1rem, 1.15vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''

  const itemsHtml = items.length ? `<div class="mt-8 space-y-3">${items.slice(0, 6).map((it) => {
    const hasIcon = !!String(it?.icon?.icon || '').trim()
    const icon = it?.iconImage ? `<img src="${escapeHtml(it.iconImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />` : hasIcon ? `<span style="font-size:18px;line-height:1">${iconHtml(it.icon, accent)}</span>` : `<div class="w-full h-full" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, ${escapeHtml(accent)}06)"></div>`
    const text = it?.text ? `<div class="mt-1 text-slate leading-relaxed" style="font-size:0.875rem">${escapeHtml(it.text)}</div>` : ''
    return `<div class="rounded-2xl border border-light-gray bg-light-gray/25 px-5 py-4"><div class="flex items-start gap-4"><div class="w-10 h-10 rounded-xl bg-white border border-black/5 flex items-center justify-center overflow-hidden">${icon}</div><div class="min-w-0"><div class="nb-strong text-night">${escapeHtml(it?.title || 'Пункт')}</div>${text}</div></div></div>`
  }).join('')}</div>` : ''

  const primaryBtn = d.showPrimary && primary.href ? `<a href="${escapeHtml(primary.href)}" target="${escapeHtml(primary.target || '_self')}"${primary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta global-button inline-flex items-center justify-center">${escapeHtml(d.primaryText || 'Начать')}<span class="ml-3">→</span></a>` : ''
  const secondaryBtn = d.showSecondary && secondary.href ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center px-1 py-2 text-night hover:text-night/80 transition"><span class="border-b border-black/20 hover:border-black/50">${escapeHtml(d.secondaryText || 'Смотреть примеры')}</span></a>` : ''
  const caption = d.imageCaption ? `<div class="rounded-xl bg-white/85 backdrop-blur border border-white/40 px-3 py-2 text-xs text-slate">${escapeHtml(d.imageCaption)}</div>` : ''
  const img = d.mainImage ? `<img src="${escapeHtml(d.mainImage)}" alt="${escapeHtml(d.mainImageAlt || '')}" class="w-full h-full object-cover min-h-[460px]" loading="lazy" />` : `<div class="h-full min-h-[460px]"></div>`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="rounded-[2rem] p-2 bg-white/30 border border-white/30">
      <div class="rounded-[1.75rem] bg-white border border-light-gray shadow-nordic-lg overflow-hidden">
        <div class="grid grid-cols-1 lg:grid-cols-12">
          <div class="lg:col-span-7 order-1 p-8">
            <div class="flex items-center gap-3"><div class="h-[3px] w-12 rounded-full" style="background-color:${escapeHtml(accent)}"></div>${kicker}</div>
            <${tag} class="nb-h1 mt-4 text-night" style="--nb-font-size:clamp(2.05rem, 3.3vw, 3.25rem);line-height:1.06;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
            ${subtitle}${itemsHtml}
            <div class="mt-8 flex flex-wrap items-center gap-4">${primaryBtn}${secondaryBtn}</div>
          </div>
          <div class="lg:col-span-5 order-2">
            <div class="relative h-full bg-light-gray"><div class="absolute inset-0" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, transparent 55%)"></div>${img}${caption ? `<div class="absolute left-6 bottom-6 right-6">${caption}</div>` : ''}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
})

registerExporter('hero-magazine-08', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  layout.paddingTop = typeof block?.layout?.paddingTop === 'number' ? block.layout.paddingTop : 92
  layout.paddingBottom = typeof block?.layout?.paddingBottom === 'number' ? block.layout.paddingBottom : 92
  const items = Array.isArray(d.items) ? d.items : []
  const tag = validateHeadingTag(d.titleTag, 'h1')
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const sectionStyle = styleObjToString({ ...hero02BgStyle(d), paddingTop: layout.paddingTop, paddingRight: layout.paddingRight, paddingBottom: layout.paddingBottom, paddingLeft: layout.paddingLeft, minHeight: layout.minHeight })
  const kicker = d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''
  const subtitle = d.subtitle ? `<p class="nb-h2 mt-4 text-slate text-center mx-auto max-w-[64ch]" style="--nb-font-size:clamp(1rem, 1.1vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''

  const cover = d.coverImage ? `<div class="relative"><img src="${escapeHtml(d.coverImage)}" alt="${escapeHtml(d.coverImageAlt || '')}" class="w-full h-[280px] object-cover" loading="lazy" /><div class="absolute inset-0" style="background:linear-gradient(180deg, rgba(0,0,0,0.10), rgba(0,0,0,0.30))"></div><div class="absolute left-6 bottom-6"><div class="inline-flex items-center gap-2 rounded-full bg-white/85 border border-white/40 px-3 py-1.5 text-xs text-slate"><span class="inline-block w-2 h-2 rounded-full" style="background-color:${escapeHtml(accent)}"></span><span>Фото</span></div></div></div>` : ''

  const primaryBtn = d.showPrimary && primary.href ? `<a href="${escapeHtml(primary.href)}" target="${escapeHtml(primary.target || '_self')}"${primary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta global-button inline-flex items-center justify-center">${escapeHtml(d.primaryText || 'Открыть')}<span class="ml-3">→</span></a>` : ''
  const secondaryBtn = d.showSecondary && secondary.href ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center px-1 py-2 text-night hover:text-night/80 transition"><span class="border-b border-black/20 hover:border-black/50">${escapeHtml(d.secondaryText || 'Подробнее')}</span></a>` : ''

  const itemsHtml = items.length ? `<div class="mt-9 grid grid-cols-2 lg:grid-cols-4 gap-3">${items.slice(0, 8).map((it) => {
    const hasIcon = !!String(it?.icon?.icon || '').trim()
    const icon = it?.iconImage ? `<img src="${escapeHtml(it.iconImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />` : hasIcon ? `<span style="font-size:18px;line-height:1">${iconHtml(it.icon, accent)}</span>` : `<div class="w-full h-full" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, ${escapeHtml(accent)}06)"></div>`
    return `<div class="rounded-2xl border border-black/5 bg-white/70 px-4 py-4"><div class="flex items-start gap-3"><div class="w-10 h-10 rounded-xl overflow-hidden border border-black/5 bg-light-gray flex items-center justify-center">${icon}</div><div class="min-w-0"><div class="nb-strong text-night">${escapeHtml(it?.title || 'Фича')}</div><div class="mt-1 text-slate" style="font-size:0.8125rem;line-height:1.35">${escapeHtml(it?.text || '')}</div></div></div></div>`
  }).join('')}</div>` : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto w-full max-w-4xl">
      <div class="rounded-[1.75rem] bg-white/85 backdrop-blur border border-white/20 shadow-nordic-lg overflow-hidden">
        ${cover}
        <div class="p-10">
          <div class="flex items-center justify-center gap-3"><div class="h-[3px] w-10 rounded-full" style="background-color:${escapeHtml(accent)}"></div>${kicker}</div>
          <${tag} class="nb-h1 mt-5 text-night text-center" style="--nb-font-size:clamp(2rem, 3.1vw, 3.25rem);line-height:1.08;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
          ${subtitle}
          <div class="mt-8 flex flex-wrap items-center justify-center gap-4">${primaryBtn}${secondaryBtn}</div>
          ${itemsHtml}
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
})

registerExporter('hero-magazine-09', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  layout.paddingTop = typeof block?.layout?.paddingTop === 'number' ? block.layout.paddingTop : 90
  layout.paddingBottom = typeof block?.layout?.paddingBottom === 'number' ? block.layout.paddingBottom : 90
  const features = Array.isArray(d.features) ? d.features : []
  const tag = validateHeadingTag(d.titleTag, 'h1')
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const primary = normalizeLink(d.primaryLink)
  const secondary = normalizeLink(d.secondaryLink)

  const sectionStyle = styleObjToString({ ...hero01BgStyle(d), paddingTop: layout.paddingTop, paddingRight: layout.paddingRight, paddingBottom: layout.paddingBottom, paddingLeft: layout.paddingLeft, minHeight: layout.minHeight })
  const kicker = d.kicker ? `<div class="text-xs tracking-[0.24em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''
  const subtitle = d.subtitle ? `<p class="nb-h2 mt-4 text-slate max-w-[62ch]" style="--nb-font-size:clamp(1rem, 1.1vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''
  const photo = d.photo ? `<img src="${escapeHtml(d.photo)}" alt="${escapeHtml(d.photoAlt || '')}" class="w-full h-[360px] object-cover" loading="lazy" />` : ''
  const photoCaption = d.photoCaption ? `<div class="absolute left-5 right-5 bottom-5"><div class="rounded-xl bg-white/85 backdrop-blur border border-white/40 px-3 py-2 text-xs text-slate">${escapeHtml(d.photoCaption)}</div></div>` : ''

  const featuresHtml = features.length ? `<div class="mt-8 grid grid-cols-1 md:grid-cols-3 gap-3">${features.slice(0, 6).map((f) => {
    const hasIcon = !!String(f?.icon?.icon || '').trim()
    const icon = f?.iconImage ? `<img src="${escapeHtml(f.iconImage)}" alt="" class="w-full h-full object-cover" loading="lazy" />` : hasIcon ? `<span style="font-size:18px;line-height:1">${iconHtml(f.icon, accent)}</span>` : `<div class="w-full h-full" style="background:linear-gradient(135deg, ${escapeHtml(accent)}22, ${escapeHtml(accent)}06)"></div>`
    return `<div class="rounded-2xl bg-white border border-light-gray shadow-nordic px-4 py-4"><div class="flex items-start gap-3"><div class="w-10 h-10 rounded-xl overflow-hidden bg-light-gray border border-black/5 flex items-center justify-center">${icon}</div><div class="min-w-0"><div class="nb-strong text-night">${escapeHtml(f?.title || 'Фича')}</div><div class="mt-1 text-slate" style="font-size:0.8125rem;line-height:1.35">${escapeHtml(f?.text || '')}</div></div></div></div>`
  }).join('')}</div>` : ''

  const primaryBtn = d.showPrimary && primary.href ? `<a href="${escapeHtml(primary.href)}" target="${escapeHtml(primary.target || '_self')}"${primary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="nb-cta global-button inline-flex items-center justify-center">${escapeHtml(d.primaryText || 'Собрать')}<span class="ml-3">→</span></a>` : ''
  const secondaryBtn = d.showSecondary && secondary.href ? `<a href="${escapeHtml(secondary.href)}" target="${escapeHtml(secondary.target || '_self')}"${secondary.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center px-1 py-2 text-night hover:text-night/80 transition"><span class="border-b border-black/20 hover:border-black/50">${escapeHtml(d.secondaryText || 'Подробнее')}</span></a>` : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div class="lg:col-span-5">
        <div class="rounded-[1.75rem] overflow-hidden border border-light-gray shadow-nordic-lg bg-white">
          <div class="relative">${photo}<div class="absolute inset-0" style="background:linear-gradient(180deg, rgba(0,0,0,0.03), rgba(0,0,0,0.25))"></div>${photoCaption}</div>
        </div>
      </div>
      <div class="lg:col-span-7">
        <div class="inline-flex items-center gap-3"><div class="h-[10px] w-[10px] rounded-full" style="background-color:${escapeHtml(accent)}"></div>${kicker}</div>
        <${tag} class="nb-h1 mt-5 text-night" style="--nb-font-size:clamp(2.05rem, 3.2vw, 3.35rem);line-height:1.06;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
        ${subtitle}${featuresHtml}
        <div class="mt-9 flex flex-wrap items-center gap-4">${primaryBtn}${secondaryBtn}</div>
      </div>
    </div>
  </div>
</section>`.trim()
})

console.log('✓ Hero exporters registered (9 blocks)')
