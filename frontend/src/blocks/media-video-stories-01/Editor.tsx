import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { getVideoEmbedUrl } from '@/blocks/_shared/media/videoEmbed'
import { useEditorStore } from '@store/editorStore'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { mediaVideoStories01Default, type MediaStoryItem } from './data'

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''))
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

export function MediaVideoStories01Editor(props: BlockRenderProps) {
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

  const title = String(d.title ?? mediaVideoStories01Default.title)
  const subtitle = String(d.subtitle ?? mediaVideoStories01Default.subtitle)
  const showTitle = d.showTitle !== false

  const cardWidth = clampNumber(d.cardWidth, mediaVideoStories01Default.cardWidth, 160, 360)
  const gap = clampNumber(d.gap, mediaVideoStories01Default.gap, 8, 40)
  const cardRadius = clampNumber(d.cardRadius, mediaVideoStories01Default.cardRadius, 0, 30)
  const showCaptions = d.showCaptions !== false

  const stories: MediaStoryItem[] = Array.isArray(d.stories) ? d.stories : mediaVideoStories01Default.stories

  const surfaceBg = 'var(--card-color-rgba, rgba(255, 255, 255, 1))'

  return (
    <section className="nb-media-video-stories-01" style={{ background: skin.background, paddingTop, paddingRight, paddingBottom, paddingLeft }}>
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

        <div
          className={
            forceMobile
              ? 'mt-6 flex flex-col'
              : 'mt-6 flex flex-row overflow-x-auto pb-2 snap-x snap-mandatory'
          }
          style={{ gap }}
        >
          {stories.map((item, idx) => {
            const { embedUrl } = getVideoEmbedUrl(item?.url)
            return (
              <div
                key={idx}
                className={
                  forceMobile
                    ? 'border border-light-gray overflow-hidden w-full'
                    : 'border border-light-gray overflow-hidden snap-start w-full sm:w-[var(--nb-story-width)]'
                }
                style={{ borderRadius: cardRadius, backgroundColor: surfaceBg, ['--nb-story-width' as any]: `${cardWidth}px` }}
              >
                <div className="bg-light-gray/30" style={{ aspectRatio: '9 / 16' }}>
                  {embedUrl ? (
                    <iframe
                      className="w-full h-full"
                      src={embedUrl}
                      title={item?.title || 'Видео‑сторис'}
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  ) : (
                    <div className={`w-full h-full flex items-center justify-center text-sm ${skin.toneMutedClass}`} style={skin.mutedStyle || {}}>Проверьте ссылку</div>
                  )}
                </div>

                {showCaptions ? (
                  <div className="p-3">
                    {item?.title ? (
                      <div
                        className={`${skin.toneTitleClass} text-sm font-medium`}
                        style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(itemTitleOverrides) }}
                        onClick={selectOverrideElement('itemTitle')}
                      >
                        {item.title}
                      </div>
                    ) : null}
                    {item?.caption ? (
                      <div
                        className={`${skin.toneMutedClass} mt-1 text-xs`}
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
