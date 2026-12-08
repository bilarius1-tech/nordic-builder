/**
 * Экспортёры Steps блоков (steps-magazine-01..06)
 * 
 * 6 вариантов пошаговых блоков
 */

import { registerExporter } from '../registry.mjs'
import { 
  escapeHtml, 
  styleObjToString, 
  normalizeLink,
  computeTextBlockSkin
} from '../utils.mjs'

import { getLayoutValues } from './hero.mjs'

// =============================================
// Общая функция рендеринга Steps
// =============================================

function renderStepsMagazine(block, forcedVariant) {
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
  const variant = String(forcedVariant || d.layoutStyle || '01')
  const items = Array.isArray(d.items) ? d.items : []
  const showNumbers = d.showNumbers !== false
  const enableReveal = d.enableReveal !== false
  const revealStagger = d.revealStagger !== false

  const cardBase = (() => {
    if (tone === 'light') return 'border:1px solid rgba(255,255,255,0.15);background:rgba(255,255,255,0.10);'
    return 'border:1px solid #E2E8F0;background:#fff;'
  })()

  const revealCss = enableReveal
    ? `
<style>
  .nb-steps-img{transition:transform 300ms ease;will-change:transform;}
  .nb-steps-imgWrap:hover .nb-steps-img{transform:scale(1.05);}

  @media (prefers-reduced-motion: reduce){
    .nb-reveal{opacity:1!important;transform:none!important;animation:none!important;}
  }

  @supports (animation-timeline: view()){
    @keyframes nbReveal{to{opacity:1;transform:none;}}
    .nb-reveal{opacity:0;transform:translateY(12px);animation:nbReveal 600ms ease forwards;animation-timeline:view();animation-range: entry 12% cover 30%;}
    .nb-reveal[data-stagger]{animation-delay:calc(var(--i, 0) * 90ms);}
  }
</style>
    `.trim()
    : `
<style>
  .nb-steps-img{transition:transform 300ms ease;will-change:transform;}
  .nb-steps-imgWrap:hover .nb-steps-img{transform:scale(1.05);}
</style>
    `.trim()

  const revealClass = enableReveal ? 'nb-reveal' : ''
  const staggerAttr = enableReveal && revealStagger ? ' data-stagger="1"' : ''

  const headerHtml = `
    <div class="mx-auto max-w-6xl ${revealClass}">
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.subtitle ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed max-w-3xl" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.subtitle)}</div>` : ''}
      <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
    </div>
  `.trim()

  const renderIcon = (icon) => {
    const style = escapeHtml(icon?.style || 'fas')
    const name = escapeHtml(icon?.icon || 'fa-check')
    const color = escapeHtml(icon?.color || accent)
    return `<i class="${style} ${name}" style="color:${color}"></i>`
  }

  const renderItemCard = (it, idx) => {
    const item = it || {}
    const label = escapeHtml(item.label || '')
    const title = escapeHtml(item.title || '')
    const text = escapeHtml(item.text || '')
    const img = item.image ? escapeHtml(item.image) : ''
    const l = normalizeLink(item.link)

    const num = showNumbers ? `<div style="width:36px;height:36px;border-radius:9999px;display:flex;align-items:center;justify-content:center;font-weight:600;border:1px solid ${tone === 'light' ? 'rgba(255,255,255,0.22)' : 'rgba(44,95,45,0.18)'};background:${tone === 'light' ? 'rgba(255,255,255,0.16)' : 'rgba(44,95,45,0.10)'};color:${tone === 'light' ? '#fff' : '#0B1220'};flex-shrink:0;">${idx + 1}</div>` : ''

    const iconHtml = item.icon ? `<div style="width:36px;height:36px;border-radius:9999px;display:flex;align-items:center;justify-content:center;${tone === 'light' ? 'background:rgba(255,255,255,0.14);' : 'background:rgba(2,6,23,0.04);'}border:1px solid ${tone === 'light' ? 'rgba(255,255,255,0.18)' : 'rgba(148,163,184,0.35)'};flex-shrink:0;">${renderIcon(item.icon)}</div>` : ''

    const mediaHtml = img
      ? `
        <div class="nb-steps-imgWrap rounded-2xl overflow-hidden bg-light-gray shadow-nordic" style="aspect-ratio:4/3;">
          <img class="nb-steps-img" src="${img}" alt="${title}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />
        </div>
      `.trim()
      : ''

    const content = `
      <div class="rounded-2xl shadow-nordic" style="${cardBase}padding:20px;">
        ${mediaHtml ? `<div>${mediaHtml}</div>` : ''}
        <div style="display:flex;align-items:flex-start;gap:12px;${mediaHtml ? 'margin-top:14px;' : ''}">
          ${iconHtml || num}
          <div style="min-width:0;flex:1;">
            ${label ? `<div class="${toneMutedClass} text-xs uppercase tracking-[0.18em]" style="${mutedStyle}">${label}</div>` : ''}
            <div class="${toneTitleClass} text-lg nb-strong mt-2" style="${titleStyle}">${title}</div>
            ${text ? `<div class="${toneMutedClass} text-sm mt-3 leading-relaxed" style="${mutedStyle};white-space:pre-line">${text}</div>` : ''}
            ${l.href ? `<div class="mt-4"><a href="${escapeHtml(l.href)}" target="${escapeHtml(l.target || '_self')}"${l.target === '_blank' ? ' rel="noopener noreferrer"' : ''} class="text-sm font-semibold" style="color:${escapeHtml(accent)}">Подробнее →</a></div>` : ''}
          </div>
        </div>
      </div>
    `.trim()

    const wrapAttrs = enableReveal
      ? ` class="${revealClass}"${staggerAttr} style="--i:${idx};"`
      : ''

    return `<div${wrapAttrs}>${content}</div>`
  }

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  // Variant 02: Hero image + timeline
  if (variant === '02') {
    const hero = d.heroImage ? escapeHtml(d.heroImage) : ''
    const heroHtml = hero
      ? `<div class="nb-steps-imgWrap rounded-3xl overflow-hidden bg-light-gray shadow-nordic" style="aspect-ratio:4/5;"><img class="nb-steps-img" src="${hero}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" /></div>`
      : ''
    const timeline = items.map((it, idx) => renderItemCard(it, idx)).join('\n')
    return `
