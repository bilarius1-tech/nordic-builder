import { useMemo } from 'react'
import type { BlockRenderProps, Page } from '@/types'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import NbIcon from '@components/UI/NbIcon'
import { normalizeLink, iconParts } from '@/blocks/_shared/advantages/advantagesShared'
import { useAssetUrlResolver } from '@/utils/useAssetUrlResolver'
import { useEditorStore } from '@/store/editorStore'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { footerMagazine03Default, type FooterColumn } from './data'
import { buildButtonOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { EditableText } from '@/components/EditableText/EditableText'

function hrefForPageSlug(slugRaw: unknown, isHome: boolean) {
  const slug = String(slugRaw || '').trim().replace(/^\/+/, '').replace(/\/+$/g, '')
  if (isHome || slug === '' || slug === 'index') return '/'
  return `/${slug}`
}

export function FooterMagazine03Editor(props: BlockRenderProps) {
  const d: any = props.data || {}
  const resolveUrl = useAssetUrlResolver()
  const skin = useBlockSkinAuto(d)

  const editorMode = typeof (props as any)?.onUpdate === 'function'
  const forceMobile = (props as any)?.viewMode === 'mobile'

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    if (!editorMode) return
    if (!props.blockId) return
    event?.stopPropagation?.()
    setOverrideElement(props.blockId, key)
  }

  const elements = getElementOverridesMapByView(d?.overrides, (props as any)?.viewMode)
  const footerTitleOverrides = elements.footerTitle || {}
  const footerLinkOverrides = elements.footerLink || {}
  const footerTextOverrides = elements.footerText || {}
  const footerButtonOverrides = elements.footerButton || {}

  const storeProject = useEditorStore((s) => s.project)
  const sitePages: Page[] =
    ((props as any)?.sitePages as Page[]) ||
    ((storeProject?.pages as any) || [])

  const pagesItems = useMemo(() => {
    if (d.showPages === false) return []
    const pages = Array.isArray(sitePages) ? sitePages : []
    return pages
      .filter((p: any) => p && p.published !== false)
      .map((p: any, idx: number) => ({
        title: String(p.name || 'Страница').trim() || 'Страница',
        href: hrefForPageSlug(p.slug, idx === 0),
      }))
  }, [sitePages, d.showPages])

  const layout = (props as any)?.layout || {}
  const contentWidth = typeof layout.contentWidth === 'number' ? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
  const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 24
  const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 50
  const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 24

  const logoText = String(d.logoText ?? footerMagazine03Default.logoText)
  const logoImage = String(d.logoImage || '')
  const logoSrc = logoImage ? resolveUrl(logoImage) : ''

  const showImage = d.showImage !== false
  const imageSrcRaw = String(d.imageSrc || footerMagazine03Default.imageSrc || '')
  const imageSrc = imageSrcRaw ? resolveUrl(imageSrcRaw) : ''
  const imageAlt = String(d.imageAlt ?? footerMagazine03Default.imageAlt ?? 'Изображение')

  const showCta = d.showCta !== false
  const ctaText = String(d.ctaText ?? footerMagazine03Default.ctaText)
  const ctaLink = normalizeLink(d.ctaLink ?? footerMagazine03Default.ctaLink)
  const ctaLinkFromOverride = normalizeLink((footerButtonOverrides as any)?.link)
  const ctaEffectiveLink = ctaLinkFromOverride?.href ? ctaLinkFromOverride : ctaLink

  const columns: FooterColumn[] = Array.isArray(d.columns) ? d.columns : footerMagazine03Default.columns

  const showSocials = d.showSocials !== false
  const socials = Array.isArray(d.socials) ? d.socials : footerMagazine03Default.socials

  const showContacts = d.showContacts !== false
  const email = String(d.email ?? footerMagazine03Default.email)
  const phone = String(d.phone ?? footerMagazine03Default.phone)
  const address = String(d.address ?? footerMagazine03Default.address)

  const showBottomBar = d.showBottomBar !== false
  const bottomLeft = String(d.bottomLeft ?? footerMagazine03Default.bottomLeft)
  const bottomRight = String(d.bottomRight ?? footerMagazine03Default.bottomRight)
  const bottomRightLink = normalizeLink(d.bottomRightLink ?? footerMagazine03Default.bottomRightLink)

  const textClass = skin.tone === 'light' ? 'text-white' : 'text-night'
  const mutedClass = skin.tone === 'light' ? 'text-white/75' : 'text-slate'
  const borderClass = skin.tone === 'light' ? 'border-white/10' : 'border-light-gray'

  return (
    <footer className="nb-footer-magazine-03" style={{ background: skin.background, paddingTop, paddingRight, paddingBottom, paddingLeft }}>
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className={forceMobile ? 'flex flex-col gap-6 items-start' : 'flex flex-col gap-6 items-start lg:flex-row lg:items-center lg:justify-between'}>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              {d.showLogo !== false ? (
                logoSrc ? (
                  <img
                    src={logoSrc}
                    alt="logo"
                    className="h-9 w-auto"
                    data-nb-media-kind="image"
                    data-nb-media-path="logoImage"
                    data-nb-override-key="footerTitle"
                    onClick={selectOverrideElement('footerTitle')}
                  />
                ) : (
                  <EditableText
                    miniToolbar
                    as="div"
                    enabled={editorMode}
                    value={logoText}
                    dataNbOverrideKey="footerTitle"
                    className={`${textClass} font-semibold text-xl`}
                    style={buildTextOverrideStyle(footerTitleOverrides)}
                    onCommit={(nextValue) => (props as any)?.onUpdate?.({ logoText: nextValue })}
                    onClick={selectOverrideElement('footerTitle')}
                  />
                )
              ) : null}
            </div>

            {d.description ? (
              <EditableText
                miniToolbar
                as="div"
                enabled={editorMode}
                multiline
                value={String(d.description)}
                dataNbOverrideKey="footerText"
                className={`${mutedClass} text-sm leading-relaxed max-w-xl`}
                style={buildTextOverrideStyle(footerTextOverrides)}
                onCommit={(nextValue) => (props as any)?.onUpdate?.({ description: nextValue })}
                onClick={selectOverrideElement('footerText')}
              />
            ) : null}

            {showCta && ctaEffectiveLink?.href ? (
              <a
                href={ctaEffectiveLink.href}
                target={ctaEffectiveLink.target}
                rel={ctaEffectiveLink.target === '_blank' ? 'noopener noreferrer' : undefined}
                data-nb-override-key="footerButton"
                onClick={(e) => {
                  selectOverrideElement('footerButton')(e)
                  stopNavInEditor(e as any, editorMode)
                }}
                className="nb-cta global-button inline-flex items-center"
                style={buildButtonOverrideStyle(footerButtonOverrides)}
              >
                {ctaText}
                <span className="ml-2">→</span>
              </a>
            ) : null}
          </div>

          {showImage && imageSrc ? (
            <div className={forceMobile ? 'w-full' : 'w-[280px]'}>
              <div className={`rounded-2xl border ${borderClass} overflow-hidden shadow-nordic`}
                style={{ background: skin.tone === 'light' ? 'rgba(255,255,255,0.08)' : '#ffffff' }}
              >
                <img
                  src={imageSrc}
                  alt={imageAlt}
                  className="w-full h-36 object-cover"
                  data-nb-media-kind="image"
                  data-nb-media-path="imageSrc"
                />
              </div>
            </div>
          ) : null}

          {showSocials && socials.length ? (
            <div className="flex items-center gap-2">
              {socials.map((s: any, idx: number) => {
                const link = normalizeLink(s?.link)
                const icon = iconParts(s?.icon, skin.tone === 'light' ? '#FFFFFF' : '#0B1220')
                return link.href ? (
                  <a
                    key={idx}
                    href={link.href}
                    target={link.target}
                    rel={link.target === '_blank' ? 'noopener noreferrer' : undefined}
                    onClick={(e) => stopNavInEditor(e as any, editorMode)}
                    data-nb-media-kind="icon"
                    data-nb-media-path={`socials.${idx}.icon`}
                    className={`h-9 w-9 rounded-full border ${borderClass} grid place-items-center transition hover:opacity-80`}
                  >
                    {icon.className ? <NbIcon icon={icon.className} style={{ color: icon.color }} /> : null}
                  </a>
                ) : null
              })}
            </div>
          ) : null}
        </div>

        <div className={forceMobile ? 'mt-8 grid grid-cols-1 gap-6' : 'mt-10 grid grid-cols-1 lg:grid-cols-3 gap-8'}>
          {d.showPages !== false ? (
            <div className="min-w-0">
              <div
                className={`${textClass} font-semibold mb-3`}
                style={buildTextOverrideStyle(footerTitleOverrides)}
                data-nb-override-key="footerTitle"
                onClick={selectOverrideElement('footerTitle')}
              >
                {String(d.pagesTitle ?? footerMagazine03Default.pagesTitle)}
              </div>
              <div className="flex flex-wrap gap-3">
                {pagesItems.map((p) => (
                  <a
                    key={p.href + p.title}
                    href={p.href}
                    data-nb-override-key="footerLink"
                    onClick={(e) => {
                      selectOverrideElement('footerLink')(e)
                      stopNavInEditor(e as any, editorMode)
                    }}
                    className={`${mutedClass} text-sm hover:${textClass} transition`}
                    style={buildTextOverrideStyle(footerLinkOverrides)}
                  >
                    {p.title}
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          <div className={forceMobile ? 'grid grid-cols-1 gap-6' : 'grid grid-cols-2 gap-6'}>
            {columns.map((col, idx) => (
              <div key={idx} className="min-w-0">
                {col?.title ? (
                  <div className={`${textClass} font-semibold mb-3`} style={buildTextOverrideStyle(footerTitleOverrides)} onClick={selectOverrideElement('footerTitle')}>
                    {col.title}
                  </div>
                ) : null}
                <div className="space-y-2">
                  {(col?.links || []).map((linkItem: any, linkIdx: number) => {
                    const label = String(linkItem?.label || '').trim()
                    const link = normalizeLink(linkItem?.link)
                    if (!label || !link.href) return null
                    return (
                      <a
                        key={label + linkIdx}
                        href={link.href}
                        target={link.target}
                        rel={link.target === '_blank' ? 'noopener noreferrer' : undefined}
                        data-nb-override-key="footerLink"
                        onClick={(e) => {
                          selectOverrideElement('footerLink')(e)
                          stopNavInEditor(e as any, editorMode)
                        }}
                        className={`${mutedClass} text-sm hover:${textClass} transition block`}
                        style={buildTextOverrideStyle(footerLinkOverrides)}
                      >
                        {label}
                      </a>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          {showContacts ? (
            <div className="min-w-0">
              <div className={`${textClass} font-semibold mb-3`} style={buildTextOverrideStyle(footerTitleOverrides)} onClick={selectOverrideElement('footerTitle')}>
                Контакты
              </div>
              <div className="space-y-2 text-sm">
                {email ? <div className={mutedClass} style={buildTextOverrideStyle(footerTextOverrides)} data-nb-override-key="footerText" onClick={selectOverrideElement('footerText')}>{email}</div> : null}
                {phone ? <div className={mutedClass} style={buildTextOverrideStyle(footerTextOverrides)} data-nb-override-key="footerText" onClick={selectOverrideElement('footerText')}>{phone}</div> : null}
                {address ? <div className={mutedClass} style={buildTextOverrideStyle(footerTextOverrides)} data-nb-override-key="footerText" onClick={selectOverrideElement('footerText')}>{address}</div> : null}
              </div>
            </div>
          ) : null}
        </div>

        {showBottomBar ? (
          <div className={`mt-10 pt-4 border-t ${borderClass} flex flex-col md:flex-row gap-3 md:items-center md:justify-between text-xs ${mutedClass}`}>
            <EditableText
              miniToolbar
              as="div"
              enabled={editorMode}
              value={bottomLeft}
              dataNbOverrideKey="footerText"
              style={buildTextOverrideStyle(footerTextOverrides)}
              onCommit={(nextValue) => (props as any)?.onUpdate?.({ bottomLeft: nextValue })}
              onClick={selectOverrideElement('footerText')}
            />
            {bottomRight ? (
              bottomRightLink?.href ? (
                <a
                  href={bottomRightLink.href}
                  target={bottomRightLink.target}
                  rel={bottomRightLink.target === '_blank' ? 'noopener noreferrer' : undefined}
                  data-nb-override-key="footerLink"
                  onClick={(e) => {
                    selectOverrideElement('footerLink')(e)
                    stopNavInEditor(e as any, editorMode)
                  }}
                  className={`hover:${textClass} transition`}
                  style={buildTextOverrideStyle(footerLinkOverrides)}
                >
                  {editorMode ? (
                    <EditableText
                      miniToolbar
                      as="span"
                      enabled
                      value={bottomRight}
                      dataNbOverrideKey="footerLink"
                      onCommit={(nextValue) => (props as any)?.onUpdate?.({ bottomRight: nextValue })}
                      onClick={selectOverrideElement('footerLink')}
                    />
                  ) : (
                    bottomRight
                  )}
                </a>
              ) : (
                <EditableText
                  miniToolbar
                  as="div"
                  enabled={editorMode}
                  value={bottomRight}
                  dataNbOverrideKey="footerText"
                  style={buildTextOverrideStyle(footerTextOverrides)}
                  onCommit={(nextValue) => (props as any)?.onUpdate?.({ bottomRight: nextValue })}
                  onClick={selectOverrideElement('footerText')}
                />
              )
            ) : null}
          </div>
        ) : null}
      </div>
    </footer>
  )
}
