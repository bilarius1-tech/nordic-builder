import type { OverlayDefinition } from '../registry'
import { buildOverlayRootAttrs } from '../export'
import { buildCssVarsStyle } from '../design'
import { normalizeLink } from '@/utils/linkContract'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'

function escapeAttr(s: unknown) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function coerceSafeMediaUrl(raw: unknown): string {
  const s = String(raw ?? '').trim()
  if (!s) return ''
  // forbid dangerous protocols
  if (/^\s*(?:javascript|vbscript|file):/i.test(s)) return ''
  return s
}

function clampInt(v: unknown, min: number, max: number, fallback: number) {
  const n = typeof v === 'number' ? v : parseInt(String(v ?? ''), 10)
  if (!isFinite(n)) return fallback
  return Math.max(min, Math.min(max, Math.round(n)))
}

function VideoWidgetEditor({ data }: { data: any }) {
  const resolveAssetUrl = useAssetUrlResolver()

  const videoSrc = coerceSafeMediaUrl(data?.videoSrc)
  const poster = coerceSafeMediaUrl(data?.poster)

  const pos = String(data?.position || 'bottom-left')
  const collapsedW = clampInt(data?.collapsedWidth, 40, 420, 130)
  const collapsedH = clampInt(data?.collapsedHeight, 40, 420, 180)
  const expandedW = clampInt(data?.expandedWidth, 120, 900, 280)
  const expandedH = clampInt(data?.expandedHeight, 120, 900, 500)

  const ctaLabel = String(data?.ctaLabel || 'Перейти')
  const link = normalizeLink(data?.ctaLink)

  const showMode = String(data?.showTrigger || 'immediate')
  const showAfterMs = clampInt(data?.showAfterMs, 0, 600000, 0)
  const showAfterScrollPercent = clampInt(data?.showAfterScrollPercent, 0, 100, 0)

  const lazyLoadVideo = data?.lazyLoadVideo !== false
  const lazyLoadDelayMs = clampInt(data?.lazyLoadDelayMs, 0, 600000, 800)

  const closeMiniBehavior = String(data?.closeMiniBehavior || 'forever')

  const previewVideo = videoSrc ? resolveAssetUrl(videoSrc) : ''
  const previewPoster = poster ? resolveAssetUrl(poster) : ''

  return (
    <div className="w-full">
      <div className="rounded-xl border border-light-gray bg-white p-4 shadow-sm">
        <div className="text-xs text-slate mb-2">Превью Video Widget</div>

        <div className="text-xs text-slate">
          Позиция: <span className="font-semibold text-night">{pos}</span>
        </div>
        <div className="text-xs text-slate mt-1">
          Размеры: мини {collapsedW}×{collapsedH}, развернутый {expandedW}×{expandedH}
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-light-gray bg-snow p-3">
            <div className="text-xs text-slate mb-2">Видео</div>
            {previewVideo ? (
              <div className="text-xs text-night break-all">{previewVideo}</div>
            ) : (
              <div className="text-xs text-amber-700">Видео не выбрано</div>
            )}
            {previewPoster ? <div className="text-xs text-slate mt-2 break-all">Poster: {previewPoster}</div> : null}
          </div>

          <div className="rounded-xl border border-light-gray bg-snow p-3">
            <div className="text-xs text-slate mb-2">CTA</div>
            <div className="text-sm font-semibold text-night">{ctaLabel}</div>
            <div className="text-xs text-slate mt-1">
              {link.kind === 'none' ? 'Ссылка не настроена' : `${link.kind}: ${String(link.href || '')}`}
            </div>
          </div>
        </div>

        <div className="mt-3 text-xs text-slate">
          Показ: {showMode === 'immediate' ? 'сразу' : showMode === 'time' ? `через ${showAfterMs} мс` : `после ${showAfterScrollPercent}% скролла`}
          . Lazy‑load видео: {lazyLoadVideo ? `включен (задержка ${lazyLoadDelayMs} мс)` : 'выключен'}.
        </div>
        <div className="mt-1 text-xs text-slate">Крестик в мини: {closeMiniBehavior === 'reload' ? 'до перезагрузки' : 'навсегда (localStorage)'}</div>
      </div>
    </div>
  )
}

