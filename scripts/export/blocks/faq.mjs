/**
 * Экспортёры FAQ блоков (faq-magazine-01..06)
 * 
 * 6 вариантов FAQ блоков с аккордионом
 * Режимы: single (radio-группа), multiple (<details>)
 */

import { registerExporter } from '../registry.mjs'
import { 
  escapeHtml, 
  computeTextBlockSkin
} from '../utils.mjs'

import { getLayoutValues } from './hero.mjs'

// =============================================
// Вспомогательные функции
// =============================================

/**
 * Создаёт DOM-безопасный ID из строки
 */
function domSafeId(input) {
  const s = String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '')
  return s || 'id'
}

/**
 * Рендерит аккордион FAQ
 * @param {Object} options
 * @param {string} options.blockKey - Уникальный ключ блока для radio group
 * @param {Array} options.items - Массив {question, answer}
 * @param {string} options.openMode - 'single' (radio) или 'multiple' (details)
 * @param {boolean} options.openFirst - Открыть первый элемент
 * @param {string} options.tone - 'light' или 'dark'
 * @param {string} options.toneTitleClass
 * @param {string} options.toneMutedClass
 * @param {string} options.titleStyle
 * @param {string} options.mutedStyle
 * @param {string} options.accent
 * @param {string} options.variant - 'dark' или 'light' для карточек
 */
function renderFaqDetailsList({
  blockKey,
  items,
  openMode,
  openFirst,
  tone,
  toneTitleClass,
  toneMutedClass,
  titleStyle,
  mutedStyle,
  accent,
  variant,
}) {
  const list = Array.isArray(items) ? items : []
  const isLight = tone === 'light'
  const cardBase = (() => {
    if (variant === 'dark') return `border:1px solid rgba(255,255,255,0.15);background:rgba(255,255,255,0.10);`
    return `border:1px solid #E2E8F0;background:#fff;`
  })()

  const mode = String(openMode || 'single')
  const groupName = `faq-${domSafeId(blockKey || 'group')}`

  // Single mode: radio-based accordion (only one open at a time)
  if (mode === 'single') {
    const css = `
<style>
  .nb-faq-radio{position:absolute;opacity:0;pointer-events:none;}
  .nb-faq-label{list-style:none;cursor:pointer;padding:16px 20px;display:flex;align-items:flex-start;gap:16px;}
  .nb-faq-panel{display:none;padding:0 20px 16px 39px;white-space:pre-line;}
  .nb-faq-radio:checked + .nb-faq-label + .nb-faq-panel{display:block;}
  .nb-faq-icon{transition:transform 150ms ease;}
  .nb-faq-radio:checked + .nb-faq-label .nb-faq-icon{transform:rotate(180deg);}
</style>
    `.trim()

    const html = list
      .map((it, idx) => {
        const q = escapeHtml(it?.question || '')
        const a = escapeHtml(it?.answer || '')
        const checkedAttr = openFirst && idx === 0 ? ' checked' : ''
        const inputId = `${groupName}-${idx}`
        const iconStyle = isLight ? 'color:#fff;opacity:0.85;' : 'color:#0B1220;opacity:0.55;'
        return `
<div class="rounded-2xl shadow-nordic" style="${cardBase}position:relative;">
  <input class="nb-faq-radio" type="radio" name="${escapeHtml(groupName)}" id="${escapeHtml(inputId)}"${checkedAttr} />
  <label class="nb-faq-label" for="${escapeHtml(inputId)}" role="button" tabindex="0">
    <div style="width:3px;height:18px;border-radius:9999px;background:${escapeHtml(accent)};margin-top:4px;flex-shrink:0;"></div>
    <div style="min-width:0;flex:1;">
      <div class="${toneTitleClass} nb-strong" style="${titleStyle}">${q}</div>
    </div>
    <div class="nb-faq-icon" style="margin-top:2px;${iconStyle}"><i class="fas fa-chevron-down"></i></div>
  </label>
  <div class="nb-faq-panel ${toneMutedClass}" style="${mutedStyle}">${a}</div>
</div>
        `.trim()
      })
      .join('\n')

    return `${css}\n${html}`
  }

  // Multiple mode: native <details> elements
  return list
    .map((it, idx) => {
      const q = escapeHtml(it?.question || '')
      const a = escapeHtml(it?.answer || '')
      const openAttr = openFirst && idx === 0 ? ' open' : ''
      const icon = isLight ? 'color:#fff;opacity:0.85;' : 'color:#0B1220;opacity:0.55;'
      return `
<details${openAttr} class="rounded-2xl shadow-nordic" style="${cardBase}">
  <summary style="list-style:none;cursor:pointer;padding:16px 20px;display:flex;align-items:flex-start;gap:16px;">
    <div style="width:3px;height:18px;border-radius:9999px;background:${escapeHtml(accent)};margin-top:4px;flex-shrink:0;"></div>
    <div style="min-width:0;flex:1;">
      <div class="${toneTitleClass} nb-strong" style="${titleStyle}">${q}</div>
    </div>
    <div style="margin-top:2px;${icon}"><i class="fas fa-chevron-down"></i></div>
  </summary>
  <div class="${toneMutedClass}" style="${mutedStyle};padding:0 20px 16px 39px;white-space:pre-line;">${a}</div>
</details>
      `.trim()
    })
    .join('\n')
}

