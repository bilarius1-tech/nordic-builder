import { stepsMagazineSchema } from '@/blocks/_shared/steps/stepsMagazineSchema'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { BlockSchema } from '@/types'

export const stepsMagazine01Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

	...stepsMagazineSchema,
	layoutStyle: {
		...stepsMagazineSchema.layoutStyle,
		default: '01',
		showIf: () => false,
		disabledIf: () => true,
	},
	heroImage: { ...stepsMagazineSchema.heroImage, showIf: () => false },
	heroImagePosition: { ...stepsMagazineSchema.heroImagePosition, showIf: () => false },
	heroRounded: { ...stepsMagazineSchema.heroRounded, showIf: () => false },

	showTopMedia: { ...stepsMagazineSchema.showTopMedia, showIf: () => false },
	mediaLayout: { ...stepsMagazineSchema.mediaLayout, showIf: () => false },
	mediaRounded: { ...stepsMagazineSchema.mediaRounded, showIf: () => false },
	media1: { ...stepsMagazineSchema.media1, showIf: () => false },
	media2: { ...stepsMagazineSchema.media2, showIf: () => false },
	media3: { ...stepsMagazineSchema.media3, showIf: () => false },
}