<section${anchorAttr} style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div class="lg:col-span-4">
        ${headerHtml}
        ${heroHtml ? `<div class="mt-8">${heroHtml}</div>` : ''}
      </div>
      <div class="lg:col-span-8" style="display:flex;flex-direction:column;gap:14px;">${timeline}</div>
    </div>
  </div>
</section>
    `.trim()
  }

  // Variant 03: Alternating rows
  if (variant === '03') {
    const rows = items.map((it, idx) => {
      const item = it || {}
      const img = item.image ? escapeHtml(item.image) : ''
      const reverse = idx % 2 === 1

      const media = img
        ? `<div class="nb-steps-imgWrap rounded-3xl overflow-hidden bg-light-gray shadow-nordic" style="aspect-ratio:4/3;"><img class="nb-steps-img" src="${img}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" /></div>`
        : `<div class="rounded-3xl bg-light-gray" style="aspect-ratio:4/3;"></div>`

      const text = renderItemCard({ ...item, image: '' }, idx)
      const rowClass = `grid grid-cols-1 lg:grid-cols-12 gap-10 items-start${enableReveal ? ` ${revealClass}` : ''}`
      const rowAttrs = enableReveal ? `${staggerAttr} style="--i:${idx};"` : ''
      return `
        <div class="${rowClass}"${rowAttrs}>
          <div class="lg:col-span-6 ${reverse ? 'order-2' : 'order-1'}">${media}</div>
          <div class="lg:col-span-6 ${reverse ? 'order-1' : 'order-2'}">${text}</div>
        </div>
      `.trim()
    }).join('\n')

    return `
<section${anchorAttr} style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${headerHtml}
    <div class="mt-10" style="display:flex;flex-direction:column;gap:24px;">${rows}</div>
  </div>
</section>
    `.trim()
  }

  // Variant 04: Vertical timeline
  if (variant === '04') {
    const list = items.map((it, idx) => {
      const item = it || {}
      const wrapAttrs = enableReveal ? ` class="${revealClass}"${staggerAttr} style="--i:${idx};"` : ''
      const node = `
        <div style="display:flex;gap:16px;align-items:flex-start;">
          <div style="display:flex;flex-direction:column;align-items:center;gap:10px;flex-shrink:0;">
            <div style="width:12px;height:12px;border-radius:9999px;background:${escapeHtml(accent)};"></div>
            <div style="width:2px;flex:1;background:${tone === 'light' ? 'rgba(255,255,255,0.18)' : 'rgba(148,163,184,0.35)'}"></div>
          </div>
          <div style="flex:1;min-width:0;">${renderItemCard(item, idx)}</div>
        </div>
      `.trim()
      return `<div${wrapAttrs}>${node}</div>`
    }).join('\n')

    return `
