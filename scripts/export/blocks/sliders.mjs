/**
 * Экспортёры для blocks категории Sliders
 * 
 * Блоки:
 * - slider-editorial-01
 * - slider-deck-01
 * - slider-coverflow-01
 * - slider-scroll-01
 * - slider-filmstrip-01
 * - slider-splitreveal-01
 * - slider-kenburns-01
 * - slider-linked-01
 * - slider-timeline-01
 */

import { registerExporter } from '../registry.mjs'
import { escapeHtml, computeTextBlockSkin, normalizeLink } from '../utils.mjs'
import { getLayoutValues } from './hero.mjs'

function toneClasses(tone) {
  return {
    toneTitleClass: tone === 'light' ? 'text-white' : 'text-night',
    toneMutedClass: tone === 'light' ? 'text-white/80' : 'text-slate',
  }
}

function styleForTextColors({ textColor, mutedTextColor }) {
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')
  return { titleStyle, mutedStyle }
}

function aspectClass(v) {
  const a = String(v || '16/9')
  if (a === '4/3') return 'aspect-[4/3]'
  if (a === '1/1') return 'aspect-square'
  if (a === '3/4') return 'aspect-[3/4]'
  return 'aspect-[16/9]'
}

function hexToRgb(hex) {
  const raw = String(hex || '').trim().replace(/^#/, '')
  if (!raw) return null
  const h = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null
  const n = parseInt(h, 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function hexToRgba(hex, alpha, fallback = 'rgba(253,230,138,0.65)') {
  const rgb = hexToRgb(hex)
  const a = Math.max(0, Math.min(1, Number(alpha)))
  if (!rgb) return fallback
  return `rgba(${rgb.r},${rgb.g},${rgb.b},${a})`
}

function renderHeader(d, skin, opts = {}) {
  const kicker = escapeHtml(String(d.kicker || '').trim())
  const title = escapeHtml(String(d.title || '').trim())
  const subtitle = escapeHtml(String(d.subtitle || '').trim())

  const includeCta = opts?.includeCta !== false

  const showButton = d.showButton === true
  const btnText = escapeHtml(String(d.buttonText || 'Подробнее').trim())
  const btnLink = normalizeLink(d.buttonLink)
  const btnHref = escapeHtml(String(btnLink?.href || '').trim())
  const btnTarget = escapeHtml(String(btnLink?.target || '_self').trim())
  const btnRel = btnLink?.target === '_blank' ? ' rel="noopener noreferrer"' : ''

  const { toneTitleClass, toneMutedClass } = toneClasses(skin.tone)
  const { titleStyle, mutedStyle } = styleForTextColors(skin)

  return `
<div class="max-w-3xl">
  ${kicker ? `<div class="${toneMutedClass} text-xs tracking-[0.22em] uppercase" style="${mutedStyle}">${kicker}</div>` : ''}
  ${title ? `<h2 class="${toneTitleClass} nb-h1 mt-3 leading-[1.05]" style="--nb-font-size:clamp(1.9rem,2.8vw,2.8rem);letter-spacing:-0.02em;${titleStyle}">${title}</h2>` : ''}
  ${subtitle ? `<p class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="--nb-font-size:clamp(1rem,1.25vw,1.125rem);${mutedStyle}">${subtitle}</p>` : ''}
  ${includeCta && showButton && btnHref ? `<div class="mt-8 flex items-center gap-3"><a href="${btnHref}" target="${btnTarget}"${btnRel} class="nb-cta global-button inline-flex items-center">${btnText}<span class="ml-3 opacity-80">→</span></a></div>` : ''}
</div>`
}

function renderSlideCta(s, d) {
  const showButton = (s?.showButton ?? d?.showButton) === true
  const btnText = escapeHtml(String(s?.buttonText ?? d?.buttonText ?? 'Подробнее').trim())
  const btnLink = normalizeLink(s?.buttonLink ?? d?.buttonLink)
  const btnHref = escapeHtml(String(btnLink?.href || '').trim())
  const btnTarget = escapeHtml(String(btnLink?.target || '_self').trim())
  const btnRel = btnLink?.target === '_blank' ? ' rel="noopener noreferrer"' : ''
  if (!showButton || !btnHref) return ''
  return `<div class="mt-5 flex items-center gap-3"><a href="${btnHref}" target="${btnTarget}"${btnRel} class="nb-cta global-button inline-flex items-center">${btnText}<span class="ml-3 opacity-80">→</span></a></div>`
}

function computeTextPanel(d, s, tone = 'light') {
  const enabled = (s?.textPanelEnabled ?? d?.textPanelEnabled) !== false
  if (!enabled) return { enabled: false }

  const defaultBg = tone === 'dark' ? '#ffffff' : '#000000'
  const defaultText = tone === 'dark' ? '#0f172a' : '#ffffff'
  const defaultMuted = tone === 'dark' ? 'rgba(15,23,42,0.78)' : 'rgba(255,255,255,0.88)'

  const bgColor = String(s?.textPanelBgColor ?? d?.textPanelBgColor ?? defaultBg)
  const bgAlpha = Math.max(0, Math.min(1, Number(s?.textPanelBgAlpha ?? d?.textPanelBgAlpha ?? (tone === 'dark' ? 0.86 : 0.55))))
  const textColor = String(s?.textPanelTextColor ?? d?.textPanelTextColor ?? defaultText)
  const mutedTextColor = String(s?.textPanelMutedTextColor ?? d?.textPanelMutedTextColor ?? defaultMuted)

  const bg = hexToRgba(bgColor, bgAlpha, tone === 'dark' ? 'rgba(255,255,255,0.86)' : 'rgba(0,0,0,0.55)')
  const borderClass = tone === 'dark' ? 'border-black/10' : 'border-white/10'
  return { enabled: true, bg, textColor, mutedTextColor, borderClass }
}

function wrapTextPanel(html, panel, maxWClass = 'max-w-2xl') {
  if (!panel?.enabled) return html
  return `<div class="${maxWClass} rounded-xl px-4 py-3 sm:px-5 sm:py-4 backdrop-blur-[2px] border ${panel.borderClass}" style="background:${escapeHtml(panel.bg)};color:${escapeHtml(panel.textColor)};">${html}</div>`
}

function computeCaptionPanel(d, s, tone = 'light') {
  const enabled = (s?.captionPanelEnabled ?? d?.captionPanelEnabled) !== false
  if (!enabled) return { enabled: false }

  const defaultBg = tone === 'dark' ? '#ffffff' : '#000000'
  const defaultText = tone === 'dark' ? '#0f172a' : '#ffffff'

  const bgColor = String(s?.captionPanelBgColor ?? d?.captionPanelBgColor ?? defaultBg)
  const bgAlpha = Math.max(0, Math.min(1, Number(s?.captionPanelBgAlpha ?? d?.captionPanelBgAlpha ?? (tone === 'dark' ? 0.86 : 0.42))))
  const textColor = String(s?.captionPanelTextColor ?? d?.captionPanelTextColor ?? defaultText)

  const bg = hexToRgba(bgColor, bgAlpha, tone === 'dark' ? 'rgba(255,255,255,0.86)' : 'rgba(0,0,0,0.42)')
  const borderClass = tone === 'dark' ? 'border-black/10' : 'border-white/10'
  return { enabled: true, bg, textColor, mutedTextColor: textColor, borderClass }
}

function computeCardPanel(d, s, tone = 'dark') {
  // Unlike overlay panels on photos, card panels are opt-in to avoid changing legacy blocks.
  const enabled = (s?.textPanelEnabled ?? d?.textPanelEnabled) === true
  if (!enabled) return { enabled: false }

  const defaultBg = tone === 'dark' ? '#ffffff' : '#000000'
  const defaultText = tone === 'dark' ? '#0B1220' : '#ffffff'
  const defaultMuted = tone === 'dark' ? '#64748B' : 'rgba(255,255,255,0.88)'

  const bgColor = String(s?.textPanelBgColor ?? d?.textPanelBgColor ?? defaultBg)
  const bgAlpha = Math.max(0, Math.min(1, Number(s?.textPanelBgAlpha ?? d?.textPanelBgAlpha ?? 1)))
  const textColor = String(s?.textPanelTextColor ?? d?.textPanelTextColor ?? defaultText)
  const mutedTextColor = String(s?.textPanelMutedTextColor ?? d?.textPanelMutedTextColor ?? defaultMuted)

  const bg = hexToRgba(bgColor, bgAlpha, tone === 'dark' ? 'rgba(255,255,255,1)' : 'rgba(0,0,0,0.55)')
  const borderClass = tone === 'dark' ? 'border-black/10' : 'border-white/10'
  return { enabled: true, bg, textColor, mutedTextColor, borderClass }
}

function renderEditorial01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const skin = computeTextBlockSkin(d)
  const slides = Array.isArray(d.slides) ? d.slides : []

  const { toneTitleClass, toneMutedClass } = toneClasses(skin.tone)
  const { titleStyle, mutedStyle } = styleForTextColors(skin)

  const showArrows = d.showArrows !== false
  const showDots = d.showDots !== false
  const loop = d.loop !== false

  const keyboard = d.keyboard !== false
  const swipe = d.swipe !== false
  const wheel = d.wheel === true

  const autoplay = d.autoplay === true
  const autoplayMs = Math.max(1200, Math.min(60000, parseInt(String(d.autoplayMs ?? 5000), 10) || 5000))
  const pauseOnHover = d.pauseOnHover !== false
  const aspect = aspectClass(d.aspect)

  const navStyle = d.navStyle === 'thumbs' ? 'thumbs' : 'dots'
  const showCounter = d.showCounter !== false
  const showAutoplayProgress = d.showAutoplayProgress !== false

  const transitionMs = Math.max(0, Math.min(2000, parseInt(String(d.transitionMs ?? 260), 10) || 260))
  const transitionEasing = String(d.transitionEasing || 'ease-out')

  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${skin.background !== 'transparent' ? `background:${escapeHtml(skin.background)};` : ''}`

  const slidesHtml = slides.map((s, idx) => {
    const img = escapeHtml(String(s?.image || ''))
    const meta = escapeHtml(String(s?.meta || '').trim())
    const st = escapeHtml(String(s?.title || '').trim())
    const ss = escapeHtml(String(s?.subtitle || '').trim())

    const panel = computeCardPanel(d, s, 'dark')

    const titleHtml = st
      ? panel.enabled
        ? `<div class="nb-h1 leading-[1.05]" style="--nb-font-size:clamp(1.5rem,2.2vw,2.1rem);letter-spacing:-0.02em;">${st}</div>`
        : `<div class="${toneTitleClass} nb-h1 leading-[1.05]" style="--nb-font-size:clamp(1.5rem,2.2vw,2.1rem);letter-spacing:-0.02em;${titleStyle}">${st}</div>`
      : ''

    const subtitleHtml = ss
      ? panel.enabled
        ? `<div class="nb-h2 mt-4 leading-relaxed" style="color:${escapeHtml(panel.mutedTextColor)};">${ss}</div>`
        : `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle}">${ss}</div>`
      : ''

    const textBlockHtml = panel.enabled
      ? `<div class="rounded-xl px-4 py-3 sm:px-5 sm:py-4 border ${panel.borderClass}" style="background:${escapeHtml(panel.bg)};color:${escapeHtml(panel.textColor)};">${titleHtml}${subtitleHtml}</div>`
      : `${titleHtml}${subtitleHtml}`

    // initial: show first only (runtime will manage later)
    const hiddenStyle = idx === 0 ? '' : 'display:none;'

    return `
<div data-nb-slide="1" data-nb-slide-index="${idx}" class="nb-media border border-black/5" style="${hiddenStyle}">
  <div class="grid md:grid-cols-12">
    <div class="md:col-span-7 ${aspect} bg-slate-100 relative">
      ${img ? `<img src="${img}" alt="${st}" class="absolute inset-0 w-full h-full object-cover" loading="lazy">` : ''}
      <div class="absolute inset-0 bg-gradient-to-t from-black/35 via-black/0 to-black/0"></div>
      ${meta ? `<div class="absolute left-5 top-5 inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white/85 text-night text-xs font-semibold shadow"><span>${meta}</span></div>` : ''}
    </div>
    <div class="md:col-span-5 p-6 md:p-10 flex flex-col justify-between">
      <div>
        ${textBlockHtml}
      </div>

      <div class="mt-8 flex items-center justify-between gap-4">
        ${
          showDots
            ? navStyle === 'thumbs'
              ? `<div class="flex items-center gap-2" data-nb-slider-thumbs aria-label="Навигация по слайдам">${slides
                  .map((sx, dotIdx) => {
                    const thumb = escapeHtml(String(sx?.image || ''))
                    return `<button type="button" class="h-9 w-12 rounded-lg overflow-hidden border border-black/10 bg-black/5 hover:bg-black/10" data-nb-slider-goto="${dotIdx}" aria-label="Слайд ${dotIdx + 1}">${thumb ? `<img src="${thumb}" alt="" class="w-full h-full object-cover" loading="lazy">` : ''}</button>`
                  })
                  .join('')}</div>`
              : `<div class="flex items-center gap-2" data-nb-slider-dots aria-label="Навигация по слайдам">${slides.map((_x, dotIdx) => `<button type="button" class="h-2.5 w-2.5 rounded-full bg-black/15 hover:bg-black/30" data-nb-slider-goto="${dotIdx}" aria-label="Слайд ${dotIdx + 1}"></button>`).join('')}</div>`
            : '<div></div>'
        }

        <div class="flex items-center gap-3">
          ${showCounter ? `<div class="text-xs text-slate" data-nb-slider-counter aria-label="Слайд"></div>` : ''}
          ${showArrows ? `<div class="flex items-center gap-2">
          <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-prev="1" aria-label="Назад"><i class="fas fa-arrow-left"></i></button>
          <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-next="1" aria-label="Вперёд"><i class="fas fa-arrow-right"></i></button>
        </div>` : ''}
        </div>
      </div>

      ${
        autoplay && showAutoplayProgress
          ? `<div class="mt-4 h-1 w-full bg-black/10 rounded overflow-hidden" aria-hidden="true"><div class="h-full bg-black/60" data-nb-slider-progress style="width:0%"></div></div>`
          : ''
      }
    </div>
  </div>
</div>`
  }).join('')

  return `
<section${block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${renderHeader(d, skin)}
    <div class="mt-10" data-nb-slider="1" data-nb-slider-kind="editorial" data-nb-slider-loop="${loop ? '1' : '0'}" data-nb-slider-keyboard="${keyboard ? '1' : '0'}" data-nb-slider-swipe="${swipe ? '1' : '0'}" data-nb-slider-wheel="${wheel ? '1' : '0'}" data-nb-slider-autoplay="${autoplay ? '1' : '0'}" data-nb-slider-autoplay-ms="${autoplayMs}" data-nb-slider-pause-hover="${pauseOnHover ? '1' : '0'}" data-nb-slider-transition-ms="${transitionMs}" data-nb-slider-transition-easing="${escapeHtml(transitionEasing)}" data-nb-slider-nav="${navStyle}" data-nb-slider-counter="${showCounter ? '1' : '0'}" data-nb-slider-progress="${showAutoplayProgress ? '1' : '0'}">
      <div class="relative">${slidesHtml}</div>
    </div>
  </div>
</section>`
}

