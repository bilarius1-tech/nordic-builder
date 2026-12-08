import type { OverlayDefinition } from '../registry'
import { buildOverlayRootAttrs } from '../export'
import { buildCssVarsStyle, cssColorWithOpacity } from '../design'

function BottomGlassEditor({ data }: { data: any }) {
  const preset = String(data?.preset || 'custom')
  const presetLabel =
    preset === 'modern'
      ? 'Современное стекло (рекоменд.)'
      : preset === 'subtle'
        ? 'Лёгкий эффект'
        : preset === 'strong'
          ? 'Сильный эффект'
          : 'Ручные настройки'
  const height = typeof data?.heightPx === 'number' ? data.heightPx : 220
  const blur = typeof data?.blurPx === 'number' ? data.blurPx : 22
  const opacity = typeof data?.tintOpacity === 'number' ? data.tintOpacity : 0.6
  const tint = String(data?.tintColor || '#ffffff')
  const saturate = typeof data?.saturate === 'number' ? data.saturate : Number(data?.saturate || 1.4)
  const safeSaturate = Number.isFinite(saturate) ? Math.max(0.5, Math.min(2.5, saturate)) : 1.4

  return (
    <div className="w-full">
      <div className="rounded-xl border border-light-gray bg-white p-4 shadow-sm">
        <div className="text-xs text-slate mb-2">Превью: нижнее стекло / размытие</div>
        <div className="rounded-2xl border border-light-gray overflow-hidden">
          <div className="relative h-56 bg-gradient-to-b from-slate-50 to-white">
            {/* Демо-контент под стеклом, чтобы было видно blur/высоту */}
            <div className="absolute inset-0 p-4">
              <div className="text-xs text-slate">Демо-контент (для проверки эффекта)</div>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <div>
                  <div className="text-sm font-semibold text-night">Свобода как главное условие</div>
                  <div className="mt-1 text-xs text-slate leading-relaxed">
                    Я понял, что не хочу жить по чужим правилам. Свобода — это возможность выбирать свой путь.
                    Чем ближе к низу, тем сильнее должен быть blur.
                  </div>
                </div>
                <div>
                  <div className="text-sm font-semibold text-night">Дизайн как образ жизни</div>
                  <div className="mt-1 text-xs text-slate leading-relaxed">
                    Когда-то я решил строить всё своё вокруг простоты. Минимализм помогает фокусироваться на сути.
                  </div>
                </div>
              </div>
            </div>

            {/* Оверлей-демо: отдельный слой blur + отдельный слой tint */}
            <div className="absolute left-0 right-0 bottom-0" style={{ height: Math.max(0, Math.round(height)) }}>
              <div
                className="absolute inset-0"
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  backdropFilter: `blur(${Math.max(0, blur)}px) saturate(${safeSaturate})`,
                  WebkitBackdropFilter: `blur(${Math.max(0, blur)}px) saturate(${safeSaturate})`,
                  WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)',
                  maskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskSize: '100% 100%',
                  maskSize: '100% 100%',
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(to top, ${tint}, rgba(255,255,255,0))`,
                  opacity: Math.max(0, Math.min(1, opacity)),
                  WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)',
                  maskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskSize: '100% 100%',
                  maskSize: '100% 100%',
                }}
              />
            </div>
          </div>
        </div>
        <div className="mt-2 text-xs text-slate">
          Пресет: {presetLabel} • высота: {Math.round(height)}px • размытие: {Math.round(blur)}px • тонировка: {tint} • прозрачность: {opacity}
        </div>
      </div>
    </div>
  )
}

const BottomGlassOverlay: OverlayDefinition = {
  type: 'bottom-glass',
  title: 'Нижний blur / glass',
  category: 'utility',
  availability: 'free',
  defaults: {
    preset: 'custom',
    showOnMobile: true,
    showOnDesktop: true,

    heightPx: 220,
    blurPx: 22,
    saturate: 1.4,

    tintColor: '#ffffff',
    tintOpacity: 0.55,

    // Optional highlight line
    topLineColor: 'rgba(0,0,0,.06)',
    topLineOpacity: 1,
  },
  schema: {
    preset: {
      type: 'select',
      label: 'Пресет',
      section: 'design',
      options: [
        { label: 'Ручные настройки', value: 'custom' },
        { label: 'Современное стекло (рекоменд.)', value: 'modern' },
        { label: 'Лёгкий эффект', value: 'subtle' },
        { label: 'Сильный эффект', value: 'strong' },
      ],
      description: 'Если выбран пресет — параметры ниже будут автоматически настроены под него.',
    },
    showOnMobile: { type: 'boolean', label: 'Показывать на мобильных', section: 'other' },
    showOnDesktop: { type: 'boolean', label: 'Показывать на десктопе', section: 'other' },

    heightPx: {
      type: 'number',
      label: 'Высота (px)',
      section: 'design',
      placeholder: '220',
      description: 'Высота нижней «дымки/стекла».',
      showIf: (data: any) => String(data?.preset || 'custom') === 'custom',
    },
    blurPx: {
      type: 'number',
      label: 'Размытие (blur), px',
      section: 'design',
      placeholder: '22',
      showIf: (data: any) => String(data?.preset || 'custom') === 'custom',
    },
    saturate: {
      type: 'select',
      label: 'Насыщенность (saturate)',
      section: 'design',
      options: [
        { label: '1.0', value: '1' },
        { label: '1.2', value: '1.2' },
        { label: '1.4', value: '1.4' },
        { label: '1.6', value: '1.6' },
      ],
      description: 'Насыщенность фона за стеклом (делает эффект «современнее»).',
      showIf: (data: any) => String(data?.preset || 'custom') === 'custom',
    },
    tintColor: { type: 'color', label: 'Тонировка (цвет)', section: 'design', showIf: (data: any) => String(data?.preset || 'custom') === 'custom' },
    tintOpacity: {
      type: 'select',
      label: 'Тонировка (прозрачность)',
      section: 'design',
      options: [
        { label: '0.25', value: '0.25' },
        { label: '0.35', value: '0.35' },
        { label: '0.45', value: '0.45' },
        { label: '0.55', value: '0.55' },
        { label: '0.65', value: '0.65' },
        { label: '0.75', value: '0.75' },
      ],
      showIf: (data: any) => String(data?.preset || 'custom') === 'custom',
    },
    topLineColor: { type: 'color', label: 'Линия сверху (цвет)', section: 'design', showIf: (data: any) => String(data?.preset || 'custom') === 'custom' },
    topLineOpacity: {
      type: 'select',
      label: 'Линия сверху (прозрачность)',
      section: 'design',
      options: [
        { label: '0 (выкл)', value: '0' },
        { label: '0.5', value: '0.5' },
        { label: '1', value: '1' },
      ],
      showIf: (data: any) => String(data?.preset || 'custom') === 'custom',
    },
  },
  Editor: BottomGlassEditor,
  exportHtml: (data: any, ctx: { id: string }) => {
    const encoded = String((data && data.__encoded) || '')
    const rootAttrs = buildOverlayRootAttrs({ id: ctx.id, type: 'bottom-glass', encodedConfig: encoded })

    const preset = String(data?.preset || 'custom')

    const presetMap: Record<string, any> = {
      modern: {
        heightPx: 260,
        blurPx: 28,
        saturate: 1.6,
        tintColor: '#ffffff',
        tintOpacity: 0.55,
        topLineColor: 'rgba(0,0,0,.06)',
        topLineOpacity: 0,
      },
      subtle: {
        heightPx: 180,
        blurPx: 18,
        saturate: 1.2,
        tintColor: '#ffffff',
        tintOpacity: 0.35,
        topLineColor: 'rgba(0,0,0,.06)',
        topLineOpacity: 1,
      },
      strong: {
        heightPx: 280,
        blurPx: 36,
        saturate: 1.8,
        tintColor: '#ffffff',
        tintOpacity: 0.65,
        topLineColor: 'rgba(0,0,0,.06)',
        topLineOpacity: 0,
      },
    }

    const eff = preset !== 'custom' && presetMap[preset]
      ? { ...(data || {}), ...(presetMap[preset] || {}) }
      : (data || {})

    const heightPx = typeof eff?.heightPx === 'number' && Number.isFinite(eff.heightPx) ? Math.max(0, Math.round(eff.heightPx)) : 220
    const blurPx = typeof eff?.blurPx === 'number' && Number.isFinite(eff.blurPx) ? Math.max(0, Math.round(eff.blurPx)) : 22

    const saturateRaw = eff?.saturate != null ? Number(eff.saturate) : 1.4
    const saturate = Number.isFinite(saturateRaw) ? Math.max(0.5, Math.min(2.5, saturateRaw)) : 1.4

    const tintColor = String(eff?.tintColor || '#ffffff')
    const tintOpacityRaw = eff?.tintOpacity != null ? Number(eff.tintOpacity) : 0.55
    const tintOpacity = Number.isFinite(tintOpacityRaw) ? Math.max(0, Math.min(1, tintOpacityRaw)) : 0.55

    const tintRgba = cssColorWithOpacity(tintColor, tintOpacity, '#ffffff', 0.55)

    const topLineColor = String(eff?.topLineColor || 'rgba(0,0,0,.06)')
    const topLineOpacityRaw = eff?.topLineOpacity != null ? Number(eff.topLineOpacity) : 1
    const topLineOpacity = Number.isFinite(topLineOpacityRaw) ? Math.max(0, Math.min(1, topLineOpacityRaw)) : 1

    const showOnMobile = data?.showOnMobile !== false
    const showOnDesktop = data?.showOnDesktop !== false

    const idSafe = String(ctx.id).replace(/"/g, '')

    const hideCss = [
      !showOnMobile ? `@media (max-width:767px){[data-nb-overlay-id="${idSafe}"]{display:none!important}}` : '',
      !showOnDesktop ? `@media (min-width:768px){[data-nb-overlay-id="${idSafe}"]{display:none!important}}` : '',
    ]
      .filter(Boolean)
      .join('\n')

    return `
<div ${rootAttrs}${buildCssVarsStyle({
      '--nb-ov-height': heightPx + 'px',
      '--nb-ov-blur': blurPx + 'px',
      '--nb-ov-saturate': String(saturate),
      '--nb-ov-tint-rgba': tintRgba,
      '--nb-ov-topline': topLineColor,
      '--nb-ov-topline-opacity': String(topLineOpacity),
    })} class="fixed left-0 right-0 bottom-0 z-[9990]" aria-hidden="true">
  <div class="nb-bottom-glass" aria-hidden="true">
    <div class="nb-bottom-glass-blur" aria-hidden="true"></div>
    <div class="nb-bottom-glass-tint" aria-hidden="true"></div>
  </div>
  <style>
    ${hideCss}

    [data-nb-overlay-type="bottom-glass"]{pointer-events:none;height:var(--nb-ov-height,220px);}
    [data-nb-overlay-type="bottom-glass"] .nb-bottom-glass{position:absolute;inset:0;}

    /* Two-layer approach:
       - blur layer applies backdrop-filter to the content under the overlay
       - tint layer adds gradient/opacity and fade-out
       This avoids the "only the strip is blurred" effect on some browsers. */

    [data-nb-overlay-type="bottom-glass"] .nb-bottom-glass-blur,
    [data-nb-overlay-type="bottom-glass"] .nb-bottom-glass-tint{
      position:absolute;
      inset:0;
    }

    /* Fade-out to transparent at the top (apply to BOTH layers to avoid a hard blur edge) */
    [data-nb-overlay-type="bottom-glass"] .nb-bottom-glass-blur,
    [data-nb-overlay-type="bottom-glass"] .nb-bottom-glass-tint{
      -webkit-mask-image: linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%);
      mask-image: linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%);
      -webkit-mask-repeat: no-repeat;
      mask-repeat: no-repeat;
      -webkit-mask-size: 100% 100%;
      mask-size: 100% 100%;
    }

    /* Base tint gradient (works everywhere) */
    [data-nb-overlay-type="bottom-glass"] .nb-bottom-glass-tint{
      background: linear-gradient(to top, var(--nb-ov-tint-rgba, rgba(255,255,255,0.55)) 0%, rgba(255,255,255,0) 100%);
    }

    /* Provide a tiny alpha background to make backdrop-filter reliably kick in */
    [data-nb-overlay-type="bottom-glass"] .nb-bottom-glass-blur{
      background: rgba(255,255,255,0.02);
    }

    /* Optional top line */
    [data-nb-overlay-type="bottom-glass"] .nb-bottom-glass::before{
      content:"";
      position:absolute;
      left:0;right:0;top:0;
      height:1px;
      background: var(--nb-ov-topline, rgba(0,0,0,.06));
      opacity: var(--nb-ov-topline-opacity, 1);
    }

    /* Glass blur if supported */
    @supports ((-webkit-backdrop-filter: blur(1px)) or (backdrop-filter: blur(1px))) {
      [data-nb-overlay-type="bottom-glass"] .nb-bottom-glass-blur{
        -webkit-backdrop-filter: blur(var(--nb-ov-blur,22px)) saturate(var(--nb-ov-saturate,1.4));
        backdrop-filter: blur(var(--nb-ov-blur,22px)) saturate(var(--nb-ov-saturate,1.4));
      }
    }
  </style>
</div>
`.trim()
  },
}

export default BottomGlassOverlay
