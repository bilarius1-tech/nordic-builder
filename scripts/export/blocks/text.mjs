/**
 * Экспортёры Text блоков
 * 
 * 12 вариантов:
 * - text-magazine-01..06 (простые текстовые блоки)
 * - text-rich-01..03 (rich text с рубриками, авторами и т.д.)
 * - text-accent-01..03 (акцентные блоки)
 */

import { registerExporter } from '../registry.mjs'
import { 
  escapeHtml, 
  computeTextBlockSkin,
  ensureRichTextHtml
} from '../utils.mjs'

import { getLayoutValues, iconHtml } from './hero.mjs'

// =============================================
// Text Magazine 01 - Простой текстовый блок
// =============================================

function renderTextMagazine01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const maxWidth = (() => {
    switch (String(d.maxWidth || 'narrow')) {
      case 'wide': return '1140px'
      case 'normal': return '860px'
      case 'narrow':
      default: return '720px'
    }
  })()

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const showRule = d.showRule !== false
  const dropCap = d.dropCap !== false

  const dropCapStyle = dropCap
    ? (tone === 'light' 
      ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-black first-letter:text-white' 
      : 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-black first-letter:text-night')
    : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <article class="mx-auto" style="max-width:${escapeHtml(maxWidth)}">
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.lead ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.lead)}</div>` : ''}
      ${showRule ? `<div class="mt-6"><div class="h-px w-28" style="background-color:${escapeHtml(accent)}"></div></div>` : ''}
      <div class="${toneMutedClass} nb-body mt-6 leading-relaxed ${dropCapStyle}" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.body || '')}</div>
    </article>
  </div>
</section>`.trim()
}

// =============================================
// Text Magazine 02 - С изображением сбоку
// =============================================

function renderTextMagazine02(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const variant = String(d.layoutVariant || 'imageRight')
  const imageFirst = variant === 'imageLeft'
  const stacked = variant === 'stacked'

  const aspect = String(d.imageAspect || '4/5')
  const aspectStyle = aspect === '16/9'
    ? 'aspect-ratio:16/9;'
    : aspect === '3/2'
      ? 'aspect-ratio:3/2;'
      : 'aspect-ratio:4/5;'

  const roundedClass = d.imageRounded === false ? '' : 'rounded-2xl'
  const shadowClass = d.imageShadow === false ? '' : 'shadow-nordic'
  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const showDivider = d.showDivider !== false

  const img = d.image
    ? `<img src="${escapeHtml(d.image)}" alt="${escapeHtml(d.title || '')}" style="width:100%;height:100%;object-fit:cover;${aspectStyle}" loading="lazy" />`
    : `<div style="width:100%;height:100%;${aspectStyle}" class="bg-light-gray"></div>`

  const imageHtml = `
    <div>
      <div class="bg-light-gray overflow-hidden ${roundedClass} ${shadowClass}">${img}</div>
      ${(d.caption || d.credit) ? `<div class="mt-3 text-xs ${toneMutedClass}" style="${mutedStyle}">${d.caption ? escapeHtml(d.caption) : ''}${d.caption && d.credit ? '<span class="mx-2 opacity-50">•</span>' : ''}${d.credit ? escapeHtml(d.credit) : ''}</div>` : ''}
    </div>
  `.trim()

  const textHtml = `
    <div>
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.lead ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.lead)}</div>` : ''}
      ${showDivider ? `<div class="mt-5"><div class="h-px w-20" style="background-color:${escapeHtml(accent)}"></div></div>` : ''}
      <div class="${toneMutedClass} nb-body mt-6 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.body || '')}</div>
    </div>
  `.trim()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  if (stacked) {
    return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="max-w-5xl mx-auto">
      ${imageHtml}
      <div class="mt-8">${textHtml}</div>
    </div>
  </div>
</section>`.trim()
  }

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div class="lg:col-span-5 ${imageFirst ? 'order-1' : 'order-2'}">${imageHtml}</div>
      <div class="lg:col-span-7 ${imageFirst ? 'order-2' : 'order-1'}">${textHtml}</div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// Text Magazine 03 - С цитатой сбоку
// =============================================