function renderDeck01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const skin = computeTextBlockSkin(d)
  const slides = Array.isArray(d.slides) ? d.slides : []

  const showArrows = d.showArrows !== false
  const showDots = d.showDots !== false
  const loop = d.loop !== false
  const depth = Math.max(1, Math.min(5, parseInt(String(d.depth ?? 3), 10) || 3))

  const keyboard = d.keyboard !== false
  const swipe = d.swipe !== false
  const wheel = d.wheel === true

  const autoplay = d.autoplay === true
  const autoplayMs = Math.max(1200, Math.min(60000, parseInt(String(d.autoplayMs ?? 5000), 10) || 5000))
  const pauseOnHover = d.pauseOnHover !== false

  const navStyle = d.navStyle === 'thumbs' ? 'thumbs' : 'dots'
  const showCounter = d.showCounter !== false
  const showAutoplayProgress = d.showAutoplayProgress !== false

  const transitionMs = Math.max(0, Math.min(2000, parseInt(String(d.transitionMs ?? 260), 10) || 260))
  const transitionEasing = String(d.transitionEasing || 'ease-out')

  const { toneTitleClass, toneMutedClass } = toneClasses(skin.tone)
  const { titleStyle, mutedStyle } = styleForTextColors(skin)

  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${skin.background !== 'transparent' ? `background:${escapeHtml(skin.background)};` : ''}`

  const slidesHtml = slides.map((s, idx) => {
    const img = escapeHtml(String(s?.image || ''))
    const badge = escapeHtml(String(s?.badge || '').trim())
    const st = escapeHtml(String(s?.title || '').trim())
    const ss = escapeHtml(String(s?.subtitle || '').trim())

    const panel = computeCardPanel(d, s, 'dark')
    const cardStyle = panel.enabled ? `background:${escapeHtml(panel.bg)};color:${escapeHtml(panel.textColor)};` : 'background:#fff;'

    const hiddenStyle = idx < depth ? '' : 'display:none;'

    return `