/**
 * Получает общие параметры FAQ для передачи в renderFaqDetailsList
 */
function getFaqListParams(block, defaultOpenMode = 'single', defaultOpenFirst = true) {
  const d = block?.data || {}
  const { tone, textColor, mutedTextColor } = computeTextBlockSkin(d)
  
  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')
  
  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const openMode = String(d.openMode || defaultOpenMode)
  const openFirst = d.openFirst !== undefined ? !!d.openFirst : defaultOpenFirst
  const items = Array.isArray(d.items) ? d.items : []

  return {
    blockKey: block?.id || block?.__exportKey || block?.anchor || block?.type || 'faq',
    items,
    openMode,
    openFirst,
    tone,
    toneTitleClass,
    toneMutedClass,
    titleStyle,
    mutedStyle,
    accent,
    variant: tone === 'light' ? 'dark' : 'light',
  }
}

// =============================================
// FAQ Magazine 01 - Простой вертикальный список
// =============================================

function renderFaqMagazine01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const params = getFaqListParams(block, 'single', true)
  const listHtml = renderFaqDetailsList(params)

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto max-w-5xl">
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
      <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
      <div class="mt-10" style="display:flex;flex-direction:column;gap:12px;">${listHtml}</div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// FAQ Magazine 02 - С изображением сбоку
// =============================================