function renderTextMagazine03(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const columns = String(d.columns || '2')
  const colCount = columns === '3' ? 3 : columns === '1' ? 1 : 2
  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const showRule = d.showRule !== false
  const showPullQuote = d.showPullQuote !== false

  const quoteCard = showPullQuote
    ? `
      <div class="hidden md:block md:col-span-4">
        <div class="sticky top-6 rounded-2xl border border-light-gray p-6 shadow-nordic" style="${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:#fff;'}">
          <div class="text-4xl leading-none" style="color:${escapeHtml(accent)};opacity:${tone === 'light' ? '0.9' : '0.85'}">"</div>
          <div class="${toneTitleClass} text-xl leading-snug mt-2" style="${titleStyle};white-space:pre-line">${escapeHtml(d.pullQuote || '')}</div>
          ${d.pullQuoteAuthor ? `<div class="${toneMutedClass} text-sm mt-4" style="${mutedStyle}">${escapeHtml(d.pullQuoteAuthor)}</div>` : ''}
        </div>
      </div>
    `.trim()
    : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto max-w-5xl">
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.lead ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed max-w-3xl" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.lead)}</div>` : ''}
      ${showRule ? `<div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>` : ''}

      <div class="mt-8 grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
        <div class="md:col-span-8">
          <div class="${toneMutedClass} nb-body leading-relaxed" style="${mutedStyle};white-space:pre-line;column-count:${colCount};column-gap:2.5rem;">${escapeHtml(d.body || '')}</div>
        </div>
        ${quoteCard}
      </div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// Text Magazine 04 - С фактами и callout
// =============================================

function renderTextMagazine04(block) {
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
  const showFacts = d.showFacts !== false
  const showCallout = d.showCallout !== false
  const facts = Array.isArray(d.facts) ? d.facts : []

  const factsHtml = showFacts
    ? `
      <aside class="lg:col-span-4">
        <div class="rounded-2xl border border-light-gray p-6 shadow-nordic" style="${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:#fff;'}">
          <div class="${toneTitleClass} text-sm tracking-[0.18em] uppercase" style="${titleStyle}">Факты</div>
          <div class="mt-5" style="display:flex;flex-direction:column;gap:1.25rem;">
            ${facts.map((f) => {
              const label = escapeHtml(f?.label || '')
              const value = escapeHtml(f?.value || '')
              const text = escapeHtml(f?.text || '')
              return `
                <div style="border-top:${tone === 'light' ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(148,163,184,0.35)'};padding-top:1rem;">
                  <div class="${toneMutedClass} text-xs uppercase tracking-[0.18em]" style="${mutedStyle}">${label}</div>
                  <div class="${toneTitleClass} text-2xl mt-1" style="${titleStyle}">${value}</div>
                  ${text ? `<div class="${toneMutedClass} text-sm mt-2" style="${mutedStyle}">${text}</div>` : ''}
                </div>
              `.trim()
            }).join('')}
          </div>
        </div>
      </aside>
    `.trim()
    : ''

  const calloutHtml = showCallout
    ? `
      <div class="mt-10 rounded-2xl border border-light-gray p-6" style="${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:#F8FAFC;'}">
        <div class="${toneTitleClass} nb-strong" style="${titleStyle}">${escapeHtml(d.calloutTitle || '')}</div>
        <div class="${toneMutedClass} mt-2 text-sm leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.calloutText || '')}</div>
      </div>
    `.trim()
    : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto max-w-6xl">
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.intro ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed max-w-3xl" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.intro)}</div>` : ''}
      <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>

      <div class="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div class="${showFacts ? 'lg:col-span-8' : 'lg:col-span-12'}">
          <div class="${toneMutedClass} nb-body leading-relaxed" style="${mutedStyle};white-space:pre-line;column-count:3;column-gap:2.5rem;">${escapeHtml(d.body || '')}</div>
          ${calloutHtml}
        </div>
        ${factsHtml}
      </div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// Text Magazine 05 - Q&A формат
// =============================================

function renderTextMagazine05(block) {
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
  const showAvatar = d.showAvatar !== false
  const showNumbering = d.showNumbering !== false
  const qa = Array.isArray(d.qa) ? d.qa : []

  const avatarHtml = showAvatar
    ? `
      <aside class="md:col-span-4">
        <div class="rounded-2xl border border-light-gray p-6 shadow-nordic" style="${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:#fff;'}">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 rounded-full overflow-hidden bg-light-gray" style="flex-shrink:0;">
              ${d.avatar ? `<img src="${escapeHtml(d.avatar)}" alt="${escapeHtml(d.personName || '')}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />` : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:rgba(100,116,139,0.8);">👤</div>`}
            </div>
            <div style="min-width:0;">
              <div class="${toneTitleClass} nb-strong" style="${titleStyle};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(d.personName || '')}</div>
              <div class="${toneMutedClass} text-sm mt-1" style="${mutedStyle};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(d.personRole || '')}</div>
            </div>
          </div>
        </div>
      </aside>
    `.trim()
    : ''

  const qaHtml = qa.map((it, idx) => {
    const q = escapeHtml(it?.question || '')
    const a = escapeHtml(it?.answer || '')
    return `
      <div class="rounded-2xl border border-light-gray p-6" style="${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:rgba(248,250,252,0.8);'}">
        <div style="display:flex;align-items:flex-start;gap:1rem;">
          ${showNumbering ? `<div style="width:36px;height:36px;border-radius:9999px;display:flex;align-items:center;justify-content:center;font-weight:600;border:1px solid ${tone === 'light' ? 'rgba(255,255,255,0.22)' : 'rgba(44,95,45,0.18)'};background:${tone === 'light' ? 'rgba(255,255,255,0.16)' : 'rgba(44,95,45,0.10)'};color:${tone === 'light' ? '#fff' : '#0B1220'};flex-shrink:0;">${idx + 1}</div>` : ''}
          <div style="min-width:0;">
            <div class="${toneTitleClass} text-lg nb-strong" style="${titleStyle}">${q}</div>
            <div class="${toneMutedClass} mt-3 leading-relaxed" style="${mutedStyle};white-space:pre-line">${a}</div>
          </div>
        </div>
      </div>
    `.trim()
  }).join('\n')

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto max-w-5xl">
      <div class="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div class="${showAvatar ? 'md:col-span-8' : 'md:col-span-12'}">
          ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
          <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
          ${d.intro ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.intro)}</div>` : ''}
          <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
        </div>
        ${avatarHtml}
      </div>

      <div class="mt-10" style="display:flex;flex-direction:column;gap:1.75rem;">
        ${qaHtml}
      </div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// Text Magazine 06 - С заметками сбоку
// =============================================

function renderTextMagazine06(block) {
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
  const notes = Array.isArray(d.notes) ? d.notes : []
  const asidePosition = String(d.asidePosition || 'right')
  const sticky = d.stickyAside !== false
  const noteStyle = String(d.noteStyle || 'border')

  const noteCardBase = (() => {
    if (noteStyle === 'fill') return `${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:#F8FAFC;'}border:1px solid #E2E8F0;border-radius:16px;padding:20px;`
    if (noteStyle === 'minimal') return 'padding:8px;'
    return `${tone === 'light' ? 'background-color:rgba(255,255,255,0.10);border-color:rgba(255,255,255,0.18);' : 'background-color:#fff;'}border:1px solid #E2E8F0;border-radius:16px;padding:20px;box-shadow:0 12px 30px rgba(2,6,23,0.06);`
  })()

  const noteHtml = notes.map((n) => {
    const icon = n?.icon || {}
    const iconClass = `${escapeHtml(icon.style || 'fas')} ${escapeHtml(icon.icon || 'fa-leaf')}`
    const iconColor = escapeHtml(icon.color || accent)
    return `
      <div style="${noteCardBase}">
        <div style="display:flex;align-items:flex-start;gap:12px;">
          <div style="margin-top:2px;font-size:18px;"><i class="${iconClass}" style="color:${iconColor}"></i></div>
          <div style="min-width:0;">
            <div class="${toneTitleClass} text-sm nb-strong" style="${titleStyle}">${escapeHtml(n?.title || '')}</div>
            <div class="${toneMutedClass} text-sm mt-2 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(n?.text || '')}</div>
          </div>
        </div>
      </div>
    `.trim()
  }).join('\n')

  const Aside = `
    <aside style="${sticky ? 'position:sticky;top:24px;' : ''}">
      <div style="display:flex;flex-direction:column;gap:16px;">${noteHtml}</div>
    </aside>
  `.trim()

  const Main = `
    <div>
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      <div class="mt-6"><div class="h-px w-24" style="background-color:${escapeHtml(accent)}"></div></div>
      <div class="${toneMutedClass} nb-body mt-8 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.body || '')}</div>
    </div>
  `.trim()

  const leftAside = asidePosition === 'left'
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      ${leftAside ? `<div class="lg:col-span-4">${Aside}</div>` : ''}
      <div class="lg:col-span-8">${Main}</div>
      ${!leftAside ? `<div class="lg:col-span-4">${Aside}</div>` : ''}
    </div>
  </div>
</section>`.trim()
}

// =============================================
// Text Rich 01 - Журнальная статья
// =============================================

function renderTextRich01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const maxWidth = (() => {
    switch (String(d.maxWidth || 'wide')) {
      case 'narrow': return '720px'
      case 'normal': return '860px'
      case 'wide':
      default: return '1140px'
    }
  })()

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const dropCap = d.dropCap !== false
  const dropCapStyle = dropCap
    ? (tone === 'light'
      ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-black first-letter:text-white'
      : 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-black first-letter:text-night')
    : ''

  const rubrics = Array.isArray(d.rubrics) ? d.rubrics : []
  const rubricsHtml = d.showRubricsNav !== false && rubrics.length > 0
    ? `<div class="flex gap-6">
        ${rubrics.map((r, idx) => {
          const label = String(r?.label || '').trim() || `Рубрика ${idx + 1}`
          const href = String(r?.href || '#')
          const color = idx === 0 ? `color:${escapeHtml(accent)};` : ''
          const cls = idx === 0 ? 'text-night' : toneMutedClass
          return `<a href="${escapeHtml(href)}" class="text-xs tracking-[0.22em] uppercase whitespace-nowrap ${cls}" style="${color}">${escapeHtml(label)}</a>`
        }).join('')}
      </div>`
    : ''

  const coverSrc = String(d.coverImage || '').trim()
  const coverHtml = coverSrc
    ? `<div class="bg-light-gray overflow-hidden nb-media shadow-nordic">
        <img src="${escapeHtml(coverSrc)}" alt="${escapeHtml(d.title || '')}" class="w-full h-auto object-cover" loading="lazy" />
      </div>
      ${d.coverCaption ? `<div class="${toneMutedClass} text-xs mt-3" style="${mutedStyle}">${escapeHtml(d.coverCaption)}</div>` : ''}`
    : ''

  const inlineSrc = String(d.inlineImage || '').trim()
  const inlineHtml = (d.showInlineImage !== false && inlineSrc)
    ? `<div class="mt-8">
        <div class="bg-light-gray overflow-hidden nb-media shadow-nordic">
          <img src="${escapeHtml(inlineSrc)}" alt="" class="w-full h-auto object-cover" loading="lazy" />
        </div>
        ${d.inlineCaption ? `<div class="${toneMutedClass} text-xs mt-3" style="${mutedStyle}">${escapeHtml(d.inlineCaption)}</div>` : ''}
      </div>`
    : ''

  const pullQuoteHtml = (d.showPullQuote !== false && d.pullQuote)
    ? `<div class="mt-8 nb-surface border border-light-gray bg-white/70 p-6 shadow-nordic">
        <div class="${toneTitleClass} nb-h2 text-lg leading-relaxed" style="${titleStyle};white-space:pre-line">${escapeHtml(d.pullQuote)}</div>
        ${d.pullQuoteAuthor ? `<div class="${toneMutedClass} text-xs mt-3" style="${mutedStyle}">${escapeHtml(d.pullQuoteAuthor)}</div>` : ''}
      </div>`
    : ''

  const author = d.author || null
  const authorHtml = (d.showAuthor !== false && author)
    ? `<div class="mt-10 nb-surface border border-light-gray bg-white/70 p-6 shadow-nordic">
        <div class="flex gap-5 items-start">
          ${author?.avatar ? `<img src="${escapeHtml(author.avatar)}" alt="${escapeHtml(author?.name || '')}" class="w-14 h-14 rounded-full object-cover" loading="lazy" />` : `<div class="w-14 h-14 rounded-full bg-light-gray"></div>`}
          <div class="min-w-0">
            ${author?.name ? `<div class="${toneTitleClass} nb-strong" style="${titleStyle}">${escapeHtml(author.name)}</div>` : ''}
            ${author?.role ? `<div class="${toneMutedClass} text-xs mt-1" style="${mutedStyle}">${escapeHtml(author.role)}</div>` : ''}
            ${author?.bio ? `<div class="${toneMutedClass} nb-body mt-3 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(author.bio)}</div>` : ''}
          </div>
        </div>
      </div>`
    : ''

  const bodyHtml = ensureRichTextHtml(d.body || '')

  const desktopColumnCount = (() => {
    const n = parseInt(String(d.columnsDesktop || '2'), 10)
    return Number.isFinite(n) ? Math.min(3, Math.max(1, n)) : 2
  })()
  const mobileColumnCount = (() => {
    const n = parseInt(String(d.columnsMobile || '1'), 10)
    return Number.isFinite(n) ? Math.min(2, Math.max(1, n)) : 1
  })()

  const columnsStyleTag = `
<style>
  .nb-body-rich-01 .nb-columns { column-count:${desktopColumnCount}; column-gap:2.75rem; }
  @media (max-width: 640px) { .nb-body-rich-01 .nb-columns { column-count:${mobileColumnCount}; } }
</style>
  `.trim()

  const metaHtml = d.showMeta !== false
    ? `<div class="mt-6 flex items-center justify-between gap-4">
        <div class="${toneMutedClass} text-xs" style="${mutedStyle}">${escapeHtml(d.metaLeft || '')}</div>
        <div class="${toneMutedClass} text-xs" style="${mutedStyle}">${escapeHtml(d.metaRight || '')}</div>
      </div>`
    : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} class="nb-body-rich-01" style="${sectionStyle}">
  ${columnsStyleTag}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <article class="mx-auto" style="max-width:${escapeHtml(maxWidth)}">
      ${rubricsHtml}
      ${d.kicker ? `<div class="${toneMutedClass} mt-6 text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="${titleStyle}">${escapeHtml(d.title || '')}</h2>
      ${d.lead ? `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle};white-space:pre-line">${escapeHtml(d.lead)}</div>` : ''}
      ${metaHtml}
      ${coverHtml ? `<div class="mt-10">${coverHtml}</div>` : ''}
      <div class="${toneMutedClass} nb-body mt-8 leading-relaxed ${dropCapStyle} nb-richtext nb-columns" style="${mutedStyle}">${bodyHtml}</div>
      ${pullQuoteHtml}
      ${inlineHtml}
      ${authorHtml}
    </article>
  </div>
</section>`.trim()
}

// =============================================
// Text Rich 02 - С меню рубрик и карточками
// =============================================

function renderTextRich02(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const surfaceClass = tone === 'light'
    ? 'border-white/15 bg-white/5'
    : 'border-black/10 bg-white/50'

  const maxWidth = (() => {
    switch (String(d.maxWidth || 'wide')) {
      case 'narrow': return '720px'
      case 'normal': return '860px'
      case 'wide':
      default: return '1140px'
    }
  })()

  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const useCustomTextColors = !!d?.useCustomTextColors
  const accentColor = useCustomTextColors ? String(d?.accentColor || '').trim() : ''
  const accentStyle = accentColor ? `color:${escapeHtml(accentColor)};` : ''
  const iconFallbackColor = accentColor || '#2C5F2D'

  const title = String(d.title || '')
  const introHtml = ensureRichTextHtml(d.intro || '')
  const bodyHtml = ensureRichTextHtml(d.body || '')

  const showRubricMenu = d.showRubricMenu !== false
  const stickyMenu = d.stickyMenu !== false
  const menuTitle = String(d.menuTitle || 'Рубрики')
  const menuItems = Array.isArray(d.menuItems) ? d.menuItems : []

  const showCards = d.showCards !== false
  const cards = Array.isArray(d.cards) ? d.cards : []

  const showFooterAuthor = d.showFooterAuthor !== false
  const authorName = String(d.authorName || '')
  const authorNoteHtml = ensureRichTextHtml(d.authorNote || '')
  const authorAvatar = String(d.authorAvatar || '').trim()

  const bodyColumns = (() => {
    const n = parseInt(String(d.columnsDesktop || '2'), 10)
    if (!Number.isFinite(n) || n <= 1) return 'column-count:1;'
    return `column-count:${Math.min(Math.max(n, 1), 3)};`
  })()
  const bodyColumnStyle = `${bodyColumns}column-gap:2.25rem;column-rule:${tone === 'light' ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0,0,0,0.08)'};`

  const cardsHtml = (showCards && cards.length > 0)
    ? `<div class="mt-8 grid gap-4 sm:grid-cols-3">
        ${cards.map((card) => {
          const rawIcon = card?.icon
          const iconValue = typeof rawIcon === 'string'
            ? { icon: rawIcon, style: 'fas', color: iconFallbackColor }
            : rawIcon
          const cTitle = escapeHtml(String(card?.title || ''))
          const cText = escapeHtml(String(card?.text || '')).replace(/\n/g, '<br/>')
          return `<div class="nb-surface rounded-[var(--nb-radius-card)] border ${surfaceClass} backdrop-blur px-4 py-4">
              <div class="flex items-start gap-3">
                ${iconValue ? `<div class="h-9 w-9 rounded-lg border ${surfaceClass} flex items-center justify-center">${iconHtml(iconValue, iconFallbackColor)}</div>` : ''}
                <div class="min-w-0">
                  <div class="${toneTitleClass} nb-h1 text-sm" style="${titleStyle}">${cTitle}</div>
                  <div class="${toneMutedClass} nb-body text-sm mt-1" style="${mutedStyle};white-space:normal">${cText}</div>
                </div>
              </div>
            </div>`
        }).join('')}
      </div>`
    : ''

  const menuHtml = (showRubricMenu && menuItems.length > 0)
    ? `<aside class="hidden lg:block lg:col-span-3 ${stickyMenu ? 'lg:sticky lg:top-24 self-start' : ''}">
        <div class="nb-surface rounded-[var(--nb-radius-card)] border ${surfaceClass} backdrop-blur px-4 py-4">
          <div class="${toneMutedClass} nb-h1 text-xs tracking-[0.18em] uppercase" style="${mutedStyle}">${escapeHtml(menuTitle)}</div>
          <nav class="mt-3">
            <ul class="space-y-2">
              ${menuItems.map((item) => {
                const label = String(item?.label || '').trim()
                if (!label) return ''
                const href = String(item?.href || '#').trim() || '#'
                return `<li><a href="${escapeHtml(href)}" class="${toneTitleClass} nb-body text-sm hover:underline" style="${accentStyle}">${escapeHtml(label)}</a></li>`
              }).join('')}
            </ul>
          </nav>
        </div>
      </aside>`
    : ''

  const authorHtml = showFooterAuthor
    ? `<footer class="mt-12 nb-surface rounded-[var(--nb-radius-card)] border ${surfaceClass} backdrop-blur px-5 py-5">
        <div class="flex items-center gap-4">
          ${authorAvatar ? `<img src="${escapeHtml(authorAvatar)}" alt="" class="nb-media h-12 w-12 rounded-full object-cover border border-black/10" loading="lazy" />` : ''}
          <div class="min-w-0">
            ${authorName ? `<div class="${toneTitleClass} nb-h1 text-sm" style="${titleStyle}">${escapeHtml(authorName)}</div>` : ''}
            ${authorNoteHtml ? `<div class="${toneMutedClass} nb-body nb-richtext text-sm mt-1" style="${mutedStyle}">${authorNoteHtml}</div>` : ''}
          </div>
        </div>
      </footer>`
    : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto" style="max-width:${escapeHtml(maxWidth)}">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        ${menuHtml}

        <div class="${showRubricMenu && menuItems.length > 0 ? 'lg:col-span-9' : 'lg:col-span-12'}">
          <header>
            <h2 class="${toneTitleClass} nb-h1 text-3xl sm:text-4xl leading-tight" style="${titleStyle}">${escapeHtml(title).replace(/\n/g, '<br/>')}</h2>
            ${introHtml ? `<div class="${toneMutedClass} nb-body nb-richtext mt-3 text-base sm:text-lg" style="${mutedStyle}">${introHtml}</div>` : ''}
          </header>

          ${cardsHtml}

          ${bodyHtml ? `<div class="mt-10"><div class="${toneTitleClass} nb-body nb-richtext text-[15px] leading-7" style="${mutedStyle};${bodyColumnStyle}">${bodyHtml}</div></div>` : ''}

          ${authorHtml}
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// Text Rich 03 - С фото-коллажем
// =============================================

function renderTextRich03(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'

  const surfaceClass = tone === 'light'
    ? 'border-white/15 bg-white/5'
    : 'border-black/10 bg-white/40'

  const maxWidth = (() => {
    switch (String(d.maxWidth || 'wide')) {
      case 'narrow': return '720px'
      case 'normal': return '860px'
      case 'wide':
      default: return '1140px'
    }
  })()

  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const useCustomTextColors = !!d?.useCustomTextColors
  const accentColor = useCustomTextColors ? String(d?.accentColor || '').trim() : ''
  const accentStyle = accentColor ? `color:${escapeHtml(accentColor)};` : ''

  const kicker = String(d.kicker || '')
  const title = String(d.title || '')
  const subtitleHtml = ensureRichTextHtml(d.subtitle || '')

  const showRubricsRow = d.showRubricsRow !== false
  const rubrics = Array.isArray(d.rubrics) ? d.rubrics : []

  const showPhotoCollage = d.showPhotoCollage !== false
  const photo1 = String(d.photo1 || '').trim()
  const photo2 = String(d.photo2 || '').trim()
  const photo3 = String(d.photo3 || '').trim()

  const leadNoteTitle = String(d.leadNoteTitle || '')
  const leadNoteTextHtml = ensureRichTextHtml(d.leadNoteText || '')
  const bodyHtml = ensureRichTextHtml(d.body || '')

  const showAside = d.showAside !== false
  const asideTitle = String(d.asideTitle || '')
  const asideTextHtml = ensureRichTextHtml(d.asideText || '')

  const showFooterAuthor = d.showFooterAuthor !== false
  const authorName = String(d.authorName || '')
  const authorNoteHtml = ensureRichTextHtml(d.authorNote || '')
  const authorAvatar = String(d.authorAvatar || '').trim()

  const isCentered = String(d.layout || 'magazine') === 'centered'
  const columnsDesktop = parseInt(String(d.columnsDesktop || '3'), 10)
  const columnsMobile = parseInt(String(d.columnsMobile || '1'), 10)
  const desktopColumnCount = Number.isFinite(columnsDesktop) ? Math.min(3, Math.max(1, columnsDesktop)) : 3
  const mobileColumnCount = Number.isFinite(columnsMobile) ? Math.min(2, Math.max(1, columnsMobile)) : 1

  const bodyColumnRule = desktopColumnCount > 1
    ? `column-rule:${tone === 'light' ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0,0,0,0.08)'};`
    : ''

  const columnsStyleTag = `
<style>
  .nb-body-rich-03 .nb-columns { column-count:${desktopColumnCount}; column-gap:2.25rem; }
  @media (max-width: 640px) { .nb-body-rich-03 .nb-columns { column-count:${mobileColumnCount}; } }
</style>
  `.trim()

  const borderClass = tone === 'light' ? 'border-white/15' : 'border-black/10'

  const rubricsHtml = (showRubricsRow && rubrics.length > 0)
    ? `<div class="mt-6 flex flex-wrap gap-2">
        ${rubrics.map((r) => {
          const label = String(r?.label || '').trim()
          if (!label) return ''
          const href = String(r?.href || '#').trim() || '#'
          return `<a href="${escapeHtml(href)}" class="nb-body text-sm px-3 py-1 rounded-full border ${surfaceClass} backdrop-blur hover:bg-white/10" style="${accentStyle}">${escapeHtml(label)}</a>`
        }).join('')}
      </div>`
    : ''

  const photosHtml = showPhotoCollage
    ? `<div class="mt-10 grid grid-cols-12 gap-3">
        <div class="col-span-12 sm:col-span-7">
          ${photo1 ? `<img src="${escapeHtml(photo1)}" alt="" class="nb-media w-full h-[260px] sm:h-[360px] object-cover rounded-[var(--nb-radius-media)] border ${borderClass}" loading="lazy" />` : ''}
        </div>
        <div class="col-span-12 sm:col-span-5 grid grid-cols-2 gap-3">
          ${photo2 ? `<img src="${escapeHtml(photo2)}" alt="" class="nb-media w-full h-[128px] sm:h-[174px] object-cover rounded-[var(--nb-radius-media)] border ${borderClass}" loading="lazy" />` : ''}
          ${photo3 ? `<img src="${escapeHtml(photo3)}" alt="" class="nb-media w-full h-[128px] sm:h-[174px] object-cover rounded-[var(--nb-radius-media)] border ${borderClass}" loading="lazy" />` : ''}
        </div>
      </div>`
    : ''

  const asideHtml = (!isCentered && showAside)
    ? `<aside class="hidden lg:block lg:col-span-4">
        <div class="nb-surface rounded-[var(--nb-radius-card)] border ${surfaceClass} backdrop-blur px-5 py-5 lg:sticky lg:top-24">
          ${asideTitle ? `<div class="${toneMutedClass} nb-h1 text-sm" style="${mutedStyle}">${escapeHtml(asideTitle)}</div>` : ''}
          ${asideTextHtml ? `<div class="${toneTitleClass} nb-body nb-richtext mt-2 text-sm leading-6" style="${mutedStyle}">${asideTextHtml}</div>` : ''}
        </div>
      </aside>`
    : ''

  const authorHtml = showFooterAuthor
    ? `<footer class="mt-12 nb-surface rounded-[var(--nb-radius-card)] border ${surfaceClass} backdrop-blur px-5 py-5">
        <div class="flex items-center gap-4">
          ${authorAvatar ? `<img src="${escapeHtml(authorAvatar)}" alt="" class="nb-media h-12 w-12 rounded-full object-cover border ${borderClass}" loading="lazy" />` : ''}
          <div class="min-w-0">
            ${authorName ? `<div class="${toneTitleClass} nb-h1 text-sm" style="${titleStyle}">${escapeHtml(authorName)}</div>` : ''}
            ${authorNoteHtml ? `<div class="${toneMutedClass} nb-body nb-richtext text-sm mt-1" style="${mutedStyle}">${authorNoteHtml}</div>` : ''}
          </div>
        </div>
      </footer>`
    : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} class="nb-body-rich-03" style="${sectionStyle}">
  ${columnsStyleTag}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto" style="max-width:${escapeHtml(maxWidth)}">
      <header class="max-w-4xl">
        ${kicker ? `<div class="${toneMutedClass} nb-h2 text-xs sm:text-sm tracking-[0.18em] uppercase" style="${mutedStyle}">${escapeHtml(kicker)}</div>` : ''}
        <h2 class="${toneTitleClass} nb-h1 text-3xl sm:text-5xl leading-[1.05] mt-3" style="${titleStyle}">${escapeHtml(title).replace(/\n/g, '<br/>')}</h2>
        ${subtitleHtml ? `<div class="${toneMutedClass} nb-body nb-richtext mt-4 text-base sm:text-lg" style="${mutedStyle}">${subtitleHtml}</div>` : ''}
        ${rubricsHtml}
      </header>

      ${photosHtml}

      <div class="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div class="${isCentered ? 'lg:col-span-12' : 'lg:col-span-8'}">
          <div class="nb-surface rounded-[var(--nb-radius-card)] border ${surfaceClass} backdrop-blur px-5 py-5">
            ${leadNoteTitle ? `<div class="${toneMutedClass} nb-h1 text-sm" style="${mutedStyle}">${escapeHtml(leadNoteTitle)}</div>` : ''}
            ${leadNoteTextHtml ? `<div class="${toneTitleClass} nb-body nb-richtext mt-2 text-sm leading-6" style="${mutedStyle}">${leadNoteTextHtml}</div>` : ''}
          </div>

          ${bodyHtml ? `<div class="mt-8"><div class="${toneTitleClass} nb-body nb-richtext nb-columns text-[15px] leading-7" style="${mutedStyle};${bodyColumnRule}">${bodyHtml}</div></div>` : ''}

          ${authorHtml}
        </div>

        ${asideHtml}
      </div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// Text Accent 01 - Акцентный с карточками
// =============================================

function renderTextAccent01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout, { paddingTop: 96, paddingBottom: 96, paddingRight: 24, paddingLeft: 24 })
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const titleTag = escapeHtml(String(d.titleTag || 'h2'))
  const mobileTextSize = escapeHtml(String(d.mobileTextSize || '30px'))

  const enableReveal = d.enableReveal !== false
  const revealStagger = d.revealStagger !== false

  const items = Array.isArray(d.items) ? d.items : []
  const cardsHtml = items.map((it, idx) => {
    const label = escapeHtml(String(it?.label || String(idx + 1).padStart(2, '0')))
    const text = escapeHtml(String(it?.text || ''))
    const staggerAttr = enableReveal && revealStagger ? ' data-stagger="1"' : ''
    const revealClass = enableReveal ? 'nb-reveal' : ''
    return `
      <div class="${revealClass}"${staggerAttr} style="--i:${idx};padding:14px 14px;border-radius:14px;border:1px solid ${tone === 'light' ? 'rgba(255,255,255,0.16)' : '#E2E8F0'};background:${tone === 'light' ? 'rgba(255,255,255,0.08)' : '#fff'};">
        <div style="display:flex;gap:12px;align-items:baseline;">
          <div class="${toneMutedClass}" style="${mutedStyle}width:36px;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;opacity:0.9;">${label}</div>
          <div class="${toneTitleClass}" style="${titleStyle}font-weight:600;font-size:clamp(18px, 1.7vw, 22px);line-height:1.08;">${text}</div>
        </div>
      </div>
    `.trim()
  }).join('\n')

  const revealCss = enableReveal
    ? `
<style>
  @media (prefers-reduced-motion: reduce){
    .nb-reveal{opacity:1!important;transform:none!important;filter:none!important;animation:none!important;}
  }
  @supports (animation-timeline: view()){
    @keyframes nbRevealUp{to{opacity:1;transform:none;filter:none;}}
    .nb-reveal{opacity:0;transform:translateY(12px);filter:blur(5px);animation:nbRevealUp 650ms cubic-bezier(.2,.7,.2,1) forwards;animation-timeline:view();animation-range: entry 12% cover 32%;}
    .nb-reveal[data-stagger]{animation-delay:calc(var(--i, 0) * 80ms);}
  }
  @media (max-width: 640px){
    .nb-body-accent-01 .nb-h1{font-size:${mobileTextSize} !important;}
  }
</style>
    `.trim()
    : `
<style>
  @media (max-width: 640px){
    .nb-body-accent-01 .nb-h1{font-size:${mobileTextSize} !important;}
  }
</style>
    `.trim()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  const revealClass = enableReveal ? 'nb-reveal' : ''
  const staggerAttr = enableReveal && revealStagger ? ' data-stagger="1"' : ''

  return `
<section${anchorAttr} class="nb-body-accent-01" style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="relative mx-auto max-w-6xl">
      <div aria-hidden style="position:absolute;top:-40px;right:-40px;width:340px;height:340px;border-radius:9999px;background:radial-gradient(closest-side, ${escapeHtml(accent)}33, transparent 70%);"></div>

      <div class="grid grid-cols-1 lg:grid-cols-12" style="gap:26px;position:relative;">
        <div class="lg:col-span-7">
          ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase ${revealClass}" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
          <${titleTag} class="${toneTitleClass} nb-h1 mt-4 leading-[1.02] ${revealClass}" style="${titleStyle}font-size:clamp(40px, 4.6vw, 72px);letter-spacing:-0.02em;">${escapeHtml(String(d.title || ''))}</${titleTag}>
          ${d.lead ? `<div class="${toneMutedClass} mt-6 leading-relaxed ${revealClass}" style="${mutedStyle}max-width:680px;font-size:clamp(14px, 1.35vw, 18px);white-space:pre-line">${escapeHtml(d.lead)}</div>` : ''}
          <div class="mt-10 ${revealClass}" style="display:flex;align-items:center;gap:14px;">
            <div class="h-px" style="width:120px;background-color:${escapeHtml(accent)};opacity:0.95;"></div>
            <div class="h-px" style="flex:1;background-color:${tone === 'light' ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.12)'};"></div>
          </div>
        </div>

        <div class="lg:col-span-5">
          <div class="${revealClass}"${staggerAttr} style="border-radius:18px;border:1px solid ${tone === 'light' ? 'rgba(255,255,255,0.18)' : 'rgba(148,163,184,0.35)'};background:${tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.92)'};box-shadow:${tone === 'light' ? '0 20px 80px rgba(0,0,0,0.20)' : '0 22px 70px rgba(2,6,23,0.10)'};overflow:hidden;">
            <div style="padding:18px;">
              <div aria-hidden style="height:6;border-radius:999px;background:linear-gradient(90deg, ${escapeHtml(accent)}, ${escapeHtml(accent)}55);"></div>
              <div class="mt-5" style="display:flex;flex-direction:column;gap:14px;">${cardsHtml}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// Text Accent 02 - Акцентный bento-стиль
// =============================================

function renderTextAccent02(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout, { paddingTop: 96, paddingBottom: 96, paddingRight: 24, paddingLeft: 24 })
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const titleTag = escapeHtml(String(d.titleTag || 'h2'))
  const mobileTextSize = escapeHtml(String(d.mobileTextSize || '28px'))

  const enableReveal = d.enableReveal !== false
  const revealStagger = d.revealStagger !== false
  const revealClass = enableReveal ? 'nb-reveal' : ''
  const staggerAttr = enableReveal && revealStagger ? ' data-stagger="1"' : ''

  const borderColor = tone === 'light' ? 'rgba(255,255,255,0.18)' : 'rgba(148,163,184,0.40)'

  const revealCss = enableReveal
    ? `
