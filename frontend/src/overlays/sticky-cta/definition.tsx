import type { OverlayDefinition } from '../registry'
import { buildOverlayRootAttrs } from '../export'
import { buildCssVarsStyle } from '../design'

function escapeAttr(s: unknown) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function StickyCtaEditor({ data }: { data: any }) {
  const phoneLabel = String(data?.phoneLabel || 'Позвонить')
  const whatsappLabel = String(data?.whatsappLabel || 'WhatsApp')
  const bookLabel = String(data?.bookLabel || 'Записаться')

  return (
    <div className="w-full">
      <div className="rounded-xl border border-light-gray bg-white p-4 shadow-sm">
        <div className="text-xs text-slate mb-2">Превью Sticky CTA</div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="h-9 px-3 rounded-lg bg-night text-white text-sm inline-flex items-center">{phoneLabel}</div>
          <div className="h-9 px-3 rounded-lg bg-emerald-600 text-white text-sm inline-flex items-center">{whatsappLabel}</div>
          <div className="h-9 px-3 rounded-lg bg-pine text-white text-sm inline-flex items-center">{bookLabel}</div>
        </div>
        <div className="mt-3 text-xs text-slate">
          Показывается по триггерам (время/скролл) и скрывается при закрытии.
        </div>
      </div>
    </div>
  )
}

