import { useEffect, useMemo, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { BlockRenderProps } from '@/types'
import { codeInline01Default } from './data'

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

function buildIframeSrcDoc(code: string) {
  const raw = String(code || '')
  if (!raw.trim()) return '<!doctype html><meta charset="utf-8" /><body style="margin:0;font-family:system-ui;padding:12px">(пусто)</body>'
  if (looksLikeFullHtmlDoc(raw)) return raw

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
    ${raw}
  </body>
</html>`
}

export function CodeInline01Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const canEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const merged = {
    ...codeInline01Default,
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

  const [activeTab, setActiveTab] = useState<'result' | 'code'>('result')
  useEffect(() => {
    if (!canEdit) setActiveTab('result')
  }, [canEdit])

  const fullCode = String(merged.fullCode || '')
  const runJs = merged.runJs !== false

  const runtimePayload = {
    mode: 'full',
    renderMode: 'inline',
    sandbox: true,
    runJs,
    html: '',
    css: '',
    js: '',
    fullCode,
    externalCssUrls: '',
    externalJsUrls: '',
    heightPx: 320,
    heightCss: '',
    inlineHeightMode: 'auto',
    inlineHeightCss: '',
  }

  const srcDoc = useMemo(() => {
    return runJs ? buildIframeSrcDoc(fullCode) : buildIframeSrcDoc(fullCode.replace(/<script[\s\S]*?<\/script>/gi, ''))
  }, [fullCode, runJs])

  return (
    <section
      className="nb-code-inline-01"
      data-nb-code-embed="1"
      data-nb-code-render="inline"
      style={{
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
      }}
    >
      {/* payload for exported runtime (scripts/export-runtime/site.js) */}
      <script
        type="application/json"
        data-nb-code-embed-config="1"
        dangerouslySetInnerHTML={{ __html: safeJsonForScriptTag(runtimePayload) }}
      />

      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        {/* runtime mount point (exported site) */}
        <div data-nb-code-embed-mount="1" />

        {/* Editor-only UI */}
        {!isStaticExport ? (
          <div className="mt-4">
            {canEdit ? (
              <div className="nb-surface border overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-snow border-b border-light-gray">
                  <div>
                    <div className="text-sm font-semibold text-night">Inline код (без iframe)</div>
                    <div className="text-xs text-slate">На опубликованной странице/в экспорте будет вставлен inline и высота будет по содержимому.</div>
                  </div>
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
                          title="Inline code preview"
                          sandbox="allow-scripts"
                          style={{ width: '100%', height: 320, border: 0, display: 'block' }}
                          srcDoc={srcDoc}
                        />
                      </div>
                      <div className="mt-2 text-xs text-slate">
                        В редакторе превью всегда в iframe (безопасность). На сайте/в экспорте iframe не будет.
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 text-sm text-slate">Превью в редакторе выключено.</div>
                  )
                ) : (
                  <div className="p-3">
                    <label className="block text-xs font-semibold text-slate mb-2">Код</label>
                    <textarea
                      className="nb-input font-mono text-xs p-3"
                      rows={16}
                      value={fullCode}
                      onKeyDown={handleCodeTextareaKeyDown}
                      onChange={(e) => onUpdate({ fullCode: e.target.value })}
                      spellCheck={false}
                    />
                    <div className="mt-2 text-xs text-slate">
                      Подсказка: чтобы виджет не ломал стили сайта, лучше оборачивать всё в контейнер с уникальным классом.
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-sm text-slate">
                Выделите блок, чтобы редактировать код. На опубликованной странице код будет встроен inline (без iframe).
              </div>
            )}
          </div>
        ) : null}
      </div>
    </section>
  )
}
