import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { getVideoEmbedUrl } from '@/blocks/_shared/media/videoEmbed'
import { useEditorStore } from '@store/editorStore'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { mediaVideoGrid01Default, type MediaVideoItem } from './data'

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''))
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function getGridClass(columns: number, forceMobile: boolean): string {
  if (forceMobile || columns <= 1) return 'grid-cols-1'
  if (columns === 2) return 'grid-cols-1 md:grid-cols-2'
  if (columns === 3) return 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
  return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
}

export function MediaVideoGrid01Editor(props: BlockRenderProps) {
  const { data, layout } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}
  const editorMode = typeof (props as any)?.onUpdate === 'function'
  const canInlineEdit = !!(props as any)?.isSelected && editorMode
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof (props as any)?.onUpdate === 'function') (props as any).onUpdate({ ...d, ...patch })
  }
  const forceMobile = (props as any)?.viewMode === 'mobile'
  const skin = useBlockSkinAuto(d)

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    if (!(props as any)?.blockId) return
    event?.stopPropagation?.()
    setOverrideElement((props as any).blockId, key)
  }

  const elements = getElementOverridesMapByView(d?.overrides, (props as any)?.viewMode)
  const titleOverrides = elements.title || {}
  const subtitleOverrides = elements.subtitle || {}
  const itemTitleOverrides = elements.itemTitle || {}
  const itemSubtitleOverrides = elements.itemSubtitle || {}

  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 64
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 24
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 64
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 24

  const title = String(d.title ?? mediaVideoGrid01Default.title)
  const subtitle = String(d.subtitle ?? mediaVideoGrid01Default.subtitle)
  const showTitle = d.showTitle !== false

  const columns = clampNumber(d.columns, mediaVideoGrid01Default.columns, 1, 4)
  const gap = clampNumber(d.gap, mediaVideoGrid01Default.gap, 8, 48)
  const cardRadius = clampNumber(d.cardRadius, mediaVideoGrid01Default.cardRadius, 0, 30)
  const cardShadow = d.cardShadow !== false
  const showCaptions = d.showCaptions !== false

  const videos: MediaVideoItem[] = Array.isArray(d.videos) ? d.videos : mediaVideoGrid01Default.videos

  const surfaceBg = 'var(--card-color-rgba, rgba(255, 255, 255, 1))'

  return (
    <section className="nb-media-video-grid-01" style={{ background: skin.background, paddingTop, paddingRight, paddingBottom, paddingLeft }}>
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        {showTitle ? (
          <div className="max-w-3xl">
            <EditableText
              miniToolbar
              dataNbOverrideKey="title"
              as="div"
              className={`${skin.toneTitleClass} nb-h1`}
              style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(titleOverrides), ['--nb-font-size' as any]: titleSize }}
              enabled={canInlineEdit}
              value={title}
              onCommit={(nextValue) => onUpdate({ title: nextValue })}
              onClick={selectOverrideElement('title')}
            />
            {subtitle ? (
              <EditableText
                miniToolbar
                dataNbOverrideKey="subtitle"
                as="div"
                className={`${skin.toneMutedClass} nb-h2 mt-2`}
                style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(subtitleOverrides), ['--nb-font-size' as any]: subtitleSize }}
                enabled={canInlineEdit}
                value={subtitle}
                onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
                onClick={selectOverrideElement('subtitle')}
              />
            ) : null}
          </div>
        ) : null}

        <div className={`mt-6 grid ${getGridClass(columns, forceMobile)}`} style={{ gap }}>
          {videos.map((item, idx) => {
            const { embedUrl } = getVideoEmbedUrl(item?.url)
            return (
              <div
                key={idx}
                className={cardShadow
                  ? 'border border-light-gray overflow-hidden min-w-0 shadow-nordic'
                  : 'border border-light-gray overflow-hidden min-w-0'
                }
                style={{ borderRadius: cardRadius, backgroundColor: surfaceBg }}
              >
                <div className="aspect-video bg-light-gray/30">
                  {embedUrl ? (
                    <iframe
                      className="w-full h-full"
                      src={embedUrl}
                      title={item?.title || 'Видео'}
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  ) : (
                    <div className={`w-full h-full flex items-center justify-center text-sm ${skin.toneMutedClass}`} style={skin.mutedStyle || {}}>Проверьте ссылку на видео</div>
                  )}
                </div>

                {showCaptions ? (
                  <div className="p-4">
                    {item?.title ? (
                      <div
                        className={`${skin.toneTitleClass} font-medium`}
                        style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(itemTitleOverrides) }}
                        onClick={selectOverrideElement('itemTitle')}
                      >
                        {item.title}
                      </div>
                    ) : null}
                    {item?.caption ? (
                      <div
                        className={`${skin.toneMutedClass} mt-1 text-sm`}
                        style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(itemSubtitleOverrides) }}
                        onClick={selectOverrideElement('itemSubtitle')}
                      >
                        {item.caption}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
