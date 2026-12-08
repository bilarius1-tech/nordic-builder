import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'
import { getVideoEmbedUrl } from '@/blocks/_shared/media/videoEmbed'
import { useEditorStore } from '@store/editorStore'
import { buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { mediaVideoSpotlight01Default, type MediaSpotlightPoint } from './data'

export function MediaVideoSpotlight01Editor(props: BlockRenderProps) {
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
  const bodyOverrides = elements.body || {}
  const itemTextOverrides = elements.itemText || {}

  const { titleSize, subtitleSize } = resolveHeroTypography(d, { forceMobile })

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 72
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 24
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 72
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 24

  const title = String(d.title ?? mediaVideoSpotlight01Default.title)
  const subtitle = String(d.subtitle ?? mediaVideoSpotlight01Default.subtitle)
  const body = String(d.body ?? mediaVideoSpotlight01Default.body)
  const showTitle = d.showTitle !== false

  const points: MediaSpotlightPoint[] = Array.isArray(d.points) ? d.points : mediaVideoSpotlight01Default.points

  const { embedUrl } = getVideoEmbedUrl(d.videoUrl ?? mediaVideoSpotlight01Default.videoUrl)

  const surfaceBg = 'var(--card-color-rgba, rgba(255, 255, 255, 1))'

  return (
    <section className="nb-media-video-spotlight-01" style={{ background: skin.background, paddingTop, paddingRight, paddingBottom, paddingLeft }}>
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        <div className={forceMobile ? 'grid grid-cols-1 gap-10 items-center' : 'grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-10 items-center'}>
          <div>
            {showTitle ? (
              <div>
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

            {body ? (
              <EditableText
                miniToolbar
                dataNbOverrideKey="body"
                as="div"
                className={`${skin.toneMutedClass} mt-5 leading-relaxed`}
                style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(bodyOverrides) }}
                enabled={canInlineEdit}
                value={body}
                multiline
                onCommit={(nextValue) => onUpdate({ body: nextValue })}
                onClick={selectOverrideElement('body')}
              />
            ) : null}

            {points.length ? (
              <ul className="mt-6 space-y-2">
                {points.map((point, idx) => (
                  <li
                    key={idx}
                    className={`${skin.toneMutedClass} flex items-start gap-2`}
                    style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(itemTextOverrides) }}
                    data-nb-override-key="itemText"
                    onClick={selectOverrideElement('itemText')}
                  >
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                    <EditableText
                      miniToolbar
                      dataNbOverrideKey="itemText"
                      as="span"
                      enabled={canInlineEdit}
                      value={String(point?.text || '')}
                      onCommit={(nextValue) => {
                        const next = (Array.isArray(d.points) ? d.points : mediaVideoSpotlight01Default.points).map((p: any) => ({ ...p }))
                        if (!next[idx]) return
                        next[idx].text = nextValue
                        onUpdate({ points: next })
                      }}
                      onClick={selectOverrideElement('itemText')}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="nb-media border border-light-gray shadow-nordic" style={{ backgroundColor: surfaceBg }}>
            <div className="aspect-video bg-light-gray/30">
              {embedUrl ? (
                <iframe
                  className="w-full h-full"
                  src={embedUrl}
                  title="Видео"
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <div className={`w-full h-full flex items-center justify-center text-sm ${skin.toneMutedClass}`} style={skin.mutedStyle || {}}>Проверьте ссылку на видео</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
