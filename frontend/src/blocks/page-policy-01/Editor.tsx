import { useEffect, useMemo, useRef, useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { ensureRichTextHtml } from '@/utils/richText'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import { useEditorStore } from '@store/editorStore'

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
      if (typeof out === 'string') return out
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

function firstTextChar(html: string): string {
  const plain = String(html || '').replace(/<[^>]+>/g, '').trim()
  return plain ? plain[0] : ''
}

export function PagePolicy01Editor(props: any) {
  const { data, layout, viewMode } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const globalDesign = props?.project?.globalDesign

  const editorMode = typeof (props as any)?.onUpdate === 'function'

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    if (!props?.blockId) return
    if (editorMode && event?.target?.closest?.('a')) stopNavInEditor(event, true)
    event?.stopPropagation?.()
    setOverrideElement(props.blockId, key)
  }

  const elements = getElementOverridesMapByView(d?.overrides, viewMode)

  const skin = useBlockSkinAuto(d)

  const isStaticExport = typeof window !== 'undefined' && (window as any).__NB_STATIC_EXPORT__ === true

  const forceMobile = viewMode === 'mobile'

  const contentWidth = typeof l.contentWidth === 'number'
    ? `${l.contentWidth}${l.contentWidthUnit || 'px'}`
    : '1140px'

  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 72
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 72
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const toneTitleClass = skin.toneTitleClass
  const toneMutedClass = skin.toneMutedClass

  const titleStyle = skin.titleStyle
  const mutedStyle = skin.mutedStyle

  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })

  const accent = String(d.accentColor || '').trim() || 'var(--color-accent)'

  const maxWidth = (() => {
    switch (String(d.maxWidth || 'narrow')) {
      case 'narrow':
        return '760px'
      case 'normal':
        return '920px'
      case 'wide':
      default:
        return '1140px'
    }
  })()

  const layoutVariant = String(d.layoutVariant || 'hero')

  const canInlineEdit = !!props?.isSelected && editorMode
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof props?.onUpdate === 'function') props.onUpdate({ ...d, ...patch })
  }

  const showVersionToggle = d.showVersionToggle !== false
  const legalLabel = String(d.versionLegalLabel || 'Юридическая версия')
  const simpleLabel = String(d.versionSimpleLabel || 'Простая версия')
  const defaultVersion = String(d.defaultVersion || 'legal') === 'simple' ? 'simple' : 'legal'

  const [activeVersion, setActiveVersion] = useState<'legal' | 'simple'>(defaultVersion as any)

  useEffect(() => {
    const next = String(d.defaultVersion || 'legal') === 'simple' ? 'simple' : 'legal'
    setActiveVersion(next)
  }, [d.defaultVersion])

  const updatedAt = String(d.updatedAt || '').trim()
  const title = String(d.title || '').trim() || (String(d.documentKind || '') === 'terms'
    ? 'Условия использования'
    : String(d.documentKind || '') === 'cookies'
      ? 'Политика cookies'
      : 'Политика конфиденциальности')
  const subtitle = String(d.subtitle || '').trim()

  const legalIntroHtml = ensureRichTextHtml(String(d.introLegal || ''))
  const simpleIntroHtml = ensureRichTextHtml(String(d.introSimple || ''))

  const sectionsLegal: any[] = Array.isArray(d.sectionsLegal) ? d.sectionsLegal : []
  const sectionsSimple: any[] = Array.isArray(d.sectionsSimple) ? d.sectionsSimple : []

  const buildToc = (sections: any[], idPrefix: string): TocItem[] => {
    const used = new Set<string>()
    const items: TocItem[] = []

    sections.forEach((s: any, idx: number) => {
      const label = String(s?.title || '').trim()
      if (!label) return

      const requestedId = String(s?.id || '').trim()
      const baseRaw = requestedId
        ? (slugifyHeading(requestedId) || requestedId)
        : (slugifyHeading(label) || `section-${idx + 1}`)

      const base = idPrefix ? `${idPrefix}-${baseRaw}` : baseRaw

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
  }

  const tocLegal = useMemo(() => buildToc(sectionsLegal, isStaticExport ? 'legal' : ''), [sectionsLegal, isStaticExport])
  const tocSimple = useMemo(() => buildToc(sectionsSimple, isStaticExport ? 'simple' : ''), [sectionsSimple, isStaticExport])

  const activeIntroHtml = activeVersion === 'legal' ? legalIntroHtml : simpleIntroHtml
  const activeSections = activeVersion === 'legal' ? sectionsLegal : sectionsSimple
  const activeToc = activeVersion === 'legal' ? tocLegal : tocSimple

  const showToc = d.showToc !== false && (isStaticExport ? (tocLegal.length > 0 || tocSimple.length > 0) : activeToc.length > 0)
  const tocTitle = String(d.tocTitle || 'Содержание')
  const tocSticky = d.tocSticky !== false
  const tocMaxHeight = Math.max(200, Math.min(900, Number(d.tocMaxHeight ?? 520) || 520))

  const tocRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)

  const [activeId, setActiveId] = useState<string>(() => activeToc[0]?.id || '')

  useEffect(() => {
    if (!activeToc.length) {
      setActiveId('')
      return
    }
    if (!activeId || !activeToc.some((t) => t.id === activeId)) {
      setActiveId(activeToc[0].id)
    }
  }, [activeToc, activeId])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!showToc) return

    const root = contentRef.current
    if (!root) return

    const headings = activeToc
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
        rootMargin: '-10% 0px -75% 0px',
        threshold: [0, 1],
      },
    )

    headings.forEach((h) => io.observe(h))
    return () => io.disconnect()
  }, [showToc, activeToc, activeVersion])

  useEffect(() => {
    if (!activeId) return
    const el = tocRef.current?.querySelector<HTMLElement>(`[data-toc-id="${activeId}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [activeId])

  const scrollOffset = Math.max(0, Math.min(240, Number(d.scrollOffset ?? 0) || 0))

  const scrollTo = (id: string) => {
    if (typeof window === 'undefined') return
    const el = document.getElementById(id)
    if (!el) return

    const top = el.getBoundingClientRect().top + window.scrollY - scrollOffset
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    setActiveId(id)
  }

  const dropCapEnabled = d.dropCap === true
  const firstChar = dropCapEnabled ? firstTextChar(activeIntroHtml) : ''

  const policyDefault = defaultVersion

  const cardSurface = computeCardSurfaceStyle(d)

  return (
    <section
      className={`nb-page-policy-01${forceMobile ? ' nb-force-mobile' : ''}`}
      data-nb-policy={isStaticExport ? '1' : undefined}
      data-nb-policy-default={isStaticExport ? policyDefault : undefined}
      data-nb-policy-active={isStaticExport ? policyDefault : undefined}
      data-nb-policy-scroll-offset={isStaticExport ? String(scrollOffset || 0) : undefined}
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
        <article className="mx-auto" style={{ maxWidth }}>
          {layoutVariant === 'hero' ? (
            <div
              className={forceMobile ? 'bg-slate-100 px-6 py-10' : 'bg-slate-100 px-10 py-14'}
              style={{ borderRadius: 'var(--surface-radius, 24px)' }}
            >
              {updatedAt ? (
                <div className="text-center text-[11px] tracking-[0.22em] uppercase text-slate-500">{updatedAt}</div>
              ) : null}

              <EditableText
                miniToolbar
                as="h2"
                className={`${toneTitleClass} ${getStyleSlotRoleClassName('heading')} mt-2 text-center leading-[1.05]`}
                style={{
                  ...titleStyle,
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
                value={title}
                dataNbOverrideKey="title"
                onCommit={(nextValue) => onUpdate({ title: nextValue })}
                onClick={selectOverrideElement('title')}
              />

              {subtitle ? (
                <EditableText
                  miniToolbar
                  as="div"
                  className={`${toneMutedClass} ${getStyleSlotRoleClassName('subheading')} mt-3 text-center leading-relaxed`}
                  style={{
                    ...mutedStyle,
                    ...resolveRoleElementStyle(
                      globalDesign,
                      elements,
                      'subtitle',
                      'text',
                      'subheading',
                      subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as any) : undefined,
                    ),
                  }}
                  enabled={canInlineEdit}
                  multiline
                  value={subtitle}
                  dataNbOverrideKey="subtitle"
                  onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
                  onClick={selectOverrideElement('subtitle')}
                />
              ) : null}

              {showVersionToggle ? (
                <div className="mt-6 flex justify-center">
                  <div
                    className="inline-flex bg-white shadow-nordic border border-slate-200 overflow-hidden"
                    style={{ borderRadius: 9999 }}
                  >
                    <button
                      type="button"
                      data-nb-policy-tab="legal"
                      aria-pressed={activeVersion === 'legal' ? 'true' : 'false'}
                      className={
                        activeVersion === 'legal'
                          ? 'px-5 py-2 text-[12px] font-medium bg-night text-white'
                          : 'px-5 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50'
                      }
                      onClick={() => setActiveVersion('legal')}
                    >
                      {legalLabel}
                    </button>
                    <button
                      type="button"
                      data-nb-policy-tab="simple"
                      aria-pressed={activeVersion === 'simple' ? 'true' : 'false'}
                      className={
                        activeVersion === 'simple'
                          ? 'px-5 py-2 text-[12px] font-medium bg-night text-white'
                          : 'px-5 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50'
                      }
                      onClick={() => setActiveVersion('simple')}
                    >
                      {simpleLabel}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className={layoutVariant === 'hero' ? 'mt-10' : ''}>
            <div className={forceMobile ? 'grid grid-cols-1 gap-10' : 'grid grid-cols-12 gap-10'}>
              <div className={forceMobile ? '' : 'col-span-4'}>
                {layoutVariant === 'sidebar' ? (
                  <div>
                    <EditableText
                      miniToolbar
                      as="h2"
                      className={`${toneTitleClass} ${getStyleSlotRoleClassName('heading')} leading-[1.05]`}
                      style={{
                        ...titleStyle,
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
                      value={title}
                      dataNbOverrideKey="title"
                      onCommit={(nextValue) => onUpdate({ title: nextValue })}
                      onClick={selectOverrideElement('title')}
                    />

                    {updatedAt ? (
                      <div className={`${toneMutedClass} mt-2 text-[12px]`} style={mutedStyle}>{updatedAt}</div>
                    ) : null}

                    {showVersionToggle ? (
                      <div className="mt-5">
                        <div className="inline-flex bg-slate-100 p-1 overflow-hidden" style={{ borderRadius: 9999 }}>
                          <button
                            type="button"
                            className={
                              activeVersion === 'legal'
                                ? 'px-4 py-2 text-[12px] font-medium bg-night text-white'
                                : 'px-4 py-2 text-[12px] font-medium text-slate-700 hover:bg-white/70'
                            }
                            onClick={() => setActiveVersion('legal')}
                          >
                            {legalLabel}
                          </button>
                          <button
                            type="button"
                            className={
                              activeVersion === 'simple'
                                ? 'px-4 py-2 text-[12px] font-medium bg-night text-white'
                                : 'px-4 py-2 text-[12px] font-medium text-slate-700 hover:bg-white/70'
                            }
                            onClick={() => setActiveVersion('simple')}
                          >
                            {simpleLabel}
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {showToc ? (
                  <div className={tocSticky && !forceMobile ? 'sticky top-6 mt-8' : 'mt-8'}>
                    <div
                      className={`${toneMutedClass} text-[12px] uppercase tracking-[0.22em]`}
                      style={{
                        ...mutedStyle,
                        ...resolveRoleElementStyle(globalDesign, elements, 'menuTitle', 'text', 'caption'),
                      }}
                      data-nb-override-key="menuTitle"
                      onClick={selectOverrideElement('menuTitle')}
                    >
                      {tocTitle}
                    </div>

                    {isStaticExport ? (
                      <div className="mt-4" style={{ maxHeight: tocMaxHeight }}>
                        <div ref={tocRef} className="overflow-auto pr-2">
                          <div data-nb-policy-toc="legal" className={policyDefault === 'legal' ? '' : 'hidden'}>
                            <div className="flex flex-col gap-2">
                              {tocLegal.map((t, idx) => (
                                <a
                                  key={t.id}
                                  href={`#${t.id}`}
                                  data-toc-id={t.id}
                                  className={[
                                    'block text-left text-[13px] leading-snug px-3 py-2 transition',
                                    (skin.tone === 'light' ? 'text-white/80 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'),
                                  ].join(' ')}
                                  style={{
                                    borderLeft: '3px solid transparent',
                                    borderRadius: 'var(--surface-radius, 12px)',
                                    ...resolveRoleElementStyle(globalDesign, elements, 'menuLink', 'text', 'body'),
                                  }}
                                  data-nb-override-key="menuLink"
                                  onClick={selectOverrideElement('menuLink')}
                                >
                                  <span className="mr-2 text-[11px] opacity-60">{idx + 1}.</span>
                                  {t.label}
                                </a>
                              ))}
                            </div>
                          </div>

                          <div data-nb-policy-toc="simple" className={policyDefault === 'simple' ? '' : 'hidden'}>
                            <div className="flex flex-col gap-2">
                              {tocSimple.map((t, idx) => (
                                <a
                                  key={t.id}
                                  href={`#${t.id}`}
                                  data-toc-id={t.id}
                                  className={[
                                    'block text-left text-[13px] leading-snug px-3 py-2 transition',
                                    (skin.tone === 'light' ? 'text-white/80 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'),
                                  ].join(' ')}
                                  style={{
                                    borderLeft: '3px solid transparent',
                                    borderRadius: 'var(--surface-radius, 12px)',
                                    ...resolveRoleElementStyle(globalDesign, elements, 'menuLink', 'text', 'body'),
                                  }}
                                  data-nb-override-key="menuLink"
                                  onClick={selectOverrideElement('menuLink')}
                                >
                                  <span className="mr-2 text-[11px] opacity-60">{idx + 1}.</span>
                                  {t.label}
                                </a>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        ref={tocRef}
                        className="mt-4 overflow-auto pr-2"
                        style={{ maxHeight: tocMaxHeight }}
                      >
                        <div className="flex flex-col gap-2">
                          {activeToc.map((t, idx) => {
                            const isActive = t.id === activeId
                            return (
                              <button
                                key={t.id}
                                type="button"
                                data-toc-id={t.id}
                                onClick={(event) => {
                                  selectOverrideElement('menuLink')(event)
                                  scrollTo(t.id)
                                }}
                                className={[
                                  'text-left text-[13px] leading-snug px-3 py-2 transition',
                                  isActive
                                    ? 'bg-slate-100 text-night'
                                    : (skin.tone === 'light' ? 'text-white/80 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'),
                                ].join(' ')}
                                style={isActive
                                  ? {
                                    borderLeft: `3px solid ${accent}`,
                                    borderRadius: 'var(--surface-radius, 12px)',
                                    ...resolveRoleElementStyle(globalDesign, elements, 'menuLink', 'text', 'body'),
                                  }
                                  : {
                                    borderRadius: 'var(--surface-radius, 12px)',
                                    ...resolveRoleElementStyle(globalDesign, elements, 'menuLink', 'text', 'body'),
                                  }}
                                data-nb-override-key="menuLink"
                              >
                                <span className="mr-2 text-[11px] opacity-60">{idx + 1}.</span>
                                {t.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>

              <div className={forceMobile ? '' : 'col-span-8'}>
                <div ref={contentRef}>
                  {layoutVariant !== 'hero' && subtitle ? (
                    <div
                      className={`${toneMutedClass} nb-h2 leading-relaxed`}
                      style={{
                        ...mutedStyle,
                        ...resolveRoleElementStyle(
                          globalDesign,
                          elements,
                          'subtitle',
                          'text',
                          'subheading',
                          subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as any) : undefined,
                        ),
                      }}
                      data-nb-override-key="subtitle"
                      onClick={selectOverrideElement('subtitle')}
                    >
                      {subtitle}
                    </div>
                  ) : null}

                  {dropCapEnabled && firstChar ? (
                    <style>
                      {`
.nb-page-policy-01 .nb-dropcap:first-letter{float:left;font-size:3.25em;line-height:0.9;margin-right:0.18em;font-weight:600;color:${accent};}
                      `.trim()}
                    </style>
                  ) : null}

                  {isStaticExport ? (
                    <>
                      <div data-nb-policy-pane="legal" className={policyDefault === 'legal' ? '' : 'hidden'}>
                        {legalIntroHtml ? (
                          <div className="mt-6">
                            <div
                              className={[
                                `${toneMutedClass} nb-richtext leading-relaxed`,
                                dropCapEnabled ? 'nb-dropcap' : '',
                              ].join(' ')}
                              style={{
                                ...mutedStyle,
                                fontSize: forceMobile ? '15px' : '16px',
                                ...resolveRoleElementStyle(globalDesign, elements, 'intro', 'text', 'body'),
                              }}
                              dangerouslySetInnerHTML={{ __html: legalIntroHtml }}
                              data-nb-override-key="intro"
                              onClick={selectOverrideElement('intro')}
                            />
                          </div>
                        ) : null}

                        <div className="mt-10 flex flex-col gap-10">
                          {sectionsLegal.map((s: any, idx: number) => {
                            const label = String(s?.title || '').trim()
                            if (!label && !s?.body) return null
                            const tocId = tocLegal[idx]?.id
                            const bodyHtml = ensureRichTextHtml(String(s?.body || ''))
                            return (
                              <section key={tocId || idx}>
                                {label ? (
                                  <h3 id={tocId} className={`${toneTitleClass} text-[16px] font-semibold`} style={titleStyle}>
                                    <span className="mr-2 text-[12px] opacity-60">{idx + 1}.</span>
                                    {label}
                                  </h3>
                                ) : null}
                                {bodyHtml ? (
                                  <div
                                    className={`${toneMutedClass} nb-richtext mt-3 leading-relaxed`}
                                    style={{
                                      ...mutedStyle,
                                      fontSize: forceMobile ? '14px' : '15px',
                                      ...resolveRoleElementStyle(globalDesign, elements, 'body', 'text', 'body'),
                                    }}
                                    dangerouslySetInnerHTML={{ __html: bodyHtml }}
                                    data-nb-override-key="body"
                                    onClick={selectOverrideElement('body')}
                                  />
                                ) : null}
                              </section>
                            )
                          })}
                        </div>
                      </div>

                      <div data-nb-policy-pane="simple" className={policyDefault === 'simple' ? '' : 'hidden'}>
                        {simpleIntroHtml ? (
                          <div className="mt-6">
                            <div
                              className={[
                                `${toneMutedClass} nb-richtext leading-relaxed`,
                                dropCapEnabled ? 'nb-dropcap' : '',
                              ].join(' ')}
                              style={{
                                ...mutedStyle,
                                fontSize: forceMobile ? '15px' : '16px',
                                ...resolveRoleElementStyle(globalDesign, elements, 'intro', 'text', 'body'),
                              }}
                              dangerouslySetInnerHTML={{ __html: simpleIntroHtml }}
                              data-nb-override-key="intro"
                              onClick={selectOverrideElement('intro')}
                            />
                          </div>
                        ) : null}

                        <div className="mt-10 flex flex-col gap-10">
                          {sectionsSimple.map((s: any, idx: number) => {
                            const label = String(s?.title || '').trim()
                            if (!label && !s?.body) return null
                            const tocId = tocSimple[idx]?.id
                            const bodyHtml = ensureRichTextHtml(String(s?.body || ''))
                            return (
                              <section key={tocId || idx}>
                                {label ? (
                                  <h3 id={tocId} className={`${toneTitleClass} text-[16px] font-semibold`} style={titleStyle}>
                                    <span className="mr-2 text-[12px] opacity-60">{idx + 1}.</span>
                                    {label}
                                  </h3>
                                ) : null}
                                {bodyHtml ? (
                                  <div
                                    className={`${toneMutedClass} nb-richtext mt-3 leading-relaxed`}
                                    style={{
                                      ...mutedStyle,
                                      fontSize: forceMobile ? '14px' : '15px',
                                      ...resolveRoleElementStyle(globalDesign, elements, 'body', 'text', 'body'),
                                    }}
                                    dangerouslySetInnerHTML={{ __html: bodyHtml }}
                                    data-nb-override-key="body"
                                    onClick={selectOverrideElement('body')}
                                  />
                                ) : null}
                              </section>
                            )
                          })}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {activeIntroHtml ? (
                        <div className="mt-6">
                          <div
                            className={[
                              `${toneMutedClass} nb-richtext leading-relaxed`,
                              dropCapEnabled ? 'nb-dropcap' : '',
                            ].join(' ')}
                            style={{
                              ...mutedStyle,
                              fontSize: forceMobile ? '15px' : '16px',
                              ...resolveRoleElementStyle(globalDesign, elements, 'intro', 'text', 'body'),
                            }}
                            dangerouslySetInnerHTML={{ __html: activeIntroHtml }}
                              data-nb-override-key="intro"
                              onClick={selectOverrideElement('intro')}
                          />
                        </div>
                      ) : null}

                      <div className="mt-10 flex flex-col gap-10">
                        {activeSections.map((s: any, idx: number) => {
                          const label = String(s?.title || '').trim()
                          if (!label && !s?.body) return null
                          const tocId = activeToc[idx]?.id
                          const bodyHtml = ensureRichTextHtml(String(s?.body || ''))
                          return (
                            <section key={tocId || idx}>
                              {label ? (
                                <h3 id={tocId} className={`${toneTitleClass} text-[16px] font-semibold`} style={titleStyle}>
                                  <span className="mr-2 text-[12px] opacity-60">{idx + 1}.</span>
                                  {label}
                                </h3>
                              ) : null}

                              {bodyHtml ? (
                                <div
                                  className={`${toneMutedClass} nb-richtext mt-3 leading-relaxed`}
                                  style={{
                                    ...mutedStyle,
                                    fontSize: forceMobile ? '14px' : '15px',
                                    ...resolveRoleElementStyle(globalDesign, elements, 'body', 'text', 'body'),
                                  }}
                                  dangerouslySetInnerHTML={{ __html: bodyHtml }}
                                  data-nb-override-key="body"
                                  onClick={selectOverrideElement('body')}
                                />
                              ) : null}
                            </section>
                          )
                        })}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  )
}
