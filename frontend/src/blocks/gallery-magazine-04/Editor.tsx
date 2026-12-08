import type { BlockRenderProps } from '@/types'
import { GalleryMagazineEditorBase } from '@/blocks/_shared/gallery/GalleryMagazineEditor'

export function GalleryMagazine04Editor(props: BlockRenderProps) {
  return <GalleryMagazineEditorBase {...props} forcedVariant="04" />
}
