import { useMemo, useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { buildButtonOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { estimateCalculator01Default } from './data'
import { useEditorStore } from '@/store/editorStore'

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function toNum(v: any, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function asArray<T>(v: any): T[] {
  return Array.isArray(v) ? (v as T[]) : []
}

function asNonEmptyString(v: any): string {
  return String(v ?? '').trim()
}

function safeIdPart(s: string): string {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function fmtMoney(n: number) {
  const v = Math.round(Number.isFinite(n) ? n : 0)
  try {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(v)
  } catch {
    return String(v)
  }
}

function fmtQty(n: number) {
  const v = Number.isFinite(n) ? n : 0
  if (Math.abs(v % 1) > 1e-9) return v.toFixed(2)
  return String(Math.round(v))
}

type EstimateItem = {
  id?: string
  title?: string
  unit?: string
  qty?: number
  min?: number
  max?: number
  step?: number
  unitPrice?: number
  userToggle?: boolean
  toggleLabel?: string
  defaultEnabled?: boolean
}

function itemIdOf(it: EstimateItem, idx: number) {
  return asNonEmptyString(it?.id) || `item_${idx}`
}

function buildInitialQty(items: EstimateItem[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (let i = 0; i < items.length; i++) {
    const it = items[i] || {}
    const id = itemIdOf(it, i)
    out[id] = Math.max(0, toNum(it.qty, 0))
  }
  return out
}

function buildInitialEnabled(items: EstimateItem[]): Record<string, boolean> {
  const out: Record<string, boolean> = {}
  for (let i = 0; i < items.length; i++) {
    const it = items[i] || {}
    if (it.userToggle !== true) continue
    const id = itemIdOf(it, i)
    out[id] = it.defaultEnabled !== false
  }
  return out
}

export function EstimateCalculator01Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d0: any = data || {}
  const l: any = layout || {}

  const elementOverrides = getElementOverridesMapByView(d0?.overrides, props?.viewMode)
  const titleOverrides = elementOverrides.title
  const subtitleOverrides = elementOverrides.subtitle
  const itemTitleOverrides = elementOverrides.itemTitle
  const itemMetaOverrides = elementOverrides.itemMeta
  const itemToggleOverrides = elementOverrides.itemToggle
  const qtyLabelOverrides = elementOverrides.qtyLabel
  const lineTotalOverrides = elementOverrides.lineTotal
  const ctaButton1Overrides = elementOverrides.ctaButton1
  const ctaButton2Overrides = elementOverrides.ctaButton2
  const totalLabelOverrides = elementOverrides.totalLabel
  const totalValueOverrides = elementOverrides.totalValue
  const breakdownOverrides = elementOverrides.breakdown
  const noteOverrides = elementOverrides.note

  const skin = useBlockSkinAuto(d0)
  const forceMobile = props?.viewMode === 'mobile'
  const { titleSize, subtitleSize } = resolveHeroTypography(d0, { forceMobile })

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 80
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 80
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const editorMode = typeof props?.onUpdate === 'function'
  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    if (!props?.blockId) return
    event?.stopPropagation?.()
    setOverrideElement(props.blockId, key)
  }
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate(patch)
  }

  const currency = String(d0.currency || estimateCalculator01Default.currency || '₽').trim() || '₽'
  const rangePercent = clamp(toNum(d0.priceRangePercent, estimateCalculator01Default.priceRangePercent || 0), 0, 50)
  const showBreakdown = d0.showBreakdown !== false

  const items = asArray<EstimateItem>(d0.items ?? estimateCalculator01Default.items)

  const initialQty = useMemo(() => buildInitialQty(items), [JSON.stringify(items)])
  const initialEnabled = useMemo(() => buildInitialEnabled(items), [JSON.stringify(items)])

  const [qtyById, setQtyById] = useState<Record<string, number>>(() => initialQty)
  const [enabledById, setEnabledById] = useState<Record<string, boolean>>(() => initialEnabled)

  const computed = useMemo(() => {
    let total = 0
    const breakdown: Array<{ id: string; title: string; qty: number; unit: string; unitPrice: number; lineTotal: number }> = []

    for (let i = 0; i < items.length; i++) {
      const it = items[i] || {}
      const id = itemIdOf(it, i)
      const title = asNonEmptyString(it.title) || 'Позиция'
      const unit = asNonEmptyString(it.unit)

      if (it.userToggle === true) {
        const on = enabledById[id] ?? (it.defaultEnabled !== false)
        if (!on) continue
      }

      const qty = Math.max(0, toNum(qtyById[id], Math.max(0, toNum(it.qty, 0))))
      const unitPrice = Math.max(0, toNum(it.unitPrice, 0))
      const lineTotal = qty * unitPrice
      if (!Number.isFinite(lineTotal)) continue

      total += lineTotal
      breakdown.push({ id, title, qty, unit, unitPrice, lineTotal })
    }

    const min = Math.round(total * (1 - rangePercent / 100))
    const max = Math.round(total * (1 + rangePercent / 100))
    return { total, min, max, breakdown }
  }, [JSON.stringify(items), JSON.stringify(qtyById), JSON.stringify(enabledById), rangePercent])

  const calcId = `estimate-calculator-01-${safeIdPart(props?.blockId || 'default')}`

  const configForRuntime = useMemo(() => {
    return JSON.stringify({
      items,
      currency,
      rangePercent,
      showBreakdown,
    })
  }, [JSON.stringify(items), currency, rangePercent, showBreakdown])

  const btn1 = normalizeLink(d0.button1Link || estimateCalculator01Default.button1Link)
  const btn2 = normalizeLink(d0.button2Link || estimateCalculator01Default.button2Link)

  return (
    <section
      className={`nb-estimate-calculator-01${forceMobile ? ' nb-force-mobile' : ''}`}
      data-nb-est
      data-nb-est-id={calcId}
      data-nb-est-config={configForRuntime}
      style={{
        background: skin.background,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        minHeight,
      }}
    >
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-3">
            <EditableText
              miniToolbar
              as="h2"
              className={`${skin.toneTitleClass} nb-h1 leading-[1.05]`}
              style={{ ...(skin.titleStyle || {}), ['--nb-font-size' as any]: titleSize, letterSpacing: '-0.02em', ...buildTextOverrideStyle(titleOverrides) }}
              enabled={canInlineEdit}
              dataNbOverrideKey="title"
              value={String(d0.title || estimateCalculator01Default.title)}
              onCommit={(v) => onUpdate({ title: v })}
              onClick={selectOverrideElement('title')}
            />

            {String(d0.subtitle || '') ? (
              <EditableText
                miniToolbar
                as="div"
                className={`${skin.toneMutedClass} nb-h2 max-w-3xl`}
                style={{ ...(skin.mutedStyle || {}), ['--nb-font-size' as any]: subtitleSize, lineHeight: 1.8, ...buildTextOverrideStyle(subtitleOverrides) }}
                enabled={canInlineEdit}
                multiline
                dataNbOverrideKey="subtitle"
                value={String(d0.subtitle || estimateCalculator01Default.subtitle)}
                onCommit={(v) => onUpdate({ subtitle: v })}
                onClick={selectOverrideElement('subtitle')}
              />
            ) : null}
          </div>

          <div className={forceMobile ? 'mt-8 grid gap-6' : 'mt-8 grid grid-cols-12 gap-6 items-start'}>
            <div className={forceMobile ? '' : 'col-span-7'}>
              <div className="rounded-2xl border bg-white/80 backdrop-blur shadow-nordic" style={{ borderColor: 'rgba(0,0,0,0.10)' }}>
                <div className="p-5 sm:p-6">
                  <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate">Позиции</div>

                  <div className="mt-4 grid gap-3">
                    {items.map((it, idx) => {
                      const id = itemIdOf(it || {}, idx)
                      const title = asNonEmptyString(it?.title) || 'Позиция'
                      const unit = asNonEmptyString(it?.unit)
                      const min = toNum(it?.min, 0)
                      const max = toNum(it?.max, 1000000)
                      const step = toNum(it?.step, 1)
                      const unitPrice = Math.max(0, toNum(it?.unitPrice, 0))

                      const enabled = it?.userToggle === true ? (enabledById[id] ?? (it?.defaultEnabled !== false)) : true
                      const qty = clamp(toNum(qtyById[id], Math.max(0, toNum(it?.qty, 0))), Number.isFinite(min) ? min : 0, Number.isFinite(max) ? max : 1e18)
                      const lineTotal = enabled ? qty * unitPrice : 0

                      return (
                        <div key={id} className="rounded-xl border bg-white px-4 py-3" style={{ borderColor: 'rgba(0,0,0,0.10)' }}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="font-semibold text-night" style={buildTextOverrideStyle(itemTitleOverrides)} data-nb-override-key="itemTitle">{title}</div>
                              <div className="mt-1 text-sm text-slate" style={buildTextOverrideStyle(itemMetaOverrides)} data-nb-override-key="itemMeta">
                                {fmtMoney(unitPrice)} {currency}
                                {unit ? ` / ${unit}` : ''}
                              </div>
                            </div>

                            {it?.userToggle === true ? (
                              <label
                                className="inline-flex items-center gap-2 text-sm text-slate"
                                style={buildTextOverrideStyle(itemToggleOverrides)}
                                data-nb-est-item-toggle-wrap={id}
                                data-nb-override-key="itemToggle"
                              >
                                <input
                                  type="checkbox"
                                  checked={!!enabled}
                                  onChange={(e) => setEnabledById((m) => ({ ...m, [id]: !!(e.target as any).checked }))}
                                  data-nb-est-toggle={id}
                                  className="nb-checkbox"
                                />
                                {asNonEmptyString(it?.toggleLabel) || 'Опция'}
                              </label>
                            ) : null}
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-3">
                            <label className="flex items-center gap-2 text-sm text-slate" style={buildTextOverrideStyle(qtyLabelOverrides)} data-nb-override-key="qtyLabel">
                              Кол-во
                              <input
                                type="number"
                                inputMode="numeric"
                                className="w-28 nb-input px-3 py-2"
                                value={qty}
                                step={Number.isFinite(step) ? step : 1}
                                min={Number.isFinite(min) ? min : undefined}
                                max={Number.isFinite(max) ? max : undefined}
                                disabled={it?.userToggle === true && !enabled}
                                onChange={(e) => setQtyById((m) => ({ ...m, [id]: toNum((e.target as any).value, qty) }))}
                                data-nb-est-qty={id}
                              />
                              {unit ? <span className="text-xs text-slate">{unit}</span> : null}
                            </label>

                            <div className="ml-auto text-sm text-slate" data-nb-est-line={id}>
                              Итого:{' '}
                              <span className="font-semibold text-night" style={buildTextOverrideStyle(lineTotalOverrides)} data-nb-est-line-value={id} data-nb-override-key="lineTotal">
                                {fmtMoney(lineTotal)} {currency}
                              </span>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    {btn1.href ? (
                      <a
                        href={btn1.href}
                        target={btn1.target}
                        rel={btn1.rel}
                        onClick={(e) => {
                          selectOverrideElement('ctaButton1')(e)
                          stopNavInEditor(e, editorMode)
                        }}
                        className="nb-cta global-button inline-flex items-center"
                        style={{ ...buildButtonOverrideStyle(ctaButton1Overrides, { borderFromBg: true }) }}
                        data-nb-override-key="ctaButton1"
                      >
                        <EditableText
                          miniToolbar
                          dataNbOverrideKey="ctaButton1"
                          as="span"
                          enabled={canInlineEdit}
                          value={String(d0.button1Text || estimateCalculator01Default.button1Text)}
                          onCommit={(v) => onUpdate({ button1Text: v })}
                          onClick={(e) => {
                            selectOverrideElement('ctaButton1')(e)
                            stopNavInEditor(e, editorMode)
                          }}
                        />
                      </a>
                    ) : null}

                    {btn2.href ? (
                      <a
                        href={btn2.href}
                        target={btn2.target}
                        rel={btn2.rel}
                        onClick={(e) => {
                          selectOverrideElement('ctaButton2')(e)
                          stopNavInEditor(e, editorMode)
                        }}
                        className="nb-cta global-button inline-flex items-center"
                        style={{ ...buildButtonOverrideStyle(ctaButton2Overrides, { borderFromBg: true }) }}
                        data-nb-override-key="ctaButton2"
                      >
                        <EditableText
                          miniToolbar
                          dataNbOverrideKey="ctaButton2"
                          as="span"
                          enabled={canInlineEdit}
                          value={String(d0.button2Text || estimateCalculator01Default.button2Text)}
                          onCommit={(v) => onUpdate({ button2Text: v })}
                          onClick={(e) => {
                            selectOverrideElement('ctaButton2')(e)
                            stopNavInEditor(e, editorMode)
                          }}
                        />
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            <div className={forceMobile ? '' : 'col-span-5'}>
              <div
                className="rounded-2xl border bg-white/80 backdrop-blur shadow-nordic overflow-hidden"
                style={{ borderColor: 'rgba(0,0,0,0.10)' }}
              >
                <div className="p-5 sm:p-6" style={{ background: 'linear-gradient(180deg, rgba(44,95,45,0.08), rgba(255,255,255,0.85))' }}>
                  <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate" style={buildTextOverrideStyle(totalLabelOverrides)} data-nb-override-key="totalLabel">Итоговая сумма</div>
                  <div className="mt-2 text-4xl font-extrabold text-night" style={buildTextOverrideStyle(totalValueOverrides)} data-nb-est-out="range" data-nb-override-key="totalValue">
                    {fmtMoney(computed.min)}{rangePercent > 0 ? `–${fmtMoney(computed.max)}` : ''} {currency}
                  </div>

                  <div
                    className="mt-4 text-sm text-slate"
                    style={{ whiteSpace: 'pre-line', display: showBreakdown && computed.breakdown.length ? 'block' : 'none', ...buildTextOverrideStyle(breakdownOverrides) }}
                    data-nb-est-out="breakdown"
                    data-nb-override-key="breakdown"
                  >
                    {computed.breakdown
                      .map((line) => {
                        const qtyText = line.qty ? `${fmtQty(line.qty)}${line.unit ? ` ${line.unit}` : ''}` : ''
                        const price = `${fmtMoney(line.lineTotal)} ${currency}`
                        if (qtyText && line.unitPrice) {
                          return `${line.title}: ${qtyText} × ${fmtMoney(line.unitPrice)} = ${price}`
                        }
                        return `${line.title}: ${price}`
                      })
                      .join('\n')}
                  </div>

                  {rangePercent > 0 ? (
                    <div className="mt-3 text-sm text-slate" style={buildTextOverrideStyle(noteOverrides)} data-nb-override-key="note">Расчёт приблизительный (±{rangePercent}%).</div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
