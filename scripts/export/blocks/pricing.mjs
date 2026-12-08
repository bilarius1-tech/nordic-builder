/**
 * Pricing Blocks Export Module
 * 
 * Блоки:
 * - pricing-cards-01, pricing-cards-02 — Карточки тарифов
 * - pricing-table-01, pricing-table-02 — Таблица сравнения тарифов
 * - pricing-simple-table-01, pricing-simple-table-02 — Простой прайс-лист
 * - pricing-calculator-01 — Калькулятор стоимости
 * 
 * Интерактивность:
 * - Переключатель периодов (месяц/год)
 * - Калькулятор (чекбоксы, количество)
 * - Мобильный аккордеон для таблиц
 */

import { registerExporter } from '../registry.mjs'
import {
  escapeHtml,
  computeTextBlockSkin,
  normalizeLink
} from '../utils.mjs'

// ───────────────────────────────────────────────────────────────
// Helpers
// ───────────────────────────────────────────────────────────────

function clampInt(value, min, max, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, Math.round(n)))
}

function safeJsonStringify(obj) {
  try {
    return JSON.stringify(obj)
  } catch {
    return null
  }
}

function renderCtaButton({ label, link, className = 'global-button nb-cta' }) {
  const text = String(label || '').trim()
  if (!text) return ''
  
  const normalized = normalizeLink(link)
  if (!normalized.href) return ''
  
  const targetAttr = normalized.target ? ` target="${escapeHtml(normalized.target)}"` : ''
  const relAttr = normalized.rel ? ` rel="${escapeHtml(normalized.rel)}"` : ''
  
  return `<a class="${className}" href="${escapeHtml(normalized.href)}"${targetAttr}${relAttr}>${escapeHtml(text)}</a>`
}

// ───────────────────────────────────────────────────────────────
// pricing-cards-01, pricing-cards-02
// Карточки тарифов с переключателем периодов
// ───────────────────────────────────────────────────────────────

