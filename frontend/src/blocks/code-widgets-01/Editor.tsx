import { useEffect, useMemo, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { BlockRenderProps } from '@/types'
import { codeWidgets01Default } from './data'

function safeJsonForScriptTag(value: any) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

function handleCodeTextareaKeyDown(e: ReactKeyboardEvent<HTMLTextAreaElement>) {
  if (e.key !== 'Tab') return
  const el = e.currentTarget
  const start = el.selectionStart
  const end = el.selectionEnd
  const value = el.value
  const insert = '  '
  e.preventDefault()
  el.value = value.slice(0, start) + insert + value.slice(end)
  const next = start + insert.length
  el.setSelectionRange(next, next)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

function looksLikeFullHtmlDoc(code: string) {
  const s = String(code || '').trim().toLowerCase()
  return s.startsWith('<!doctype') || s.includes('<html')
}

function buildIframeSrcDoc(code: string, runJs: boolean) {
  const raw = String(code || '')
  if (!raw.trim()) return '<!doctype html><meta charset="utf-8" /><body style="margin:0;font-family:system-ui;padding:12px">(пусто)</body>'

  // In editor preview we optionally strip scripts to simulate runJs=false.
  const safe = runJs ? raw : raw.replace(/<script[\s\S]*?<\/script>/gi, '')

  if (looksLikeFullHtmlDoc(safe)) return safe

  const baseHref = typeof document !== 'undefined' ? String(document.baseURI || '') : ''
  const baseTag = baseHref ? `<base href="${baseHref.replace(/"/g, '&quot;')}">` : ''

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    ${baseTag}
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>html,body{margin:0;padding:0}</style>
  </head>
  <body>
    ${safe}
  </body>
</html>`
}

type PresetId = 'custom' | 'yandexMapsConstructor' | 'yandexForms' | 'marquiz' | '2gisReviews' | 'yandexReviews'

function getPresetCode(preset: PresetId) {
  switch (preset) {
    case 'yandexMapsConstructor':
      return `<!-- Яндекс Карты (Конструктор)
  1) Откройте Яндекс.Карты → Конструктор карт
  2) Сгенерируйте код и вставьте вместо примера ниже
-->
<div class="nb-widget nb-yandex-map">
  <script type="text/javascript" charset="utf-8" async
    src="https://api-maps.yandex.ru/services/constructor/1.0/js/?um=constructor%3AXXX&width=100%25&height=400&lang=ru_RU&scroll=true"></script>
</div>`

    case 'yandexForms':
      return `<!-- Яндекс Формы
  Вставьте сюда код виджета из Яндекс Форм.
-->
<div class="nb-widget nb-yandex-form">
  <!-- пример: <iframe src="https://forms.yandex.ru/..." width="100%" height="600" frameborder="0"></iframe> -->
</div>`

    case 'marquiz':
      return `<!-- Marquiz
  Вставьте код Marquiz (обычно это <div id="marquiz__widget"></div> + <script>…</script>).
-->
<div class="nb-widget nb-marquiz">
  <!-- вставьте код Marquiz сюда -->
</div>`

    case '2gisReviews':
      return `<!-- 2ГИС отзывы/виджет
  Вставьте код виджета 2ГИС (он может быть iframe или script).
-->
<div class="nb-widget nb-2gis">
  <!-- вставьте код 2ГИС сюда -->
</div>`

    case 'yandexReviews':
      return `<!-- Отзывы Яндекс
  Часто это виджет/iframe из Яндекс (организация) или из Яндекс Карт.
-->
<div class="nb-widget nb-yandex-reviews">
  <!-- вставьте код отзывов Яндекс сюда -->
</div>`

    case 'custom':
    default:
      return ''
  }
}

function buildRuntimePayload(fullCode: string, runJs: boolean) {
  return {
    mode: 'full',
    renderMode: 'inline',
    sandbox: true,
    runJs,
    html: '',
    css: '',
    js: '',
    fullCode: String(fullCode || ''),
    externalCssUrls: '',
    externalJsUrls: '',
    heightPx: 320,
    heightCss: '',
    inlineHeightMode: 'auto',
    inlineHeightCss: '',
  }
}

function clampInt(v: any, min: number, max: number, fallback: number) {
  const n = Number.parseInt(String(v ?? ''), 10)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

export function CodeWidgets01Editor(props: BlockRenderProps) {
  const { data, layout } = props
  const d: any = data || {}
  const l: any = layout || {}

  const canEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const merged = {
    ...codeWidgets01Default,
    ...d,
  }

  const isStaticExport = typeof window !== 'undefined' && !!(window as any).__NB_STATIC_EXPORT__

  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 64
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 24
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 64
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 24

  const contentWidth = typeof l.contentWidth === 'number'
    ? `${l.contentWidth}${l.contentWidthUnit || 'px'}`
    : '1140px'

  const desktopColumns = clampInt(merged.desktopColumns, 1, 2, 2)
  const gapPx = clampInt(merged.gapPx, 0, 120, 24)

  const [activeSide, setActiveSide] = useState<'left' | 'right'>('left')
  const [activeTab, setActiveTab] = useState<'result' | 'code'>('result')

  useEffect(() => {
    if (!canEdit) {
      setActiveTab('result')
      setActiveSide('left')
    }
  }, [canEdit])

  useEffect(() => {
    if (desktopColumns !== 2 && activeSide === 'right') setActiveSide('left')
  }, [desktopColumns, activeSide])

  const leftPreset = String(merged.leftPreset || 'custom') as PresetId
  const rightPreset = String(merged.rightPreset || 'custom') as PresetId

  const leftCode = String(merged.leftCode || '')
  const rightCode = String(merged.rightCode || '')

  const leftRunJs = merged.leftRunJs !== false
  const rightRunJs = merged.rightRunJs !== false

  const leftPayload = useMemo(() => buildRuntimePayload(leftCode, leftRunJs), [leftCode, leftRunJs])
  const rightPayload = useMemo(() => buildRuntimePayload(rightCode, rightRunJs), [rightCode, rightRunJs])

  const leftSrcDoc = useMemo(() => buildIframeSrcDoc(leftCode, leftRunJs), [leftCode, leftRunJs])
  const rightSrcDoc = useMemo(() => buildIframeSrcDoc(rightCode, rightRunJs), [rightCode, rightRunJs])

  const applyPreset = (side: 'left' | 'right') => {
    const preset = (side === 'left' ? leftPreset : rightPreset) as PresetId
    const code = getPresetCode(preset)
    if (!code) return

    if (side === 'left') onUpdate({ leftCode: code })
    else onUpdate({ rightCode: code })

    setActiveSide(side)
    setActiveTab('code')
  }

  const gridColsClass = desktopColumns === 2 ? 'md:grid-cols-2' : 'md:grid-cols-1'

  return (
    <section
      className="nb-code-widgets-01"
      style={{ paddingTop, paddingRight, paddingBottom, paddingLeft }}
    >
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        {/* Export/public: two embedded code roots, each mounted by export runtime */}
        <div className={`grid grid-cols-1 ${gridColsClass}`} style={{ gap: gapPx }}>
          <div data-nb-code-embed="1" data-nb-code-render="inline" className="min-w-0">
            <script type="application/json" data-nb-code-embed-config="1" dangerouslySetInnerHTML={{ __html: safeJsonForScriptTag(leftPayload) }} />
            <div data-nb-code-embed-mount="1" />
          </div>

          {desktopColumns === 2 ? (
            <div data-nb-code-embed="1" data-nb-code-render="inline" className="min-w-0">
              <script type="application/json" data-nb-code-embed-config="1" dangerouslySetInnerHTML={{ __html: safeJsonForScriptTag(rightPayload) }} />
              <div data-nb-code-embed-mount="1" />
            </div>
          ) : null}
        </div>

        {/* Editor-only UI */}
        {!isStaticExport ? (
          <div className="mt-4">
            {canEdit ? (
              <div className="nb-surface border overflow-hidden">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 px-4 py-3 bg-snow border-b border-light-gray">
                  <div>
                    <div className="text-sm font-semibold text-night">Виджеты — 1/2 колонки + пресеты</div>
                    <div className="text-xs text-slate">В редакторе превью всегда в iframe. На сайте/в экспорте — inline, без iframe.</div>
                  </div>

                  <div className="inline-flex flex-wrap gap-2">
                    <button type="button" className={`btn btn-xs ${activeSide === 'left' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveSide('left')}>
                      Левый
                    </button>
                    <button
                      type="button"
                      className={`btn btn-xs ${activeSide === 'right' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setActiveSide('right')}
                      disabled={desktopColumns !== 2}
                      title={desktopColumns !== 2 ? 'Включите 2 колонки, чтобы редактировать правый виджет' : ''}
                    >
                      Правый
                    </button>

                    <span className="mx-1 h-6 w-px bg-light-gray" />

                    <button type="button" className={`btn btn-xs ${activeTab === 'result' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('result')}>
                      Результат
                    </button>
                    <button type="button" className={`btn btn-xs ${activeTab === 'code' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('code')}>
                      Код
                    </button>

                    <span className="mx-1 h-6 w-px bg-light-gray" />

                    <button
                      type="button"
                      className="btn btn-xs btn-secondary"
                      onClick={() => applyPreset(activeSide)}
                      disabled={activeSide === 'right' && desktopColumns !== 2}
                    >
                      Применить пресет
                    </button>
                  </div>
                </div>

                {activeTab === 'result' ? (
                  merged.showPreviewInEditor !== false ? (
                    <div className="p-3">
                      <div className={`grid grid-cols-1 ${gridColsClass}`} style={{ gap: gapPx }}>
                        <div className="rounded-xl overflow-hidden border border-light-gray bg-white">
                          <iframe title="Left widget preview" sandbox="allow-scripts" style={{ width: '100%', height: 360, border: 0, display: 'block' }} srcDoc={leftSrcDoc} />
                        </div>
                        {desktopColumns === 2 ? (
                          <div className="rounded-xl overflow-hidden border border-light-gray bg-white">
                            <iframe title="Right widget preview" sandbox="allow-scripts" style={{ width: '100%', height: 360, border: 0, display: 'block' }} srcDoc={rightSrcDoc} />
                          </div>
                        ) : null}
                      </div>
                      <div className="mt-2 text-xs text-slate">Совет: если превью тормозит — выключите его в настройках блока.</div>
                    </div>
                  ) : (
                    <div className="p-4 text-sm text-slate">Превью в редакторе выключено.</div>
                  )
                ) : (
                  <div className="p-3">
                    {activeSide === 'left' ? (
                      <div>
                        <div className="text-xs font-semibold text-night mb-2">Левый виджет</div>
                        <textarea
                          className="nb-input font-mono text-xs p-3"
                          rows={14}
                          value={leftCode}
                          onKeyDown={handleCodeTextareaKeyDown}
                          onChange={(e) => onUpdate({ leftCode: e.target.value })}
                          spellCheck={false}
                        />
                        <div className="mt-2 text-xs text-slate">Пресет: {leftPreset}</div>
                      </div>
                    ) : (
                      <div>
                        <div className="text-xs font-semibold text-night mb-2">Правый виджет</div>
                        <textarea
                          className="nb-input font-mono text-xs p-3"
                          rows={14}
                          value={rightCode}
                          onKeyDown={handleCodeTextareaKeyDown}
                          onChange={(e) => onUpdate({ rightCode: e.target.value })}
                          spellCheck={false}
                        />
                        <div className="mt-2 text-xs text-slate">Пресет: {rightPreset}</div>
                      </div>
                    )}

                    <div className="mt-3 text-xs text-slate">
                      Важно: inline-код выполняется на странице. Вставляйте только то, чему доверяете.
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-sm text-slate">Выделите блок, чтобы редактировать коды виджетов и применять пресеты.</div>
            )}
          </div>
        ) : null}
      </div>
    </section>
  )
}
