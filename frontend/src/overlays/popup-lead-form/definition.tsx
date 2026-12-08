import type { OverlayDefinition } from '../registry'
import { buildOverlayRootAttrs } from '../export'
import { buildCssVarsStyle, cssColorWithOpacity } from '../design'

function clampNumber(n: any, min: number, max: number, fallback: number) {
  const v = Number(n)
  if (!Number.isFinite(v)) return fallback
  return Math.max(min, Math.min(max, v))
}

function resolvePresetData(data: any) {
  const preset = String(data?.preset || 'custom')
  const presetMap: Record<string, any> = {
    minimal: {
      backdropColor: '#000000',
      backdropOpacity: '0.55',
      panelBg: '#ffffff',
      panelBgOpacity: '1',
      titleColor: '#0B1220',
      textColor: '#475569',
      primaryBg: '#2C5F2D',
      primaryText: '#ffffff',
      inputBg: '#ffffff',
      inputBorder: '#CBD5E1',
      inputText: '#0B1220',
      statusText: '#0B1220',
      panelRadiusPx: 22,
      inputRadiusPx: 14,
      buttonRadiusPx: 16,
      panelBorderColor: '#0F172A',
      panelBorderOpacity: '0.10',
      shadowPreset: 'soft',
      panelBlurPx: 0,
      panelSaturate: '1',
      closeBg: 'rgba(255,255,255,0.85)',
      closeBorder: 'rgba(15,23,42,0.12)',
      closeColor: '#0B1220',
    },
    dark: {
      backdropColor: '#000000',
      backdropOpacity: '0.65',
      panelBg: '#0B1220',
      panelBgOpacity: '1',
      titleColor: '#FFFFFF',
      textColor: 'rgba(255,255,255,0.75)',
      primaryBg: '#2C5F2D',
      primaryText: '#ffffff',
      inputBg: 'rgba(255,255,255,0.06)',
      inputBorder: 'rgba(255,255,255,0.14)',
      inputText: '#FFFFFF',
      statusText: 'rgba(255,255,255,0.85)',
      panelRadiusPx: 22,
      inputRadiusPx: 14,
      buttonRadiusPx: 16,
      panelBorderColor: '#FFFFFF',
      panelBorderOpacity: '0.10',
      shadowPreset: 'strong',
      panelBlurPx: 0,
      panelSaturate: '1',
      closeBg: 'rgba(255,255,255,0.06)',
      closeBorder: 'rgba(255,255,255,0.16)',
      closeColor: '#FFFFFF',
    },
    glass: {
      backdropColor: '#000000',
      backdropOpacity: '0.55',
      panelBg: '#ffffff',
      panelBgOpacity: '0.62',
      titleColor: '#0B1220',
      textColor: '#334155',
      primaryBg: '#2C5F2D',
      primaryText: '#ffffff',
      inputBg: 'rgba(255,255,255,0.70)',
      inputBorder: 'rgba(15,23,42,0.12)',
      inputText: '#0B1220',
      statusText: '#0B1220',
      panelRadiusPx: 26,
      inputRadiusPx: 16,
      buttonRadiusPx: 18,
      panelBorderColor: '#FFFFFF',
      panelBorderOpacity: '0.55',
      shadowPreset: 'glass',
      panelBlurPx: 18,
      panelSaturate: '1.6',
      closeBg: 'rgba(255,255,255,0.45)',
      closeBorder: 'rgba(255,255,255,0.55)',
      closeColor: '#0B1220',
    },
    contrast: {
      backdropColor: '#000000',
      backdropOpacity: '0.60',
      panelBg: '#ffffff',
      panelBgOpacity: '1',
      titleColor: '#0B1220',
      textColor: '#0F172A',
      primaryBg: '#111827',
      primaryText: '#ffffff',
      inputBg: '#ffffff',
      inputBorder: '#0F172A',
      inputText: '#0B1220',
      statusText: '#0B1220',
      panelRadiusPx: 18,
      inputRadiusPx: 12,
      buttonRadiusPx: 12,
      panelBorderColor: '#0F172A',
      panelBorderOpacity: '0.20',
      shadowPreset: 'sharp',
      panelBlurPx: 0,
      panelSaturate: '1',
      closeBg: 'rgba(255,255,255,0.92)',
      closeBorder: 'rgba(15,23,42,0.20)',
      closeColor: '#0B1220',
    },
  }

  if (preset !== 'custom' && presetMap[preset]) {
    return { ...(data || {}), ...(presetMap[preset] || {}) }
  }
  return data || {}
}

function escapeHtml(s: unknown) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function nl2br(s: unknown) {
  const t = String(s ?? '').trim()
  if (!t) return ''
  return escapeHtml(t).replace(/\n/g, '<br/>')
}