const StickyCtaOverlay: OverlayDefinition = {
  type: 'sticky-cta',
  title: 'Sticky CTA (бар снизу)',
  category: 'promo',
  availability: 'free',
  defaults: {
    showOnMobile: true,
    showOnDesktop: true,

    triggerAfterMs: 0,
    triggerScrollPercent: 15,

    closeable: true,

    phoneLabel: 'Позвонить',
    phoneLink: { kind: 'phone', href: 'tel:+7', target: '_self' },

    whatsappLabel: 'WhatsApp',
    whatsappLink: { kind: 'external', href: 'https://wa.me/', target: '_blank' },

    bookLabel: 'Записаться',
    bookLink: { kind: 'popup', href: '#nb-popup:lead', target: '_self' },

    // Design (consistent)
    panelBg: '#ffffff',
    panelBorder: 'rgba(0,0,0,.10)',

    primaryBg: '#2C5F2D',
    primaryText: '#ffffff',
    secondaryBg: '#0B1220',
    secondaryText: '#ffffff',
    accentBg: '#25D366',
    accentText: '#ffffff',

    // Legacy (kept for backward compatibility)
    bg: '#ffffff',
    border: 'rgba(0,0,0,.10)',
  },
  schema: {
    triggerAfterMs: {
      type: 'number',
      label: 'Показывать через (мс)',
      section: 'triggers',
      placeholder: '0',
      description: '0 = выключено. Например 3000 = показать через 3 секунды.',
    },
    triggerScrollPercent: {
      type: 'number',
      label: 'Показывать после скролла (%)',
      section: 'triggers',
      placeholder: '15',
      description: '0 = выключено. Например 20 = после 20% прокрутки.',
    },

    showOnMobile: { type: 'boolean', label: 'Показывать на мобильных', section: 'other' },
    showOnDesktop: { type: 'boolean', label: 'Показывать на десктопе', section: 'other' },

    closeable: { type: 'boolean', label: 'Можно закрыть', section: 'other' },

    phoneLabel: { type: 'text', label: 'Кнопка — Позвонить (текст)', section: 'buttons' },
    phoneLink: { type: 'link', label: 'Кнопка — Позвонить (ссылка)', section: 'buttons' },

    whatsappLabel: { type: 'text', label: 'Кнопка — WhatsApp (текст)', section: 'buttons' },
    whatsappLink: { type: 'link', label: 'Кнопка — WhatsApp (ссылка)', section: 'buttons' },

    bookLabel: { type: 'text', label: 'Кнопка — Записаться (текст)', section: 'buttons' },
    bookLink: { type: 'link', label: 'Кнопка — Записаться (ссылка)', section: 'buttons' },

    panelBg: { type: 'color', label: 'Фон панели', section: 'design' },
    panelBorder: { type: 'color', label: 'Граница панели', section: 'design' },

    primaryBg: { type: 'color', label: 'Кнопка “Записаться” — фон', section: 'design' },
    primaryText: { type: 'color', label: 'Кнопка “Записаться” — текст', section: 'design' },
    secondaryBg: { type: 'color', label: 'Кнопка “Позвонить” — фон', section: 'design' },
    secondaryText: { type: 'color', label: 'Кнопка “Позвонить” — текст', section: 'design' },
    accentBg: { type: 'color', label: 'Кнопка “WhatsApp” — фон', section: 'design' },
    accentText: { type: 'color', label: 'Кнопка “WhatsApp” — текст', section: 'design' },

    // Legacy (UI оставляем, но рекомендуем новые поля)
    bg: { type: 'color', label: 'Фон (legacy)', section: 'other' },
  },
  Editor: StickyCtaEditor,
  exportHtml: (data: any, ctx: { id: string }) => {
    const encoded = String((data && data.__encoded) || '')
    const rootAttrs = buildOverlayRootAttrs({ id: ctx.id, type: 'sticky-cta', encodedConfig: encoded })

    const panelBg = String(data?.panelBg || data?.bg || '#ffffff')
    const panelBorder = String(data?.panelBorder || data?.border || 'rgba(0,0,0,.10)')

    const primaryBg = String(data?.primaryBg || '#2C5F2D')
    const primaryText = String(data?.primaryText || '#ffffff')
    const secondaryBg = String(data?.secondaryBg || '#0B1220')
    const secondaryText = String(data?.secondaryText || '#ffffff')
    const accentBg = String(data?.accentBg || '#25D366')
    const accentText = String(data?.accentText || '#ffffff')

    const phoneLabel = escapeAttr(String(data?.phoneLabel || 'Позвонить'))
    const waLabel = escapeAttr(String(data?.whatsappLabel || 'WhatsApp'))
    const bookLabel = escapeAttr(String(data?.bookLabel || 'Записаться'))

    const phoneHref = escapeAttr(String(data?.phoneLink?.href || ''))
    const waHref = escapeAttr(String(data?.whatsappLink?.href || ''))
    const bookHref = escapeAttr(String(data?.bookLink?.href || ''))

    const waTarget = String(data?.whatsappLink?.target || '_self') === '_blank' ? '_blank' : '_self'

    const closeBtn = data?.closeable === false
      ? ''
      : `<button type="button" data-nb-sticky-close="1" aria-label="Закрыть" style="width:36px;height:36px;border-radius:12px;border:1px solid rgba(0,0,0,.10);background:rgba(255,255,255,.8);">✕</button>`

    return `
<div ${rootAttrs}${buildCssVarsStyle({
  '--nb-ov-panel-bg': panelBg,
  '--nb-ov-panel-border': panelBorder,
  '--nb-ov-btn-bg': primaryBg,
  '--nb-ov-btn-color': primaryText,
  '--nb-ov-btn2-bg': secondaryBg,
  '--nb-ov-btn2-color': secondaryText,
  '--nb-ov-accent-bg': accentBg,
  '--nb-ov-accent-color': accentText,
})} class="hidden fixed left-0 right-0 bottom-0 z-[9997]" data-nb-sticky-cta="1">
  <div class="px-3 pb-3 pt-2" style="background:var(--nb-ov-panel-bg);border-top:1px solid var(--nb-ov-panel-border);backdrop-filter:blur(10px);">
    <div style="max-width:1100px;margin:0 auto;display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
      ${phoneHref ? `<a href="${phoneHref}" class="nb-sticky-btn nb-sticky-btn--secondary">${phoneLabel}</a>` : ''}
      ${waHref ? `<a href="${waHref}" target="${waTarget}" rel="${waTarget === '_blank' ? 'noopener noreferrer' : ''}" class="nb-sticky-btn nb-sticky-btn--accent">${waLabel}</a>` : ''}
      ${bookHref ? `<a href="${bookHref}" class="nb-sticky-btn nb-sticky-btn--primary">${bookLabel}</a>` : ''}
      <div style="margin-left:auto;display:flex;align-items:center;gap:10px;">
        ${closeBtn}
      </div>
    </div>
  </div>
  <style>
    [data-nb-overlay-type="sticky-cta"] .nb-sticky-btn{height:44px;padding:0 14px;border-radius:14px;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;font:600 14px/1 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;border:1px solid rgba(0,0,0,.08)}
    [data-nb-overlay-type="sticky-cta"] .nb-sticky-btn--primary{background:var(--nb-ov-btn-bg, var(--button-bg,#2C5F2D));color:var(--nb-ov-btn-color, var(--button-color,#fff));border-color:rgba(44,95,45,.25)}
    [data-nb-overlay-type="sticky-cta"] .nb-sticky-btn--secondary{background:var(--nb-ov-btn2-bg,#0B1220);color:var(--nb-ov-btn2-color,#fff);border-color:rgba(11,18,32,.2)}
    [data-nb-overlay-type="sticky-cta"] .nb-sticky-btn--accent{background:var(--nb-ov-accent-bg,#25D366);color:var(--nb-ov-accent-color,#fff);border-color:rgba(37,211,102,.3)}
  </style>
</div>
`.trim()
  },
}

export default StickyCtaOverlay
