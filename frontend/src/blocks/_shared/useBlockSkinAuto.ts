import { useMemo } from 'react'

import { computeBlockSkinAuto } from '@/blocks/_shared/blockSkin'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'

/**
 * Computes block skin like `computeBlockSkinAuto`, but also resolves `nb-asset://...`
 * for background-image/video-poster fields so CSS backgrounds work in the editor.
 */
export function useBlockSkinAuto(d: any) {
  const resolveUrl = useAssetUrlResolver()

  const rawSectionBgImage = String((d as any)?.sectionBgImage || '')
  const rawSectionBgVideoPoster = String((d as any)?.sectionBgVideoPoster || '')
  const rawSectionBgVideoSrc = String((d as any)?.sectionBgVideoSrc || '')

  const resolved = useMemo(() => {
    if (!d || typeof d !== 'object') return d

    const sectionBgImage = resolveUrl(rawSectionBgImage)
    const sectionBgVideoPoster = resolveUrl(rawSectionBgVideoPoster)
    const sectionBgVideoSrc = resolveUrl(rawSectionBgVideoSrc)

    // Only clone if we actually changed something to avoid useless renders.
    if (
      sectionBgImage === rawSectionBgImage &&
      sectionBgVideoPoster === rawSectionBgVideoPoster &&
      sectionBgVideoSrc === rawSectionBgVideoSrc
    ) {
      return d
    }

    return {
      ...(d as any),
      sectionBgImage,
      sectionBgVideoPoster,
      sectionBgVideoSrc,
    }
  }, [d, resolveUrl, rawSectionBgImage, rawSectionBgVideoPoster, rawSectionBgVideoSrc])

  return computeBlockSkinAuto(resolved)
}