function renderPricingCards01(block) {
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

  const accent = String(d.accentColor || '#2C5F2D').trim()
  const title = escapeHtml(String(d.title || ''))
  const subtitle = escapeHtml(String(d.subtitle || ''))

  const columns = clampInt(d.columnsDesktop, 2, 4, 3)
  const showBadges = d.showBadges !== false
  const showOldPrice = d.showOldPrice !== false
  const showPriceNote = d.showPriceNote !== false
  const showFeatures = d.showFeatures !== false

  const billingEnabled = d.billingEnabled !== false
  const billingHint = String(d.billingHint || '').trim()
  const billingDefaultPeriodId = String(d.billingDefaultPeriodId || 'monthly').trim()
  const billingPeriods = Array.isArray(d.billingPeriods) ? d.billingPeriods : []
  
  const plans = Array.isArray(d.plans) ? d.plans : []
  const blockId = escapeHtml(String(block?.id || block?.anchor || `pricing-${Date.now()}`))

  // Billing toggle HTML
  const billingToggleHtml = billingEnabled && billingPeriods.length >= 2
    ? `
      <div class="flex items-center justify-center gap-3 mt-6" data-nb-pricing-toggle="1" data-nb-pricing-id="${blockId}">
        ${billingPeriods.map((p, idx) => {
          const pId = String(p?.id || `period-${idx}`).trim()
          const pLabel = escapeHtml(String(p?.label || pId))
          const isDefault = pId === billingDefaultPeriodId
          const activeCls = 'px-4 py-2 rounded-full text-sm font-medium bg-black/10 text-night'
          const inactiveCls = 'px-4 py-2 rounded-full text-sm font-medium text-slate hover:bg-black/5'
          return `<button type="button" data-nb-pricing-period="${escapeHtml(pId)}" class="${isDefault ? activeCls : inactiveCls}" data-cls-on="${escapeHtml(activeCls)}" data-cls-off="${escapeHtml(inactiveCls)}" aria-pressed="${isDefault ? 'true' : 'false'}">${pLabel}</button>`
        }).join('')}
        ${billingHint ? `<span class="text-xs ${toneMutedClass}" style="${mutedStyle}">${escapeHtml(billingHint)}</span>` : ''}
      </div>
    `.trim()
    : ''

  // Plan cards
  const cardsHtml = plans.map((plan, idx) => {
    const planId = String(plan?.id || `plan-${idx}`).trim()
    const name = escapeHtml(String(plan?.name || 'Тариф'))
    const description = escapeHtml(String(plan?.description || ''))
    const badgeText = String(plan?.badgeText || '').trim()
    const isFeatured = plan?.isFeatured === true

    const priceByPeriod = plan?.priceByPeriod || {}
    const features = Array.isArray(plan?.features) ? plan.features : []
    const ctaLabel = String(plan?.ctaLabel || 'Выбрать').trim()
    const ctaLink = plan?.ctaLink

    // Price elements for each period
    const priceElements = billingPeriods.map((p) => {
      const pId = String(p?.id || '').trim()
      const periodData = priceByPeriod[pId] || {}
      const priceText = escapeHtml(String(periodData?.priceText || '').trim())
      const oldPriceText = escapeHtml(String(periodData?.oldPriceText || '').trim())
      const priceNote = escapeHtml(String(periodData?.priceNote || '').trim())
      const isDefault = pId === billingDefaultPeriodId

      return `
        <div data-nb-pricing-price="${escapeHtml(pId)}" class="${isDefault ? '' : 'hidden'}">
          ${showOldPrice && oldPriceText ? `<div class="text-sm line-through ${toneMutedClass}" style="${mutedStyle}">${oldPriceText}</div>` : ''}
          <div class="text-2xl font-bold ${toneTitleClass}" style="${titleStyle}">${priceText || '—'}</div>
          ${showPriceNote && priceNote ? `<div class="text-xs ${toneMutedClass}" style="${mutedStyle}">${priceNote}</div>` : ''}
        </div>
      `.trim()
    }).join('')

    // Features list
    const featuresHtml = showFeatures && features.length
      ? `
        <ul class="mt-4 space-y-2 text-sm ${toneMutedClass}" style="${mutedStyle}">
          ${features.map(f => {
            const text = escapeHtml(String(typeof f === 'string' ? f : f?.text || '').trim())
            const included = typeof f === 'string' ? true : f?.included !== false
            const icon = included 
              ? `<svg class="w-4 h-4 text-emerald-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>`
              : `<svg class="w-4 h-4 text-slate/40 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>`
            return text ? `<li class="flex items-start gap-2">${icon}<span>${text}</span></li>` : ''
          }).filter(Boolean).join('')}
        </ul>
      `.trim()
      : ''

    const badgeHtml = showBadges && badgeText
      ? `<div class="absolute -top-3 left-1/2 -translate-x-1/2"><span class="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium" style="background:${escapeHtml(accent)};color:#fff;">${escapeHtml(badgeText)}</span></div>`
      : ''

    const cardBorder = isFeatured ? `border-2` : 'border'
    const cardBorderColor = isFeatured ? `border-[${accent}]` : 'border-black/10'
    const ctaBtn = renderCtaButton({ 
      label: ctaLabel, 
      link: ctaLink, 
      className: isFeatured ? 'global-button nb-cta w-full' : 'global-button global-button--secondary nb-cta w-full' 
    })

    return `
      <article class="relative nb-card nb-surface ${cardBorder} ${cardBorderColor} bg-white/70 backdrop-blur rounded-2xl p-6" data-nb-pricing-plan="${escapeHtml(planId)}" ${isFeatured ? 'data-featured="1"' : ''}>
        ${badgeHtml}
        <div class="text-lg font-semibold ${toneTitleClass}" style="${titleStyle}">${name}</div>
        ${description ? `<div class="mt-1 text-sm ${toneMutedClass}" style="${mutedStyle}">${description}</div>` : ''}
        <div class="mt-4">
          ${priceElements}
        </div>
        ${featuresHtml}
        ${ctaBtn ? `<div class="mt-6">${ctaBtn}</div>` : ''}
      </article>
    `.trim()
  }).join('\n')

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `background:${escapeHtml(background)};padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;`

  // Inline script for period switching
  const periodSwitchScript = billingEnabled && billingPeriods.length >= 2 ? buildPricingPeriodSwitchScript() : ''

  return `
<section${anchorAttr} class="pricing-cards-01" data-nb-pricing="1" data-nb-pricing-id="${blockId}" data-nb-pricing-default="${escapeHtml(billingDefaultPeriodId)}" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="max-w-3xl">
      <h2 class="nb-h1 ${toneTitleClass}" style="${titleStyle}--nb-font-size:clamp(1.6rem,2.4vw,2.4rem);line-height:1.1;letter-spacing:-0.02em;">${title}</h2>
      ${subtitle ? `<p class="nb-h2 mt-3 ${toneMutedClass}" style="${mutedStyle}--nb-font-size:clamp(1rem,1.15vw,1.15rem);line-height:1.6;">${subtitle}</p>` : ''}
    </div>
    ${billingToggleHtml}
    <div class="mt-8 grid gap-6" style="grid-template-columns:repeat(${columns},minmax(0,1fr));">
      ${cardsHtml}
    </div>
  </div>
