/**
 * Экспортёры Advantages блоков (advantages-magazine-01..07)
 * 
 * 7 вариантов блоков преимуществ
 */

import { registerExporter } from '../registry.mjs'
import { 
  escapeHtml, 
  styleObjToString, 
  normalizeLink, 
  validateHeadingTag,
  computeTextBlockSkin
} from '../utils.mjs'

// Импортируем общие функции из hero (они там экспортируются)
import { hero01BgStyle, iconHtml, getLayoutValues } from './hero.mjs'

// =============================================
// Advantages Magazine 01 - Сетка карточек
// =============================================

registerExporter('advantages-magazine-01', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const accent = String(d.accentColor || '#2C5F2D')
  const cols = ['2', '3', '4'].includes(String(d.columns)) ? String(d.columns) : '3'
  const gridClass = cols === '2' ? 'grid-cols-1 sm:grid-cols-2' : cols === '4' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
  const isGlass = d.cardStyle !== 'solid'
  const cardBase = isGlass
    ? 'nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic'
    : 'nb-card rounded-2xl bg-white border border-light-gray shadow-nordic'

  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(1.75rem, 2.6vw, 2.5rem);line-height:1.12;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7;max-width:62ch">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const cards = items.length
    ? `<div class="mt-10 grid ${gridClass} gap-4">${items.slice(0, 12).map((it, idx) => {
        const item = it || {}
        const l = normalizeLink(item.link)
        const badge = item.badge
          ? `<div class="nb-chip inline-flex items-center rounded-full bg-light-gray/40 border border-light-gray text-slate">${escapeHtml(item.badge)}</div>`
          : ''

        const content = `
          <div class="${cardBase}">
            <div class="flex items-start gap-3">
              <div class="w-11 h-11 rounded-xl bg-white/60 border border-light-gray flex items-center justify-center" style="box-shadow:0 1px 0 rgba(0,0,0,0.02)">
                ${iconHtml(item.icon, accent)}
              </div>
              <div class="flex-1 min-w-0">
                ${badge}
                <div class="mt-2 font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
                ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
              </div>
            </div>
          </div>
        `.trim()
        if (l.href) {
          return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${content}</a>`
        }
        return `<div>${content}</div>`
      }).join('')}</div>`
    : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${header}
    ${cards}
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 02 - Список с разделителями
// =============================================

registerExporter('advantages-magazine-02', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const split = d.layoutStyle !== 'full'
  const accent = String(d.accentColor || '#2C5F2D')

  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const left = `
    <div class="${split ? 'lg:col-span-5' : ''}">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(1.75rem, 2.6vw, 2.4rem);line-height:1.14;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const rows = items.slice(0, 12).map((it, idx) => {
    const item = it || {}
    const l = normalizeLink(item.link)
    const divider = d.showDividers && idx !== items.length - 1 ? `<div class="h-px bg-light-gray"></div>` : ''
    const row = `
      <div class="px-5 py-4">
        <div class="flex items-start gap-4">
          <div class="w-10 h-10 rounded-xl bg-white border border-light-gray flex items-center justify-center">
            ${iconHtml(item.icon, accent)}
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-baseline justify-between gap-3">
              <div class="font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
              ${item.meta ? `<div class="text-xs text-slate" style="letter-spacing:0.06em">${escapeHtml(item.meta)}</div>` : ''}
            </div>
            ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
          </div>
        </div>
      </div>
    `.trim()

    const wrapped = l.href
      ? `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block hover:bg-light-gray/30 transition">${row}</a>`
      : `<div>${row}</div>`
    return `<div>${wrapped}${divider}</div>`
  })

  const right = `
    <div class="${split ? 'lg:col-span-7' : 'mt-8'}">
      <div class="rounded-3xl border border-light-gray bg-white/70 backdrop-blur shadow-nordic overflow-hidden">
        ${rows.join('')}
      </div>
    </div>
  `.trim()

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="${split ? 'grid grid-cols-1 lg:grid-cols-12 gap-10 items-start' : 'max-w-3xl'}">
      ${left}
      ${right}
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 03 - Timeline с линией
// =============================================

