import React from 'react'
import { EditableText } from '@/components/EditableText/EditableText'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { normalizeLink } from '@/utils/linkContract'
import { useEditorStore } from '@store/editorStore'
import { buildButtonOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import NbIcon from '@components/UI/NbIcon'

export type LinkValue = {
  kind?: 'none' | 'external' | 'internal' | 'scroll' | 'phone' | 'email' | 'custom'
  href?: string
  target?: '_self' | '_blank'
}

export type IconValue = {
  icon?: string
  style?: 'fas' | 'far' | 'fab'
  color?: string
}

export type ProductFormat = 'book' | 'course' | 'file' | 'consultation' | 'subscription' | 'other'

export type ProductBadgeKind = 'none' | 'new' | 'popular' | 'sale'

export type ProductCardUniversal01Product = {
  title?: string
  subtitle?: string
  image?: string
  imageAlt?: string

  // schema.org availability (optional)
  availability?: 'InStock' | 'OutOfStock' | 'PreOrder'

  format?: ProductFormat
  formatIcon?: IconValue

  // Normalized pricing (preferred)
  priceValue?: number | string
  currency?: 'RUB' | 'USD' | 'EUR' | 'GBP' | 'KZT' | 'UAH' | 'BYN' | 'GEL' | 'AMD' | 'AZN' | 'UZS' | 'TRY'
  oldPriceValue?: number | string
  discountPercent?: number | string

  priceText?: string
  oldPriceText?: string

  badgeKind?: ProductBadgeKind
  badgeText?: string
  badgeNumber?: string

  features?: Array<{ text?: string }>

  primaryLabel?: string
  primaryLink?: LinkValue
  secondaryLabel?: string
  secondaryLink?: LinkValue

  // Optional: variants/packages/tiers. If present, UI can show "от" and sorting/filtering can use min price.
  variants?: Array<{
    id?: string
    title?: string
    subtitle?: string
    priceValue?: number | string
    currency?: ProductCardUniversal01Product['currency']
    oldPriceValue?: number | string
    discountPercent?: number | string
  }>
}

function safeJsonLdStringify(obj: any): string {
  try {
    return JSON.stringify(obj).replace(/</g, '\\u003c')
  } catch {
    return ''
  }
}

function availabilityToSchemaUrl(v: unknown): string | undefined {
  const key = String(v || '').trim()
  if (key === 'InStock' || key === 'OutOfStock' || key === 'PreOrder') return `https://schema.org/${key}`
  return undefined
}

export type ProductCardUniversal01Options = {
  layout?: 'vertical' | 'horizontal' | 'coverTop'
  coverRatio?: '1:1' | '4:3' | '3:4' | '16:9'
  hover?: 'none' | 'lift' | 'glow'

  showCover?: boolean
  showBadge?: boolean
  showPrice?: boolean
  showOldPrice?: boolean
  showFeatures?: boolean
  showSecondaryButton?: boolean
  showFormatIcon?: boolean

  badgeSize?: 'sm' | 'md' | 'lg'

  titleLines?: 1 | 2 | 3
  subtitleLines?: 0 | 1 | 2 | 3 | 4

  equalHeight?: boolean
  forceMobile?: boolean
}

export type ProductCardUniversal01Skin = {
  toneTitleClass: string
  toneMutedClass: string
  titleStyle?: React.CSSProperties
  mutedStyle?: React.CSSProperties
}

function lineClampStyle(lines: number | undefined): React.CSSProperties | undefined {
  const n = typeof lines === 'number' ? lines : undefined
  if (!n || n <= 0) return undefined
  return {
    display: '-webkit-box',
    WebkitBoxOrient: 'vertical',
    WebkitLineClamp: n as any,
    overflow: 'hidden',
  }
}

function badgeClasses(kind: ProductBadgeKind, size: 'sm' | 'md' | 'lg') {
  const sizeCls = size === 'lg'
    ? 'px-3 py-1.5 text-xs'
    : size === 'md'
      ? 'px-2.5 py-1 text-[11px]'
      : 'px-2 py-0.5 text-[10px]'

  const colorCls = (() => {
    if (kind === 'new') return 'bg-red-500/10 text-red-700 border border-red-500/20'
    if (kind === 'popular') return 'bg-emerald-500/12 text-emerald-800 border border-emerald-500/25'
    if (kind === 'sale') return 'bg-yellow-500/15 text-yellow-900 border border-yellow-500/25'
    return 'bg-black/5 text-slate border border-black/10'
  })()

  return `${sizeCls} ${colorCls}`
}

function aspectClass(ratio: ProductCardUniversal01Options['coverRatio']): string {
  switch (ratio) {
    case '1:1':
      return 'aspect-square'
    case '4:3':
      return 'aspect-[4/3]'
    case '3:4':
      return 'aspect-[3/4]'
    case '16:9':
      return 'aspect-video'
    default:
      return 'aspect-[4/3]'
  }
}

function hoverClass(hover: ProductCardUniversal01Options['hover']): string {
  switch (hover) {
    case 'lift':
      return 'transition will-change-transform hover:-translate-y-1 hover:shadow-nordic'
    case 'glow':
      return 'transition hover:shadow-nordic-lg'
    case 'none':
    default:
      return ''
  }
}

function formatLabel(format: ProductFormat | undefined): string {
  switch (format) {
    case 'book':
      return 'Книга'
    case 'course':
      return 'Курс'
    case 'file':
      return 'Файл'
    case 'consultation':
      return 'Консультация'
    case 'subscription':
      return 'Подписка'
    case 'other':
    default:
      return 'Другое'
  }
}

function parsePriceNumber(raw: unknown): number | undefined {
  const s = String(raw ?? '').trim()
  if (!s) return undefined
  // Keep digits, comma/dot, spaces; then parse first numeric token.
  const cleaned = s.replace(/[^0-9.,\s]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!cleaned) return undefined
  const token = cleaned.split(' ')[0] || ''
  if (!token) return undefined
  const normalized = token.replace(/\s/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '')
  const n = parseFloat(normalized)
  if (!Number.isFinite(n)) return undefined
  return n
}

function safeCurrency(raw: unknown): ProductCardUniversal01Product['currency'] | undefined {
  const v = String(raw || '').trim().toUpperCase()
  if (!v) return undefined
  const allowed = new Set(['RUB', 'USD', 'EUR', 'GBP', 'KZT', 'UAH', 'BYN', 'GEL', 'AMD', 'AZN', 'UZS', 'TRY'])
  return (allowed.has(v) ? (v as any) : undefined)
}

function formatMoney(value: number, currency: ProductCardUniversal01Product['currency'] | undefined): string {
  const cur = currency || 'RUB'
  try {
    return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(value)
  } catch {
    // Fallback: "12 345 RUB"
    const s = String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
    return `${s} ${cur}`
  }
}

function computeDiscountPercent(price: number | undefined, oldPrice: number | undefined): number | undefined {
  if (typeof price !== 'number' || !Number.isFinite(price)) return undefined
  if (typeof oldPrice !== 'number' || !Number.isFinite(oldPrice)) return undefined
  if (!(oldPrice > 0) || !(oldPrice > price)) return undefined
  const raw = Math.round((1 - price / oldPrice) * 100)
  if (!Number.isFinite(raw) || raw <= 0) return undefined
  return Math.max(1, Math.min(99, raw))
}

export function ProductCardUniversal01View({
  product,
  skin,
  options,
  resolveUrl,
  canInlineEdit,
  rootStyle,
  onChange,
  exportImageHint,
  blockId,
  elementOverrides,
}: {
  product: ProductCardUniversal01Product
  skin: ProductCardUniversal01Skin
  options: ProductCardUniversal01Options
  resolveUrl: (v: string) => string
  canInlineEdit: boolean
  rootStyle?: React.CSSProperties
  onChange?: (patch: Partial<ProductCardUniversal01Product>) => void
  exportImageHint?: {
    imgRole?: string
    catalogGrid?: 'desktop' | 'mobile'
    cols?: number
  }
  blockId?: string
  elementOverrides?: any
}) {
  const p = product || {}
  const opt = options || {}

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    if (!blockId) return
    event?.stopPropagation?.()
    setOverrideElement(blockId, key)
  }

  const elements = getElementOverridesMapByView(elementOverrides, opt.forceMobile ? 'mobile' : 'desktop')
  const itemBadgeOverrides = elements.itemBadge || {}
  const itemMetaOverrides = elements.itemMeta || {}
  const itemTitleOverrides = elements.itemTitle || {}
  const itemSubtitleOverrides = elements.itemSubtitle || {}
  const itemButtonOverrides = elements.itemButton || {}

  const title = String(p.title || '').trim() || 'Товар'
  const subtitle = String(p.subtitle || '').trim()

  const showCover = opt.showCover !== false
  const showBadge = opt.showBadge !== false
  const showPrice = opt.showPrice !== false
  const showOldPrice = opt.showOldPrice !== false
  const showFeatures = opt.showFeatures !== false
  const showSecondaryButton = opt.showSecondaryButton !== false
  const showFormatIcon = opt.showFormatIcon !== false

  const forceMobile = !!opt.forceMobile
  const layout: ProductCardUniversal01Options['layout'] = (forceMobile && opt.layout === 'horizontal') ? 'vertical' : (opt.layout || 'vertical')

  const img = String(p.image || '').trim()
  const src = img ? resolveUrl(img) : ''
  const imageAlt = String((p as any).imageAlt || '').trim() || title

  const badgeKind = (p.badgeKind || 'none') as ProductBadgeKind
  const badgeTextRaw = String(p.badgeText || '').trim()
  const badgeNumberRaw = String(p.badgeNumber || '').trim()
  const badgeSize = (opt.badgeSize || 'md') as 'sm' | 'md' | 'lg'

  const badgeText = badgeTextRaw || (badgeKind === 'new'
    ? 'Новинки'
    : badgeKind === 'popular'
      ? 'Популярное'
      : badgeKind === 'sale'
        ? 'Скидка'
        : '')

  const currency = safeCurrency((p as any).currency)

  const variantsRaw = Array.isArray((p as any).variants) ? (p as any).variants : []
  const variantPrices = variantsRaw
    .map((v: any) => parsePriceNumber(v?.priceValue))
    .filter((n: any) => typeof n === 'number' && Number.isFinite(n)) as number[]
  const variantMinPrice = variantPrices.length ? Math.min(...variantPrices) : undefined

  const priceTextRaw = String(p.priceText || '').trim()
  const oldPriceTextRaw = String(p.oldPriceText || '').trim()

  const priceValue = parsePriceNumber((p as any).priceValue ?? (priceTextRaw || undefined))
  const oldPriceValue = parsePriceNumber((p as any).oldPriceValue ?? (oldPriceTextRaw || undefined))

  const discountPercentRaw = parsePriceNumber((p as any).discountPercent)
  const discountPercent = (typeof discountPercentRaw === 'number' && Number.isFinite(discountPercentRaw))
    ? Math.max(1, Math.min(99, Math.round(discountPercentRaw)))
    : computeDiscountPercent(priceValue ?? variantMinPrice, oldPriceValue)

  const badgeSuffix = badgeKind === 'sale'
    ? ` ${badgeNumberRaw || (discountPercent ? `-${discountPercent}%` : '')}`.trimEnd()
    : ''
  const badgeVisible = showBadge && badgeKind !== 'none' && !!badgeText

  const format = (p.format || 'other') as ProductFormat
  const formatIcon = p.formatIcon
  const formatIconVisible = showFormatIcon && !!formatIcon?.icon

  const priceText = priceTextRaw
    ? priceTextRaw
    : (typeof priceValue === 'number'
      ? formatMoney(priceValue, currency)
      : (typeof variantMinPrice === 'number'
        ? `от ${formatMoney(variantMinPrice, currency)}`
        : ''))

  const oldPriceText = oldPriceTextRaw
    ? oldPriceTextRaw
    : (typeof oldPriceValue === 'number' ? formatMoney(oldPriceValue, currency) : '')

  const primaryLabel = String(p.primaryLabel || '').trim() || 'Написать в Telegram'
  const secondaryLabel = String(p.secondaryLabel || '').trim() || 'Позвонить'

  const primary = normalizeLink(p.primaryLink)
  const secondary = normalizeLink(p.secondaryLink)

  const features = Array.isArray(p.features) ? p.features : []
  const featureItems = features
    .map((f) => String(f?.text || '').trim())
    .filter(Boolean)
    .slice(0, 6)

  const titleClamp = lineClampStyle(opt.titleLines || 2)
  const subtitleLines = typeof opt.subtitleLines === 'number' ? opt.subtitleLines : 2
  const subtitleVisible = subtitleLines > 0 && !!subtitle
  const subtitleClamp = lineClampStyle(subtitleLines)

  const equalHeight = !!opt.equalHeight

  const cardCls = [
    'nb-card nb-surface border shadow-nordic backdrop-blur',
    hoverClass(opt.hover || 'none'),
    equalHeight ? 'h-full' : '',
  ].filter(Boolean).join(' ')

  const bodyCls = equalHeight ? 'flex flex-col h-full' : ''

  const badgeEl = badgeVisible ? (
    <div className="mb-2">
      <span
        className={`inline-flex items-center rounded-full ${badgeClasses(badgeKind, badgeSize)}`}
        style={buildTextOverrideStyle(itemBadgeOverrides)}
        data-nb-override-key="itemBadge"
        onClick={selectOverrideElement('itemBadge')}
      >
        {badgeText}{badgeSuffix}
      </span>
    </div>
  ) : null

  const formatEl = (formatIconVisible || format !== 'other') ? (
    <div className={`inline-flex items-center gap-2 ${skin.toneMutedClass}`} style={skin.mutedStyle}>
      {formatIconVisible ? (
        <NbIcon
          icon={`${formatIcon?.style || 'fas'} ${formatIcon?.icon || 'fa-tag'}`}
          style={{ color: formatIcon?.color || 'currentColor' }}
        />
      ) : null}
      <span className="text-xs">{formatLabel(format)}</span>
    </div>
  ) : null

  const priceEl = showPrice && priceText ? (
    <div>
      <div
        className={`nb-strong ${skin.toneTitleClass}`}
        style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(itemMetaOverrides) }}
        data-nb-override-key="itemMeta"
        onClick={selectOverrideElement('itemMeta')}
      >
        {priceText}
      </div>
      {showOldPrice && oldPriceText ? (
        <div
          className={`nb-body text-sm line-through ${skin.toneMutedClass}`}
          style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(itemMetaOverrides) }}
          data-nb-override-key="itemMeta"
          onClick={selectOverrideElement('itemMeta')}
        >
          {oldPriceText}
        </div>
      ) : null}
    </div>
  ) : null

  const buttonsEl = (
    <div className={forceMobile ? 'mt-4 grid grid-cols-1 gap-2' : 'mt-4 flex flex-wrap gap-2'}>
      <a
        href={primary.href || '#'}
        target={primary.target}
        rel={primary.rel}
        style={buildButtonOverrideStyle(itemButtonOverrides)}
        data-nb-override-key="itemButton"
        onClick={(e) => {
          selectOverrideElement('itemButton')(e)
          stopNavInEditor(e, canInlineEdit)
        }}
        className="global-button nb-cta inline-flex items-center justify-center"
      >
        <EditableText
          as="span"
          enabled={canInlineEdit}
          value={primaryLabel}
          dataNbOverrideKey="itemButton"
          onClick={(e) => {
            selectOverrideElement('itemButton')(e)
            stopNavInEditor(e, canInlineEdit)
          }}
          onCommit={(nextValue) => onChange?.({ primaryLabel: nextValue })}
        />
      </a>

      {showSecondaryButton && secondary.href ? (
        <a
          href={secondary.href || '#'}
          target={secondary.target}
          rel={secondary.rel}
          style={buildButtonOverrideStyle(itemButtonOverrides)}
          data-nb-override-key="itemButton"
          onClick={(e) => {
            selectOverrideElement('itemButton')(e)
            stopNavInEditor(e, canInlineEdit)
          }}
          className="global-button global-button--secondary nb-cta inline-flex items-center justify-center"
        >
          <EditableText
            as="span"
            enabled={canInlineEdit}
            value={secondaryLabel}
            dataNbOverrideKey="itemButton"
            onClick={(e) => {
              selectOverrideElement('itemButton')(e)
              stopNavInEditor(e, canInlineEdit)
            }}
            onCommit={(nextValue) => onChange?.({ secondaryLabel: nextValue })}
          />
        </a>
      ) : null}
    </div>
  )

  const coverEl = showCover ? (
    <div className="nb-media bg-black/5">
      <div className={aspectClass(opt.coverRatio || '4:3')}>
        {src ? (
          <img
            src={src}
            alt={imageAlt}
            className="w-full h-full object-cover"
            loading="lazy"
            {...(exportImageHint?.imgRole ? { ['data-nb-img-role' as any]: exportImageHint.imgRole } : null)}
            {...(exportImageHint?.catalogGrid ? { ['data-nb-catalog-grid' as any]: exportImageHint.catalogGrid } : null)}
            {...(typeof exportImageHint?.cols === 'number' && Number.isFinite(exportImageHint.cols)
              ? { ['data-nb-cols' as any]: String(Math.max(1, Math.min(6, Math.round(exportImageHint.cols)))) }
              : null)}
          />
        ) : (
          <div className={`w-full h-full flex items-center justify-center ${skin.toneMutedClass}`} style={skin.mutedStyle}>
            Обложка
          </div>
        )}
      </div>
    </div>
  ) : null

  const schemaJsonLd = (() => {
    const productUrl = (() => {
      const href = String(primary.href || '').trim()
      if (!href || href.startsWith('#')) return ''
      try {
        return resolveUrl(href)
      } catch {
        return href
      }
    })()

    const priceNum = typeof priceValue === 'number'
      ? priceValue
      : (typeof variantMinPrice === 'number' ? variantMinPrice : undefined)
    const hasPrice = typeof priceNum === 'number' && Number.isFinite(priceNum)

    const cur = currency || 'RUB'
    const availability = availabilityToSchemaUrl((p as any).availability)

    const node: any = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: title,
      description: subtitle || undefined,
      url: productUrl || undefined,
      offers: {
        '@type': 'Offer',
        priceCurrency: cur,
        ...(hasPrice ? { price: priceNum } : null),
        availability: availability || undefined,
        url: productUrl || undefined,
      },
    }

    // Для ZIP/экспорта часто картинки становятся относительными путями — оставляем только абсолютные.
    if (/^https?:\/\//i.test(src)) node.image = [src]

    const json = safeJsonLdStringify(node)
    if (!json) return ''
    return json
  })()

  const titleEl = (
    <EditableText
      as="div"
      className={`nb-strong ${skin.toneTitleClass}`}
      style={{ ...(skin.titleStyle || {}), ...(titleClamp || {}), ...buildTextOverrideStyle(itemTitleOverrides) }}
      enabled={canInlineEdit && typeof onChange === 'function'}
      dataNbOverrideKey="itemTitle"
      value={title}
      onCommit={(nextValue) => onChange?.({ title: nextValue })}
      onClick={selectOverrideElement('itemTitle')}
    />
  )

  const subtitleEl = subtitleVisible ? (
    <EditableText
      as="div"
      className={`nb-body text-sm mt-1 ${skin.toneMutedClass}`}
      style={{ ...(skin.mutedStyle || {}), ...(subtitleClamp || {}), ...buildTextOverrideStyle(itemSubtitleOverrides) }}
      enabled={canInlineEdit && typeof onChange === 'function'}
      dataNbOverrideKey="itemSubtitle"
      value={subtitle}
      multiline
      onCommit={(nextValue) => onChange?.({ subtitle: nextValue })}
      onClick={selectOverrideElement('itemSubtitle')}
    />
  ) : null

  const featuresEl = (showFeatures && featureItems.length > 0) ? (
    <ul className={`mt-3 space-y-1 ${skin.toneMutedClass}`} style={skin.mutedStyle}>
      {featureItems.map((text, idx) => (
        <li key={idx} className="text-sm flex gap-2">
          <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-black/25" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  ) : null

  const contentEl = (
    <div className={bodyCls}>
      {badgeEl}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {titleEl}
          {subtitleEl}
        </div>
        {formatEl ? <div className="shrink-0">{formatEl}</div> : null}
      </div>

      {featuresEl}

      <div className={equalHeight ? 'mt-auto pt-4' : 'mt-4'}>
        <div className="flex items-end justify-between gap-3">
          {priceEl}
        </div>
        {buttonsEl}
      </div>
    </div>
  )

  if (layout === 'horizontal') {
    const dataPrice = typeof priceValue === 'number' ? priceValue : (typeof variantMinPrice === 'number' ? variantMinPrice : undefined)
    return (
      <article
        className={cardCls}
        style={rootStyle}
        data-product-card="1"
        data-format={format}
        data-badge={badgeKind}
        data-title={title}
        data-subtitle={subtitle}
        data-price={typeof dataPrice === 'number' ? String(dataPrice) : ''}
        data-price-text={priceText}
        data-old-price={typeof oldPriceValue === 'number' ? String(oldPriceValue) : ''}
        data-old-price-text={oldPriceText}
      >
        {schemaJsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schemaJsonLd }} /> : null}
        <div className={forceMobile ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-12 gap-4 items-start'}>
          <div className={forceMobile ? '' : 'col-span-5'}>{coverEl}</div>
          <div className={forceMobile ? '' : 'col-span-7'}>{contentEl}</div>
        </div>
      </article>
    )
  }

  // vertical + coverTop (for now same structure; visual tweaks can diverge later)
  const dataPrice = typeof priceValue === 'number' ? priceValue : (typeof variantMinPrice === 'number' ? variantMinPrice : undefined)
  return (
    <article
      className={cardCls}
      style={rootStyle}
      data-product-card="1"
      data-format={format}
      data-badge={badgeKind}
      data-title={title}
      data-subtitle={subtitle}
      data-price={typeof dataPrice === 'number' ? String(dataPrice) : ''}
      data-price-text={priceText}
      data-old-price={typeof oldPriceValue === 'number' ? String(oldPriceValue) : ''}
      data-old-price-text={oldPriceText}
    >
      {schemaJsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schemaJsonLd }} /> : null}
      {coverEl}
      <div className="mt-4">{contentEl}</div>
    </article>
  )
}

export default ProductCardUniversal01View