</section>
${periodSwitchScript}
  `.trim()
}

// ───────────────────────────────────────────────────────────────
// pricing-simple-table-01, pricing-simple-table-02
// Простой прайс-лист (название + цена)
// ───────────────────────────────────────────────────────────────

function renderPricingSimpleTable01(block) {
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

  const accent = String(d.accentColor || '#2C5F2D').trim()
  const title = escapeHtml(String(d.title || ''))
  const subtitle = escapeHtml(String(d.subtitle || ''))

  const columnLeftLabel = escapeHtml(String(d.columnLeftLabel || 'Услуга'))
  const columnRightLabel = escapeHtml(String(d.columnRightLabel || 'Цена'))

  const dense = d.dense === true
  const striped = d.striped !== false
  const showBadges = d.showBadges !== false
  const showOldPrice = d.showOldPrice !== false
  const showCta = d.showCta === true
  const ctaLabel = String(d.ctaLabel || 'Уточнить стоимость').trim()
  const ctaLink = d.ctaLink

  const rows = Array.isArray(d.rows) ? d.rows : []

  const rowHeight = dense ? 'py-3' : 'py-4'

  // Build table rows
  const tableRowsHtml = rows.map((row, idx) => {
    const kind = String(row?.kind || 'item')
    
    if (kind === 'group') {
      const label = escapeHtml(String(row?.label || 'Раздел'))
      return `
        <tr class="bg-black/5">
          <td colspan="2" class="${rowHeight} px-4 font-semibold ${toneTitleClass}" style="${titleStyle}">${label}</td>
        </tr>
      `.trim()
    }

    // item row
    const name = escapeHtml(String(row?.name || ''))
    const description = escapeHtml(String(row?.description || ''))
    const badgeText = String(row?.badgeText || '').trim()
    const highlight = row?.highlight === true
    const priceText = escapeHtml(String(row?.priceText || ''))
    const oldPriceText = escapeHtml(String(row?.oldPriceText || ''))
    const note = escapeHtml(String(row?.note || ''))

    const stripedBg = striped && idx % 2 === 1 ? 'bg-black/[0.02]' : ''
    const highlightBg = highlight ? `bg-[${accent}]/5` : ''
    const rowBg = highlightBg || stripedBg

    const badgeHtml = showBadges && badgeText
      ? `<span class="ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium" style="background:${escapeHtml(accent)};color:#fff;">${escapeHtml(badgeText)}</span>`
      : ''

    return `
      <tr class="${rowBg}">
        <td class="${rowHeight} px-4">
          <div class="flex items-center gap-2">
            <span class="${toneTitleClass}" style="${titleStyle}">${name}</span>
            ${badgeHtml}
          </div>
          ${description ? `<div class="text-sm ${toneMutedClass}" style="${mutedStyle}">${description}</div>` : ''}
        </td>
        <td class="${rowHeight} px-4 text-right whitespace-nowrap">
          ${showOldPrice && oldPriceText ? `<span class="text-sm line-through ${toneMutedClass}" style="${mutedStyle}">${oldPriceText}</span> ` : ''}
          <span class="font-semibold ${toneTitleClass}" style="${titleStyle}">${priceText}</span>
          ${note ? `<div class="text-xs ${toneMutedClass}" style="${mutedStyle}">${note}</div>` : ''}
        </td>
      </tr>
    `.trim()
  }).join('\n')

  const ctaHtml = showCta ? renderCtaButton({ label: ctaLabel, link: ctaLink }) : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `background:${escapeHtml(background)};padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;`

  return `
<section${anchorAttr} class="pricing-simple-table-01" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="max-w-3xl">
      <h2 class="nb-h1 ${toneTitleClass}" style="${titleStyle}--nb-font-size:clamp(1.6rem,2.4vw,2.4rem);line-height:1.1;letter-spacing:-0.02em;">${title}</h2>
      ${subtitle ? `<p class="nb-h2 mt-3 ${toneMutedClass}" style="${mutedStyle}--nb-font-size:clamp(1rem,1.15vw,1.15rem);line-height:1.6;">${subtitle}</p>` : ''}
    </div>
    <div class="mt-8 overflow-x-auto">
      <table class="w-full border-collapse">
        <thead>
          <tr class="border-b border-black/10">
            <th class="py-3 px-4 text-left text-sm font-medium ${toneMutedClass}" style="${mutedStyle}">${columnLeftLabel}</th>
            <th class="py-3 px-4 text-right text-sm font-medium ${toneMutedClass}" style="${mutedStyle}">${columnRightLabel}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-black/5">
          ${tableRowsHtml}
        </tbody>
      </table>
    </div>
    ${ctaHtml ? `<div class="mt-8 flex justify-center">${ctaHtml}</div>` : ''}
  </div>
