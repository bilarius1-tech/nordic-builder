import { useMemo } from 'react'

import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { useEditorStore } from '@store/editorStore'
import { buildSurfaceOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { dividerMarquee01Default } from './data'

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''))
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function sizeClamp(size: number): string {
  const min = Math.round(size * 0.7)
  const max = Math.round(size * 1.12)
  return `clamp(${min}px, ${size}px, ${max}px)`
}

export function DividerMarquee01Editor(props: BlockRenderProps) {
  const { data, layout, blockId } = props as BlockRenderProps
  const d: any = data || {}
  const l: any = layout || {}

  const canInlineEdit = !!(props as any)?.isSelected && typeof (props as any)?.onUpdate === 'function'
  const onUpdateBlock = (patch: Record<string, any>) => {
    if (typeof (props as any)?.onUpdate === 'function') (props as any).onUpdate({ ...d, ...patch })
  }

  // Backward-compat: old versions stored background image in ad-hoc fields.
  // New versions use unified section background foundation fields.
  const skinData = useMemo(() => {
    if (!d || typeof d !== 'object') return d

    const hasUnified =
      Object.prototype.hasOwnProperty.call(d, 'backgroundToken') ||
      Object.prototype.hasOwnProperty.call(d, 'backgroundMode') ||
      Object.prototype.hasOwnProperty.call(d, 'sectionBgImage') ||
      Object.prototype.hasOwnProperty.call(d, 'sectionBgMediaOverlayEnabled') ||
      Object.prototype.hasOwnProperty.call(d, 'sectionBgMediaOverlayOpacity') ||
      Object.prototype.hasOwnProperty.call(d, 'sectionBgMediaOverlayColor')
    if (hasUnified) return d

    const legacyImage = String((d as any)?.backgroundImage || '').trim()
    if (!legacyImage) return d

    const legacyOverlayColor = String((d as any)?.backgroundOverlayColor || '').trim() || 'var(--color-text)'
    const legacyOverlayOpacity = clampNumber((d as any)?.backgroundOverlayOpacity, 45, 0, 90)

    return {
      ...(d as any),
      backgroundMode: 'image',
      sectionBgImage: legacyImage,
      sectionBgMediaOverlayEnabled: true,
      sectionBgMediaOverlayColor: legacyOverlayColor,
      sectionBgMediaOverlayOpacity: legacyOverlayOpacity,
    }
  }, [d])

  const skin = useBlockSkinAuto(skinData)

  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const selectOverrideElement = (key: string) => (event: any) => {
    if (!blockId) return
    event?.stopPropagation?.()
    setOverrideElement(blockId, key)
  }

  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 26
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 0
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 26
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 0

  const row1Text = String(d.row1Text ?? dividerMarquee01Default.row1Text).trim()
  const row2Text = String(d.row2Text ?? dividerMarquee01Default.row2Text).trim()
  const showRow2 = d.showRow2 !== false
  const separator = String(d.separator ?? dividerMarquee01Default.separator)
  const separatorOpacity = clampNumber(d.separatorOpacity, dividerMarquee01Default.separatorOpacity, 0, 1)
  const repeatCount = Math.round(clampNumber(d.repeatCount, dividerMarquee01Default.repeatCount, 4, 16))
  const rowGap = Math.round(clampNumber(d.rowGap, dividerMarquee01Default.rowGap, 6, 64))

  const row1Size = clampNumber(d.row1Size, dividerMarquee01Default.row1Size, 18, 96)
  const row2Size = clampNumber(d.row2Size, dividerMarquee01Default.row2Size, 16, 88)
  const row1Weight = String(d.row1Weight ?? dividerMarquee01Default.row1Weight)
  const row2Weight = String(d.row2Weight ?? dividerMarquee01Default.row2Weight)
  const row1LetterSpacing = Number.isFinite(d.row1LetterSpacing)
    ? `${d.row1LetterSpacing}em`
    : String(d.row1LetterSpacing ?? dividerMarquee01Default.row1LetterSpacing)
  const row2LetterSpacing = Number.isFinite(d.row2LetterSpacing)
    ? `${d.row2LetterSpacing}em`
    : String(d.row2LetterSpacing ?? dividerMarquee01Default.row2LetterSpacing)
  const row1Font = String(d.row1Font ?? dividerMarquee01Default.row1Font)
  const row2Font = String(d.row2Font ?? dividerMarquee01Default.row2Font)

  const baseToneTextColor = skin.tone === 'light' ? 'var(--color-background)' : 'var(--color-text)'

  const row1TextColor = String(d.row1TextColor ?? dividerMarquee01Default.row1TextColor).trim() || baseToneTextColor
  const row2TextColor = String(d.row2TextColor ?? dividerMarquee01Default.row2TextColor).trim() || baseToneTextColor
  const row1BgColor = String(d.row1BgColor ?? dividerMarquee01Default.row1BgColor).trim() || 'transparent'
  const row2BgColor = String(d.row2BgColor ?? dividerMarquee01Default.row2BgColor).trim() || 'transparent'

  const row1Speed = clampNumber(d.row1Speed, dividerMarquee01Default.row1Speed, 6, 60)
  const row2Speed = clampNumber(d.row2Speed, dividerMarquee01Default.row2Speed, 6, 60)
  const row1Direction = String(d.row1Direction ?? dividerMarquee01Default.row1Direction)
  const row2Direction = String(d.row2Direction ?? dividerMarquee01Default.row2Direction)
  const pauseOnHover = d.pauseOnHover === true

  const tiltEnabled = d.tiltEnabled === true
  const tiltCenterCross = d.tiltCenterCross === true
  const tiltAngleRow1 = clampNumber(d.tiltAngleRow1, dividerMarquee01Default.tiltAngleRow1, -25, 25)
  const tiltAngleRow2 = clampNumber(d.tiltAngleRow2, dividerMarquee01Default.tiltAngleRow2, -25, 25)
  const crossHeight = clampNumber(d.crossHeight, dividerMarquee01Default.crossHeight, 140, 420)
  const crossOffset = clampNumber(d.crossOffset, dividerMarquee01Default.crossOffset, -80, 80)
  const bandPaddingY = clampNumber(d.bandPaddingY, dividerMarquee01Default.bandPaddingY, 6, 48)
  const bandPaddingX = clampNumber(d.bandPaddingX, dividerMarquee01Default.bandPaddingX, 12, 120)

  const blockKey = String(blockId || 'divider-marquee-01').replace(/[^a-zA-Z0-9_-]/g, '')
  const keyLeft = `nb-marquee-${blockKey}-left`
  const keyRight = `nb-marquee-${blockKey}-right`

  const baseStyle: React.CSSProperties = {
    background: skin.background,
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
  }

  const rowCommon = {
    display: 'flex',
    alignItems: 'center',
    gap: 24,
    whiteSpace: 'nowrap' as const,
  }

  const elements = getElementOverridesMapByView(d?.overrides, (props as any)?.viewMode)
  const row1TextOverrides = elements.row1Text || {}
  const row2TextOverrides = elements.row2Text || {}
  const separatorOverrides = elements.separator || {}
  const row1BandOverrides = elements.row1Band || {}
  const row2BandOverrides = elements.row2Band || {}

  const buildSequence = (params: {
    text: string
    baseStyle: React.CSSProperties
    onTextClick: (event: any) => void
    onSeparatorClick: (event: any) => void
    overrideKeyText: string
    onTextCommit?: (nextValue: string) => void
  }) => {
    const items = Array.from({ length: repeatCount })
    return (
      <div className="flex items-center gap-6" style={{ ...rowCommon, ...params.baseStyle }}>
        {items.map((_, idx) => (
          <span key={idx} className="inline-flex items-center gap-4">
            <EditableText
              miniToolbar
              dataNbOverrideKey={params.overrideKeyText}
              as="span"
              enabled={canInlineEdit}
              value={params.text}
              onCommit={(nextValue) => params.onTextCommit?.(nextValue)}
              onClick={params.onTextClick}
            />
            {separator ? (
              <span
                onClick={params.onSeparatorClick}
                style={{ opacity: separatorOpacity, ...buildTextOverrideStyle(separatorOverrides) }}
                data-nb-override-key="separator"
              >
                {separator}
              </span>
            ) : null}
          </span>
        ))}
      </div>
    )
  }

  const fontFamilyRow1 = row1Font === 'body' ? 'var(--font-base, "Source Sans Pro", sans-serif)' : 'var(--font-heading, "Inter", sans-serif)'
  const fontFamilyRow2 = row2Font === 'body' ? 'var(--font-base, "Source Sans Pro", sans-serif)' : 'var(--font-heading, "Inter", sans-serif)'

  return (
        <section className="nb-divider-marquee-01" style={baseStyle}>
      <style>{`
@keyframes ${keyLeft} { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
@keyframes ${keyRight} { 0% { transform: translateX(-50%); } 100% { transform: translateX(0); } }
      `}</style>
      <div className="mx-auto" style={{ maxWidth: '100%' }}>
        <div
          style={{
            width: '100vw',
            marginLeft: 'calc(50% - 50vw)',
            marginRight: 'calc(50% - 50vw)',
          }}
        >
          <div className="overflow-hidden" style={{ paddingLeft, paddingRight }}>
            <div
              className="flex flex-col"
              style={
                tiltEnabled && tiltCenterCross
                  ? { position: 'relative', height: crossHeight, justifyContent: 'center', alignItems: 'center' }
                  : { gap: rowGap }
              }
            >
              <div
                className={pauseOnHover ? 'group' : undefined}
                style={
                  tiltEnabled && tiltCenterCross
                    ? {
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: `calc(50% + ${crossOffset}px)`,
                        transform: `translateY(-50%) rotate(${tiltAngleRow1}deg)`,
                        transformOrigin: 'center',
                        background: row1BgColor,
                        padding: `${bandPaddingY}px ${bandPaddingX}px`,
                        ...buildSurfaceOverrideStyle(row1BandOverrides),
                      }
                    : { background: row1BgColor, padding: `${bandPaddingY}px ${bandPaddingX}px`, ...buildSurfaceOverrideStyle(row1BandOverrides) }
                }
                onClick={selectOverrideElement('row1Band')}
              >
                <div
                  className="flex items-center"
                  style={{
                    width: 'max-content',
                    animation: `${row1Direction === 'right' ? keyRight : keyLeft} ${row1Speed}s linear infinite`,
                  }}
                >
                  <div className={pauseOnHover ? 'group-hover:[animation-play-state:paused]' : undefined} style={{ display: 'flex', gap: 48 }}>
                    {buildSequence({
                      text: row1Text,
                      baseStyle: {
                        color: row1TextColor,
                        fontWeight: row1Weight as any,
                        letterSpacing: row1LetterSpacing,
                        fontSize: sizeClamp(row1Size),
                        fontFamily: fontFamilyRow1,
                        ...buildTextOverrideStyle(row1TextOverrides),
                      },
                      onTextClick: selectOverrideElement('row1Text'),
                      onSeparatorClick: selectOverrideElement('separator'),
                      overrideKeyText: 'row1Text',
                      onTextCommit: (nextValue) => onUpdateBlock({ row1Text: nextValue }),
                    })}
                    {buildSequence({
                      text: row1Text,
                      baseStyle: {
                        color: row1TextColor,
                        fontWeight: row1Weight as any,
                        letterSpacing: row1LetterSpacing,
                        fontSize: sizeClamp(row1Size),
                        fontFamily: fontFamilyRow1,
                        ...buildTextOverrideStyle(row1TextOverrides),
                      },
                      onTextClick: selectOverrideElement('row1Text'),
                      onSeparatorClick: selectOverrideElement('separator'),
                      overrideKeyText: 'row1Text',
                      onTextCommit: (nextValue) => onUpdateBlock({ row1Text: nextValue }),
                    })}
                  </div>
                </div>
              </div>

              {showRow2 ? (
                <div
                  className={pauseOnHover ? 'group' : undefined}
                  style={
                    tiltEnabled && tiltCenterCross
                      ? {
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          top: `calc(50% + ${crossOffset}px)`,
                          transform: `translateY(-50%) rotate(${tiltAngleRow2}deg)`,
                          transformOrigin: 'center',
                          background: row2BgColor,
                          padding: `${bandPaddingY}px ${bandPaddingX}px`,
                          ...buildSurfaceOverrideStyle(row2BandOverrides),
                        }
                      : { background: row2BgColor, padding: `${bandPaddingY}px ${bandPaddingX}px`, ...buildSurfaceOverrideStyle(row2BandOverrides) }
                  }
                  onClick={selectOverrideElement('row2Band')}
                >
                  <div
                    className="flex items-center"
                    style={{
                      width: 'max-content',
                      animation: `${row2Direction === 'right' ? keyRight : keyLeft} ${row2Speed}s linear infinite`,
                    }}
                  >
                    <div className={pauseOnHover ? 'group-hover:[animation-play-state:paused]' : undefined} style={{ display: 'flex', gap: 48 }}>
                      {buildSequence({
                        text: row2Text,
                        baseStyle: {
                          color: row2TextColor,
                          fontWeight: row2Weight as any,
                          letterSpacing: row2LetterSpacing,
                          fontSize: sizeClamp(row2Size),
                          fontFamily: fontFamilyRow2,
                          ...buildTextOverrideStyle(row2TextOverrides),
                        },
                        onTextClick: selectOverrideElement('row2Text'),
                        onSeparatorClick: selectOverrideElement('separator'),
                        overrideKeyText: 'row2Text',
                        onTextCommit: (nextValue) => onUpdateBlock({ row2Text: nextValue }),
                      })}
                      {buildSequence({
                        text: row2Text,
                        baseStyle: {
                          color: row2TextColor,
                          fontWeight: row2Weight as any,
                          letterSpacing: row2LetterSpacing,
                          fontSize: sizeClamp(row2Size),
                          fontFamily: fontFamilyRow2,
                          ...buildTextOverrideStyle(row2TextOverrides),
                        },
                        onTextClick: selectOverrideElement('row2Text'),
                        onSeparatorClick: selectOverrideElement('separator'),
                        overrideKeyText: 'row2Text',
                        onTextCommit: (nextValue) => onUpdateBlock({ row2Text: nextValue }),
                      })}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