registerExporter('advantages-magazine-03', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const accent = String(d.accentColor || '#2C5F2D')
  const lineColor = String(d.lineColor || '#E5E7EB')

  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(1.75rem, 2.6vw, 2.4rem);line-height:1.14;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const cards = items.slice(0, 12).map((it, idx) => {
    const item = it || {}
    const l = normalizeLink(item.link)
    const card = `
      <div class="nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
        <div class="flex items-start gap-4">
          <div class="w-10 h-10 rounded-xl bg-white border border-light-gray flex items-center justify-center">
            ${iconHtml(item.icon, accent)}
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-baseline justify-between gap-3">
              <div class="font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
              ${item.label ? `<div class="text-xs text-slate" style="letter-spacing:0.14em">${escapeHtml(item.label)}</div>` : ''}
            </div>
            ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
          </div>
        </div>
      </div>
    `.trim()
    const wrapped = l.href
      ? `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${card}</a>`
      : card
    return `
      <div class="relative pl-8 sm:pl-10">
        <div class="absolute left-3 sm:left-4 top-6 w-3 h-3 rounded-full" style="background-color:${escapeHtml(accent)}"></div>
        ${wrapped}
      </div>
    `.trim()
  })

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${header}
    ${items.length ? `
      <div class="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div class="lg:col-span-1 hidden lg:block"></div>
        <div class="lg:col-span-11">
          <div class="relative">
            <div class="absolute left-4 sm:left-5 top-0 bottom-0 w-px" style="background-color:${escapeHtml(lineColor)}"></div>
            <div class="space-y-4">${cards.join('')}</div>
          </div>
        </div>
      </div>
    ` : ''}
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 04 - Featured + Grid
// =============================================

registerExporter('advantages-magazine-04', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []
  const featured = items[0]
  const rest = items.slice(1)

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const accent = String(d.accentColor || '#2C5F2D')

  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(1.75rem, 2.6vw, 2.4rem);line-height:1.14;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const featuredCardClass = d.featuredStyle === 'solid'
    ? 'nb-card rounded-3xl bg-white border border-light-gray shadow-nordic'
    : 'rounded-3xl overflow-hidden border border-light-gray shadow-nordic bg-light-gray'

  const featuredHtml = featured ? (() => {
    const l = normalizeLink(featured.link)
    const img = d.featuredStyle !== 'solid'
      ? `<div class="aspect-[4/3]" style="background-image:linear-gradient(135deg, rgba(44,95,45,0.18), rgba(231,236,232,0.65))"></div>`
      : ''
    const badge = featured.badge && d.featuredStyle === 'solid'
      ? `<div class="px-6 pt-6"><div class="nb-chip inline-flex items-center rounded-full bg-light-gray/40 border border-light-gray text-slate">${escapeHtml(featured.badge)}</div></div>`
      : ''
    const icon = iconHtml(featured.icon, accent)
    const body = `
      <div class="${featuredCardClass}">
        ${img}
        <div class="${d.featuredStyle === 'solid' ? '' : 'px-6 py-6'}">
          ${badge}
          <div class="${d.featuredStyle === 'solid' ? 'px-6 pb-6' : ''}">
            <div class="flex items-start gap-4">
              <div class="w-11 h-11 rounded-xl bg-white border border-light-gray flex items-center justify-center">${icon}</div>
              <div class="flex-1 min-w-0">
                <div class="font-semibold text-night" style="font-size:calc(1.125rem * var(--card-scale, 1))">${escapeHtml(featured.title || '')}</div>
                ${featured.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.925rem * var(--card-scale, 1))">${escapeHtml(featured.text)}</div>` : ''}
              </div>
            </div>
          </div>
        </div>
      </div>
    `.trim()
    if (l.href) {
      return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${body}</a>`
    }
    return body
  })() : ''

  const grid = rest.slice(0, 8).map((it, idx) => {
    const item = it || {}
    const l = normalizeLink(item.link)
    const badge = item.badge
      ? `<div class="nb-chip inline-flex items-center rounded-full bg-light-gray/40 border border-light-gray text-slate">${escapeHtml(item.badge)}</div>`
      : ''
    const card = `
      <div class="nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 rounded-xl bg-white border border-light-gray flex items-center justify-center">${iconHtml(item.icon, accent)}</div>
          <div class="flex-1 min-w-0">
            ${badge}
            <div class="mt-2 font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
            ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
          </div>
        </div>
      </div>
    `.trim()
    if (l.href) {
      return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${card}</a>`
    }
    return `<div>${card}</div>`
  })

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${header}
    <div class="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
      ${featured ? `<div class="lg:col-span-6">${featuredHtml}</div>` : ''}
      <div class="${featured ? 'lg:col-span-6' : 'lg:col-span-12'}">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${grid.join('')}</div>
      </div>
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 05 - Минималистичные плитки
// =============================================

registerExporter('advantages-magazine-05', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const accent = String(d.accentColor || '#2C5F2D')
  const cols = ['2', '3', '4'].includes(String(d.columns)) ? String(d.columns) : '4'
  const gridClass = cols === '2' ? 'grid-cols-1 sm:grid-cols-2' : cols === '3' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'

  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(1.75rem, 2.6vw, 2.4rem);line-height:1.14;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const tiles = items.length
    ? `<div class="mt-10 grid ${gridClass} gap-4">${items.slice(0, 12).map((it, idx) => {
        const item = it || {}
        const l = normalizeLink(item.link)
        const tile = `
          <div class="nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
            <div class="flex items-start justify-between gap-4">
              <div class="w-11 h-11 rounded-xl bg-white border border-light-gray flex items-center justify-center">${iconHtml(item.icon, accent)}</div>
              ${item.badge ? `<div class="text-xs text-slate" style="letter-spacing:0.16em">${escapeHtml(item.badge)}</div>` : ''}
            </div>
            <div class="mt-3 font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
            ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
          </div>
        `.trim()
        if (l.href) {
          return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${tile}</a>`
        }
        return `<div>${tile}</div>`
      }).join('')}</div>`
    : ''

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${header}
    ${tiles}
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 06 - С цитатой слева
// =============================================

registerExporter('advantages-magazine-06', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const accent = String(d.accentColor || '#2C5F2D')

  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const quoteBlock = (d.quote || d.quoteAuthor)
    ? `
      <div class="mt-8 rounded-3xl border border-light-gray bg-white/70 backdrop-blur shadow-nordic px-6 py-6">
        ${d.quote ? `<div class="text-night" style="font-size:calc(1rem * var(--card-scale, 1));line-height:1.65">${escapeHtml(d.quote)}</div>` : ''}
        ${d.quoteAuthor ? `<div class="mt-4 text-xs text-slate" style="letter-spacing:0.16em">— ${escapeHtml(d.quoteAuthor)}</div>` : ''}
        <div class="mt-5 h-px" style="background-color:rgba(0,0,0,0.06)"></div>
        <div class="mt-4 flex items-center gap-2 text-xs text-slate">
          <span class="inline-block w-2 h-2 rounded-full" style="background-color:${escapeHtml(accent)}"></span>
          <span>Акцент можно менять в настройках</span>
        </div>
      </div>
    `.trim()
    : ''

  const headerLeft = `
    <div class="lg:col-span-5">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate">${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" style="--nb-font-size:clamp(1.75rem, 2.6vw, 2.4rem);line-height:1.14;letter-spacing:-0.02em">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7">${escapeHtml(d.subtitle)}</p>` : ''}
      ${quoteBlock}
    </div>
  `.trim()

  const cards = items.slice(0, 12).map((it, idx) => {
    const item = it || {}
    const l = normalizeLink(item.link)
    const card = `
      <div class="nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 rounded-xl bg-white border border-light-gray flex items-center justify-center">${iconHtml(item.icon, accent)}</div>
          <div class="flex-1 min-w-0">
            <div class="font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
            ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
          </div>
        </div>
      </div>
    `.trim()
    if (l.href) {
      return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${card}</a>`
    }
    return `<div>${card}</div>`
  })

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      ${headerLeft}
      <div class="lg:col-span-7">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${cards.join('')}</div>
      </div>
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 07 - Featured + List
// =============================================

registerExporter('advantages-magazine-07', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []
  const featured = items[0]
  const rest = items.slice(1)

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const accent = String(d.accentColor || '#2C5F2D')

  const useCustomTextColors = !!d.useCustomTextColors
  const textColor = useCustomTextColors ? String(d.textColor || '').trim() : ''
  const mutedTextColor = useCustomTextColors ? String(d.mutedTextColor || '').trim() : ''
  const titleStyle = textColor ? `color:${escapeHtml(textColor)}` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)}`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85` : '')
  const kickerStyleAttr = mutedStyle ? ` style="${mutedStyle}"` : ''
  const titleStyleAttr = `style="--nb-font-size:clamp(1.8rem, 2.8vw, 2.6rem);line-height:1.12;letter-spacing:-0.02em${titleStyle ? `;${titleStyle}` : ''}"`
  const subtitleStyleAttr = `style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7${mutedStyle ? `;${mutedStyle}` : ''}"`

  const isGlass = d.cardStyle !== 'solid'
  const cardBase = isGlass
    ? 'nb-card rounded-2xl bg-white/70 backdrop-blur border border-light-gray shadow-nordic'
    : 'nb-card rounded-2xl bg-white border border-light-gray shadow-nordic'

  const listCols = String(d.listColumns || '2') === '1' ? '1' : '2'
  const gridClass = listCols === '1' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'

  const sectionStyle = styleObjToString({
    ...hero01BgStyle(d),
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const leftHeader = `
    <div>
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase text-slate"${kickerStyleAttr}>${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 font-bold text-night" ${titleStyleAttr}>${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 text-slate" ${subtitleStyleAttr}>${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const featuredHtml = featured ? (() => {
    const l = normalizeLink(featured.link)
    const badge = featured.badge
      ? `<div class="nb-chip inline-flex items-center rounded-full bg-light-gray/40 border border-light-gray text-slate">${escapeHtml(featured.badge)}</div>`
      : ''
    const body = `
      <div class="${cardBase}">
        <div class="flex items-start gap-4">
          <div class="w-12 h-12 rounded-2xl bg-white/80 border border-light-gray flex items-center justify-center">${iconHtml(featured.icon, accent)}</div>
          <div class="flex-1 min-w-0">
            ${badge}
            <div class="mt-2 font-semibold text-night" style="font-size:clamp(1.1rem, 1.3vw, 1.35rem)">${escapeHtml(featured.title || '')}</div>
            ${featured.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:clamp(0.95rem, 1.1vw, 1.05rem)">${escapeHtml(featured.text)}</div>` : ''}
          </div>
        </div>
      </div>
    `.trim()
    if (l.href) {
      return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${body}</a>`
    }
    return body
  })() : ''

  const list = rest.slice(0, 10).map((it, idx) => {
    const item = it || {}
    const l = normalizeLink(item.link)
    const badge = item.badge
      ? `<div class="nb-chip inline-flex items-center rounded-full bg-light-gray/40 border border-light-gray text-slate">${escapeHtml(item.badge)}</div>`
      : ''
    const showDivider = d.showDividers && listCols === '1' && idx !== rest.length - 1
    const card = `
      <div class="${cardBase}${showDivider ? ' border-b border-light-gray/80' : ''}">
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 rounded-xl bg-white border border-light-gray flex items-center justify-center">${iconHtml(item.icon, accent)}</div>
          <div class="flex-1 min-w-0">
            ${badge}
            <div class="mt-2 font-semibold text-night" style="font-size:calc(1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 2}`)}</div>
            ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.875rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
          </div>
        </div>
      </div>
    `.trim()
    if (l.href) {
      return `<a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${card}</a>`
    }
    return `<div>${card}</div>`
  })

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div class="lg:col-span-5">
        ${leftHeader}
        ${featuredHtml ? `<div class="mt-8">${featuredHtml}</div>` : ''}
      </div>
      <div class="lg:col-span-7">
        <div class="mt-10 lg:mt-0 grid ${gridClass} gap-4">${list.join('')}</div>
      </div>
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 08 - Photo + Stats
// =============================================

registerExporter('advantages-magazine-08', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const accent = String(d.accentColor || '#2C5F2D')
  const imagePosition = String(d.imagePosition || 'left')
  const contentOrder = String(d.contentOrder || 'text-first')
  const metricsPanelStyle = String(d.metricsPanelStyle || 'none')
  const metricItemStyle = String(d.metricItemStyle || 'plain')
  const metricsDensity = String(d.metricsDensity || 'comfortable')
  const numberStyle = String(d.numberStyle || 'display')

  const skin = computeTextBlockSkin(d)
  const toneTitleClass = skin.tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = skin.tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = skin.textColor ? `color:${escapeHtml(skin.textColor)}` : ''
  const mutedStyle = skin.mutedTextColor
    ? `color:${escapeHtml(skin.mutedTextColor)}`
    : (skin.textColor ? `color:${escapeHtml(skin.textColor)};opacity:0.85` : '')

  const sectionStyle = styleObjToString({
    background: skin.background,
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const img = d.image
    ? `<img src="${escapeHtml(d.image)}" alt="${escapeHtml(d.imageAlt || '')}" class="w-full h-full object-cover" loading="lazy" />`
    : ''

  const header = `
    <div class="max-w-xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase ${toneMutedClass}"${mutedStyle ? ` style="${mutedStyle}"` : ''}>${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 ${toneTitleClass}" style="--nb-font-size:clamp(2rem, 3vw, 2.8rem);line-height:1.1;letter-spacing:-0.02em${titleStyle ? `;${titleStyle}` : ''}">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class="nb-h2 mt-4 ${toneMutedClass}" style="--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7${mutedStyle ? `;${mutedStyle}` : ''}">${escapeHtml(d.subtitle)}</p>` : ''}
      <div class="mt-6 h-[3px] w-16 rounded-full" style="background-color:${escapeHtml(accent)};opacity:0.9"></div>
    </div>
  `.trim()

  const metricItemClass = metricItemStyle === 'card'
    ? 'nb-card border border-light-gray bg-white/70 shadow-nordic'
    : metricItemStyle === 'dark-card'
      ? 'nb-card border border-night/60 bg-night text-white shadow-nordic'
    : ''

  const metricTitleClass = metricItemStyle === 'dark-card' ? 'text-white' : toneTitleClass
  const metricMutedClass = metricItemStyle === 'dark-card' ? 'text-white/80' : toneMutedClass
  const metricTitleStyle = metricItemStyle === 'dark-card' ? '' : titleStyle
  const metricMutedStyle = metricItemStyle === 'dark-card' ? '' : mutedStyle

  const gapClass = metricsDensity === 'tight'
    ? 'gap-4'
    : metricsDensity === 'compact'
      ? 'gap-6'
      : 'gap-8'

  const panelPaddingClass = metricsDensity === 'tight'
    ? 'p-4'
    : metricsDensity === 'compact'
      ? 'p-5'
      : 'p-6'

  const numberStyleCss = numberStyle === 'classic'
    ? 'font-size:clamp(1.6rem, 2vw, 2.2rem);line-height:1.1;font-weight:600'
    : numberStyle === 'bold'
      ? 'font-size:clamp(2rem, 2.6vw, 2.8rem);line-height:1.05;font-weight:800'
      : 'font-size:clamp(2.4rem, 3vw, 3.2rem);line-height:1.02;font-weight:800;letter-spacing:-0.02em'

  const stats = items.slice(0, 6).map((it, idx) => {
    const item = it || {}
    return `
      <div class="${metricItemClass}">
        <div class="nb-h1 ${metricTitleClass}" style="${numberStyleCss}${metricTitleStyle ? `;${metricTitleStyle}` : ''}">${escapeHtml(item.value || '0')}</div>
        <div class="mt-2 h-[2px] w-10 rounded-full" style="background-color:${escapeHtml(accent)}"></div>
        <div class="mt-2 font-semibold ${metricTitleClass}" style="font-size:1rem${metricTitleStyle ? `;${metricTitleStyle}` : ''}">${escapeHtml(item.label || '')}</div>
        ${item.text ? `<div class="mt-2 text-sm ${metricMutedClass}" style="line-height:1.6${metricMutedStyle ? `;${metricMutedStyle}` : ''}">${escapeHtml(item.text)}</div>` : ''}
      </div>
    `.trim()
  })

  const metricsPanelClass = metricsPanelStyle === 'glass'
    ? 'nb-surface border border-light-gray bg-white/50 backdrop-blur shadow-nordic'
    : metricsPanelStyle === 'soft'
      ? 'nb-surface border border-light-gray bg-white/70 shadow-nordic'
      : metricsPanelStyle === 'dark'
        ? 'nb-surface border border-night/60 bg-night/90 shadow-nordic'
      : ''

  const metricsGrid = `<div class="grid grid-cols-1 sm:grid-cols-2 ${gapClass}">${stats.join('')}</div>`
  const metricsBlock = metricsPanelClass
    ? `<div class="${metricsPanelClass} ${panelPaddingClass}">${metricsGrid}</div>`
    : metricsGrid

  const contentBlocks = contentOrder === 'metrics-first'
    ? [metricsBlock, header]
    : [header, metricsBlock]

  const imageBlock = `
    <div class="nb-media border border-light-gray shadow-nordic bg-light-gray/20">
      ${img}
    </div>
  `.trim()

  const isStacked = imagePosition === 'top' || imagePosition === 'bottom'
  const isImageFirst = imagePosition === 'left' || imagePosition === 'top'
  const gridClass = isStacked
    ? 'grid grid-cols-1 gap-10 items-start'
    : 'grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch'
  const imageColClass = isStacked ? '' : 'lg:col-span-6'
  const contentColClass = isStacked ? '' : 'lg:col-span-6'

  const renderImage = `<div class="${imageColClass}">${imageBlock}</div>`
  const renderContent = `
    <div class="${contentColClass}">
      <div class="max-w-xl">${contentBlocks[0]}</div>
      <div class="mt-10">${contentBlocks[1]}</div>
    </div>
  `.trim()

  const ordered = isStacked
    ? (imagePosition === 'bottom' ? [renderContent, renderImage] : [renderImage, renderContent])
    : (isImageFirst ? [renderImage, renderContent] : [renderContent, renderImage])

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="${gridClass}">
      ${ordered.join('')}
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 09 - Color Tiles
// =============================================

registerExporter('advantages-magazine-09', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const skin = computeTextBlockSkin(d)
  const toneTitleClass = skin.tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = skin.tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = skin.textColor ? `color:${escapeHtml(skin.textColor)}` : ''
  const mutedStyle = skin.mutedTextColor
    ? `color:${escapeHtml(skin.mutedTextColor)}`
    : (skin.textColor ? `color:${escapeHtml(skin.textColor)};opacity:0.85` : '')

  const cols = ['2', '3', '4'].includes(String(d.columns)) ? String(d.columns) : '4'
  const gridClass = cols === '2'
    ? 'grid-cols-1 sm:grid-cols-2'
    : cols === '3'
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'

  const tileShape = String(d.tileShape || 'notch')
  const tilePadding = String(d.tilePadding || 'lg')
  const tilePaddingClass = tilePadding === 'md' ? 'px-6 py-6' : 'px-8 py-8'
  const dividersNoShadow = d?.dividersNoShadow !== false
  const clipPath = tileShape === 'notch'
    ? 'polygon(0 0, calc(100% - 18px) 0, 100% 50%, calc(100% - 18px) 100%, 0 100%)'
    : ''

  const sectionStyle = styleObjToString({
    background: skin.background,
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase ${toneMutedClass}"${mutedStyle ? ` style=\"${mutedStyle}\"` : ''}>${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 ${toneTitleClass}" style="--nb-font-size:clamp(2rem, 3vw, 2.8rem);line-height:1.1;letter-spacing:-0.02em${titleStyle ? `;${titleStyle}` : ''}">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class=\"nb-h2 mt-4 ${toneMutedClass}\" style=\"--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7${mutedStyle ? `;${mutedStyle}` : ''}\">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const tiles = items.slice(0, 12).map((it, idx) => {
    const item = it || {}
    const iconSize = Math.max(16, Math.min(64, parseInt(String(item.iconSize || '32'), 10)))
    const bgColor = String(item.bgColor || '#9B76B8')
    const textColor = String(item.textColor || '#FFFFFF')
    const icon = item.icon || {}
    const iconMarkup = icon?.icon
      ? `<i class="${escapeHtml(String(icon.style || 'fas'))} ${escapeHtml(String(icon.icon || ''))}" style="color:${escapeHtml(String(icon.color || textColor))};font-size:${iconSize}px"></i>`
      : ''
    const clip = clipPath ? `clip-path:${clipPath}` : ''

    return `
      <div class="border border-white/20 ${tilePaddingClass}" style="background-color:${escapeHtml(bgColor)};color:${escapeHtml(textColor)};${clip}">
        ${iconMarkup ? `<div class=\"mb-4\">${iconMarkup}</div>` : ''}
        <div class="font-semibold" style="font-size:1.1rem">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
        ${item.text ? `<div class=\"mt-2 text-sm\" style=\"line-height:1.6\">${escapeHtml(item.text)}</div>` : ''}
      </div>
    `.trim()
  })

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${header}
    <div class="mt-10 grid ${gridClass} gap-0 overflow-hidden rounded-2xl ${dividersNoShadow ? 'border border-light-gray' : 'shadow-nordic'}">
      ${tiles.join('')}
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 10 - Photo Overlay Cards
// =============================================

registerExporter('advantages-magazine-10', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const skin = computeTextBlockSkin(d)
  const toneTitleClass = skin.tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = skin.tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = skin.textColor ? `color:${escapeHtml(skin.textColor)}` : ''
  const mutedStyle = skin.mutedTextColor
    ? `color:${escapeHtml(skin.mutedTextColor)}`
    : (skin.textColor ? `color:${escapeHtml(skin.textColor)};opacity:0.85` : '')

  const cols = ['1', '2', '3', '4'].includes(String(d.columnsDesktop)) ? String(d.columnsDesktop) : '3'
  const gridClass = cols === '1'
    ? 'grid-cols-1'
    : cols === '2'
      ? 'grid-cols-1 sm:grid-cols-2'
      : cols === '4'
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'

  const gridStyle = String(d.gridStyle || 'editorial-a')
  const isEditorialGrid = gridStyle !== 'classic' && cols !== '1'

  const sizeKey = ['sm', 'md', 'lg'].includes(String(d.cardSize)) ? String(d.cardSize) : 'md'
  const sizeMap = {
    sm: { minHeight: 220, padding: '1.25rem', titleSize: '1.05rem', textSize: '0.9rem', labelSize: '0.62rem' },
    md: { minHeight: 260, padding: '1.5rem', titleSize: '1.1rem', textSize: '0.95rem', labelSize: '0.64rem' },
    lg: { minHeight: 320, padding: '1.75rem', titleSize: '1.2rem', textSize: '1rem', labelSize: '0.68rem' },
  }
  const size = sizeMap[sizeKey] || sizeMap.md

  const overlayValue = Math.max(0, Math.min(100, parseInt(String(d.imageOverlayOpacity || '55'), 10)))
  const overlayOpacity = overlayValue / 100
  const overlayTop = Math.min(0.5, overlayOpacity * 0.35)

  const gridStyleTag = isEditorialGrid
    ? `
<style>
.nb-advantages-magazine-10 .nb-advantages-magazine-10-grid {
  display:grid;
  grid-template-columns:repeat(4, minmax(0, 1fr));
}
.nb-advantages-magazine-10 .nb-advantages-magazine-10-grid > .nb-grid-item-1 { grid-area:a; }
.nb-advantages-magazine-10 .nb-advantages-magazine-10-grid > .nb-grid-item-2 { grid-area:b; }
.nb-advantages-magazine-10 .nb-advantages-magazine-10-grid > .nb-grid-item-3 { grid-area:c; }
.nb-advantages-magazine-10 .nb-advantages-magazine-10-grid > .nb-grid-item-4 { grid-area:d; }
.nb-advantages-magazine-10 .nb-advantages-magazine-10-grid > .nb-grid-item-5 { grid-area:e; }
.nb-advantages-magazine-10 .nb-advantages-magazine-10-grid > .nb-grid-item-6 { grid-area:f; }
.nb-advantages-magazine-10 .nb-advantages-magazine-10-grid {
  grid-template-areas: ${gridStyle === 'editorial-b'
    ? `'a a b b'\n'c c b b'\n'd d e e'\n'f f e e'`
    : gridStyle === 'editorial-c'
      ? `'a a b b'\n'c d b b'\n'c d e e'\n'f f e e'`
      : `'a a b b'\n'a a c c'\n'd d e e'\n'f f e e'`};
}
@media (max-width: 1024px) {
  .nb-advantages-magazine-10 .nb-advantages-magazine-10-grid {
    grid-template-columns:repeat(2, minmax(0, 1fr));
    grid-template-areas:'a a' 'b b' 'c c' 'd d' 'e e' 'f f';
  }
}
@media (max-width: 640px) {
  .nb-advantages-magazine-10 .nb-advantages-magazine-10-grid {
    grid-template-columns:1fr;
    grid-template-areas:'a' 'b' 'c' 'd' 'e' 'f';
  }
}
</style>
    `.trim()
    : ''

  const sectionStyle = styleObjToString({
    background: skin.background,
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase ${toneMutedClass}"${mutedStyle ? ` style=\"${mutedStyle}\"` : ''}>${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 ${toneTitleClass}" style="--nb-font-size:clamp(2rem, 3vw, 2.8rem);line-height:1.1;letter-spacing:-0.02em${titleStyle ? `;${titleStyle}` : ''}">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class=\"nb-h2 mt-4 ${toneMutedClass}\" style=\"--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7${mutedStyle ? `;${mutedStyle}` : ''}\">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const cards = items.slice(0, 12).map((it, idx) => {
    const item = it || {}
    const imageUrl = String(item.image || '').trim()
    const link = normalizeLink(item.link)
    const gridItemClass = isEditorialGrid ? ` nb-grid-item-${Math.min(idx + 1, 6)}` : ''

    const imageLayer = imageUrl
      ? `<div style="position:absolute;inset:0;background-image:url('${escapeHtml(imageUrl)}');background-size:cover;background-position:center;"></div>`
      : '<div style="position:absolute;inset:0;background:#E5E7EB;"></div>'

    const overlayLayer = `<div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(0,0,0,${overlayTop}), rgba(0,0,0,${overlayOpacity}));"></div>`

    const labelHtml = item.label
      ? `<div style="font-size:${size.labelSize};letter-spacing:0.26em;text-transform:uppercase;color:rgba(255,255,255,0.8)">${escapeHtml(item.label)}</div>`
      : ''

    const titleHtml = `<div style="margin-top:0.5rem;font-weight:600;font-size:${size.titleSize};line-height:1.3;color:#fff">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>`
    const textHtml = item.text
      ? `<div style="margin-top:0.75rem;font-size:${size.textSize};line-height:1.6;color:rgba(255,255,255,0.8)">${escapeHtml(item.text)}</div>`
      : ''

    const content = `
      <div class="nb-media relative overflow-hidden border border-light-gray shadow-nordic">
        ${imageLayer}
        ${overlayLayer}
        <div style="position:relative;z-index:1;display:flex;flex-direction:column;justify-content:flex-end;min-height:${size.minHeight}px;padding:${size.padding};color:#fff">
          ${labelHtml}
          ${titleHtml}
          ${textHtml}
        </div>
      </div>
    `.trim()

    if (link.href) {
      return `<a href="${escapeHtml(link.href)}" target="${escapeHtml(link.target || '_self')}"${link.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block${gridItemClass}">${content}</a>`
    }
    return `<div class="${gridItemClass.trim()}">${content}</div>`
  })

  return `
<section${anchorAttr} class="nb-advantages-magazine-10" style="${sectionStyle}">
  ${gridStyleTag}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${header}
    <div class="mt-10 grid ${gridClass} gap-6${isEditorialGrid ? ' nb-advantages-magazine-10-grid' : ''}">
      ${cards.join('')}
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 11 - Proof Tape
// =============================================

registerExporter('advantages-magazine-11', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const skin = computeTextBlockSkin(d)
  const toneTitleClass = skin.tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = skin.tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = skin.textColor ? `color:${escapeHtml(skin.textColor)}` : ''
  const mutedStyle = skin.mutedTextColor
    ? `color:${escapeHtml(skin.mutedTextColor)}`
    : (skin.textColor ? `color:${escapeHtml(skin.textColor)};opacity:0.85` : '')

  const accent = String(d?.accentColor || '#2C5F2D')
  const cols = ['1', '2', '3'].includes(String(d.columnsDesktop)) ? String(d.columnsDesktop) : '2'
  const gridClass = cols === '1'
    ? 'grid-cols-1'
    : cols === '3'
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2'

  const sectionStyle = styleObjToString({
    background: skin.background,
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase ${toneMutedClass}"${mutedStyle ? ` style=\"${mutedStyle}\"` : ''}>${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 ${toneTitleClass}" style="--nb-font-size:clamp(2rem, 3vw, 2.8rem);line-height:1.1;letter-spacing:-0.02em${titleStyle ? `;${titleStyle}` : ''}">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class=\"nb-h2 mt-4 ${toneMutedClass}\" style=\"--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7${mutedStyle ? `;${mutedStyle}` : ''}\">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const cards = items.slice(0, 12).map((it, idx) => {
    const item = it || {}
    const photoUrl = String(item.photo || '').trim()
    const link = normalizeLink(item.link)
    const label = item.label ? `<div class="text-xs uppercase tracking-[0.2em] text-slate">${escapeHtml(item.label)}</div>` : ''
    const result = item.result
      ? `<div class="nb-chip inline-flex items-center rounded-full bg-white border border-light-gray" style="color:${escapeHtml(accent)}">${escapeHtml(item.result)}</div>`
      : ''

    const content = `
      <div class="nb-card bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
        <div class="flex items-start gap-4">
          <div class="shrink-0">
            ${photoUrl
              ? `<img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(item.name || '')}" class="nb-media w-14 h-14 object-cover border border-light-gray" loading="lazy" />`
              : '<div class="nb-media w-14 h-14 bg-light-gray border border-light-gray"></div>'}
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-3">
              ${label}
              ${result}
            </div>
            <div class="mt-3 font-semibold text-night" style="font-size:calc(1.05rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
            ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.95rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
            ${(item.name || item.role)
              ? `<div class="mt-4 flex items-center gap-2 text-xs text-slate">
                  ${item.name ? `<span>${escapeHtml(item.name)}</span>` : ''}
                  ${item.role ? `<span class="opacity-70">• ${escapeHtml(item.role)}</span>` : ''}
                </div>`
              : ''}
          </div>
        </div>
      </div>
    `.trim()

    if (link.href) {
      return `<a href="${escapeHtml(link.href)}" target="${escapeHtml(link.target || '_self')}"${link.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${content}</a>`
    }
    return `<div>${content}</div>`
  })

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${header}
    <div class="mt-10 grid ${gridClass} gap-6">
      ${cards.join('')}
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 12 - Result Path
// =============================================

registerExporter('advantages-magazine-12', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const skin = computeTextBlockSkin(d)
  const toneTitleClass = skin.tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = skin.tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = skin.textColor ? `color:${escapeHtml(skin.textColor)}` : ''
  const mutedStyle = skin.mutedTextColor
    ? `color:${escapeHtml(skin.mutedTextColor)}`
    : (skin.textColor ? `color:${escapeHtml(skin.textColor)};opacity:0.85` : '')

  const accent = String(d?.accentColor || '#2C5F2D')
  const lineColor = String(d?.lineColor || '#E5E7EB')
  const layoutStyle = String(d?.layoutStyle || 'split')

  const sectionStyle = styleObjToString({
    background: skin.background,
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="${layoutStyle === 'centered' ? 'mx-auto max-w-3xl text-center' : 'max-w-xl'}">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase ${toneMutedClass}"${mutedStyle ? ` style=\"${mutedStyle}\"` : ''}>${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 ${toneTitleClass}" style="--nb-font-size:clamp(2rem, 3vw, 2.8rem);line-height:1.1;letter-spacing:-0.02em${titleStyle ? `;${titleStyle}` : ''}">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class=\"nb-h2 mt-4 ${toneMutedClass}\" style=\"--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7${mutedStyle ? `;${mutedStyle}` : ''}\">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const timeline = `
    <div class="relative">
      <div class="absolute left-[14px] top-2 bottom-2 w-px" style="background-color:${escapeHtml(lineColor)}"></div>
      <div class="space-y-4">
        ${items.slice(0, 10).map((it, idx) => {
          const item = it || {}
          const link = normalizeLink(item.link)

          const label = item.step
            ? `<div class="text-xs uppercase tracking-[0.2em] text-slate">${escapeHtml(item.step)}</div>`
            : ''
          const meta = item.meta
            ? `<div class="text-xs text-slate">${escapeHtml(item.meta)}</div>`
            : ''
          const result = item.result
            ? `<div class="mt-3 text-xs uppercase tracking-[0.2em]" style="color:${escapeHtml(accent)}">${escapeHtml(item.result)}</div>`
            : ''

          const content = `
            <div class="nb-card bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
              <div class="flex items-start gap-4">
                <div class="mt-1">
                  <div class="w-7 h-7 rounded-full border border-white bg-white shadow-nordic flex items-center justify-center" style="color:${escapeHtml(accent)}">
                    <span class="text-xs font-semibold">${String(idx + 1).padStart(2, '0')}</span>
                  </div>
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex flex-wrap items-center gap-3">
                    ${label}
                    ${meta}
                  </div>
                  <div class="mt-2 font-semibold text-night" style="font-size:calc(1.05rem * var(--card-scale, 1))">${escapeHtml(item.title || `Этап ${idx + 1}`)}</div>
                  ${item.text ? `<div class="mt-2 text-slate leading-relaxed" style="font-size:calc(0.95rem * var(--card-scale, 1))">${escapeHtml(item.text)}</div>` : ''}
                  ${result}
                </div>
              </div>
            </div>
          `.trim()

          if (link.href) {
            return `<a href="${escapeHtml(link.href)}" target="${escapeHtml(link.target || '_self')}"${link.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${content}</a>`
          }
          return `<div>${content}</div>`
        }).join('')}
      </div>
    </div>
  `.trim()

  const body = layoutStyle === 'split'
    ? `<div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div class="lg:col-span-5">${header}</div>
        <div class="lg:col-span-7">${timeline}</div>
      </div>`
    : `<div>${header}<div class="mt-10">${timeline}</div></div>`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${body}
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 13 - Before/After
// =============================================

registerExporter('advantages-magazine-13', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const skin = computeTextBlockSkin(d)
  const toneTitleClass = skin.tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = skin.tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = skin.textColor ? `color:${escapeHtml(skin.textColor)}` : ''
  const mutedStyle = skin.mutedTextColor
    ? `color:${escapeHtml(skin.mutedTextColor)}`
    : (skin.textColor ? `color:${escapeHtml(skin.textColor)};opacity:0.85` : '')

  const accent = String(d?.accentColor || '#2C5F2D')
  const layoutStyle = String(d?.layoutStyle || 'split')
  const beforeItems = Array.isArray(d.beforeItems) ? d.beforeItems : []
  const afterItems = Array.isArray(d.afterItems) ? d.afterItems : []

  const sectionStyle = styleObjToString({
    background: skin.background,
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase ${toneMutedClass}"${mutedStyle ? ` style=\"${mutedStyle}\"` : ''}>${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 ${toneTitleClass}" style="--nb-font-size:clamp(2rem, 3vw, 2.8rem);line-height:1.1;letter-spacing:-0.02em${titleStyle ? `;${titleStyle}` : ''}">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class=\"nb-h2 mt-4 ${toneMutedClass}\" style=\"--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7${mutedStyle ? `;${mutedStyle}` : ''}\">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const normalizeListItem = (item) => {
    if (typeof item === 'string') return { text: item }
    return item || { text: '' }
  }

  const renderList = (items) => {
    return items.slice(0, 8).map((item) => {
      const normalized = normalizeListItem(item)
      const label = escapeHtml(String(normalized.text || ''))
      return `
        <div class="flex items-start gap-3 text-slate">
          <span class="mt-1 inline-flex w-2 h-2 rounded-full" style="background-color:${escapeHtml(accent)}"></span>
          <span class="flex-1">${label}</span>
        </div>
      `.trim()
    }).join('')
  }

  const beforeCard = `
    <div class="nb-card bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs uppercase tracking-[0.2em] text-slate">${escapeHtml(d.beforeTitle || 'До')}</div>
          ${d.beforeSubtitle ? `<div class=\"mt-2 nb-strong text-night\">${escapeHtml(d.beforeSubtitle)}</div>` : ''}
        </div>
        <div class="text-xs text-slate">Проблемы</div>
      </div>
      <div class="mt-5 space-y-3">${renderList(beforeItems)}</div>
    </div>
  `.trim()

  const afterCard = `
    <div class="nb-card bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs uppercase tracking-[0.2em] text-slate">${escapeHtml(d.afterTitle || 'После')}</div>
          ${d.afterSubtitle ? `<div class=\"mt-2 nb-strong text-night\">${escapeHtml(d.afterSubtitle)}</div>` : ''}
        </div>
        <div class="text-xs" style="color:${escapeHtml(accent)}">Результат</div>
      </div>
      <div class="mt-5 space-y-3">${renderList(afterItems)}</div>
    </div>
  `.trim()

  const gridClass = layoutStyle === 'stacked'
    ? 'grid grid-cols-1 gap-6'
    : 'grid grid-cols-1 lg:grid-cols-2 gap-8'

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${header}
    <div class="mt-10 ${gridClass}">
      ${beforeCard}
      ${afterCard}
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 14 - Quotes Mix
// =============================================

registerExporter('advantages-magazine-14', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const skin = computeTextBlockSkin(d)
  const toneTitleClass = skin.tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = skin.tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = skin.textColor ? `color:${escapeHtml(skin.textColor)}` : ''
  const mutedStyle = skin.mutedTextColor
    ? `color:${escapeHtml(skin.mutedTextColor)}`
    : (skin.textColor ? `color:${escapeHtml(skin.textColor)};opacity:0.85` : '')

  const accent = String(d?.accentColor || '#2C5F2D')
  const cols = ['2', '3', '4'].includes(String(d.columnsDesktop)) ? String(d.columnsDesktop) : '3'
  const gridClass = cols === '2'
    ? 'grid-cols-1 sm:grid-cols-2'
    : cols === '4'
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'

  const sectionStyle = styleObjToString({
    background: skin.background,
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase ${toneMutedClass}"${mutedStyle ? ` style=\"${mutedStyle}\"` : ''}>${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 ${toneTitleClass}" style="--nb-font-size:clamp(2rem, 3vw, 2.8rem);line-height:1.1;letter-spacing:-0.02em${titleStyle ? `;${titleStyle}` : ''}">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class=\"nb-h2 mt-4 ${toneMutedClass}\" style=\"--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7${mutedStyle ? `;${mutedStyle}` : ''}\">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const renderStars = (value) => {
    const count = Math.max(0, Math.min(5, parseInt(String(value || '0'), 10)))
    return Array.from({ length: 5 }).map((_, idx) => (
      `<span style="color:${idx < count ? '#F59E0B' : '#E5E7EB'}">★</span>`
    )).join('')
  }

  const cards = items.slice(0, 12).map((it, idx) => {
    const item = it || {}
    const type = String(item.type || 'advantage')

    if (type === 'quote') {
      const quote = escapeHtml(String(item.quote || ''))
      const authorName = escapeHtml(String(item.authorName || ''))
      const authorRole = escapeHtml(String(item.authorRole || ''))
      const authorPhoto = String(item.authorPhoto || '').trim()
      const photoHtml = authorPhoto
        ? `<img src="${escapeHtml(authorPhoto)}" alt="${authorName}" class="nb-media w-10 h-10 object-cover border border-light-gray" loading="lazy" />`
        : '<div class="nb-media w-10 h-10 bg-light-gray border border-light-gray"></div>'

      return `
        <div class="nb-card bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
          <div class="flex items-center justify-between gap-3 text-xs text-slate">
            <div class="flex gap-1">${renderStars(item.rating || '5')}</div>
            <div class="uppercase tracking-[0.2em]">Отзыв</div>
          </div>
          <div class="mt-4 text-night" style="font-size:calc(1rem * var(--card-scale, 1));line-height:1.7">${quote}</div>
          <div class="mt-5 flex items-center gap-3">
            ${photoHtml}
            <div class="text-xs text-slate">
              ${authorName ? `<div class=\"text-night\">${authorName}</div>` : ''}
              ${authorRole ? `<div>${authorRole}</div>` : ''}
            </div>
          </div>
        </div>
      `.trim()
    }

    return `
      <div class="nb-card bg-white/70 backdrop-blur border border-light-gray shadow-nordic">
        <div class="flex items-center justify-between gap-3">
          ${item.label ? `<div class=\"text-xs uppercase tracking-[0.2em] text-slate\">${escapeHtml(item.label)}</div>` : ''}
          ${item.metric ? `<div class=\"nb-chip inline-flex items-center rounded-full bg-white border border-light-gray\" style=\"color:${escapeHtml(accent)}\">${escapeHtml(item.metric)}</div>` : ''}
        </div>
        <div class="mt-4 font-semibold text-night" style="font-size:calc(1.1rem * var(--card-scale, 1))">${escapeHtml(item.title || `Преимущество ${idx + 1}`)}</div>
        ${item.text ? `<div class=\"mt-2 text-slate leading-relaxed\" style=\"font-size:calc(0.95rem * var(--card-scale, 1))\">${escapeHtml(item.text)}</div>` : ''}
      </div>
    `.trim()
  })

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${header}
    <div class="mt-10 grid ${gridClass} gap-6">
      ${cards.join('')}
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 15 - Advantage Packs
// =============================================

registerExporter('advantages-magazine-15', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const skin = computeTextBlockSkin(d)
  const toneTitleClass = skin.tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = skin.tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = skin.textColor ? `color:${escapeHtml(skin.textColor)}` : ''
  const mutedStyle = skin.mutedTextColor
    ? `color:${escapeHtml(skin.mutedTextColor)}`
    : (skin.textColor ? `color:${escapeHtml(skin.textColor)};opacity:0.85` : '')

  const accent = String(d?.accentColor || '#2C5F2D')
  const cols = ['2', '3'].includes(String(d.columnsDesktop)) ? String(d.columnsDesktop) : '3'
  const gridClass = cols === '2'
    ? 'grid-cols-1 sm:grid-cols-2'
    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
  const featuredIndex = Math.max(0, Math.min(2, parseInt(String(d.featuredIndex ?? '1'), 10)))

  const sectionStyle = styleObjToString({
    background: skin.background,
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase ${toneMutedClass}"${mutedStyle ? ` style=\"${mutedStyle}\"` : ''}>${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 ${toneTitleClass}" style="--nb-font-size:clamp(2rem, 3vw, 2.8rem);line-height:1.1;letter-spacing:-0.02em${titleStyle ? `;${titleStyle}` : ''}">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class=\"nb-h2 mt-4 ${toneMutedClass}\" style=\"--nb-font-size:clamp(1rem, 1.2vw, 1.125rem);line-height:1.7${mutedStyle ? `;${mutedStyle}` : ''}\">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const renderFeatures = (features) => {
    if (!Array.isArray(features) || !features.length) return ''
    return `
      <div class="mt-5 space-y-2">
        ${features.slice(0, 6).map((f) => {
          const text = escapeHtml(String((f && f.text) || ''))
          return `
            <div class="flex items-start gap-3 text-slate">
              <span class="mt-1 inline-flex w-2 h-2 rounded-full" style="background-color:${escapeHtml(accent)}"></span>
              <span class="flex-1">${text}</span>
            </div>
          `.trim()
        }).join('')}
      </div>
    `.trim()
  }

  const cards = items.slice(0, 6).map((it, idx) => {
    const item = it || {}
    const link = normalizeLink(item.link)
    const isFeatured = idx === featuredIndex
    const features = Array.isArray(item.features) ? item.features : []

    const content = `
      <div class="nb-card bg-white/70 backdrop-blur border border-light-gray shadow-nordic" style="${isFeatured ? `outline:2px solid ${escapeHtml(accent)};outline-offset:2px;` : ''}">
        <div class="flex items-start justify-between gap-4">
          <div>
            ${item.label ? `<div class=\"text-xs uppercase tracking-[0.2em] text-slate\">${escapeHtml(item.label)}</div>` : ''}
            <div class="mt-2 font-semibold text-night" style="font-size:calc(1.2rem * var(--card-scale, 1))">${escapeHtml(item.title || `Пакет ${idx + 1}`)}</div>
          </div>
          ${item.badge ? `<div class=\"nb-chip inline-flex items-center rounded-full bg-white border border-light-gray\" style=\"color:${escapeHtml(accent)}\">${escapeHtml(item.badge)}</div>` : ''}
        </div>
        ${item.text ? `<div class=\"mt-3 text-slate leading-relaxed\" style=\"font-size:calc(0.95rem * var(--card-scale, 1))\">${escapeHtml(item.text)}</div>` : ''}
        ${item.metric ? `<div class=\"mt-4 text-xs uppercase tracking-[0.2em]\" style=\"color:${escapeHtml(accent)}\">${escapeHtml(item.metric)}</div>` : ''}
        ${renderFeatures(features)}
        ${item.ctaLabel ? `<div class=\"mt-6 pb-2\"><a href=\"${escapeHtml(link.href || '#')}\" target=\"${escapeHtml(link.target || '_self')}\"${link.target === '_blank' ? ' rel=\"noopener noreferrer\"' : ''} class=\"global-button inline-flex items-center\">${escapeHtml(item.ctaLabel)}</a></div>` : ''}
      </div>
    `.trim()

    return link.href ? `<a href="${escapeHtml(link.href)}" target="${escapeHtml(link.target || '_self')}"${link.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="block">${content}</a>` : `<div>${content}</div>`
  })

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${header}
    <div class="mt-10 grid ${gridClass} gap-6">
      ${cards.join('')}
    </div>
  </div>
</section>`.trim()
})

// =============================================
// Advantages Magazine 16 - Stats Row
// =============================================

registerExporter('advantages-magazine-16', (block) => {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const items = Array.isArray(d.items) ? d.items : []

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const skin = computeTextBlockSkin(d)
  const toneTitleClass = skin.tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = skin.tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = skin.textColor ? `color:${escapeHtml(skin.textColor)}` : ''
  const mutedStyle = skin.mutedTextColor
    ? `color:${escapeHtml(skin.mutedTextColor)}`
    : (skin.textColor ? `color:${escapeHtml(skin.textColor)};opacity:0.85` : '')

  const animateNumbers = d.animateNumbers !== false
  const duration = Math.max(400, Math.min(4000, parseInt(String(d.animationDuration ?? '1200'), 10) || 1200))

  const sectionStyle = styleObjToString({
    background: skin.background,
    paddingTop: layout.paddingTop,
    paddingRight: layout.paddingRight,
    paddingBottom: layout.paddingBottom,
    paddingLeft: layout.paddingLeft,
    minHeight: layout.minHeight,
  })
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''

  const formatStatNumber = (value, format, decimals) => {
    const safeDecimals = Number.isFinite(decimals) ? Math.max(0, Math.min(3, decimals)) : 0
    if (format === 'compact') {
      return new Intl.NumberFormat('ru-RU', {
        notation: 'compact',
        maximumFractionDigits: safeDecimals,
      }).format(value)
    }
    return new Intl.NumberFormat('ru-RU', {
      minimumFractionDigits: safeDecimals,
      maximumFractionDigits: safeDecimals,
    }).format(value)
  }

  const parseStatNumber = (raw) => {
    const cleaned = String(raw ?? '').replace(/[^0-9,.-]/g, '').replace(',', '.')
    const value = parseFloat(cleaned)
    return Number.isFinite(value) ? value : 0
  }

  const header = `
    <div class="max-w-3xl">
      ${d.kicker ? `<div class="text-xs tracking-[0.22em] uppercase ${toneMutedClass} nb-reveal"${mutedStyle ? ` style=\"${mutedStyle}\"` : ''}>${escapeHtml(d.kicker)}</div>` : ''}
      <${tag} class="nb-h1 mt-3 ${toneTitleClass} nb-reveal" style="--nb-font-size:clamp(1.6rem, 2.6vw, 2.4rem);line-height:1.12;letter-spacing:-0.02em${titleStyle ? `;${titleStyle}` : ''}">${escapeHtml(d.title || '')}</${tag}>
      ${d.subtitle ? `<p class=\"nb-h2 mt-4 ${toneMutedClass} nb-reveal\" style=\"--nb-font-size:clamp(0.98rem, 1.2vw, 1.1rem);line-height:1.7${mutedStyle ? `;${mutedStyle}` : ''}\">${escapeHtml(d.subtitle)}</p>` : ''}
    </div>
  `.trim()

  const stats = items.slice(0, 6).map((it, idx) => {
    const item = it || {}
    const valueNum = parseStatNumber(item.value)
    const prefix = String(item.prefix || '')
    const suffix = String(item.suffix || '')
    const format = String(item.format || 'default')
    const decimals = parseInt(String(item.decimals ?? '0'), 10) || 0
    const finalValue = `${prefix}${formatStatNumber(valueNum, format, decimals)}${suffix}`
    const valueHtml = `
      <span data-nb-counter="true" data-count-animate="${animateNumbers ? '1' : '0'}"
        data-count-to="${escapeHtml(String(valueNum))}"
        data-count-prefix="${escapeHtml(prefix)}"
        data-count-suffix="${escapeHtml(suffix)}"
        data-count-format="${escapeHtml(format)}"
        data-count-decimals="${escapeHtml(String(decimals))}"
        data-count-duration="${escapeHtml(String(duration))}"
      >${escapeHtml(finalValue)}</span>
    `.trim()

    return `
      <div class="flex flex-col gap-1 nb-reveal" data-stagger="1" style="--i:${idx}">
        <div class="text-2xl md:text-3xl font-semibold text-night">${valueHtml}</div>
        <div class="text-sm text-slate">${escapeHtml(String(item.label || `Метрика ${idx + 1}`))}</div>
      </div>
    `.trim()
  }).join('')

  const styleTag = `
  <style>
  @media (prefers-reduced-motion: reduce){
    .nb-advantages-magazine-16 .nb-reveal{opacity:1!important;transform:none!important;filter:none!important;animation:none!important;}
  }
  @supports (animation-timeline: view()){
    @keyframes nbRevealUp{to{opacity:1;transform:none;filter:none;}}
    .nb-advantages-magazine-16 .nb-reveal{opacity:0;transform:translateY(10px);filter:blur(4px);animation:nbRevealUp 620ms cubic-bezier(.2,.7,.2,1) forwards;animation-timeline:view();animation-range: entry 12% cover 34%;}
    .nb-advantages-magazine-16 .nb-reveal[data-stagger]{animation-delay:calc(var(--i, 0) * 80ms);}
  }
  </style>
  `.trim()

  return `
<section${anchorAttr} class="nb-advantages-magazine-16" style="${sectionStyle}">
  ${styleTag}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="nb-card bg-white/70 backdrop-blur border border-light-gray shadow-nordic p-6 md:p-10">
      <div class="grid md:grid-cols-2 gap-10 items-center">
        <div>${header}</div>
        <div class="grid grid-cols-2 gap-6">${stats}</div>
      </div>
    </div>
  </div>
</section>`.trim()
})

console.log('✓ Advantages exporters registered (16 blocks)')