</section>
  `.trim()
}

// ───────────────────────────────────────────────────────────────
// pricing-table-01, pricing-table-02
// Сравнительная таблица тарифов (фичи в строках, тарифы в колонках)
// ───────────────────────────────────────────────────────────────

function renderPricingTable01(block) {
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

  const accent = String(d.accentColor || '#2C5F2D').trim()
  const title = escapeHtml(String(d.title || ''))
  const subtitle = escapeHtml(String(d.subtitle || ''))

  const billingEnabled = d.billingEnabled !== false
  const billingDefaultPeriodId = String(d.billingDefaultPeriodId || 'monthly').trim()
  const billingPeriods = Array.isArray(d.billingPeriods) ? d.billingPeriods : []

  const mobileMode = String(d.mobileMode || 'accordion')
  const stickyHeader = d.stickyHeader !== false
  const showPrices = d.showPrices !== false
  const showCtas = d.showCtas !== false

  const plans = Array.isArray(d.plans) ? d.plans : []
  const rows = Array.isArray(d.rows) ? d.rows : []
  const blockId = escapeHtml(String(block?.id || block?.anchor || `pricing-table-${Date.now()}`))

  // Billing toggle
  const billingToggleHtml = billingEnabled && billingPeriods.length >= 2
    ? `
      <div class="flex items-center justify-center gap-3 mt-6" data-nb-pricing-toggle="1" data-nb-pricing-id="${blockId}">
        ${billingPeriods.map((p, idx) => {
          const pId = String(p?.id || `period-${idx}`).trim()
          const pLabel = escapeHtml(String(p?.label || pId))
          const isDefault = pId === billingDefaultPeriodId
          const activeCls = 'px-4 py-2 rounded-full text-sm font-medium bg-black/10 text-night'
          const inactiveCls = 'px-4 py-2 rounded-full text-sm font-medium text-slate hover:bg-black/5'
          return `<button type="button" data-nb-pricing-period="${escapeHtml(pId)}" class="${isDefault ? activeCls : inactiveCls}" data-cls-on="${escapeHtml(activeCls)}" data-cls-off="${escapeHtml(inactiveCls)}" aria-pressed="${isDefault ? 'true' : 'false'}">${pLabel}</button>`
        }).join('')}
      </div>
    `.trim()
    : ''

  // Desktop table header
  const planColsHeader = plans.map((plan, idx) => {
    const name = escapeHtml(String(plan?.name || 'Тариф'))
    const badgeText = String(plan?.badgeText || '').trim()
    const isFeatured = plan?.isFeatured === true
    const priceByPeriod = plan?.priceByPeriod || {}

    const badgeHtml = badgeText
      ? `<span class="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium mb-1" style="background:${escapeHtml(accent)};color:#fff;">${escapeHtml(badgeText)}</span>`
      : ''

    const priceElements = showPrices ? billingPeriods.map((p) => {
      const pId = String(p?.id || '').trim()
      const periodData = priceByPeriod[pId] || {}
      const priceText = escapeHtml(String(periodData?.priceText || '').trim())
      const oldPriceText = escapeHtml(String(periodData?.oldPriceText || '').trim())
      const isDefault = pId === billingDefaultPeriodId

      return `
        <div data-nb-pricing-price="${escapeHtml(pId)}" class="${isDefault ? '' : 'hidden'}">
          ${oldPriceText ? `<span class="text-xs line-through ${toneMutedClass}" style="${mutedStyle}">${oldPriceText}</span> ` : ''}
          <span class="font-bold">${priceText || '—'}</span>
        </div>
      `.trim()
    }).join('') : ''

    const featuredBorder = isFeatured ? `border-t-2 border-t-[${accent}]` : ''

    return `
      <th class="p-4 text-center ${featuredBorder}" ${isFeatured ? 'data-featured="1"' : ''}>
        ${badgeHtml}
        <div class="font-semibold ${toneTitleClass}" style="${titleStyle}">${name}</div>
        ${priceElements}
      </th>
    `.trim()
  }).join('\n')

  // Desktop table rows
  const tableRowsHtml = rows.map((row) => {
    const kind = String(row?.kind || 'feature')
    const label = escapeHtml(String(row?.label || ''))
    const hint = escapeHtml(String(row?.hint || ''))
    const cells = Array.isArray(row?.cells) ? row.cells : []

    if (kind === 'group') {
      return `
        <tr class="bg-black/5">
          <td colspan="${plans.length + 1}" class="py-3 px-4 font-semibold ${toneTitleClass}" style="${titleStyle}">${label}</td>
        </tr>
      `.trim()
    }

    // feature row
    const cellsHtml = plans.map((_, planIdx) => {
      const cell = cells[planIdx] || {}
      const cellKind = String(cell?.kind || 'bool')
      
      let content = ''
      if (cellKind === 'bool') {
        const isYes = cell?.bool !== false
        content = isYes
          ? `<svg class="w-5 h-5 text-emerald-500 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>`
          : `<svg class="w-5 h-5 text-slate/30 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>`
      } else if (cellKind === 'text') {
        content = `<span class="${toneTitleClass}" style="${titleStyle}">${escapeHtml(String(cell?.text || ''))}</span>`
      } else {
        content = `<span class="${toneMutedClass}" style="${mutedStyle}">—</span>`
      }

      return `<td class="p-4 text-center border-l border-black/5">${content}</td>`
    }).join('\n')

    const hintHtml = hint ? ` <span class="text-xs ${toneMutedClass}" style="${mutedStyle}" title="${hint}">ⓘ</span>` : ''

    return `
      <tr class="border-t border-black/5">
        <td class="p-4 ${toneTitleClass}" style="${titleStyle}">${label}${hintHtml}</td>
        ${cellsHtml}
      </tr>
    `.trim()
  }).join('\n')

  // CTA row
  const ctaRowHtml = showCtas ? `
    <tr class="border-t border-black/10">
      <td class="p-4"></td>
      ${plans.map((plan) => {
        const ctaLabel = String(plan?.ctaLabel || 'Выбрать').trim()
        const ctaLink = plan?.ctaLink
        const isFeatured = plan?.isFeatured === true
        const btn = renderCtaButton({
          label: ctaLabel,
          link: ctaLink,
          className: isFeatured ? 'global-button nb-cta' : 'global-button global-button--secondary nb-cta'
        })
        return `<td class="p-4 text-center border-l border-black/5">${btn}</td>`
      }).join('\n')}
    </tr>
  `.trim() : ''

  // Mobile accordion (simplified version)
  const mobileAccordionHtml = mobileMode === 'accordion' ? `
    <div class="md:hidden mt-8 space-y-4" data-nb-pricing-mobile-accordion="1">
      ${plans.map((plan, planIdx) => {
        const planId = String(plan?.id || `plan-${planIdx}`).trim()
        const name = escapeHtml(String(plan?.name || 'Тариф'))
        const badgeText = String(plan?.badgeText || '').trim()
        const priceByPeriod = plan?.priceByPeriod || {}
        
        const priceHtml = showPrices ? billingPeriods.map((p) => {
          const pId = String(p?.id || '').trim()
          const periodData = priceByPeriod[pId] || {}
          const priceText = escapeHtml(String(periodData?.priceText || '').trim())
          const isDefault = pId === billingDefaultPeriodId
          return `<span data-nb-pricing-price="${escapeHtml(pId)}" class="${isDefault ? '' : 'hidden'}">${priceText || '—'}</span>`
        }).join('') : ''

        const featuresHtml = rows.filter(r => r?.kind !== 'group').map((row, rowIdx) => {
          const label = escapeHtml(String(row?.label || ''))
          const cells = Array.isArray(row?.cells) ? row.cells : []
          const cell = cells[planIdx] || {}
          const cellKind = String(cell?.kind || 'bool')
          
          let value = ''
          if (cellKind === 'bool') {
            value = cell?.bool !== false ? '✓' : '—'
          } else if (cellKind === 'text') {
            value = escapeHtml(String(cell?.text || ''))
          } else {
            value = '—'
          }

          return `<div class="flex justify-between py-2 border-b border-black/5"><span class="${toneMutedClass}" style="${mutedStyle}">${label}</span><span class="${toneTitleClass}" style="${titleStyle}">${value}</span></div>`
        }).join('')

        const ctaBtn = showCtas ? renderCtaButton({
          label: String(plan?.ctaLabel || 'Выбрать').trim(),
          link: plan?.ctaLink,
          className: 'global-button nb-cta w-full mt-4'
        }) : ''

        return `
          <div class="nb-surface border border-black/10 rounded-2xl overflow-hidden">
            <button type="button" aria-controls="pricing-panel-${escapeHtml(planId)}" aria-expanded="false" class="w-full p-4 flex items-center justify-between text-left">
              <div>
                ${badgeText ? `<span class="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium mb-1" style="background:${escapeHtml(accent)};color:#fff;">${escapeHtml(badgeText)}</span>` : ''}
                <div class="font-semibold ${toneTitleClass}" style="${titleStyle}">${name}</div>
                <div class="text-sm font-bold">${priceHtml}</div>
              </div>
              <svg class="w-5 h-5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
            </button>
            <div id="pricing-panel-${escapeHtml(planId)}" class="hidden px-4 pb-4">
              ${featuresHtml}
              ${ctaBtn}
            </div>
          </div>
        `.trim()
      }).join('\n')}
    </div>
  `.trim() : ''

  const stickyClass = stickyHeader ? 'sticky top-0 z-10 bg-white/95 backdrop-blur' : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `background:${escapeHtml(background)};padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;`

  const periodSwitchScript = billingEnabled && billingPeriods.length >= 2 ? buildPricingPeriodSwitchScript() : ''
  const accordionScript = mobileMode === 'accordion' ? buildPricingAccordionScript() : ''

  return `
<section${anchorAttr} class="pricing-table-01" data-nb-pricing="1" data-nb-pricing-id="${blockId}" data-nb-pricing-default="${escapeHtml(billingDefaultPeriodId)}" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="max-w-3xl">
      <h2 class="nb-h1 ${toneTitleClass}" style="${titleStyle}--nb-font-size:clamp(1.6rem,2.4vw,2.4rem);line-height:1.1;letter-spacing:-0.02em;">${title}</h2>
      ${subtitle ? `<p class="nb-h2 mt-3 ${toneMutedClass}" style="${mutedStyle}--nb-font-size:clamp(1rem,1.15vw,1.15rem);line-height:1.6;">${subtitle}</p>` : ''}
    </div>
    ${billingToggleHtml}
    
    <div class="mt-8 hidden md:block overflow-x-auto">
      <table class="w-full border-collapse">
        <thead class="${stickyClass}">
          <tr class="border-b border-black/10">
            <th class="p-4 text-left"></th>
            ${planColsHeader}
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
          ${ctaRowHtml}
        </tbody>
      </table>
    </div>
    
    ${mobileAccordionHtml}
  </div>
</section>
${periodSwitchScript}
${accordionScript}
  `.trim()
}

