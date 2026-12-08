import React, { useMemo, useState, useRef, useEffect } from 'react'
import type { Page, SchemaField } from '@/types'
import { useMediaGalleryStore } from '@store/mediaGalleryStore'
import { useEditorStore } from '@store/editorStore'
import { coerceLinkValue, normalizeInternalHrefForPicker, normalizeLink, type LinkKind, type LinkValue } from '@/utils/linkContract'
import NbIcon from '@components/UI/NbIcon'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'

interface LinkFieldRendererProps {
  field: SchemaField
  value?: string | LinkValue
  onChange: (value: LinkValue) => void
  disabled?: boolean
}

function pageSlugToInternalHref(slug: string): string {
  const s = String(slug || '').trim()
  if (!s || s === 'index') return '/'
  return s.startsWith('/') ? s : `/${s}`
}

function normalizeInternalHref(href?: string): string {
  return normalizeInternalHrefForPicker(href)
}

export const LinkFieldRenderer: React.FC<LinkFieldRendererProps> = ({
  field,
  value,
  onChange,
  disabled = false,
}) => {
  const v = useMemo(() => coerceLinkValue(value), [value])
  const resolveUrl = useAssetUrlResolver()

  const allowedKinds = useMemo(() => {
    const raw = (field as any)?.allowedKinds
    if (!Array.isArray(raw) || raw.length === 0) return null
    const set = new Set<string>()
    for (const k of raw) {
      const s = String(k || '').trim()
      if (s) set.add(s)
    }
    return set.size ? set : null
  }, [field])

  const kindOptions = useMemo(() => {
    const all: Array<{ kind: LinkKind; label: string }> = [
      { kind: 'none', label: 'Без ссылки' },
      { kind: 'external', label: 'Внешняя' },
      { kind: 'internal', label: 'Внутренняя' },
      { kind: 'scroll', label: 'Якорь (#...)' },
      { kind: 'popup', label: 'Всплывающее окно' },
      { kind: 'phone', label: 'Телефон' },
      { kind: 'email', label: 'Email' },
      { kind: 'file', label: 'Файл' },
      { kind: 'custom', label: 'Custom' },
    ]

    if (!allowedKinds) return all

    // Always keep "none" and include only allowed kinds.
    const filtered = all.filter((o) => o.kind === 'none' || allowedKinds.has(o.kind))
    // If current kind is not allowed (legacy data), show it so user can change it.
    if (v.kind && v.kind !== 'none' && !filtered.some((o) => o.kind === v.kind)) {
      const legacy = all.find((o) => o.kind === v.kind)
      if (legacy) filtered.push({ ...legacy, label: `${legacy.label} (не в пресетах)` })
    }
    return filtered
  }, [allowedKinds, v.kind])

  const projectPages = useEditorStore((s) => (s.project?.pages as Page[]) || [])
  const projectOverlays = useEditorStore((s) => ((s.project as any)?.settings?.overlays as any[]) || [])
  const internalPageOptions = useMemo(() => {
    const pages = Array.isArray(projectPages) ? projectPages : []
    return pages.map((p) => {
      const href = pageSlugToInternalHref(p?.slug)
      return {
        id: String(p?.id || ''),
        name: String(p?.name || href),
        slug: String(p?.slug || ''),
        href,
      }
    })
  }, [projectPages])

  const popupOptions = useMemo(() => {
    const ovs = Array.isArray(projectOverlays) ? projectOverlays : []
    const order: Record<string, number> = {
      'popup-modal': 0,
      'popup-lead-form': 1,
      'popup-embed': 2,
    }

    return ovs
      .filter((o) => {
        if (!o) return false
        const t = String(o.type || '')
        return t === 'popup-modal' || t === 'popup-embed' || t === 'popup-lead-form'
      })
      .map((o) => {
        const id = String(o.id || '').trim()
        const title = String(o?.data?.title || '').trim()
        const t = String(o.type || '')
        const enabled = o.enabled !== false
        const labelBase = title ? `${title} (${id})` : id
        const label = enabled ? labelBase : `${labelBase} (выключено)`
        return { id, label, type: t, enabled }
      })
      .filter((x) => !!x.id)
      .sort((a, b) => {
        // Enabled first
        if (!!a.enabled !== !!b.enabled) return a.enabled ? -1 : 1
        const oa = order[String(a.type || '')] ?? 99
        const ob = order[String(b.type || '')] ?? 99
        if (oa !== ob) return oa - ob
        return String(a.label || '').localeCompare(String(b.label || ''), 'ru')
      })
  }, [projectOverlays])

  const selectedPopupId = useMemo(() => {
    if (v.kind !== 'popup') return ''
    const raw = String(v.href || '').trim()
    const m = raw.match(/^#nb-popup:([A-Za-z0-9_-]+)$/)
    return m ? String(m[1] || '') : ''
  }, [v.kind, v.href])

  const selectedInternalHref = useMemo(() => {
    if (v.kind !== 'internal') return ''
    const current = normalizeInternalHref(v.href)
    const hit = internalPageOptions.find((o) => normalizeInternalHref(o.href) === current)
    return hit?.href || ''
  }, [v.kind, v.href, internalPageOptions])

  // Dropdown state for internal pages picker
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const [openUp, setOpenUp] = useState(false)

  const filteredOptions = useMemo(() => {
    const q = String(query || '').toLowerCase().trim()
    if (!q) return internalPageOptions
    return internalPageOptions.filter((p) => (p.name || '').toLowerCase().includes(q) || (p.slug || '').toLowerCase().includes(q) || (p.href || '').toLowerCase().includes(q))
  }, [internalPageOptions, query])

  // keyboard navigation
  const [highlightIdx, setHighlightIdx] = useState(0)
  useEffect(() => setHighlightIdx(0), [open, query])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return setOpen(false)
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setHighlightIdx((s) => Math.min(s + 1, filteredOptions.length - 1))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setHighlightIdx((s) => Math.max(s - 1, 0))
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        const opt = filteredOptions[highlightIdx]
        if (opt) {
          onChange({ ...v, kind: 'internal', href: opt.href, target: v.target || '_self' })
          setQuery('')
          setOpen(false)
          return
        }

        // Manual internal path (works even if there are no pages in the picker)
        const q = String(query || '').trim()
        if (q) {
          onChange({ ...v, kind: 'internal', href: normalizeInternalHrefForPicker(q), target: v.target || '_self' })
          setQuery('')
          setOpen(false)
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, filteredOptions, highlightIdx, v, onChange, query])

  useEffect(() => {
    if (!open) return
    const el = rootRef.current
    const menu = menuRef.current
    if (!el || !menu) return
    const rect = el.getBoundingClientRect()
    const menuHeight = Math.min(240, menu.scrollHeight || 240)
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    if (spaceBelow < menuHeight && spaceAbove > menuHeight) setOpenUp(true)
    else setOpenUp(false)
  }, [open, filteredOptions.length])

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!rootRef.current) return
      if (!rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  const openFilePicker = useMediaGalleryStore((s) => s.openFilePicker)

  const setKind = (kind: LinkKind) => {
    if (kind === 'none') return onChange({ kind: 'none' })
    if (kind === 'external') return onChange({ kind, href: '', target: '_blank' })
    if (kind === 'internal') return onChange({ kind, href: '', target: '_self' })
    if (kind === 'scroll') return onChange({ kind, href: '#' })
    if (kind === 'email') return onChange({ kind, href: 'mailto:' })
    if (kind === 'phone') return onChange({ kind, href: 'tel:' })
    if (kind === 'file') return onChange({ kind, href: '', target: '_blank' })
    if (kind === 'popup') {
      const first = popupOptions[0]?.id
      return onChange({ kind, href: first ? `#nb-popup:${first}` : '#nb-popup:', target: '_self' })
    }
    return onChange({ kind, href: '' })
  }

  const label = (
    <label className="nb-sidebar-label">
      {field.label}
      {field.required && <span className="text-red-500 ml-1">*</span>}
    </label>
  )

  const controlClass = 'nb-sidebar-control'

  const iconBtnClass = 'nb-sidebar-icon-btn'

  const canEdit = !disabled && v.kind !== 'none' && v.kind !== 'popup'
  const normalized = useMemo(() => normalizeLink(v), [v])
  const resolvedHref = useMemo(() => {
    const h = String(normalized.href || '')
    if (!h) return ''
    return resolveUrl(h) || ''
  }, [normalized.href, resolveUrl])
  const canOpen = !!resolvedHref && v.kind !== 'none' && v.kind !== 'popup'
  const canClear = (!!v.href || !!normalized.href) && v.kind !== 'none'

  const openLink = () => {
    if (!canOpen) return
    try {
      window.open(resolvedHref, normalized.target || v.target || '_blank')
    } catch {
      // noop
    }
  }

  const clearLink = () => {
    if (!canClear) return
    onChange({ kind: 'none' })
  }

  const pendingAutoPopupRequestIdRef = useRef<string | null>(null)
  const pendingAutoPopupTypeRef = useRef<'popup-modal' | 'popup-embed' | 'popup-lead-form' | null>(null)

  useEffect(() => {
    const onCreated = (e: Event) => {
      const ce = e as CustomEvent
      const d: any = ce?.detail || {}
      const requestId = String(d.requestId || '').trim()
      const id = String(d.id || '').trim()
      const type = String(d.type || '').trim()

      const pending = String(pendingAutoPopupRequestIdRef.current || '').trim()
      if (!pending || !requestId || requestId !== pending) return
      const wanted = pendingAutoPopupTypeRef.current
      if (!id) return
      if (wanted && type !== wanted) return
      if (type !== 'popup-modal' && type !== 'popup-embed' && type !== 'popup-lead-form') return

      pendingAutoPopupRequestIdRef.current = null
      pendingAutoPopupTypeRef.current = null
      onChange({ kind: 'popup', href: `#nb-popup:${id}`, target: '_self' })
    }

    window.addEventListener('nb:overlay-created', onCreated as any)
    return () => window.removeEventListener('nb:overlay-created', onCreated as any)
  }, [onChange])

  const openSiteOverlays = (autoCreateType?: 'popup-modal' | 'popup-embed' | 'popup-lead-form') => {
    try {
      const requestId = autoCreateType
        ? `lf_${Date.now()}_${Math.random().toString(16).slice(2)}`
        : ''

      if (autoCreateType) {
        pendingAutoPopupRequestIdRef.current = requestId
        pendingAutoPopupTypeRef.current = autoCreateType
      }

      window.dispatchEvent(
        new CustomEvent('nb:open-site-settings', {
          detail: {
            tab: 'overlays',
            autoAddOverlayType: autoCreateType || undefined,
            requestId: requestId || undefined,
          },
        })
      )
    } catch {
      // noop
    }
  }

  const hrefPlaceholder = useMemo(() => {
    if (v.kind === 'external') return 'https://example.com'
    if (v.kind === 'internal') return '/about'
    if (v.kind === 'scroll') return '#section'
    if (v.kind === 'phone') return 'tel:+79990000000'
    if (v.kind === 'email') return 'mailto:mail@example.com'
    return ''
  }, [v.kind])

  return (
    <div>
      {label}

      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <select
            disabled={disabled}
            value={v.kind}
            onChange={(e) => setKind(e.target.value as LinkKind)}
            className={`${controlClass} ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
          >
            {kindOptions.map((o) => (
              <option key={o.kind} value={o.kind}>
                {o.label}
              </option>
            ))}
          </select>

          <select
            disabled={disabled || v.kind === 'none' || v.kind === 'popup'}
            value={v.target || '_self'}
            onChange={(e) => onChange({ ...v, target: e.target.value as '_self' | '_blank' })}
            className={`${controlClass} ${disabled || v.kind === 'none' || v.kind === 'popup' ? 'bg-gray-100 cursor-not-allowed' : ''}`}
          >
            <option value="_self">В этом окне</option>
            <option value="_blank">В новой вкладке</option>
          </select>
        </div>

        {v.kind === 'popup' ? (
          <div className="space-y-2">
            <div className="text-xs text-slate">
              При клике откроется оверлей (Popup/форма) по ID.
            </div>
            <select
              disabled={disabled}
              value={selectedPopupId}
              onChange={(e) => {
                const id = String(e.target.value || '').trim()
                onChange({ kind: 'popup', href: id ? `#nb-popup:${id}` : '#nb-popup:', target: '_self' })
              }}
              className={`${controlClass} ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
            >
              <option value="">Выберите окно…</option>
              {(() => {
                const modals = popupOptions.filter((p) => p.type === 'popup-modal')
                const forms = popupOptions.filter((p) => p.type === 'popup-lead-form')
                const embeds = popupOptions.filter((p) => p.type === 'popup-embed')

                return (
                  <>
                    {modals.length ? (
                      <optgroup label="Popup">
                        {modals.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                    {forms.length ? (
                      <optgroup label="Форма (заявки в Telegram)">
                        {forms.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                    {embeds.length ? (
                      <optgroup label="Код">
                        {embeds.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                  </>
                )
              })()}
            </select>
            {popupOptions.length === 0 ? (
              <div className="text-xs text-amber-700">
                Окон пока нет. Добавьте в «Настройки сайта → Оверлеи» тип «Popup», «Popup: форма заявки» или «Popup: форма / любой код».
              </div>
            ) : null}

            {!disabled ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {popupOptions.length === 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => openSiteOverlays('popup-modal')}
                      className="h-8 px-3 rounded-lg border border-light-gray bg-white text-[12px] text-night hover:bg-light-gray/40 transition"
                    >
                      Создать Popup
                    </button>
                    <button
                      type="button"
                      onClick={() => openSiteOverlays('popup-lead-form')}
                      className="h-8 px-3 rounded-lg border border-light-gray bg-white text-[12px] text-night hover:bg-light-gray/40 transition"
                    >
                      Создать Popup-форму
                    </button>
                    <button
                      type="button"
                      onClick={() => openSiteOverlays('popup-embed')}
                      className="h-8 px-3 rounded-lg border border-light-gray bg-white text-[12px] text-night hover:bg-light-gray/40 transition"
                    >
                      Создать Popup с кодом
                    </button>
                    <button
                      type="button"
                      onClick={() => openSiteOverlays()}
                      className="h-8 px-3 rounded-lg border border-light-gray bg-white text-[12px] text-slate hover:text-night hover:bg-light-gray/40 transition"
                    >
                      Оверлеи
                    </button>
                    <div className="w-full text-[12px] text-slate">
                      После создания закройте настройки и выберите окно в списке выше.
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => openSiteOverlays()}
                      className="h-8 px-3 rounded-lg border border-light-gray bg-white text-[12px] text-slate hover:text-night hover:bg-light-gray/40 transition"
                    >
                      Управлять окнами
                    </button>
                    <button
                      type="button"
                      onClick={() => openSiteOverlays('popup-modal')}
                      className="h-8 px-3 rounded-lg border border-light-gray bg-white text-[12px] text-night hover:bg-light-gray/40 transition"
                    >
                      + Popup
                    </button>
                    <button
                      type="button"
                      onClick={() => openSiteOverlays('popup-lead-form')}
                      className="h-8 px-3 rounded-lg border border-light-gray bg-white text-[12px] text-night hover:bg-light-gray/40 transition"
                    >
                      + Форма
                    </button>
                    <button
                      type="button"
                      onClick={() => openSiteOverlays('popup-embed')}
                      className="h-8 px-3 rounded-lg border border-light-gray bg-white text-[12px] text-night hover:bg-light-gray/40 transition"
                    >
                      + Код
                    </button>
                  </>
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        {v.kind === 'file' ? (
          <div className="flex gap-2 items-center">
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                openFilePicker(v.href || '', (url) => {
                  onChange({ ...v, kind: 'file', href: url, target: v.target || '_blank' })
                })
              }
              className={`px-3 py-2 rounded-lg border border-light-gray bg-white text-sm transition ${
                disabled ? 'bg-gray-100 cursor-not-allowed text-gray-400' : 'hover:bg-light-gray/40'
              }`}
            >
              Выбрать
            </button>
            <input
              disabled
              type="text"
              value={v.href || ''}
              placeholder="nb-asset://..."
              className="flex-1 min-w-0 px-3 py-2 border border-light-gray rounded-lg bg-gray-100 text-gray-700 text-sm"
            />
            <button
              type="button"
              disabled={disabled || !v.href}
              onClick={clearLink}
              className={`${iconBtnClass} ${disabled || !v.href ? 'opacity-50 cursor-not-allowed' : ''}`}
              title="Очистить"
            >
              <NbIcon icon="fa-times" className="w-4 h-4" />
            </button>
          </div>
        ) : v.kind === 'popup' ? null : (
          <div className="space-y-2">
            <div className="flex gap-2 items-center">
              <input
                disabled={!canEdit}
                type="text"
                value={v.href || ''}
                onChange={(e) => onChange({ ...v, href: e.target.value })}
                placeholder={hrefPlaceholder}
                className={`${controlClass} flex-1 min-w-0 ${!canEdit ? 'bg-gray-100 cursor-not-allowed' : ''}`}
              />

              <button
                type="button"
                onClick={openLink}
                disabled={disabled || !canOpen}
                className={`${iconBtnClass} ${disabled || !canOpen ? 'opacity-50 cursor-not-allowed' : ''}`}
                title="Открыть"
              >
                <NbIcon icon="fa-up-right-from-square" className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={clearLink}
                disabled={disabled || !canClear}
                className={`${iconBtnClass} ${disabled || !canClear ? 'opacity-50 cursor-not-allowed' : ''}`}
                title="Очистить"
              >
                <NbIcon icon="fa-times" className="w-4 h-4" />
              </button>
            </div>

            {v.kind === 'internal' && internalPageOptions.length ? (
              <div ref={rootRef} className="relative">
                <div className="flex gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="Поиск страниц или выбрать…"
                    value={query || selectedInternalHref}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      setOpen(true)
                    }}
                    onFocus={() => setOpen(true)}
                    className={`${controlClass} flex-1 min-w-0`}
                    disabled={disabled}
                  />
                  <button
                    type="button"
                    onClick={() => setOpen((s) => !s)}
                    className={`${iconBtnClass} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                    title="Показать страницы"
                    disabled={disabled}
                  >
                    <NbIcon icon="fa-caret-down" className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const curId = (useEditorStore.getState().currentPageId) || ''
                      const cur = internalPageOptions.find((p) => p.id === curId)
                      if (cur) onChange({ ...v, kind: 'internal', href: cur.href, target: v.target || '_self' })
                    }}
                    className={`${controlClass} px-3 py-2 text-sm`}
                    title="Подставить текущую страницу"
                  >
                    Подставить текущую страницу
                  </button>

                  <div style={{ flex: 1 }} />

                  <button
                    type="button"
                    onClick={() => setOpen((s) => !s)}
                    className={`${iconBtnClass} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                    title="Показать страницы"
                    disabled={disabled}
                  >
                    <NbIcon icon="fa-caret-down" className="w-4 h-4" />
                  </button>
                </div>

                {open ? (
                  <div
                    ref={menuRef}
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      zIndex: 60,
                      maxHeight: 240,
                      overflow: 'auto',
                      boxShadow: '0 8px 24px rgba(11,18,32,0.12)',
                      borderRadius: 8,
                      background: 'white',
                      marginTop: openUp ? undefined : 8,
                      marginBottom: openUp ? 8 : undefined,
                      bottom: openUp ? '100%' : undefined,
                    }}
                  >
                    <div className="p-2">
                      {filteredOptions.length ? (
                        filteredOptions.map((p, idx) => (
                          <button
                            key={p.id || p.href}
                            type="button"
                            onClick={() => {
                              onChange({ ...v, kind: 'internal', href: p.href, target: v.target || '_self' })
                              setQuery('')
                              setOpen(false)
                            }}
                            className={`w-full text-left px-3 py-2 rounded hover:bg-light-gray/40 text-sm ${idx === highlightIdx ? 'bg-light-gray/40' : ''}`}
                          >
                            <div className="font-medium">{p.name}</div>
                            <div className="text-xs text-slate">{p.href}</div>
                          </button>
                        ))
                      ) : (
                        <div className="px-3 py-2 text-sm text-gray-500">Ничего не найдено</div>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        )}
      </div>

      {field.description && <p className="mt-1 text-xs text-gray-500">{field.description}</p>}
    </div>
  )
}
