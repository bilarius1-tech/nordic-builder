import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { useEditorStore } from '@store/editorStore'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'
import { bentoGridDefault } from './bentoGridDefault'
import NbIcon from '@components/UI/NbIcon'

type LinkValue = {
  kind: 'none' | 'external' | 'internal' | 'scroll' | 'phone' | 'email' | 'custom'
  href?: string
  target?: '_self' | '_blank'
}

type IconValue = {
  icon?: string
  style?: string
  color?: string
}

function normalizeLink(link: unknown): { href?: string; target?: '_self' | '_blank' } {
  if (!link) return {}
  if (typeof link === 'string') {
    const raw = link.trim()
    if (!raw) return {}
    const target: '_self' | '_blank' = raw.startsWith('http') ? '_blank' : '_self'
    return { href: raw, target }
  }
  const v = link as LinkValue
  if (!v.href || v.kind === 'none') return {}
  return { href: v.href, target: v.target }
}

function iconParts(v: unknown, fallbackColor: string): { className: string; color: string } {
  if (typeof v === 'string') {
    const iconRef = v.trim()
    const color = (fallbackColor || '#2C5F2D').trim()
    return {
      className: iconRef,
      color,
    }
  }
  const val = v as IconValue
  const icon = (val?.icon || '').trim()
  const style = (val?.style || 'fas').trim()
  const color = (val?.color || fallbackColor || '#2C5F2D').trim()
  return {
    className: icon ? (icon.includes(' ') || icon.includes(':') ? icon : `${style} ${icon}`) : '',
    color,
  }
}

function mediaAspectClass(ratio: unknown): string {
  const v = String(ratio || '4:3')
  switch (v) {
    case '1:1':
      return 'aspect-[1/1]'
    case '16:9':
      return 'aspect-[16/9]'
    case '3:4':
      return 'aspect-[3/4]'
    case '4:3':
    default:
      return 'aspect-[4/3]'
  }
}

function mergeCards(userCards: any[]): any[] {
  const base = Array.isArray(bentoGridDefault.cards) ? bentoGridDefault.cards : []
  const list = Array.isArray(userCards) ? userCards : []
  return base.slice(0, 4).map((fallback, idx) => ({ ...fallback, ...(list[idx] || {}) }))
}

