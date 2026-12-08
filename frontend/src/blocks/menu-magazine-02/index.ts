import type { BlockDefinition } from '@/types'
import { menuMagazine02Default } from './data'
import { menuMagazine02Schema } from './schema'
import { MenuMagazine02Editor } from './Editor'

export const MenuMagazine02: BlockDefinition = {
  id: 'menu-magazine-02',
  name: 'Меню Magazine 02 — Минимализм (логотип по центру)',
  category: 'menu',
  icon: 'fa-bars',
  description: 'Сквозное меню в минимализме: логотип по центру, меню ниже. Без соцсетей/телефона/CTA. Есть 2 уровня и гамбургер на мобилках.',
  version: '1.0.0',
  tags: ['menu', 'header', 'navigation', 'minimal'],
  schema: menuMagazine02Schema,
  getDefaultData: () => menuMagazine02Default,
  Editor: MenuMagazine02Editor,
}
