import type { Page, Project } from '@/types'
import { NodeRendererTree } from '@/nodes/NodeRenderer'
import { blockRegistry } from '@core/BlockRegistry'
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'
import { SectionBackgroundMediaLayer } from '@/blocks/_shared/SectionBackgroundMediaLayer'
import { resolveBlockRuntimeData } from '@/content-binding/runtime'

function getBlockVisibilityFlags(block: any) {
  const legacyVisible = block?.visible !== false
  const v = block?.visibility
  const desktopVisible = typeof v?.desktop === 'boolean' ? v.desktop : legacyVisible
  const mobileVisible = typeof v?.mobile === 'boolean' ? v.mobile : legacyVisible
  return {
    desktop: desktopVisible,
    mobile: mobileVisible,
    any: desktopVisible || mobileVisible,
  }
}

function cssEscapeAttrValue(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

function toFiniteNumber(value: unknown) {
  const n = typeof value === 'number' ? value : value != null ? Number(value) : NaN
  return Number.isFinite(n) ? n : undefined
}

function buildMobileLayoutOverridesCss(blocks: any[], maxWidthPx = 1024, opts?: { dualVariants?: boolean }) {
  const rules: string[] = []

  for (const block of blocks) {
    const mobile = block?.layout?.mobile
    if (!mobile) continue

    const blockId = String(block?.id || '').trim()
    if (!blockId) continue
    const escId = cssEscapeAttrValue(blockId)

    const minHeight = toFiniteNumber(mobile?.minHeight)
    if (minHeight != null && minHeight > 0) {
      rules.push(`[data-block-id="${escId}"]{min-height:${Math.round(minHeight)}px!important;}`)
    }

    const paddingTop = toFiniteNumber(mobile?.paddingTop)
    const paddingRight = toFiniteNumber(mobile?.paddingRight)
    const paddingBottom = toFiniteNumber(mobile?.paddingBottom)
    const paddingLeft = toFiniteNumber(mobile?.paddingLeft)

    const paddingDecls: string[] = []
    if (paddingTop != null && paddingTop >= 0) paddingDecls.push(`padding-top:${Math.round(paddingTop)}px!important;`)
    if (paddingRight != null && paddingRight >= 0) paddingDecls.push(`padding-right:${Math.round(paddingRight)}px!important;`)
    if (paddingBottom != null && paddingBottom >= 0) paddingDecls.push(`padding-bottom:${Math.round(paddingBottom)}px!important;`)
    if (paddingLeft != null && paddingLeft >= 0) paddingDecls.push(`padding-left:${Math.round(paddingLeft)}px!important;`)

    if (paddingDecls.length > 0) {
      // Assumption/contract: most blocks render a single root container (typically <section>) as the first child.
      // We override its paddings via CSS so exported pages respect `layout.mobile.*`.
      // When dualVariants are enabled, the first child is a wrapper; target the mobile variant root.
      const prefix = opts?.dualVariants ? `[data-block-id="${escId}"] .nb-export-mobile` : `[data-block-id="${escId}"]`
      rules.push(`${prefix}>:first-child{${paddingDecls.join('')}}`)
    }
  }

  if (rules.length === 0) return ''
  return `@media (max-width:${Math.max(0, Math.round(maxWidthPx))}px){${rules.join('')}}`
}

function sanitizeAnchor(anchor: unknown) {
  const v = String(anchor || '').trim()
  if (!v) return ''
  return v.replace(/[^a-zA-Z0-9\-_:.]/g, '')
}

function buildEffectiveLayout(layout: any, viewMode: 'desktop' | 'mobile') {
  const l = layout || {}
  const isMobile = viewMode === 'mobile'

  const basePaddingTop = Array.isArray(l.padding) ? l.padding[0] : (l.paddingTop ?? 80)
  const basePaddingRight = Array.isArray(l.padding) ? l.padding[1] : (l.paddingRight ?? 20)
  const basePaddingBottom = Array.isArray(l.padding) ? l.padding[2] : (l.paddingBottom ?? 80)
  const basePaddingLeft = Array.isArray(l.padding) ? l.padding[3] : (l.paddingLeft ?? 20)

  const paddingTop = isMobile && l.mobile?.paddingTop !== undefined ? l.mobile.paddingTop : basePaddingTop
  const paddingRight = isMobile && l.mobile?.paddingRight !== undefined ? l.mobile.paddingRight : basePaddingRight
  const paddingBottom = isMobile && l.mobile?.paddingBottom !== undefined ? l.mobile.paddingBottom : basePaddingBottom
  const paddingLeft = isMobile && l.mobile?.paddingLeft !== undefined ? l.mobile.paddingLeft : basePaddingLeft

  const baseMinHeight = l.minHeight
  const minHeight = isMobile && l.mobile?.minHeight !== undefined ? l.mobile.minHeight : baseMinHeight

  return {
    ...l,
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  }
}

function cssMinHeightFromLayout(layout: any) {
  const unit = String(layout?.heightUnit || 'px')
  const raw = layout?.minHeight
  const n = typeof raw === 'number' ? raw : raw != null ? Number(raw) : NaN

  if (unit === 'auto') return undefined
  if (!Number.isFinite(n) || n <= 0) return undefined
  return unit === 'vh' ? `${n}vh` : n
}

export async function renderPageBodyHtml({
  project,
  page,
  globalHeaderBlock,
  globalFooterBlock,
  sitePages,
  viewMode = 'desktop',
  responsiveVariants = 'single',
}: {
  project?: Project
  page: Page
  globalHeaderBlock?: any
  globalFooterBlock?: any
  sitePages?: Page[]
  viewMode?: 'desktop' | 'mobile'
  responsiveVariants?: 'single' | 'dual'
}) {
  const blocks = Array.isArray((page as any)?.blocks) ? (page as any).blocks : []
  const visibleBlocks = blocks.filter((b: any) => getBlockVisibilityFlags(b).any)

  const header = globalHeaderBlock && getBlockVisibilityFlags(globalHeaderBlock).any ? globalHeaderBlock : null
  const footer = globalFooterBlock && getBlockVisibilityFlags(globalFooterBlock).any ? globalFooterBlock : null
  const visibleAllBlocks = header
    ? [...(footer ? [header, ...visibleBlocks, footer] : [header, ...visibleBlocks])]
    : footer
      ? [...visibleBlocks, footer]
      : visibleBlocks

  const rawTypes: string[] = visibleAllBlocks.map((b: any) => String(b?.type || '').trim())
  const types: string[] = Array.from(new Set(rawTypes.filter((t) => t.length > 0)))
  await Promise.all(types.map((t) => blockRegistry.loadBlock(t)))
  const runtimeResolutionByBlockId = new Map<string, Awaited<ReturnType<typeof resolveBlockRuntimeData>>>()
  await Promise.all(
    visibleAllBlocks.map(async (block: any) => {
      try {
        runtimeResolutionByBlockId.set(block.id, await resolveBlockRuntimeData(block))
      } catch {
        // ignore and fall back to local block data
      }
    }),
  )

  const effects: any = (project as any)?.globalDesign?.effects || {}
  const revealOnScroll = effects?.revealOnScroll === true
  const revealStyle = String(effects?.revealStyle || 'fade-up')
  const revealEnabled = revealOnScroll && revealStyle !== 'none'
  const revealDistancePxRaw = typeof effects?.revealDistancePx === 'number' ? Number(effects.revealDistancePx) : undefined
  const revealDistancePx = revealDistancePxRaw != null && Number.isFinite(revealDistancePxRaw)
    ? String(Math.max(0, Math.min(60, Math.round(revealDistancePxRaw))))
    : undefined
  const revealStaggerMsRaw = typeof effects?.revealStaggerMs === 'number' ? Number(effects.revealStaggerMs) : undefined
  const revealStaggerMs = revealStaggerMsRaw != null && Number.isFinite(revealStaggerMsRaw)
    ? Math.max(0, Math.min(300, Math.round(revealStaggerMsRaw)))
    : undefined

  // Exported HTML should stay responsive. Even if we render in desktop mode,
  // we still emit CSS overrides for `layout.mobile.*` so mobile paddings/minHeight apply on small viewports.
  const dualVariants = responsiveVariants === 'dual'
  const blocksForMobileCss = header ? visibleAllBlocks.filter((b: any) => b !== header) : visibleAllBlocks
  const mobileMaxWidthPx = 1024
  const mobileLayoutOverridesCss = buildMobileLayoutOverridesCss(blocksForMobileCss, mobileMaxWidthPx, { dualVariants })

  const { renderToStaticMarkup } = await import('react-dom/server')
  let revealIndex = 0

  const html = renderToStaticMarkup(
    <div className="nb-page">
      {dualVariants ? (
        <style
          dangerouslySetInnerHTML={{
            __html:
              `.nb-export-desktop{display:block;}.nb-export-mobile{display:none;}@media (max-width:${mobileMaxWidthPx}px){.nb-export-desktop{display:none!important;}.nb-export-mobile{display:block!important;}}`,
          }}
        />
      ) : null}
      <style
        dangerouslySetInnerHTML={{
          __html: `@media (min-width:${mobileMaxWidthPx + 1}px){[data-nb-hide-desktop="1"]{display:none!important;}}@media (max-width:${mobileMaxWidthPx}px){[data-nb-hide-mobile="1"]{display:none!important;}}`,
        }}
      />
      {mobileLayoutOverridesCss ? (
        <style dangerouslySetInnerHTML={{ __html: mobileLayoutOverridesCss }} />
      ) : null}
      {visibleAllBlocks.map((block: any) => {
        const runtimeResolution = runtimeResolutionByBlockId.get(block.id)
        if (runtimeResolution?.shouldHide) return null

        const def: any = blockRegistry.getBlock(block.type)
        const EditorComponent = def?.Editor || def?.EditorComponent
        const hasNodes = typeof def?.toNodes === 'function'

        if (!EditorComponent && !hasNodes) {
          return (
            <div key={block.id} className="p-6 bg-red-50 border border-red-200 text-red-700 rounded">
              Неизвестный блок: {String(block?.type || '')}
            </div>
          )
        }

        const effectiveLayoutDesktop = buildEffectiveLayout(block.layout, 'desktop')
        const effectiveLayoutMobile = buildEffectiveLayout(block.layout, 'mobile')
        const effectiveLayout = dualVariants ? effectiveLayoutDesktop : buildEffectiveLayout(block.layout, viewMode)
        const anchor = sanitizeAnchor(block.anchor)
        const runtimeData = runtimeResolution?.data || block?.data || {}
        const bindingState = runtimeResolution?.bindingState

        const cardSurface = computeCardSurfaceStyle(runtimeData)

        const isHeader = !!header && block === header
        const isFooter = !!footer && block === footer

        const visibility = getBlockVisibilityFlags(block)
        const visibilityAttrs: Record<string, string> = {}
        if (!visibility.desktop) visibilityAttrs['data-nb-hide-desktop'] = '1'
        if (!visibility.mobile) visibilityAttrs['data-nb-hide-mobile'] = '1'

        // IMPORTANT: For a global sticky header to actually stick across the whole page,
        // it must not be wrapped by a short container that ends right after the header.
        // Otherwise `position: sticky` is constrained by that wrapper and won't work.
        const commonPropsBase: any = {
          key: block.id,
          data: runtimeData,
          resolvedData: runtimeData,
          bindingState,
          block,
          blockId: block.id,
          project,
          isSelected: false,
        }

        const commonProps: any = {
          ...commonPropsBase,
          layout: effectiveLayout,
          viewMode,
        }

        const commonPropsDesktop: any = {
          ...commonPropsBase,
          layout: effectiveLayoutDesktop,
          viewMode: 'desktop',
        }

        const commonPropsMobile: any = {
          ...commonPropsBase,
          layout: effectiveLayoutMobile,
          viewMode: 'mobile',
        }

        const headerProps: any = {
          ...(dualVariants ? commonPropsDesktop : commonProps),
          sitePages: sitePages || [],
          currentPageId: (page as any)?.id,
          pageBlocks: (page as any)?.blocks || [],
        }

        const footerPropsDesktop: any = {
          ...commonPropsDesktop,
          ...(isFooter ? { sitePages: sitePages || [], currentPageId: (page as any)?.id } : {}),
        }

        const footerPropsMobile: any = {
          ...commonPropsMobile,
          ...(isFooter ? { sitePages: sitePages || [], currentPageId: (page as any)?.id } : {}),
        }

        const footerProps: any = dualVariants ? footerPropsDesktop : {
          ...commonProps,
          ...(isFooter ? { sitePages: sitePages || [], currentPageId: (page as any)?.id } : {}),
        }

        const renderContent = (renderProps: any) => {
          if (hasNodes) {
            return (
              <NodeRendererTree
                nodes={def.toNodes(renderProps)}
                props={renderProps}
                ctx={{ mode: 'export', viewMode: renderProps?.viewMode ?? viewMode, editable: false }}
              />
            )
          }

          return <EditorComponent {...renderProps} />
        }

        if (isHeader) {
          // Preserve sticky header behavior: do not wrap in a box.
          // Use display:contents wrapper so we can still attach data attributes.
          return (
            <div key={block.id} data-block-id={block.id} style={{ display: 'contents' } as any} {...visibilityAttrs}>
              {renderContent(headerProps)}
            </div>
          )
        }

        const hasVideoBg =
          String((runtimeData as any)?.backgroundMode || '').trim() === 'video' &&
          !!String((runtimeData as any)?.sectionBgVideoSrc || '').trim()

        const revealAttrs: Record<string, string> = {}
        if (revealEnabled) {
          revealAttrs['data-nb-reveal'] = '1'
          revealAttrs['data-nb-reveal-style'] = revealStyle
          if (revealDistancePx) revealAttrs['data-nb-reveal-distance'] = revealDistancePx
          if (revealStaggerMs && revealStaggerMs > 0) {
            revealAttrs['data-nb-reveal-index'] = String(revealIndex)
            revealIndex += 1
          }
        }

        return (
          <div
            key={block.id}
            data-block-id={block.id}
            data-nb-card-bg={cardSurface.dataNbCardBg}
            {...visibilityAttrs}
            {...revealAttrs}
            id={anchor || undefined}
            style={{ position: hasVideoBg ? 'relative' : undefined, minHeight: cssMinHeightFromLayout(effectiveLayout), ...cardSurface.cssVars }}
          >
            {hasVideoBg ? <SectionBackgroundMediaLayer data={runtimeData} /> : null}
            <div style={hasVideoBg ? ({ position: 'relative', zIndex: 1 } as any) : undefined}>
              {dualVariants ? (
                <>
                  <div className="nb-export-desktop">{renderContent(footerPropsDesktop)}</div>
                  <div className="nb-export-mobile">{renderContent(footerPropsMobile)}</div>
                </>
              ) : (
                renderContent(footerProps)
              )}
            </div>
          </div>
        )
      })}
    </div>
  )

  // Убираем любые следы inline-редактирования/выделения
  return String(html)
    .replace(/\scontenteditable=("|')?[^\s>]*\1?/gi, '')
    .replace(/\sdata-element-id=("|')[^"']*("|')/gi, '')
}
