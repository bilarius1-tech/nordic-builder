import { useEffect, useMemo, useRef, useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { ensureRichTextHtml } from '@/utils/richText'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { resolveImageAlt } from '@/utils/resolveImageAlt'
import { getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import NbIcon from '@components/UI/NbIcon'
import { useEditorStore } from '@store/editorStore'
import { normalizeLink } from '@/utils/linkContract'

function translitRuToLat(input: string): string {
  const map: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y',
    к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
    х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  }

  return input
    .split('')
    .map((ch) => {
      const lower = ch.toLowerCase()
      const out = map[lower]
      if (typeof out === 'string') return ch === lower ? out : out
      return ch
    })
    .join('')
}

function slugifyHeading(input: string): string {
  const base = translitRuToLat(String(input || '').trim())
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')

  return base
}

type TocItem = { id: string; label: string }

export function PageArticleToc01Editor(props: any) {
  const { data, layout, viewMode } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const globalDesign = props?.project?.globalDesign

  const hasWindow = typeof window !== 'undefined'
  const hasDocument = typeof document !== 'undefined'
  const resolveUrl = useAssetUrlResolver()
  const skin = useBlockSkinAuto(d)

  const cardSurface = computeCardSurfaceStyle(d)

  const elements = getElementOverridesMapByView(d?.overrides, viewMode)

  const forceMobile = viewMode === 'mobile'

  const contentWidth = typeof l.contentWidth === 'number'
    ? `${l.contentWidth}${l.contentWidthUnit || 'px'}`
    : '1140px'

  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 80
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 80
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const toneTitleClass = skin.toneTitleClass
  const toneMutedClass = skin.toneMutedClass

  const titleStyle = skin.titleStyle
  const mutedStyle = skin.mutedStyle

  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })

  const maxWidth = (() => {
    switch (String(d.maxWidth || 'wide')) {
      case 'narrow':
        return '760px'
      case 'normal':
        return '920px'
      case 'wide':
      default:
        return '1140px'
    }
  })()

  const canInlineEdit = !!props?.isSelected && typeof props?.onUpdate === 'function'
  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const selectOverrideElement = (key: string) => (event: any) => {
    if (!props.blockId) return
    if (canInlineEdit && event?.target?.closest?.('a')) stopNavInEditor(event as any, true)
    event?.stopPropagation?.()
    setOverrideElement(props.blockId, key)
  }

  const rubrics: any[] = Array.isArray(d.rubrics) ? d.rubrics : []
  const showRubricsNav = d.showRubricsNav !== false
  const showMeta = d.showMeta !== false

  const columnsDesktop = parseInt(String(d.columnsDesktop ?? '2'), 10)
  const columnsMobile = parseInt(String(d.columnsMobile ?? '1'), 10)
  const desktopColumnCount = Math.min(3, Math.max(1, Number.isFinite(columnsDesktop) ? columnsDesktop : 2))
  const mobileColumnCount = Math.min(2, Math.max(1, Number.isFinite(columnsMobile) ? columnsMobile : 1))
  const dropCapEnabled = d.dropCap !== false

  const coverImageSrc = d.coverImage ? resolveUrl(d.coverImage) : ''
  const coverCaption = String(d.coverCaption || '').trim()
  const coverRounded = d.coverRounded !== false
  const coverShadow = d.coverShadow !== false

  const rawSections = Array.isArray(d.sections) ? d.sections : []

  const toc = useMemo(() => {
    const used = new Set<string>()
    const items: TocItem[] = []

    rawSections.forEach((s: any, idx: number) => {
      const label = String(s?.title || '').trim()
      if (!label) return

      const base = slugifyHeading(label) || `section-${idx + 1}`
      let id = base
      let n = 2
      while (used.has(id)) {
        id = `${base}-${n}`
        n += 1
      }
      used.add(id)
      items.push({ id, label })
    })

    return items
  }, [rawSections])

  const showToc = d.showToc !== false && toc.length > 0
  const tocTitle = String(d.tocTitle || 'Содержание')

  const tocRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)
  const [activeId, setActiveId] = useState<string>(() => toc[0]?.id || '')

  useEffect(() => {
    if (!toc.length) {
      setActiveId('')
      return
    }
    if (!activeId || !toc.some((t) => t.id === activeId)) {
      setActiveId(toc[0].id)
    }
  }, [toc, activeId])

  useEffect(() => {
    if (!hasWindow) return
    if (!showToc) return

    const root = contentRef.current
    if (!root) return

    const headings = toc
      .map((t) => root.querySelector<HTMLElement>(`#${CSS.escape(t.id)}`))
      .filter(Boolean) as HTMLElement[]

    if (!headings.length) return

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (a.boundingClientRect.top || 0) - (b.boundingClientRect.top || 0))

        const first = visible[0]
        const id = first?.target?.id
        if (id) setActiveId(id)
      },
      {
        root: null,
        // Mark section active when heading enters the top area.
        rootMargin: '-10% 0px -75% 0px',
        threshold: [0, 1],
      },
    )

    headings.forEach((h) => io.observe(h))

    return () => io.disconnect()
  }, [showToc, toc])

  useEffect(() => {
    if (!activeId) return
    const el = tocRef.current?.querySelector<HTMLElement>(`[data-toc-id="${activeId}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [activeId])

  const scrollTo = (id: string) => {
    if (!hasWindow || !hasDocument) return
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActiveId(id)
  }

  return (
    <section
      className={`nb-page-article-toc-01${forceMobile ? ' nb-force-mobile' : ''}`}
      data-nb-card-bg={cardSurface.dataNbCardBg}
      style={{
        background: skin.background,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        minHeight,
        ...(cardSurface.cssVars || {}),
      }}
    >
      <style>
        {`
@media (max-width: 640px){
  .nb-page-article-toc-01 .nb-columns{column-count:${mobileColumnCount} !important;column-gap:2rem !important;}
}

.nb-page-article-toc-01.nb-force-mobile .nb-columns{column-count:${mobileColumnCount} !important;column-gap:2rem !important;}
        `.trim()}
      </style>
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <article className="mx-auto" style={{ maxWidth }}>
          {showRubricsNav && rubrics.length > 0 ? (
            <div className={forceMobile ? 'flex gap-3 overflow-x-auto pb-2 -mx-1 px-1' : 'flex gap-6'}>
              {rubrics.map((r, idx) => {
                const label = String(r?.label || '').trim() || `Рубрика ${idx + 1}`
                const link = normalizeLink(r?.href)
                const href = link.href || '#'
                return (
                  <a
                    key={idx}
                    href={href}
                    target={link.target}
                    rel={link.rel}
                    className={[
                      'text-xs tracking-[0.22em] uppercase whitespace-nowrap',
                      skin.tone === 'light' ? 'text-white/80' : 'text-slate',
                    ].join(' ')}
                    style={resolveRoleElementStyle(globalDesign, elements, 'rubricChip', 'text', 'caption')}
                    data-nb-override-key="rubricChip"
                    onClick={(e) => {
                      selectOverrideElement('rubricChip')(e)
                      stopNavInEditor(e as any, canInlineEdit)
                    }}
                  >
                    {label}
                  </a>
                )
              })}
            </div>
          ) : null}

          {d.kicker ? (
            <EditableText
              miniToolbar
              dataNbOverrideKey="kicker"
              as="div"
              className={`${toneMutedClass} ${showRubricsNav && rubrics.length > 0 ? 'mt-6' : ''} ${getStyleSlotRoleClassName('caption')} text-xs tracking-[0.22em] uppercase`}
              style={{
                ...(mutedStyle || {}),
                ...resolveRoleElementStyle(globalDesign, elements, 'kicker', 'text', 'caption'),
              }}
              enabled={canInlineEdit}
              value={String(d.kicker || '')}
              onCommit={(nextValue) => onUpdate({ kicker: nextValue })}
              onClick={selectOverrideElement('kicker')}
            />
          ) : null}

          <EditableText
            miniToolbar
            as="h2"
            className={`${toneTitleClass} ${getStyleSlotRoleClassName('heading')} mt-4 leading-[1.02]`}
            style={{
              ...(titleStyle || {}),
              ...resolveRoleElementStyle(
                globalDesign,
                elements,
                'title',
                'text',
                'heading',
                titleSize ? ({ ['--nb-font-size' as any]: titleSize } as any) : undefined,
              ),
            }}
            enabled={canInlineEdit}
            multiline
            value={String(d.title || '')}
            dataNbOverrideKey="title"
            onCommit={(nextValue) => onUpdate({ title: nextValue })}
            onClick={selectOverrideElement('title')}
          />

          {d.lead ? (
            <EditableText
              miniToolbar
              as="div"
              className={`${toneMutedClass} ${getStyleSlotRoleClassName('subheading')} mt-5 leading-relaxed max-w-3xl`}
              style={{
                ...(mutedStyle || {}),
                ...resolveRoleElementStyle(
                  globalDesign,
                  elements,
                  'lead',
                  'text',
                  'subheading',
                  subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as any) : undefined,
                ),
              }}
              enabled={canInlineEdit}
              multiline
              value={String(d.lead || '')}
              dataNbOverrideKey="lead"
              onCommit={(nextValue) => onUpdate({ lead: nextValue })}
              onClick={selectOverrideElement('lead')}
            />
          ) : null}

          {showMeta ? (
            <div className={forceMobile ? 'mt-6 flex flex-col gap-1' : 'mt-6 flex items-center justify-between gap-4'}>
              <EditableText
                miniToolbar
                as="div"
                className={`${toneMutedClass} ${getStyleSlotRoleClassName('caption')} text-xs`}
                style={{
                  ...(mutedStyle || {}),
                  ...resolveRoleElementStyle(globalDesign, elements, 'metaLeft', 'text', 'caption'),
                }}
                enabled={canInlineEdit}
                value={String(d.metaLeft || '')}
                dataNbOverrideKey="metaLeft"
                onCommit={(nextValue) => onUpdate({ metaLeft: nextValue })}
                onClick={selectOverrideElement('metaLeft')}
              />
              <EditableText
                miniToolbar
                as="div"
                className={`${toneMutedClass} ${getStyleSlotRoleClassName('caption')} text-xs`}
                style={{
                  ...(mutedStyle || {}),
                  ...resolveRoleElementStyle(globalDesign, elements, 'metaRight', 'text', 'caption'),
                }}
                enabled={canInlineEdit}
                value={String(d.metaRight || '')}
                dataNbOverrideKey="metaRight"
                onCommit={(nextValue) => onUpdate({ metaRight: nextValue })}
                onClick={selectOverrideElement('metaRight')}
              />
            </div>
          ) : null}

          {d.showAuthor !== false && d.author?.name ? (
            <div className="mt-8 flex items-center gap-3">
              {d.author?.avatar ? (
                <img
                  src={resolveUrl(d.author.avatar)}
                  alt={String(d.author?.name || '')}
                  className="w-8 h-8 object-cover"
                  style={{ borderRadius: 9999 }}
                  loading="lazy"
                  data-nb-media-kind="image"
                  data-nb-media-path="author.avatar"
                />
              ) : (
                <div className="w-8 h-8 bg-light-gray" style={{ borderRadius: 9999 }} />
              )}
              <EditableText
                miniToolbar
                as="div"
                className={`${toneMutedClass} ${getStyleSlotRoleClassName('caption')} text-sm`}
                style={{
                  ...(mutedStyle || {}),
                  ...resolveRoleElementStyle(globalDesign, elements, 'authorName', 'text', 'caption'),
                }}
                enabled={canInlineEdit}
                value={String(d.author?.name || '')}
                dataNbOverrideKey="authorName"
                onCommit={(nextValue) => onUpdate({ author: { ...(d.author || {}), name: nextValue } })}
                onClick={selectOverrideElement('authorName')}
              />
            </div>
          ) : null}

          <div className="mt-10">
            <div
              className={[
                'bg-light-gray overflow-hidden',
                coverRounded ? 'nb-media' : '',
                coverShadow ? 'shadow-nordic' : '',
              ].filter(Boolean).join(' ')}
            >
              {coverImageSrc ? (
                <img
                  src={coverImageSrc}
                  alt={String(d.title || '')}
                  className="w-full aspect-[16/9] object-cover"
                  loading="lazy"
                  data-nb-media-kind="image"
                  data-nb-media-path="coverImage"
                />
              ) : (
                <div className="aspect-[16/9] w-full flex items-center justify-center text-slate/60">
                  <NbIcon icon="image" size={32} />
                </div>
              )}
            </div>
            {coverCaption ? (
              <EditableText
                miniToolbar
                as="div"
                className={`${toneMutedClass} ${getStyleSlotRoleClassName('caption')} text-xs mt-3`}
                style={{
                  ...(mutedStyle || {}),
                  ...resolveRoleElementStyle(globalDesign, elements, 'coverCaption', 'text', 'caption'),
                }}
                enabled={canInlineEdit}
                value={coverCaption}
                dataNbOverrideKey="coverCaption"
                onCommit={(nextValue) => onUpdate({ coverCaption: nextValue })}
                onClick={selectOverrideElement('coverCaption')}
              />
            ) : null}
          </div>

          <div className={forceMobile ? 'mt-10' : 'mt-12 grid grid-cols-12 gap-10'}>
            <div className={forceMobile ? '' : 'col-span-8'} ref={contentRef}>
              {rawSections.map((s: any, idx: number) => {
                const label = String(s?.title || '').trim()
                const tocItem = toc.find((_, i) => i === idx) || toc.find((t) => t.label === label)
                const id = tocItem?.id || `section-${idx + 1}`

                const bodyHtml = ensureRichTextHtml(String(s?.body || ''))
                const imageSrc = s?.image ? resolveUrl(s.image) : ''

                return (
                  <section key={idx} className={idx === 0 ? '' : 'mt-12'}>
                    {label ? (
                      <h2
                        id={id}
                        className={`${toneTitleClass} nb-h1 leading-tight`}
                        style={{ ...titleStyle, ['--nb-font-size' as any]: (forceMobile ? '24px' : '32px') }}
                      >
                        {label}
                      </h2>
                    ) : null}

                    <div
                      className="mt-4 nb-columns"
                      style={{
                        columnCount: desktopColumnCount,
                        columnGap: '2.75rem',
                      }}
                    >
                      <div
                        className={[
                          toneMutedClass,
                          'nb-body leading-relaxed',
                          (dropCapEnabled && idx === 0)
                            ? (skin.tone === 'light'
                              ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-black first-letter:text-white'
                              : 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-black first-letter:text-night')
                            : '',
                        ].filter(Boolean).join(' ')}
                        style={{
                          ...(mutedStyle || {}),
                          fontSize: forceMobile ? '15px' : '16px',
                          ...resolveRoleElementStyle(globalDesign, elements, 'body', 'text', 'body'),
                        }}
                        data-nb-override-key="body"
                        onClick={selectOverrideElement('body')}
                        dangerouslySetInnerHTML={{ __html: bodyHtml }}
                      />
                    </div>

                    {idx === 0 && d.showPullQuote !== false && d.pullQuote ? (
                      <div className="mt-8 nb-surface border p-6 shadow-nordic">
                        <EditableText
                          miniToolbar
                          as="div"
                          className={`${toneTitleClass} ${getStyleSlotRoleClassName('subheading')} text-lg leading-relaxed`}
                          style={{
                            ...(titleStyle || {}),
                            ...resolveRoleElementStyle(globalDesign, elements, 'pullQuote', 'text', 'subheading'),
                          }}
                          enabled={canInlineEdit}
                          multiline
                          value={String(d.pullQuote || '')}
                          dataNbOverrideKey="pullQuote"
                          onCommit={(nextValue) => onUpdate({ pullQuote: nextValue })}
                          onClick={selectOverrideElement('pullQuote')}
                        />
                        {d.pullQuoteAuthor ? (
                          <EditableText
                            miniToolbar
                            as="div"
                            className={`${toneMutedClass} ${getStyleSlotRoleClassName('caption')} text-xs mt-3`}
                            style={{
                              ...(mutedStyle || {}),
                              ...resolveRoleElementStyle(globalDesign, elements, 'pullQuoteAuthor', 'text', 'caption'),
                            }}
                            enabled={canInlineEdit}
                            value={String(d.pullQuoteAuthor || '')}
                            dataNbOverrideKey="pullQuoteAuthor"
                            onCommit={(nextValue) => onUpdate({ pullQuoteAuthor: nextValue })}
                            onClick={selectOverrideElement('pullQuoteAuthor')}
                          />
                        ) : null}
                      </div>
                    ) : null}

                    {imageSrc ? (
                      <div className="mt-8">
                        <div className={['bg-light-gray overflow-hidden', coverRounded ? 'nb-media' : '', coverShadow ? 'shadow-nordic' : ''].filter(Boolean).join(' ')}>
                          <img
                            src={imageSrc}
                            alt={resolveImageAlt(s, 'image')}
                            className="w-full aspect-[16/10] object-cover"
                            loading="lazy"
                            data-nb-media-kind="image"
                            data-nb-media-path={`sections.${idx}.image`}
                          />
                        </div>
                        {s?.imageCaption ? (
                          <div className={`${toneMutedClass} text-xs mt-3`} style={mutedStyle}>
                            {String(s.imageCaption)}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </section>
                )
              })}

              {d.showAuthor !== false && d.author ? (
                <div className="mt-12 nb-surface border p-6 shadow-nordic">
                  <div className="flex gap-4 items-start">
                    {d.author?.avatar ? (
                      <img
                        src={resolveUrl(d.author.avatar)}
                        alt={String(d.author?.name || '')}
                        className="w-14 h-14 object-cover"
                        style={{ borderRadius: 9999 }}
                        loading="lazy"
                        data-nb-media-kind="image"
                        data-nb-media-path="author.avatar"
                      />
                    ) : (
                      <div className="w-14 h-14 bg-light-gray" style={{ borderRadius: 9999 }} />
                    )}
                    <div className="min-w-0">
                      <EditableText
                        miniToolbar
                        as="div"
                        className={`${toneTitleClass} nb-strong`}
                        style={{
                          ...(titleStyle || {}),
                          ...resolveRoleElementStyle(globalDesign, elements, 'authorName', 'text', 'subheading'),
                        }}
                        enabled={canInlineEdit}
                        value={String(d.author?.name || '')}
                        dataNbOverrideKey="authorName"
                        onCommit={(nextValue) => onUpdate({ author: { ...(d.author || {}), name: nextValue } })}
                        onClick={selectOverrideElement('authorName')}
                      />
                      {d.author?.role ? (
                        <EditableText
                          miniToolbar
                          as="div"
                          className={`${toneMutedClass} text-xs mt-1`}
                          style={{
                            ...(mutedStyle || {}),
                            ...resolveRoleElementStyle(globalDesign, elements, 'authorRole', 'text', 'caption'),
                          }}
                          enabled={canInlineEdit}
                          value={String(d.author?.role || '')}
                          dataNbOverrideKey="authorRole"
                          onCommit={(nextValue) => onUpdate({ author: { ...(d.author || {}), role: nextValue } })}
                          onClick={selectOverrideElement('authorRole')}
                        />
                      ) : null}
                      {d.author?.bio ? (
                        <EditableText
                          miniToolbar
                          as="div"
                          className={`${toneMutedClass} nb-body mt-3 leading-relaxed`}
                          style={{
                            ...(mutedStyle || {}),
                            ...resolveRoleElementStyle(globalDesign, elements, 'authorBio', 'text', 'body'),
                          }}
                          enabled={canInlineEdit}
                          multiline
                          value={String(d.author?.bio || '')}
                          dataNbOverrideKey="authorBio"
                          onCommit={(nextValue) => onUpdate({ author: { ...(d.author || {}), bio: nextValue } })}
                          onClick={selectOverrideElement('authorBio')}
                        />
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {showToc ? (
              <aside className={forceMobile ? 'mt-10' : 'col-span-4'}>
                <div
                  className={[
                    'nb-surface border shadow-nordic',
                    forceMobile ? '' : 'sticky top-6',
                  ].join(' ')}
                >
                  <div className="px-5 py-4">
                    <div
                      className="text-[10px] tracking-[0.22em] uppercase text-slate"
                      style={resolveRoleElementStyle(globalDesign, elements, 'menuTitle', 'text', 'caption')}
                      data-nb-override-key="menuTitle"
                      onClick={selectOverrideElement('menuTitle')}
                    >
                      {tocTitle}
                    </div>
                  </div>
                  <div
                    ref={tocRef}
                    className="px-2 pb-4 overflow-auto"
                    style={{ maxHeight: forceMobile ? '320px' : 'calc(100vh - 180px)' }}
                  >
                    {toc.map((t) => {
                      const isActive = t.id === activeId
                      return (
                        <button
                          key={t.id}
                          type="button"
                          data-toc-id={t.id}
                          onClick={(e) => {
                            selectOverrideElement('menuLink')(e)
                            scrollTo(t.id)
                          }}
                          className={[
                            'w-full text-left px-3 py-2 text-[13px] transition',
                            isActive ? 'bg-snow text-night' : 'text-slate hover:bg-snow/70',
                          ].join(' ')}
                          style={{
                            borderRadius: 'var(--surface-radius, 12px)',
                            ...resolveRoleElementStyle(globalDesign, elements, 'menuLink', 'text', 'body'),
                          }}
                          data-nb-override-key="menuLink"
                        >
                          {t.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </aside>
            ) : null}
          </div>
        </article>
      </div>
    </section>
  )
}
