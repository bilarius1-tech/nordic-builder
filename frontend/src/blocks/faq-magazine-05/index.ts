import type { BlockDefinition } from '@/types'
import { faqMagazine05Default } from './data'
import { faqMagazine05Schema } from './schema'
import { FaqMagazine05Editor } from './Editor'

export const FaqMagazine05: BlockDefinition = {
  id: 'faq-magazine-05',
  name: 'FAQ Magazine 05 — Sidepanel',
  category: 'faq',
  icon: 'fa-columns',
  description: 'FAQ с контекстным sidepanel (текст + фото) и аккордеоном. На мобайле — 1 колонка.',
  version: '1.0.0',
  tags: ['faq', 'accordion', 'aside', 'magazine', 'nordic'],
  schema: faqMagazine05Schema,
  getDefaultData: () => faqMagazine05Default,
  Editor: FaqMagazine05Editor,
}