// ───────────────────────────────────────────────────────────────
// pricing-calculator-01
// Калькулятор стоимости с чекбоксами/счётчиками
// ───────────────────────────────────────────────────────────────

function renderPricingCalculator01(block) {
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

  const accent = String(d.accentColor || '#2C5F2D').trim()
  const title = escapeHtml(String(d.title || ''))
  const subtitle = escapeHtml(String(d.subtitle || ''))
  const currency = escapeHtml(String(d.currency || '₽').trim())

  const billingEnabled = d.billingEnabled !== false
  const billingDefaultPeriodId = String(d.billingDefaultPeriodId || 'oneTime').trim()
  const billingPeriods = Array.isArray(d.billingPeriods) ? d.billingPeriods : []

  const showBreakdown = d.showBreakdown !== false
  const showCta = d.showCta !== false
  const ctaLabel = String(d.ctaLabel || 'Получить точный расчёт').trim()
  const ctaLink = d.ctaLink

  const items = Array.isArray(d.items) ? d.items : []
  const blockId = escapeHtml(String(block?.id || block?.anchor || `calc-${Date.now()}`))

  // Billing toggle
  const billingToggleHtml = billingEnabled && billingPeriods.length >= 2
    ? `
      <div class="flex items-center justify-center gap-3 mb-6" data-nb-calc-billing="1">
        ${billingPeriods.map((p, idx) => {
          const pId = String(p?.id || `period-${idx}`).trim()
          const pLabel = escapeHtml(String(p?.label || pId))
          const isDefault = pId === billingDefaultPeriodId
          const activeCls = 'px-4 py-2 rounded-full text-sm font-medium bg-black/10 text-night'
          const inactiveCls = 'px-4 py-2 rounded-full text-sm font-medium text-slate hover:bg-black/5'
          return `<button type="button" data-nb-calc-period="${escapeHtml(pId)}" class="${isDefault ? activeCls : inactiveCls}" data-cls-on="${escapeHtml(activeCls)}" data-cls-off="${escapeHtml(inactiveCls)}" aria-pressed="${isDefault ? 'true' : 'false'}">${pLabel}</button>`
        }).join('')}
      </div>
    `.trim()
    : ''

  // Calculator items
  const itemsHtml = items.map((item, idx) => {
    const itemId = escapeHtml(String(item?.id || `item-${idx}`))
    const itemTitle = escapeHtml(String(item?.title || 'Услуга'))
    const itemDesc = escapeHtml(String(item?.description || ''))
    const kind = String(item?.kind || 'toggle')
    const defaultEnabled = item?.defaultEnabled !== false
    const defaultQty = clampInt(item?.defaultQty, 0, 999, 1)
    const min = clampInt(item?.min, 0, 999, 0)
    const max = clampInt(item?.max, 1, 999, 30)
    const step = clampInt(item?.step, 1, 100, 1)
    const amountByPeriod = item?.amountByPeriod || {}

    // Store amounts as data attributes
    const amountsJson = escapeHtml(safeJsonStringify(amountByPeriod) || '{}')

    if (kind === 'qty') {
      return `
        <div class="flex items-center justify-between py-4 border-b border-black/5" data-nb-calc-item="${itemId}" data-nb-calc-kind="qty" data-nb-calc-amounts="${amountsJson}">
          <div>
            <div class="${toneTitleClass}" style="${titleStyle}" data-nb-calc-title="1">${itemTitle}</div>
            ${itemDesc ? `<div class="text-sm ${toneMutedClass}" style="${mutedStyle}">${itemDesc}</div>` : ''}
          </div>
          <div class="flex items-center gap-2">
            <button type="button" data-nb-calc-minus="1" class="w-8 h-8 rounded-full border border-black/10 flex items-center justify-center hover:bg-black/5">−</button>
            <input type="number" data-nb-calc-qty="1" value="${defaultQty}" min="${min}" max="${max}" step="${step}" class="w-16 h-8 text-center border border-black/10 rounded-lg ${toneTitleClass}" style="${titleStyle}">
            <button type="button" data-nb-calc-plus="1" class="w-8 h-8 rounded-full border border-black/10 flex items-center justify-center hover:bg-black/5">+</button>
          </div>
        </div>
      `.trim()
    }

    // toggle (checkbox)
    return `
      <div class="flex items-center justify-between py-4 border-b border-black/5" data-nb-calc-item="${itemId}" data-nb-calc-kind="toggle" data-nb-calc-amounts="${amountsJson}">
        <div>
          <div class="${toneTitleClass}" style="${titleStyle}" data-nb-calc-title="1">${itemTitle}</div>
          ${itemDesc ? `<div class="text-sm ${toneMutedClass}" style="${mutedStyle}">${itemDesc}</div>` : ''}
        </div>
        <label class="relative inline-flex items-center cursor-pointer">
          <input type="checkbox" data-nb-calc-toggle="1" ${defaultEnabled ? 'checked' : ''} class="sr-only peer">
          <div class="w-11 h-6 bg-black/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
        </label>
      </div>
    `.trim()
  }).join('\n')

  // Total and breakdown
  const breakdownHtml = showBreakdown ? `
    <div class="mt-6 p-4 rounded-xl bg-black/5" data-nb-calc-breakdown="1">
      <div class="text-sm ${toneMutedClass}" style="${mutedStyle}">Детализация:</div>
      <div data-nb-calc-breakdown-list="1" class="mt-2 space-y-1 text-sm"></div>
    </div>
  `.trim() : ''

  const ctaHtml = showCta ? renderCtaButton({ label: ctaLabel, link: ctaLink }) : ''

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `background:${escapeHtml(background)};padding-top:${paddingTop}px;padding-right:${paddingRight}px;padding-bottom:${paddingBottom}px;padding-left:${paddingLeft}px;`

  const calcScript = buildCalculatorScript(currency)

  return `
<section${anchorAttr} class="pricing-calculator-01" data-nb-calc="1" data-nb-calc-id="${blockId}" data-nb-calc-default-period="${escapeHtml(billingDefaultPeriodId)}" data-nb-calc-currency="${currency}" style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(contentWidth)}">
    <div class="max-w-3xl">
      <h2 class="nb-h1 ${toneTitleClass}" style="${titleStyle}--nb-font-size:clamp(1.6rem,2.4vw,2.4rem);line-height:1.1;letter-spacing:-0.02em;">${title}</h2>
      ${subtitle ? `<p class="nb-h2 mt-3 ${toneMutedClass}" style="${mutedStyle}--nb-font-size:clamp(1rem,1.15vw,1.15rem);line-height:1.6;">${subtitle}</p>` : ''}
    </div>

    <div class="mt-8 grid md:grid-cols-2 gap-8">
      <div>
        ${billingToggleHtml}
        ${itemsHtml}
      </div>
      <div>
        <div class="nb-surface border border-black/10 rounded-2xl p-6 sticky top-8">
          <div class="text-lg font-semibold ${toneTitleClass}" style="${titleStyle}">Итого</div>
          <div class="mt-4 text-3xl font-bold ${toneTitleClass}" style="${titleStyle}" data-nb-calc-total="1">0 ${currency}</div>
          ${breakdownHtml}
          ${ctaHtml ? `<div class="mt-6">${ctaHtml}</div>` : ''}
        </div>
      </div>
    </div>
  </div>
</section>
${calcScript}
  `.trim()
}