function Tile({
  item,
  idx,
  cards,
  accent,
  resolveUrl,
  cardBase,
  canInlineEdit,
  onUpdate,
  itemMetaStyle,
  itemTitleStyle,
  itemTextStyle,
  itemButtonStyle,
  selectOverrideElement,
}: {
  item: any
  idx: number
  cards: any[]
  accent: string
  resolveUrl: (v?: string) => string
  cardBase: string
  canInlineEdit: boolean
  onUpdate: (patch: Record<string, any>) => void
  itemMetaStyle: React.CSSProperties
  itemTitleStyle: React.CSSProperties
  itemTextStyle: React.CSSProperties
  itemButtonStyle: React.CSSProperties
  selectOverrideElement: (key: string, opts?: { stopPropagation?: boolean }) => (event: any) => void
}) {
  const icon = iconParts(item?.icon, accent)
  const link = normalizeLink(item?.link)
  const placement: 'top' | 'bottom' | 'none' = ['top', 'bottom', 'none'].includes(String(item?.mediaPlacement))
    ? (String(item?.mediaPlacement) as any)
    : 'bottom'
  const aspect = mediaAspectClass(item?.mediaRatio)
  const showButton = item?.showButton !== false && !!link.href
  const btnText = String(item?.buttonText || 'Подробнее')

  const clickOpts = link.href ? ({ stopPropagation: false } as const) : undefined

  const media = item?.image && placement !== 'none'
    ? (
        <div
          className={`${aspect} bg-light-gray/60 nb-media`}
          data-nb-media-kind="image"
          data-nb-media-path={`cards.${idx}.image`}
        >
          <img
            src={resolveUrl(item.image) || ''}
            alt={String(item?.imageAlt || item?.title || '')}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).style.opacity = '0.35'
            }}
          />
        </div>
      )
    : null

  const content = (
    <div className={cardBase}>
      {placement === 'top' ? media : null}
      <div className="p-6">
        {(item?.badge || icon.className) && (
          <div className="flex items-center gap-3">
            {icon.className ? (
              <div
                className="w-11 h-11 rounded-xl bg-white/60 border border-light-gray flex items-center justify-center"
                style={{ boxShadow: '0 1px 0 rgba(0,0,0,0.02)' }}
                data-nb-media-kind="icon"
                data-nb-media-path={`cards.${idx}.icon`}
              >
                <NbIcon icon={icon.className} style={{ color: icon.color }} />
              </div>
            ) : null}
            {item?.badge ? (
              <div className="nb-chip inline-flex items-center rounded-full bg-light-gray/40 border border-light-gray text-slate">
                <EditableText
                  as="span"
                  enabled={canInlineEdit}
                  miniToolbar
                  dataNbOverrideKey="itemMeta"
                  value={String(item.badge)}
                  style={itemMetaStyle}
                  onCommit={(v) => {
                    const next = [...cards]
                    const prev = next[idx] || {}
                    next[idx] = { ...prev, badge: v }
                    onUpdate({ cards: next })
                  }}
                  onClick={selectOverrideElement('itemMeta', clickOpts)}
                />
              </div>
            ) : null}
          </div>
        )}

        {item?.title ? (
          <EditableText
            as="div"
            className="mt-3 nb-strong text-night"
            style={{ fontSize: '1.05rem', ...itemTitleStyle }}
            enabled={canInlineEdit}
            miniToolbar
            dataNbOverrideKey="itemTitle"
            value={String(item.title)}
            onCommit={(v) => {
              const next = [...cards]
              const prev = next[idx] || {}
              next[idx] = { ...prev, title: v }
              onUpdate({ cards: next })
            }}
            onClick={selectOverrideElement('itemTitle', clickOpts)}
          />
        ) : null}
        {item?.text ? (
          <EditableText
            as="div"
            className="mt-2 nb-body text-slate leading-relaxed"
            style={{ fontSize: '0.95rem', ...itemTextStyle }}
            enabled={canInlineEdit}
            miniToolbar
            multiline
            dataNbOverrideKey="itemText"
            value={String(item.text)}
            onCommit={(v) => {
              const next = [...cards]
              const prev = next[idx] || {}
              next[idx] = { ...prev, text: v }
              onUpdate({ cards: next })
            }}
            onClick={selectOverrideElement('itemText', clickOpts)}
          />
        ) : null}

        {showButton ? (
          <div className="mt-5">
            <span className="nb-cta global-button inline-flex items-center">
              <EditableText
                as="span"
                enabled={canInlineEdit}
                miniToolbar
                dataNbOverrideKey="itemButton"
                value={btnText}
                style={itemButtonStyle}
                onCommit={(v) => {
                  const next = [...cards]
                  const prev = next[idx] || {}
                  next[idx] = { ...prev, buttonText: v }
                  onUpdate({ cards: next })
                }}
                onClick={selectOverrideElement('itemButton', clickOpts)}
              />
            </span>
          </div>
        ) : null}
      </div>
      {placement === 'bottom' ? media : null}
    </div>
  )

  if (!link.href) return content
  return (
    <a
      href={link.href}
      target={link.target}
      rel={link.target === '_blank' ? 'noopener noreferrer' : undefined}
      className="block"
      onClick={(e) => stopNavInEditor(e, canInlineEdit)}
    >
      {content}
    </a>
  )
}

