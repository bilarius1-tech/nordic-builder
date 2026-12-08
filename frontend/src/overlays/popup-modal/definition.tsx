import type { OverlayDefinition } from '../registry'
import { buildOverlayRootAttrs } from '../export'
import { buildCssVarsStyle, cssColorWithOpacity } from '../design'

function escapeHtml(s: unknown) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function nl2br(s: unknown) {
  const t = String(s ?? '').trim()
  if (!t) return ''
  return escapeHtml(t).replace(/\n/g, '<br/>')
}

// cssColorWithOpacity is shared in ../design

function PopupModalEditor({ data }: { data: any }) {
  const title = String(data?.title || 'Всплывающее окно')
  const text = String(data?.text || 'Текст…')

  const panelBg = cssColorWithOpacity(data?.panelBg, data?.panelBgOpacity, '#ffffff', 1)
  const titleColor = String(data?.titleColor || '#0B1220')
  const textColor = String(data?.textColor || '#64748b')

  const primaryBg = String(data?.primaryBg || '#2C5F2D')
  const primaryText = String(data?.primaryText || '#ffffff')
  const secondaryBg = String(data?.secondaryBg || '#F1F5F9')
  const secondaryText = String(data?.secondaryText || '#0B1220')
  const secondaryBorder = String(data?.secondaryBorder || '#CBD5E1')

  const showPrimaryButton = data?.showPrimaryButton !== false
  const showSecondaryButton = data?.showSecondaryButton !== false

  return (
    <div className="w-full">
      <div className="rounded-xl border border-light-gray bg-white p-4 shadow-sm">
        <div className="text-xs text-slate mb-2">Превью Popup</div>
        <div className="mt-2 rounded-2xl border border-light-gray p-4" style={{ background: panelBg }}>
          <div className="text-sm font-semibold" style={{ color: titleColor }}>
            {title}
          </div>
          <div className="text-sm mt-2 line-clamp-3" style={{ color: textColor }}>
            {text}
          </div>
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            {showPrimaryButton ? (
              <div className="h-9 px-3 rounded-lg text-sm inline-flex items-center" style={{ background: primaryBg, color: primaryText }}>
                CTA
              </div>
            ) : null}
            {showSecondaryButton ? (
              <div
                className="h-9 px-3 rounded-lg text-sm inline-flex items-center"
                style={{ background: secondaryBg, color: secondaryText, border: `1px solid ${secondaryBorder}` }}
              >
                Вторичная
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

const PopupModalOverlay: OverlayDefinition = {
  type: 'popup-modal',
  title: 'Popup (всплывающее окно)',
  category: 'promo',
  availability: 'free',
  defaults: {
    title: 'Оставьте заявку',
    text: 'Мы свяжемся с вами и ответим на вопросы.',
    primaryLabel: 'Написать в WhatsApp',
    primaryLink: { kind: 'external', href: 'https://wa.me/', target: '_blank' },
    showPrimaryButton: true,
    secondaryLabel: 'Позвонить',
    secondaryLink: { kind: 'phone', href: 'tel:+7', target: '_self' },
    showSecondaryButton: true,
    embedUrl: '',

    autoOpenMs: 0,
    autoOpenScrollPercent: 0,
    autoOpenExitIntent: false,
    autoOpenExitIntentPriority: 0,
    autoOnce: true,

    showOnMobile: true,
    showOnDesktop: true,

    maxWidth: '520',

    // Design
    backdropColor: '#000000',
    backdropOpacity: '0.55',
    panelBg: '#ffffff',
    panelBgOpacity: '1',
    titleColor: '#0B1220',
    textColor: '#64748b',
    primaryBg: '#2C5F2D',
    primaryText: '#ffffff',
    secondaryBg: '#F1F5F9',
    secondaryText: '#0B1220',
    secondaryBorder: '#CBD5E1',
  },
  schema: {
    title: { type: 'text', label: 'Заголовок', section: 'main' },
    text: { type: 'textarea', label: 'Текст', section: 'main', rows: 4 },
    embedUrl: {
      type: 'text',
      label: 'Embed URL (iframe)',
      section: 'main',
      placeholder: 'https://forms.yandex.ru/u/....../?iframe=1',
      description: 'Опционально. Если задан URL, в окне появится iframe (например Яндекс.Формы).',
    },

    primaryLabel: {
      type: 'text',
      label: 'Кнопка 1 — текст',
      section: 'buttons',
      showIf: (data: any) => data?.showPrimaryButton !== false,
    },
    showPrimaryButton: { type: 'boolean', label: 'Кнопка 1 — показывать', section: 'buttons' },
    primaryLink: {
      type: 'link',
      label: 'Кнопка 1 — ссылка',
      section: 'buttons',
      allowedKinds: ['external', 'internal', 'scroll', 'phone', 'email'],
      showIf: (data: any) => data?.showPrimaryButton !== false,
    },

    secondaryLabel: {
      type: 'text',
      label: 'Кнопка 2 — текст',
      section: 'buttons',
      showIf: (data: any) => data?.showSecondaryButton !== false,
    },
    showSecondaryButton: { type: 'boolean', label: 'Кнопка 2 — показывать', section: 'buttons' },
    secondaryLink: {
      type: 'link',
      label: 'Кнопка 2 — ссылка',
      section: 'buttons',
      allowedKinds: ['external', 'internal', 'scroll', 'phone', 'email'],
      showIf: (data: any) => data?.showSecondaryButton !== false,
    },

    autoOpenMs: {
      type: 'number',
      label: 'Авто-показ через (мс)',
      section: 'triggers',
      placeholder: '0',
      description: '0 = выключено. Например 5000 = показать через 5 секунд.',
    },
    autoOpenScrollPercent: {
      type: 'number',
      label: 'Авто-показ после скролла (%)',
      section: 'triggers',
      placeholder: '0',
      description: '0 = выключено. Например 25 = показать после 25% прокрутки.',
    },
    autoOpenExitIntent: {
      type: 'boolean',
      label: 'Авто-показ при попытке уйти (exit-intent)',
      section: 'triggers',
      description: 'Работает на десктопе (курсор уходит за верхний край окна). Учитывает настройку “Авто-показ только один раз”.',
    },
    autoOpenExitIntentPriority: {
      type: 'number',
      label: 'Exit-intent — приоритет окна',
      section: 'triggers',
      placeholder: '0',
      description: 'Если включено exit-intent у нескольких попапов, откроется попап с максимальным приоритетом (число больше = важнее).',
    },
    autoOnce: {
      type: 'boolean',
      label: 'Авто-показ только один раз',
      section: 'triggers',
      description: 'Сохраняется в localStorage. Ручное открытие по ссылке всегда работает.',
    },

    showOnMobile: { type: 'boolean', label: 'Показывать на мобильных', section: 'other' },
    showOnDesktop: { type: 'boolean', label: 'Показывать на десктопе', section: 'other' },

    maxWidth: {
      type: 'select',
      label: 'Ширина окна',
      section: 'other',
      options: [
        { label: '440px (узкое)', value: '440' },
        { label: '520px (среднее)', value: '520' },
        { label: '640px (широкое)', value: '640' },
        { label: '800px (очень широкое)', value: '800' },
      ],
    },

    backdropColor: {
      type: 'color',
      label: 'Фон затемнения (overlay)',
      section: 'design',
    },
    backdropOpacity: {
      type: 'select',
      label: 'Прозрачность затемнения',
      section: 'design',
      options: [
        { label: '0.20', value: '0.20' },
        { label: '0.35', value: '0.35' },
        { label: '0.45', value: '0.45' },
        { label: '0.55', value: '0.55' },
        { label: '0.65', value: '0.65' },
        { label: '0.80', value: '0.80' },
      ],
    },
    panelBg: {
      type: 'color',
      label: 'Фон окна',
      section: 'design',
    },
    panelBgOpacity: {
      type: 'select',
      label: 'Прозрачность окна',
      section: 'design',
      options: [
        { label: '1.00', value: '1' },
        { label: '0.95', value: '0.95' },
        { label: '0.90', value: '0.90' },
        { label: '0.85', value: '0.85' },
        { label: '0.80', value: '0.80' },
      ],
      description: 'Работает корректно для HEX-цветов (например #ffffff). Для сложных цветов используйте фон без прозрачности.',
    },
    titleColor: {
      type: 'color',
      label: 'Цвет заголовка',
      section: 'design',
    },
    textColor: {
      type: 'color',
      label: 'Цвет текста',
      section: 'design',
    },
    primaryBg: {
      type: 'color',
      label: 'Кнопка 1 — фон',
      section: 'design',
    },
    primaryText: {
      type: 'color',
      label: 'Кнопка 1 — текст',
      section: 'design',
    },
    secondaryBg: {
      type: 'color',
      label: 'Кнопка 2 — фон',
      section: 'design',
    },
    secondaryText: {
      type: 'color',
      label: 'Кнопка 2 — текст',
      section: 'design',
    },
    secondaryBorder: {
      type: 'color',
      label: 'Кнопка 2 — рамка',
      section: 'design',
    },
  },
  Editor: PopupModalEditor,
  exportHtml: (data: any, ctx: { id: string }) => {
    const encoded = String((data && data.__encoded) || '')
    const rootAttrs = buildOverlayRootAttrs({ id: ctx.id, type: 'popup-modal', encodedConfig: encoded })

    const maxWidth = String(data?.maxWidth || '520')

    const backdrop = cssColorWithOpacity(data?.backdropColor, data?.backdropOpacity, '#000000', 0.55)
    const panelBg = cssColorWithOpacity(data?.panelBg, data?.panelBgOpacity, '#ffffff', 1)

    const titleColor = String(data?.titleColor || '#0B1220')
    const textColor = String(data?.textColor || '#64748b')

    const primaryBg = String(data?.primaryBg || '#2C5F2D')
    const primaryText = String(data?.primaryText || '#ffffff')
    const secondaryBg = String(data?.secondaryBg || '#F1F5F9')
    const secondaryText = String(data?.secondaryText || '#0B1220')
    const secondaryBorder = String(data?.secondaryBorder || '#CBD5E1')

    const title = nl2br(data?.title)
    const text = nl2br(data?.text)

    const primaryLabel = escapeHtml(String(data?.primaryLabel || 'Открыть'))
    const secondaryLabel = escapeHtml(String(data?.secondaryLabel || 'Закрыть'))

    const showPrimaryButton = data?.showPrimaryButton !== false && !!String(data?.primaryLabel || '').trim()
    const showSecondaryButton = data?.showSecondaryButton !== false && !!String(data?.secondaryLabel || '').trim()

    // Buttons use links as-is; runtime also supports popup-links via #nb-popup:<id>
    const primaryHref = escapeHtml(String(data?.primaryLink?.href || '#'))
    const primaryTarget = String(data?.primaryLink?.target || '_self') === '_blank' ? '_blank' : '_self'

    const secondaryHref = escapeHtml(String(data?.secondaryLink?.href || '#'))
    const secondaryTarget = String(data?.secondaryLink?.target || '_self') === '_blank' ? '_blank' : '_self'

    const embedUrl = String(data?.embedUrl || '').trim()
    const iframe = embedUrl
      ? `<div class="mt-3" style="border-radius:14px;overflow:hidden;border:1px solid rgba(0,0,0,.08);">
  <iframe src="${escapeHtml(embedUrl)}" style="width:100%;height:520px;border:0;" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
</div>`
      : ''

    const buttons =
      showPrimaryButton || showSecondaryButton
        ? `<div class="mt-4 flex flex-wrap gap-2">
${
  showPrimaryButton
    ? `  <a href="${primaryHref}" target="${escapeHtml(primaryTarget)}" rel="${primaryTarget === '_blank' ? 'noopener noreferrer' : ''}" class="nb-popup-btn nb-popup-btn--primary">${primaryLabel}</a>`
    : ''
}
${
  showSecondaryButton
    ? `  <a href="${secondaryHref}" target="${escapeHtml(secondaryTarget)}" rel="${secondaryTarget === '_blank' ? 'noopener noreferrer' : ''}" class="nb-popup-btn nb-popup-btn--secondary">${secondaryLabel}</a>`
    : ''
}
</div>`
        : ''

    return `
<div ${rootAttrs}${buildCssVarsStyle({
  '--nb-ov-btn-bg': primaryBg,
  '--nb-ov-btn-color': primaryText,
  '--nb-ov-btn2-bg': secondaryBg,
  '--nb-ov-btn2-color': secondaryText,
  '--nb-ov-btn2-border': secondaryBorder,
})} class="hidden fixed inset-0 z-[9998]" data-nb-popup="1">
  <div data-nb-popup-backdrop="1" class="absolute inset-0" style="background:${escapeHtml(backdrop)};"></div>
  <div class="absolute inset-0 flex items-center justify-center p-4">
    <div class="relative w-full" style="max-width:${escapeHtml(maxWidth)}px;">
      <div class="rounded-2xl" style="background:${escapeHtml(panelBg)};box-shadow:0 18px 60px rgba(0,0,0,.28);border:1px solid rgba(0,0,0,.08);">
        <button type="button" data-nb-popup-close="1" aria-label="Закрыть" class="absolute right-3 top-3" style="width:36px;height:36px;border-radius:10px;border:1px solid rgba(0,0,0,.12);background:rgba(255,255,255,.9);">✕</button>
        <div class="p-5">
          ${title ? `<div style="color:${escapeHtml(titleColor)};font:700 18px/1.25 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;">${title}</div>` : ''}
          ${text ? `<div class="mt-2" style="color:${escapeHtml(textColor)};font:400 14px/1.55 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;">${text}</div>` : ''}
          ${iframe}
          ${buttons}
        </div>
      </div>
      <style>
        [data-nb-overlay-type="popup-modal"] .nb-popup-btn{display:inline-flex;align-items:center;justify-content:center;height:44px;padding:0 16px;border-radius:14px;text-decoration:none;font:600 14px/1 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;}
        [data-nb-overlay-type="popup-modal"] .nb-popup-btn--primary{background:var(--nb-ov-btn-bg, var(--button-bg, #2C5F2D));color:var(--nb-ov-btn-color, var(--button-color, #fff));}
        [data-nb-overlay-type="popup-modal"] .nb-popup-btn--secondary{background:var(--nb-ov-btn2-bg, rgba(2,6,23,.06));color:var(--nb-ov-btn2-color, #0B1220);border:1px solid var(--nb-ov-btn2-border, rgba(0,0,0,.10));}
      </style>
    </div>
  </div>
</div>
`.trim()
  },
}

export default PopupModalOverlay
