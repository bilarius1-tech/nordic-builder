import { useEffect, useMemo, useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { codeCodepen01Default } from './data'

function clampInt(v: any, min: number, max: number, fallback: number) {
  const n = Number.parseInt(String(v ?? ''), 10)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function toEmbedUrl(penUrl: string, opts: { defaultTab: string; themeId: string; editable: boolean; preview: boolean }) {
  const raw = String(penUrl || '').trim()
  if (!raw) return ''

  try {
    const u = new URL(raw)

    // Normalize path: /{user}/pen/{id} -> /{user}/embed/{id}
    // Also allow already embedded /embed/
    const parts = u.pathname.split('/').filter(Boolean)
    const penIdx = parts.findIndex((p) => p === 'pen')
    const embedIdx = parts.findIndex((p) => p === 'embed')

    if (penIdx !== -1 && parts[penIdx + 1]) {
      parts[penIdx] = 'embed'
    } else if (embedIdx === -1) {
      // If unknown shape, leave as is, but many users paste /pen/.
    }

    // Rebuild pathname (keep leading slash)
    u.pathname = '/' + parts.join('/')

    // Apply query params
    const defaultTab = String(opts.defaultTab || 'result')
    const themeId = String(opts.themeId || 'light')

    u.searchParams.set('default-tab', defaultTab)
    u.searchParams.set('theme-id', themeId)
    u.searchParams.set('editable', opts.editable ? 'true' : 'false')
    u.searchParams.set('preview', opts.preview ? 'true' : 'false')

    // Keep https
    u.protocol = 'https:'

    return u.toString()
  } catch {
    return raw
  }
}

export function CodeCodepen01Editor(props: BlockRenderProps) {
  const { data, layout } = props
  const d: any = data || {}
  const l: any = layout || {}

  const canEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const merged = {
    ...codeCodepen01Default,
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

  const penUrl = String(merged.penUrl || '')
  const defaultTab = String(merged.defaultTab || 'result')
  const themeId = String(merged.themeId || 'light')
  const heightPx = clampInt(merged.heightPx, 200, 2000, 420)
  const editable = merged.editable === true
  const preview = merged.preview !== false
  const loading = String(merged.loading || 'lazy') === 'eager' ? 'eager' : 'lazy'
  const allowFullscreen = merged.allowFullscreen !== false

  const embedUrl = useMemo(() => {
    return toEmbedUrl(penUrl, { defaultTab, themeId, editable, preview })
  }, [penUrl, defaultTab, themeId, editable, preview])

  const [activeTab, setActiveTab] = useState<'result' | 'settings'>('result')
  useEffect(() => {
    if (!canEdit) setActiveTab('result')
  }, [canEdit])

  const iframeTitle = 'CodePen embed'

  return (
    <section
      className="nb-code-codepen-01"
      style={{ paddingTop, paddingRight, paddingBottom, paddingLeft }}
    >
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className="rounded-2xl overflow-hidden border border-light-gray bg-white">
          {(isStaticExport || merged.showPreviewInEditor !== false || !canEdit) ? (
            embedUrl ? (
              <iframe
                title={iframeTitle}
                src={embedUrl}
                style={{ width: '100%', height: `${heightPx}px`, border: 0, display: 'block' }}
                loading={loading as any}
                allow={allowFullscreen ? 'fullscreen' : undefined}
                allowFullScreen={allowFullscreen}
              />
            ) : (
              <div className="p-4 text-sm text-slate">Вставьте ссылку на CodePen.</div>
            )
          ) : (
            <div className="p-4 text-sm text-slate">Превью в редакторе выключено.</div>
          )}
        </div>

        {/* Editor-only UI */}
        {!isStaticExport ? (
          <div className="mt-4">
            {canEdit ? (
              <div className="nb-surface border overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-snow border-b border-light-gray">
                  <div>
                    <div className="text-sm font-semibold text-night">CodePen</div>
                    <div className="text-xs text-slate">Вставьте ссылку на pen — блок сам сделает embed.</div>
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
                      className={`btn btn-xs ${activeTab === 'settings' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setActiveTab('settings')}
                    >
                      Настройки
                    </button>
                  </div>
                </div>

                {activeTab === 'result' ? (
                  <div className="p-3">
                    <div className="text-xs text-slate">Embed URL:</div>
                    <div className="mt-1 font-mono text-xs text-night break-all select-all">{embedUrl || '(пусто)'}</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a
                        className="btn btn-xs btn-secondary"
                        href={penUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Открыть pen
                      </a>
                      <a
                        className="btn btn-xs btn-secondary"
                        href={embedUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Открыть embed
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="p-3">
                    <label className="block text-xs font-semibold text-slate mb-2">Ссылка на CodePen</label>
                    <input
                      className="nb-input text-sm px-3 py-2"
                      value={penUrl}
                      onChange={(e) => onUpdate({ penUrl: e.target.value })}
                      placeholder="https://codepen.io/{user}/pen/{id}"
                    />

                    <div className="mt-3 text-xs text-slate">
                      Высоту/табы/тему удобнее менять в панели настроек блока (справа) — тут только быстрый доступ.
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-sm text-slate">Выделите блок, чтобы редактировать ссылку и настройки.</div>
            )}
          </div>
        ) : null}
      </div>
    </section>
  )
}
