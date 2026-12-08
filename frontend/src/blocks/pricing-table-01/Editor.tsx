import { useEffect, useMemo, useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import NbIcon from '@components/UI/NbIcon'
import { isDarkHexColor } from '@/blocks/_shared/blockSkin'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { buildButtonOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { useEditorStore } from '@/store/editorStore'
import { pricingTable01Default, type PricingPeriod, type PricingPlan, type PricingTableRow, type PricingTableCell } from './data'

function asArray<T>(v: any): T[] {
  return Array.isArray(v) ? (v as T[]) : []
}

function pickActivePeriodId(d: any): string {
  const periods = asArray<PricingPeriod>(d?.billingPeriods)
  const fallback = periods[0]?.id || 'monthly'
  const desired = String(d?.billingDefaultPeriodId || '').trim()
  return desired || fallback
}

function readPrice(plan: PricingPlan, periodId: string): { priceText: string; oldPriceText?: string } {
  const by = (plan as any)?.priceByPeriod
  if (by && typeof by === 'object') {
    const v = (by as any)[periodId]
    if (v && typeof v === 'object') {
      return {
        priceText: String((v as any).priceText || '').trim(),
        oldPriceText: String((v as any).oldPriceText || '').trim() || undefined,
      }
    }
  }
  return { priceText: '' }
}

function renderCell(
  cell: PricingTableCell | undefined,
  opts: { accent: string; cellTextOverrides?: unknown; onSelectCellText?: (event: any) => void },
) {
  const c: any = cell || {}
  const kind = String(c.kind || 'none')
  if (kind === 'text')
    return (
      <span
        className="text-sm text-night"
        style={buildTextOverrideStyle(opts.cellTextOverrides)}
        data-nb-override-key="cellText"
        onClick={opts.onSelectCellText}
      >
        {String(c.text || '')}
      </span>
    )
  if (kind === 'bool') {
    const ok = c.bool !== false
    return ok ? (
      <span
        className="inline-flex items-center justify-center w-6 h-6 rounded-full border"
        style={{ backgroundColor: hexToRgba(opts.accent, 0.12), borderColor: hexToRgba(opts.accent, 0.22), color: opts.accent }}
      >
        <NbIcon icon="check" size={14} />
      </span>
    ) : (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-500/10 border border-red-500/20 text-red-600">
        <NbIcon icon="x" size={14} />
      </span>
    )
  }
  return <span className="text-slate">—</span>
}

function hexToRgba(hex: string, alpha: number): string {
  const raw = String(hex || '').trim()
  const m = raw.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
  if (!m) return `rgba(44,95,45,${Math.max(0, Math.min(1, alpha))})`
  let h = m[1] || ''
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  const a = Math.max(0, Math.min(1, alpha))
  return `rgba(${r}, ${g}, ${b}, ${a})`
}

export function PricingTable01Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}
  const forceMobile = props?.viewMode === 'mobile'
  const isStaticExport = typeof window !== 'undefined' && (window as any).__NB_STATIC_EXPORT__ === true

  const editorMode = typeof (props as any)?.onUpdate === 'function'
  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    if (!props?.blockId) return
    if (editorMode && event?.target?.closest?.('a')) stopNavInEditor(event, true)
    event?.stopPropagation?.()
    setOverrideElement(props.blockId, key)
  }

  const elementOverrides = getElementOverridesMapByView(d?.overrides, props?.viewMode)
  const titleOverrides = elementOverrides.title
  const subtitleOverrides = elementOverrides.subtitle
  const planNameOverrides = elementOverrides.planName
  const planBadgeOverrides = elementOverrides.planBadge
  const priceTextOverrides = elementOverrides.priceText
  const oldPriceTextOverrides = elementOverrides.oldPriceText
  const rowGroupLabelOverrides = elementOverrides.rowGroupLabel
  const rowLabelOverrides = elementOverrides.rowLabel
  const rowHintOverrides = elementOverrides.rowHint
  const cellTextOverrides = elementOverrides.cellText
  const ctaButtonOverrides = elementOverrides.ctaButton
  const ctaButtonTextOverrides = elementOverrides.ctaButtonText

  const safeIdPart = (raw: any) =>
    String(raw || '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+/, '')
      .replace(/-+$/, '')
      .slice(0, 80) || 'x'

  const accordionGroupId = `nb-pt-${safeIdPart(props?.blockId || 'pricing-table-01')}`

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'

  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 80
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 80
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const skin = useBlockSkinAuto(d)

  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })

  const accent = String(d?.accentColor || pricingTable01Default.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const accentIsDark = isDarkHexColor(accent)
  const accentText = accentIsDark ? '#FFFFFF' : '#0B1220'
  const accentTintBg = hexToRgba(accent, 0.06)
  const accentTintBgStrong = hexToRgba(accent, 0.10)
  const accentTintBorder = hexToRgba(accent, 0.22)

  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const plans = asArray<PricingPlan>(d?.plans)
  const rows = asArray<PricingTableRow>(d?.rows)

  const featuredPlanId = useMemo(() => plans.find((p: any) => !!p?.isFeatured)?.id || plans[0]?.id || '', [plans])

  const billingEnabled = d?.billingEnabled !== false
  const periods = asArray<PricingPeriod>(d?.billingPeriods)

  const [activePeriodId, setActivePeriodId] = useState<string>(pickActivePeriodId(d))
  useEffect(() => {
    setActivePeriodId(pickActivePeriodId(d))
  }, [d?.billingDefaultPeriodId, JSON.stringify(periods)])

  const setPeriod = (id: string) => {
    if (!id) return
    setActivePeriodId(id)
    if (canInlineEdit) onUpdate({ billingDefaultPeriodId: id })
  }

  const mobileMode = String(d?.mobileMode || 'accordion')
  const showPrices = d?.showPrices !== false
  const showCtas = d?.showCtas !== false

  const titleValue = String(d?.title ?? pricingTable01Default.title)
  const subtitleValue = String(d?.subtitle ?? pricingTable01Default.subtitle)

  const [openPlanId, setOpenPlanId] = useState<string>(featuredPlanId)
  useEffect(() => {
    if (!openPlanId) setOpenPlanId(featuredPlanId)
  }, [featuredPlanId])

  const desktopTable = (
    <div className={forceMobile ? 'hidden' : 'hidden md:block'}>
      <div className="overflow-x-auto">
        <div className="min-w-[860px] nb-surface border backdrop-blur shadow-nordic">
          <table className="w-full border-collapse">
            <thead className={d?.stickyHeader !== false ? 'sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-black/10' : 'border-b border-black/10'}>
              <tr>
                <th className="text-left px-5 py-4 text-sm font-semibold text-night">Сравнение</th>
                {plans.map((p: any) => {
                  const id = String(p?.id || '')
                  const isFeatured = !!p?.isFeatured || (!!featuredPlanId && id === featuredPlanId)
                  const badgeText = String(p?.badgeText || '').trim()
                  const price = readPrice(p as any, activePeriodId)

                  // Собираем цены для всех периодов (для runtime JS)
                  const priceByPeriodAttrs: Record<string, string> = {}
                  periods.forEach((period) => {
                    const periodId = String((period as any)?.id || '').trim()
                    if (periodId) {
                      const priceForPeriod = readPrice(p as any, periodId)
                      priceByPeriodAttrs[`data-price-text-${periodId}`] = priceForPeriod.priceText || '—'
                      if (priceForPeriod.oldPriceText) {
                        priceByPeriodAttrs[`data-old-price-text-${periodId}`] = priceForPeriod.oldPriceText
                      }
                    }
                  })

                  return (
                    <th key={id} className="px-5 py-4 text-left align-top" style={isFeatured ? ({ backgroundColor: accentTintBg } as React.CSSProperties) : undefined} data-nb-calc-plan={id} {...priceByPeriodAttrs}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <div
                              className="text-sm font-semibold text-night"
                              style={buildTextOverrideStyle(planNameOverrides)}
                              data-nb-override-key="planName"
                              onClick={selectOverrideElement('planName')}
                            >
                              {String(p?.name || '')}
                            </div>
                            {badgeText ? (
                              <span
                                className="px-2 py-1 text-[11px] font-semibold rounded-lg border"
                                style={{ backgroundColor: accentTintBgStrong, borderColor: accentTintBorder, color: accentIsDark ? accent : '#0B1220', ...buildTextOverrideStyle(planBadgeOverrides) }}
                                data-nb-override-key="planBadge"
                                onClick={selectOverrideElement('planBadge')}
                              >
                                {badgeText}
                              </span>
                            ) : null}
                          </div>
                          {showPrices ? (
                            <div className="mt-2">
                              <div
                                className="text-lg font-bold text-night"
                                style={buildTextOverrideStyle(priceTextOverrides)}
                                data-nb-calc-price-text
                                data-nb-override-key="priceText"
                                onClick={selectOverrideElement('priceText')}
                              >
                                {price.priceText || '—'}
                              </div>
                              {price.oldPriceText ? (
                                <div
                                  className="text-xs text-slate line-through"
                                  style={buildTextOverrideStyle(oldPriceTextOverrides)}
                                  data-nb-calc-old-price-text
                                  data-nb-override-key="oldPriceText"
                                  onClick={selectOverrideElement('oldPriceText')}
                                >
                                  {price.oldPriceText}
                                </div>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                        {isFeatured ? <span className="text-[11px] font-semibold" style={{ color: accent }}>Рекомендуем</span> : null}
                      </div>
                    </th>
                  )
                })}
              </tr>
            </thead>

            <tbody>
              {rows.map((r: any, rowIdx: number) => {
                const kind = String(r?.kind || 'feature')
                if (kind === 'group') {
                  return (
                    <tr key={`g-${rowIdx}`}>
                      <td
                        colSpan={1 + plans.length}
                        className="px-5 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-slate bg-black/3 border-t border-black/10"
                        style={buildTextOverrideStyle(rowGroupLabelOverrides)}
                        data-nb-override-key="rowGroupLabel"
                        onClick={selectOverrideElement('rowGroupLabel')}
                      >
                        {String(r?.label || '')}
                      </td>
                    </tr>
                  )
                }

                const cells = asArray<PricingTableCell>(r?.cells)

                return (
                  <tr key={`r-${rowIdx}`} className="border-t border-black/10">
                    <td className="px-5 py-4 align-top">
                      <div
                        className="text-sm font-medium text-night"
                        style={buildTextOverrideStyle(rowLabelOverrides)}
                        data-nb-override-key="rowLabel"
                        onClick={selectOverrideElement('rowLabel')}
                      >
                        {String(r?.label || '')}
                      </div>
                      {r?.hint ? (
                        <div
                          className="mt-1 text-xs text-slate"
                          style={buildTextOverrideStyle(rowHintOverrides)}
                          data-nb-override-key="rowHint"
                          onClick={selectOverrideElement('rowHint')}
                        >
                          {String(r?.hint || '')}
                        </div>
                      ) : null}
                    </td>
                    {plans.map((p: any, colIdx: number) => {
                      const pid = String(p?.id || '')
                      const isFeatured = !!p?.isFeatured || (!!featuredPlanId && pid === featuredPlanId)
                      return (
                        <td
                          key={`${rowIdx}-${pid}`}
                          className="px-5 py-4 align-top"
                          style={isFeatured ? ({ backgroundColor: accentTintBg } as React.CSSProperties) : undefined}
                        >
                          {renderCell(cells[colIdx], { accent, cellTextOverrides, onSelectCellText: selectOverrideElement('cellText') })}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}

              {showCtas ? (
                <tr className="border-t border-black/10">
                  <td className="px-5 py-5 text-sm text-slate">&nbsp;</td>
                  {plans.map((p: any) => {
                    const id = String(p?.id || '')
                    const isFeatured = !!p?.isFeatured || (!!featuredPlanId && id === featuredPlanId)
                    const cta = normalizeLink(p?.ctaLink)
                    const href = String(cta?.href || '').trim()
                    const target = String(cta?.target || '_self') as any
                    const rel = cta?.rel || undefined

                    return (
                      <td key={`cta-${id}`} className="px-5 py-5" style={isFeatured ? ({ backgroundColor: accentTintBg } as React.CSSProperties) : undefined}>
                        {href ? (
                          <a
                            href={href}
                            target={target}
                            rel={rel}
                            data-nb-override-key="ctaButton"
                            onClick={(e) => {
                              selectOverrideElement('ctaButton')(e)
                              stopNavInEditor(e as any, canInlineEdit)
                            }}
                            className={`inline-flex items-center justify-center w-full px-4 py-3 rounded-xl font-semibold transition ${
                              isFeatured ? '' : 'bg-night text-white hover:bg-night/90'
                            }`}
                            style={{
                              ...(isFeatured ? ({ backgroundColor: accent, color: accentText } as React.CSSProperties) : {}),
                              ...buildButtonOverrideStyle(ctaButtonOverrides, { borderFromBg: true }),
                            }}
                          >
                            <span
                              data-nb-override-key="ctaButtonText"
                              onClick={selectOverrideElement('ctaButtonText')}
                              style={buildTextOverrideStyle(ctaButtonTextOverrides)}
                            >
                              {String(p?.ctaLabel || 'Заявка')}
                            </span>
                          </a>
                        ) : (
                          <div className="text-slate text-sm">—</div>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )

  const mobileAccordion = (
    <div className={forceMobile ? '' : 'md:hidden'}>
      <div className="space-y-3" data-nb-accordion-group={accordionGroupId}>
        {plans.map((p: any, planIdx: number) => {
          const id = String(p?.id || '')
          const name = String(p?.name || '')
          const isFeatured = !!p?.isFeatured || (!!featuredPlanId && id === featuredPlanId)
          const open = id && id === openPlanId
          const panelId = `${accordionGroupId}-${safeIdPart(id || name || planIdx)}`
          const badgeText = String(p?.badgeText || '').trim()
          const price = readPrice(p as any, activePeriodId)
          const cta = normalizeLink(p?.ctaLink)
          const href = String(cta?.href || '').trim()
          const target = String(cta?.target || '_self') as any
          const rel = cta?.rel || undefined

          // Собираем цены для всех периодов (для runtime JS)
          const priceByPeriodAttrs: Record<string, string> = {}
          periods.forEach((period) => {
            const periodId = String((period as any)?.id || '').trim()
            if (periodId) {
              const priceForPeriod = readPrice(p as any, periodId)
              priceByPeriodAttrs[`data-price-text-${periodId}`] = priceForPeriod.priceText || '—'
              if (priceForPeriod.oldPriceText) {
                priceByPeriodAttrs[`data-old-price-text-${periodId}`] = priceForPeriod.oldPriceText
              }
            }
          })

          return (
            <div
              key={id || name}
              className="nb-surface border backdrop-blur shadow-nordic"
              style={isFeatured ? ({ borderColor: accentTintBorder } as React.CSSProperties) : undefined}
              data-nb-calc-plan={id}
              {...priceByPeriodAttrs}
            >
              <button
                type="button"
                onClick={() => setOpenPlanId(open ? '' : id)}
                className="w-full text-left px-5 py-4 flex items-center justify-between gap-3"
                aria-controls={panelId}
                aria-expanded={open ? 'true' : 'false'}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <div
                      className="text-sm font-semibold text-night"
                      style={buildTextOverrideStyle(planNameOverrides)}
                      data-nb-override-key="planName"
                      onClick={selectOverrideElement('planName')}
                    >
                      {name}
                    </div>
                    {badgeText ? (
                      <span
                        className="px-2 py-1 text-[11px] font-semibold rounded-lg border"
                        style={{ backgroundColor: accentTintBgStrong, borderColor: accentTintBorder, color: accentIsDark ? accent : '#0B1220', ...buildTextOverrideStyle(planBadgeOverrides) }}
                        data-nb-override-key="planBadge"
                        onClick={selectOverrideElement('planBadge')}
                      >
                        {badgeText}
                      </span>
                    ) : null}
                    {isFeatured ? <span className="text-[11px] font-semibold" style={{ color: accent }}>Рекомендуем</span> : null}
                  </div>
                  {showPrices ? (
                    <div className="mt-1">
                      <span
                        className="text-lg font-bold text-night"
                        style={buildTextOverrideStyle(priceTextOverrides)}
                        data-nb-calc-price-text
                        data-nb-override-key="priceText"
                        onClick={selectOverrideElement('priceText')}
                      >
                        {price.priceText || '—'}
                      </span>
                      {price.oldPriceText ? (
                        <span
                          className="ml-2 text-xs text-slate line-through"
                          style={buildTextOverrideStyle(oldPriceTextOverrides)}
                          data-nb-calc-old-price-text
                          data-nb-override-key="oldPriceText"
                          onClick={selectOverrideElement('oldPriceText')}
                        >
                          {price.oldPriceText}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                <NbIcon icon={open ? 'fa-chevron-up' : 'fa-chevron-down'} size={16} className="text-slate" />
              </button>

              {isStaticExport || open ? (
                <div id={panelId} className={`px-5 pb-5 ${open ? '' : 'hidden'}`}>
                  <div className="space-y-3">
                    {rows.map((r: any, idx: number) => {
                      const kind = String(r?.kind || 'feature')
                      if (kind === 'group') {
                        return (
                          <div key={`mg-${idx}`} className="pt-3">
                            <div
                              className="text-xs font-semibold uppercase tracking-[0.18em] text-slate"
                              style={buildTextOverrideStyle(rowGroupLabelOverrides)}
                              data-nb-override-key="rowGroupLabel"
                              onClick={selectOverrideElement('rowGroupLabel')}
                            >
                              {String(r?.label || '')}
                            </div>
                          </div>
                        )
                      }

                      const cells = asArray<PricingTableCell>(r?.cells)
                      const colIdx = Math.max(0, plans.findIndex((x: any) => String(x?.id || '') === id))
                      const cell = cells[colIdx]

                      return (
                        <div key={`mf-${idx}`} className="flex items-start justify-between gap-4 border-t border-black/10 pt-3">
                          <div>
                            <div
                              className="text-sm font-medium text-night"
                              style={buildTextOverrideStyle(rowLabelOverrides)}
                              data-nb-override-key="rowLabel"
                              onClick={selectOverrideElement('rowLabel')}
                            >
                              {String(r?.label || '')}
                            </div>
                            {r?.hint ? (
                              <div
                                className="mt-1 text-xs text-slate"
                                style={buildTextOverrideStyle(rowHintOverrides)}
                                data-nb-override-key="rowHint"
                                onClick={selectOverrideElement('rowHint')}
                              >
                                {String(r?.hint || '')}
                              </div>
                            ) : null}
                          </div>
                          <div className="shrink-0">{renderCell(cell, { accent, cellTextOverrides, onSelectCellText: selectOverrideElement('cellText') })}</div>
                        </div>
                      )
                    })}

                    {showCtas ? (
                      <div className="pt-4">
                        {href ? (
                          <a
                            href={href}
                            target={target}
                            rel={rel}
                            data-nb-override-key="ctaButton"
                            onClick={(e) => {
                              selectOverrideElement('ctaButton')(e)
                              stopNavInEditor(e as any, canInlineEdit)
                            }}
                            className={`inline-flex items-center justify-center w-full px-4 py-3 rounded-xl font-semibold transition ${
                              isFeatured ? '' : 'bg-night text-white hover:bg-night/90'
                            }`}
                            style={{
                              ...(isFeatured ? ({ backgroundColor: accent, color: accentText } as React.CSSProperties) : {}),
                              ...buildButtonOverrideStyle(ctaButtonOverrides, { borderFromBg: true }),
                            }}
                          >
                            <span
                              data-nb-override-key="ctaButtonText"
                              onClick={selectOverrideElement('ctaButtonText')}
                              style={buildTextOverrideStyle(ctaButtonTextOverrides)}
                            >
                              {String(p?.ctaLabel || 'Заявка')}
                            </span>
                          </a>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )

  const mobileScroll = (
    <div className={forceMobile ? '' : 'md:hidden'}>
      <div className="text-xs text-slate mb-2">Прокрутите таблицу по горизонтали →</div>
      <div className="overflow-x-auto">
        {/**
         * В режиме scroll на мобиле показываем тот же desktop table, но без sticky.
         * (просто визуально проще и компактнее)
         */}
        <div className="min-w-[860px]">
          <div className="nb-surface border backdrop-blur shadow-nordic">
            <table className="w-full border-collapse">
              <thead className="border-b border-black/10">
                <tr>
                  <th className="text-left px-5 py-4 text-sm font-semibold text-night">Сравнение</th>
                  {plans.map((p: any) => {
                    const id = String(p?.id || '')
                    const isFeatured = !!p?.isFeatured || (!!featuredPlanId && id === featuredPlanId)
                    const badgeText = String(p?.badgeText || '').trim()
                    const price = readPrice(p as any, activePeriodId)

                    // Собираем цены для всех периодов (для runtime JS)
                    const priceByPeriodAttrs: Record<string, string> = {}
                    periods.forEach((period) => {
                      const periodId = String((period as any)?.id || '').trim()
                      if (periodId) {
                        const priceForPeriod = readPrice(p as any, periodId)
                        priceByPeriodAttrs[`data-price-text-${periodId}`] = priceForPeriod.priceText || '—'
                        if (priceForPeriod.oldPriceText) {
                          priceByPeriodAttrs[`data-old-price-text-${periodId}`] = priceForPeriod.oldPriceText
                        }
                      }
                    })

                    return (
                      <th key={id} className="px-5 py-4 text-left align-top" style={isFeatured ? ({ backgroundColor: accentTintBg } as React.CSSProperties) : undefined} data-nb-calc-plan={id} {...priceByPeriodAttrs}>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <div
                                className="text-sm font-semibold text-night"
                                style={buildTextOverrideStyle(planNameOverrides)}
                                data-nb-override-key="planName"
                                onClick={selectOverrideElement('planName')}
                              >
                                {String(p?.name || '')}
                              </div>
                              {badgeText ? (
                                <span
                                  className="px-2 py-1 text-[11px] font-semibold rounded-lg border"
                                  style={{ backgroundColor: accentTintBgStrong, borderColor: accentTintBorder, color: accentIsDark ? accent : '#0B1220', ...buildTextOverrideStyle(planBadgeOverrides) }}
                                  data-nb-override-key="planBadge"
                                  onClick={selectOverrideElement('planBadge')}
                                >
                                  {badgeText}
                                </span>
                              ) : null}
                            </div>
                            {showPrices ? (
                              <div className="mt-2">
                                <div
                                  className="text-lg font-bold text-night"
                                  style={buildTextOverrideStyle(priceTextOverrides)}
                                  data-nb-calc-price-text
                                  data-nb-override-key="priceText"
                                  onClick={selectOverrideElement('priceText')}
                                >
                                  {price.priceText || '—'}
                                </div>
                                {price.oldPriceText ? (
                                  <div
                                    className="text-xs text-slate line-through"
                                    style={buildTextOverrideStyle(oldPriceTextOverrides)}
                                    data-nb-calc-old-price-text
                                    data-nb-override-key="oldPriceText"
                                    onClick={selectOverrideElement('oldPriceText')}
                                  >
                                    {price.oldPriceText}
                                  </div>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                          {isFeatured ? <span className="text-[11px] font-semibold" style={{ color: accent }}>Рекомендуем</span> : null}
                        </div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {rows.map((r: any, rowIdx: number) => {
                  const kind = String(r?.kind || 'feature')
                  if (kind === 'group') {
                    return (
                      <tr key={`g2-${rowIdx}`}>
                        <td
                          colSpan={1 + plans.length}
                          className="px-5 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-slate bg-black/3 border-t border-black/10"
                          style={buildTextOverrideStyle(rowGroupLabelOverrides)}
                          data-nb-override-key="rowGroupLabel"
                          onClick={selectOverrideElement('rowGroupLabel')}
                        >
                          {String(r?.label || '')}
                        </td>
                      </tr>
                    )
                  }
                  const cells = asArray<PricingTableCell>(r?.cells)
                  return (
                    <tr key={`r2-${rowIdx}`} className="border-t border-black/10">
                      <td className="px-5 py-4 align-top">
                        <div
                          className="text-sm font-medium text-night"
                          style={buildTextOverrideStyle(rowLabelOverrides)}
                          data-nb-override-key="rowLabel"
                          onClick={selectOverrideElement('rowLabel')}
                        >
                          {String(r?.label || '')}
                        </div>
                        {r?.hint ? (
                          <div
                            className="mt-1 text-xs text-slate"
                            style={buildTextOverrideStyle(rowHintOverrides)}
                            data-nb-override-key="rowHint"
                            onClick={selectOverrideElement('rowHint')}
                          >
                            {String(r?.hint || '')}
                          </div>
                        ) : null}
                      </td>
                      {plans.map((p: any, colIdx: number) => {
                        const pid = String(p?.id || '')
                        const isFeatured = !!p?.isFeatured || (!!featuredPlanId && pid === featuredPlanId)
                        return (
                          <td
                            key={`${rowIdx}-${pid}-m`}
                            className="px-5 py-4 align-top"
                            style={isFeatured ? ({ backgroundColor: accentTintBg } as React.CSSProperties) : undefined}
                          >
                            {renderCell(cells[colIdx], { accent, cellTextOverrides, onSelectCellText: selectOverrideElement('cellText') })}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )

  const billingToggle = billingEnabled && periods.length >= 2 ? (
    <div className="mt-6">
      <div className="inline-flex rounded-xl border border-black/10 bg-white/70 backdrop-blur px-1 py-1" data-nb-calc-period>
        {periods.map((p) => {
          const pid = String((p as any)?.id || '').trim()
          const label = String((p as any)?.label || pid)
          const active = pid && pid === activePeriodId
          const onCls = 'px-3 py-2 text-sm rounded-lg transition bg-night text-white shadow-nordic'
          const offCls = 'px-3 py-2 text-sm rounded-lg transition text-night hover:bg-black/5'
          const styleOn = 'background-color:#0B1220;color:#FFFFFF'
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
              style={active ? { backgroundColor: '#0B1220', color: '#FFFFFF' } : undefined}
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  ) : null

  const calcId = `nb-pcalc-${safeIdPart(props?.blockId || 'pricing-table-01')}`

  return (
    <section
      data-nb-pricing-calc
      data-nb-pricing-calc-id={calcId}
      data-period={activePeriodId}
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
            dataNbOverrideKey="title"
            value={titleValue}
            onCommit={(v) => onUpdate({ title: v })}
            onClick={selectOverrideElement('title')}
          />
          {subtitleValue ? (
            <EditableText
              miniToolbar
              as="div"
              className={`${skin.toneMutedClass} nb-h2 mt-3 max-w-3xl`}
              style={{ ...skin.mutedStyle, ['--nb-font-size' as any]: subtitleSize, ...buildTextOverrideStyle(subtitleOverrides) }}
              enabled={canInlineEdit}
              dataNbOverrideKey="subtitle"
              value={subtitleValue}
              onCommit={(v) => onUpdate({ subtitle: v })}
              multiline
              onClick={selectOverrideElement('subtitle')}
            />
          ) : null}

          {billingToggle}

          <div className="mt-10">
            {desktopTable}
            {mobileMode === 'scroll' ? mobileScroll : mobileAccordion}
          </div>
        </div>
      </div>
    </section>
  )
}
