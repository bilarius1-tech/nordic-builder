import type { OverlayDefinition } from '../registry'
import { buildOverlayRootAttrs } from '../export'
import { buildCssVarsStyle } from '../design'

function CookieBarEditor({ data }: { data: any }) {
  const text = String(data?.text || 'Мы используем cookies для улучшения работы сайта.')
  const okLabel = String(data?.okLabel || 'Ок')
  const settingsLabel = String(data?.settingsLabel || 'Настроить')

  return (
    <div className="w-full">
      <div className="rounded-xl border border-light-gray bg-white p-4 shadow-sm">
        <div className="text-xs text-slate mb-2">Превью Cookie/Policy bar</div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-night">{text}</div>
          <div className="flex items-center gap-2">
            <button type="button" className="px-3 py-2 rounded-lg bg-pine text-white text-sm">
              {okLabel}
            </button>
            <button type="button" className="px-3 py-2 rounded-lg border border-light-gray text-night text-sm">
              {settingsLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

const CookieBarOverlay: OverlayDefinition = {
  type: 'cookie-bar',
  title: 'Cookie / Policy bar',
  category: 'consent',
  availability: 'free',
  defaults: {
    text: 'Мы используем cookies для улучшения работы сайта.',
    okLabel: 'Ок',
    settingsLabel: 'Настроить',
    saveLabel: 'Сохранить',
    policyUrl: '/policy/',
    consentVersion: 'v1',
    theme: 'light',
    analyticsEnabledByDefault: false,
    marketingEnabledByDefault: false,

    // Design (minimal + consistent)
    panelBg: '#ffffff',
    panelText: '#0B1220',
    buttonBg: '#2C5F2D',
    buttonText: '#ffffff',
    button2Bg: '#ffffff',
    button2Text: '#0B1220',
    button2Border: 'rgba(0,0,0,.18)',
  },
  schema: {
    text: {
      type: 'textarea',
      label: 'Текст',
      rows: 3,
      section: 'content',
    },
    policyUrl: {
      type: 'link',
      label: 'Ссылка на политику',
      section: 'links',
      placeholder: '/policy/',
      description: 'Откроется при клике на ссылку в панели настроек (если показывать ссылку).',
    },
    okLabel: {
      type: 'text',
      label: 'Кнопка “Ок”',
      section: 'content',
    },
    settingsLabel: {
      type: 'text',
      label: 'Кнопка “Настроить”',
      section: 'content',
    },
    saveLabel: {
      type: 'text',
      label: 'Кнопка “Сохранить” (в настройках)',
      section: 'content',
    },
    theme: {
      type: 'select',
      label: 'Тема',
      section: 'other',
      options: [
        { label: 'Светлая', value: 'light' },
        { label: 'Тёмная', value: 'dark' },
      ],
    },
    consentVersion: {
      type: 'text',
      label: 'Версия согласия (сброс при изменении)',
      section: 'other',
      placeholder: 'v1',
      description: 'Если поменять версию, бар снова появится у пользователей.',
    },
    analyticsEnabledByDefault: {
      type: 'boolean',
      label: 'Аналитика включена по умолчанию',
      section: 'other',
    },
    marketingEnabledByDefault: {
      type: 'boolean',
      label: 'Маркетинг включен по умолчанию',
      section: 'other',
    },

    panelBg: {
      type: 'color',
      label: 'Дизайн — фон панели',
      section: 'design',
    },
    panelText: {
      type: 'color',
      label: 'Дизайн — цвет текста',
      section: 'design',
    },
    buttonBg: {
      type: 'color',
      label: 'Кнопка “Ок” — фон',
      section: 'design',
    },
    buttonText: {
      type: 'color',
      label: 'Кнопка “Ок” — текст',
      section: 'design',
    },
    button2Bg: {
      type: 'color',
      label: 'Кнопка “Настроить” — фон',
      section: 'design',
    },
    button2Text: {
      type: 'color',
      label: 'Кнопка “Настроить” — текст',
      section: 'design',
    },
    button2Border: {
      type: 'color',
      label: 'Кнопка “Настроить” — рамка',
      section: 'design',
    },
  },
  Editor: CookieBarEditor,
  exportHtml: (data: any, ctx: { id: string }) => {
    const theme = String(data?.theme || 'light')
    const encoded = String((data && data.__encoded) || '')

    const rootAttrs = buildOverlayRootAttrs({ id: ctx.id, type: 'cookie-bar', encodedConfig: encoded })

    const base = theme === 'dark'
      ? 'bg-night text-white border-white/10'
      : 'bg-white text-night border-light-gray'

    // Prefer explicit design colors if present, otherwise fall back to theme defaults.
    const panelBg = String(data?.panelBg || (theme === 'dark' ? '#0B1220' : '#ffffff'))
    const panelText = String(data?.panelText || (theme === 'dark' ? '#ffffff' : '#0B1220'))
    const btnBg = String(data?.buttonBg || '#2C5F2D')
    const btnText = String(data?.buttonText || '#ffffff')
    const btn2Bg = String(data?.button2Bg || (theme === 'dark' ? 'rgba(255,255,255,.08)' : '#ffffff'))
    const btn2Text = String(data?.button2Text || (theme === 'dark' ? 'rgba(255,255,255,.9)' : '#0B1220'))
    const btn2Border = String(data?.button2Border || (theme === 'dark' ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.18)'))

    return `
<div ${rootAttrs}${buildCssVarsStyle({
  '--nb-ov-panel-bg': panelBg,
  '--nb-ov-panel-color': panelText,
  '--nb-ov-btn-bg': btnBg,
  '--nb-ov-btn-color': btnText,
  '--nb-ov-btn2-bg': btn2Bg,
  '--nb-ov-btn2-color': btn2Text,
  '--nb-ov-btn2-border': btn2Border,
})} class="hidden fixed inset-x-0 bottom-0 z-[9998]">
  <div class="${base} border-t" style="background:var(--nb-ov-panel-bg);color:var(--nb-ov-panel-color);">
    <div class="max-w-[1200px] mx-auto px-4 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="text-sm leading-relaxed">${String(data?.text || '').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div>
      <div class="flex items-center gap-2">
        <button type="button" data-nb-cookie-ok class="px-3 py-2 rounded-lg text-sm" style="background:var(--nb-ov-btn-bg);color:var(--nb-ov-btn-color);">${String(data?.okLabel || 'Ок').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</button>
        <button type="button" data-nb-cookie-settings class="px-3 py-2 rounded-lg text-sm" style="background:var(--nb-ov-btn2-bg);color:var(--nb-ov-btn2-color);border:1px solid var(--nb-ov-btn2-border);">${String(data?.settingsLabel || 'Настроить').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</button>
      </div>
    </div>
    <div data-nb-cookie-panel class="hidden border-t ${theme === 'dark' ? 'border-white/10' : 'border-light-gray'}">
      <div class="max-w-[1200px] mx-auto px-4 py-4">
        <div class="text-xs ${theme === 'dark' ? 'text-white/70' : 'text-slate'} mb-3">Настройки cookies</div>
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-col gap-2">
            <label class="flex items-center gap-2 text-sm">
              <input type="checkbox" data-nb-cookie-analytics class="h-4 w-4" />
              <span>Аналитика</span>
            </label>
            <label class="flex items-center gap-2 text-sm">
              <input type="checkbox" data-nb-cookie-marketing class="h-4 w-4" />
              <span>Маркетинг</span>
            </label>
            ${data?.policyUrl ? `<a data-nb-cookie-policy class="text-sm underline underline-offset-2 ${theme === 'dark' ? 'text-white/80' : 'text-night'}" href="${String(data?.policyUrl).replace(/"/g,'&quot;')}">Политика</a>` : ''}
          </div>
          <div class="flex items-center gap-2">
            <button type="button" data-nb-cookie-save class="px-3 py-2 rounded-lg text-sm" style="background:var(--nb-ov-btn-bg);color:var(--nb-ov-btn-color);">${String(data?.saveLabel || 'Сохранить').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</button>
            <button type="button" data-nb-cookie-cancel class="px-3 py-2 rounded-lg text-sm" style="background:var(--nb-ov-btn2-bg);color:var(--nb-ov-btn2-color);border:1px solid var(--nb-ov-btn2-border);">Закрыть</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
`.trim()
  },
}

export default CookieBarOverlay