// ───────────────────────────────────────────────────────────────
// Inline Scripts for Pricing Interactivity
// ───────────────────────────────────────────────────────────────

function buildPricingPeriodSwitchScript() {
  return `
<script type="module">
(() => {
  const initPricing = (section) => {
    if (!section || section.__nbPricingInited) return;
    section.__nbPricingInited = true;

    const pricingId = section.getAttribute('data-nb-pricing-id');
    const defaultPeriod = section.getAttribute('data-nb-pricing-default') || 'monthly';
    let activePeriod = defaultPeriod;

    const toggleBtns = Array.from(section.querySelectorAll('[data-nb-pricing-period]'));
    const priceEls = Array.from(section.querySelectorAll('[data-nb-pricing-price]'));

    const setActive = (periodId) => {
      activePeriod = periodId;
      toggleBtns.forEach(btn => {
        const id = btn.getAttribute('data-nb-pricing-period');
        const isOn = id === periodId;
        btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
        const clsOn = btn.getAttribute('data-cls-on');
        const clsOff = btn.getAttribute('data-cls-off');
        if (clsOn && clsOff) btn.className = isOn ? clsOn : clsOff;
      });
      priceEls.forEach(el => {
        const id = el.getAttribute('data-nb-pricing-price');
        el.classList.toggle('hidden', id !== periodId);
      });
    };

    toggleBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        setActive(btn.getAttribute('data-nb-pricing-period'));
      });
    });

    setActive(activePeriod);
  };

  document.querySelectorAll('[data-nb-pricing]').forEach(initPricing);
  const mo = new MutationObserver(() => document.querySelectorAll('[data-nb-pricing]').forEach(initPricing));
  mo.observe(document.documentElement, { childList: true, subtree: true });
})();
</script>
  `.trim()
}