export function BentoGridEditorBase(props: BlockRenderProps & { forcedVariant?: string }) {
  const d: any = (props as any)?.data || {}
  const resolveUrl = useAssetUrlResolver()
  const canInlineEdit = !!(props as any)?.isSelected && typeof (props as any)?.onUpdate === 'function'

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string, opts?: { stopPropagation?: boolean }) => (event: any) => {
    const blockId = (props as any)?.blockId
    if (!blockId) return
    if (opts?.stopPropagation !== false) event?.stopPropagation?.()
    setOverrideElement(blockId, key)
  }

  const elements = getElementOverridesMapByView(d?.overrides, (props as any)?.viewMode)
  const kickerOverrides = elements.kicker || {}
  const titleOverrides = elements.title || {}
  const subtitleOverrides = elements.subtitle || {}
  const itemMetaOverrides = elements.itemMeta || {}
  const itemTitleOverrides = elements.itemTitle || {}
  const itemTextOverrides = elements.itemText || {}
  const itemButtonOverrides = elements.itemButton || {}
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof (props as any)?.onUpdate === 'function') (props as any).onUpdate(patch)
  }

  const forceMobile = (props as any)?.viewMode === 'mobile'

  const layout = (props as any)?.layout || {}
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 24
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 24
  const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

  const skin = useBlockSkinAuto(d)
  const accent = String(d?.accentColor || bentoGridDefault.accentColor || '#2C5F2D')

  const TitleTag = resolveSeoHeadingTag(d?.titleTag, 'h2') as keyof JSX.IntrinsicElements
  const variant = String((props as any)?.forcedVariant || d?.layoutStyle || '01')

  const cards = mergeCards(d?.cards)
  const isGlass = String(d?.cardStyle || 'solid') === 'glass'
  const cardBase = isGlass
    ? 'nb-card border shadow-nordic backdrop-blur overflow-hidden'
    : 'nb-card border shadow-nordic overflow-hidden'

  const headerKicker = String(d?.kicker || bentoGridDefault.kicker || '').trim()
  const headerTitle = String(d?.title || bentoGridDefault.title || '').trim()
  const headerSubtitle = String(d?.subtitle || bentoGridDefault.subtitle || '').trim()

  const editableCards = cards

  const itemMetaStyle = buildTextOverrideStyle(itemMetaOverrides)
  const itemTitleStyle = buildTextOverrideStyle(itemTitleOverrides)
  const itemTextStyle = buildTextOverrideStyle(itemTextOverrides)
  const itemButtonStyle = buildTextOverrideStyle(itemButtonOverrides)

  const tiles = {
    A: (
      <Tile
        item={editableCards[0]}
        idx={0}
        cards={editableCards}
        accent={accent}
        resolveUrl={resolveUrl}
        cardBase={cardBase}
        canInlineEdit={canInlineEdit}
        onUpdate={onUpdate}
        itemMetaStyle={itemMetaStyle}
        itemTitleStyle={itemTitleStyle}
        itemTextStyle={itemTextStyle}
        itemButtonStyle={itemButtonStyle}
        selectOverrideElement={selectOverrideElement}
      />
    ),
    B: (
      <Tile
        item={editableCards[1]}
        idx={1}
        cards={editableCards}
        accent={accent}
        resolveUrl={resolveUrl}
        cardBase={cardBase}
        canInlineEdit={canInlineEdit}
        onUpdate={onUpdate}
        itemMetaStyle={itemMetaStyle}
        itemTitleStyle={itemTitleStyle}
        itemTextStyle={itemTextStyle}
        itemButtonStyle={itemButtonStyle}
        selectOverrideElement={selectOverrideElement}
      />
    ),
    C: (
      <Tile
        item={editableCards[2]}
        idx={2}
        cards={editableCards}
        accent={accent}
        resolveUrl={resolveUrl}
        cardBase={cardBase}
        canInlineEdit={canInlineEdit}
        onUpdate={onUpdate}
        itemMetaStyle={itemMetaStyle}
        itemTitleStyle={itemTitleStyle}
        itemTextStyle={itemTextStyle}
        itemButtonStyle={itemButtonStyle}
        selectOverrideElement={selectOverrideElement}
      />
    ),
    D: (
      <Tile
        item={editableCards[3]}
        idx={3}
        cards={editableCards}
        accent={accent}
        resolveUrl={resolveUrl}
        cardBase={cardBase}
        canInlineEdit={canInlineEdit}
        onUpdate={onUpdate}
        itemMetaStyle={itemMetaStyle}
        itemTitleStyle={itemTitleStyle}
        itemTextStyle={itemTextStyle}
        itemButtonStyle={itemButtonStyle}
        selectOverrideElement={selectOverrideElement}
      />
    ),
  }

  const Grid = () => {
    if (forceMobile) {
      return <div className="mt-10 grid grid-cols-1 gap-4">{tiles.A}{tiles.B}{tiles.C}{tiles.D}</div>
    }

    switch (variant) {
      case '02':
        return (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5">{tiles.A}</div>
            <div className="lg:col-span-4">{tiles.B}</div>
            <div className="lg:col-span-3 flex flex-col gap-5">{tiles.C}{tiles.D}</div>
          </div>
        )
      case '03':
        return (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 flex flex-col gap-5">{tiles.A}{tiles.C}</div>
            <div className="lg:col-span-5 flex flex-col gap-5">{tiles.B}{tiles.D}</div>
          </div>
        )
      case '04':
        return (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-4 flex flex-col gap-5">{tiles.C}{tiles.D}</div>
            <div className="lg:col-span-8 flex flex-col gap-5">{tiles.A}{tiles.B}</div>
          </div>
        )
      case '05':
        return (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7">{tiles.A}</div>
            <div className="lg:col-span-5">{tiles.B}</div>
            <div className="lg:col-span-5">{tiles.C}</div>
            <div className="lg:col-span-7">{tiles.D}</div>
          </div>
        )
      case '06':
        return (
          <div className="mt-10 grid grid-cols-1 gap-5">
            <div>{tiles.A}</div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">{tiles.B}{tiles.C}{tiles.D}</div>
          </div>
        )
      case '01':
      default:
        return (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            <div className="flex flex-col gap-5">{tiles.A}</div>
            <div className="flex flex-col gap-5">{tiles.B}{tiles.C}</div>
            <div className="flex flex-col gap-5">{tiles.D}</div>
          </div>
        )
    }
  }

  return (
    <section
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
        <div className="max-w-3xl">
          {headerKicker || canInlineEdit ? (
            <EditableText
              as="div"
              className="text-xs tracking-[0.22em] uppercase"
              style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(kickerOverrides) }}
              enabled={canInlineEdit}
              miniToolbar
              dataNbOverrideKey="kicker"
              value={headerKicker}
              onCommit={(v) => onUpdate({ kicker: v })}
              onClick={selectOverrideElement('kicker')}
            />
          ) : null}
          <EditableText
            as={TitleTag as any}
            className={`nb-h1 mt-3 ${skin.toneTitleClass}`}
            style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(titleOverrides), ['--nb-font-size' as any]: 'clamp(1.9rem, 2.8vw, 2.7rem)', lineHeight: 1.12, letterSpacing: '-0.02em' }}
            enabled={canInlineEdit}
            miniToolbar
            dataNbOverrideKey="title"
            value={headerTitle}
            onCommit={(v) => onUpdate({ title: v })}
            multiline
            onClick={selectOverrideElement('title')}
          />
          {headerSubtitle || canInlineEdit ? (
            <EditableText
              as="p"
              className={`nb-h2 mt-4 ${skin.toneMutedClass}`}
              style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(subtitleOverrides), ['--nb-font-size' as any]: 'clamp(1rem, 1.2vw, 1.125rem)', lineHeight: 1.7, maxWidth: '62ch' }}
              enabled={canInlineEdit}
              miniToolbar
              dataNbOverrideKey="subtitle"
              value={headerSubtitle}
              onCommit={(v) => onUpdate({ subtitle: v })}
              multiline
              onClick={selectOverrideElement('subtitle')}
            />
          ) : null}
          <div className="mt-6 h-[3px] w-16 rounded-full" style={{ backgroundColor: accent, opacity: 0.9 }} />
        </div>

        <Grid />
      </div>
    </section>
  )
}
