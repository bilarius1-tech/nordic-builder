import { useMemo, useState } from 'react'
import { useEditorStore } from '@store/editorStore'
import type { ProjectForm, ProjectFormField, ProjectFormFieldType } from '@/types'
import { v4 as uuidv4 } from 'uuid'
import { TelegramLeadFormPanel } from '@components/TelegramLeadFormPanel'
import NbIcon from '@components/UI/NbIcon'

interface FormsModalProps {
  isOpen: boolean
  onClose: () => void
}

function makeSafeFieldName(raw: string): string {
  const s = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '')
  if (!s) return ''
  if (!/^[a-z]/.test(s)) return `f_${s}`
  return s
}

function uniqueName(base: string, used: Set<string>): string {
  const b = makeSafeFieldName(base)
  if (!b) return ''
  if (!used.has(b)) return b
  for (let i = 2; i < 200; i++) {
    const n = `${b}_${i}`
    if (!used.has(n)) return n
  }
  return `${b}_${Date.now()}`
}

function defaultFields(): ProjectFormField[] {
  return [
    {
      id: uuidv4(),
      type: 'text',
      name: 'name',
      label: 'Имя',
      required: false,
      placeholder: '',
    },
    {
      id: uuidv4(),
      type: 'phone',
      name: 'phone',
      label: 'Телефон',
      required: false,
      placeholder: '+7…',
      mask: '+7 (999) 999-99-99',
    },
    {
      id: uuidv4(),
      type: 'textarea',
      name: 'message',
      label: 'Комментарий',
      required: false,
      placeholder: '',
    },
  ]
}

