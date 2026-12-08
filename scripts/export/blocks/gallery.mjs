/**
 * Gallery Block Exporters
 * 
 * Variants:
 * - gallery-magazine-01: Grid layout with hover effects
 * - gallery-magazine-02: Masonry columns layout
 * - gallery-magazine-03: Horizontal scroll strip
 * - gallery-magazine-04: Featured + thumbnails layout
 */

import { registerExporter } from '../registry.mjs'
import { escapeHtml, computeTextBlockSkin, normalizeLink } from '../utils.mjs'
import { getLayoutValues } from './hero.mjs'

/* ───────────────────────────────────────────────────────────
   Shared Gallery Utilities
─────────────────────────────────────────────────────────────── */

function gapClass(gap) {
  const g = String(gap || '16')
  if (g === '8') return 'gap-2'
  if (g === '12') return 'gap-3'
  if (g === '24') return 'gap-6'
  return 'gap-4'
}

function gapPx(gap) {
  const g = String(gap || '16')
  if (g === '8') return '0.5rem'
  if (g === '12') return '0.75rem'
  if (g === '24') return '1.5rem'
  return '1rem'
}

function columnsDesktopClass(cols) {
  const c = String(cols || '3')
  if (c === '2') return 'lg:grid-cols-2'
  if (c === '4') return 'lg:grid-cols-4'
  if (c === '5') return 'lg:grid-cols-5'
  return 'lg:grid-cols-3'
}

function getHoverClasses(hover) {
  const h = String(hover || 'zoom')
  if (h === 'none') return { img: '', tile: '' }
  if (h === 'lift') {
    return {
      img: 'transition-transform duration-500 ease-out group-hover:scale-[1.01]',
      tile: 'transition-transform duration-300 ease-out hover:-translate-y-0.5'
    }
  }
  // default: zoom
  return {
    img: 'transition-transform duration-700 ease-out group-hover:scale-[1.06]',
    tile: ''
  }
}

function renderGalleryHeader(d, skin) {
  const kicker = String(d.kicker || '').trim()
  const title = String(d.title || '').trim()
  const subtitle = String(d.subtitle || '').trim()

  const dividerBg = skin.tone === 'light' ? 'rgba(255,255,255,0.6)' : 'rgba(11,18,32,0.2)'

  return `
    <div class="max-w-3xl">
      ${kicker ? `<div class="${skin.toneMutedClass} text-xs tracking-[0.22em] uppercase"${skin.mutedStyleAttr}>${escapeHtml(kicker)}</div>` : ''}
      <h2 class="${skin.toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="--nb-font-size:clamp(1.8rem,2.6vw,2.6rem);letter-spacing:-0.02em${skin.titleStyleStr}">${escapeHtml(title)}</h2>
      ${subtitle ? `<p class="${skin.toneMutedClass} nb-h2 mt-4 leading-relaxed" style="--nb-font-size:clamp(1rem,1.25vw,1.125rem)${skin.mutedStyleStr}">${escapeHtml(subtitle)}</p>` : ''}
      <div class="mt-6">
        <div class="h-px w-24" style="background-color:${dividerBg}"></div>
      </div>
    </div>
  `
}

function renderCaptionOverlay(item, showCaptions) {
  if (!showCaptions) return ''
  const caption = String(item?.caption || '').trim()
  const sub = String(item?.subcaption || '').trim()
  if (!caption && !sub) return ''

  return `
    <div class="absolute inset-0 flex items-end pointer-events-none">
      <div class="w-full p-4">
        <div class="rounded-2xl bg-black/45 backdrop-blur-[2px] border border-white/10 px-4 py-3">
          ${caption ? `<div class="text-white font-semibold leading-snug">${escapeHtml(caption)}</div>` : ''}
          ${sub ? `<div class="mt-1 text-white/80 text-sm leading-snug">${escapeHtml(sub)}</div>` : ''}
        </div>
      </div>
    </div>
  `
}

function renderActionButton(item) {
  if (!item?.showButton) return ''
  
  const link = normalizeLink(item?.link)
  const text = String(item?.linkText || 'Подробнее').trim() || 'Подробнее'
  
  // Если нет ссылки, показываем как span
  if (!link.href) {
    return `
      <span class="absolute left-4 top-4 inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white/90 text-night text-xs font-semibold shadow z-10">
        <span>${escapeHtml(text)}</span>
        <i class="fas fa-arrow-right text-[11px]"></i>
      </span>
    `
  }
  
  const relAttr = link.target === '_blank' ? ' rel="noopener noreferrer"' : ''

  return `
    <a href="${escapeHtml(link.href)}" target="${link.target || '_self'}"${relAttr}
       class="absolute left-4 top-4 inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white/90 text-night text-xs font-semibold shadow hover:bg-white transition z-10">
      <span>${escapeHtml(text)}</span>
      <i class="fas fa-arrow-right text-[11px]"></i>
    </a>
  `
}