<style>
  @media (prefers-reduced-motion: reduce){
    .nb-reveal{opacity:1!important;transform:none!important;filter:none!important;animation:none!important;}
  }
  @supports (animation-timeline: view()){
    @keyframes nbRevealUp{to{opacity:1;transform:none;filter:none;}}
    .nb-reveal{opacity:0;transform:translateY(14px);filter:blur(6px);animation:nbRevealUp 720ms cubic-bezier(.2,.7,.2,1) forwards;animation-timeline:view();animation-range: entry 10% cover 35%;}
    .nb-reveal[data-stagger]{animation-delay:calc(var(--i, 0) * 90ms);}
  }
  @media (max-width: 640px){
    .nb-body-accent-02 .nb-big{font-size:${mobileTextSize} !important;}
  }
</style>
    `.trim()
    : `
<style>
  @media (max-width: 640px){
    .nb-body-accent-02 .nb-big{font-size:${mobileTextSize} !important;}
  }
</style>
    `.trim()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} class="nb-body-accent-02" style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto max-w-6xl">
      ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase ${revealClass}" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
      <${titleTag} class="${toneTitleClass} nb-h1 mt-3 leading-[1.05] ${revealClass}" style="${titleStyle}">${escapeHtml(String(d.title || ''))}</${titleTag}>

      <div class="mt-8 grid grid-cols-1 lg:grid-cols-12" style="gap:18px;">
        <div class="lg:col-span-8 ${revealClass}"${staggerAttr} style="--i:0;">
          <div style="border-radius:22px;border:1px solid ${borderColor};background:${tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.92)'};box-shadow:${tone === 'light' ? '0 18px 70px rgba(0,0,0,0.22)' : '0 24px 80px rgba(2,6,23,0.10)'};padding:22px;">
            <div aria-hidden style="width:56px;height:56px;border-radius:9999px;background:radial-gradient(closest-side, ${escapeHtml(accent)}55, transparent 70%);margin-bottom:12px;"></div>
            <div class="${toneTitleClass} nb-big" style="${titleStyle}font-size:clamp(34px, 3.6vw, 56px);letter-spacing:-0.02em;font-weight:650;line-height:1.04;white-space:pre-line">${escapeHtml(String(d.primary || ''))}</div>
          </div>
        </div>

        <div class="lg:col-span-4 lg:self-end ${revealClass}"${staggerAttr} style="--i:1;">
          <div style="border-radius:20px;border:1px solid ${borderColor};background:${tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(2,6,23,0.03)'};padding:18px;">
            <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px;">
              <div class="h-px" style="width:26px;background-color:${escapeHtml(accent)};opacity:0.95;"></div>
              <div class="h-px" style="flex:1;background-color:${borderColor};opacity:0.9;"></div>
            </div>
            <div class="${toneTitleClass} nb-big" style="${titleStyle}font-size:clamp(20px, 2.0vw, 30px);font-weight:600;line-height:1.06;white-space:pre-line">${escapeHtml(String(d.secondary || ''))}</div>
          </div>
        </div>

        ${d.note ? `<div class="lg:col-span-12 ${revealClass}"${staggerAttr} style="--i:2;margin-top:6px;"><div class="${toneMutedClass}" style="${mutedStyle}max-width:840px;white-space:pre-line">${escapeHtml(d.note)}</div></div>` : ''}
      </div>

      <div class="mt-10" style="display:flex;align-items:center;gap:14px;">
        <div class="h-px" style="width:120px;background-color:${escapeHtml(accent)};opacity:0.95;"></div>
        <div class="h-px" style="flex:1;background-color:${borderColor};opacity:0.9;"></div>
      </div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// Text Accent 03 - С marquee и чипами
// =============================================

function renderTextAccent03(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout, { paddingTop: 96, paddingBottom: 96, paddingRight: 24, paddingLeft: 24 })
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const titleTag = escapeHtml(String(d.titleTag || 'h2'))
  const mobileTextSize = escapeHtml(String(d.mobileTextSize || '32px'))
  const mobileBackdrop = String(d.mobileBackdrop || 'fade')
  const mobileBackdropClass = mobileBackdrop === 'hide'
    ? 'nb-mob-backdrop-hide'
    : (mobileBackdrop === 'show' ? 'nb-mob-backdrop-show' : 'nb-mob-backdrop-fade')

  const enableReveal = d.enableReveal !== false
  const revealStagger = d.revealStagger !== false
  const revealClass = enableReveal ? 'nb-reveal' : ''
  const staggerAttr = enableReveal && revealStagger ? ' data-stagger="1"' : ''

  const marquee = d.marquee !== false
  const marqueeText = escapeHtml(String(d.marqueeText || '').trim())

  const borderColor = tone === 'light' ? 'rgba(255,255,255,0.18)' : 'rgba(148,163,184,0.40)'

  const chips = Array.isArray(d.chips) ? d.chips : []
  const chipsHtml = chips.map((c, idx) => {
    const text = escapeHtml(String(c?.text || ''))
    return `<div class="${revealClass}"${staggerAttr} style="--i:${idx + 2};border-radius:9999px;border:1px solid ${borderColor};background:${tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.90)'};padding:9px 12px;">
      <div class="${toneTitleClass}" style="${titleStyle}font-size:13px;letter-spacing:0.02em;opacity:0.98;">${text}</div>
    </div>`.trim()
  }).join('\n')

  const revealCss = `
