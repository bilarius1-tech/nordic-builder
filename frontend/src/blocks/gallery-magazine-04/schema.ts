import { galleryMagazineSchema } from '@/blocks/_shared/gallery/galleryMagazineSchema'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { BlockSchema } from '@/types'

export const galleryMagazine04Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

  ...galleryMagazineSchema,
  layoutStyle: {
    ...galleryMagazineSchema.layoutStyle,
    default: '04',
    showIf: () => false,
    disabledIf: () => true,
  },
  columnsDesktop: { ...galleryMagazineSchema.columnsDesktop, showIf: () => false },
}
