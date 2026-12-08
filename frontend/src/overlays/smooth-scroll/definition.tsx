import type { OverlayDefinition } from '../registry'
import { buildOverlayRootAttrs } from '../export'

function SmoothScrollEditor({ data }: { data: any }) {
  const enabled = data?.enabled !== false
  const offsetPx = typeof data?.offsetPx === 'number' ? data.offsetPx : 0
  const headerSelector = String(data?.headerSelector || '')
  const headerExtraOffsetPx = typeof data?.headerExtraOffsetPx === 'number' ? data.headerExtraOffsetPx : 0
  const behavior = String(data?.behavior || 'smooth')
  const durationMs = Number(data?.durationMs || 0)

  const behaviorLabel = behavior === 'auto' ? 'без анимации' : 'плавно'
  const durationLabel = durationMs > 0 ? `${Math.round(durationMs)}мс` : 'нативная'

  return (
    <div className="w-full">
      <div className="rounded-xl border border-light-gray bg-white p-4 shadow-sm">
        <div className="text-xs text-slate mb-2">Превью: плавная прокрутка по якорям</div>
        <div className="text-sm text-night">
          {enabled ? 'Включено' : 'Выключено'} • поведение: {behaviorLabel} • плавность: {durationLabel} • смещение: {offsetPx}px
        </div>
        {headerSelector ? (
          <div className="mt-1 text-xs text-slate">
            Авто-учёт хедера: <span className="font-mono">{headerSelector}</span>
            {headerExtraOffsetPx ? ` (доп. смещение ${Math.round(headerExtraOffsetPx)}px)` : ''}
          </div>
        ) : null}
        <div className="mt-2 text-xs text-slate">
          Работает для ссылок вида <span className="font-mono">#section</span>. Учитывает "уменьшение анимации" (prefers-reduced-motion).
        </div>
      </div>
    </div>
  )
}