<div data-nb-slide="1" data-nb-slide-index="${idx}" class="absolute inset-0" style="${hiddenStyle}">
  <div class="h-full nb-media border border-black/5 shadow-nordic bg-white" style="${cardStyle}">
    <div class="h-64 bg-slate-100 relative">
      ${img ? `<img src="${img}" alt="${st}" class="absolute inset-0 w-full h-full object-cover" loading="lazy">` : ''}
      <div class="absolute inset-0 bg-gradient-to-t from-black/40 via-black/0 to-black/0"></div>
      ${badge ? `<div class="absolute left-5 top-5 inline-flex items-center px-3 py-1.5 rounded-full bg-white/85 text-night text-xs font-semibold shadow">${badge}</div>` : ''}
    </div>
    <div class="p-6 md:p-8">
      ${st ? (panel.enabled ? `<div class="nb-h1 leading-[1.05]" style="--nb-font-size:clamp(1.4rem,2.0vw,2.0rem);letter-spacing:-0.02em;">${st}</div>` : `<div class="${toneTitleClass} nb-h1 leading-[1.05]" style="--nb-font-size:clamp(1.4rem,2.0vw,2.0rem);letter-spacing:-0.02em;${titleStyle}">${st}</div>`) : ''}
      ${ss ? (panel.enabled ? `<div class="nb-h2 mt-4 leading-relaxed" style="color:${escapeHtml(panel.mutedTextColor)};">${ss}</div>` : `<div class="${toneMutedClass} nb-h2 mt-4 leading-relaxed" style="${mutedStyle}">${ss}</div>`) : ''}
    </div>
  </div>
</div>`
  }).join('')

  return `
<section${block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${renderHeader(d, skin)}

    <div class="mt-10" data-nb-slider="1" data-nb-slider-kind="deck" data-nb-slider-loop="${loop ? '1' : '0'}" data-nb-slider-depth="${depth}" data-nb-slider-keyboard="${keyboard ? '1' : '0'}" data-nb-slider-swipe="${swipe ? '1' : '0'}" data-nb-slider-wheel="${wheel ? '1' : '0'}" data-nb-slider-autoplay="${autoplay ? '1' : '0'}" data-nb-slider-autoplay-ms="${autoplayMs}" data-nb-slider-pause-hover="${pauseOnHover ? '1' : '0'}" data-nb-slider-transition-ms="${transitionMs}" data-nb-slider-transition-easing="${escapeHtml(transitionEasing)}" data-nb-slider-nav="${navStyle}" data-nb-slider-counter="${showCounter ? '1' : '0'}" data-nb-slider-progress="${showAutoplayProgress ? '1' : '0'}">
      <div class="relative" style="height:520px;">
        ${slidesHtml}
        ${showArrows ? `<div class="absolute inset-x-0" style="bottom:-56px;display:flex;justify-content:center;gap:8px;">
          <button type="button" class="h-11 w-11 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-prev="1" aria-label="Назад"><i class="fas fa-arrow-left"></i></button>
          <button type="button" class="h-11 w-11 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-next="1" aria-label="Вперёд"><i class="fas fa-arrow-right"></i></button>
        </div>` : ''}
      </div>

      ${
        showDots
          ? navStyle === 'thumbs'
            ? `<div class="mt-16 flex items-center justify-center gap-2" data-nb-slider-thumbs aria-label="Навигация по карточкам">${slides
                .map((sx, dotIdx) => {
                  const thumb = escapeHtml(String(sx?.image || ''))
                  return `<button type="button" class="h-10 w-14 rounded-xl overflow-hidden border border-black/10 bg-black/5 hover:bg-black/10" data-nb-slider-goto="${dotIdx}" aria-label="Карточка ${dotIdx + 1}">${thumb ? `<img src="${thumb}" alt="" class="w-full h-full object-cover" loading="lazy">` : ''}</button>`
                })
                .join('')}</div>`
            : `<div class="mt-16 flex items-center justify-center gap-2" data-nb-slider-dots aria-label="Навигация по карточкам">${slides.map((_x, dotIdx) => `<button type="button" class="h-2.5 w-2.5 rounded-full bg-black/15 hover:bg-black/30" data-nb-slider-goto="${dotIdx}" aria-label="Карточка ${dotIdx + 1}"></button>`).join('')}</div>`
          : ''
      }

      ${showCounter ? `<div class="mt-3 text-center text-xs text-slate" data-nb-slider-counter aria-label="Слайд"></div>` : ''}
      ${
        autoplay && showAutoplayProgress
          ? `<div class="mt-3 mx-auto h-1 w-56 bg-black/10 rounded overflow-hidden" aria-hidden="true"><div class="h-full bg-black/60" data-nb-slider-progress style="width:0%"></div></div>`
          : ''
      }
    </div>
  </div>
</section>`
}

function renderCoverflow01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const skin = computeTextBlockSkin(d)
  const slides = Array.isArray(d.slides) ? d.slides : []

  const showArrows = d.showArrows !== false
  const showDots = d.showDots !== false
  const loop = d.loop === true
  const cardWidth = Math.max(240, Math.min(520, parseInt(String(d.cardWidth || '320'), 10) || 320))

  const keyboard = d.keyboard !== false
  const wheel = d.wheel !== false

  const autoplay = d.autoplay === true
  const autoplayMs = Math.max(1200, Math.min(60000, parseInt(String(d.autoplayMs ?? 5200), 10) || 5200))
  const pauseOnHover = d.pauseOnHover !== false

  const infinite = d.infinite === true
  const drag = d.drag !== false
  const inertia = d.inertia !== false
  const snapAfterDrag = d.snapAfterDrag !== false
  const showCounter = d.showCounter !== false
  const showAutoplayProgress = d.showAutoplayProgress !== false

  const transitionMs = Math.max(0, Math.min(2000, parseInt(String(d.transitionMs ?? 220), 10) || 220))
  const transitionEasing = String(d.transitionEasing || 'ease-out')

  const { toneTitleClass, toneMutedClass } = toneClasses(skin.tone)
  const { titleStyle, mutedStyle } = styleForTextColors(skin)

  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${skin.background !== 'transparent' ? `background:${escapeHtml(skin.background)};` : ''}`

  const slidesHtml = slides.map((s, idx) => {
    const img = escapeHtml(String(s?.image || ''))
    const meta = escapeHtml(String(s?.meta || '').trim())
    const st = escapeHtml(String(s?.title || '').trim())
    const ss = escapeHtml(String(s?.subtitle || '').trim())

    const panel = computeCardPanel(d, s, 'dark')
    const cardStyle = panel.enabled ? `background:${escapeHtml(panel.bg)};color:${escapeHtml(panel.textColor)};` : 'background:#fff;'

    return `
<div data-nb-slide="1" data-nb-slide-index="${idx}" class="shrink-0" style="width:${cardWidth}px;scroll-snap-align:center;">
  <div class="nb-media border border-black/5 shadow-nordic bg-white" style="${cardStyle}">
    <div class="aspect-[3/4] bg-slate-100 relative">
      ${img ? `<img src="${img}" alt="${st}" class="absolute inset-0 w-full h-full object-cover" loading="lazy">` : ''}
      <div class="absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/0"></div>
      ${meta ? `<div class="absolute left-4 top-4 inline-flex items-center px-3 py-1.5 rounded-full bg-white/85 text-night text-xs font-semibold shadow">${meta}</div>` : ''}
    </div>
    <div class="p-5">
      ${st ? (panel.enabled ? `<div class="nb-h1 font-semibold leading-snug">${st}</div>` : `<div class="${toneTitleClass} nb-h1 font-semibold leading-snug" style="${titleStyle}">${st}</div>`) : ''}
      ${ss ? (panel.enabled ? `<div class="nb-h2 text-sm mt-2 leading-relaxed" style="color:${escapeHtml(panel.mutedTextColor)};">${ss}</div>` : `<div class="${toneMutedClass} nb-h2 text-sm mt-2 leading-relaxed" style="${mutedStyle}">${ss}</div>`) : ''}
    </div>
  </div>
</div>`
  }).join('')

  return `
<section${block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${renderHeader(d, skin)}

    <div class="mt-10" data-nb-slider="1" data-nb-slider-kind="coverflow" data-nb-slider-loop="${loop ? '1' : '0'}" data-nb-slider-infinite="${infinite ? '1' : '0'}" data-nb-slider-card-width="${cardWidth}" data-nb-slider-keyboard="${keyboard ? '1' : '0'}" data-nb-slider-wheel="${wheel ? '1' : '0'}" data-nb-slider-drag="${drag ? '1' : '0'}" data-nb-slider-inertia="${inertia ? '1' : '0'}" data-nb-slider-snap="${snapAfterDrag ? '1' : '0'}" data-nb-slider-autoplay="${autoplay ? '1' : '0'}" data-nb-slider-autoplay-ms="${autoplayMs}" data-nb-slider-pause-hover="${pauseOnHover ? '1' : '0'}" data-nb-slider-transition-ms="${transitionMs}" data-nb-slider-transition-easing="${escapeHtml(transitionEasing)}" data-nb-slider-counter="${showCounter ? '1' : '0'}" data-nb-slider-progress="${showAutoplayProgress ? '1' : '0'}">
      <div class="relative">
        <div class="flex gap-5 overflow-x-auto pb-4" style="scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;" data-nb-slider-track="1">${slidesHtml}</div>
        ${showArrows ? `<div class="absolute" style="top:-8px;right:0;display:flex;gap:8px;">
          <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-prev="1" aria-label="Назад"><i class="fas fa-arrow-left"></i></button>
          <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-next="1" aria-label="Вперёд"><i class="fas fa-arrow-right"></i></button>
        </div>` : ''}
      </div>

      <div class="mt-4 flex items-center justify-between gap-4">
        ${showCounter ? `<div class="text-xs text-slate" data-nb-slider-counter aria-label="Слайд"></div>` : '<div></div>'}
        ${
          autoplay && showAutoplayProgress
            ? `<div class="ml-auto w-48 h-1 bg-black/10 rounded overflow-hidden" aria-hidden="true"><div class="h-full bg-black/60" data-nb-slider-progress style="width:0%"></div></div>`
            : ''
        }
      </div>

      ${showDots ? `<div class="mt-6 flex items-center justify-center gap-2" aria-label="Навигация по обложкам">${slides.map((_x, dotIdx) => `<button type="button" class="h-2.5 w-2.5 rounded-full bg-black/15 hover:bg-black/30" data-nb-slider-goto="${dotIdx}" aria-label="Обложка ${dotIdx + 1}"></button>`).join('')}</div>` : ''}
    </div>
  </div>
</section>`
}

