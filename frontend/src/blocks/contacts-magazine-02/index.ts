import type { BlockDefinition } from '@/types'
import { ContactsMagazine02Editor } from './Editor'
import { contactsMagazine02Schema } from './schema'
import { contactsMagazine02Default } from './data'

export const ContactsMagazine02: BlockDefinition = {
  id: 'contacts-magazine-02',
  name: 'Контакты: карта слева + карточка',
  category: 'contacts',
  description: 'Карта крупно, справа карточка с контактами и реквизитами.',
  icon: 'fa-map-location-dot',
  tags: ['contacts', 'map', 'card'],
  version: '1.0.0',
  schema: contactsMagazine02Schema,
  getDefaultData: () => contactsMagazine02Default,
  Editor: ContactsMagazine02Editor,
}

export default ContactsMagazine02
