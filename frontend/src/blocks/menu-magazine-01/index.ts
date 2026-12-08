import type { BlockDefinition } from '@/types'
import { menuMagazine01Default } from './data'
import { menuMagazine01Schema } from './schema'
import { MenuMagazine01Editor } from './Editor'

export const MenuMagazine01: BlockDefinition = {
  id: 'menu-magazine-01',
  name: 'Меню Magazine 01 — Сквозное',
  category: 'menu',
  icon: 'fa-bars',
  description: 'Сквозное меню: логотип, страницы, доп. пункты (2 уровня), соцкнопки, телефон и CTA. На мобилках — гамбургер.',
  version: '1.0.0',
  tags: ['menu', 'header', 'navigation'],
  schema: menuMagazine01Schema,
  getDefaultData: () => menuMagazine01Default,
  Editor: MenuMagazine01Editor,
}
