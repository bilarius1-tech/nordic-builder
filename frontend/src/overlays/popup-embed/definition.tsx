import { useMemo, useState } from 'react'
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

function hashString(s: string): string {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return String(h)
}

function buildSandboxSrcDoc(embedHtml: string): string {
  // Important: we intentionally inject raw embedHtml here to let it execute,
  // but only inside a sandboxed iframe (no same-origin access).
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <base target="_blank" />
    <style>
      html,body{margin:0;padding:0;height:100%;background:#fff;}
      /* Keep embeds readable inside a constrained panel */
      iframe{max-width:100% !important;}
    </style>
  </head>
  <body>
    ${embedHtml}
  </body>
</html>`
}

function PopupEmbedEditor({ data }: { data: any }) {
  const title = String(data?.title || 'Форма')
  const text = String(data?.text || 'Вставьте код формы (script/iframe).')

  const panelBg = cssColorWithOpacity(data?.panelBg, data?.panelBgOpacity, '#ffffff', 1)
  const titleColor = String(data?.titleColor || '#0B1220')
  const textColor = String(data?.textColor || '#64748b')

  const hasCode = !!String(data?.embedHtml || '').trim()

  const previewEnabled = data?.previewEnabled !== false
  const embedHtml = String(data?.embedHtml || '')

  const embedHDesktop = parseInt(String(data?.embedHeightDesktop || '520'), 10)
  const previewHeight = isFinite(embedHDesktop) ? embedHDesktop : 520

  const [reloadNonce, setReloadNonce] = useState(0)
  const srcDoc = useMemo(() => buildSandboxSrcDoc(embedHtml), [embedHtml])
  const iframeKey = useMemo(() => `${reloadNonce}:${hashString(embedHtml)}`, [reloadNonce, embedHtml])

  return (
    <div className="w-full">
      <div className="rounded-xl border border-light-gray bg-white p-4 shadow-sm">
        <div className="text-xs text-slate mb-2">Превью Popup (вставка кода)</div>
        <div className="mt-2 rounded-2xl border border-light-gray p-4" style={{ background: panelBg }}>
          <div className="text-sm font-semibold" style={{ color: titleColor }}>
            {title}
          </div>
          <div className="text-sm mt-2" style={{ color: textColor }}>
            {text}
          </div>
          <div className="mt-3 text-xs text-slate">
            {hasCode
              ? previewEnabled
                ? 'Live-предпросмотр включён — код исполняется в sandbox-iframe (без доступа к админке/сайту).'
                : 'Код добавлен, но live-предпросмотр выключен.'
              : 'Код пока пустой.'}
          </div>

          {hasCode && previewEnabled ? (
            <div className="mt-3">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-slate">Результат исполнения</div>
                <button
                  type="button"
                  className="px-3 py-1.5 text-xs rounded-lg border border-light-gray bg-white hover:bg-slate-50"
                  onClick={() => setReloadNonce((x) => x + 1)}
                >
                  Перезапустить
                </button>
              </div>
              <div className="mt-2 rounded-xl overflow-hidden border border-light-gray bg-white">
                <iframe
                  key={iframeKey}
                  title="Embed preview"
                  sandbox="allow-scripts allow-forms allow-popups allow-modals"
                  referrerPolicy="no-referrer"
                  srcDoc={srcDoc}
                  className="w-full"
                  style={{ height: `${previewHeight}px` }}
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

const PopupEmbedOverlay: OverlayDefinition = {
  type: 'popup-embed',
  title: 'Popup: форма / любой код',
  category: 'promo',
  availability: 'free',
  defaults: {
    title: 'Оставьте заявку',
    text: 'Заполните форму — мы свяжемся с вами.',

    previewEnabled: true,

    // Any raw HTML (script/iframe)
    embedHtml:
      '<script src="https://forms.yandex.ru/_static/embed.js"></script>\n<iframe src="https://forms.yandex.ru/u/69765fdd6d2d737e6e0b6335?iframe=1" frameborder="0" name="ya-form-69765fdd6d2d737e6e0b6335" width="650"></iframe>',

    autoOpenMs: 0,
    autoOpenScrollPercent: 0,
    autoOpenExitIntent: false,
    autoOpenExitIntentPriority: 0,
    autoOnce: true,

    showOnMobile: true,
    showOnDesktop: true,

    maxWidthDesktop: '800',
    maxWidthMobile: '92',

    embedHeightDesktop: '520',
    embedHeightMobile: '520',

    // Design
    backdropColor: '#000000',
    backdropOpacity: '0.55',
    panelBg: '#ffffff',
    panelBgOpacity: '1',
    titleColor: '#0B1220',
    textColor: '#64748b',
  },
  schema: {
    title: { type: 'text', label: 'Заголовок', section: 'main' },
    text: { type: 'textarea', label: 'Текст (опционально)', section: 'main', rows: 3 },
    previewEnabled: {
      type: 'boolean',
      label: 'Live-предпросмотр: исполнять код в админке (sandbox)',
      section: 'main',
      description:
        'Код запускается в изолированном iframe: нет доступа к админке/сайту. Полезно, чтобы сразу видеть реальную форму без публикации.',
    },
    embedHtml: {
      type: 'textarea',
      label: 'Код формы (HTML)',
      section: 'main',
      rows: 8,
      description:
        'Можно вставить любой код (script/iframe). В экспорте попадёт как есть. В предпросмотре «как на сайте» будет видно результат.',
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
      description: 'Работает на десктопе (курсор уходит за верхний край окна).',
    },
    autoOpenExitIntentPriority: {
      type: 'number',
      label: 'Exit-intent — приоритет окна',
      section: 'triggers',
      placeholder: '0',
      description: 'Если включено у нескольких попапов — откроется попап с максимальным приоритетом.',
    },
    autoOnce: {
      type: 'boolean',
      label: 'Авто-показ только один раз',
      section: 'triggers',
      description: 'Сохраняется в localStorage. Ручное открытие по ссылке всегда работает.',
    },

    showOnMobile: { type: 'boolean', label: 'Показывать на мобильных', section: 'other' },
    showOnDesktop: { type: 'boolean', label: 'Показывать на десктопе', section: 'other' },

    maxWidthDesktop: {
      type: 'select',
      label: 'Ширина окна (десктоп)',
      section: 'other',
      options: [
        { label: '520px', value: '520' },
        { label: '640px', value: '640' },
        { label: '800px', value: '800' },
        { label: '980px', value: '980' },
      ],
    },
    maxWidthMobile: {
      type: 'select',
      label: 'Ширина окна (моб.)',
      section: 'other',
      options: [
        { label: '92vw', value: '92' },
        { label: '96vw', value: '96' },
        { label: '100vw', value: '100' },
      ],
      description: 'Значение в vw (проценты ширины экрана).',
    },
    embedHeightDesktop: {
      type: 'select',
      label: 'Высота формы (десктоп)',
      section: 'other',
      options: [
        { label: '420px', value: '420' },
        { label: '520px', value: '520' },
        { label: '640px', value: '640' },
        { label: '720px', value: '720' },
      ],
    },
    embedHeightMobile: {
      type: 'select',
      label: 'Высота формы (моб.)',
      section: 'other',
      options: [
        { label: '420px', value: '420' },
        { label: '520px', value: '520' },
        { label: '640px', value: '640' },
        { label: '720px', value: '720' },
      ],
    },

    backdropColor: { type: 'color', label: 'Фон затемнения', section: 'design' },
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
    panelBg: { type: 'color', label: 'Фон окна', section: 'design' },
    panelBgOpacity: {
      type: 'select',
      label: 'Прозрачность окна',
      section: 'design',
      options: [
        { label: '1.00', value: '1' },
        { label: '0.95', value: '0.95' },
        { label: '0.90', value: '0.90' },
      ],
    },
    titleColor: { type: 'color', label: 'Цвет заголовка', section: 'design' },
    textColor: { type: 'color', label: 'Цвет текста', section: 'design' },
  },
  Editor: PopupEmbedEditor,
  exportHtml: (data: any, ctx: { id: string }) => {
    const encoded = String((data && data.__encoded) || '')
    const rootAttrs = buildOverlayRootAttrs({ id: ctx.id, type: 'popup-embed', encodedConfig: encoded })

    const backdrop = cssColorWithOpacity(data?.backdropColor, data?.backdropOpacity, '#000000', 0.55)
    const panelBg = cssColorWithOpacity(data?.panelBg, data?.panelBgOpacity, '#ffffff', 1)

    const titleColor = String(data?.titleColor || '#0B1220')
    const textColor = String(data?.textColor || '#64748b')

    const title = nl2br(data?.title)
    const text = nl2br(data?.text)

    const maxDesktop = parseInt(String(data?.maxWidthDesktop || '800'), 10)
    const maxMobileVw = parseInt(String(data?.maxWidthMobile || '92'), 10)
    const embedHDesktop = parseInt(String(data?.embedHeightDesktop || '520'), 10)
    const embedHMobile = parseInt(String(data?.embedHeightMobile || '520'), 10)

    const raw = String(data?.embedHtml || '')

    return `
<div ${rootAttrs}${buildCssVarsStyle({
      '--nb-ov-embed-h-desktop': String(isFinite(embedHDesktop) ? embedHDesktop : 520) + 'px',
      '--nb-ov-embed-h-mobile': String(isFinite(embedHMobile) ? embedHMobile : 520) + 'px',
    })} class="hidden fixed inset-0 z-[9998]" data-nb-popup="1">
  <div data-nb-popup-backdrop="1" class="absolute inset-0" style="background:${escapeHtml(backdrop)};"></div>
  <div class="absolute inset-0 flex items-center justify-center p-4">
    <div class="relative w-full nb-popup-embed-panel" style="max-width:${escapeHtml(String(isFinite(maxDesktop) ? maxDesktop : 800))}px;">
      <div class="rounded-2xl" style="background:${escapeHtml(panelBg)};box-shadow:0 18px 60px rgba(0,0,0,.28);border:1px solid rgba(0,0,0,.08);">
        <button type="button" data-nb-popup-close="1" aria-label="Закрыть" class="absolute right-3 top-3" style="width:36px;height:36px;border-radius:10px;border:1px solid rgba(0,0,0,.12);background:rgba(255,255,255,.9);">✕</button>
        <div class="p-5">
          ${title ? `<div style="color:${escapeHtml(titleColor)};font:700 18px/1.25 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;">${title}</div>` : ''}
          ${text ? `<div class="mt-2" style="color:${escapeHtml(textColor)};font:400 14px/1.55 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;">${text}</div>` : ''}
          <div class="mt-3 nb-embed" style="border-radius:14px;overflow:hidden;border:1px solid rgba(0,0,0,.08);background:#fff;">
            ${raw}
          </div>
        </div>
      </div>
      <style>
        [data-nb-overlay-type="popup-embed"] .nb-embed iframe{width:100% !important;max-width:100% !important;border:0 !important;display:block;}
        [data-nb-overlay-type="popup-embed"] .nb-embed iframe{height:var(--nb-ov-embed-h-desktop, 520px) !important;}
        @media (max-width: 767px){
          [data-nb-overlay-type="popup-embed"] .nb-popup-embed-panel{max-width:${escapeHtml(String(isFinite(maxMobileVw) ? maxMobileVw : 92))}vw !important;}
          [data-nb-overlay-type="popup-embed"] .nb-embed iframe{height:var(--nb-ov-embed-h-mobile, 520px) !important;}
        }
      </style>
    </div>
  </div>
</div>
`.trim()
  },
}

export default PopupEmbedOverlay