const VideoWidgetOverlay: OverlayDefinition = {
  type: 'video-widget',
  title: 'Video widget (приветствие)',
  category: 'promo',
  availability: 'free',
  defaults: {
    // Media
    videoSrc: '',
    poster: '',

    // Position & sizes
    position: 'bottom-left',
    offsetX: 20,
    offsetY: 20,

    collapsedWidth: 130,
    collapsedHeight: 180,

    expandedWidth: 280,
    expandedHeight: 500,

    borderRadius: 20,
    borderWidth: 5,
    borderColor: '#ffffff',

    // CTA
    ctaLabel: 'Написать в Telegram',
    ctaLink: { kind: 'external', href: 'https://t.me/', target: '_blank' },
    ctaBg: '#FDD82A',
    ctaText: '#000000',

    // Behavior
    showOnMobile: true,
    showOnDesktop: true,

    startState: 'collapsed',

    showTrigger: 'immediate',
    showAfterMs: 0,
    showAfterScrollPercent: 0,

    closeMiniBehavior: 'forever',

    // Video loading
    lazyLoadVideo: true,
    lazyLoadDelayMs: 800,
  },
  schema: {
    videoSrc: {
      type: 'file',
      label: 'Видео',
      section: 'media',
      placeholder: 'nb-asset://... или https://.../video.mp4',
      description: 'Можно загрузить видео в медиатеку (nb-asset://...) или вставить прямую ссылку на .mp4/.webm.',
    },
    poster: {
      type: 'image',
      label: 'Обложка (poster)',
      section: 'media',
      placeholder: 'nb-asset://... или https://.../poster.jpg',
      description: 'Опционально. Используется до загрузки/первого кадра.',
    },

    ctaLabel: { type: 'text', label: 'CTA — текст кнопки', section: 'links' },
    ctaLink: {
      type: 'link',
      label: 'CTA — ссылка',
      section: 'links',
      allowedKinds: ['external', 'internal', 'scroll', 'phone', 'email', 'popup'],
    },

    ctaBg: { type: 'color', label: 'CTA — фон', section: 'background' },
    ctaText: { type: 'color', label: 'CTA — текст', section: 'background' },

    position: {
      type: 'select',
      label: 'Позиция',
      section: 'other',
      options: [
        { label: 'Снизу слева', value: 'bottom-left' },
        { label: 'Снизу справа', value: 'bottom-right' },
      ],
    },
    offsetX: { type: 'number', label: 'Отступ по X (px)', section: 'other', placeholder: '20' },
    offsetY: {
      type: 'number',
      label: 'Отступ снизу (px)',
      section: 'other',
      placeholder: '20',
      description: 'Автоматически учитывает нижний стек оверлеев (cookie/sticky).',
    },

    collapsedWidth: { type: 'number', label: 'Ширина (мини)', section: 'other', placeholder: '130' },
    collapsedHeight: { type: 'number', label: 'Высота (мини)', section: 'other', placeholder: '180' },

    expandedWidth: { type: 'number', label: 'Ширина (развернутый)', section: 'other', placeholder: '280' },
    expandedHeight: { type: 'number', label: 'Высота (развернутый)', section: 'other', placeholder: '500' },

    borderRadius: { type: 'number', label: 'Скругление (px)', section: 'other', placeholder: '20' },
    borderWidth: { type: 'number', label: 'Толщина рамки (px)', section: 'other', placeholder: '5' },
    borderColor: { type: 'color', label: 'Цвет рамки', section: 'other' },

    startState: {
      type: 'select',
      label: 'Стартовое состояние',
      section: 'other',
      options: [
        { label: 'Мини', value: 'collapsed' },
        { label: 'Развернутый', value: 'expanded' },
      ],
    },

    showTrigger: {
      type: 'select',
      label: 'Показывать виджет',
      section: 'other',
      options: [
        { label: 'Сразу', value: 'immediate' },
        { label: 'Через время (мс)', value: 'time' },
        { label: 'После скролла (%)', value: 'scroll' },
      ],
    },
    showAfterMs: {
      type: 'number',
      label: 'Показ через (мс)',
      section: 'other',
      placeholder: '0',
      showIf: (data: any) => String(data?.showTrigger || 'immediate') === 'time',
    },
    showAfterScrollPercent: {
      type: 'number',
      label: 'Показ после скролла (%)',
      section: 'other',
      placeholder: '0',
      showIf: (data: any) => String(data?.showTrigger || '') === 'scroll',
    },

    closeMiniBehavior: {
      type: 'select',
      label: 'Крестик в мини — скрывать',
      section: 'other',
      options: [
        { label: 'Навсегда (localStorage)', value: 'forever' },
        { label: 'До перезагрузки', value: 'reload' },
      ],
    },

    lazyLoadVideo: {
      type: 'boolean',
      label: 'Отложенная загрузка видео',
      section: 'media',
      description: 'Если включено — видео начнет загружаться после показа виджета (с задержкой).',
    },
    lazyLoadDelayMs: {
      type: 'number',
      label: 'Задержка загрузки (мс)',
      section: 'media',
      placeholder: '800',
      showIf: (data: any) => data?.lazyLoadVideo !== false,
    },

    showOnMobile: { type: 'boolean', label: 'Показывать на мобильных', section: 'other' },
    showOnDesktop: { type: 'boolean', label: 'Показывать на десктопе', section: 'other' },
  },
  Editor: VideoWidgetEditor,
  exportHtml: (data: any, ctx: { id: string }) => {
    const encoded = String((data && data.__encoded) || '')
    const rootAttrs = buildOverlayRootAttrs({ id: ctx.id, type: 'video-widget', encodedConfig: encoded })

    const pos = String(data?.position || 'bottom-left')
    const left = pos === 'bottom-right' ? 'auto' : `${clampInt(data?.offsetX, 0, 200, 20)}px`
    const right = pos === 'bottom-right' ? `${clampInt(data?.offsetX, 0, 200, 20)}px` : 'auto'

    const offsetY = `${clampInt(data?.offsetY, 0, 300, 20)}px`

    const collapsedW = `${clampInt(data?.collapsedWidth, 40, 420, 130)}px`
    const collapsedH = `${clampInt(data?.collapsedHeight, 40, 420, 180)}px`
    const expandedW = `${clampInt(data?.expandedWidth, 120, 900, 280)}px`
    const expandedH = `${clampInt(data?.expandedHeight, 120, 900, 500)}px`

    const radius = `${clampInt(data?.borderRadius, 0, 80, 20)}px`
    const borderW = `${clampInt(data?.borderWidth, 0, 24, 5)}px`
    const borderColor = String(data?.borderColor || '#ffffff')

    const ctaBg = String(data?.ctaBg || '#2C5F2D')
    const ctaText = String(data?.ctaText || '#ffffff')

    const startState = String(data?.startState || 'collapsed') === 'expanded' ? 'expanded' : 'collapsed'

    const closeMiniBehavior = String(data?.closeMiniBehavior || 'forever')

    const showTrigger = String(data?.showTrigger || 'immediate')
    const showAfterMs = clampInt(data?.showAfterMs, 0, 600000, 0)
    const showAfterScrollPercent = clampInt(data?.showAfterScrollPercent, 0, 100, 0)

    const lazyLoadVideo = data?.lazyLoadVideo !== false
    const lazyLoadDelayMs = clampInt(data?.lazyLoadDelayMs, 0, 600000, 800)

    const videoSrc = coerceSafeMediaUrl(data?.videoSrc)
    const poster = coerceSafeMediaUrl(data?.poster)

    const link = normalizeLink(data?.ctaLink)
    const ctaLabel = escapeAttr(String(data?.ctaLabel || 'Перейти'))

    const href = escapeAttr(link.href || '')
    const target = link.target === '_blank' ? '_blank' : '_self'
    const rel = link.rel ? escapeAttr(link.rel) : ''

    const videoAttrs = (() => {
      const base = [
        'playsinline',
        'muted',
        'loop',
        'autoplay',
        'preload="metadata"',
        'controlslist="nodownload"',
        'disablepictureinpicture',
        'data-nb-vw-video="1"',
      ]

      if (poster) base.push(`poster="${escapeAttr(poster)}"`)

      if (videoSrc) {
        if (lazyLoadVideo) base.push(`data-nb-vw-src="${escapeAttr(videoSrc)}"`)
        else base.push(`src="${escapeAttr(videoSrc)}"`)
      }

      return base.join(' ')
    })()

    // For safety: if no video, render hidden (runtime also will keep hidden)
    const hasVideo = !!videoSrc

    return `
<div ${rootAttrs}${buildCssVarsStyle({
      '--nb-vw-left': left,
      '--nb-vw-right': right,
      '--nb-vw-offset-y': offsetY,
      '--nb-vw-cw': collapsedW,
      '--nb-vw-ch': collapsedH,
      '--nb-vw-ew': expandedW,
      '--nb-vw-eh': expandedH,
      '--nb-vw-radius': radius,
      '--nb-vw-border-w': borderW,
      '--nb-vw-border-color': borderColor,
      '--nb-vw-cta-bg': ctaBg,
      '--nb-vw-cta-text': ctaText,
    })} class="${hasVideo ? 'hidden' : 'hidden'}" data-nb-video-widget="1" data-nb-vw-state="${escapeAttr(startState)}" data-nb-vw-close-mini="${escapeAttr(closeMiniBehavior)}" data-nb-vw-show-trigger="${escapeAttr(showTrigger)}" data-nb-vw-show-ms="${escapeAttr(showAfterMs)}" data-nb-vw-show-scroll="${escapeAttr(showAfterScrollPercent)}" data-nb-vw-lazy="${lazyLoadVideo ? '1' : '0'}" data-nb-vw-lazy-ms="${escapeAttr(lazyLoadDelayMs)}">
  <div class="nb-vw__container" data-nb-vw-container="1">
    <video class="nb-vw__video" ${videoAttrs}></video>
    <button type="button" class="nb-vw__close" data-nb-vw-close="1" aria-label="Закрыть">×</button>
    ${href ? `<a class="nb-vw__cta" href="${href}" target="${target}" ${rel ? `rel="${rel}"` : ''} data-nb-vw-cta="1">${ctaLabel}</a>` : ''}
  </div>

  <style>
    [data-nb-overlay-type="video-widget"]{position:fixed;left:var(--nb-vw-left,20px);right:var(--nb-vw-right,auto);bottom:calc(var(--nb-ov-bottom-stack, 0px) + var(--nb-vw-offset-y, 20px));z-index:9998}
    [data-nb-overlay-type="video-widget"] .nb-vw__container{position:relative;overflow:hidden;box-sizing:border-box;border-radius:var(--nb-vw-radius,20px);border:var(--nb-vw-border-w,5px) solid var(--nb-vw-border-color,#fff);background:#eee;width:var(--nb-vw-cw,130px);height:var(--nb-vw-ch,180px);cursor:pointer}
    [data-nb-overlay-type="video-widget"][data-nb-vw-state="expanded"] .nb-vw__container{width:var(--nb-vw-ew,280px);height:var(--nb-vw-eh,500px)}

    [data-nb-overlay-type="video-widget"] .nb-vw__video{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:100%;height:100%;min-width:100%;min-height:100%;object-fit:cover;opacity:.92}

    [data-nb-overlay-type="video-widget"] .nb-vw__close{position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:999px;border:none;background:rgba(0,0,0,.35);color:#fff;display:flex;align-items:center;justify-content:center;font:600 16px/1 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;opacity:.85;cursor:pointer;z-index:5}
    [data-nb-overlay-type="video-widget"] .nb-vw__close:hover{opacity:1}

    [data-nb-overlay-type="video-widget"] .nb-vw__cta{position:absolute;left:14px;right:14px;bottom:14px;height:54px;border-radius:12px;background:var(--nb-vw-cta-bg,#2C5F2D);color:var(--nb-vw-cta-text,#fff);text-decoration:none;display:flex;align-items:center;justify-content:center;font:700 13px/1 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;text-transform:uppercase;box-shadow:rgba(0,0,0,.25) 0 4px 15px;opacity:0;visibility:hidden;z-index:4}
    [data-nb-overlay-type="video-widget"][data-nb-vw-state="expanded"] .nb-vw__cta{opacity:1;visibility:visible}
  </style>
</div>
`.trim()
  },
}

export default VideoWidgetOverlay