function renderScroll01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const skin = computeTextBlockSkin(d)
  const slides = Array.isArray(d.slides) ? d.slides : []

  const aspect = aspectClass(d.aspect)
  const showCounter = d.showCounter !== false
  const showScrollProgress = d.showScrollProgress !== false
  const showDots = d.showDots !== false

  const perSlideVh = Math.max(40, Math.min(160, parseInt(String(d.perSlideVh ?? 85), 10) || 85))
  const stickyVh = Math.max(40, Math.min(95, parseInt(String(d.stickyVh ?? 78), 10) || 78))
  const sectionVh = Math.max(120, slides.length * perSlideVh)

  // Scroll slider didn't previously expose transition settings;
  // we keep a sensible default for export so fades animate.
  const transitionMs = Math.max(0, Math.min(2000, parseInt(String(d.transitionMs ?? 260), 10) || 260))
  const transitionEasing = String(d.transitionEasing || 'ease-out')

  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${skin.background !== 'transparent' ? `background:${escapeHtml(skin.background)};` : ''}`

  const slidesHtml = slides
    .map((s, idx) => {
      const img = escapeHtml(String(s?.image || ''))
      const chapter = escapeHtml(String(s?.chapter || '').trim())
      const st = escapeHtml(String(s?.title || '').trim())
      const ss = escapeHtml(String(s?.subtitle || '').trim())
      const panel = computeTextPanel(d, s, 'light')
      const hiddenStyle = idx === 0 ? 'opacity:1;pointer-events:auto;' : 'opacity:0;pointer-events:none;'

      const chapterHtml = chapter
        ? `<div class="text-xs tracking-[0.22em] uppercase" style="color:${escapeHtml(panel.enabled ? panel.mutedTextColor : 'rgba(255,255,255,0.85)')};">${chapter}</div>`
        : ''

      const titleHtml = st
        ? `<div class="nb-h1 mt-2 leading-[1.05]" style="--nb-font-size:clamp(1.6rem,2.6vw,2.6rem);letter-spacing:-0.02em;">${st}</div>`
        : ''

      const subtitleHtml = ss
        ? `<div class="nb-h2 mt-3 max-w-2xl leading-relaxed" style="color:${escapeHtml(panel.enabled ? panel.mutedTextColor : 'rgba(255,255,255,0.85)')};">${ss}</div>`
        : ''

      const navHtml = (showCounter || showScrollProgress || showDots)
        ? `
      <div class="mt-5 flex items-center gap-4">
        ${showCounter ? `<div class="text-xs" style="color:${escapeHtml(panel.enabled ? panel.mutedTextColor : 'rgba(255,255,255,0.80)')};" data-nb-slider-counter aria-label="Слайд"></div>` : ''}
        ${showScrollProgress ? `<div class="h-1 flex-1 rounded overflow-hidden" style="background:${escapeHtml(panel.enabled ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.20)')};" aria-hidden="true"><div class="h-full" style="background:${escapeHtml(panel.enabled ? panel.textColor : 'rgba(255,255,255,0.80)')};width:0%" data-nb-slider-progress></div></div>` : ''}
        ${showDots ? `<div class="ml-auto max-w-full overflow-x-auto [-webkit-overflow-scrolling:touch] flex items-center gap-2" aria-label="Главы" data-nb-slider-dots>${slides.map((_x, dotIdx) => `<button type="button" class="h-2.5 w-2.5 shrink-0 rounded-full" style="background:${escapeHtml(panel.enabled ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.35)')};" data-nb-slider-goto="${dotIdx}" aria-label="Глава ${dotIdx + 1}"></button>`).join('')}</div>` : ''}
      </div>`
        : ''

      const contentHtml = wrapTextPanel(`${chapterHtml}${titleHtml}${subtitleHtml}${renderSlideCta(s, d)}${navHtml}`, panel, 'max-w-3xl')
      return `
<div data-nb-slide="1" data-nb-slide-index="${idx}" class="absolute inset-0" style="${hiddenStyle}">
  <div class="h-full ${aspect} bg-slate-100 relative">
    ${img ? `<img src="${img}" alt="${st}" class="absolute inset-0 w-full h-full object-cover" loading="lazy">` : ''}
    <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/0"></div>
    <div class="absolute inset-x-0 bottom-0 p-6 md:p-10">
      ${contentHtml}
    </div>
  </div>
