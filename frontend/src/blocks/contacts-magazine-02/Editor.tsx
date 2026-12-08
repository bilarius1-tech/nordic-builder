import type { BlockRenderProps } from '@/types'
import { ContactsMagazineBase } from '@/blocks/_shared/contacts/ContactsMagazineBase'

export function ContactsMagazine02Editor(props: BlockRenderProps) {
  return <ContactsMagazineBase {...props} variant="stack" />
}
