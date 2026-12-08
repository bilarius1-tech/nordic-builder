import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { isDarkHexColor } from '@/blocks/_shared/blockSkin'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { buildButtonOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { pricingCalculator01Default, type PricingCalcItem, type PricingPeriod } from './data'

function asArray<T>(v: any): T[] {
  return Array.isArray(v) ? (v as T[]) : []
}

function safeIdPart(raw: any): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '')
    .slice(0, 80)
}

function parseNumberLike(raw: any, fallback = 0): number {
  const s = String(raw ?? '').trim()
  if (!s) return fallback
  const cleaned = s.replace(/[^0-9.,-]/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '')
  const n = parseFloat(cleaned)
  return isFinite(n) ? n : fallback
}

function formatMoney(value: number): string {
  try {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Math.round(value))
  } catch {
    return String(Math.round(value))
  }
}

function pickActivePeriodId(d: any): string {
  const periods = asArray<PricingPeriod>(d?.billingPeriods)
  const fallback = periods[0]?.id || 'oneTime'
  const desired = String(d?.billingDefaultPeriodId || '').trim()
  return desired || fallback
}

function amountFor(item: PricingCalcItem, periodId: string): number {
  const by = (item as any)?.amountByPeriod
  if (by && typeof by === 'object') {
    return parseNumberLike((by as any)[periodId], 0)
  }
  return 0
}