</div>`
    })
    .join('')

  return `
<section${block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${renderHeader(d, skin, { includeCta: false })}

    <div class="mt-10" data-nb-slider="1" data-nb-slider-kind="scroll" data-nb-slider-scroll="1" data-nb-slider-fade="1" data-nb-slider-wheel="0" data-nb-slider-swipe="0" data-nb-slider-keyboard="0" data-nb-slider-transition-ms="${transitionMs}" data-nb-slider-transition-easing="${escapeHtml(transitionEasing)}" data-nb-slider-counter="${showCounter ? '1' : '0'}" data-nb-slider-progress="${showScrollProgress ? '1' : '0'}" data-nb-slider-nav="dots" style="height:${sectionVh}vh;">
      <div style="position:sticky;top:18px;height:${stickyVh}vh;">
        <div class="nb-media border border-black/5 bg-white shadow-nordic h-full">
          <div class="relative h-full" data-nb-slider-stage="1">
            ${slidesHtml}
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`
}

function renderFilmstrip01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const skin = computeTextBlockSkin(d)
  const slides = Array.isArray(d.slides) ? d.slides : []

  const noteHighlightStyle = String(d.noteHighlightStyle || 'marker')
  const noteHighlightColor = String(d.noteHighlightColor || '#FDE68A')
  const noteHighlightAlpha = Math.max(0, Math.min(1, Number(d.noteHighlightAlpha ?? 0.65)))
  const noteHighlightStop = noteHighlightStyle === 'underline' ? '84%' : '58%'
  const noteHighlightHeight = noteHighlightStyle === 'underline' ? '0.35em' : '1.15em'
  const noteHighlightRgba = hexToRgba(noteHighlightColor, noteHighlightAlpha)

  const showArrows = d.showArrows !== false
  const loop = d.loop !== false
  const keyboard = d.keyboard !== false
  const swipe = d.swipe !== false

  const autoplay = d.autoplay === true
  const autoplayMs = Math.max(1200, Math.min(60000, parseInt(String(d.autoplayMs ?? 5200), 10) || 5200))
  const pauseOnHover = d.pauseOnHover !== false

  const showCounter = d.showCounter !== false
  const showAutoplayProgress = d.showAutoplayProgress !== false

  const transitionMs = Math.max(0, Math.min(2000, parseInt(String(d.transitionMs ?? 260), 10) || 260))
  const transitionEasing = String(d.transitionEasing || 'ease-out')

  const aspect = aspectClass(d.aspect)

  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${skin.background !== 'transparent' ? `background:${escapeHtml(skin.background)};` : ''}`

  const slidesHtml = slides
    .map((s, idx) => {
      const img = escapeHtml(String(s?.image || ''))
      const st = escapeHtml(String(s?.title || '').trim())
      const note = escapeHtml(String(s?.note || '').trim())
      const panel = computeTextPanel(d, s, 'light')
      const baseStyle = idx === 0 ? 'opacity:1;pointer-events:auto;' : 'opacity:0;pointer-events:none;'

      const titleHtml = st
        ? `<div class="nb-h1 leading-[1.05]" style="--nb-font-size:clamp(1.5rem,2.4vw,2.4rem);letter-spacing:-0.02em;">${st}</div>`
        : ''

      const noteHtml = note
        ? noteHighlightStyle === 'none'
          ? `<div class="mt-3 nb-h2 max-w-2xl" style="color:${escapeHtml(panel.enabled ? panel.mutedTextColor : 'rgba(255,255,255,0.90)')};">${note}</div>`
          : `<div class="mt-3 nb-h2 max-w-2xl" style="color:${escapeHtml(panel.enabled ? panel.mutedTextColor : 'rgba(255,255,255,0.90)')};"><span data-nb-film-note="1" style="display:inline;background-image:linear-gradient(transparent ${noteHighlightStop}, ${noteHighlightRgba} 0);background-repeat:no-repeat;background-size:0% var(--nb-film-note-h, ${noteHighlightHeight});transition:background-size 520ms cubic-bezier(0.22,1,0.36,1);padding:${noteHighlightStyle === 'underline' ? '0 0.12em' : '0.12em 0.2em'};--nb-film-note-h:${noteHighlightHeight};">${note}</span></div>`
        : ''

      const contentHtml = wrapTextPanel(`${titleHtml}${noteHtml}${renderSlideCta(s, d)}`, panel, 'max-w-3xl')
      return `
<div data-nb-slide="1" data-nb-slide-index="${idx}" class="absolute inset-0" style="${baseStyle}">
  ${img ? `<img src="${img}" alt="${st}" class="absolute inset-0 w-full h-full object-cover" loading="lazy">` : ''}
  <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/0"></div>
  <div class="absolute inset-x-0 bottom-0 p-6 md:p-10">
    ${contentHtml}
  </div>
</div>`
    })
    .join('')

  return `
<section${block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${renderHeader(d, skin, { includeCta: false })}

    <div class="mt-10" data-nb-slider="1" data-nb-slider-kind="filmstrip" data-nb-slider-fade="1" data-nb-slider-loop="${loop ? '1' : '0'}" data-nb-slider-keyboard="${keyboard ? '1' : '0'}" data-nb-slider-swipe="${swipe ? '1' : '0'}" data-nb-slider-autoplay="${autoplay ? '1' : '0'}" data-nb-slider-autoplay-ms="${autoplayMs}" data-nb-slider-pause-hover="${pauseOnHover ? '1' : '0'}" data-nb-slider-transition-ms="${transitionMs}" data-nb-slider-transition-easing="${escapeHtml(transitionEasing)}" data-nb-slider-nav="thumbs" data-nb-slider-counter="${showCounter ? '1' : '0'}" data-nb-slider-progress="${showAutoplayProgress ? '1' : '0'}">
      <div class="nb-media border border-black/5 bg-white shadow-nordic">
        <div class="${aspect} bg-slate-100 relative" data-nb-slider-stage="1">${slidesHtml}</div>
      </div>

      <div class="mt-4 flex flex-col sm:flex-row sm:items-center gap-4">
        <div class="flex items-center gap-2 max-w-full overflow-x-auto [-webkit-overflow-scrolling:touch] pr-2" data-nb-slider-thumbs aria-label="Плёнка кадров">${slides
          .map((sx, dotIdx) => {
            const thumb = escapeHtml(String(sx?.image || ''))
            return `<button type="button" class="h-12 w-20 shrink-0 rounded-xl overflow-hidden border border-black/10 bg-black/5 hover:bg-black/10 opacity-80" data-nb-slider-goto="${dotIdx}" aria-label="Кадр ${dotIdx + 1}">${thumb ? `<img src="${thumb}" alt="" class="w-full h-full object-cover" loading="lazy">` : ''}</button>`
          })
          .join('')}</div>

        <div class="ml-auto flex items-center gap-3">
          ${showCounter ? `<div class="text-xs text-slate" data-nb-slider-counter aria-label="Слайд"></div>` : ''}
          ${showArrows ? `<div class="flex items-center gap-2">
            <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-prev="1" aria-label="Назад"><i class="fas fa-arrow-left"></i></button>
            <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-next="1" aria-label="Вперёд"><i class="fas fa-arrow-right"></i></button>
          </div>` : ''}
        </div>
      </div>

      ${autoplay && showAutoplayProgress ? `<div class="mt-4 h-1 w-full bg-black/10 rounded overflow-hidden" aria-hidden="true"><div class="h-full bg-black/60" data-nb-slider-progress style="width:0%"></div></div>` : ''}
    </div>
  </div>
</section>`
}

