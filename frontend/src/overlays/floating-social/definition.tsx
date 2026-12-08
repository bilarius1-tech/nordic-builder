import type { OverlayDefinition } from '../registry'
import { buildOverlayRootAttrs } from '../export'
import { buildCssVarsStyle } from '../design'
import { normalizeLink } from '@/utils/linkContract'
import NbIcon from '@components/UI/NbIcon'

type SocialItem = {
  id?: string
  title?: string
  action?: 'link' | 'scrollTop'
  link?: any
  icon?: { icon?: string; style?: string; color?: string }
}

function escapeAttr(s: unknown) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function coerceItems(value: unknown): SocialItem[] {
  if (!Array.isArray(value)) return []
  return value
    .map((it) => (it && typeof it === 'object' ? (it as any) : null))
    .filter(Boolean)
}

function pickFirstFaToken(classOrName: string): string {
  const raw = String(classOrName || '').trim()
  if (!raw) return ''
  const parts = raw.split(/\s+/g)
  const fa = parts.find((p) => p.startsWith('fa-'))
  return fa || ''
}

function normalizeOverlayIconName(style: string, icon: string): string {
  const token = pickFirstFaToken(`${style} ${icon}`)
  if (!token) return ''
  const map: Record<string, string> = {
    'fa-arrow-up': 'arrow-up',
    'fa-phone': 'phone',
    'fa-telegram': 'send',
    'fa-telegram-plane': 'send',
    'fa-whatsapp': 'message-circle',
  }
  return map[token] || token.replace(/^fa-/, '')
}

function overlayIconSvgHtml(name: string, color: string): string {
  const stroke = 'currentColor'
  const common = `xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="color:${escapeAttr(color)};display:block;"`

  if (name === 'arrow-up') {
    return `<svg ${common}><path d="M12 19V5" /><path d="m5 12 7-7 7 7" /></svg>`
  }
  if (name === 'send') {
    return `<svg ${common}><path d="M22 2 11 13" /><path d="M22 2 15 22 11 13 2 9 22 2Z" /></svg>`
  }
  if (name === 'phone') {
    return `<svg ${common}><path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 3.09 5.18 2 2 0 0 1 5.11 3h3a2 2 0 0 1 2 1.72c.14 1.03.4 2.03.77 2.98a2 2 0 0 1-.45 2.11l-1.27 1.27a16 16 0 0 0 6.36 6.36l1.27-1.27a2 2 0 0 1 2.11-.45c.95.37 1.95.63 2.98.77A2 2 0 0 1 22 16.92Z" /></svg>`
  }
  if (name === 'message-circle') {
    return `<svg ${common}><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.7 8.7 0 0 1-4.5-1.2L3 21l1.2-5A8.5 8.5 0 0 1 21 11.5Z" /></svg>`
  }

  return ''
}

