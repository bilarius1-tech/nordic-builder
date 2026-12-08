import { useEffect, useMemo, useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { isDarkHexColor } from '@/blocks/_shared/blockSkin'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { buildButtonOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { pricingCards01Default, type PricingPlan, type PricingPeriod } from './data'
import { useEditorStore } from '@store/editorStore'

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

export function PricingCards01Editor(props: any) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}
  const forceMobile = props?.viewMode === 'mobile'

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
  const billingHintOverrides = elementOverrides.billingHint
  const planNameOverrides = elementOverrides.planName
  const planDescriptionOverrides = elementOverrides.planDescription
  const planBadgeOverrides = elementOverrides.planBadge
  const priceTextOverrides = elementOverrides.priceText
  const oldPriceTextOverrides = elementOverrides.oldPriceText
  const priceNoteOverrides = elementOverrides.priceNote
  const featureItemOverrides = elementOverrides.featureItem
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

  const accent = String(d?.accentColor || pricingCards01Default.accentColor || '#2C5F2D').trim() || '#2C5F2D'
  const accentIsDark = isDarkHexColor(accent)
  const accentText = accentIsDark ? '#FFFFFF' : '#0B1220'
  const accentTintBg = hexToRgba(accent, 0.10)
  const accentTintBorder = hexToRgba(accent, 0.22)
  const accentRing = hexToRgba(accent, 0.35)

  const canInlineEdit = !!props?.isSelected && editorMode
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const plans = asArray<PricingPlan>(d?.plans)
  const featuredPlanId = useMemo(() => plans.find((p) => !!(p as any)?.isFeatured)?.id || plans[0]?.id || '', [plans])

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

  const columnsDesktop = Math.max(2, Math.min(4, parseInt(String(d?.columnsDesktop || '3'), 10) || 3))
  const gridColsClass = forceMobile
    ? 'grid-cols-1'
    : columnsDesktop === 4
      ? 'grid-cols-1 md:grid-cols-4'
      : columnsDesktop === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-3'

  const showBadges = d?.showBadges !== false
  const showOldPrice = d?.showOldPrice !== false
  const showPriceNote = d?.showPriceNote !== false
  const showFeatures = d?.showFeatures !== false

  const titleValue = String(d?.title ?? pricingCards01Default.title)
  const subtitleValue = String(d?.subtitle ?? pricingCards01Default.subtitle)
  const billingHint = String(d?.billingHint ?? pricingCards01Default.billingHint).trim()

  const cardSurface = computeCardSurfaceStyle(d)

  const calcId = `nb-pcalc-${String(props?.blockId || 'pricing-cards-01').replace(/[^a-z0-9_-]/gi, '-').slice(0, 80)}`

  return (
    <section
      data-nb-pricing-calc
      data-nb-pricing-calc-id={calcId}
      data-period={activePeriodId}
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
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <EditableText
                miniToolbar
                dataNbOverrideKey="title"
                as="h2"
                className={`${skin.toneTitleClass} nb-h1 leading-[1.05]`}
                style={{ ...skin.titleStyle, ['--nb-font-size' as any]: titleSize, ...buildTextOverrideStyle(titleOverrides) }}
                enabled={canInlineEdit}
                value={titleValue}
                onCommit={(v) => onUpdate({ title: v })}
                onClick={selectOverrideElement('title')}
              />
              {subtitleValue ? (
                <EditableText
                  miniToolbar
                  dataNbOverrideKey="subtitle"
                  as="div"
                  className={`${skin.toneMutedClass} nb-h2 mt-3 max-w-2xl`}
                  style={{ ...skin.mutedStyle, ['--nb-font-size' as any]: subtitleSize, ...buildTextOverrideStyle(subtitleOverrides) }}
                  enabled={canInlineEdit}
                  value={subtitleValue}
                  onCommit={(v) => onUpdate({ subtitle: v })}
                  multiline
                  onClick={selectOverrideElement('subtitle')}
                />
              ) : null}
            </div>

            {billingEnabled && periods.length >= 2 ? (
              <div className="flex flex-col items-start md:items-end gap-2">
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
                {billingHint ? (
                  <div
                    className={`${skin.toneMutedClass} text-xs`}
                    style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(billingHintOverrides) }}
                    data-nb-override-key="billingHint"
                    onClick={selectOverrideElement('billingHint')}
                  >
                    {billingHint}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className={`mt-10 grid ${gridColsClass} gap-5`}>
            {plans.map((plan) => {
              const p: any = plan || {}
              const id = String(p.id || '')
              const name = String(p.name || '')
              const description = String(p.description || '')
              const badgeText = String(p.badgeText || '').trim()
              const isFeatured = !!p.isFeatured || (!!featuredPlanId && id === featuredPlanId)

              const price = readPrice(plan as any, activePeriodId)
              const priceText = price.priceText || ''
              const oldPriceText = price.oldPriceText || ''
              const priceNote = String(p.priceNote || '').trim()

              // Собираем цены для всех периодов (для runtime JS)
              const priceByPeriodAttrs: Record<string, string> = {}
              periods.forEach((period) => {
                const periodId = String((period as any)?.id || '').trim()
                if (periodId) {
                  const priceForPeriod = readPrice(plan as any, periodId)
                  priceByPeriodAttrs[`data-price-text-${periodId}`] = priceForPeriod.priceText || 'По запросу'
                  if (priceForPeriod.oldPriceText) {
                    priceByPeriodAttrs[`data-old-price-text-${periodId}`] = priceForPeriod.oldPriceText
                  }
                }
              })

              const ctaLabel = String(p.ctaLabel || 'Оставить заявку')
              const cta = normalizeLink(p?.ctaLink)
              const href = String(cta?.href || '').trim()
              const target = String(cta?.target || '_self') as any
              const rel = cta?.rel || undefined

              const features = asArray<{ text: string }>(p.features)

              return (
                <div
                  key={id || name}
                  className={`nb-surface nb-card backdrop-blur p-6 shadow-nordic ${isFeatured ? 'border-2' : 'border'}`}
                  style={isFeatured ? { borderColor: accentRing } : undefined}
                  data-nb-calc-plan={id}
                  {...priceByPeriodAttrs}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <EditableText
                          miniToolbar
                          as="h3"
                          className="text-lg font-semibold text-night"
                          style={buildTextOverrideStyle(planNameOverrides)}
                          enabled={canInlineEdit}
                          value={name}
                          dataNbOverrideKey="planName"
                          onClick={selectOverrideElement('planName')}
                          onCommit={(v) => {
                            const next = plans.map((x: any) => (x?.id === id ? { ...x, name: v } : x))
                            onUpdate({ plans: next })
                          }}
                        />
                        {showBadges && badgeText ? (
                          <span
                            className="px-2 py-1 text-[11px] font-semibold rounded-lg border"
                            style={{ backgroundColor: accentTintBg, borderColor: accentTintBorder, color: accentIsDark ? accent : '#0B1220', ...buildTextOverrideStyle(planBadgeOverrides) }}
                            data-nb-override-key="planBadge"
                            onClick={selectOverrideElement('planBadge')}
                          >
                            {badgeText}
                          </span>
                        ) : null}
                      </div>
                      {description ? (
                        <div
                          className="mt-2 text-sm text-slate"
                          style={buildTextOverrideStyle(planDescriptionOverrides)}
                          data-nb-override-key="planDescription"
                          onClick={selectOverrideElement('planDescription')}
                        >
                          {description}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-5">
                    {priceText ? (
                      <div className="flex items-baseline gap-3">
                        <div
                          className="text-3xl font-bold text-night"
                          style={buildTextOverrideStyle(priceTextOverrides)}
                          data-nb-calc-price-text
                          data-nb-override-key="priceText"
                          onClick={selectOverrideElement('priceText')}
                        >
                          {priceText}
                        </div>
                        {showOldPrice && oldPriceText ? (
                          <div
                            className="text-sm text-slate line-through"
                            style={buildTextOverrideStyle(oldPriceTextOverrides)}
                            data-nb-calc-old-price-text
                            data-nb-override-key="oldPriceText"
                            onClick={selectOverrideElement('oldPriceText')}
                          >
                            {oldPriceText}
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <div
                        className="text-2xl font-semibold text-night"
                        style={buildTextOverrideStyle(priceTextOverrides)}
                        data-nb-calc-price-text
                        data-nb-override-key="priceText"
                        onClick={selectOverrideElement('priceText')}
                      >
                        По запросу
                      </div>
                    )}
                    {showPriceNote && priceNote ? (
                      <div
                        className="mt-1 text-xs text-slate"
                        style={buildTextOverrideStyle(priceNoteOverrides)}
                        data-nb-override-key="priceNote"
                        onClick={selectOverrideElement('priceNote')}
                      >
                        {priceNote}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-5">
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
                        className={`block w-full text-center px-4 py-3 rounded-xl font-semibold transition ${
                          isFeatured ? '' : 'bg-night text-white hover:bg-night/90'
                        }`}
                        style={{
                          ...(isFeatured ? ({ backgroundColor: accent, color: accentText } as React.CSSProperties) : {}),
                          ...buildButtonOverrideStyle(ctaButtonOverrides, { borderFromBg: true }),
                          ...buildTextOverrideStyle(ctaButtonTextOverrides),
                        }}
                      >
                        <EditableText
                          miniToolbar
                          as="span"
                          enabled={canInlineEdit}
                          value={ctaLabel}
                          dataNbOverrideKey="ctaButtonText"
                          onClick={selectOverrideElement('ctaButtonText')}
                          onCommit={(v) => {
                            const next = plans.map((x: any) => (x?.id === id ? { ...x, ctaLabel: v } : x))
                            onUpdate({ plans: next })
                          }}
                        />
                      </a>
                    ) : (
                      <button
                        type="button"
                        data-nb-override-key="ctaButton"
                        onClick={(e) => {
                          selectOverrideElement('ctaButton')(e)
                          stopNavInEditor(e as any, true)
                        }}
                        className="block w-full text-center px-4 py-3 rounded-xl font-semibold bg-night text-white opacity-80 cursor-not-allowed"
                        style={{
                          ...buildButtonOverrideStyle(ctaButtonOverrides, { borderFromBg: true }),
                          ...buildTextOverrideStyle(ctaButtonTextOverrides),
                        }}
                        disabled
                      >
                          <EditableText
                            miniToolbar
                            as="span"
                            enabled={canInlineEdit}
                            value={ctaLabel}
                            dataNbOverrideKey="ctaButtonText"
                            onClick={selectOverrideElement('ctaButtonText')}
                            onCommit={(v) => {
                              const next = plans.map((x: any) => (x?.id === id ? { ...x, ctaLabel: v } : x))
                              onUpdate({ plans: next })
                            }}
                          />
                      </button>
                    )}
                  </div>

                  {showFeatures && features.length ? (
                    <ul className="mt-6 space-y-2 text-sm text-slate">
                      {features.slice(0, 10).map((f, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span
                            className="mt-[3px] w-4 h-4 rounded-full border flex items-center justify-center"
                            style={{ backgroundColor: accentTintBg, borderColor: accentTintBorder }}
                          >
                            <span className="block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accent }} />
                          </span>
                            <span
                              style={buildTextOverrideStyle(featureItemOverrides)}
                              data-nb-override-key="featureItem"
                              onClick={selectOverrideElement('featureItem')}
                            >
                              {String((f as any)?.text || '')}
                            </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