function renderSplitreveal01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const skin = computeTextBlockSkin(d)
  const slides = Array.isArray(d.slides) ? d.slides : []

  const showArrows = d.showArrows !== false
  const showDots = d.showDots !== false
  const loop = d.loop !== false

  const keyboard = d.keyboard !== false
  const swipe = d.swipe !== false

  const autoplay = d.autoplay === true
  const autoplayMs = Math.max(1200, Math.min(60000, parseInt(String(d.autoplayMs ?? 4800), 10) || 4800))
  const pauseOnHover = d.pauseOnHover !== false

  const navStyle = d.navStyle === 'thumbs' ? 'thumbs' : 'dots'
  const showCounter = d.showCounter !== false
  const showAutoplayProgress = d.showAutoplayProgress !== false

  const revealDir = escapeHtml(String(d.revealDir || 'left'))

  const transitionMs = Math.max(0, Math.min(2000, parseInt(String(d.transitionMs ?? 520), 10) || 520))
  const transitionEasing = String(d.transitionEasing || 'cubic-bezier(0.22,1,0.36,1)')

  const aspect = aspectClass(d.aspect)

  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${skin.background !== 'transparent' ? `background:${escapeHtml(skin.background)};` : ''}`

  const slidesHtml = slides
    .map((s, idx) => {
      const img = escapeHtml(String(s?.image || ''))
      const bgType = escapeHtml(String(s?.bgType || '').trim())
      const st = escapeHtml(String(s?.title || '').trim())
      const ss = escapeHtml(String(s?.subtitle || '').trim())

      const panel = computeTextPanel(d, s, 'light')

      const hiddenStyle = idx === 0 ? '' : 'display:none;'

      return `
<div data-nb-slide="1" data-nb-slide-index="${idx}" class="nb-media border border-black/5" style="${hiddenStyle}">
  <div class="relative ${aspect} bg-slate-100">
    ${img ? `<img src="${img}" alt="${st}" class="absolute inset-0 w-full h-full object-cover" loading="lazy">` : ''}
    <div class="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/0"></div>
    ${bgType ? `<div class="absolute inset-0 flex items-center justify-center" aria-hidden="true" style="font-weight:700;letter-spacing:0.08em;color:rgba(255,255,255,0.18);font-size:clamp(3.2rem,8vw,7rem);text-transform:uppercase;mix-blend-mode:overlay;">${bgType}</div>` : ''}
    <div class="absolute inset-x-0 bottom-0 p-6 md:p-10">
      ${wrapTextPanel(
        `${st ? `<div class=\"nb-h1 leading-[1.05]\" style=\"--nb-font-size:clamp(1.7rem,2.8vw,2.9rem);letter-spacing:-0.02em;\">${st}</div>` : ''}` +
          `${ss ? `<div class=\"nb-h2 mt-3 max-w-2xl leading-relaxed\" style=\"color:${escapeHtml(panel.enabled ? panel.mutedTextColor : 'rgba(255,255,255,0.85)')};\">${ss}</div>` : ''}` +
          `${renderSlideCta(s, d)}`,
        panel,
        'max-w-2xl'
      )}
    </div>
  </div>
</div>`
    })
    .join('')

  return `
<section${block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${renderHeader(d, skin, { includeCta: false })}

    <div class="mt-10" data-nb-slider="1" data-nb-slider-kind="splitreveal" data-nb-slider-reveal-dir="${revealDir}" data-nb-slider-loop="${loop ? '1' : '0'}" data-nb-slider-keyboard="${keyboard ? '1' : '0'}" data-nb-slider-swipe="${swipe ? '1' : '0'}" data-nb-slider-autoplay="${autoplay ? '1' : '0'}" data-nb-slider-autoplay-ms="${autoplayMs}" data-nb-slider-pause-hover="${pauseOnHover ? '1' : '0'}" data-nb-slider-transition-ms="${transitionMs}" data-nb-slider-transition-easing="${escapeHtml(transitionEasing)}" data-nb-slider-nav="${navStyle}" data-nb-slider-counter="${showCounter ? '1' : '0'}" data-nb-slider-progress="${showAutoplayProgress ? '1' : '0'}">
      <div class="relative" data-nb-slider-stage="1" style="overflow:hidden;">${slidesHtml}</div>

      <div class="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        ${
          showDots
            ? navStyle === 'thumbs'
              ? `<div class="flex items-center gap-2 max-w-full overflow-x-auto [-webkit-overflow-scrolling:touch] pr-2" data-nb-slider-thumbs aria-label="Навигация">${slides
                  .map((sx, dotIdx) => {
                    const thumb = escapeHtml(String(sx?.image || ''))
                    return `<button type="button" class="h-9 w-12 shrink-0 rounded-lg overflow-hidden border border-black/10 bg-black/5 hover:bg-black/10" data-nb-slider-goto="${dotIdx}" aria-label="Слайд ${dotIdx + 1}">${thumb ? `<img src="${thumb}" alt="" class="w-full h-full object-cover" loading="lazy">` : ''}</button>`
                  })
                  .join('')}</div>`
              : `<div class="flex items-center gap-2" data-nb-slider-dots aria-label="Навигация">${slides.map((_x, dotIdx) => `<button type="button" class="h-2.5 w-2.5 rounded-full bg-black/15 hover:bg-black/30" data-nb-slider-goto="${dotIdx}" aria-label="Слайд ${dotIdx + 1}"></button>`).join('')}</div>`
            : '<div></div>'
        }

        <div class="flex items-center gap-3">
          ${showCounter ? `<div class="text-xs text-slate" data-nb-slider-counter aria-label="Слайд"></div>` : ''}
          ${showArrows ? `<div class="flex items-center gap-2">
            <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-prev="1" aria-label="Назад"><i class="fas fa-arrow-left"></i></button>
            <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-next="1" aria-label="Вперёд"><i class="fas fa-arrow-right"></i></button>
          </div>` : ''}
        </div>
      </div>

      ${autoplay && showAutoplayProgress ? `<div class="mt-4 h-1 w-full bg-black/10 rounded overflow-hidden" aria-hidden="true"><div class="h-full bg-black/60" data-nb-slider-progress style="width:0%"></div></div>` : ''}
    </div>
  </div>
