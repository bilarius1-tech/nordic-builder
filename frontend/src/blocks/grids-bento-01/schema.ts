import { bentoGridSchema } from '@/blocks/_shared/grids/bentoGridSchema'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { BlockSchema } from '@/types'

export const gridsBento01Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

  ...bentoGridSchema,
  layoutStyle: {
    ...bentoGridSchema.layoutStyle,
    default: '01',
    showIf: () => false,
    disabledIf: () => true,
  },
}