function FloatingSocialEditor({ data }: { data: any }) {
  const mode = String(data?.triggerMode || 'scroll')
  const percent = String(data?.triggerPercent || data?.triggerScrollPercent || '20')
  const afterMs = String(data?.triggerAfterMs || '0')
  const items = coerceItems(data?.items)
  return (
    <div className="w-full">
      <div className="rounded-xl border border-light-gray bg-white p-4 shadow-sm">
        <div className="text-xs text-slate mb-2">Превью Floating buttons</div>
        <div className="text-sm text-night mb-3">
          {mode === 'immediate'
            ? 'Показывается сразу'
            : mode === 'time'
              ? `Появляется через ${afterMs} мс`
              : `Появляется после ${percent}% скролла`}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {(items.length ? items : [{ action: 'link', title: 'Telegram', icon: { icon: 'fa-telegram', style: 'fab', color: '#ffffff' } }]).slice(0, 4).map((it, idx) => {
            const ic = (it as any)?.icon || {}
            const icon = String(ic.icon || 'fa-star')
            const style = String(ic.style || 'fas')
            const color = String(ic.color || '#ffffff')
            return (
              <div
                key={String((it as any)?.id || idx)}
                className="h-10 w-10 rounded-full bg-pine text-white flex items-center justify-center"
                title={String((it as any)?.title || '')}
              >
                <NbIcon icon={`${style} ${icon}`} style={{ color }} size={18} />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

const FloatingSocialOverlay: OverlayDefinition = {
  type: 'floating-social',
  title: 'Floating social buttons',
  category: 'social',
  availability: 'free',
  defaults: {
    triggerMode: 'scroll',
    triggerPercent: '20',
    triggerAfterMs: 0,
    position: 'right',
    anchor: 'middle',
    showOnMobile: true,
    showOnDesktop: true,
    buttonBg: '#2C5F2D',
    buttonText: '#ffffff',
    upButtonBg: '#0B1220',
    upButtonText: '#ffffff',
    items: [
      {
        id: 'tg',
        title: 'Telegram',
        action: 'link',
        link: { kind: 'external', href: 'https://t.me/', target: '_blank' },
        icon: { icon: 'fa-telegram', style: 'fab', color: '#ffffff' },
      },
      {
        id: 'wa',
        title: 'WhatsApp',
        action: 'link',
        link: { kind: 'external', href: 'https://wa.me/', target: '_blank' },
        icon: { icon: 'fa-whatsapp', style: 'fab', color: '#ffffff' },
      },
      {
        id: 'phone',
        title: 'Позвонить',
        action: 'link',
        link: { kind: 'phone', href: 'tel:+7', target: '_self' },
        icon: { icon: 'fa-phone', style: 'fas', color: '#ffffff' },
      },
      {
        id: 'up',
        title: 'Вверх',
        action: 'scrollTop',
        icon: { icon: 'fa-arrow-up', style: 'fas', color: '#ffffff' },
      },
    ],
  },
  schema: {
    triggerMode: {
      type: 'select',
      label: 'Триггер показа',
      section: 'other',
      options: [
        { label: 'Скролл (%)', value: 'scroll' },
        { label: 'Через время (мс)', value: 'time' },
        { label: 'Сразу', value: 'immediate' },
      ],
    },
    triggerPercent: {
      type: 'select',
      label: 'Порог появления (скролл)',
      section: 'other',
      options: [
        { label: '10%', value: '10' },
        { label: '20%', value: '20' },
        { label: '30%', value: '30' },
        { label: '50%', value: '50' },
      ],
      showIf: (data: any) => String(data?.triggerMode || 'scroll') === 'scroll',
      description: 'Показывать блок кнопок после указанного процента прокрутки страницы.',
    },
    triggerAfterMs: {
      type: 'number',
      label: 'Показ через (мс)',
      section: 'other',
      showIf: (data: any) => String(data?.triggerMode || '') === 'time',
      placeholder: '0',
      description: 'Например 3000 = показать через 3 секунды.',
    },
    position: {
      type: 'select',
      label: 'Позиция',
      section: 'other',
      options: [
        { label: 'Справа', value: 'right' },
        { label: 'Слева', value: 'left' },
      ],
    },
    anchor: {
      type: 'select',
      label: 'Якорь по вертикали',
      section: 'other',
      options: [
        { label: 'По центру', value: 'middle' },
        { label: 'Снизу', value: 'bottom' },
      ],
      description: 'Если снизу — кнопки будут учитывать нижние оверлеи (cookie bar и т.п.) и не перекрывать их.',
    },
    showOnMobile: {
      type: 'boolean',
      label: 'Показывать на мобильных',
      section: 'other',
    },
    showOnDesktop: {
      type: 'boolean',
      label: 'Показывать на десктопе',
      section: 'other',
    },
    items: {
      type: 'repeater',
      label: 'Кнопки',
      section: 'content',
      description: 'Можно добавлять любые кнопки с иконками из системы (Font Awesome) и ссылками (телефон, почта, внутренняя ссылка и т.д.).',
      fields: {
        title: { type: 'text', label: 'Название (подсказка)', default: 'Кнопка' },
        action: {
          type: 'select',
          label: 'Действие',
          default: 'link',
          options: [
            { label: 'Ссылка', value: 'link' },
            { label: 'Прокрутить вверх', value: 'scrollTop' },
          ],
        },
        icon: {
          type: 'icon',
          label: 'Иконка',
          default: { icon: 'fa-star', style: 'fas', color: '#ffffff' },
        },
        link: {
          type: 'link',
          label: 'Ссылка',
          allowedKinds: ['external', 'internal', 'scroll', 'phone', 'email', 'popup'],
          showIf: () => true,
        },
        useAltStyle: {
          type: 'boolean',
          label: 'Использовать альтернативный стиль (как “↑”)',
          default: false,
        },
      },
    },
    buttonBg: {
      type: 'color',
      label: 'Цвет фона кнопок',
      section: 'other',
    },
    buttonText: {
      type: 'color',
      label: 'Цвет иконок',
      section: 'other',
    },

    upButtonBg: {
      type: 'color',
      label: 'Кнопка “вверх” — фон',
      section: 'other',
      description: 'Применяется только к кнопке “↑”.',
    },
    upButtonText: {
      type: 'color',
      label: 'Кнопка “вверх” — иконка',
      section: 'other',
      description: 'Применяется только к кнопке “↑”.',
    },
  },
  Editor: FloatingSocialEditor,
  exportHtml: (data: any, ctx: { id: string }) => {
    const encoded = String((data && data.__encoded) || '')
    const rootAttrs = buildOverlayRootAttrs({ id: ctx.id, type: 'floating-social', encodedConfig: encoded })

    const position = String(data?.position || 'right')
    const sideClass = position === 'left' ? 'left-4' : 'right-4'

    const anchor = String(data?.anchor || 'middle')
    const anchorClass = anchor === 'bottom' ? 'nb-float-anchor-bottom' : 'nb-float-anchor-middle'

    const bg = String(data?.buttonBg || '#2C5F2D')
    const color = String(data?.buttonText || '#ffffff')
    const upBg = String(data?.upButtonBg || '#0B1220')
    const upColor = String(data?.upButtonText || '#ffffff')

    const items = coerceItems(data?.items)
    const btns = items
      .map((it) => {
        const action = String(it?.action || 'link')
        const isAlt = !!(it as any)?.useAltStyle || action === 'scrollTop'
        const ic = (it as any)?.icon || {}
        const icon = String(ic.icon || '').trim()
        const style = String(ic.style || 'fas').trim() || 'fas'
        const iconColor = String(ic.color || '').trim() || (isAlt ? upColor : color)

        const iconName = icon ? normalizeOverlayIconName(style, icon) : ''
        const iconHtml = iconName ? overlayIconSvgHtml(iconName, iconColor) : ''

        if (action === 'scrollTop') {
          return `<button type="button" data-nb-social="up" class="nb-float-btn ${isAlt ? 'nb-float-btn--up' : ''}" aria-label="${escapeAttr(String(it?.title || 'Вверх'))}">${iconHtml}</button>`
        }

        const n = normalizeLink((it as any)?.link)
        if (!n?.href || n.kind === 'none') return ''
        const target = n.target === '_blank' ? '_blank' : '_self'
        const rel = target === '_blank' ? 'noopener noreferrer' : ''
        return `<a href="${escapeAttr(n.href)}" target="${escapeAttr(target)}" rel="${escapeAttr(rel)}" class="nb-float-btn ${isAlt ? 'nb-float-btn--up' : ''}" aria-label="${escapeAttr(String(it?.title || ''))}">${iconHtml}</a>`
      })
      .filter(Boolean)
      .join('\n')

    return `
<div ${rootAttrs}${buildCssVarsStyle({
  '--nb-ov-btn-bg': bg,
  '--nb-ov-btn-color': color,
  '--nb-ov-btn2-bg': upBg,
  '--nb-ov-btn2-color': upColor,
})} class="hidden fixed ${sideClass} bottom-4 z-[9997] ${anchorClass}" data-nb-overlay-slot="side" data-nb-side-avoid-bottom="1">
  <style>
    .nb-float-btn{width:44px;height:44px;border-radius:999px;display:flex;align-items:center;justify-content:center;font:700 12px/1 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;box-shadow:0 calc(18px * var(--nb-shadow-scale, 1)) calc(45px * var(--nb-shadow-scale, 1)) rgba(15, 23, 42, calc(0.18 * var(--nb-shadow-alpha, 1)));border:1px solid rgba(255,255,255,0.18);text-decoration:none;}
    .nb-float-btn + .nb-float-btn{margin-top:10px;}
    .nb-float-btn{background:var(--nb-ov-btn-bg, #2C5F2D);color:var(--nb-ov-btn-color, #fff);}
    .nb-float-btn--up{background:var(--nb-ov-btn2-bg, #0B1220) !important;color:var(--nb-ov-btn2-color, #fff) !important;}
    .nb-float-anchor-middle{top:50%;transform:translateY(-50%);bottom:auto;}
    .nb-float-anchor-bottom{bottom:calc(16px + var(--nb-ov-bottom-stack, 0px));top:auto;transform:none;}
  </style>
  <div class="flex flex-col items-center">
    ${btns}
  </div>
</div>
`.trim()
  },
}

export default FloatingSocialOverlay