</section>`
}

function renderKenburns01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const skin = computeTextBlockSkin(d)
  const slides = Array.isArray(d.slides) ? d.slides : []

  const showArrows = d.showArrows !== false
  const showDots = d.showDots !== false
  const loop = d.loop !== false

  const keyboard = d.keyboard !== false
  const swipe = d.swipe !== false
  const wheel = d.wheel === true

  const autoplay = d.autoplay === true
  const autoplayMs = Math.max(1200, Math.min(60000, parseInt(String(d.autoplayMs ?? 6500), 10) || 6500))
  const pauseOnHover = d.pauseOnHover !== false

  const showCounter = d.showCounter !== false

  const transitionMs = Math.max(0, Math.min(2000, parseInt(String(d.transitionMs ?? 420), 10) || 420))
  const transitionEasing = String(d.transitionEasing || 'ease-out')
  const aspect = aspectClass(d.aspect)

  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${skin.background !== 'transparent' ? `background:${escapeHtml(skin.background)};` : ''}`

  const slidesHtml = slides
    .map((s, idx) => {
      const img = escapeHtml(String(s?.image || ''))
      const title = escapeHtml(String(s?.title || '').trim())
      const subtitle = escapeHtml(String(s?.subtitle || '').trim())

      const tone = String(s?.textTone || 'light')
      const panel = computeTextPanel(d, s, tone)
      const titleClass = tone === 'dark' ? 'text-night' : 'text-white'
      const subtitleClass = tone === 'dark' ? 'text-slate' : 'text-white/90'
      const shadow = tone === 'dark' || panel.enabled ? '' : 'text-shadow:0 2px 22px rgba(0,0,0,0.55);'

      const colStart = Math.max(1, Math.min(12, parseInt(String(s?.textColStart ?? 2), 10) || 2))
      const colSpan = Math.max(1, Math.min(12, parseInt(String(s?.textColSpan ?? 7), 10) || 7))
      const rowStart = Math.max(1, Math.min(6, parseInt(String(s?.textRowStart ?? 2), 10) || 2))
      const rowSpan = Math.max(1, Math.min(6, parseInt(String(s?.textRowSpan ?? 3), 10) || 3))
      const align = String(s?.textAlign || 'left')
      const textAlign = align === 'center' ? 'center' : align === 'right' ? 'right' : 'left'

      const kbDurationMs = Math.max(4000, Math.min(60000, parseInt(String(s?.kbDurationMs ?? 14000), 10) || 14000))
      const kbZoomFrom = Math.max(1, Math.min(1.4, Number(s?.kbZoomFrom ?? 1.05) || 1.05))
      const kbZoomTo = Math.max(1, Math.min(1.4, Number(s?.kbZoomTo ?? 1.16) || 1.16))
      const kbPanXFrom = Math.max(-12, Math.min(12, Number(s?.kbPanXFrom ?? -2) || -2))
      const kbPanXTo = Math.max(-12, Math.min(12, Number(s?.kbPanXTo ?? 2) || 2))
      const kbPanYFrom = Math.max(-12, Math.min(12, Number(s?.kbPanYFrom ?? -1) || -1))
      const kbPanYTo = Math.max(-12, Math.min(12, Number(s?.kbPanYTo ?? 1) || 1))

      const hiddenStyle = idx === 0 ? '' : 'display:none;'

      const titleHtml = title
        ? `<h3 class="${panel.enabled ? '' : titleClass} nb-h1 leading-[1.03]" style="--nb-font-size:clamp(1.6rem,2.6vw,3rem);letter-spacing:-0.02em;${shadow}">${title}</h3>`
        : ''
      const subtitleHtml = subtitle
        ? `<p class="${panel.enabled ? '' : subtitleClass} nb-h2 mt-4 leading-relaxed" style="--nb-font-size:clamp(1rem,1.15vw,1.15rem);${panel.enabled ? `color:${escapeHtml(panel.mutedTextColor)};` : ''}${shadow}">${subtitle}</p>`
        : ''
      const contentHtml = wrapTextPanel(`${titleHtml}${subtitleHtml}${renderSlideCta(s, d)}`, panel, 'max-w-3xl')

      return `
<div data-nb-slide="1" data-nb-slide-index="${idx}" style="${hiddenStyle}">
  <div class="absolute inset-0">
    ${img ? `<img src="${img}" alt="" class="absolute inset-0 w-full h-full object-cover" data-nb-kb-img="1" style="--kb-zoom-from:${kbZoomFrom};--kb-zoom-to:${kbZoomTo};--kb-pan-x-from:${kbPanXFrom}%;--kb-pan-x-to:${kbPanXTo}%;--kb-pan-y-from:${kbPanYFrom}%;--kb-pan-y-to:${kbPanYTo}%;animation-duration:${kbDurationMs}ms;animation-play-state:${idx === 0 ? 'running' : 'paused'};" loading="lazy">` : ''}
    <div class="absolute inset-0 bg-gradient-to-t from-black/35 via-black/0 to-black/10"></div>
    <div class="absolute inset-0 p-6 sm:p-8 grid" style="grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:repeat(6,minmax(0,1fr));gap:12px;">
      <div style="grid-column:${colStart} / span ${colSpan};grid-row:${rowStart} / span ${rowSpan};text-align:${textAlign};align-self:end;">
        ${contentHtml}
      </div>
    </div>
  </div>
</div>`
    })
    .join('')

  const stageHtml = `<div class="nb-media ${aspect} relative bg-black/5" data-nb-slider-stage="1">${slidesHtml}</div>`

  return `
<section${block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''} style="${sectionStyle}">
  <style>
@keyframes nbKenBurns {
  from { transform: translate3d(var(--kb-pan-x-from,0%), var(--kb-pan-y-from,0%), 0) scale(var(--kb-zoom-from,1.05)); }
  to   { transform: translate3d(var(--kb-pan-x-to,0%), var(--kb-pan-y-to,0%), 0) scale(var(--kb-zoom-to,1.15)); }
}
[data-nb-slider-kind="kenburns"] [data-nb-kb-img="1"] { will-change: transform; transform-origin:center; animation-name: nbKenBurns; animation-timing-function: linear; animation-iteration-count: infinite; }
  </style>
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${renderHeader(d, skin, { includeCta: false })}
    <div class="mt-10" data-nb-slider="1" data-nb-slider-kind="kenburns" data-nb-slider-loop="${loop ? '1' : '0'}" data-nb-slider-keyboard="${keyboard ? '1' : '0'}" data-nb-slider-swipe="${swipe ? '1' : '0'}" data-nb-slider-wheel="${wheel ? '1' : '0'}" data-nb-slider-autoplay="${autoplay ? '1' : '0'}" data-nb-slider-autoplay-ms="${autoplayMs}" data-nb-slider-pause-hover="${pauseOnHover ? '1' : '0'}" data-nb-slider-transition-ms="${transitionMs}" data-nb-slider-transition-easing="${escapeHtml(transitionEasing)}" data-nb-slider-counter="${showCounter ? '1' : '0'}">
      ${stageHtml}

      <div class="mt-4 flex items-center justify-between">
        <div class="flex items-center gap-2">
          ${showDots ? `<div class="flex items-center gap-2 max-w-full overflow-x-auto [-webkit-overflow-scrolling:touch] pr-2" data-nb-slider-dots aria-label="Навигация">${slides.map((_x, dotIdx) => `<button type="button" class="h-2.5 w-2.5 shrink-0 rounded-full bg-black/15 hover:bg-black/30" data-nb-slider-goto="${dotIdx}" aria-label="Слайд ${dotIdx + 1}"></button>`).join('')}</div>` : '<div></div>'}
        </div>
        <div class="flex items-center gap-3">
          ${showCounter ? `<div class="text-xs text-slate" data-nb-slider-counter aria-label="Слайд"></div>` : ''}
          ${showArrows ? `<div class="flex items-center gap-2">
            <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-prev="1" aria-label="Назад"><i class="fas fa-arrow-left"></i></button>
            <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-next="1" aria-label="Вперёд"><i class="fas fa-arrow-right"></i></button>
          </div>` : ''}
        </div>
      </div>
    </div>
  </div>
</section>`
}

function renderLinked01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const skin = computeTextBlockSkin(d)
  const slides = Array.isArray(d.slides) ? d.slides : []

  const showArrows = d.showArrows !== false
  const showCounter = d.showCounter !== false
  const loop = d.loop !== false

  const keyboard = d.keyboard !== false
  const swipe = d.swipe !== false
  const wheel = d.wheel === true

  const autoplay = d.autoplay === true
  const autoplayMs = Math.max(1200, Math.min(60000, parseInt(String(d.autoplayMs ?? 5200), 10) || 5200))
  const pauseOnHover = d.pauseOnHover !== false

  const transitionMs = Math.max(0, Math.min(2000, parseInt(String(d.transitionMs ?? 260), 10) || 260))
  const transitionEasing = String(d.transitionEasing || 'ease-out')
  const aspect = aspectClass(d.aspect)

  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${skin.background !== 'transparent' ? `background:${escapeHtml(skin.background)};` : ''}`

  const chaptersHtml = slides.map((s, idx) => {
    const chapter = escapeHtml(String(s?.chapter || `Глава ${idx + 1}`))
    const text = escapeHtml(String(s?.text || '').trim())
    return `
<button type="button" class="w-full text-left rounded-xl border border-black/10 bg-white hover:bg-black/[0.03] px-4 py-3 transition" data-nb-slider-goto="${idx}" aria-label="${chapter}">
  <div class="nb-h1 text-base">${chapter}</div>
  ${text ? `<div class="nb-h2 mt-2 text-sm text-slate">${text}</div>` : ''}
  ${renderSlideCta(s, d)}
</button>`
  }).join('')

  const slidesHtml = slides.map((s, idx) => {
    const img = escapeHtml(String(s?.image || ''))
    const caption = escapeHtml(String(s?.caption || '').trim())
    const panel = computeCaptionPanel(d, s, 'light')

    const captionOverlay = caption
      ? panel.enabled
        ? `<div class="absolute inset-x-0 bottom-0 p-4">${wrapTextPanel(`<div class=\"nb-h2 text-sm\">${caption}</div>`, panel, 'max-w-xl')}</div>`
        : `<div class="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/45 via-black/0 to-black/0">${caption ? `<div class="nb-h2 text-sm text-white/90">${caption}</div>` : ''}</div>`
      : ''
    return `
