import type { BlockDefinition } from '@/types'
import { ContactsMagazine01Editor } from './Editor'
import { contactsMagazine01Schema } from './schema'
import { contactsMagazine01Default } from './data'

export const ContactsMagazine01: BlockDefinition = {
  id: 'contacts-magazine-01',
  name: 'Контакты: карта справа',
  category: 'contacts',
  description: 'Две колонки: контакты слева, карта справа. Подходит для офиса или шоурума.',
  icon: 'fa-phone',
  tags: ['contacts', 'map', 'phone', 'email'],
  version: '1.0.0',
  schema: contactsMagazine01Schema,
  getDefaultData: () => contactsMagazine01Default,
  Editor: ContactsMagazine01Editor,
}

export default ContactsMagazine01