const SmoothScrollOverlay: OverlayDefinition = {
  type: 'smooth-scroll',
  title: 'Плавный скролл по якорям',
  category: 'utility',
  availability: 'free',
  defaults: {
    enabled: true,
    behavior: 'smooth',
    durationMs: 0,
    easing: 'easeInOutCubic',
    offsetPx: 0,
    headerSelector: '',
    headerExtraOffsetPx: 0,
    applyCssScrollBehavior: true,

    showOnMobile: true,
    showOnDesktop: true,
  },
  schema: {
    enabled: { type: 'boolean', label: 'Включено', section: 'other' },
    behavior: {
      type: 'select',
      label: 'Поведение прокрутки',
      section: 'other',
      options: [
        { label: 'Плавно', value: 'smooth' },
        { label: 'Без анимации', value: 'auto' },
      ],
      description: 'Если включено prefers-reduced-motion — анимация отключится автоматически.',
    },
    durationMs: {
      type: 'select',
      label: 'Плавность (длительность)',
      section: 'other',
      options: [
        { label: 'Нативная (как в браузере)', value: '0' },
        { label: '250 мс', value: '250' },
        { label: '400 мс', value: '400' },
        { label: '600 мс', value: '600' },
        { label: '900 мс', value: '900' },
        { label: '1200 мс (очень плавно)', value: '1200' },
      ],
      showIf: (data: any) => String(data?.behavior || 'smooth') !== 'auto',
      description: '0 — нативная прокрутка браузера. Значения > 0 включают «контролируемую» плавную анимацию.',
    },
    easing: {
      type: 'select',
      label: 'Плавность (кривая)',
      section: 'other',
      options: [
        { label: 'Мягко (рекоменд.)', value: 'easeInOutCubic' },
        { label: 'Быстро в начале', value: 'easeOutCubic' },
        { label: 'Линейно', value: 'linear' },
      ],
      showIf: (data: any) => {
        if (String(data?.behavior || 'smooth') === 'auto') return false
        const d = Number(data?.durationMs || 0)
        return Number.isFinite(d) && d > 0
      },
    },
    offsetPx: {
      type: 'number',
      label: 'Смещение сверху (px)',
      section: 'other',
      placeholder: '0',
      description: 'Полезно, если сверху есть фиксированный header и якорь «уезжает» под него.',
    },
    headerSelector: {
      type: 'text',
      label: 'Селектор хедера (авто-смещение)',
      section: 'other',
      placeholder: 'header.site-header',
      description: 'Если задан — высота найденного элемента будет учитываться как смещение сверху (удобно для фиксированного/липкого header).',
    },
    headerExtraOffsetPx: {
      type: 'number',
      label: 'Доп. смещение к хедеру (px)',
      section: 'other',
      placeholder: '0',
      showIf: (data: any) => !!String(data?.headerSelector || '').trim(),
      description: 'Можно добавить небольшой запас (например 8–16px).',
    },
    applyCssScrollBehavior: {
      type: 'boolean',
      label: 'Включить CSS «scroll-behavior»',
      section: 'other',
      description: 'Делает нативный smooth при любых прокрутках (если браузер поддерживает).',
    },

    showOnMobile: { type: 'boolean', label: 'Включать на мобильных', section: 'other' },
    showOnDesktop: { type: 'boolean', label: 'Включать на десктопе', section: 'other' },
  },
  Editor: SmoothScrollEditor,
  exportHtml: (data: any, ctx: { id: string }) => {
    const encoded = String((data && data.__encoded) || '')
    const rootAttrs = buildOverlayRootAttrs({ id: ctx.id, type: 'smooth-scroll', encodedConfig: encoded })

    const enabled = data?.enabled !== false
    const applyCss = data?.applyCssScrollBehavior !== false
    const behaviorRaw = String(data?.behavior || 'smooth')
    const behavior = behaviorRaw === 'auto' ? 'auto' : 'smooth'
    const durationMsRaw = data?.durationMs != null ? Number(data.durationMs) : 0
    const durationMs = Number.isFinite(durationMsRaw) ? Math.max(0, Math.min(3000, Math.round(durationMsRaw))) : 0
    const easing = String(data?.easing || 'easeInOutCubic')
    const offsetPx = typeof data?.offsetPx === 'number' && Number.isFinite(data.offsetPx) ? Math.max(0, Math.round(data.offsetPx)) : 0

    const headerSelector = String(data?.headerSelector || '').trim()
    const headerExtraOffsetPx = typeof data?.headerExtraOffsetPx === 'number' && Number.isFinite(data.headerExtraOffsetPx)
      ? Math.round(data.headerExtraOffsetPx)
      : 0

    const showOnMobile = data?.showOnMobile !== false
    const showOnDesktop = data?.showOnDesktop !== false

    const hideCss = [
      !showOnMobile
        ? `@media (max-width:767px){[data-nb-overlay-id="${String(ctx.id).replace(/"/g, '')}"]{display:none!important}}`
        : '',
      !showOnDesktop
        ? `@media (min-width:768px){[data-nb-overlay-id="${String(ctx.id).replace(/"/g, '')}"]{display:none!important}}`
        : '',
    ]
      .filter(Boolean)
      .join('\n')

    const cssScrollBehavior = enabled && applyCss
      ? `html{scroll-behavior:${behavior};}`
      : ''

    const script = enabled
      ? `
<script>
(function(){
  try {
    var root = document.querySelector('[data-nb-overlay-id="${String(ctx.id).replace(/"/g, '')}"]');
    if (!root) return;

    // Device gating (in case this overlay is used for only one breakpoint)
    var isMobile = false;
    try { isMobile = window.matchMedia && window.matchMedia('(max-width: 767px)').matches; } catch (e) {}
    var showOnMobile = ${showOnMobile ? 'true' : 'false'};
    var showOnDesktop = ${showOnDesktop ? 'true' : 'false'};
    if ((isMobile && !showOnMobile) || (!isMobile && !showOnDesktop)) return;

    var offset = ${offsetPx};
    var headerSelector = ${JSON.stringify(headerSelector)};
    var headerExtra = ${headerExtraOffsetPx};
    var behavior = '${behavior}';
    var duration = ${durationMs};
    var easing = ${JSON.stringify(easing)};

    var prefersReduced = false;
    try { prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (prefersReduced) behavior = 'auto';

    var easingFn = function(t){
      t = Math.max(0, Math.min(1, t));
      if (easing === 'linear') return t;
      if (easing === 'easeOutCubic') return 1 - Math.pow(1 - t, 3);
      // easeInOutCubic (default)
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };

    var animateTo = function(targetY){
      try {
        var startY = (window.pageYOffset || document.documentElement.scrollTop || 0);
        var delta = targetY - startY;
        if (!duration || duration <= 0 || Math.abs(delta) < 1) {
          try { window.scrollTo({ top: Math.max(0, targetY), behavior: behavior }); }
          catch (e) { window.scrollTo(0, Math.max(0, targetY)); }
          return;
        }

        var startTime = null;
        var raf = function(now){
          if (startTime === null) startTime = now;
          var p = (now - startTime) / duration;
          if (p > 1) p = 1;
          var k = easingFn(p);
          var y = startY + delta * k;
          try { window.scrollTo(0, Math.max(0, y)); } catch (e2) {}
          if (p < 1) requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      } catch (e) {
        try { window.scrollTo(0, Math.max(0, targetY)); } catch (e2) {}
      }
    };

    var cssEscape = (window.CSS && typeof window.CSS.escape === 'function') ? window.CSS.escape : function(s){
      return String(s).replace(/[^a-zA-Z0-9_-]/g, function(ch){
        return '\\' + ch;
      });
    };

    var isPopupHash = function(hash){
      return /^#nb-/.test(String(hash||''));
    };

    var getOffset = function(){
      var base = offset;
      if (!headerSelector) return Math.max(0, base);
      try {
        var h = document.querySelector(headerSelector);
        if (!h) return Math.max(0, base + headerExtra);
        var r = h.getBoundingClientRect();
        var hh = (r && r.height) ? Math.round(r.height) : 0;
        return Math.max(0, base + hh + headerExtra);
      } catch (e) {
        return Math.max(0, base + headerExtra);
      }
    };

    var scrollToId = function(id){
      if (!id) return false;
      var el = document.getElementById(id);
      if (!el) return false;

      var off = getOffset();
      // Controlled smooth scroll (optional). When duration = 0, keep native behavior.
      if (behavior !== 'auto' && duration > 0) {
        var top = 0;
        try {
          var r = el.getBoundingClientRect();
          top = (window.pageYOffset || document.documentElement.scrollTop || 0) + (r ? r.top : 0) - off;
        } catch (e) { top = 0; }
        animateTo(Math.max(0, top));
        return true;
      }

      if (off > 0) {
        var top2 = 0;
        try {
          var r2 = el.getBoundingClientRect();
          top2 = (window.pageYOffset || document.documentElement.scrollTop || 0) + (r2 ? r2.top : 0) - off;
        } catch (e) { top2 = 0; }
        try { window.scrollTo({ top: Math.max(0, top2), behavior: behavior }); }
        catch (e) { window.scrollTo(0, Math.max(0, top2)); }
        return true;
      }

      try { el.scrollIntoView({ behavior: behavior, block: 'start' }); }
      catch (e) { try { el.scrollIntoView(true); } catch (e2) {} }
      return true;
    };

    document.addEventListener('click', function(e){
      try {
        if (!e || e.defaultPrevented) return;
        // Only left-click without modifiers
        if (typeof e.button === 'number' && e.button !== 0) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

        var t = e.target;
        var a = t && t.closest ? t.closest('a[href]') : null;
        if (!a) return;

        var href = a.getAttribute('href') || '';
        if (!href || href[0] !== '#') return;
        if (href === '#') return;
        if (isPopupHash(href)) return;

        var id = href.slice(1);
        if (!id) return;

        // Try direct ID first; then try CSS selector (rare cases)
        var ok = scrollToId(id);
        if (!ok) {
          var sel = '#' + cssEscape(id);
          var el2 = null;
          try { el2 = document.querySelector(sel); } catch (e3) {}
          if (el2 && el2.id) ok = scrollToId(el2.id);
        }

        if (ok) {
          e.preventDefault();
          // Keep hash in URL without causing jump
          try { history.pushState(null, '', '#' + id); } catch (e4) {}
        }
      } catch (err) {
        // ignore
      }
    }, { passive: false });

    // On initial load with hash
    try {
      var hash = (location && location.hash) ? String(location.hash) : '';
      if (hash && hash.length > 1 && !isPopupHash(hash)) {
        var id = hash.slice(1);
        setTimeout(function(){ scrollToId(id); }, 0);
      }
    } catch (e5) {}
  } catch (e) {
    // ignore
  }
})();
</script>
`.trim()
      : ''

    // Note: overlay itself is invisible; it only injects CSS/JS
    return `
<div ${rootAttrs} style="display:none" aria-hidden="true"></div>
<style>
${hideCss}
${cssScrollBehavior}
</style>
${script}
`.trim()
  },
}

export default SmoothScrollOverlay