<div data-nb-slide="1" data-nb-slide-index="${idx}"${idx === 0 ? '' : ' style="display:none"'}>
  <div class="absolute inset-0">
    ${img ? `<img src="${img}" alt="" class="absolute inset-0 w-full h-full object-cover" loading="lazy">` : ''}
    ${captionOverlay}
  </div>
</div>`
  }).join('')

  return `
<section${block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${renderHeader(d, skin)}
    <div class="mt-10" data-nb-slider="1" data-nb-slider-kind="linked" data-nb-slider-loop="${loop ? '1' : '0'}" data-nb-slider-keyboard="${keyboard ? '1' : '0'}" data-nb-slider-swipe="${swipe ? '1' : '0'}" data-nb-slider-wheel="${wheel ? '1' : '0'}" data-nb-slider-autoplay="${autoplay ? '1' : '0'}" data-nb-slider-autoplay-ms="${autoplayMs}" data-nb-slider-pause-hover="${pauseOnHover ? '1' : '0'}" data-nb-slider-transition-ms="${transitionMs}" data-nb-slider-transition-easing="${escapeHtml(transitionEasing)}" data-nb-slider-counter="${showCounter ? '1' : '0'}">
      <div class="grid gap-6 md:grid-cols-12">
        <div class="md:col-span-5"><div class="space-y-2">${chaptersHtml}</div></div>
        <div class="md:col-span-7">
          <div class="nb-media ${aspect} relative bg-black/5" data-nb-slider-stage="1">${slidesHtml}</div>
          <div class="mt-4 flex items-center justify-end gap-3">
            ${showCounter ? `<div class="text-xs text-slate" data-nb-slider-counter aria-label="Слайд"></div>` : ''}
            ${showArrows ? `<div class="flex items-center gap-2">
              <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-prev="1" aria-label="Назад"><i class="fas fa-arrow-left"></i></button>
              <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-next="1" aria-label="Вперёд"><i class="fas fa-arrow-right"></i></button>
            </div>` : ''}
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`
}

function renderTimeline01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const skin = computeTextBlockSkin(d)
  const slides = Array.isArray(d.slides) ? d.slides : []

  const showArrows = d.showArrows !== false
  const showCounter = d.showCounter !== false
  const loop = d.loop === true

  const keyboard = d.keyboard !== false
  const swipe = d.swipe !== false
  const wheel = d.wheel === true

  const autoplay = d.autoplay === true
  const autoplayMs = Math.max(1200, Math.min(60000, parseInt(String(d.autoplayMs ?? 5200), 10) || 5200))
  const pauseOnHover = d.pauseOnHover !== false

  const transitionMs = Math.max(0, Math.min(2000, parseInt(String(d.transitionMs ?? 320), 10) || 320))
  const transitionEasing = String(d.transitionEasing || 'ease-out')
  const aspect = aspectClass(d.aspect)

  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${skin.background !== 'transparent' ? `background:${escapeHtml(skin.background)};` : ''}`

  const slidesHtml = slides.map((s, idx) => {
    const img = escapeHtml(String(s?.image || ''))
    const year = escapeHtml(String(s?.year || '').trim())
    const title = escapeHtml(String(s?.title || '').trim())
    const subtitle = escapeHtml(String(s?.subtitle || '').trim())

    const panel = computeTextPanel(d, s, 'light')
    const yearHtml = year
      ? `<div class="text-xs tracking-[0.22em] uppercase" style="color:${escapeHtml(panel.enabled ? panel.mutedTextColor : 'rgba(255,255,255,0.80)')};">${year}</div>`
      : ''
    const titleHtml = title
      ? `<h3 class="nb-h1 mt-2 leading-[1.05]" style="--nb-font-size:clamp(1.5rem,2.3vw,2.4rem);letter-spacing:-0.02em;">${title}</h3>`
      : ''
    const subtitleHtml = subtitle
      ? `<p class="nb-h2 mt-3 leading-relaxed" style="--nb-font-size:clamp(1rem,1.1vw,1.15rem);color:${escapeHtml(panel.enabled ? panel.mutedTextColor : 'rgba(255,255,255,0.90)')};">${subtitle}</p>`
      : ''
    const contentHtml = wrapTextPanel(`${yearHtml}${titleHtml}${subtitleHtml}${renderSlideCta(s, d)}`, panel, 'max-w-xl')
    return `
<div data-nb-slide="1" data-nb-slide-index="${idx}"${idx === 0 ? '' : ' style="display:none"'}>
  <div class="absolute inset-0">
    ${img ? `<img src="${img}" alt="" class="absolute inset-0 w-full h-full object-cover" loading="lazy">` : ''}
    <div class="absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/5"></div>
    <div class="absolute inset-x-0 bottom-0 p-6">
      ${contentHtml}
    </div>
  </div>
</div>`
  }).join('')

  const pointsHtml = slides.map((s, idx) => {
    const year = escapeHtml(String(s?.year || '').trim())
    const label = year || `Этап ${idx + 1}`
    return `
<button type="button" class="shrink-0 px-2 py-2" data-nb-slider-goto="${idx}" aria-label="${escapeHtml(label)}">
  <div class="h-2.5 w-2.5 rounded-full bg-black/18 hover:bg-black/30"></div>
  ${year ? `<div class="mt-2 text-[11px] text-slate whitespace-nowrap">${year}</div>` : ''}
</button>`
  }).join('')

  return `
<section${block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    ${renderHeader(d, skin)}
    <div class="mt-10" data-nb-slider="1" data-nb-slider-kind="timeline" data-nb-slider-loop="${loop ? '1' : '0'}" data-nb-slider-keyboard="${keyboard ? '1' : '0'}" data-nb-slider-swipe="${swipe ? '1' : '0'}" data-nb-slider-wheel="${wheel ? '1' : '0'}" data-nb-slider-autoplay="${autoplay ? '1' : '0'}" data-nb-slider-autoplay-ms="${autoplayMs}" data-nb-slider-pause-hover="${pauseOnHover ? '1' : '0'}" data-nb-slider-transition-ms="${transitionMs}" data-nb-slider-transition-easing="${escapeHtml(transitionEasing)}" data-nb-slider-counter="${showCounter ? '1' : '0'}">
      <div class="nb-media ${aspect} relative bg-black/5" data-nb-slider-stage="1">${slidesHtml}</div>

      <div class="mt-6">
        <div class="relative" data-nb-timeline-track="1" style="touch-action:none;">
          <div class="h-1 w-full bg-black/10 rounded"></div>
          <div data-nb-timeline-handle="1" class="absolute top-1/2 -translate-y-1/2 h-6 w-6 rounded-full border border-black/15 bg-white shadow-sm" style="left:0%;transform:translate(-50%,-50%);"></div>
        </div>

        <div class="mt-3 max-w-full overflow-x-auto [-webkit-overflow-scrolling:touch]">
          <div class="flex items-start gap-6 w-max pr-2">${pointsHtml}</div>
        </div>

        <div class="mt-4 flex items-center justify-end gap-3">
          ${showCounter ? `<div class="text-xs text-slate" data-nb-slider-counter aria-label="Слайд"></div>` : ''}
          ${showArrows ? `<div class="flex items-center gap-2">
            <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-prev="1" aria-label="Назад"><i class="fas fa-arrow-left"></i></button>
            <button type="button" class="h-10 w-10 rounded-full border border-black/10 bg-white hover:bg-white/90 shadow-sm" data-nb-slider-next="1" aria-label="Вперёд"><i class="fas fa-arrow-right"></i></button>
          </div>` : ''}
        </div>
      </div>
    </div>
  </div>
</section>`
}

registerExporter('slider-editorial-01', renderEditorial01)
registerExporter('slider-deck-01', renderDeck01)
registerExporter('slider-coverflow-01', renderCoverflow01)
registerExporter('slider-scroll-01', renderScroll01)
registerExporter('slider-filmstrip-01', renderFilmstrip01)
registerExporter('slider-splitreveal-01', renderSplitreveal01)
registerExporter('slider-kenburns-01', renderKenburns01)
registerExporter('slider-linked-01', renderLinked01)
registerExporter('slider-timeline-01', renderTimeline01)