export function PricingCalculator01Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  // In the editor, Mobile Preview changes container width, not viewport width.
  // Tailwind breakpoints (sm/lg/...) are based on the viewport, so we explicitly
  // force mobile layout when the editor passes viewMode='mobile'.
  const forceMobile = props?.viewMode === 'mobile'

  const elementOverrides = getElementOverridesMapByView(d?.overrides, props?.viewMode)
  const titleOverrides = elementOverrides.title
  const subtitleOverrides = elementOverrides.subtitle
  const itemTitleOverrides = elementOverrides.itemTitle
  const itemMetaOverrides = elementOverrides.itemMeta
  const qtyLabelOverrides = elementOverrides.qtyLabel
  const lineTotalOverrides = elementOverrides.lineTotal
  const totalLabelOverrides = elementOverrides.totalLabel
  const totalValueOverrides = elementOverrides.totalValue
  const breakdownOverrides = elementOverrides.breakdown
  const noteTextOverrides = elementOverrides.noteText
  const ctaButtonOverrides = elementOverrides.ctaButton
  const ctaButtonTextOverrides = elementOverrides.ctaButtonText

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'

  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 80
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 80
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const skin = useBlockSkinAuto(d)

  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })

  const accent = String(d?.accentColor || pricingCalculator01Default.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const accentIsDark = isDarkHexColor(accent)
  const accentText = accentIsDark ? '#FFFFFF' : '#0B1220'

  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const titleValue = String(d?.title ?? pricingCalculator01Default.title)
  const subtitleValue = String(d?.subtitle ?? pricingCalculator01Default.subtitle)

  const currency = String(d?.currency || pricingCalculator01Default.currency || '₽')

  const billingEnabled = d?.billingEnabled !== false
  const periods = asArray<PricingPeriod>(d?.billingPeriods)

  const calcId = `nb-pcalc-${safeIdPart(props?.blockId || 'pricing-calculator-01') || 'x'}`

  const [activePeriodId, setActivePeriodId] = useState<string>(pickActivePeriodId(d))
  useEffect(() => {
    setActivePeriodId(pickActivePeriodId(d))
  }, [d?.billingDefaultPeriodId, JSON.stringify(periods)])

  const setPeriod = (id: string) => {
    if (!id) return
    setActivePeriodId(id)
    if (canInlineEdit) onUpdate({ billingDefaultPeriodId: id })
  }

  const items = asArray<PricingCalcItem>(d?.items)
  const showBreakdown = d?.showBreakdown !== false

  const showCta = d?.showCta !== false
  const ctaLabel = String(d?.ctaLabel || pricingCalculator01Default.ctaLabel || 'Получить точный расчёт')
  const href = String(d?.ctaLink?.href || '').trim()
  const target = String(d?.ctaLink?.target || '_self') as any
  const showStickyMobileBar = true

  const [mobileBarVisible, setMobileBarVisible] = useState(true)

  useEffect(() => {
    if (!showStickyMobileBar) return

    // In Mobile Preview we keep the bar visible; scroll is usually not on window.
    if (forceMobile) {
      setMobileBarVisible(true)
      return
    }

    const el = document.scrollingElement || document.documentElement
    let lastY = typeof window !== 'undefined' ? window.scrollY : 0
    let lastDir: 'up' | 'down' | null = null
    let raf = 0

    const onScroll = () => {
      if (raf) return
      raf = window.requestAnimationFrame(() => {
        raf = 0
        const y = window.scrollY || el.scrollTop || 0
        const delta = y - lastY
        const abs = Math.abs(delta)

        // Ignore tiny jitter.
        if (abs < 8) return

        const dir: 'up' | 'down' = delta > 0 ? 'down' : 'up'
        lastY = y

        // Always show near the top.
        if (y < 40) {
          setMobileBarVisible(true)
          lastDir = dir
          return
        }

        // If close to the bottom, keep it visible so CTA is accessible.
        const docH = Math.max(el.scrollHeight || 0, document.body?.scrollHeight || 0)
        const viewH = window.innerHeight || 0
        const distToBottom = docH - (y + viewH)
        if (distToBottom < 120) {
          setMobileBarVisible(true)
          lastDir = dir
          return
        }

        if (dir !== lastDir) {
          setMobileBarVisible(dir === 'up')
          lastDir = dir
        }
      })
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (raf) window.cancelAnimationFrame(raf)
    }
  }, [showStickyMobileBar, forceMobile])

  // Local interactive state for editor/preview (not persisted)
  const initialStateKey = JSON.stringify({ items: items.map((it: any) => ({ id: it?.id, kind: it?.kind, de: it?.defaultEnabled, dq: it?.defaultQty })) })

  const [enabledMap, setEnabledMap] = useState<Record<string, boolean>>({})
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({})

  useEffect(() => {
    const nextEnabled: Record<string, boolean> = {}
    const nextQty: Record<string, number> = {}
    items.forEach((it: any) => {
      const id = safeIdPart(it?.id) || 'item'
      nextEnabled[id] = it?.defaultEnabled !== false
      const dq = typeof it?.defaultQty === 'number' ? it.defaultQty : parseNumberLike(it?.defaultQty, 1)
      nextQty[id] = Math.max(0, dq)
    })
    setEnabledMap(nextEnabled)
    setQtyMap(nextQty)
  }, [initialStateKey])

  const totals = useMemo(() => {
    let total = 0
    const breakdown: Array<{ id: string; title: string; value: number; qty: number; enabled: boolean }> = []

    items.forEach((it: any) => {
      const id = safeIdPart(it?.id) || 'item'
      const kind = String(it?.kind || 'toggle') as any
      const enabled = enabledMap[id] !== false
      const qtyRaw = qtyMap[id] ?? 1
      const qty = kind === 'qty' ? Math.max(0, qtyRaw) : 1
      const amount = amountFor(it as any, activePeriodId)
      const line = enabled ? amount * qty : 0
      if (enabled) total += line
      breakdown.push({ id, title: String(it?.title || ''), value: line, qty, enabled })
    })

    return { total, breakdown }
  }, [items, enabledMap, qtyMap, activePeriodId])

  const billingToggle = billingEnabled && periods.length >= 2 ? (
    <div className="mt-6">
      <div
        className="flex flex-wrap items-center gap-1 rounded-xl border border-black/10 bg-white/70 backdrop-blur p-1"
        data-nb-calc-period
      >
        {periods.map((p) => {
          const pid = String((p as any)?.id || '').trim()
          const label = String((p as any)?.label || pid)
          const active = pid && pid === activePeriodId
          const onCls = 'px-3 py-2 text-sm rounded-lg transition text-white shadow-nordic'
          const offCls = 'px-3 py-2 text-sm rounded-lg transition text-night hover:bg-black/5'
          const styleOn = `background-color:${accent};color:${accentText}`
          const styleOff = ''

          return (
            <button
              key={pid || label}
              type="button"
              onClick={() => setPeriod(pid)}
              aria-pressed={active ? 'true' : 'false'}
              className={active ? onCls : offCls}
              data-nb-calc-period-btn={pid}
              data-cls-on={onCls}
              data-cls-off={offCls}
              data-style-on={styleOn}
              data-style-off={styleOff}
              style={active ? ({ backgroundColor: accent, color: accentText } as CSSProperties) : undefined}
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  ) : null

  return (
    <section
      data-nb-pricing-calc
      data-nb-pricing-calc-id={calcId}
      data-period={activePeriodId}
      data-currency={currency}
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
          <EditableText
            miniToolbar
            as="h2"
            className={`${skin.toneTitleClass} nb-h1 leading-[1.05]`}
            style={{ ...skin.titleStyle, ['--nb-font-size' as any]: titleSize, ...buildTextOverrideStyle(titleOverrides) }}
            enabled={canInlineEdit}
            value={titleValue}
            dataNbOverrideKey="title"
            onCommit={(v) => onUpdate({ title: v })}
          />
          {subtitleValue ? (
            <EditableText
              miniToolbar
              as="div"
              className={`${skin.toneMutedClass} nb-h2 mt-3 max-w-3xl`}
              style={{ ...skin.mutedStyle, ['--nb-font-size' as any]: subtitleSize, ...buildTextOverrideStyle(subtitleOverrides) }}
              enabled={canInlineEdit}
              value={subtitleValue}
              dataNbOverrideKey="subtitle"
              onCommit={(v) => onUpdate({ subtitle: v })}
              multiline
            />
          ) : null}

          {billingToggle}

          <div className={forceMobile ? 'mt-10 grid grid-cols-1 gap-6' : 'mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6'}>
            <div className={forceMobile ? '' : 'lg:col-span-7'}>
              <div className="nb-surface border backdrop-blur shadow-nordic overflow-hidden">
                <div className="p-5 border-b border-black/10">
                  <div data-nb-override-key="itemTitle" className="text-sm font-semibold text-night" style={buildTextOverrideStyle(itemTitleOverrides)}>Позиции</div>
                  <div data-nb-override-key="itemMeta" className="text-xs text-slate mt-1" style={buildTextOverrideStyle(itemMetaOverrides)}>Отметьте нужное и при необходимости задайте количество.</div>
                </div>

                <div className="divide-y divide-black/10">
                  {items.map((it: any, idx: number) => {
                    const id = safeIdPart(it?.id) || `item-${idx}`
                    const kind = String(it?.kind || 'toggle') as 'toggle' | 'qty'
                    const enabled = enabledMap[id] !== false

                    const min = parseNumberLike(it?.min, 0)
                    const max = parseNumberLike(it?.max, 999999)
                    const step = Math.max(1, parseNumberLike(it?.step, 1))

                    const qty = qtyMap[id] ?? 1
                    const amount = amountFor(it as any, activePeriodId)
                    const line = enabled ? amount * (kind === 'qty' ? qty : 1) : 0

                    const periodSuffix = String(periods.find((p) => String((p as any)?.id || '') === activePeriodId)?.suffix || '')

                    // Собираем цены для всех периодов (для runtime JS)
                    const priceByPeriodAttrs: Record<string, string> = {}
                    periods.forEach((period) => {
                      const periodId = String((period as any)?.id || '').trim()
                      if (periodId) {
                        const priceForPeriod = amountFor(it as any, periodId)
                        const suffix = String((period as any)?.suffix || '')
                        priceByPeriodAttrs[`data-price-${periodId}`] = String(priceForPeriod)
                        priceByPeriodAttrs[`data-price-text-${periodId}`] = `${formatMoney(priceForPeriod)} ${currency}${suffix}`
                      }
                    })

                    return (
                      <div
                        key={id}
                        className={forceMobile ? 'p-4' : 'p-4 sm:p-5'}
                        data-nb-calc-item={id}
                        data-kind={kind}
                        data-price={String(amount)}
                        data-price-period={activePeriodId}
                        {...priceByPeriodAttrs}
                      >
                        <div
                          className={
                            forceMobile
                              ? 'flex flex-col gap-3'
                              : 'flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4'
                          }
                        >
                          <div className="min-w-0">
                            <div className="flex items-start gap-3">
                              <input
                                type="checkbox"
                                checked={enabled}
                                onChange={(e) => setEnabledMap((m) => ({ ...m, [id]: e.target.checked }))}
                                className="h-5 w-5 mt-0.5 nb-checkbox"
                                data-nb-calc-check={id}
                              />
                              <div className="min-w-0">
                                <div data-nb-override-key="itemTitle" className="text-sm font-semibold text-night break-words" style={buildTextOverrideStyle(itemTitleOverrides)}>{String(it?.title || '')}</div>
                                {it?.description ? <div data-nb-override-key="itemMeta" className="text-xs text-slate mt-1" style={buildTextOverrideStyle(itemMetaOverrides)}>{String(it?.description || '')}</div> : null}
                              </div>
                            </div>
                          </div>

                          <div className={forceMobile ? 'text-left shrink-0' : 'text-left sm:text-right shrink-0'}>
                            <div data-nb-override-key="lineTotal" className="text-sm font-semibold text-night" data-nb-calc-price-text data-price-text={String(amount)} style={buildTextOverrideStyle(lineTotalOverrides)}>
                              {formatMoney(amount)} {currency}
                              {periodSuffix}
                            </div>
                            <div data-nb-override-key="lineTotal" className="text-xs text-slate mt-1" data-nb-calc-subtotal={id} style={buildTextOverrideStyle(lineTotalOverrides)}>
                              {enabled ? `${formatMoney(line)} ${currency}` : '—'}
                            </div>
                          </div>
                        </div>

                        {kind === 'qty' ? (
                          <div
                            className={
                              forceMobile
                                ? 'mt-4 flex flex-col gap-2'
                                : 'mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3'
                            }
                          >
                            <div data-nb-override-key="qtyLabel" className="text-xs text-slate" style={buildTextOverrideStyle(qtyLabelOverrides)}>Количество</div>
                            <div
                              className={
                                forceMobile
                                  ? 'inline-flex items-center rounded-xl border border-black/10 bg-white self-start'
                                  : 'inline-flex items-center rounded-xl border border-black/10 bg-white self-start sm:self-auto'
                              }
                            >
                              <button
                                type="button"
                                className="px-4 py-2 text-night"
                                onClick={() => setQtyMap((m) => ({ ...m, [id]: Math.max(min, Math.min(max, (m[id] ?? 0) - step)) }))}
                                data-nb-calc-dec={id}
                              >
                                −
                              </button>
                              <input
                                type="number"
                                className={forceMobile ? 'w-16 text-center py-2 bg-transparent outline-none' : 'w-16 sm:w-20 text-center py-2 bg-transparent outline-none'}
                                value={qty}
                                min={min}
                                max={max}
                                step={step}
                                onChange={(e) => {
                                  const v = parseNumberLike(e.target.value, 0)
                                  setQtyMap((m) => ({ ...m, [id]: Math.max(min, Math.min(max, v)) }))
                                }}
                                data-nb-calc-qty={id}
                              />
                              <button
                                type="button"
                                className="px-4 py-2 text-night"
                                onClick={() => setQtyMap((m) => ({ ...m, [id]: Math.max(min, Math.min(max, (m[id] ?? 0) + step)) }))}
                                data-nb-calc-inc={id}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className={forceMobile ? '' : 'lg:col-span-5'}>
              <div
                className={
                  'nb-surface border backdrop-blur shadow-nordic ' +
                  (forceMobile ? 'p-5' : 'p-5 sm:p-6 lg:sticky lg:top-6')
                }
              >
                <div data-nb-override-key="totalLabel" className="text-xs font-semibold uppercase tracking-[0.18em] text-slate" style={buildTextOverrideStyle(totalLabelOverrides)}>Итого</div>
                <div data-nb-override-key="totalValue" className="mt-2 text-3xl font-extrabold text-night" data-nb-calc-total style={buildTextOverrideStyle(totalValueOverrides)}>
                  {formatMoney(totals.total)} {currency}
                </div>

                {showBreakdown ? (
                  <div className="mt-4 space-y-2" data-nb-calc-breakdown>
                    {totals.breakdown
                      .filter((x) => x.enabled && x.value > 0)
                      .slice(0, 8)
                      .map((x) => (
                        <div key={x.id} className="flex items-start justify-between gap-3 text-sm border-t border-black/10 pt-3">
                          <div data-nb-override-key="breakdown" className="text-night min-w-0" style={buildTextOverrideStyle(breakdownOverrides)}>
                            {x.title}
                            {x.qty > 1 ? <span className="text-slate"> × {x.qty}</span> : null}
                          </div>
                          <div data-nb-override-key="breakdown" className="text-night font-semibold shrink-0" style={buildTextOverrideStyle(breakdownOverrides)}>{formatMoney(x.value)} {currency}</div>
                        </div>
                      ))}
                  </div>
                ) : null}

                {showCta && href ? (
                  <div className="mt-6">
                    <a
                      href={href}
                      target={target}
                      rel={target === '_blank' ? 'noreferrer' : undefined}
                      onClick={(e) => stopNavInEditor(e as any, !!props?.isSelected)}
                      data-nb-override-key="ctaButton"
                      className="inline-flex items-center justify-center w-full px-5 py-3 rounded-xl font-semibold transition"
                      style={{ backgroundColor: accent, color: accentText, ...buildButtonOverrideStyle(ctaButtonOverrides, { borderFromBg: true }) }}
                    >
                      <span data-nb-override-key="ctaButtonText" style={buildTextOverrideStyle(ctaButtonTextOverrides)}>{ctaLabel}</span>
                    </a>
                    <div data-nb-override-key="noteText" className="mt-2 text-xs text-slate" style={buildTextOverrideStyle(noteTextOverrides)}>* Итог ориентировочный, финальная цена зависит от ТЗ.</div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {showStickyMobileBar ? <div className={forceMobile ? 'h-24' : 'h-24 lg:hidden'} aria-hidden /> : null}
        </div>
      </div>

      {showStickyMobileBar ? (
        <div
          className={
            'fixed inset-x-0 bottom-0 z-30 transition-transform duration-200 ease-out ' +
            (forceMobile ? '' : 'lg:hidden ') +
            (mobileBarVisible ? 'translate-y-0' : 'translate-y-[110%] pointer-events-none')
          }
          aria-hidden={mobileBarVisible ? undefined : true}
        >
          <div className="mx-auto max-w-6xl px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3">
            <div className="nb-surface border backdrop-blur shadow-nordic px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div data-nb-override-key="totalLabel" className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate" style={buildTextOverrideStyle(totalLabelOverrides)}>Итого</div>
                  <div data-nb-override-key="totalValue" className="mt-0.5 text-lg font-extrabold text-night" data-nb-calc-total style={buildTextOverrideStyle(totalValueOverrides)}>
                    {formatMoney(totals.total)} {currency}
                  </div>
                </div>

                {showCta && href ? (
                  <a
                    href={href}
                    target={target}
                    rel={target === '_blank' ? 'noreferrer' : undefined}
                    onClick={(e) => stopNavInEditor(e as any, !!props?.isSelected)}
                    data-nb-override-key="ctaButton"
                    className="inline-flex items-center justify-center shrink-0 px-4 py-2.5 rounded-xl font-semibold text-sm transition"
                    style={{ backgroundColor: accent, color: accentText, ...buildButtonOverrideStyle(ctaButtonOverrides, { borderFromBg: true }) }}
                  >
                    <span data-nb-override-key="ctaButtonText" style={buildTextOverrideStyle(ctaButtonTextOverrides)}>{ctaLabel}</span>
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