function renderFaqMagazine02(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const params = getFaqListParams(block, 'single', true)
  const listHtml = renderFaqDetailsList(params)

  const imgSrc = d.image ? escapeHtml(d.image) : ''
  const imagePosition = String(d.imagePosition || 'right')
  const imageFirst = imagePosition === 'left'

  const imageAspect = (() => {
    const v = String(d.imageAspect || '4/5')
    if (v === '3/2') return 'aspect-[3/2]'
    if (v === '16/9') return 'aspect-video'
    return 'aspect-[4/5]'
  })()
  const rounded = d.imageRounded !== false
  const shadow = d.imageShadow !== false

  const imageHtml = `
    <div>
      <div class="${imageAspect} bg-light-gray overflow-hidden ${rounded ? 'rounded-2xl' : ''} ${shadow ? 'shadow-nordic' : ''}">
        ${imgSrc ? `<img src="${imgSrc}" alt="${escapeHtml(d.title || '')}" class="w-full h-full object-cover" loading="lazy" />` : ''}
      </div>
      ${d.imageCaption ? `<div class="${toneMutedClass} text-xs mt-3" style="${mutedStyle}">${escapeHtml(d.imageCaption)}</div>` : ''}
    </div>
  `.trim()

  const textHtml = `
    <div>
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
      <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
      <div class="mt-8" style="display:flex;flex-direction:column;gap:12px;">${listHtml}</div>
    </div>
  `.trim()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div class="lg:col-span-5 ${imageFirst ? 'order-1' : 'order-2'}">${imageHtml}</div>
      <div class="lg:col-span-7 ${imageFirst ? 'order-2' : 'order-1'}">${textHtml}</div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// FAQ Magazine 03 - Hero-изображение + 2 колонки
// =============================================

function renderFaqMagazine03(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const params = getFaqListParams(block, 'multiple', false)
  const listHtml = renderFaqDetailsList(params)

  const showImage = d.showImage !== false
  const imgSrc = showImage && d.image ? escapeHtml(d.image) : ''
  const imageAspect = (() => {
    const v = String(d.imageAspect || '16/9')
    if (v === '3/2') return 'aspect-[3/2]'
    if (v === '4/5') return 'aspect-[4/5]'
    return 'aspect-video'
  })()

  const columnsDesktop = String(d.columnsDesktop || '2')
  const colsClass = columnsDesktop === '1' ? 'lg:grid-cols-1' : 'lg:grid-cols-2'

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto max-w-6xl">
      ${imgSrc ? `<div class="w-full ${imageAspect} rounded-3xl overflow-hidden bg-light-gray shadow-nordic"><img src="${imgSrc}" alt="${escapeHtml(d.title || '')}" class="w-full h-full object-cover" loading="lazy" /></div>` : ''}
      <div class="${imgSrc ? 'mt-10' : ''}">
        ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
        <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
        ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed max-w-3xl" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
        <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
        <div class="mt-10 grid grid-cols-1 ${colsClass}" style="gap:12px;">${listHtml}</div>
      </div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// FAQ Magazine 04 - С фоновым изображением
// =============================================

function renderFaqMagazine04(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout, { paddingTop: 90, paddingBottom: 90 })
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#7DD3FC').trim() || '#7DD3FC'
  
  // Force dark variant for background image style
  const params = getFaqListParams(block, 'single', true)
  params.variant = 'dark'
  params.accent = accent
  const listHtml = renderFaqDetailsList(params)

  const bgImg = d.backgroundImage ? escapeHtml(d.backgroundImage) : ''
  const overlayStrength = String(d.overlayStrength || 'medium')
  const overlayOpacity = overlayStrength === 'none' ? 0 : overlayStrength === 'soft' ? 0.25 : overlayStrength === 'strong' ? 0.6 : 0.42

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `position:relative;overflow:hidden;padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  ${bgImg ? `<div style="position:absolute;inset:0;background-image:url('${bgImg}');background-size:cover;background-position:center;"></div>` : ''}
  <div style="position:absolute;inset:0;background:#0B1220;opacity:${overlayOpacity};"></div>
  <div style="position:relative;z-index:1;">
    <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
      <div class="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div class="lg:col-span-5">
          ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
          <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
          ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
          <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)};opacity:0.9"></div></div>
        </div>
        <div class="lg:col-span-7" style="display:flex;flex-direction:column;gap:12px;">${listHtml}</div>
      </div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// FAQ Magazine 05 - С боковой карточкой (aside)
// =============================================

function renderFaqMagazine05(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const params = getFaqListParams(block, 'single', true)
  const listHtml = renderFaqDetailsList(params)

  const asideImg = d.asideImage ? escapeHtml(d.asideImage) : ''
  const asidePosition = String(d.asidePosition || 'left')
  const sticky = d.stickyAside !== false
  const leftAside = asidePosition === 'left'

  const asideHtml = `
    <aside style="${sticky ? 'position:sticky;top:24px;' : ''}">
      <div class="rounded-3xl shadow-nordic" style="border:1px solid ${tone === 'light' ? 'rgba(255,255,255,0.15)' : '#E2E8F0'};${tone === 'light' ? 'background:rgba(255,255,255,0.10);' : 'background:#fff;'}overflow:hidden;">
        ${asideImg ? `<div class="aspect-[4/3] bg-light-gray"><img src="${asideImg}" alt="" class="w-full h-full object-cover" loading="lazy" /></div>` : ''}
        <div style="padding:24px;">
          <div class="${toneTitleClass} nb-strong text-lg" style="${titleStyle}">${escapeHtml(d.asideTitle || '')}</div>
          <div class="${toneMutedClass} mt-3 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.asideBody || '')}</div>
          <div class="mt-5"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
        </div>
      </div>
    </aside>
  `.trim()

  const mainHtml = `
    <div>
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
      <div class="mt-10" style="display:flex;flex-direction:column;gap:12px;">${listHtml}</div>
    </div>
  `.trim()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      ${leftAside ? `<div class="lg:col-span-4">${asideHtml}</div>` : ''}
      <div class="lg:col-span-8">${mainHtml}</div>
      ${!leftAside ? `<div class="lg:col-span-4">${asideHtml}</div>` : ''}
    </div>
  </div>
</section>`.trim()
}

// =============================================
// FAQ Magazine 06 - Медиа-галерея сверху
// =============================================

function renderFaqMagazine06(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const params = getFaqListParams(block, 'multiple', true)
  const listHtml = renderFaqDetailsList(params)

  const showMedia = d.showMedia !== false
  const mediaLayout = String(d.mediaLayout || 'strip')
  const rounded = d.mediaRounded !== false
  const m1 = d.media1 ? escapeHtml(d.media1) : ''
  const m2 = d.media2 ? escapeHtml(d.media2) : ''
  const m3 = d.media3 ? escapeHtml(d.media3) : ''

  const wrapCls = rounded ? 'rounded-2xl' : ''

  const mediaHtml = !showMedia
    ? ''
    : (mediaLayout === 'grid'
      ? `
        <div class="grid grid-cols-2 gap-4">
          <div class="aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m1 ? `<img src="${m1}" alt="" class="w-full h-full object-cover" loading="lazy" />` : ''}</div>
          <div class="aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m2 ? `<img src="${m2}" alt="" class="w-full h-full object-cover" loading="lazy" />` : ''}</div>
          <div class="col-span-2 aspect-video bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m3 ? `<img src="${m3}" alt="" class="w-full h-full object-cover" loading="lazy" />` : ''}</div>
        </div>
      `.trim()
      : `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m1 ? `<img src="${m1}" alt="" class="w-full h-full object-cover" loading="lazy" />` : ''}</div>
          <div class="aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m2 ? `<img src="${m2}" alt="" class="w-full h-full object-cover" loading="lazy" />` : ''}</div>
          <div class="aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m3 ? `<img src="${m3}" alt="" class="w-full h-full object-cover" loading="lazy" />` : ''}</div>
        </div>
      `.trim())

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto max-w-6xl">
      ${mediaHtml}
      <div class="${mediaHtml ? 'mt-10' : ''}">
        ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
        <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
        ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed max-w-3xl" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
        <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
        <div class="mt-10" style="display:flex;flex-direction:column;gap:12px;">${listHtml}</div>
        ${d.footnote ? `<div class="${toneMutedClass} text-xs mt-8 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.footnote)}</div>` : ''}
      </div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// Регистрация всех вариантов
// =============================================

registerExporter('faq-magazine-01', renderFaqMagazine01)
registerExporter('faq-magazine-02', renderFaqMagazine02)
registerExporter('faq-magazine-03', renderFaqMagazine03)
registerExporter('faq-magazine-04', renderFaqMagazine04)
registerExporter('faq-magazine-05', renderFaqMagazine05)
registerExporter('faq-magazine-06', renderFaqMagazine06)

console.log('✓ FAQ exporters registered (6 blocks)')
