import type { BlockDefinition } from '@/types'
import { footerMagazine01Default } from './data'
import { footerMagazine01Schema } from './schema'
import { FooterMagazine01Editor } from './Editor'

export const FooterMagazine01: BlockDefinition = {
  id: 'footer-magazine-01',
  name: 'Подвал — Магазин',
  category: 'footer',
  icon: 'fa-shoe-prints',
  description: 'Подвал с автоменю страниц, колонками ссылок и контактами.',
  version: '1.0.0',
  tags: ['footer', 'menu', 'links'],
  schema: footerMagazine01Schema,
  getDefaultData: () => footerMagazine01Default,
  Editor: FooterMagazine01Editor,
}

export default FooterMagazine01
