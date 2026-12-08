import { useMemo, useState } from 'react'
import type { BlockRenderProps, Page } from '@/types'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import { useEditorStore } from '@store/editorStore'
import { normalizeLink } from '@/utils/linkContract'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import NbIcon from '@components/UI/NbIcon'
import { EditableText } from '@/components/EditableText/EditableText'

function hrefForPageSlug(slugRaw: unknown, isHome: boolean) {
  const slug = String(slugRaw || '')
    .trim()
    .replace(/^\/+/, '')
    .replace(/\/+$/g, '')
  if (isHome || slug === '' || slug === 'index') return '/'
  return `/${slug}`
}

type MenuItem = {
  title: string
  href: string
  target?: '_self' | '_blank'
  children?: Array<{ title: string; href: string; target?: '_self' | '_blank' }>
}

type MenuItemWithMeta = MenuItem & { __src: 'page' | 'extra'; __extraIndex: number }

export function MenuMagazine02Editor(props: BlockRenderProps) {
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

  const sitePages: Page[] = ((props as any)?.sitePages as Page[]) || ((storeProject?.pages as any) || [])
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

        return { title, href, target, children: children.length ? children : undefined } satisfies MenuItem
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

  const items: MenuItemWithMeta[] = useMemo(
    () => [
      ...pagesItems.map((it) => ({ ...it, __src: 'page' as const, __extraIndex: -1 })),
      ...extraItems.map((it, extraIndex) => ({ ...it, __src: 'extra' as const, __extraIndex: extraIndex })),
    ],
    [pagesItems, extraItems]
  )

  const skin = useBlockSkinAuto(d)
  const layout = (props as any)?.layout || {}
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 0
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 0
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 0
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 0

  const sticky = d.sticky !== false
  const radius = Math.max(0, Math.min(999, parseInt(String(d.itemRadius ?? '12'), 10) || 0))
  const menuFontSize = Math.max(10, Math.min(24, parseInt(String(d.menuItemFontSize ?? '14'), 10) || 14))

  const bg = skin.background
  const bgStyle: React.CSSProperties = {
    ...(bg === 'transparent' ? {} : { background: bg }),
  }

  const borderClass = skin.tone === 'light' ? 'border-white/10' : 'border-light-gray'
  const textClass = skin.tone === 'light' ? 'text-white' : 'text-night'
  const mutedClass = skin.tone === 'light' ? 'text-white/80' : 'text-slate'

  const [mobileOpen, setMobileOpen] = useState(false)
  const menuId = String((props as any)?.blockId || 'menu')

  const showSeparators = d.showMenuSeparators !== false
  const separatorStyle = String(d.menuSeparatorStyle || 'dot')
  const separatorColor = skin.tone === 'light' ? 'rgba(255,255,255,0.35)' : 'rgba(11,18,32,0.28)'

  const logoImage = String(d.logoImage || '').trim()
  const logoSrc = logoImage ? resolveUrl(logoImage) : ''
  const logoText = String(d.logoText || '').trim() || 'Logo'

  const currentSlug = useMemo(() => {
    const pages = Array.isArray(sitePages) ? sitePages : []
    const current = pages.find((p: any) => p?.id === currentPageId)
    const idx = pages.findIndex((p: any) => p?.id === currentPageId)
    const isHome = idx === 0
    return hrefForPageSlug(current?.slug, isHome)
  }, [sitePages, currentPageId])

  const DesktopLink = ({ it }: { it: MenuItemWithMeta }) => {
    const isActive = it.href === currentSlug
    const canEditTitle = editorMode && it.__src === 'extra' && it.__extraIndex >= 0
    return (
      <div className="relative group">
        <a
          href={it.href}
          target={it.target}
          rel={it.target === '_blank' ? 'noopener noreferrer' : undefined}
          data-nb-override-key="navLink"
          className={
            'px-3 py-2 font-semibold uppercase tracking-[0.16em] transition font-heading ' +
            (isActive ? textClass : mutedClass + ' hover:' + textClass)
          }
          style={{
            fontSize: menuFontSize,
            borderBottom: isActive
              ? `2px solid ${skin.tone === 'light' ? 'rgba(255,255,255,0.45)' : 'rgba(11,18,32,0.28)'}`
              : undefined,
            ...buildTextOverrideStyle(navLinkOverrides),
          }}
          onClick={(e) => {
            selectOverrideElement('navLink')(e)
            stopNavInEditor(e as any, editorMode)
          }}
        >
          {canEditTitle ? (
            <EditableText
              miniToolbar
              as="span"
              enabled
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
          <div className="absolute left-0 top-full pt-2 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition">
            <div
              className={`nb-surface min-w-[220px] border ${borderClass} shadow-nordic-lg overflow-hidden`}
              style={{
                backgroundColor: skin.tone === 'light' ? 'rgba(17, 24, 39, 0.85)' : 'rgba(255,255,255,0.98)',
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
                        miniToolbar
                        as="span"
                        enabled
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

  const MobileToggle = (
    <div className={forceMobile ? '' : 'md:hidden'}>
      <button
        type="button"
        data-nb-menu-toggle={menuId}
        aria-controls={`nb-menu-${menuId}`}
        aria-expanded={mobileOpen ? 'true' : 'false'}
        onClick={() => setMobileOpen((v) => !v)}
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
            {items.map((it, idx) => (
              <div key={it.href + it.title} className="py-1 group">
                <a
                  href={it.href}
                  data-nb-override-key="navLink"
                  onClick={(e) => {
                    selectOverrideElement('navLink')(e)
                    stopNavInEditor(e as any, editorMode)
                  }}
                  className={`block px-3 py-2 rounded-xl font-semibold uppercase tracking-[0.16em] font-heading ${it.href === currentSlug ? textClass : mutedClass} hover:${textClass} transition`}
                  style={{ fontSize: menuFontSize, ...buildTextOverrideStyle(navLinkOverrides) }}
                >
                  {editorMode && it.__src === 'extra' && it.__extraIndex >= 0 ? (
                    <EditableText
                      miniToolbar
                      as="span"
                      enabled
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
                            miniToolbar
                            as="span"
                            enabled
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

                {showSeparators && idx < items.length - 1 ? (
                  separatorStyle === 'line' ? (
                    <div
                      className="mx-3 my-2 h-px opacity-40 group-hover:opacity-80 transition-opacity"
                      style={{ backgroundColor: separatorColor }}
                      aria-hidden="true"
                    />
                  ) : (
                    <div className="mx-3 my-2 flex items-center justify-center gap-1 opacity-45 group-hover:opacity-90 transition-opacity" aria-hidden="true">
                      <span style={{ width: 3, height: 3, backgroundColor: separatorColor, borderRadius: 999 }} />
                      <span style={{ width: 3, height: 3, backgroundColor: separatorColor, borderRadius: 999 }} />
                      <span style={{ width: 3, height: 3, backgroundColor: separatorColor, borderRadius: 999 }} />
                    </div>
                  )
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )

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
        <div className="px-4 py-3">
          {/* Row 1: centered logo, burger on the right (mobile) */}
          <div className="relative flex items-center justify-center">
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
                  miniToolbar
                  as="div"
                  enabled={editorMode}
                  value={logoText}
                  dataNbOverrideKey="navTitle"
                  className={`text-[16px] font-semibold tracking-[0.12em] uppercase ${textClass} font-heading`}
                  style={buildTextOverrideStyle(navTitleOverrides)}
                  onCommit={(nextValue) => (props as any)?.onUpdate?.({ logoText: nextValue })}
                  onClick={selectOverrideElement('navTitle')}
                />
              )}
            </a>

                <div className={`absolute right-0 ${forceMobile ? '' : 'md:hidden'}`}>{MobileToggle}</div>
          </div>

          {/* Row 2: nav below logo (desktop) */}
          {forceMobile ? null : (
            <nav className="mt-3 hidden md:flex items-center justify-center gap-1">
              {items.map((it, idx) => (
                <div key={it.href + it.title} className="flex items-center group">
                  <DesktopLink it={it} />
                  {showSeparators && idx < items.length - 1 ? (
                    separatorStyle === 'line' ? (
                      <span
                        className="mx-2 opacity-45 group-hover:opacity-90 transition-opacity"
                        style={{ width: 1, height: 14, backgroundColor: separatorColor, borderRadius: 999 }}
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className="mx-2 opacity-45 group-hover:opacity-90 transition-opacity"
                        style={{ width: 4, height: 4, backgroundColor: separatorColor, borderRadius: 999 }}
                        aria-hidden="true"
                      />
                    )
                  ) : null}
                </div>
              ))}
            </nav>
          )}

          {/* Mobile panel renders below */}
          {MobilePanel}
        </div>
      </div>
    </header>
  )
}
