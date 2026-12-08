import React, { useMemo, useState } from 'react'
import type { BlockRenderProps, ProjectFormField } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { formProject01Default } from './data'

function inputType(field: ProjectFormField) {
  if (field.type === 'phone') return 'tel'
  if (field.type === 'date') return 'date'
  return 'text'
}

function sanitizePolicyUrl(raw: any): string {
  const s = String(raw || '').trim()
  if (!s) return ''
  if (/^(https?:\/\/|\/)/i.test(s)) return s
  return ''
}

function sanitizePhoneMask(raw: any): string {
  const s = String(raw ?? '')
    .trim()
    .slice(0, 80)
  if (!s) return ''
  const safe = s.replace(/[^0-9#9+()\-\s]/g, '')
  const placeholders = (safe.match(/[9#]/g) || []).length
  if (placeholders < 3) return ''
  return safe
}

export function FormProject01Editor(props: any) {
  const { data, layout, onUpdate, project } = props as BlockRenderProps & any
  const d: any = data || {}
  const l: any = layout || {}

  const globalDesign = props?.project?.globalDesign
  const elements = getElementOverridesMapByView(d?.overrides, props?.viewMode)

  const isEditor = typeof onUpdate === 'function'

  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdateBlock = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const forms = Array.isArray((project as any)?.settings?.forms) ? ((project as any).settings.forms as any[]) : []
  const resolvedForm = useMemo(() => {
    const id = String(d.formId || '').trim()
    if (!id) return null
    return forms.find((f) => String(f?.id || '').trim() === id) || null
  }, [forms, d.formId])

  const title = String(d.title ?? formProject01Default.title)
  const text = String(d.text ?? formProject01Default.text)
  const buttonLabel = String(d.buttonLabel ?? formProject01Default.buttonLabel)

  const maxWidth = String(d.maxWidth || formProject01Default.maxWidth)

  const skin = useBlockSkinAuto({
    ...d,
    // Совместимость: если tone не задан, берём дефолт блока (важно для transparent).
    tone: d?.tone ?? formProject01Default.tone,
  })

  const accentColor = String(d.accentColor || formProject01Default.accentColor)

  const forceMobile = props?.viewMode === 'mobile'
  const { titleSize, subtitleSize } = resolveHeroTypography(
    d,
    {
      forceMobile,
      fallbackTitle: 'clamp(24px, 2.6vw, 30px)',
      fallbackSubtitle: 'clamp(16px, 1.25vw, 18px)',
    }
  )

  const titleStyle: React.CSSProperties = {
    ...(skin.titleStyle || {}),
    ...resolveRoleElementStyle(
      globalDesign,
      elements,
      'title',
      'text',
      'heading',
      titleSize ? ({ ['--nb-font-size' as any]: titleSize } as React.CSSProperties) : undefined,
    ),
  }

  const subtitleStyle: React.CSSProperties = {
    ...(skin.mutedStyle || {}),
    ...resolveRoleElementStyle(
      globalDesign,
      elements,
      'text',
      'text',
      'body',
      subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as React.CSSProperties) : undefined,
    ),
  }

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 80
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 80
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const titleClass = skin.toneTitleClass
  const textClass = skin.toneMutedClass

  const submitUrl = String(d.submitUrl || formProject01Default.submitUrl).trim() || formProject01Default.submitUrl
  const formKey = String(resolvedForm?.formKey || '').trim()

  const phoneMask = sanitizePhoneMask((resolvedForm as any)?.phoneMask)

  const consentObj = resolvedForm && typeof (resolvedForm as any)?.consent === 'object' ? (resolvedForm as any).consent : null
  const consentEnabled = consentObj ? consentObj.enabled !== false : true
  const consentText = String(consentObj?.text || 'Оставляя заявку, вы соглашаетесь на обработку персональных данных.').trim()
  const policyUrl = sanitizePolicyUrl(consentObj?.policyUrl)
  const policyLinkText = String(consentObj?.linkText || 'Политика конфиденциальности').trim()

  const [editorStatus, setEditorStatus] = useState<string>('')

  const onSubmitEditor = (e: React.FormEvent) => {
    if (!isEditor) return
    e.preventDefault()
    setEditorStatus('В редакторе отправка отключена. Проверьте в превью/экспорте.')
  }

  const fields: any[] = Array.isArray(resolvedForm?.fields) ? resolvedForm!.fields : []

  const isTransparentSection = skin.background === 'transparent'
  const panelBg = isTransparentSection
    ? (skin.tone === 'light'
      ? 'color-mix(in srgb, var(--color-background) 8%, transparent)'
      : 'color-mix(in srgb, var(--color-text) 4%, transparent)')
    : 'transparent'
  const panelBorderClass = skin.tone === 'light' ? 'border-white/20' : 'border-light-gray/70'

  const cardSurface = computeCardSurfaceStyle(d)

  return (
    <section
      data-nb-card-bg={cardSurface.dataNbCardBg}
      style={{
        background: skin.background,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        minHeight,
        ...cardSurface.cssVars,
      }}
    >
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className="mx-auto" style={{ maxWidth: `${maxWidth}px` }}>
          <EditableText
            miniToolbar
            as="div"
            className={`${titleClass} ${getStyleSlotRoleClassName('heading')} leading-[1.05]`}
            style={titleStyle}
            enabled={canInlineEdit}
            multiline
            dataNbOverrideKey="title"
            value={title}
            onCommit={(nextValue) => onUpdateBlock({ title: nextValue })}
          />

          {text ? (
            <EditableText
              miniToolbar
              as="div"
              className={`mt-3 ${textClass} ${getStyleSlotRoleClassName('body')} leading-relaxed`}
              style={subtitleStyle}
              enabled={canInlineEdit}
              multiline
              dataNbOverrideKey="text"
              value={text}
              onCommit={(nextValue) => onUpdateBlock({ text: nextValue })}
            />
          ) : null}

          <div
            className={`mt-6 border p-5 ${panelBorderClass}`}
            style={{ background: panelBg, borderRadius: 'var(--surface-radius, 16px)' }}
          >
            {!resolvedForm ? (
              <div className={`text-sm ${textClass}`} style={skin.mutedStyle}>
                Выберите форму в настройках блока (поле «Форма (из проекта)»).
              </div>
            ) : !fields.length ? (
              <div className={`text-sm ${textClass}`} style={skin.mutedStyle}>В выбранной форме нет полей.</div>
            ) : (
              <form
                data-nb-lead-form="1"
                data-nb-form-key={formKey}
                data-nb-form-url={submitUrl}
                data-nb-phone-mask={phoneMask || undefined}
                onSubmit={onSubmitEditor}
                className="grid gap-3"
              >
                <input
                  type="text"
                  name="company"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="absolute -left-[10000px] top-auto h-px w-px opacity-0"
                />

                {fields.map((f) => {
                  const label = String(f.label || f.name || '').trim() || String(f.name || '')
                  const placeholder = String(f.placeholder || '').trim()
                  const required = !!f.required
                  const isPhone = f.type === 'phone'
                  const mask = isPhone ? sanitizePhoneMask((f as any)?.mask || '') || phoneMask : ''

                  const common = {
                    name: String(f.name || ''),
                    required,
                    'data-nb-field-label': label,
                    className: 'nb-input',
                    style: {
                      borderRadius: 'var(--surface-radius, 16px)',
                      ...resolveRoleElementStyle(globalDesign, elements, 'fieldInput', 'text', 'body'),
                    },
                  } as any

                  if (!common.name) return null

                  if (f.type === 'textarea') {
                    return (
                      <label key={String(f.id || common.name)} className="nb-lead-label grid gap-1">
                        <span
                          className={`${getStyleSlotRoleClassName('caption')} text-sm font-semibold ${titleClass}`}
                          style={{
                            ...(skin.titleStyle || {}),
                            ...resolveRoleElementStyle(globalDesign, elements, 'fieldLabel', 'text', 'caption'),
                          }}
                          data-nb-override-key="fieldLabel"
                        >
                          {label}
                        </span>
                        <textarea {...common} placeholder={placeholder} rows={4} data-nb-override-key="fieldInput" />
                      </label>
                    )
                  }

                  if (f.type === 'select') {
                    const opts = Array.isArray(f.options) ? f.options : []
                    return (
                      <label key={String(f.id || common.name)} className="nb-lead-label grid gap-1">
                        <span
                          className={`${getStyleSlotRoleClassName('caption')} text-sm font-semibold ${titleClass}`}
                          style={{
                            ...(skin.titleStyle || {}),
                            ...resolveRoleElementStyle(globalDesign, elements, 'fieldLabel', 'text', 'caption'),
                          }}
                          data-nb-override-key="fieldLabel"
                        >
                          {label}
                        </span>
                        <select {...common} defaultValue="" data-nb-override-key="fieldInput">
                          <option value="" disabled>
                            {placeholder || 'Выберите вариант'}
                          </option>
                          {opts.map((o: any) => (
                            <option key={String(o?.value ?? '')} value={String(o?.value ?? '')}>
                              {String(o?.label ?? o?.value ?? '')}
                            </option>
                          ))}
                        </select>
                      </label>
                    )
                  }

                  if (f.type === 'checkbox') {
                    return (
                      <label key={String(f.id || common.name)} className="nb-lead-label flex items-center justify-between gap-4">
                        <span
                          className={`${getStyleSlotRoleClassName('caption')} text-sm font-semibold ${titleClass}`}
                          style={{
                            ...(skin.titleStyle || {}),
                            ...resolveRoleElementStyle(globalDesign, elements, 'fieldLabel', 'text', 'caption'),
                          }}
                          data-nb-override-key="fieldLabel"
                        >
                          {label}
                        </span>
                        <input
                          type="checkbox"
                          name={common.name}
                          required={required}
                          data-nb-field-label={label}
                          className="h-5 w-5 nb-checkbox"
                        />
                      </label>
                    )
                  }

                  return (
                    <label key={String(f.id || common.name)} className="nb-lead-label grid gap-1">
                      <span
                        className={`${getStyleSlotRoleClassName('caption')} text-sm font-semibold ${titleClass}`}
                        style={{
                          ...(skin.titleStyle || {}),
                          ...resolveRoleElementStyle(globalDesign, elements, 'fieldLabel', 'text', 'caption'),
                        }}
                        data-nb-override-key="fieldLabel"
                      >
                        {label}
                      </span>
                      <input
                        {...common}
                        type={inputType(f)}
                        placeholder={placeholder}
                        autoComplete={isPhone ? 'tel' : undefined}
                        inputMode={isPhone ? 'tel' : undefined}
                        data-nb-phone={isPhone ? '1' : undefined}
                        data-nb-mask={mask || undefined}
                        data-nb-override-key="fieldInput"
                      />
                    </label>
                  )
                })}

                {consentEnabled ? (
                  <div className="nb-lead-consent nb-lead-label">
                    <label className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        name="nb_consent"
                        required
                        data-nb-consent="1"
                        data-nb-field-label="Согласие"
                        className="mt-1 h-5 w-5 nb-checkbox"
                      />
                      <div
                        className={`${getStyleSlotRoleClassName('caption')} text-xs font-semibold ${textClass}`}
                        style={{
                          ...(skin.mutedStyle || {}),
                          ...resolveRoleElementStyle(globalDesign, elements, 'consentText', 'text', 'caption'),
                        }}
                        data-nb-override-key="consentText"
                      >
                        {consentText}{' '}
                        {policyUrl ? (
                          <a
                            className="underline"
                            href={policyUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            onClick={(e) => stopNavInEditor(e, canInlineEdit)}
                          >
                            {policyLinkText || 'Политика конфиденциальности'}
                          </a>
                        ) : null}
                      </div>
                    </label>
                  </div>
                ) : null}

                <div className="mt-2 flex items-center gap-3 flex-wrap">
                  <button
                    type="submit"
                    className={`h-11 px-6 font-bold ${getStyleSlotRoleClassName('buttonPrimary')}`}
                    style={(() => {
                      const resolved = resolveRoleElementStyle(
                        globalDesign,
                        elements,
                        'submitButton',
                        'button',
                        'buttonPrimary',
                        undefined,
                        { borderFromBg: true },
                      ) as any
                      const { backgroundColor, ...rest } = resolved || {}
                      return {
                        background: accentColor,
                        color: 'var(--color-background)',
                        borderRadius: 'var(--surface-radius, 12px)',
                        ...rest,
                        ...(backgroundColor ? { background: backgroundColor } : null),
                      } as React.CSSProperties
                    })()}
                    data-nb-override-key="submitButton"
                  >
                    <EditableText
                      miniToolbar
                      as="span"
                      className={`inline-block ${getStyleSlotRoleClassName('buttonPrimary')}`}
                      enabled={canInlineEdit}
                      dataNbOverrideKey="submitButton"
                      value={buttonLabel}
                      onCommit={(nextValue) => onUpdateBlock({ buttonLabel: nextValue })}
                    />
                  </button>

                  <div className="text-xs font-semibold opacity-80" data-nb-lead-status="1">
                    {isEditor ? editorStatus : null}
                  </div>
                </div>

                {d.showSuccess !== false ? (
                  <div className="hidden" data-nb-lead-success="1">
                    <div
                      className={`${getStyleSlotRoleClassName('subheading')} text-sm font-extrabold ${titleClass}`}
                      style={{
                        ...(skin.titleStyle || {}),
                        ...resolveRoleElementStyle(globalDesign, elements, 'successTitle', 'text', 'subheading'),
                      }}
                      data-nb-override-key="successTitle"
                    >
                      {String(d.successTitle || formProject01Default.successTitle)}
                    </div>
                    <div
                      className={`${getStyleSlotRoleClassName('body')} mt-1 text-sm ${textClass}`}
                      style={{
                        ...(skin.mutedStyle || {}),
                        ...resolveRoleElementStyle(globalDesign, elements, 'successText', 'text', 'body'),
                      }}
                      data-nb-override-key="successText"
                    >
                      {String(d.successText || formProject01Default.successText)}
                    </div>
                  </div>
                ) : null}

                {!formKey ? (
                  <div className={`mt-2 text-xs ${textClass}`} style={skin.mutedStyle}>У формы нет formKey — проверьте настройки формы.</div>
                ) : null}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