function buildPricingAccordionScript() {
  return `
<script type="module">
(() => {
  document.querySelectorAll('[aria-controls]').forEach(btn => {
    const panelId = btn.getAttribute('aria-controls');
    if (!panelId || !panelId.startsWith('pricing-panel-')) return;
    const panel = document.getElementById(panelId);
    if (!panel) return;
    
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const isExpanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', isExpanded ? 'false' : 'true');
      panel.classList.toggle('hidden', isExpanded);
      const icon = btn.querySelector('svg');
      if (icon) icon.style.transform = isExpanded ? '' : 'rotate(180deg)';
    });
  });
})();
</script>
  `.trim()
}

function buildCalculatorScript(currency) {
  return `
<script type="module">
(() => {
  const initCalc = (section) => {
    if (!section || section.__nbCalcInited) return;
    section.__nbCalcInited = true;

    const currency = section.getAttribute('data-nb-calc-currency') || '₽';
    let activePeriod = section.getAttribute('data-nb-calc-default-period') || 'oneTime';

    const periodBtns = Array.from(section.querySelectorAll('[data-nb-calc-period]'));
    const items = Array.from(section.querySelectorAll('[data-nb-calc-item]'));
    const totalEl = section.querySelector('[data-nb-calc-total]');
    const breakdownList = section.querySelector('[data-nb-calc-breakdown-list]');

    console.log('[NB Calc] Init:', { periodBtns: periodBtns.length, items: items.length, activePeriod });

    const formatMoney = (n) => {
      const s = String(Math.round(n)).replace(/\\B(?=(\\d{3})+(?!\\d))/g, ' ');
      return s + ' ' + currency;
    };

    const recalc = () => {
      let total = 0;
      const breakdown = [];

      items.forEach(item => {
        const kind = item.getAttribute('data-nb-calc-kind');
        const amountsRaw = item.getAttribute('data-nb-calc-amounts') || '{}';
        let amounts = {};
        try { amounts = JSON.parse(amountsRaw); } catch(e) { console.warn('[NB Calc] JSON parse error:', e); }
        const amountStr = amounts[activePeriod] || '0';
        const amount = parseFloat(amountStr) || 0;
        const titleEl = item.querySelector('[data-nb-calc-title]');
        const title = titleEl ? titleEl.textContent : 'Услуга';

        if (kind === 'toggle') {
          const checkbox = item.querySelector('[data-nb-calc-toggle]');
          if (checkbox && checkbox.checked) {
            total += amount;
            if (amount > 0) breakdown.push({ title, amount });
          }
        } else if (kind === 'qty') {
          const input = item.querySelector('[data-nb-calc-qty]');
          const qty = input ? parseInt(input.value, 10) || 0 : 0;
          const lineTotal = qty * amount;
          total += lineTotal;
          if (lineTotal > 0) breakdown.push({ title: title + ' × ' + qty, amount: lineTotal });
        }
      });

      console.log('[NB Calc] Recalc:', { total, activePeriod, breakdown: breakdown.length });

      if (totalEl) totalEl.textContent = formatMoney(total);
      if (breakdownList) {
        breakdownList.innerHTML = breakdown.length 
          ? breakdown.map(b => '<div class="flex justify-between"><span>' + b.title + '</span><span>' + formatMoney(b.amount) + '</span></div>').join('')
          : '<div class="text-slate/60">Выберите услуги</div>';
      }
    };

    // Period switching
    periodBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        activePeriod = btn.getAttribute('data-nb-calc-period');
        console.log('[NB Calc] Period switched to:', activePeriod);
        periodBtns.forEach(b => {
          const isOn = b === btn;
          b.setAttribute('aria-pressed', isOn ? 'true' : 'false');
          const clsOn = b.getAttribute('data-cls-on');
          const clsOff = b.getAttribute('data-cls-off');
          if (clsOn && clsOff) b.className = isOn ? clsOn : clsOff;
        });
        recalc();
      });
    });

    // Item events
    items.forEach(item => {
      const kind = item.getAttribute('data-nb-calc-kind');
      
      if (kind === 'toggle') {
        const checkbox = item.querySelector('[data-nb-calc-toggle]');
        if (checkbox) checkbox.addEventListener('change', recalc);
      } else if (kind === 'qty') {
        const input = item.querySelector('[data-nb-calc-qty]');
        const minusBtn = item.querySelector('[data-nb-calc-minus]');
        const plusBtn = item.querySelector('[data-nb-calc-plus]');
        
        if (input) {
          const min = parseInt(input.min, 10) || 0;
          const max = parseInt(input.max, 10) || 999;
          const step = parseInt(input.step, 10) || 1;
          
          input.addEventListener('input', recalc);
          
          if (minusBtn) minusBtn.addEventListener('click', () => {
            input.value = Math.max(min, parseInt(input.value, 10) - step);
            recalc();
          });
          
          if (plusBtn) plusBtn.addEventListener('click', () => {
            input.value = Math.min(max, parseInt(input.value, 10) + step);
            recalc();
          });
        }
      }
    });

    recalc();
  };

  document.querySelectorAll('[data-nb-calc]').forEach(initCalc);
  const mo = new MutationObserver(() => document.querySelectorAll('[data-nb-calc]').forEach(initCalc));
  mo.observe(document.documentElement, { childList: true, subtree: true });
})();
</script>
  `.trim()
}

// ───────────────────────────────────────────────────────────────
// Register exporters
// ───────────────────────────────────────────────────────────────

// Pricing cards
registerExporter('pricing-cards-01', renderPricingCards01)
registerExporter('pricing-cards-02', renderPricingCards01)

// Pricing simple table
registerExporter('pricing-simple-table-01', renderPricingSimpleTable01)
registerExporter('pricing-simple-table-02', renderPricingSimpleTable01)

// Pricing comparison table
registerExporter('pricing-table-01', renderPricingTable01)
registerExporter('pricing-table-02', renderPricingTable01)

// Pricing calculator
registerExporter('pricing-calculator-01', renderPricingCalculator01)

console.log('✓ Pricing exporters registered (7 blocks)')