function sanitizePhoneMask(raw: any): string {
  const s = String(raw ?? '')
    .trim()
    .slice(0, 80)
  if (!s) return ''
  // Allow only a safe subset (no quotes / angle brackets).
  const safe = s.replace(/[^0-9#9+()\-\s]/g, '')
  return safe
}

function countMaskSlots(mask: any): number {
  try {
    return (String(mask || '').match(/[9#]/g) || []).length
  } catch {
    return 0
  }
}

function defaultConsent() {
  return {
    enabled: true,
    text: 'Оставляя заявку, вы соглашаетесь на обработку персональных данных.',
    policyUrl: '',
    linkText: 'Политика конфиденциальности',
  }
}

function makeDefaultForm(): ProjectForm {
  return {
    id: uuidv4(),
    title: 'Форма заявки',
    formKey: `lf_${uuidv4().replace(/-/g, '')}`,
    phoneMask: '+7 (999) 999-99-99',
    consent: defaultConsent(),
    fields: defaultFields(),
  }
}

const FIELD_TYPE_LABELS: Record<ProjectFormFieldType, string> = {
  text: 'Текст',
  phone: 'Телефон',
  textarea: 'Текст (длинный)',
  checkbox: 'Чекбокс',
  select: 'Список (select)',
  date: 'Дата',
}

export default function FormsModal({ isOpen, onClose }: FormsModalProps) {
  const project = useEditorStore((s) => s.project)
  const updateProjectSettings = useEditorStore((s) => s.updateProjectSettings)

  const forms: ProjectForm[] = useMemo(() => {
    const raw = (project as any)?.settings?.forms
    return Array.isArray(raw) ? (raw as any) : []
  }, [project])

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [openFieldMap, setOpenFieldMap] = useState<Record<string, boolean>>({})

  const selected = useMemo(() => {
    const id = String(selectedId || '').trim()
    if (!id) return forms[0] || null
    return forms.find((f) => String(f?.id || '') === id) || forms[0] || null
  }, [forms, selectedId])

  const patchForms = (next: ProjectForm[]) => {
    updateProjectSettings({ forms: next })
  }

  const upsertSelected = (patch: Partial<ProjectForm>) => {
    if (!selected) return
    const next = forms.map((f) => {
      if (String(f.id) !== String(selected.id)) return f
      return { ...f, ...patch }
    })
    patchForms(next)
  }

  const updateField = (fieldId: string, patch: Partial<ProjectFormField>) => {
    if (!selected) return
    const nextFields = (selected.fields || []).map((fld) => (String(fld.id) === String(fieldId) ? { ...fld, ...patch } : fld))
    upsertSelected({ fields: nextFields })
  }

  const removeField = (fieldId: string) => {
    if (!selected) return
    const nextFields = (selected.fields || []).filter((f) => String(f.id) !== String(fieldId))
    upsertSelected({ fields: nextFields })

    setOpenFieldMap((prev) => {
      if (!prev || !prev[String(fieldId)]) return prev
      const next = { ...prev }
      delete next[String(fieldId)]
      return next
    })
  }

  const moveField = (fieldId: string, dir: -1 | 1) => {
    if (!selected) return
    const fields = Array.isArray(selected.fields) ? selected.fields.slice() : []
    const idx = fields.findIndex((f) => String(f?.id || '') === String(fieldId))
    if (idx < 0) return
    const nextIdx = idx + dir
    if (nextIdx < 0 || nextIdx >= fields.length) return
    const tmp = fields[idx]
    fields[idx] = fields[nextIdx]
    fields[nextIdx] = tmp
    upsertSelected({ fields })
  }

  const addField = (type: ProjectFormFieldType) => {
    if (!selected) return

    const used = new Set<string>((selected.fields || []).map((f) => String(f?.name || '').trim()).filter(Boolean))

    const base =
      type === 'phone'
        ? 'phone'
        : type === 'date'
          ? 'date'
        : type === 'textarea'
          ? 'message'
          : type === 'checkbox'
            ? 'agree'
            : type === 'select'
              ? 'select'
              : 'text'

    const name = uniqueName(base, used) || `f_${Date.now()}`

    const fld: ProjectFormField = {
      id: uuidv4(),
      type,
      name,
      label:
        type === 'phone'
          ? 'Телефон'
          : type === 'date'
            ? 'Дата'
          : type === 'textarea'
            ? 'Комментарий'
            : type === 'checkbox'
              ? 'Согласие'
              : type === 'select'
                ? 'Выбор'
                : 'Поле',
      required: false,
      placeholder: type === 'phone' ? '+7…' : '',
      options: type === 'select' ? [{ value: 'option_1', label: 'Вариант 1' }] : undefined,
    }

    upsertSelected({ fields: [...(selected.fields || []), fld] })

    // Автоматически раскрываем только что добавленное поле.
    setOpenFieldMap((prev) => ({ ...(prev || {}), [String(fld.id)]: true }))
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100000]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl mx-4 h-[82vh] overflow-hidden flex" onMouseDown={(e) => e.stopPropagation()}>
        <aside className="w-80 border-r border-light-gray p-3 bg-white">
          <div className="px-3 py-2">
            <div className="text-sm font-semibold text-night">Формы</div>
            <div className="text-xs text-slate mt-1">Глобальные формы проекта (formKey → Telegram)</div>
          </div>

          <div className="mt-2 space-y-1">
            {forms.length === 0 ? (
              <div className="px-3 py-3 rounded-lg bg-snow border border-light-gray text-xs text-slate">Пока нет форм. Создайте первую.</div>
            ) : null}

            {forms.map((f) => {
              const isActive = String(selected?.id || '') === String(f?.id || '')
              return (
                <button
                  key={String(f?.id || '')}
                  type="button"
                  onClick={() => setSelectedId(String(f?.id || ''))}
                  className={`w-full flex items-center justify-between gap-2 px-4 py-3 rounded-lg text-sm transition ${
                    isActive ? 'bg-light-gray text-night' : 'text-slate hover:bg-light-gray/60'
                  }`}
                >
                  <span className="truncate">
                    {String(f?.title || '').trim() || 'Форма'}
                    <div className="text-[11px] text-slate mt-0.5 truncate">formKey: {String((f as any)?.formKey || '')}</div>
                  </span>
                  <span className="text-[11px] text-slate">{Array.isArray((f as any)?.fields) ? (f as any).fields.length : 0}</span>
                </button>
              )
            })}
          </div>

          <div className="mt-3 px-3 space-y-2">
            <button
              type="button"
              onClick={() => {
                const f = makeDefaultForm()
                patchForms([...forms, f])
                setSelectedId(f.id)
              }}
              className="w-full px-3 py-2 rounded-lg bg-pine text-white hover:bg-pine/90 transition text-sm"
            >
              <NbIcon icon="plus" className="inline-block mr-2" size={16} />
              Создать форму
            </button>

            <button
              type="button"
              onClick={() => {
                if (!selected) return
                if (!confirm(`Удалить форму "${selected.title}"?`)) return

                // Remove and also detach from overlays (soft): we don't edit overlays here, just delete.
                const next = forms.filter((f) => String(f.id) !== String(selected.id))
                patchForms(next)
                setSelectedId(next[0]?.id || null)
              }}
              disabled={!selected}
              className="w-full px-3 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition text-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <NbIcon icon="trash" className="inline-block mr-2" size={16} />
              Удалить
            </button>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto">
          <div className="sticky top-0 bg-white border-b border-light-gray px-6 py-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-lg font-bold text-night">{selected?.title || 'Форма'}</div>
              <div className="text-xs text-slate mt-1">Используйте ключ формы (formKey), чтобы подключать получателей в Telegram.</div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="px-3 py-2 rounded-lg border border-light-gray text-slate hover:text-night hover:bg-light-gray/60 transition">
                Закрыть
              </button>
            </div>
          </div>

          {!selected ? (
            <div className="p-6 text-sm text-slate">Создайте форму, чтобы начать.</div>
          ) : (
            <div className="p-6 space-y-6">
              <div className="rounded-xl border border-light-gray p-4 bg-snow">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate mb-1">Название</label>
                    <input
                      className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-night placeholder:text-slate focus:outline-none focus:ring-2 focus:ring-pine"
                      value={selected.title}
                      onChange={(e) => upsertSelected({ title: e.target.value })}
                      placeholder="Например: Заявка на консультацию"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate mb-1">Ключ формы (formKey)</label>
                    <input
                      className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-night placeholder:text-slate focus:outline-none focus:ring-2 focus:ring-pine font-mono text-sm"
                      value={String(selected.formKey || '')}
                      onChange={(e) => upsertSelected({ formKey: e.target.value.trim() })}
                      placeholder="lf_..."
                    />
                    <div className="text-[11px] text-slate mt-1">Должен быть стабильным, чтобы получатели в Telegram не потерялись.</div>
                  </div>
                </div>
              </div>

              <details className="rounded-xl border border-light-gray p-4 bg-white">
                <summary className="cursor-pointer select-none text-night">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="text-sm font-semibold text-night">Telegram (получатели)</div>
                      <div className="text-xs text-slate mt-1">
                        Подписчики подключаются к <span className="font-mono">formKey</span>. Оверлей/блок на сайте просто использует этот ключ.
                      </div>
                    </div>
                    <div className="text-xs text-slate mt-0.5">Свернуть/развернуть</div>
                  </div>
                </summary>

                {String(selected.formKey || '').trim() ? (
                  <div className="mt-3">
                    <TelegramLeadFormPanel formKey={String(selected.formKey || '').trim()} />
                  </div>
                ) : (
                  <div className="mt-3 text-sm text-slate">Укажите formKey, чтобы подключать получателей.</div>
                )}
              </details>

              <details className="rounded-xl border border-light-gray p-4 bg-white" open>
                <summary className="cursor-pointer select-none text-night">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="text-sm font-semibold text-night">Настройки формы</div>
                      <div className="text-xs text-slate mt-1">Маска телефона и юридическое согласие.</div>
                    </div>
                    <div className="text-xs text-slate mt-0.5">Свернуть/развернуть</div>
                  </div>
                </summary>

                <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="block text-xs font-semibold text-slate">Маска телефона (по умолчанию)</label>
                      <button
                        type="button"
                        className="text-[11px] text-pine hover:underline"
                        onClick={() => upsertSelected({ phoneMask: '+7 (999) 999-99-99' })}
                      >
                        Вставить шаблон
                      </button>
                    </div>
                    <input
                      className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-night placeholder:text-slate focus:outline-none focus:ring-2 focus:ring-pine font-mono text-sm"
                      value={String((selected as any)?.phoneMask || '')}
                      onChange={(e) => upsertSelected({ phoneMask: sanitizePhoneMask(e.target.value) })}
                      placeholder={'+7 (999) 999-99-99'}
                    />
                    <div className="text-[11px] text-slate mt-1">Используйте <span className="font-mono">9</span> или <span className="font-mono">#</span> как плейсхолдер цифры. Маска берётся из поля «Телефон», а если там пусто — из этой настройки.</div>
                    {String((selected as any)?.phoneMask || '').trim() && countMaskSlots((selected as any)?.phoneMask) < 3 ? (
                      <div className="text-[11px] text-amber-700 mt-1">
                        Маска выглядит неполной: пока в ней меньше 3 плейсхолдеров <span className="font-mono">9/#</span>, она не будет применяться.
                      </div>
                    ) : null}
                  </div>

                  <div className="rounded-lg border border-light-gray bg-snow p-3">
                    <label className="flex items-center gap-2 text-sm text-night">
                      <input
                        type="checkbox"
                        checked={((selected as any)?.consent?.enabled ?? true) !== false}
                        onChange={(e) => {
                          const prev = (selected as any)?.consent && typeof (selected as any).consent === 'object' ? (selected as any).consent : defaultConsent()
                          upsertSelected({ consent: { ...prev, enabled: e.target.checked } })
                        }}
                      />
                      Требовать согласие на обработку персональных данных
                    </label>
                    <div className="text-[11px] text-slate mt-1">Чекбокс будет внизу формы. Без галочки форма не отправится. В Telegram это не передаётся.</div>
                  </div>
                </div>

                {((selected as any)?.consent?.enabled ?? true) !== false ? (
                  <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate mb-1">Текст согласия</label>
                      <textarea
                        className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-night placeholder:text-slate focus:outline-none focus:ring-2 focus:ring-pine"
                        rows={3}
                        value={String((selected as any)?.consent?.text ?? defaultConsent().text)}
                        onChange={(e) => {
                          const prev = (selected as any)?.consent && typeof (selected as any).consent === 'object' ? (selected as any).consent : defaultConsent()
                          upsertSelected({ consent: { ...prev, text: e.target.value } })
                        }}
                      />
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate mb-1">Ссылка на политику</label>
                        <input
                          className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-night placeholder:text-slate focus:outline-none focus:ring-2 focus:ring-pine font-mono text-sm"
                          value={String((selected as any)?.consent?.policyUrl ?? '')}
                          onChange={(e) => {
                            const prev = (selected as any)?.consent && typeof (selected as any).consent === 'object' ? (selected as any).consent : defaultConsent()
                            upsertSelected({ consent: { ...prev, policyUrl: e.target.value.trim() } })
                          }}
                          placeholder="https://... или /privacy"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate mb-1">Текст ссылки</label>
                        <input
                          className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-night placeholder:text-slate focus:outline-none focus:ring-2 focus:ring-pine"
                          value={String((selected as any)?.consent?.linkText ?? defaultConsent().linkText)}
                          onChange={(e) => {
                            const prev = (selected as any)?.consent && typeof (selected as any).consent === 'object' ? (selected as any).consent : defaultConsent()
                            upsertSelected({ consent: { ...prev, linkText: e.target.value } })
                          }}
                          placeholder="Политика конфиденциальности"
                        />
                      </div>
                    </div>
                  </div>
                ) : null}
              </details>

              <div className="rounded-xl border border-light-gray p-4 bg-white">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <div className="text-sm font-semibold text-night">Поля</div>
                    <div className="text-xs text-slate mt-1">Настройки каждого поля можно свернуть/развернуть.</div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="relative">
                      <select
                        className="px-3 py-2 rounded-lg border border-light-gray text-sm bg-white text-night"
                        value=""
                        onChange={(e) => {
                          const t = e.target.value as ProjectFormFieldType
                          if (!t) return
                          addField(t)
                          e.currentTarget.value = ''
                        }}
                      >
                        <option value="">Добавить поле…</option>
                        {(['text', 'phone', 'date', 'textarea', 'checkbox', 'select'] as ProjectFormFieldType[]).map((t) => (
                          <option key={t} value={t}>
                            {FIELD_TYPE_LABELS[t]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  {(selected.fields || []).length === 0 ? (
                    <div className="text-sm text-slate">Пока нет полей.</div>
                  ) : null}

                  {(selected.fields || []).map((fld) => {
                    const isSelect = fld.type === 'select'
                    const label = String(fld.label || '').trim() || String(fld.name || '')
                    const isPhone = fld.type === 'phone'

                    return (
                      <details
                        key={fld.id}
                        className="rounded-xl border border-light-gray p-4 bg-snow"
                        open={!!openFieldMap[String(fld.id)]}
                        onToggle={(e) => {
                          const isOpen = (e.currentTarget as HTMLDetailsElement).open
                          const id = String(fld.id)
                          setOpenFieldMap((prev) => ({ ...(prev || {}), [id]: isOpen }))
                        }}
                      >
                        <summary className="cursor-pointer select-none text-night">
                          <div className="flex items-center justify-between gap-3">
                            <div className="text-sm font-semibold text-night">
                              {label}
                              {fld.required ? <span className="text-rose-600"> *</span> : null}
                              <span className="text-xs font-normal text-slate"> · {FIELD_TYPE_LABELS[fld.type]} · ({fld.name})</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                className="px-2 py-1 rounded-md border border-light-gray bg-white text-slate hover:text-night hover:bg-light-gray/40 transition text-xs"
                                onClick={(e) => {
                                  e.preventDefault()
                                  e.stopPropagation()
                                  moveField(fld.id, -1)
                                }}
                                title="Вверх"
                              >
                                <NbIcon icon="arrow-up" size={14} />
                              </button>
                              <button
                                type="button"
                                className="px-2 py-1 rounded-md border border-light-gray bg-white text-slate hover:text-night hover:bg-light-gray/40 transition text-xs"
                                onClick={(e) => {
                                  e.preventDefault()
                                  e.stopPropagation()
                                  moveField(fld.id, 1)
                                }}
                                title="Вниз"
                              >
                                <NbIcon icon="arrow-down" size={14} />
                              </button>
                              <button
                                type="button"
                                className="text-xs text-rose-700 hover:text-rose-800"
                                onClick={(e) => {
                                  e.preventDefault()
                                  e.stopPropagation()
                                  if (!confirm(`Удалить поле "${fld.label}"?`)) return
                                  removeField(fld.id)
                                }}
                              >
                                Удалить
                              </button>
                            </div>
                          </div>
                        </summary>

                        <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate mb-1">Подпись</label>
                            <input
                              className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-night placeholder:text-slate focus:outline-none focus:ring-2 focus:ring-pine"
                              value={fld.label}
                              onChange={(e) => updateField(fld.id, { label: e.target.value })}
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate mb-1">Ключ поля</label>
                            <input
                              className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-night placeholder:text-slate focus:outline-none focus:ring-2 focus:ring-pine font-mono text-sm"
                              value={fld.name}
                              onChange={(e) => {
                                const nextName = makeSafeFieldName(e.target.value)
                                updateField(fld.id, { name: nextName })
                              }}
                              placeholder="например: email"
                            />
                            <div className="text-[11px] text-slate mt-1">Используется как ключ в данных отправки.</div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate mb-1">Подсказка (placeholder)</label>
                            <input
                              className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-night placeholder:text-slate focus:outline-none focus:ring-2 focus:ring-pine"
                              value={fld.placeholder || ''}
                              onChange={(e) => updateField(fld.id, { placeholder: e.target.value })}
                              disabled={fld.type === 'checkbox'}
                            />
                          </div>

                          {isPhone ? (
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <label className="block text-xs font-semibold text-slate">Маска телефона (для этого поля)</label>
                                <button
                                  type="button"
                                  className="text-[11px] text-pine hover:underline"
                                  onClick={() =>
                                    updateField(fld.id, {
                                      mask: String((selected as any)?.phoneMask || '').trim() || '+7 (999) 999-99-99',
                                    })
                                  }
                                >
                                  Вставить шаблон
                                </button>
                              </div>
                              <input
                                className="w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-night placeholder:text-slate focus:outline-none focus:ring-2 focus:ring-pine font-mono text-sm"
                                value={String((fld as any)?.mask || '')}
                                onChange={(e) => updateField(fld.id, { mask: sanitizePhoneMask(e.target.value) })}
                                placeholder={String((selected as any)?.phoneMask || '+7 (999) 999-99-99')}
                              />
                              <div className="text-[11px] text-slate mt-1">Если оставить пусто — будет использоваться маска формы по умолчанию.</div>
                              {String((fld as any)?.mask || '').trim() && countMaskSlots((fld as any)?.mask) < 3 ? (
                                <div className="text-[11px] text-amber-700 mt-1">
                                  Маска выглядит неполной: пока в ней меньше 3 плейсхолдеров <span className="font-mono">9/#</span>, она не будет применяться.
                                </div>
                              ) : null}
                            </div>
                          ) : null}

                          <label className="flex items-center gap-2 text-sm text-slate mt-6">
                            <input
                              type="checkbox"
                              checked={!!fld.required}
                              onChange={(e) => updateField(fld.id, { required: e.target.checked })}
                            />
                            Обязательное поле
                          </label>
                        </div>

                        {isSelect ? (
                          <div className="mt-4">
                            <div className="text-xs font-semibold text-slate mb-2">Опции</div>
                            <div className="space-y-2">
                              {(fld.options || []).map((opt, idx) => (
                                <div key={idx} className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                                  <input
                                    className="px-3 py-2 border border-light-gray rounded-lg font-mono text-sm bg-white text-night placeholder:text-slate"
                                    value={opt.value}
                                    onChange={(e) => {
                                      const next = [...(fld.options || [])]
                                      next[idx] = { ...next[idx], value: e.target.value }
                                      updateField(fld.id, { options: next })
                                    }}
                                    placeholder="значение"
                                  />
                                  <input
                                    className="px-3 py-2 border border-light-gray rounded-lg bg-white text-night placeholder:text-slate"
                                    value={opt.label}
                                    onChange={(e) => {
                                      const next = [...(fld.options || [])]
                                      next[idx] = { ...next[idx], label: e.target.value }
                                      updateField(fld.id, { options: next })
                                    }}
                                    placeholder="подпись"
                                  />
                                </div>
                              ))}
                            </div>
                            <div className="mt-2">
                              <button
                                type="button"
                                className="px-3 py-2 rounded-lg border border-light-gray text-slate hover:text-night hover:bg-light-gray/40 transition text-sm"
                                onClick={() => {
                                  const next = [...(fld.options || [])]
                                  next.push({ value: `option_${next.length + 1}`, label: `Вариант ${next.length + 1}` })
                                  updateField(fld.id, { options: next })
                                }}
                              >
                                <NbIcon icon="plus" className="inline-block mr-2" size={16} />
                                Добавить опцию
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </details>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