function PopupLeadFormEditor({ data, project }: { data: any; project?: any }) {
  const eff = resolvePresetData(data)
  const title = String(data?.title || 'Оставьте заявку')
  const text = String(data?.text || 'Мы свяжемся с вами и ответим на вопросы.')

  const forms: any[] = Array.isArray(project?.settings?.forms) ? project.settings.forms : []
  const resolvedForm = (() => {
    const id = String(data?.formId || '').trim()
    if (!id) return null
    return forms.find((f) => String(f?.id || '').trim() === id) || null
  })()
  const fields: any[] = Array.isArray(resolvedForm?.fields) ? resolvedForm.fields : []

  const panelBg = cssColorWithOpacity(eff?.panelBg, eff?.panelBgOpacity, '#ffffff', 1)
  const titleColor = String(eff?.titleColor || '#0B1220')
  const textColor = String(eff?.textColor || '#64748b')
  const primaryBg = String(eff?.primaryBg || '#2C5F2D')
  const primaryText = String(eff?.primaryText || '#ffffff')
  const border = String(eff?.panelBorderColor || 'rgba(0,0,0,.08)')
  const radius = clampNumber(eff?.panelRadiusPx, 8, 40, 22)
  const blur = clampNumber(eff?.panelBlurPx, 0, 40, 0)
  const saturate = clampNumber(eff?.panelSaturate, 0.8, 2.2, 1)

  const inputType = (t: string) => {
    if (t === 'phone') return 'tel'
    if (t === 'date') return 'date'
    return 'text'
  }

  return (
    <div className="w-full">
      <div className="rounded-xl border border-light-gray bg-white p-4 shadow-sm">
        <div className="text-xs text-slate mb-2">Превью формы</div>
        {resolvedForm ? (
          <div className="text-xs text-slate mb-3">
            Выбрана форма: <span className="font-semibold text-night">{String(resolvedForm?.title || resolvedForm?.name || resolvedForm?.id || 'Без названия')}</span>
            {fields.length ? <span className="text-slate"> · полей: {fields.length}</span> : null}
          </div>
        ) : (
          <div className="text-xs text-slate mb-3">Выберите форму в настройках ниже (поле «Форма (из проекта)»).</div>
        )}
        <div
          className="mt-2 border border-light-gray p-4"
          style={{
            background: panelBg,
            borderColor: border,
            borderRadius: `${radius}px`,
            backdropFilter: blur > 0 ? `blur(${blur}px) saturate(${saturate})` : undefined,
            WebkitBackdropFilter: blur > 0 ? `blur(${blur}px) saturate(${saturate})` : undefined,
          }}
        >
          <div className="text-base font-extrabold" style={{ color: titleColor }}>
            {title}
          </div>
          <div className="text-sm mt-2" style={{ color: textColor }}>
            {text}
          </div>
          <div className="mt-4 space-y-2">
            {resolvedForm && fields.length ? (
              fields.map((f) => {
                const t = String(f?.type || 'text')
                const label = String(f?.label || f?.name || '').trim()
                const placeholder = String(f?.placeholder || '').trim()
                const required = !!f?.required
                const commonClass = 'nb-input text-sm px-3 py-2'

                return (
                  <div key={String(f?.id || f?.name || Math.random())}>
                    {label ? (
                      <div className="text-xs mb-1" style={{ color: textColor }}>
                        {label}
                        {required ? <span className="text-rose-600"> *</span> : null}
                      </div>
                    ) : null}

                    {t === 'textarea' ? (
                      <textarea className={commonClass} rows={4} placeholder={placeholder} disabled />
                    ) : t === 'select' ? (
                      <select className={commonClass} defaultValue="" disabled>
                        <option value="" disabled>
                          {placeholder || 'Выберите вариант'}
                        </option>
                        {(Array.isArray(f?.options) ? f.options : []).map((o: any) => (
                          <option key={String(o?.value ?? '')} value={String(o?.value ?? '')}>
                            {String(o?.label ?? o?.value ?? '')}
                          </option>
                        ))}
                      </select>
                    ) : t === 'checkbox' ? (
                      <label className="flex items-center justify-between gap-3 rounded-lg border border-light-gray bg-white px-3 py-2">
                        <span className="text-sm text-night">{label || f?.name || 'Чекбокс'}</span>
                        <input type="checkbox" disabled className="h-5 w-5 nb-checkbox" />
                      </label>
                    ) : (
                      <input className={commonClass} type={inputType(t)} placeholder={placeholder} disabled />
                    )}
                  </div>
                )
              })
            ) : (
              <>
                <div className="h-10 rounded-lg border border-light-gray bg-white" />
                <div className="h-10 rounded-lg border border-light-gray bg-white" />
                <div className="h-20 rounded-lg border border-light-gray bg-white" />
              </>
            )}
            <div className="h-11 rounded-xl inline-flex items-center justify-center px-5 font-bold" style={{ background: primaryBg, color: primaryText }}>
              Отправить
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const PopupLeadFormOverlay: OverlayDefinition = {
  type: 'popup-lead-form',
  title: 'Popup (форма заявки)',
  category: 'promo',
  availability: 'free',
  defaults: {
    // Form
    formId: '',
    formKey: '',
    submitUrl: 'https://nordic-builder.ru/__auth_api.php?action=formSubmit',

    // Copy
    title: 'Оставьте заявку',
    text: 'Мы свяжемся с вами и ответим на вопросы.',
    nameLabel: 'Имя',
    phoneLabel: 'Телефон',
    messageLabel: 'Комментарий',
    ctaLabel: 'Отправить',
    successTitle: 'Готово',
    successText: 'Спасибо! Мы получили вашу заявку.',

    // Popup triggers
    autoOpenMs: 0,
    autoOpenScrollPercent: 0,
    autoOpenExitIntent: false,
    autoOpenExitIntentPriority: 0,
    autoOnce: true,

    showOnMobile: true,
    showOnDesktop: true,

    maxWidth: '560',

    // Design
    preset: 'custom',
    backdropColor: '#000000',
    backdropOpacity: '0.55',
    panelBg: '#ffffff',
    panelBgOpacity: '1',
    titleColor: '#0B1220',
    textColor: '#64748b',
    primaryBg: '#2C5F2D',
    primaryText: '#ffffff',
    inputBg: '#ffffff',
    inputBorder: '#CBD5E1',
    inputText: '#0B1220',
    statusText: '#0B1220',

    panelRadiusPx: 22,
    inputRadiusPx: 14,
    buttonRadiusPx: 16,

    panelBorderColor: '#0F172A',
    panelBorderOpacity: '0.10',
    shadowPreset: 'soft',

    panelBlurPx: 0,
    panelSaturate: '1',

    closeBg: 'rgba(255,255,255,.9)',
    closeBorder: 'rgba(0,0,0,.12)',
    closeColor: '#0B1220',
  },
  schema: {
    formId: {
      type: 'projectForm',
      label: 'Форма (из проекта)',
      section: 'form',
      description: 'Выберите форму из списка «Формы». formKey будет взят из формы. Получателей Telegram подключайте в «Формы» (вкладка Telegram у формы).',
    },

    title: { type: 'text', label: 'Заголовок', section: 'main' },
    text: { type: 'textarea', label: 'Текст', section: 'main', rows: 3 },

    nameLabel: { type: 'text', label: 'Поле: имя — подпись', section: 'form' },
    phoneLabel: { type: 'text', label: 'Поле: телефон — подпись', section: 'form' },
    messageLabel: { type: 'text', label: 'Поле: комментарий — подпись', section: 'form' },
    ctaLabel: { type: 'text', label: 'Кнопка: текст', section: 'form' },

    successTitle: { type: 'text', label: 'После отправки: заголовок', section: 'form' },
    successText: { type: 'textarea', label: 'После отправки: текст', section: 'form', rows: 3 },

    submitUrl: {
      type: 'text',
      label: 'URL обработчика (приём заявок)',
      section: 'other',
      placeholder: 'https://nordic-builder.ru/__auth_api.php?action=formSubmit',
      description:
        'Куда отправлять заявки. Для общего бота Nordic используйте https://nordic-builder.ru/__auth_api.php?action=formSubmit. Не кладите сюда токены/секреты.',
    },

    autoOpenMs: {
      type: 'number',
      label: 'Авто-показ через (мс)',
      section: 'triggers',
      placeholder: '0',
      description: '0 = выключено. Например 5000 = показать через 5 секунд.',
    },
    autoOpenScrollPercent: {
      type: 'number',
      label: 'Авто-показ после скролла (%)',
      section: 'triggers',
      placeholder: '0',
      description: '0 = выключено. Например 25 = показать после 25% прокрутки.',
    },
    autoOpenExitIntent: {
      type: 'boolean',
      label: 'Авто-показ при попытке уйти (уход со страницы)',
      section: 'triggers',
      description: 'Работает на десктопе. Учитывает настройку “Авто-показ только один раз”.',
    },
    autoOpenExitIntentPriority: {
      type: 'number',
      label: 'При попытке уйти: приоритет окна',
      section: 'triggers',
      placeholder: '0',
      description: 'Если у нескольких попапов включено авто-открытие “при попытке уйти”, откроется попап с максимальным приоритетом.',
    },
    autoOnce: {
      type: 'boolean',
      label: 'Авто-показ только один раз',
      section: 'triggers',
      description: 'Сохраняется в localStorage. Ручное открытие по ссылке всегда работает.',
    },

    showOnMobile: { type: 'boolean', label: 'Показывать на мобильных', section: 'other' },
    showOnDesktop: { type: 'boolean', label: 'Показывать на десктопе', section: 'other' },

    maxWidth: {
      type: 'select',
      label: 'Ширина окна',
      section: 'other',
      options: [
        { label: '440px (узкое)', value: '440' },
        { label: '520px (среднее)', value: '520' },
        { label: '560px (среднее+)', value: '560' },
        { label: '640px (широкое)', value: '640' },
        { label: '800px (очень широкое)', value: '800' },
      ],
    },

    preset: {
      type: 'select',
      label: 'Пресет',
      section: 'design',
      options: [
        { label: 'Ручные настройки', value: 'custom' },
        { label: 'Минимал', value: 'minimal' },
        { label: 'Тёмный', value: 'dark' },
        { label: 'Стекло (glass)', value: 'glass' },
        { label: 'Контрастный', value: 'contrast' },
      ],
      description: 'Если выбран пресет — параметры дизайна ниже автоматически подстраиваются под него.',
    },

    backdropColor: {
      type: 'color',
      label: 'Фон затемнения',
      section: 'design',
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    backdropOpacity: {
      type: 'select',
      label: 'Прозрачность затемнения',
      section: 'design',
      options: [
        { label: '0.20', value: '0.20' },
        { label: '0.35', value: '0.35' },
        { label: '0.45', value: '0.45' },
        { label: '0.55', value: '0.55' },
        { label: '0.65', value: '0.65' },
        { label: '0.80', value: '0.80' },
      ],
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },

    panelBg: {
      type: 'color',
      label: 'Фон окна',
      section: 'design',
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    panelBgOpacity: {
      type: 'select',
      label: 'Прозрачность окна',
      section: 'design',
      options: [
        { label: '1.00', value: '1' },
        { label: '0.95', value: '0.95' },
        { label: '0.90', value: '0.90' },
        { label: '0.85', value: '0.85' },
        { label: '0.80', value: '0.80' },
        { label: '0.75', value: '0.75' },
        { label: '0.65', value: '0.65' },
      ],
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },

    titleColor: {
      type: 'color',
      label: 'Цвет заголовка',
      section: 'design',
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    textColor: {
      type: 'color',
      label: 'Цвет текста',
      section: 'design',
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    primaryBg: {
      type: 'color',
      label: 'Кнопка — фон',
      section: 'design',
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    primaryText: {
      type: 'color',
      label: 'Кнопка — текст',
      section: 'design',
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    inputBg: {
      type: 'color',
      label: 'Инпуты — фон',
      section: 'design',
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    inputBorder: {
      type: 'color',
      label: 'Инпуты — рамка',
      section: 'design',
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    inputText: {
      type: 'color',
      label: 'Инпуты — текст',
      section: 'design',
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    statusText: {
      type: 'color',
      label: 'Статус — текст',
      section: 'design',
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },

    panelRadiusPx: {
      type: 'select',
      label: 'Скругление окна',
      section: 'design',
      options: [
        { label: '12px', value: '12' },
        { label: '16px', value: '16' },
        { label: '22px', value: '22' },
        { label: '28px', value: '28' },
        { label: '34px', value: '34' },
      ],
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    inputRadiusPx: {
      type: 'select',
      label: 'Скругление инпутов',
      section: 'design',
      options: [
        { label: '10px', value: '10' },
        { label: '12px', value: '12' },
        { label: '14px', value: '14' },
        { label: '16px', value: '16' },
      ],
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    buttonRadiusPx: {
      type: 'select',
      label: 'Скругление кнопки',
      section: 'design',
      options: [
        { label: '12px', value: '12' },
        { label: '14px', value: '14' },
        { label: '16px', value: '16' },
        { label: '18px', value: '18' },
      ],
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },

    shadowPreset: {
      type: 'select',
      label: 'Тень',
      section: 'design',
      options: [
        { label: 'Мягкая', value: 'soft' },
        { label: 'Сильная', value: 'strong' },
        { label: 'Стекло', value: 'glass' },
        { label: 'Резкая', value: 'sharp' },
      ],
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    panelBorderColor: {
      type: 'color',
      label: 'Рамка окна (цвет)',
      section: 'design',
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    panelBorderOpacity: {
      type: 'select',
      label: 'Рамка окна (прозрачность)',
      section: 'design',
      options: [
        { label: '0.10', value: '0.10' },
        { label: '0.15', value: '0.15' },
        { label: '0.20', value: '0.20' },
        { label: '0.35', value: '0.35' },
        { label: '0.55', value: '0.55' },
        { label: '0.75', value: '0.75' },
        { label: '1.00', value: '1' },
      ],
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },

    panelBlurPx: {
      type: 'select',
      label: 'Эффект стекла: blur (px)',
      section: 'design',
      options: [
        { label: '0 (выкл)', value: '0' },
        { label: '12', value: '12' },
        { label: '18', value: '18' },
        { label: '24', value: '24' },
      ],
      description: 'Работает только если браузер поддерживает backdrop-filter.',
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
    panelSaturate: {
      type: 'select',
      label: 'Эффект стекла: saturate',
      section: 'design',
      options: [
        { label: '1.0', value: '1' },
        { label: '1.2', value: '1.2' },
        { label: '1.4', value: '1.4' },
        { label: '1.6', value: '1.6' },
      ],
      showIf: (d: any) => String(d?.preset || 'custom') === 'custom',
    },
  },
  Editor: PopupLeadFormEditor,
  exportHtml: (data: any, ctx: { id: string }) => {
    const encoded = String((data && data.__encoded) || '')
    const rootAttrs = buildOverlayRootAttrs({ id: ctx.id, type: 'popup-lead-form', encodedConfig: encoded })

    const eff = resolvePresetData(data)

    const maxWidth = String(eff?.maxWidth || '560')

    const backdrop = cssColorWithOpacity(eff?.backdropColor, eff?.backdropOpacity, '#000000', 0.55)
    const panelBg = cssColorWithOpacity(eff?.panelBg, eff?.panelBgOpacity, '#ffffff', 1)

    const titleColor = String(eff?.titleColor || '#0B1220')
    const textColor = String(eff?.textColor || '#64748b')

    const primaryBg = String(eff?.primaryBg || '#2C5F2D')
    const primaryText = String(eff?.primaryText || '#ffffff')

    const inputBg = String(eff?.inputBg || '#ffffff')
    const inputBorder = String(eff?.inputBorder || '#CBD5E1')
    const inputText = String(eff?.inputText || '#0B1220')
    const statusText = String(eff?.statusText || '#0B1220')

    const panelRadius = clampNumber(eff?.panelRadiusPx, 8, 40, 22)
    const inputRadius = clampNumber(eff?.inputRadiusPx, 8, 30, 14)
    const btnRadius = clampNumber(eff?.buttonRadiusPx, 8, 30, 16)

    const panelBlur = clampNumber(eff?.panelBlurPx, 0, 50, 0)
    const panelSaturate = clampNumber(eff?.panelSaturate, 0.8, 2.2, 1)

    const borderOpacity = clampNumber(eff?.panelBorderOpacity, 0, 1, 1)
    const panelBorder = cssColorWithOpacity(eff?.panelBorderColor, borderOpacity, 'rgba(0,0,0,.08)', 1)

    const shadowPreset = String(eff?.shadowPreset || 'soft')
    const panelShadow =
      shadowPreset === 'strong'
        ? '0 20px 70px rgba(0,0,0,.42)'
        : shadowPreset === 'glass'
          ? '0 18px 60px rgba(0,0,0,.28)'
          : shadowPreset === 'sharp'
            ? '0 10px 0 rgba(15,23,42,.22)'
            : '0 18px 60px rgba(0,0,0,.28)'

    const closeBg = String(eff?.closeBg || 'rgba(255,255,255,.9)')
    const closeBorder = String(eff?.closeBorder || 'rgba(0,0,0,.12)')
    const closeColor = String(eff?.closeColor || titleColor)

    const title = nl2br(eff?.title)
    const text = nl2br(eff?.text)

    const nameLabel = escapeHtml(String(eff?.nameLabel || 'Имя'))
    const phoneLabel = escapeHtml(String(eff?.phoneLabel || 'Телефон'))
    const messageLabel = escapeHtml(String(eff?.messageLabel || 'Комментарий'))
    const ctaLabel = escapeHtml(String(eff?.ctaLabel || 'Отправить'))

    const successTitle = escapeHtml(String(eff?.successTitle || 'Готово'))
    const successText = nl2br(eff?.successText || 'Спасибо! Мы получили вашу заявку.')

    const resolvedForm = eff?.__form && typeof eff.__form === 'object' ? eff.__form : null

    const sanitizePolicyUrl = (raw: any) => {
      const s = String(raw || '').trim()
      if (!s) return ''
      // Allow only http(s) or site-relative urls.
      if (/^(https?:\/\/|\/)/i.test(s)) return s
      return ''
    }

    const phoneMaskRaw = resolvedForm ? String((resolvedForm as any)?.phoneMask || '').trim() : ''
    const phoneMask = escapeHtml(phoneMaskRaw)

    const consentObj = resolvedForm && typeof (resolvedForm as any)?.consent === 'object' ? (resolvedForm as any).consent : null
    const consentEnabled = consentObj ? consentObj.enabled !== false : true
    const consentText = escapeHtml(String(consentObj?.text || 'Оставляя заявку, вы соглашаетесь на обработку персональных данных.'))
    const policyUrl = escapeHtml(sanitizePolicyUrl(consentObj?.policyUrl))
    const policyLinkText = escapeHtml(String(consentObj?.linkText || 'Политика конфиденциальности'))

    const consentHtml = consentEnabled
      ? (
          `<div class="nb-lead-consent">` +
            `<label class="nb-lead-consent__row">` +
              `<input type="checkbox" name="nb_consent" class="nb-lead-consent__cb" required data-nb-consent="1" data-nb-field-label="Согласие" />` +
              `<span class="nb-lead-consent__text">` +
                `${consentText}` +
                `${policyUrl ? ` <a class="nb-lead-consent__a" href="${policyUrl}" target="_blank" rel="noreferrer noopener">${policyLinkText}</a>` : ''}` +
              `</span>` +
            `</label>` +
          `</div>`
        )
      : ''

    const inheritedFormKey = resolvedForm ? String(resolvedForm?.formKey || '').trim() : ''
    const formKey = escapeHtml(inheritedFormKey || String(eff?.formKey || '').trim())
    const normalizeSubmitUrl = (raw: any) => {
      const s = String(raw || '').trim()
      const fallback = 'https://nordic-builder.ru/__auth_api.php?action=formSubmit'
      if (!s) return fallback

      // Migrate legacy endpoint used in early versions.
      if (s.includes('__forms_api.php')) {
        try {
          const u = new URL(s)
          if (u.pathname.endsWith('/__forms_api.php') || u.pathname === '/__forms_api.php') {
            u.pathname = u.pathname.replace(/__forms_api\.php$/, '__auth_api.php')
            u.search = 'action=formSubmit'
            u.hash = ''
            return u.toString()
          }
        } catch {
          // ignore
        }

        // string fallback
        return s.replace(/__forms_api\.php(\?.*)?$/, '__auth_api.php?action=formSubmit')
      }

      return s
    }

    const submitUrl = escapeHtml(normalizeSubmitUrl(eff?.submitUrl))

    const fieldLabelAttr = (label: string) => `data-nb-field-label="${escapeHtml(label)}"`

    const renderDynamicFieldsHtml = () => {
      const fields = Array.isArray(resolvedForm?.fields) ? resolvedForm.fields : []
      if (!fields.length) return ''

      const chunks: string[] = []

      for (const f of fields) {
        if (!f) continue
        const name = escapeHtml(String(f.name || '').trim())
        if (!name || name === 'company') continue
        const label = escapeHtml(String(f.label || f.name || name))
        const placeholder = escapeHtml(String(f.placeholder || ''))
        const required = f.required ? 'required' : ''
        const type = String(f.type || 'text')

        if (type === 'textarea') {
          chunks.push(
            `<label class="nb-lead-label">` +
              `<div class="nb-lead-label__t">${label}</div>` +
              `<textarea name="${name}" rows="3" class="nb-input" ${fieldLabelAttr(label)} ${required} placeholder="${placeholder}"></textarea>` +
            `</label>`
          )
          continue
        }

        if (type === 'select') {
          const opts = Array.isArray(f.options) ? f.options : []
          const optionsHtml = opts
            .map((o: any) => {
              const v = escapeHtml(String(o?.value ?? '').trim())
              const l = escapeHtml(String(o?.label ?? o?.value ?? '').trim())
              if (!v && !l) return ''
              return `<option value="${v}">${l || v}</option>`
            })
            .join('')

          chunks.push(
            `<label class="nb-lead-label">` +
              `<div class="nb-lead-label__t">${label}</div>` +
              `<select name="${name}" class="nb-input" ${fieldLabelAttr(label)} ${required}>` +
                `<option value="" disabled selected>${placeholder || 'Выберите вариант'}</option>` +
                `${optionsHtml}` +
              `</select>` +
            `</label>`
          )
          continue
        }

        if (type === 'checkbox') {
          chunks.push(
            `<label class="nb-lead-label nb-lead-label--checkbox">` +
              `<div class="nb-lead-label__t">${label}</div>` +
              `<input type="checkbox" name="${name}" class="nb-checkbox" ${fieldLabelAttr(label)} ${required} />` +
            `</label>`
          )
          continue
        }

        const inputType = type === 'phone' ? 'tel' : type === 'date' ? 'date' : 'text'
        const auto = inputType === 'tel' ? 'tel' : 'off'
        const inputMode = inputType === 'tel' ? 'tel' : ''
        const inputModeAttr = inputMode ? `inputmode="${inputMode}"` : ''
        const rawMask = type === 'phone' ? String((f as any)?.mask || '') : ''
        const effMask = type === 'phone' ? (rawMask.trim() || phoneMaskRaw) : ''
        const maskAttr = effMask ? `data-nb-mask="${escapeHtml(effMask)}"` : ''
        const phoneAttr = type === 'phone' ? `data-nb-phone="1" ${maskAttr}` : ''
        chunks.push(
          `<label class="nb-lead-label">` +
            `<div class="nb-lead-label__t">${label}</div>` +
            `<input ${phoneAttr} type="${inputType}" name="${name}" autocomplete="${auto}" ${inputModeAttr} class="nb-input" ${fieldLabelAttr(label)} ${required} placeholder="${placeholder}" />` +
          `</label>`
        )
      }

      return chunks.join('\n')
    }

    const dynamicFieldsHtml = renderDynamicFieldsHtml()

    return `
<div ${rootAttrs}${buildCssVarsStyle({
      '--nb-ov-btn-bg': primaryBg,
      '--nb-ov-btn-color': primaryText,
      '--nb-ov-input-bg': inputBg,
      '--nb-ov-input-border': inputBorder,
      '--nb-ov-input-color': inputText,
      '--nb-ov-status-color': statusText,
      '--nb-ov-panel-radius': panelRadius + 'px',
      '--nb-ov-input-radius': inputRadius + 'px',
      '--nb-ov-btn-radius': btnRadius + 'px',
      '--nb-ov-panel-border': panelBorder,
      '--nb-ov-panel-shadow': panelShadow,
      '--nb-ov-panel-blur': panelBlur + 'px',
      '--nb-ov-panel-saturate': String(panelSaturate),
      '--nb-ov-close-bg': closeBg,
      '--nb-ov-close-border': closeBorder,
      '--nb-ov-close-color': closeColor,
    })} class="hidden fixed inset-0 z-[9998]" data-nb-popup="1">
  <div data-nb-popup-backdrop="1" class="absolute inset-0" style="background:${escapeHtml(backdrop)};"></div>
  <div class="absolute inset-0 flex items-center justify-center p-4">
    <div class="relative w-full" style="max-width:${escapeHtml(maxWidth)}px;">
      <div class="nb-ov-panel" style="background:${escapeHtml(panelBg)};">
        <button type="button" data-nb-popup-close="1" aria-label="Закрыть" class="nb-ov-close">✕</button>
        <div class="nb-ov-pad">
          ${title ? `<div class="nb-ov-title">${title}</div>` : ''}
          ${text ? `<div class="nb-ov-text">${text}</div>` : ''}

          <form data-nb-lead-form="1" data-nb-form-key="${formKey}" data-nb-form-url="${submitUrl}" ${phoneMaskRaw ? `data-nb-phone-mask="${phoneMask}"` : ''} class="mt-4">
            ${dynamicFieldsHtml || `
            <label class="nb-lead-label">
              <div class="nb-lead-label__t">${nameLabel}</div>
              <input name="name" autocomplete="name" class="nb-input" ${fieldLabelAttr(nameLabel)} />
            </label>

            <label class="nb-lead-label">
              <div class="nb-lead-label__t">${phoneLabel}</div>
              <input data-nb-phone="1" name="phone" autocomplete="tel" inputmode="tel" class="nb-input" ${fieldLabelAttr(phoneLabel)} />
            </label>

            <label class="nb-lead-label">
              <div class="nb-lead-label__t">${messageLabel}</div>
              <textarea name="message" rows="3" class="nb-input" ${fieldLabelAttr(messageLabel)}></textarea>
            </label>
            `.trim()}

            ${consentHtml}

            <input type="text" name="company" tabindex="-1" autocomplete="off" aria-hidden="true" class="nb-lead-hp" />

            <div class="nb-lead-actions">
              <button type="submit" class="nb-lead-btn">${ctaLabel}</button>
              <div class="nb-lead-status" data-nb-lead-status="1"></div>
            </div>

            <div class="nb-lead-success hidden" data-nb-lead-success="1">
              <div class="nb-lead-success__title">${successTitle}</div>
              ${successText ? `<div class="nb-lead-success__text">${successText}</div>` : ''}
            </div>
          </form>
        </div>
      </div>

      <style>
        [data-nb-overlay-type="popup-lead-form"] .nb-ov-panel{position:relative;border-radius:var(--nb-ov-panel-radius, 22px);border:1px solid var(--nb-ov-panel-border, rgba(0,0,0,.08));box-shadow:var(--nb-ov-panel-shadow, 0 18px 60px rgba(0,0,0,.28));
          -webkit-backdrop-filter: blur(var(--nb-ov-panel-blur, 0px)) saturate(var(--nb-ov-panel-saturate, 1));
          backdrop-filter: blur(var(--nb-ov-panel-blur, 0px)) saturate(var(--nb-ov-panel-saturate, 1));
        }
        [data-nb-overlay-type="popup-lead-form"] .nb-ov-pad{padding:20px;}
        [data-nb-overlay-type="popup-lead-form"] .nb-ov-title{color:${escapeHtml(titleColor)};font:800 18px/1.25 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;}
        [data-nb-overlay-type="popup-lead-form"] .nb-ov-text{margin-top:8px;color:${escapeHtml(textColor)};font:500 14px/1.55 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;}
        [data-nb-overlay-type="popup-lead-form"] .nb-ov-close{position:absolute;right:12px;top:12px;width:38px;height:38px;border-radius:12px;border:1px solid var(--nb-ov-close-border, rgba(0,0,0,.12));background:var(--nb-ov-close-bg, rgba(255,255,255,.9));color:var(--nb-ov-close-color, ${escapeHtml(titleColor)});cursor:pointer;font:800 14px/1 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;}
        [data-nb-overlay-type="popup-lead-form"] .nb-ov-close:active{transform:translateY(1px);}

        [data-nb-overlay-type="popup-lead-form"] .nb-lead-label{display:block;margin-top:10px;}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-label__t{font:600 12px/1.1 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:${escapeHtml(textColor)};margin-bottom:6px;}
        [data-nb-overlay-type="popup-lead-form"] .nb-input{width:100%;box-sizing:border-box;border-radius:var(--nb-ov-input-radius, 14px);border:1px solid var(--nb-ov-input-border, rgba(0,0,0,.12));padding:11px 12px;background:var(--nb-ov-input-bg, #fff);color:var(--nb-ov-input-color, #0B1220);font:500 14px/1.2 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;outline:none;}
        [data-nb-overlay-type="popup-lead-form"] select.nb-input{color-scheme:light;}
        [data-nb-overlay-type="popup-lead-form"] select.nb-input option{background:#ffffff;color:#0B1220;}
        [data-nb-overlay-type="popup-lead-form"] .nb-input:focus{border-color:color-mix(in srgb, var(--nb-ov-btn-bg, #2C5F2D) 55%, var(--nb-ov-input-border, rgba(0,0,0,.12)));box-shadow:0 0 0 3px color-mix(in srgb, var(--nb-ov-btn-bg, #2C5F2D) 18%, transparent);}
        [data-nb-overlay-type="popup-lead-form"] textarea.nb-input{resize:vertical;min-height:90px;}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-label--checkbox{display:flex;align-items:center;justify-content:space-between;gap:12px;}
        [data-nb-overlay-type="popup-lead-form"] .nb-checkbox{width:20px;height:20px;accent-color:var(--nb-ov-btn-bg, #2C5F2D);}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-actions{margin-top:14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-btn{display:inline-flex;align-items:center;justify-content:center;height:46px;padding:0 18px;border-radius:var(--nb-ov-btn-radius, 16px);border:0;cursor:pointer;text-decoration:none;font:800 14px/1 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:var(--nb-ov-btn-bg, #2C5F2D);color:var(--nb-ov-btn-color, #fff);min-width:160px;}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-btn[disabled]{opacity:.6;cursor:not-allowed;}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-status{font:600 12px/1.2 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:var(--nb-ov-status-color, #0B1220);opacity:.85;}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-hp{position:absolute;left:-10000px;top:auto;width:1px;height:1px;opacity:0;}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-consent{margin-top:12px;}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-consent__row{display:flex;gap:10px;align-items:flex-start;}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-consent__cb{width:18px;height:18px;margin-top:2px;}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-consent__text{font:600 12px/1.4 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:${escapeHtml(textColor)};opacity:.95;}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-consent__a{color:${escapeHtml(titleColor)};text-decoration:underline;}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-success{margin-top:14px;padding:12px 14px;border-radius:14px;border:1px solid rgba(44,95,45,.18);background:rgba(44,95,45,.06);}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-success__title{font:800 14px/1.2 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:${escapeHtml(titleColor)};}
        [data-nb-overlay-type="popup-lead-form"] .nb-lead-success__text{margin-top:6px;font:500 13px/1.45 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:${escapeHtml(textColor)};}

        @media (max-width:420px){
          [data-nb-overlay-type="popup-lead-form"] .nb-ov-pad{padding:16px;}
          [data-nb-overlay-type="popup-lead-form"] .nb-ov-title{font-size:17px;}
          [data-nb-overlay-type="popup-lead-form"] .nb-ov-text{font-size:13px;}
          [data-nb-overlay-type="popup-lead-form"] .nb-lead-btn{width:100%;min-width:0;}
        }
      </style>
    </div>
  </div>
</div>
`.trim()
  },
}

export default PopupLeadFormOverlay