<section${anchorAttr} style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${headerHtml}
    <div class="mt-10" style="display:flex;flex-direction:column;gap:18px;">${list}</div>
  </div>
</section>
    `.trim()
  }

  // Variant 05: Side hero image
  if (variant === '05') {
    const hero = d.heroImage ? escapeHtml(d.heroImage) : ''
    const imagePos = String(d.heroImagePosition || 'right')
    const imageFirst = imagePos === 'left'
    const heroHtml = hero
      ? `<div class="nb-steps-imgWrap rounded-3xl overflow-hidden bg-light-gray shadow-nordic" style="aspect-ratio:4/5;"><img class="nb-steps-img" src="${hero}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" /></div>`
      : ''
    const list = items.map((it, idx) => renderItemCard(it, idx)).join('\n')
    return `
<section${anchorAttr} style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div class="lg:col-span-6 ${imageFirst ? 'order-1' : 'order-2'}">${heroHtml}</div>
      <div class="lg:col-span-6 ${imageFirst ? 'order-2' : 'order-1'}">
        ${headerHtml}
        <div class="mt-10" style="display:flex;flex-direction:column;gap:14px;">${list}</div>
      </div>
    </div>
  </div>
</section>
    `.trim()
  }

  // Variant 06: Media gallery + grid
  if (variant === '06') {
    const showTopMedia = d.showTopMedia !== false
    const mediaLayout = String(d.mediaLayout || 'strip')
    const rounded = d.mediaRounded !== false
    const m1 = d.media1 ? escapeHtml(d.media1) : ''
    const m2 = d.media2 ? escapeHtml(d.media2) : ''
    const m3 = d.media3 ? escapeHtml(d.media3) : ''
    const wrapCls = rounded ? 'rounded-2xl' : ''

    const topMedia = !showTopMedia
      ? ''
      : (mediaLayout === 'grid'
        ? `
          <div class="grid grid-cols-2 gap-4">
            <div class="nb-steps-imgWrap aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m1 ? `<img class="nb-steps-img" src="${m1}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : ''}</div>
            <div class="nb-steps-imgWrap aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m2 ? `<img class="nb-steps-img" src="${m2}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : ''}</div>
            <div class="nb-steps-imgWrap col-span-2 aspect-video bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m3 ? `<img class="nb-steps-img" src="${m3}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : ''}</div>
          </div>
        `.trim()
        : `
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="nb-steps-imgWrap aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m1 ? `<img class="nb-steps-img" src="${m1}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : ''}</div>
            <div class="nb-steps-imgWrap aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m2 ? `<img class="nb-steps-img" src="${m2}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : ''}</div>
            <div class="nb-steps-imgWrap aspect-[4/3] bg-light-gray overflow-hidden shadow-nordic ${wrapCls}">${m3 ? `<img class="nb-steps-img" src="${m3}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : ''}</div>
          </div>
        `.trim())

    const cards = items.map((it, idx) => renderItemCard(it, idx)).join('\n')

    return `
<section${anchorAttr} style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto max-w-6xl">
      ${topMedia}
      <div class="${topMedia ? 'mt-10' : ''}">${headerHtml}</div>
      <div class="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" style="gap:14px;">${cards}</div>
    </div>
  </div>
</section>
    `.trim()
  }

  // Variant 01 (default): Grid cards
  const cards = items.map((it, idx) => renderItemCard(it, idx)).join('\n')
  return `
<section${anchorAttr} style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${headerHtml}
    <div class="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" style="gap:14px;">${cards}</div>
  </div>
</section>`.trim()
}

// =============================================
// Регистрация всех вариантов
// =============================================

registerExporter('steps-magazine-01', (block) => renderStepsMagazine(block, '01'))
registerExporter('steps-magazine-02', (block) => renderStepsMagazine(block, '02'))
registerExporter('steps-magazine-03', (block) => renderStepsMagazine(block, '03'))
registerExporter('steps-magazine-04', (block) => renderStepsMagazine(block, '04'))
registerExporter('steps-magazine-05', (block) => renderStepsMagazine(block, '05'))
registerExporter('steps-magazine-06', (block) => renderStepsMagazine(block, '06'))

console.log('✓ Steps exporters registered (6 blocks)')
