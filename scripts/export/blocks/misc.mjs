/**
 * Miscellaneous block exporters
 * - heading-magazine (10 variants)
 */

import { registerExporter } from '../registry.mjs'
import { escapeHtml, validateHeadingTag } from '../utils.mjs'
import { getLayoutValues } from './hero.mjs'

// =============================================================================
// heading-magazine (01-10)
// =============================================================================

function renderHeadingMagazine(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}

  const tag = validateHeadingTag(d.titleTag, 'h2')
  const { contentWidth, paddingTop, paddingRight, paddingBottom, paddingLeft } = getLayoutValues(layout)

  const tone = d.tone === 'light' ? 'light' : 'dark'
  const toneClass = tone === 'light' ? 'text-white' : 'text-night'
  const subToneClass = tone === 'light' ? 'text-white/85' : 'text-slate'
  const align = d.align === 'center' ? 'center' : 'left'
  const alignClass = align === 'center' ? 'text-center' : 'text-left'
  const accent = (d.accentColor || '#2C5F2D').trim()
  const variant = String(d.variant || '01').padStart(2, '0')

  const kicker = d.kicker ? `<div class="${toneClass} text-xs tracking-[0.22em] uppercase">${escapeHtml(d.kicker)}</div>` : ''
  const title = `<${tag} class="${toneClass} nb-h1 leading-[1.05]">${escapeHtml(d.title || '')}</${tag}>`
  const subtitle = d.subtitle ? `<div class="${subToneClass} nb-body mt-3 leading-relaxed ${align === 'center' ? 'mx-auto max-w-2xl' : 'max-w-2xl'}">${escapeHtml(d.subtitle)}</div>` : ''
  const divider = d.showDivider
    ? `<div class="${align === 'center' ? 'mt-6 flex justify-center' : 'mt-6'}"><div class="h-px w-24" style="background-color:${tone === 'light' ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.12)'}"></div></div>`
    : ''

  const body = (() => {
    if (variant === '02') {
      return `${kicker}<div class="mt-3">${title}<div class="mt-4 flex justify-center"><div class="h-px w-40" style="background-color:${tone === 'light' ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.10)'}"></div></div>${subtitle}</div>`
    }
    if (variant === '03') {
      const num = escapeHtml(String(d.number || '01').padStart(2, '0'))
      const numStyle = `color:${tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.06)'}`
      const numPos = align === 'center' ? 'left:50%;transform:translateX(-50%);' : 'left:0;'
      return `<div class="relative"><div class="absolute -top-6 text-[72px] sm:text-[96px] font-black tracking-tight select-none" style="${numStyle};${numPos}">${num}</div><div class="relative">${kicker}<div class="mt-2">${title}</div>${subtitle}${divider}</div></div>`
    }
    if (variant === '04') {
      return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end"><div class="lg:col-span-7">${kicker}<div class="mt-2">${title}</div></div><div class="lg:col-span-5">${subtitle}</div></div>`
    }
    if (variant === '05') {
      const badge = escapeHtml(d.badge || 'СЕЙЧАС')
      const badgeStyle = tone === 'light'
        ? 'background-color:rgba(255,255,255,0.14);border-color:rgba(255,255,255,0.25);color:#fff;'
        : ''
      const badgeHtml = `<div class="${align === 'center' ? 'flex justify-center' : ''}"><div class="inline-flex items-center rounded-full border border-light-gray bg-white/70 backdrop-blur px-3 py-1 text-[11px] tracking-[0.18em] uppercase text-night" style="${badgeStyle}">${badge}</div></div>`
      return `${badgeHtml}<div class="mt-4">${title}</div>${subtitle}${divider}`
    }
    if (variant === '06') {
      return `${kicker}<div class="mt-2">${title}</div><div class="${align === 'center' ? 'mt-4 flex justify-center' : 'mt-4'}"><div class="h-1 w-16 rounded-full" style="background-color:${escapeHtml(accent)}"></div></div>${subtitle}`
    }
    if (variant === '07') {
      const qStyle = `color:${escapeHtml(accent)};opacity:${tone === 'light' ? '0.9' : '0.8'}`
      const q = `<div class="${align === 'center' ? 'flex justify-center' : ''}"><div class="text-5xl leading-none select-none" style="${qStyle}">"</div></div>`
      return `<div class="relative">${q}<div class="mt-2">${kicker}${title}${subtitle}${divider}</div></div>`
    }
    if (variant === '08') {
      const barStyle = `background-color:${escapeHtml(accent)};height:56px;opacity:${tone === 'light' ? '0.9' : '0.85'}`
      return `<div class="${align === 'center' ? 'mx-auto max-w-3xl' : 'max-w-3xl'}"><div class="flex items-start gap-4"><div class="w-1 rounded-full" style="${barStyle}"></div><div class="flex-1">${kicker}<div class="mt-2">${title}</div>${subtitle}</div></div></div>`
    }
    if (variant === '09') {
      const pillStyle = tone === 'light'
        ? 'background-color:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.25);'
        : 'background-color:rgba(44,95,45,0.10);border:1px solid rgba(44,95,45,0.22);'
      const pill = `<div class="${align === 'center' ? 'flex justify-center' : ''}"><div class="inline-flex items-center rounded-full px-3 py-1 text-xs ${toneClass} nb-strong" style="${pillStyle}">${escapeHtml(d.kicker || 'РАЗДЕЛ')}</div></div>`
      return `${pill}<div class="mt-4">${title}</div>${subtitle}${divider}`
    }
    if (variant === '10') {
      return `<div class="${align === 'center' ? 'mx-auto max-w-3xl' : 'max-w-3xl'}">${title}${subtitle}</div>`
    }
    // Default: variant 01
    return `${kicker}<div class="mt-2">${title}</div>${subtitle}${divider}`
  })()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;`
  
  return `
<section${anchorAttr} class="bg-white" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="${alignClass}">${body}</div>
  </div>
</section>`.trim()
}

// =============================================================================
// Register exporters
// =============================================================================

registerExporter('heading-magazine', renderHeadingMagazine)

console.log('✓ Misc exporters registered (1 block)')
