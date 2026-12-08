import type { BlockDefinition } from '@/types'
import { faqMagazine01Default } from './data'
import { faqMagazine01Schema } from './schema'
import { FaqMagazine01Editor } from './Editor'

export const FaqMagazine01: BlockDefinition = {
  id: 'faq-magazine-01',
  name: 'FAQ Magazine 01 — Минимал аккордеон',
  category: 'faq',
  icon: 'fa-circle-question',
  description: 'Современный журнальный FAQ: чистая типографика, номера, аккуратные разделители. Поддерживает single/multiple.',
  version: '1.0.0',
  tags: ['faq', 'accordion', 'magazine', 'nordic'],
  schema: faqMagazine01Schema,
  getDefaultData: () => faqMagazine01Default,
  Editor: FaqMagazine01Editor,
}
