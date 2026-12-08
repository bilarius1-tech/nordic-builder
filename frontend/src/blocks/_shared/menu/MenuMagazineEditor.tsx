import { useMemo, useState, useEffect, useRef } from 'react'
import type { BlockRenderProps, Page } from '@/types'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useEditorStore } from '@store/editorStore'
import { buildButtonOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import NbIcon from '@components/UI/NbIcon'
import { EditableText } from '@/components/EditableText/EditableText'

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
    // Heuristic: treat plain numeric/+ links as phone (common content mistake).
    if (/^\+?\d[\d\s()-]{6,}$/.test(raw) && !/^tel:/i.test(raw)) {
      const cleaned = raw.replace(/[^+\d]/g, '')
      const normalized = cleaned.startsWith('+') ? cleaned : `+${cleaned.replace(/^\+?/, '')}`
      return normalized ? { href: `tel:${normalized}`, target: '_self' } : {}
    }
    const target: '_self' | '_blank' = raw.startsWith('http') ? '_blank' : '_self'
    return { href: raw, target }
  }
  const v = link as LinkValue
  const hrefRaw = String(v?.href || '').trim()
  if (!hrefRaw || v.kind === 'none') return {}

  if (v.kind === 'phone') {
    const raw = hrefRaw.replace(/^tel:/i, '').replace(/\s+/g, '').trim()
    return raw ? { href: `tel:${raw.replace(/^\+?/, '+')}`, target: '_self' } : {}
  }
  if (v.kind === 'email') {
    const raw = hrefRaw.replace(/^mailto:/i, '').trim()
    return raw ? { href: `mailto:${raw}`, target: '_self' } : {}
  }
  if (v.kind === 'scroll') {
    const raw = hrefRaw.replace(/^#/, '').trim()
    return raw ? { href: `#${raw}`, target: '_self' } : {}
  }

  return { href: hrefRaw, target: v.target }
}

function iconParts(v: unknown): { className: string; color: string } {
  const val = v as IconValue
  const icon = (val?.icon || '').trim()
  const style = (val?.style || 'fas').trim()
  const color = (val?.color || '#0B1220').trim()
  return {
    className: icon ? `${style} ${icon}` : '',
    color,
  }
}

function hrefForPageSlug(slugRaw: unknown, isHome: boolean) {
  const slug = String(slugRaw || '').trim().replace(/^\/+/, '').replace(/\/+$/g, '')
  if (isHome || slug === '' || slug === 'index') return '/'
  return `/${slug}`
}

type MenuItem = {
  title: string
  href: string
  target?: '_self' | '_blank'
  children?: Array<{ title: string; href: string; target?: '_self' | '_blank' }>
  forceOverflow?: boolean
}