<style>
  @media (prefers-reduced-motion: reduce){
    .nb-reveal{opacity:1!important;transform:none!important;filter:none!important;animation:none!important;}
    .nb-marquee{animation:none!important;}
  }
  @supports (animation-timeline: view()){
    @keyframes nbRevealUp{to{opacity:1;transform:none;filter:none;}}
    .nb-reveal{opacity:0;transform:translateY(12px);filter:blur(5px);animation:nbRevealUp 680ms cubic-bezier(.2,.7,.2,1) forwards;animation-timeline:view();animation-range: entry 12% cover 34%;}
    .nb-reveal[data-stagger]{animation-delay:calc(var(--i, 0) * 80ms);}
  }
  @keyframes nbMarquee{from{transform:translateX(0);}to{transform:translateX(-50%);}}
  .nb-marquee{animation:nbMarquee 18s linear infinite;will-change:transform;}
  @media (max-width: 640px){
    .nb-body-accent-03 .nb-main{font-size:${mobileTextSize} !important;}
    .nb-body-accent-03.nb-mob-backdrop-hide .nb-backdrop{display:none !important;}
    .nb-body-accent-03.nb-mob-backdrop-fade .nb-backdrop{opacity:0.35 !important; top:-28px !important; font-size:clamp(56px, 13vw, 110px) !important;}
  }