function renderNumberBadge(index, showNumbers) {
  if (!showNumbers) return ''
  return `
    <div class="absolute right-4 top-4 z-10">
      <div class="h-9 min-w-9 px-3 rounded-full bg-black/45 backdrop-blur-[2px] border border-white/10 text-white text-xs font-semibold grid place-items-center" style="font-variant-numeric:tabular-nums">
        ${index + 1}
      </div>
    </div>
  `
}

function renderTile(item, index, aspect, options) {
  const { radius, hoverClasses, skin, showCaptions, showNumbers, enableLightbox, groupId, animateOnScroll, animationStyle, staggerDelay, enableParallax } = options
  
  const src = String(item?.image || '').trim()
  const alt = String(item?.alt || '').trim()
  const caption = String(item?.caption || '').trim()
  const subcaption = String(item?.subcaption || '').trim()

  const tileBase = 'group relative overflow-hidden'
  const tileBg = skin.tone === 'light' ? 'bg-white/10 border border-white/10' : 'bg-light-gray border border-light-gray'

  // Lightbox data attributes for JS
  const lightboxAttrs = enableLightbox ? `
    data-nb-lightbox-tile="1"
    data-nb-lightbox-group="${groupId}"
    data-nb-lightbox-index="${index}"
    data-nb-lightbox-src="${escapeHtml(src)}"
    ${caption ? `data-nb-lightbox-caption="${escapeHtml(caption)}"` : ''}
    ${subcaption ? `data-nb-lightbox-subcaption="${escapeHtml(subcaption)}"` : ''}
  ` : ''

  const cursorClass = enableLightbox ? 'cursor-pointer' : ''

  // Анимация атрибуты
  const animAttrs = animateOnScroll ? `
    data-nb-animate="true"
    data-nb-animate-style="${animationStyle}"
    data-nb-animate-delay="${staggerDelay * index}"
  ` : ''

  // Параллакс
  const parallaxAttr = enableParallax ? 'data-nb-parallax="true"' : ''
  const parallaxImgClass = enableParallax ? 'scale-110' : ''

  return `
    <div class="nb-animate-tile" style="${animateOnScroll ? 'opacity:0;transform:translateY(30px)' : ''}" ${animAttrs}>
      <button type="button" class="${tileBase} ${tileBg} ${hoverClasses.tile} ${cursorClass} text-left w-full"
              style="border-radius:${radius}px"
              ${enableLightbox ? `title="Открыть"` : ''}
              ${lightboxAttrs}>
        <div class="${aspect} overflow-hidden" ${parallaxAttr}>
          ${src ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" class="w-full h-full object-cover ${hoverClasses.img} ${parallaxImgClass}" loading="lazy">` : ''}
        </div>
        ${renderNumberBadge(index, showNumbers)}
        ${renderActionButton(item)}
        ${renderCaptionOverlay(item, showCaptions)}
      </button>
    </div>
  `
}

function parseGalleryItems(d) {
  const raw = Array.isArray(d.items) ? d.items : []
  return raw.filter(it => String(it?.image || '').trim())
}

function getGalleryOptions(d, skin) {
  const showCaptions = d.showCaptions !== false
  const rounded = d.imageRounded !== false
  const radius = rounded ? Math.max(0, Math.min(64, parseInt(String(d.imageRadius ?? '24'), 10) || 0)) : 0
  const showNumbers = d.showNumbers !== false
  const hover = String(d.hoverEffect || 'zoom')
  const enableLightbox = d.enableLightbox !== false
  const groupId = 'gallery-' + Math.random().toString(36).slice(2, 8)

  // Анимации
  const animateOnScroll = d.animateOnScroll !== false
  const animationStyle = String(d.animationStyle || 'fade-up')
  const staggerDelay = parseInt(String(d.staggerDelay || '100'), 10)
  const enableParallax = d.enableParallax === true

  return {
    showCaptions,
    radius,
    showNumbers,
    hoverClasses: getHoverClasses(hover),
    enableLightbox,
    groupId,
    skin,
    animateOnScroll,
    animationStyle,
    staggerDelay,
    enableParallax
  }
}

/* ───────────────────────────────────────────────────────────
   gallery-magazine-01: Grid layout
─────────────────────────────────────────────────────────────── */

function renderGalleryMagazine01(block) {
  const d = block.data || {}
  const layout = block.layout || {}
  const { contentWidth, paddingTop, paddingRight, paddingBottom, paddingLeft, minHeight } = getLayoutValues(layout)
  const skin = computeTextBlockSkin(d)
  const items = parseGalleryItems(d)
  const options = getGalleryOptions(d, skin)

  const sectionStyle = `padding:${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px${minHeight ? `;min-height:${minHeight}px` : ''}${skin.background !== 'transparent' ? `;background-color:${skin.background}` : ''}`

  const gridCols = `grid-cols-2 md:grid-cols-3 ${columnsDesktopClass(d.columnsDesktop)}`

  const tilesHtml = items.map((item, idx) => 
    renderTile(item, idx, 'aspect-[4/3]', options)
  ).join('')

  const bodyHtml = items.length === 0
    ? `<div class="${skin.toneMutedClass} text-sm"${skin.mutedStyleAttr}>Добавьте изображения в настройках блока.</div>`
    : `<div class="grid ${gapClass(d.gap)} ${gridCols}">${tilesHtml}</div>`

  return `
<section style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${contentWidth}">
    ${renderGalleryHeader(d, skin)}
    <div class="mt-10">${bodyHtml}</div>
  </div>
</section>`
}

/* ───────────────────────────────────────────────────────────
   gallery-magazine-02: Masonry columns
─────────────────────────────────────────────────────────────── */

function renderGalleryMagazine02(block) {
  const d = block.data || {}
  const layout = block.layout || {}
  const { contentWidth, paddingTop, paddingRight, paddingBottom, paddingLeft, minHeight } = getLayoutValues(layout)
  const skin = computeTextBlockSkin(d)
  const items = parseGalleryItems(d)
  const options = getGalleryOptions(d, skin)

  const sectionStyle = `padding:${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px${minHeight ? `;min-height:${minHeight}px` : ''}${skin.background !== 'transparent' ? `;background-color:${skin.background}` : ''}`

  const gapVal = gapPx(d.gap)

  // Masonry: different aspect ratios for variety
  const tilesHtml = items.map((item, idx) => {
    const aspect = idx % 5 === 0 ? 'aspect-[4/5]' : idx % 3 === 0 ? 'aspect-[16/10]' : 'aspect-[4/3]'
    return `<div class="mb-4 break-inside-avoid">${renderTile(item, idx, aspect, options)}</div>`
  }).join('')

  const bodyHtml = items.length === 0
    ? `<div class="${skin.toneMutedClass} text-sm"${skin.mutedStyleAttr}>Добавьте изображения в настройках блока.</div>`
    : `<div class="columns-2 md:columns-3" style="gap:${gapVal}">${tilesHtml}</div>`

  return `
<section style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${contentWidth}">
    ${renderGalleryHeader(d, skin)}
    <div class="mt-10">${bodyHtml}</div>
  </div>
</section>`
}

/* ───────────────────────────────────────────────────────────
   gallery-magazine-03: Horizontal scroll strip
─────────────────────────────────────────────────────────────── */

function renderGalleryMagazine03(block) {
  const d = block.data || {}
  const layout = block.layout || {}
  const { contentWidth, paddingTop, paddingRight, paddingBottom, paddingLeft, minHeight } = getLayoutValues(layout)
  const skin = computeTextBlockSkin(d)
  const items = parseGalleryItems(d)
  const options = getGalleryOptions(d, skin)

  const sectionStyle = `padding:${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px${minHeight ? `;min-height:${minHeight}px` : ''}${skin.background !== 'transparent' ? `;background-color:${skin.background}` : ''}`

  const tilesHtml = items.map((item, idx) => 
    `<div class="w-[320px] shrink-0 snap-start">${renderTile(item, idx, 'aspect-[16/10]', options)}</div>`
  ).join('')

  const bodyHtml = items.length === 0
    ? `<div class="${skin.toneMutedClass} text-sm"${skin.mutedStyleAttr}>Добавьте изображения в настройках блока.</div>`
    : `<div class="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 -mx-4 px-4">${tilesHtml}</div>`

  return `
<section style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${contentWidth}">
    ${renderGalleryHeader(d, skin)}
    <div class="mt-10">${bodyHtml}</div>
  </div>
</section>`
}

/* ───────────────────────────────────────────────────────────
   gallery-magazine-04: Featured + thumbnails
─────────────────────────────────────────────────────────────── */

function renderGalleryMagazine04(block) {
  const d = block.data || {}
  const layout = block.layout || {}
  const { contentWidth, paddingTop, paddingRight, paddingBottom, paddingLeft, minHeight } = getLayoutValues(layout)
  const skin = computeTextBlockSkin(d)
  const items = parseGalleryItems(d)
  const options = getGalleryOptions(d, skin)

  const sectionStyle = `padding:${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px${minHeight ? `;min-height:${minHeight}px` : ''}${skin.background !== 'transparent' ? `;background-color:${skin.background}` : ''}`

  const featured = items[0]
  const thumbs = items.slice(1)

  let bodyHtml = ''
  if (items.length === 0) {
    bodyHtml = `<div class="${skin.toneMutedClass} text-sm"${skin.mutedStyleAttr}>Добавьте изображения в настройках блока.</div>`
  } else {
    const featuredHtml = featured 
      ? `<div class="md:col-span-7">${renderTile(featured, 0, 'aspect-[16/11]', options)}</div>`
      : ''

    const thumbsHtml = thumbs.map((item, idx) => 
      renderTile(item, idx + 1, 'aspect-[4/3]', options)
    ).join('')

    bodyHtml = `
      <div class="grid ${gapClass(d.gap)} grid-cols-1 md:grid-cols-12">
        ${featuredHtml}
        <div class="md:col-span-5">
          <div class="grid ${gapClass(d.gap)} grid-cols-2">${thumbsHtml}</div>
        </div>
      </div>
    `
  }

  return `
<section style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${contentWidth}">
    ${renderGalleryHeader(d, skin)}
    <div class="mt-10">${bodyHtml}</div>
  </div>
</section>`
}

/* ───────────────────────────────────────────────────────────
   gallery-magazine-05: Industrial (large left + 3 horizontal strips right)
─────────────────────────────────────────────────────────────── */

function renderGalleryMagazine05(block) {
  const d = block.data || {}
  const layout = block.layout || {}
  const { contentWidth, paddingTop, paddingRight, paddingBottom, paddingLeft, minHeight } = getLayoutValues(layout)
  const skin = computeTextBlockSkin(d)
  const items = parseGalleryItems(d)
  const options = getGalleryOptions(d, skin)

  const sectionStyle = `padding:${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px${minHeight ? `;min-height:${minHeight}px` : ''}${skin.background !== 'transparent' ? `;background-color:${skin.background}` : ''}`

  let bodyHtml = ''
  if (items.length === 0) {
    bodyHtml = `<div class="${skin.toneMutedClass} text-sm"${skin.mutedStyleAttr}>Добавьте изображения в настройках блока.</div>`
  } else {
    const mainItem = items[0]
    const sideItems = items.slice(1, 4)

    const mainHtml = mainItem 
      ? `<div class="md:col-span-7">${renderTile(mainItem, 0, 'aspect-[3/4]', options)}</div>`
      : ''

    const sideHtml = sideItems.map((item, idx) => 
      renderTile(item, idx + 1, 'aspect-[16/7]', options)
    ).join('')

    bodyHtml = `
      <div class="grid ${gapClass(d.gap)} grid-cols-1 md:grid-cols-12">
        ${mainHtml}
        <div class="md:col-span-5 flex flex-col ${gapClass(d.gap)}">
          ${sideHtml}
        </div>
      </div>
    `
  }

  return `
<section style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${contentWidth}">
    ${renderGalleryHeader(d, skin)}
    <div class="mt-10">${bodyHtml}</div>
  </div>
</section>`
}

/* ───────────────────────────────────────────────────────────
   gallery-magazine-06: Brick offset grid (7-5 / 5-7 pattern)
─────────────────────────────────────────────────────────────── */

function renderGalleryMagazine06(block) {
  const d = block.data || {}
  const layout = block.layout || {}
  const { contentWidth, paddingTop, paddingRight, paddingBottom, paddingLeft, minHeight } = getLayoutValues(layout)
  const skin = computeTextBlockSkin(d)
  const items = parseGalleryItems(d)
  const options = getGalleryOptions(d, skin)

  const sectionStyle = `padding:${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px${minHeight ? `;min-height:${minHeight}px` : ''}${skin.background !== 'transparent' ? `;background-color:${skin.background}` : ''}`

  let bodyHtml = ''
  if (items.length === 0) {
    bodyHtml = `<div class="${skin.toneMutedClass} text-sm"${skin.mutedStyleAttr}>Добавьте изображения в настройках блока.</div>`
  } else {
    // Build rows with alternating 7-5 / 5-7 pattern
    const rows = []
    let idx = 0
    let rowNum = 0
    
    while (idx < items.length) {
      const isOddRow = rowNum % 2 === 0
      const left = items[idx]
      const right = items[idx + 1]
      
      const leftSpan = isOddRow ? 'md:col-span-7' : 'md:col-span-5'
      const rightSpan = isOddRow ? 'md:col-span-5' : 'md:col-span-7'
      
      let rowHtml = `<div class="grid ${gapClass(d.gap)} grid-cols-1 md:grid-cols-12">`
      
      if (left) {
        rowHtml += `<div class="${leftSpan}">${renderTile(left, idx, 'aspect-[16/10]', options)}</div>`
        idx++
      }
      if (right) {
        rowHtml += `<div class="${rightSpan}">${renderTile(right, idx, 'aspect-[16/10]', options)}</div>`
        idx++
      }
      
      rowHtml += `</div>`
      rows.push(rowHtml)
      rowNum++
    }

    bodyHtml = `<div class="flex flex-col ${gapClass(d.gap)}">${rows.join('')}</div>`
  }

  return `
<section style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${contentWidth}">
    ${renderGalleryHeader(d, skin)}
    <div class="mt-10">${bodyHtml}</div>
  </div>
</section>`
}

/* ───────────────────────────────────────────────────────────
   gallery-magazine-07: Full-width ribbon (12, 6+6, 4+4+4, 8+4 pattern)
─────────────────────────────────────────────────────────────── */

function renderGalleryMagazine07(block) {
  const d = block.data || {}
  const layout = block.layout || {}
  const { contentWidth, paddingTop, paddingRight, paddingBottom, paddingLeft, minHeight } = getLayoutValues(layout)
  const skin = computeTextBlockSkin(d)
  const items = parseGalleryItems(d)
  const options = getGalleryOptions(d, skin)

  const sectionStyle = `padding:${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px${minHeight ? `;min-height:${minHeight}px` : ''}${skin.background !== 'transparent' ? `;background-color:${skin.background}` : ''}`

  // Pattern: [12], [6, 6], [4, 4, 4], [8, 4] - repeats
  const pattern = [
    [12],
    [6, 6],
    [4, 4, 4],
    [8, 4]
  ]
  const aspects = [
    ['aspect-[21/9]'],
    ['aspect-[16/10]', 'aspect-[16/10]'],
    ['aspect-[4/3]', 'aspect-[4/3]', 'aspect-[4/3]'],
    ['aspect-[2/1]', 'aspect-[4/3]']
  ]

  let bodyHtml = ''
  if (items.length === 0) {
    bodyHtml = `<div class="${skin.toneMutedClass} text-sm"${skin.mutedStyleAttr}>Добавьте изображения в настройках блока.</div>`
  } else {
    const rows = []
    let idx = 0
    let patternIdx = 0

    while (idx < items.length) {
      const cols = pattern[patternIdx % pattern.length]
      const aspectsRow = aspects[patternIdx % aspects.length]
      
      let rowHtml = `<div class="grid ${gapClass(d.gap)} grid-cols-12">`
      
      cols.forEach((span, i) => {
        if (idx < items.length) {
          const aspect = aspectsRow[i] || 'aspect-[16/10]'
          rowHtml += `<div class="col-span-12 md:col-span-${span}">${renderTile(items[idx], idx, aspect, options)}</div>`
          idx++
        }
      })
      
      rowHtml += `</div>`
      rows.push(rowHtml)
      patternIdx++
    }

    bodyHtml = `<div class="flex flex-col ${gapClass(d.gap)}">${rows.join('')}</div>`
  }

  return `
<section style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${contentWidth}">
    ${renderGalleryHeader(d, skin)}
    <div class="mt-10">${bodyHtml}</div>
  </div>
</section>`
}

/* ───────────────────────────────────────────────────────────
   Register all Gallery exporters
─────────────────────────────────────────────────────────────── */

registerExporter('gallery-magazine-01', renderGalleryMagazine01)
registerExporter('gallery-magazine-02', renderGalleryMagazine02)
registerExporter('gallery-magazine-03', renderGalleryMagazine03)
registerExporter('gallery-magazine-04', renderGalleryMagazine04)
registerExporter('gallery-magazine-05', renderGalleryMagazine05)
registerExporter('gallery-magazine-06', renderGalleryMagazine06)
registerExporter('gallery-magazine-07', renderGalleryMagazine07)

console.log('✓ Gallery exporters registered (7 blocks)')
