import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { contactsMagazineSchema } from '@/blocks/_shared/contacts/contactsSchema'

export const contactsMagazine01Schema: BlockSchema = {
	...makeSectionSkinSchema(),
	...(contactsMagazineSchema as any),
}