</style>
  `.trim()

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  const backdropWord = escapeHtml(String(d.backdropWord || ''))

  return `
<section${anchorAttr} class="nb-body-accent-03 ${mobileBackdropClass}" style="${sectionStyle}">
  ${revealCss}
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="relative mx-auto max-w-6xl" style="position:relative;">
      <div aria-hidden style="position:absolute;inset:0;background:${tone === 'light' ? 'radial-gradient(900px 420px at 70% 20%, rgba(255,255,255,0.16), transparent 60%)' : 'radial-gradient(900px 420px at 70% 20%, rgba(2,6,23,0.10), transparent 60%)'};"></div>

      <div aria-hidden class="nb-backdrop" style="position:absolute;top:-56px;left:0;right:0;font-size:clamp(64px, 9.5vw, 140px);line-height:1;letter-spacing:0.06em;text-transform:uppercase;font-weight:800;color:transparent;-webkit-text-stroke:1px ${tone === 'light' ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.12)'};opacity:0.85;user-select:none;white-space:nowrap;overflow:hidden;">${backdropWord}</div>

      <div style="position:relative;">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:18px;">
          <div>
            ${d.kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase ${revealClass}" style="${mutedStyle}">${escapeHtml(d.kicker)}</div>` : ''}
            <${titleTag} class="${toneTitleClass} nb-h1 mt-3 leading-[1.05] ${revealClass}" style="${titleStyle}">${escapeHtml(String(d.title || ''))}</${titleTag}>
          </div>
          <div aria-hidden class="hidden md:block ${revealClass}"${staggerAttr} style="--i:1;width:220px;height:1px;background-color:${escapeHtml(accent)};opacity:0.95;margin-top:20px;"></div>
        </div>

        <div class="mt-10 grid grid-cols-1 lg:grid-cols-12" style="gap:22px;">
          <div class="lg:col-span-8 ${revealClass}"${staggerAttr} style="--i:0;">
            <div class="${toneTitleClass} nb-main" style="${titleStyle}font-size:clamp(40px, 4.2vw, 68px);letter-spacing:-0.02em;font-weight:650;line-height:1.02;white-space:pre-line">${escapeHtml(String(d.main || ''))}</div>
          </div>
          <div class="lg:col-span-4 ${revealClass}"${staggerAttr} style="--i:1;">
            <div style="border-radius:18px;border:1px solid ${borderColor};background:${tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(2,6,23,0.03)'};padding:18px;">
              <div class="${toneMutedClass}" style="${mutedStyle}font-size:clamp(14px, 1.1vw, 16px);line-height:1.6;white-space:pre-line">${escapeHtml(String(d.sub || ''))}</div>
            </div>
          </div>
        </div>

        ${chipsHtml ? `<div class="mt-10" style="display:flex;flex-wrap:wrap;gap:10px;">${chipsHtml}</div>` : ''}

        ${marquee && marqueeText ? `
          <div class="mt-12 overflow-hidden" style="border-top:1px solid ${borderColor};padding-top:14px;opacity:${tone === 'light' ? '0.85' : '0.75'};">
            <div style="white-space:nowrap;display:flex;">
              <div class="nb-marquee" style="display:inline-flex;gap:18px;">
                <div class="${toneMutedClass}" style="${mutedStyle}font-size:12px;letter-spacing:0.22em;text-transform:uppercase;">${marqueeText}</div>
                <div class="${toneMutedClass}" style="${mutedStyle}font-size:12px;letter-spacing:0.22em;text-transform:uppercase;">${marqueeText}</div>
              </div>
            </div>
          </div>
        `.trim() : ''}
      </div>
    </div>
  </div>
</section>`.trim()
}

// =============================================
// Регистрация всех вариантов
// =============================================

registerExporter('text-magazine-01', renderTextMagazine01)
registerExporter('text-magazine-02', renderTextMagazine02)
registerExporter('text-magazine-03', renderTextMagazine03)
registerExporter('text-magazine-04', renderTextMagazine04)
registerExporter('text-magazine-05', renderTextMagazine05)
registerExporter('text-magazine-06', renderTextMagazine06)
registerExporter('text-rich-01', renderTextRich01)
registerExporter('text-rich-02', renderTextRich02)
registerExporter('text-rich-03', renderTextRich03)
registerExporter('text-accent-01', renderTextAccent01)
registerExporter('text-accent-02', renderTextAccent02)
registerExporter('text-accent-03', renderTextAccent03)

console.log('✓ Text exporters registered (12 blocks)')
