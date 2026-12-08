import { useEffect, useMemo, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { BlockRenderProps } from '@/types'
import { codeEmbed01Default } from './data'

function safeJsonForScriptTag(value: any) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

function clampInt(v: any, min: number, max: number, fallback: number) {
  const n = Number.parseInt(String(v ?? ''), 10)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function normalizeCssSize(raw: any) {
  const s = String(raw ?? '').trim()
  return s
}

function endsWithPercent(s: string) {
  return /%\s*$/.test(s)
}

function isGridView(d: any) {
  return String(d?.editorSlotsView || 'tabs') === 'grid'
}

function slotKey(base: string, slotIndex: number) {
  if (slotIndex === 1) return base
  return `${base}${slotIndex}`
}

function slotTitleKey(slotIndex: number) {
  return `slot${slotIndex}Title`
}

function getSlotValue(d: any, base: string, slotIndex: number) {
  return d?.[slotKey(base, slotIndex)]
}

function buildCombinedCode(d: any, slots: number) {
  const mode = String(d?.mode || 'split')

  const joinWithBanner = (parts: string[], kind: 'html' | 'css' | 'js' | 'full') => {
    return parts
      .map((p, idx) => {
        const body = String(p || '')
        if (!body.trim()) return ''
        const n = idx + 1
        return `\n\n/* --- slot ${n} ${kind} --- */\n${body}`
      })
      .filter(Boolean)
      .join('')
      .trim()
  }

  if (mode === 'full') {
    const parts: string[] = []
    for (let i = 1; i <= slots; i++) parts.push(String(getSlotValue(d, 'fullCode', i) ?? ''))
    const fullCombined = joinWithBanner(parts, 'full')
    return { html: '', css: '', js: '', fullCode: fullCombined }
  }

  const htmlParts: string[] = []
  const cssParts: string[] = []
  const jsParts: string[] = []
  for (let i = 1; i <= slots; i++) {
    htmlParts.push(String(getSlotValue(d, 'html', i) ?? ''))
    cssParts.push(String(getSlotValue(d, 'css', i) ?? ''))
    jsParts.push(String(getSlotValue(d, 'js', i) ?? ''))
  }

  const htmlCombined = htmlParts
    .map((p, idx) => {
      const body = String(p || '')
      if (!body.trim()) return ''
      const n = idx + 1
      return `\n\n<!-- slot ${n} -->\n${body}`
    })
    .filter(Boolean)
    .join('')
    .trim()

  const cssCombined = joinWithBanner(cssParts, 'css')
  const jsCombined = joinWithBanner(jsParts, 'js')

  return { html: htmlCombined, css: cssCombined, js: jsCombined, fullCode: '' }
}

function buildIframeSrcDoc(d: any, opts?: { diagnostics?: boolean }) {
  const mode = String(d?.mode || 'split')
  const runJs = d?.runJs !== false
  const diagnostics = !!opts?.diagnostics

  const parseUrls = (raw: any) => {
    return String(raw || '')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((u) => !/^javascript:/i.test(u))
  }

  const externalCss = parseUrls(d?.externalCssUrls)
  const externalJs = parseUrls(d?.externalJsUrls)

  const slots = clampInt(d?.editorColumns, 1, 3, 1)
  const combined = buildCombinedCode(d, slots)

  if (mode === 'full') {
    const full = String(combined.fullCode ?? '')
    if (!full.trim()) return '<!doctype html><meta charset="utf-8" /><body style="margin:0;font-family:system-ui">(пусто)</body>'
    return full
  }

  const html = String(combined.html ?? '')
  const css = String(combined.css ?? '')
  const js = String(combined.js ?? '')

  const baseHref = typeof document !== 'undefined' ? String(document.baseURI || '') : ''
  const baseTag = baseHref ? `<base href="${baseHref.replace(/"/g, '&quot;')}">` : ''

  const linksCss = externalCss.map((u) => `<link rel="stylesheet" href="${u.replace(/"/g, '&quot;')}">`).join('\n')
  const scriptsJs = externalJs.map((u) => `<script src="${u.replace(/"/g, '&quot;')}"></script>`).join('\n')

  const diagScript = diagnostics
    ? `<script>
(function(){
  try{
    var send = function(type, payload){
      try{ parent.postMessage({ __nbCodeEmbedPreview: true, type: type, payload: payload || {} }, '*'); }catch(_e){}
    };
    window.addEventListener('error', function(e){
      send('error', { message: String(e && e.message || ''), filename: String(e && e.filename || ''), lineno: e && e.lineno, colno: e && e.colno, stack: e && e.error && e.error.stack ? String(e.error.stack) : '' });
    });
    window.addEventListener('unhandledrejection', function(e){
      var r = e && e.reason;
      send('rejection', { reason: String(r && r.message ? r.message : r), stack: r && r.stack ? String(r.stack) : '' });
    });
    var orig = console.error;
    console.error = function(){
      try{ send('console.error', { args: Array.prototype.slice.call(arguments).map(function(x){ return String(x); }) }); }catch(_e){}
      return orig.apply(console, arguments);
    };
  }catch(_e){}
})();
</script>`
    : ''

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    ${baseTag}
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${linksCss}
    ${diagScript}
    <style>${css}</style>
  </head>
  <body>
    ${html}
    ${runJs ? scriptsJs : ''}
    ${runJs ? `<script>${js}\\n</script>` : ''}
  </body>
</html>`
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

export function CodeEmbed01Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const canEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const merged = {
    ...codeEmbed01Default,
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

  const widthMode = String(merged.widthMode || 'auto')
  const maxWidthUnit = String(merged.maxWidthUnit || 'px')
  const maxWidthVal = Number.isFinite(Number(merged.maxWidth)) ? Number(merged.maxWidth) : 1140
  const maxWidth = widthMode === 'custom' ? `${maxWidthVal}${maxWidthUnit}` : contentWidth

  const align = String(merged.align || 'center')
  const marginLeft = align === 'left' ? 0 : align === 'right' ? 'auto' : 'auto'
  const marginRight = align === 'right' ? 0 : align === 'left' ? 'auto' : 'auto'

  const editorCols = clampInt(merged.editorColumns, 1, 3, 1)
  const slotsViewGrid = isGridView(merged) && editorCols > 1
  const editorGridCols = clampInt(merged.editorSlotsGridColumns, 1, 3, 2)

  const [activeSlot, setActiveSlot] = useState(1)
  useEffect(() => {
    setActiveSlot((prev) => Math.max(1, Math.min(editorCols, prev)))
  }, [editorCols])

  const [activeTab, setActiveTab] = useState<'result' | 'code'>('result')
  useEffect(() => {
    if (!canEdit) setActiveTab('result')
  }, [canEdit])

  const srcDoc = useMemo(() => buildIframeSrcDoc(merged, { diagnostics: true }), [
    merged.mode,
    merged.fullCode,
    merged.html,
    merged.css,
    merged.js,
    merged.fullCode2,
    merged.html2,
    merged.css2,
    merged.js2,
    merged.fullCode3,
    merged.html3,
    merged.css3,
    merged.js3,
    merged.externalCssUrls,
    merged.externalJsUrls,
    merged.runJs,
    merged.editorColumns,
  ])

  const combined = useMemo(() => buildCombinedCode(merged, editorCols), [
    merged.mode,
    merged.fullCode,
    merged.html,
    merged.css,
    merged.js,
    merged.fullCode2,
    merged.html2,
    merged.css2,
    merged.js2,
    merged.fullCode3,
    merged.html3,
    merged.css3,
    merged.js3,
    merged.editorColumns,
  ])

  const iframeKey = useMemo(() => {
    const payload = `${merged.mode}::${merged.runJs ? '1' : '0'}::${String(combined.fullCode || '').length}::${String(combined.html || '').length}::${String(combined.css || '').length}::${String(combined.js || '').length}::${String(merged.externalCssUrls || '').length}::${String(merged.externalJsUrls || '').length}::${String(merged.heightCss || '').trim()}::${String(merged.heightPx || '')}`
    return payload
  }, [merged.mode, merged.runJs, merged.externalCssUrls, merged.externalJsUrls, merged.heightCss, merged.heightPx, combined.fullCode, combined.html, combined.css, combined.js])

  const runtimePayload = {
    mode: String(merged.mode || 'split'),
    renderMode: String(merged.renderMode || 'iframe'),
    sandbox: merged.sandbox !== false,
    runJs: merged.runJs !== false,
    html: String(combined.html ?? ''),
    css: String(combined.css ?? ''),
    js: String(combined.js ?? ''),
    fullCode: String(combined.fullCode ?? ''),
    externalCssUrls: String(merged.externalCssUrls ?? ''),
    externalJsUrls: String(merged.externalJsUrls ?? ''),
    heightPx: Number.isFinite(Number(merged.heightPx)) ? Number(merged.heightPx) : 320,
    heightCss: normalizeCssSize(merged.heightCss),
    inlineHeightMode: String((merged as any)?.inlineHeightMode || 'auto'),
    inlineHeightCss: normalizeCssSize((merged as any)?.inlineHeightCss),
  }

  const renderMode = String(merged.renderMode || 'iframe')
  const heightPx = clampInt(merged.heightPx, 80, 2400, 320)
  const heightCss = normalizeCssSize(merged.heightCss)
  const isPercentHeight = endsWithPercent(heightCss)
  const iframeHeight: any = heightCss ? (isPercentHeight ? '100%' : heightCss) : heightPx

  const [previewMessages, setPreviewMessages] = useState<any[]>([])
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const msg: any = (e as any)?.data
      if (!msg || msg.__nbCodeEmbedPreview !== true) return
      setPreviewMessages((prev) => {
        const next = [...prev, { ts: Date.now(), ...msg }]
        return next.slice(-20)
      })
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  return (
    <section
      className="nb-code-embed-01"
      data-nb-code-embed="1"
      data-nb-code-render={renderMode}
      style={{
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
      }}
    >
      {/* payload for exported runtime */}
      <script
        type="application/json"
        data-nb-code-embed-config="1"
        dangerouslySetInnerHTML={{ __html: safeJsonForScriptTag(runtimePayload) }}
      />

      <div
        className="mx-auto"
        style={{
          maxWidth,
          marginLeft: marginLeft as any,
          marginRight: marginRight as any,
        }}
      >
        {/* runtime mount point (exported site) */}
        <div data-nb-code-embed-mount="1" />

        {/* Editor-only UI */}
        {!isStaticExport ? (
          <div className="mt-4">
            {canEdit ? (
              <div className="nb-surface border overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-snow border-b border-light-gray">
                  <div className="text-sm font-semibold text-night">Код</div>
                  <div className="inline-flex gap-2">
                    <button
                      type="button"
                      className={`btn btn-xs ${activeTab === 'result' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setActiveTab('result')}
                    >
                      Результат
                    </button>
                    <button
                      type="button"
                      className={`btn btn-xs ${activeTab === 'code' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setActiveTab('code')}
                    >
                      Код
                    </button>
                  </div>
                </div>

                {activeTab === 'result' ? (
                  merged.showPreviewInEditor !== false ? (
                    <div className="p-3">
                      <div className="rounded-xl overflow-hidden border border-light-gray bg-white">
                        <iframe
                          key={iframeKey}
                          title="Code preview"
                          sandbox={merged.sandbox !== false ? 'allow-scripts' : undefined}
                          style={{ width: '100%', height: iframeHeight, minHeight: heightPx, border: 0, display: 'block' }}
                          srcDoc={srcDoc}
                        />
                      </div>
                      {previewMessages.length ? (
                        <div className="mt-3 rounded-xl border border-light-gray bg-snow p-3">
                          <div className="flex items-center justify-between">
                            <div className="text-xs font-semibold text-night">Ошибки/лог в превью</div>
                            <button
                              type="button"
                              className="btn btn-xs btn-secondary"
                              onClick={() => setPreviewMessages([])}
                            >
                              Очистить
                            </button>
                          </div>
                          <div className="mt-2 space-y-2">
                            {previewMessages.slice().reverse().map((m, idx) => (
                              <div key={idx} className="text-xs font-mono text-night whitespace-pre-wrap">
                                [{String(m.type || 'msg')}] {m?.payload ? JSON.stringify(m.payload, null, 0) : ''}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                      <div className="mt-2 text-xs text-slate">
                        В редакторе превью всегда запускается в iframe (чтобы код не ломал интерфейс).
                      </div>
                      {heightCss && isPercentHeight ? (
                        <div className="mt-1 text-xs text-slate">
                          Высота “{heightCss}” — это проценты. Если кажется, что iframe “не вырос”, задайте высоту родительской секции (или используйте, например, 60vh).
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="p-4 text-sm text-slate">Превью в редакторе выключено.</div>
                  )
                ) : (
                  <div className="p-3">
                    {slotsViewGrid ? (
                      <div
                        className="grid gap-3"
                        style={{
                          gridTemplateColumns: editorGridCols === 1 ? '1fr' : editorGridCols === 2 ? '1fr 1fr' : '1fr 1fr 1fr',
                        }}
                      >
                        {Array.from({ length: editorCols }).map((_, i) => {
                          const slot = i + 1
                          const title = String((merged as any)?.[slotTitleKey(slot)] || `Вставка ${slot}`)
                          return (
                            <div key={slot} className="rounded-2xl border border-light-gray bg-white p-3">
                              <div className="flex items-center justify-between gap-2">
                                <div className="text-xs font-semibold text-night">{title}</div>
                                <button
                                  type="button"
                                  className="btn btn-xs btn-secondary"
                                  onClick={() => setActiveSlot(slot)}
                                  title="Сделать активным"
                                >
                                  Активный
                                </button>
                              </div>

                              {canEdit ? (
                                <div className="mt-2">
                                  <label className="block text-xs font-semibold text-slate mb-1">Название</label>
                                  <input
                                    className="nb-input text-sm px-3 py-2"
                                    value={String((merged as any)?.[slotTitleKey(slot)] || `Вставка ${slot}`)}
                                    onChange={(e) => onUpdate({ [slotTitleKey(slot)]: e.target.value })}
                                  />
                                </div>
                              ) : null}

                              {String(merged.mode || 'split') === 'full' ? (
                                <div className="mt-2">
                                  <label className="block text-xs font-semibold text-slate mb-1">Полный код</label>
                                  <textarea
                                    className="nb-input min-h-[160px] font-mono text-xs p-3"
                                    spellCheck={false}
                                    wrap="off"
                                    onKeyDown={handleCodeTextareaKeyDown}
                                    value={String(getSlotValue(merged, 'fullCode', slot) ?? '')}
                                    onChange={(e) => onUpdate({ [slotKey('fullCode', slot)]: e.target.value })}
                                  />
                                </div>
                              ) : (
                                <div className="mt-2 space-y-2">
                                  <div>
                                    <label className="block text-xs font-semibold text-slate mb-1">HTML</label>
                                    <textarea
                                      className="nb-input min-h-[140px] font-mono text-xs p-3"
                                      spellCheck={false}
                                      wrap="off"
                                      onKeyDown={handleCodeTextareaKeyDown}
                                      value={String(getSlotValue(merged, 'html', slot) ?? '')}
                                      onChange={(e) => onUpdate({ [slotKey('html', slot)]: e.target.value })}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-slate mb-1">CSS</label>
                                    <textarea
                                      className="nb-input min-h-[140px] font-mono text-xs p-3"
                                      spellCheck={false}
                                      wrap="off"
                                      onKeyDown={handleCodeTextareaKeyDown}
                                      value={String(getSlotValue(merged, 'css', slot) ?? '')}
                                      onChange={(e) => onUpdate({ [slotKey('css', slot)]: e.target.value })}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-slate mb-1">JS</label>
                                    <textarea
                                      className="nb-input min-h-[140px] font-mono text-xs p-3"
                                      spellCheck={false}
                                      wrap="off"
                                      onKeyDown={handleCodeTextareaKeyDown}
                                      value={String(getSlotValue(merged, 'js', slot) ?? '')}
                                      onChange={(e) => onUpdate({ [slotKey('js', slot)]: e.target.value })}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <>
                        {editorCols > 1 ? (
                          <div className="mb-3 flex flex-wrap items-center gap-2">
                            {Array.from({ length: editorCols }).map((_, i) => {
                              const slot = i + 1
                              const title = String((merged as any)?.[slotTitleKey(slot)] || `Вставка ${slot}`)
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  className={`btn btn-xs ${activeSlot === slot ? 'btn-primary' : 'btn-secondary'}`}
                                  onClick={() => setActiveSlot(slot)}
                                >
                                  {title}
                                </button>
                              )
                            })}
                          </div>
                        ) : null}

                        {canEdit ? (
                          <div className="mb-3">
                            <label className="block text-xs font-semibold text-slate mb-2">Название текущего слота</label>
                            <input
                              className="nb-input text-sm px-3 py-2"
                              value={String((merged as any)?.[slotTitleKey(activeSlot)] || `Вставка ${activeSlot}`)}
                              onChange={(e) => onUpdate({ [slotTitleKey(activeSlot)]: e.target.value })}
                            />
                          </div>
                        ) : null}

                        {String(merged.mode || 'split') === 'full' ? (
                          <div>
                            <label className="block text-xs font-semibold text-slate mb-2">Полный код</label>
                            <textarea
                              className="nb-input min-h-[220px] font-mono text-xs p-3"
                              spellCheck={false}
                              wrap="off"
                              onKeyDown={handleCodeTextareaKeyDown}
                              value={String(getSlotValue(merged, 'fullCode', activeSlot) ?? '')}
                              onChange={(e) => onUpdate({ [slotKey('fullCode', activeSlot)]: e.target.value })}
                            />
                          </div>
                        ) : (
                          <div className="grid gap-3" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
                            <div>
                              <label className="block text-xs font-semibold text-slate mb-2">HTML</label>
                              <textarea
                                className="nb-input min-h-[220px] font-mono text-xs p-3"
                                spellCheck={false}
                                wrap="off"
                                onKeyDown={handleCodeTextareaKeyDown}
                                value={String(getSlotValue(merged, 'html', activeSlot) ?? '')}
                                onChange={(e) => onUpdate({ [slotKey('html', activeSlot)]: e.target.value })}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate mb-2">CSS</label>
                              <textarea
                                className="nb-input min-h-[220px] font-mono text-xs p-3"
                                spellCheck={false}
                                wrap="off"
                                onKeyDown={handleCodeTextareaKeyDown}
                                value={String(getSlotValue(merged, 'css', activeSlot) ?? '')}
                                onChange={(e) => onUpdate({ [slotKey('css', activeSlot)]: e.target.value })}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate mb-2">JS</label>
                              <textarea
                                className="nb-input min-h-[220px] font-mono text-xs p-3"
                                spellCheck={false}
                                wrap="off"
                                onKeyDown={handleCodeTextareaKeyDown}
                                value={String(getSlotValue(merged, 'js', activeSlot) ?? '')}
                                onChange={(e) => onUpdate({ [slotKey('js', activeSlot)]: e.target.value })}
                              />
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    <div className="mt-3 text-xs text-slate">
                      Примечание: на экспортируемом сайте код будет вставлен runtime-ом и может выполняться.
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="nb-surface border p-4 text-sm text-slate">
                Выделите блок, чтобы редактировать код. (Настройки ширины/режима — в правой панели.)
              </div>
            )}
          </div>
        ) : null}
      </div>
    </section>
  )
}
