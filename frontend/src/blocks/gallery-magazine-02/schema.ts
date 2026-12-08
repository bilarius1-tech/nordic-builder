import { galleryMagazineSchema } from '@/blocks/_shared/gallery/galleryMagazineSchema'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { BlockSchema } from '@/types'

export const galleryMagazine02Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

  ...galleryMagazineSchema,
  layoutStyle: {
    ...galleryMagazineSchema.layoutStyle,
    default: '02',
    showIf: () => false,
    disabledIf: () => true,
  },
}