export function MenuMagazineEditorBase(props: BlockRenderProps) {
  const d: any = props.data || {}
  const resolveUrl = useAssetUrlResolver()

  const editorMode = typeof (props as any)?.onUpdate === 'function'
  const forceMobile = (props as any)?.viewMode === 'mobile'

  const storeProject = useEditorStore((s) => s.project)
  const storeCurrentPageId = useEditorStore((s) => s.currentPageId)
  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)

  const selectOverrideElement = (key: string) => (event: any) => {
    if (!editorMode) return
    if (!props.blockId) return
    event?.stopPropagation?.()
    setOverrideElement(props.blockId, key)
  }

  const elements = getElementOverridesMapByView(d?.overrides, (props as any)?.viewMode)
  const navTitleOverrides = elements.navTitle || {}
  const navLinkOverrides = elements.navLink || {}
  const navButtonOverrides = elements.navButton || {}

  const sitePages: Page[] =
    ((props as any)?.sitePages as Page[]) ||
    ((storeProject?.pages as any) || [])

  const currentPageId = (props as any)?.currentPageId || storeCurrentPageId

  const pagesItems: MenuItem[] = useMemo(() => {
    if (d.showPages === false) return []
    const pages = Array.isArray(sitePages) ? sitePages : []
    return pages
      .filter((p: any) => p && p.published !== false)
      .map((p: any, idx: number) => {
        const isHome = idx === 0
        return {
          title: String(p.name || 'Страница').trim() || 'Страница',
          href: hrefForPageSlug(p.slug, isHome),
          target: '_self',
        }
      })
  }, [sitePages, d.showPages])

  const extraItems: MenuItem[] = useMemo(() => {
    const src = Array.isArray(d.extraItems) ? d.extraItems : []
    return src
      .map((it: any) => {
        const title = String(it?.title || '').trim()
        const { href, target } = normalizeLink(it?.link)
        if (!title || !href) return null

        const childrenSrc = Array.isArray(it?.children) ? it.children : []
        const children = childrenSrc
          .map((c: any) => {
            const t = String(c?.title || '').trim()
            const l = normalizeLink(c?.link)
            if (!t || !l.href) return null
            return { title: t, href: l.href, target: l.target }
          })
          .filter(Boolean) as any

        return { title, href, target, children: children.length ? children : undefined, forceOverflow: !!it?.forceOverflow } satisfies MenuItem
      })
      .filter(Boolean) as MenuItem[]
  }, [d.extraItems])

  const updateExtraItemTitle = (extraIndex: number, nextTitle: string, childIndex?: number) => {
    if (!editorMode) return
    if (extraIndex < 0) return

    const src = Array.isArray(d.extraItems) ? d.extraItems : []
    const current = src[extraIndex]
    if (!current) return

    const nextExtraItems = src.slice()
    const nextItem: any = { ...(current as any) }

    if (typeof childIndex === 'number') {
      const childrenSrc = Array.isArray((current as any)?.children) ? (current as any).children : []
      if (!childrenSrc[childIndex]) return
      const nextChildren = childrenSrc.slice()
      nextChildren[childIndex] = { ...(childrenSrc[childIndex] as any), title: nextTitle }
      nextItem.children = nextChildren
    } else {
      nextItem.title = nextTitle
    }

    nextExtraItems[extraIndex] = nextItem
    ;(props as any)?.onUpdate?.({ extraItems: nextExtraItems })
  }

  const items = useMemo(() => [...pagesItems, ...extraItems], [pagesItems, extraItems])
  const pagesCount = pagesItems.length
  const itemsWithId = useMemo(
    () =>
      items.map((it, idx) => {
        const isExtra = idx >= pagesCount
        return {
          ...it,
          id: `${idx}-${String(it.href || '')}-${String(it.title || '')}`,
          __src: isExtra ? ('extra' as const) : ('page' as const),
          __extraIndex: isExtra ? idx - pagesCount : -1,
        }
      }),
    [items, pagesCount]
  )

  const skin = useBlockSkinAuto(d)
  const isLight = skin.tone !== 'light'

  const layout = (props as any)?.layout || {}
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 0
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 0
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 0
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 0

  const sticky = d.sticky !== false
  const radius = Math.max(0, Math.min(999, parseInt(String(d.itemRadius ?? '12'), 10) || 0))
  const menuFontSize = Math.max(10, Math.min(24, parseInt(String(d.menuItemFontSize ?? '13'), 10) || 13))

  const bg = skin.background
  const bgStyle: React.CSSProperties = {
    background: bg,
  }

  const borderClass = skin.tone === 'light' ? 'border-white/10' : 'border-light-gray'
  const textClass = skin.tone === 'light' ? 'text-white' : 'text-night'
  const mutedClass = skin.tone === 'light' ? 'text-white/80' : 'text-slate'

  const [mobileOpen, setMobileOpen] = useState(false)
  const menuId = String((props as any)?.blockId || 'menu')

  const toggleMobile = () => {
    // Works only in editor/preview (React). In static export, site.js binds click via data attributes.
    if (!editorMode && !forceMobile) return
    setMobileOpen((v) => !v)
  }

  const logoImage = String(d.logoImage || '').trim()
  const logoSrc = logoImage ? resolveUrl(logoImage) : ''
  const logoText = String(d.logoText || '').trim() || 'Logo'

  const phone = normalizeLink(d.phoneLink)
  const cta = normalizeLink(d.ctaLink)
  const ctaFromOverride = normalizeLink((navButtonOverrides as any)?.link)
  const ctaEffective = ctaFromOverride?.href ? ctaFromOverride : cta

  const socials = Array.isArray(d.socials) ? d.socials : []

  const currentSlug = useMemo(() => {
    const pages = Array.isArray(sitePages) ? sitePages : []
    const current = pages.find((p: any) => p?.id === currentPageId)
    const idx = pages.findIndex((p: any) => p?.id === currentPageId)
    const isHome = idx === 0
    return hrefForPageSlug(current?.slug, isHome)
  }, [sitePages, currentPageId])

  const overflowEnabled = d.overflowEnabled !== false
  const overflowLabel = String(d.overflowLabel || 'Ещё')
  const menuListRef = useRef<HTMLDivElement | null>(null)
  const [overflowIds, setOverflowIds] = useState<string[]>([])

  useEffect(() => {
    if (!overflowEnabled || forceMobile) return
    const list = menuListRef.current
    if (!list) return

    const win = typeof window !== 'undefined' ? window : undefined

    let raf = 0
    let ro: ResizeObserver | null = null

    const compute = () => {
      const root = menuListRef.current
      if (!root) return

      const itemsEls = Array.from(root.querySelectorAll('[data-nb-menu-item]'))
        .filter((el) => !el.closest('[data-nb-menu-overflow-dropdown]')) as HTMLElement[]
      const moreEl = root.querySelector('[data-nb-menu-more]') as HTMLElement | null
      if (!itemsEls.length || !moreEl) return

      itemsEls.forEach((el) => {
        el.style.display = ''
      })
      moreEl.style.display = ''

      const available = root.clientWidth
      const moreWidth = moreEl.getBoundingClientRect().width || 60

      let used = 0
      const hiddenIds: string[] = []
      itemsEls.forEach((el) => {
        const id = el.getAttribute('data-nb-menu-item-id') || ''
        const w = el.getBoundingClientRect().width
        if (used + w <= available - moreWidth) {
          used += w
        } else {
          hiddenIds.push(id)
        }
      })

      setOverflowIds(hiddenIds)
    }

    const onResize = () => {
      if (raf) cancelAnimationFrame(raf)
      raf = requestAnimationFrame(compute)
    }

    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(onResize)
      ro.observe(list)
    } else {
      win?.addEventListener('resize', onResize)
    }

    onResize()

    return () => {
      if (raf) cancelAnimationFrame(raf)
      if (ro) ro.disconnect()
      win?.removeEventListener('resize', onResize)
    }
  }, [overflowEnabled, forceMobile, itemsWithId.length])

  const showSectionNav = d.showSectionNav !== false
  const sectionNavMode = String(d.sectionNavMode || 'auto')
  const sectionNavTitle = String(d.sectionNavTitle || '').trim()
  const sectionNavSticky = d.sectionNavSticky !== false

  const pageBlocks =
    ((props as any)?.pageBlocks as any[]) ||
    (storeProject?.pages || []).find((p: any) => p?.id === currentPageId)?.blocks ||
    []

  const autoSectionItems = useMemo(() => {
    if (!showSectionNav || sectionNavMode !== 'auto') return []
    const blocks = Array.isArray(pageBlocks) ? pageBlocks : []
    return blocks
      .filter((b: any) => b && b.visible !== false && b.anchor)
      .map((b: any, idx: number) => {
        const title = String(b?.data?.title || b?.data?.heading || b?.data?.name || b?.type || `Раздел ${idx + 1}`).trim()
        const anchor = String(b.anchor || '').trim()
        const href = anchor.startsWith('#') ? anchor : `#${anchor}`
        return { id: `auto-${idx}-${anchor}`, title: title || `Раздел ${idx + 1}`, href }
      })
  }, [pageBlocks, showSectionNav, sectionNavMode])

  const manualSectionItems = useMemo(() => {
    if (!showSectionNav || sectionNavMode !== 'manual') return []
    const src = Array.isArray(d.sectionAnchors) ? d.sectionAnchors : []
    return src
      .map((it: any, idx: number) => {
        const title = String(it?.title || '').trim()
        const { href } = normalizeLink(it?.link)
        if (!title || !href) return null
        const h = href.startsWith('#') ? href : `#${href}`
        return { id: `manual-${idx}-${h}`, title, href: h }
      })
      .filter(Boolean) as Array<{ id: string; title: string; href: string }>
  }, [d.sectionAnchors, showSectionNav, sectionNavMode])

  const sectionItems = sectionNavMode === 'manual' ? manualSectionItems : autoSectionItems
  const [activeSection, setActiveSection] = useState<string>('')

  useEffect(() => {
    if (!showSectionNav || !sectionItems.length) return
    if (typeof window === 'undefined' || typeof document === 'undefined') return

    const ids = sectionItems.map((s) => String(s.href || '').replace(/^#/, '')).filter(Boolean)
    if (!ids.length) return

    const nodes = ids
      .map((id) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[]

    if (!nodes.length) return

    const setByHash = () => {
      const hash = String(window.location.hash || '').replace('#', '')
      if (hash) setActiveSection(hash)
    }

    setByHash()

    if (!('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (a.boundingClientRect.top || 0) - (b.boundingClientRect.top || 0))
        if (visible[0]?.target?.id) setActiveSection(visible[0].target.id)
      },
      { root: null, rootMargin: '-20% 0px -60% 0px', threshold: 0.1 }
    )

    nodes.forEach((el) => io.observe(el))
    window.addEventListener('hashchange', setByHash)

    return () => {
      io.disconnect()
      window.removeEventListener('hashchange', setByHash)
    }
  }, [showSectionNav, sectionItems])

  const LinkEl = ({ href, target, children, active }: { href: string; target?: any; children: any; active?: boolean }) => (
    <a
      href={href}
      target={target}
      rel={target === '_blank' ? 'noopener noreferrer' : undefined}
      data-nb-override-key="navLink"
      onClick={(e) => {
        selectOverrideElement('navLink')(e)
        stopNavInEditor(e as any, editorMode)
      }}
      className={
        'px-3 py-2 font-medium transition ' +
        (active
          ? skin.tone === 'light'
            ? 'text-white'
            : 'text-night'
          : mutedClass + ' hover:' + (skin.tone === 'light' ? 'text-white' : 'text-night'))
      }
      style={{
        fontSize: menuFontSize,
        ...(active ? { borderBottom: `2px solid ${isLight ? 'rgba(11,18,32,0.25)' : 'rgba(255,255,255,0.35)'}` } : {}),
        ...buildTextOverrideStyle(navLinkOverrides),
      }}
    >
      {children}
    </a>
  )

  const renderMenuItem = (it: MenuItem & { id: string; __src: 'page' | 'extra'; __extraIndex: number }, isOverflow: boolean) => {
    const isActive = it.href === currentSlug
    const isHidden = (overflowEnabled && !forceMobile && overflowIds.includes(it.id)) || (overflowEnabled && !forceMobile && it.forceOverflow)
    const canEditTitle = editorMode && it.__src === 'extra' && it.__extraIndex >= 0
    return (
      <div
        key={it.id}
        className="relative group"
        data-nb-menu-item
        data-nb-menu-item-id={it.id}
        style={isOverflow ? { display: isHidden ? '' : 'none' } : { display: isHidden ? 'none' : '' }}
      >
        <LinkEl href={it.href} target={it.target} active={isActive}>
          {canEditTitle ? (
            <EditableText
              as="span"
              enabled
              miniToolbar
              value={it.title}
              dataNbOverrideKey="navLink"
              onCommit={(nextValue) => updateExtraItemTitle(it.__extraIndex, nextValue)}
              onClick={selectOverrideElement('navLink')}
            />
          ) : (
            it.title
          )}
        </LinkEl>

        {it.children?.length ? (
          <div className="absolute left-0 top-full pt-2 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition z-50">
            <div
              className={`nb-surface min-w-[220px] border ${borderClass} shadow-nordic-lg overflow-hidden`}
              style={{
                ...(skin.background === 'transparent'
                  ? skin.tone === 'light'
                    ? { backgroundColor: 'rgba(17, 24, 39, 0.85)' }
                    : { backgroundColor: 'rgba(255,255,255,0.98)' }
                  : skin.tone === 'light'
                    ? { backgroundColor: 'rgba(17, 24, 39, 0.85)' }
                    : { backgroundColor: 'rgba(255,255,255,0.98)' }),
                borderRadius: radius,
              }}
            >
              <div className="py-2">
                {it.children.map((c, childIndex) => (
                  <a
                    key={c.href + c.title}
                    href={c.href}
                    target={c.target}
                    rel={c.target === '_blank' ? 'noopener noreferrer' : undefined}
                    data-nb-override-key="navLink"
                    onClick={(e) => {
                      selectOverrideElement('navLink')(e)
                      stopNavInEditor(e as any, editorMode)
                    }}
                    className={`block px-4 py-2 ${mutedClass} hover:${textClass} transition`}
                    style={{ fontSize: menuFontSize, ...buildTextOverrideStyle(navLinkOverrides) }}
                  >
                    {canEditTitle ? (
                      <EditableText
                        as="span"
                        enabled
                        miniToolbar
                        value={c.title}
                        dataNbOverrideKey="navLink"
                        onCommit={(nextValue) => updateExtraItemTitle(it.__extraIndex, nextValue, childIndex)}
                        onClick={selectOverrideElement('navLink')}
                      />
                    ) : (
                      c.title
                    )}
                  </a>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    )
  }

  const DesktopMenu = (
    <nav
      className={(forceMobile ? 'hidden ' : 'hidden md:flex ') + 'items-center gap-1'}
      data-nb-menu-overflow
    >
      <div ref={menuListRef} className="flex items-center gap-1 flex-nowrap" data-nb-menu-overflow-list>
        {itemsWithId.map((it) => renderMenuItem(it, false))}

        {overflowEnabled ? (
          <div
            className="relative group"
            data-nb-menu-more
            style={{ display: overflowIds.length ? '' : 'none' }}
          >
            <button
              type="button"
              className={`px-3 py-2 font-medium transition ${mutedClass} hover:${textClass}`}
              style={{ fontSize: menuFontSize, ...buildTextOverrideStyle(navLinkOverrides) }}
            >
              {overflowLabel}
              <NbIcon icon="fa-chevron-down" size={10} className={`ml-2 ${mutedClass}`} />
            </button>
            <div className="absolute right-0 top-full pt-2 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition z-50">
              <div
                className={`nb-surface min-w-[220px] border ${borderClass} shadow-nordic-lg overflow-hidden`}
                style={{
                  ...(skin.background === 'transparent'
                    ? skin.tone === 'light'
                      ? { backgroundColor: 'rgba(17, 24, 39, 0.85)' }
                      : { backgroundColor: 'rgba(255,255,255,0.98)' }
                    : skin.tone === 'light'
                      ? { backgroundColor: 'rgba(17, 24, 39, 0.85)' }
                      : { backgroundColor: 'rgba(255,255,255,0.98)' }),
                  borderRadius: radius,
                }}
              >
                <div className="py-2" data-nb-menu-overflow-dropdown>
                  {itemsWithId.map((it) => renderMenuItem(it, true))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </nav>
  )

  const MobileToggle = (
    <div className={forceMobile ? '' : 'md:hidden'}>
      <button
        type="button"
        data-nb-menu-toggle={menuId}
        aria-controls={`nb-menu-${menuId}`}
        aria-expanded={mobileOpen ? 'true' : 'false'}
        onClick={() => toggleMobile()}
        className={`nb-surface h-10 w-10 grid place-items-center border ${borderClass} shadow-nordic`}
        style={{ borderRadius: radius }}
        title="Меню"
      >
        <NbIcon icon={mobileOpen ? 'fa-times' : 'fa-bars'} size={18} className={textClass} />
      </button>
    </div>
  )

  const MobilePanel = (
    <div
      id={`nb-menu-${menuId}`}
      data-nb-menu-panel={menuId}
      aria-hidden={mobileOpen ? 'false' : 'true'}
      className={(forceMobile ? '' : 'md:hidden ') + (mobileOpen ? '' : 'hidden')}
    >
      <div className="mt-3">
        <div className={`rounded-2xl border ${borderClass} overflow-hidden`} style={{ ...bgStyle, borderRadius: radius }}>
          <div className="p-2">
            {itemsWithId.map((it) => (
              <div key={it.id} className="py-1">
                <a
                  href={it.href}
                  data-nb-override-key="navLink"
                  onClick={(e) => {
                    selectOverrideElement('navLink')(e)
                    stopNavInEditor(e as any, editorMode)
                  }}
                  className={`block px-3 py-2 rounded-xl font-medium ${it.href === currentSlug ? textClass : mutedClass} hover:${textClass} transition`}
                  style={{ fontSize: menuFontSize, ...buildTextOverrideStyle(navLinkOverrides) }}
                >
                  {editorMode && it.__src === 'extra' && it.__extraIndex >= 0 ? (
                    <EditableText
                      as="span"
                      enabled
                      miniToolbar
                      value={it.title}
                      dataNbOverrideKey="navLink"
                      onCommit={(nextValue) => updateExtraItemTitle(it.__extraIndex, nextValue)}
                      onClick={selectOverrideElement('navLink')}
                    />
                  ) : (
                    it.title
                  )}
                </a>
                {it.children?.length ? (
                  <div className="ml-3 mt-1 border-l border-white/10 pl-3">
                    {it.children.map((c, childIndex) => (
                      <a
                        key={c.href + c.title}
                        href={c.href}
                        data-nb-override-key="navLink"
                        onClick={(e) => {
                          selectOverrideElement('navLink')(e)
                          stopNavInEditor(e as any, editorMode)
                        }}
                        className={`block px-3 py-2 ${mutedClass} hover:${textClass} transition`}
                        style={{ fontSize: menuFontSize, ...buildTextOverrideStyle(navLinkOverrides) }}
                      >
                        {editorMode && it.__src === 'extra' && it.__extraIndex >= 0 ? (
                          <EditableText
                            as="span"
                            enabled
                            miniToolbar
                            value={c.title}
                            dataNbOverrideKey="navLink"
                            onCommit={(nextValue) => updateExtraItemTitle(it.__extraIndex, nextValue, childIndex)}
                            onClick={selectOverrideElement('navLink')}
                          />
                        ) : (
                          c.title
                        )}
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}

            {(d.showPhone !== false || d.showSocials !== false || d.showCta !== false) ? (
              <div className={`mt-2 pt-2 border-t ${borderClass} flex flex-col gap-2`}>
                {d.showPhone !== false && phone.href ? (
                  <a
                    href={phone.href}
                    data-nb-override-key="navLink"
                    onClick={(e) => {
                      selectOverrideElement('navLink')(e)
                      stopNavInEditor(e as any, editorMode)
                    }}
                    className={`px-3 py-2 font-semibold ${textClass}`}
                    style={{ fontSize: menuFontSize, ...buildTextOverrideStyle(navLinkOverrides) }}
                  >
                    {editorMode ? (
                      <EditableText
                        as="span"
                        enabled
                        miniToolbar
                        value={String(d.phoneText || '').trim()}
                        dataNbOverrideKey="navLink"
                        onCommit={(nextValue) => (props as any)?.onUpdate?.({ phoneText: nextValue })}
                        onClick={selectOverrideElement('navLink')}
                      />
                    ) : (
                      String(d.phoneText || '').trim()
                    )}
                  </a>
                ) : null}

                {d.showCta !== false && ctaEffective.href ? (
                  <a
                    href={ctaEffective.href}
                    target={ctaEffective.target}
                    rel={ctaEffective.target === '_blank' ? 'noopener noreferrer' : undefined}
                    data-nb-override-key="navButton"
                    onClick={(e) => {
                      selectOverrideElement('navButton')(e)
                      stopNavInEditor(e as any, editorMode)
                    }}
                    className={`nb-cta global-button font-semibold transition inline-flex items-center justify-center w-full`}
                    style={{ borderRadius: radius, ...buildButtonOverrideStyle(navButtonOverrides) }}
                  >
                    {editorMode ? (
                      <EditableText
                        as="span"
                        enabled
                        miniToolbar
                        value={String(d.ctaText || 'Оставить заявку')}
                        dataNbOverrideKey="navButton"
                        onCommit={(nextValue) => (props as any)?.onUpdate?.({ ctaText: nextValue })}
                        onClick={selectOverrideElement('navButton')}
                      />
                    ) : (
                      String(d.ctaText || 'Оставить заявку')
                    )}
                  </a>
                ) : null}

                {d.showSocials !== false && socials.length ? (
                  <div className="flex items-center gap-2 px-3 py-1">
                    {socials.map((s: any, idx: number) => {
                      const icon = iconParts(s?.icon)
                      const l = normalizeLink(s?.link)
                      if (!l.href || !icon.className) return null
                      return (
                        <a
                          key={idx}
                          href={l.href}
                          target={l.target}
                          rel={l.target === '_blank' ? 'noopener noreferrer' : undefined}
                          onClick={(e) => stopNavInEditor(e as any, editorMode)}
                          data-nb-media-kind="icon"
                          data-nb-media-path={`socials.${idx}.icon`}
                          className={`nb-surface h-9 w-9 grid place-items-center border ${borderClass} hover:shadow-nordic transition`}
                          style={{ borderRadius: radius }}
                          title="Соцсеть"
                        >
                          <NbIcon icon={icon.className} style={{ color: icon.color, fontSize: 14 }} />
                        </a>
                      )
                    })}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )

  const DesktopRight = (
    <div className={(forceMobile ? 'hidden ' : 'hidden md:flex ') + 'items-center gap-3'}>
      {d.showSocials !== false && socials.length ? (
        <div className="flex items-center gap-2">
          {socials.map((s: any, idx: number) => {
            const icon = iconParts(s?.icon)
            const l = normalizeLink(s?.link)
            if (!l.href || !icon.className) return null
            return (
              <a
                key={idx}
                href={l.href}
                target={l.target}
                rel={l.target === '_blank' ? 'noopener noreferrer' : undefined}
                onClick={(e) => stopNavInEditor(e as any, editorMode)}
                data-nb-media-kind="icon"
                data-nb-media-path={`socials.${idx}.icon`}
                className={`nb-surface h-9 w-9 grid place-items-center border ${borderClass} hover:shadow-nordic transition`}
                style={{ borderRadius: radius }}
                title="Соцсеть"
              >
                <NbIcon icon={icon.className} style={{ color: icon.color, fontSize: 14 }} />
              </a>
            )
          })}
        </div>
      ) : null}

      {d.showPhone !== false && phone.href ? (
        <a
          href={phone.href}
          data-nb-override-key="navLink"
          onClick={(e) => {
            selectOverrideElement('navLink')(e)
            stopNavInEditor(e as any, editorMode)
          }}
          className={`font-semibold ${textClass}`}
          style={{ fontSize: menuFontSize, ...buildTextOverrideStyle(navLinkOverrides) }}
        >
          {editorMode ? (
            <EditableText
              as="span"
              enabled
              miniToolbar
              value={String(d.phoneText || '').trim()}
              dataNbOverrideKey="navLink"
              onCommit={(nextValue) => (props as any)?.onUpdate?.({ phoneText: nextValue })}
              onClick={selectOverrideElement('navLink')}
            />
          ) : (
            String(d.phoneText || '').trim()
          )}
        </a>
      ) : null}

      {d.showCta !== false && ctaEffective.href ? (
        <a
          href={ctaEffective.href}
          target={ctaEffective.target}
          rel={ctaEffective.target === '_blank' ? 'noopener noreferrer' : undefined}
          data-nb-override-key="navButton"
          onClick={(e) => {
            selectOverrideElement('navButton')(e)
            stopNavInEditor(e as any, editorMode)
          }}
          className="nb-cta global-button font-semibold transition inline-flex items-center"
          style={{ borderRadius: radius, ...buildButtonOverrideStyle(navButtonOverrides) }}
        >
          {editorMode ? (
            <EditableText
              as="span"
              enabled
              miniToolbar
              value={String(d.ctaText || 'Оставить заявку')}
              dataNbOverrideKey="navButton"
              onCommit={(nextValue) => (props as any)?.onUpdate?.({ ctaText: nextValue })}
              onClick={selectOverrideElement('navButton')}
            />
          ) : (
            String(d.ctaText || 'Оставить заявку')
          )}
          <span className="ml-2">→</span>
        </a>
      ) : null}
    </div>
  )

  const sectionActiveColor = skin.tone === 'light' ? '#FFFFFF' : '#0B1220'
  const sectionInactiveColor = skin.tone === 'light' ? 'rgba(255,255,255,0.75)' : '#64748b'
  const sectionBorderColor = skin.tone === 'light' ? 'rgba(255,255,255,0.35)' : 'rgba(11,18,32,0.25)'

  return (
    <header
      className={(sticky ? 'sticky top-0 z-40 ' : '') + 'border-b ' + borderClass + ((props as any)?.isSelected ? ' ring-2 ring-pine ring-inset' : '')}
      style={{
        ...bgStyle,
        backdropFilter: bg === 'transparent' ? 'blur(10px)' : undefined,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
      }}
    >
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className="px-4 py-3 flex items-center justify-between gap-4">
          <a
            href="/"
            data-nb-override-key="navTitle"
            onClick={(e) => {
              selectOverrideElement('navTitle')(e)
              stopNavInEditor(e as any, editorMode)
            }}
            className="flex items-center gap-3"
            title="На главную"
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={logoText}
                className="h-8 w-auto"
                data-nb-media-kind="image"
                data-nb-media-path="logoImage"
              />
            ) : (
              <EditableText
                as="div"
                enabled={editorMode}
                miniToolbar
                value={logoText}
                dataNbOverrideKey="navTitle"
                className={`text-[15px] font-semibold tracking-tight ${textClass}`}
                style={buildTextOverrideStyle(navTitleOverrides)}
                onCommit={(nextValue) => (props as any)?.onUpdate?.({ logoText: nextValue })}
                onClick={selectOverrideElement('navTitle')}
              />
            )}
          </a>

          {/* Desktop */}
          <div className={(forceMobile ? 'hidden ' : 'hidden md:flex ') + 'items-center gap-6'}>
            {DesktopMenu}
            {DesktopRight}
          </div>

          {/* Mobile */}
          <div className={(forceMobile ? '' : 'md:hidden ') + 'flex items-center gap-2'}>
            {MobileToggle}
          </div>
        </div>

        {showSectionNav && sectionItems.length ? (
          <div
            className={`${sectionNavSticky ? 'sticky top-0 z-30 ' : ''}border-t ${borderClass}`}
            data-nb-section-nav
            data-nb-section-active-color={sectionActiveColor}
            data-nb-section-inactive-color={sectionInactiveColor}
            data-nb-section-border-color={sectionBorderColor}
          >
            <div className="px-4 py-2 flex items-center gap-3 overflow-x-auto">
              {sectionNavTitle ? (
                <div className={`text-xs font-semibold uppercase tracking-wide ${mutedClass}`}>{sectionNavTitle}</div>
              ) : null}
              <div className="flex items-center gap-2 flex-wrap">
                {sectionItems.map((s) => {
                  const id = String(s.href || '').replace(/^#/, '')
                  const isActive = id && id === activeSection
                  return (
                    <a
                      key={s.id}
                      href={s.href}
                      data-nb-override-key="navLink"
                      onClick={(e) => {
                        selectOverrideElement('navLink')(e)
                        stopNavInEditor(e as any, editorMode)
                      }}
                      data-nb-section-link
                      data-nb-section-id={id}
                      className="px-2 py-1 text-xs font-medium transition"
                      style={{
                        color: isActive ? sectionActiveColor : sectionInactiveColor,
                        borderBottom: isActive ? `2px solid ${sectionBorderColor}` : '2px solid transparent',
                        ...buildTextOverrideStyle(navLinkOverrides),
                      }}
                    >
                      {s.title}
                    </a>
                  )
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* Mobile panel below header */}
        {MobilePanel}
      </div>
    </header>
  )
}
