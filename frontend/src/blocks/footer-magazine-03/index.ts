import type { BlockDefinition } from '@/types'
import { footerMagazine03Default } from './data'
import { footerMagazine03Schema } from './schema'
import { FooterMagazine03Editor } from './Editor'

export const FooterMagazine03: BlockDefinition = {
  id: 'footer-magazine-03',
  name: 'Подвал — Центр',
  category: 'footer',
  icon: 'fa-align-center',
  description: 'Минималистичный подвал с центрированной компоновкой.',
  version: '1.0.0',
  tags: ['footer', 'minimal', 'links'],
  schema: footerMagazine03Schema,
  getDefaultData: () => footerMagazine03Default,
  Editor: FooterMagazine03Editor,
}

export default FooterMagazine03
