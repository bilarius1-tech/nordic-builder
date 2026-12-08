import type { BlockDefinition } from '@/types'
import { advantagesMagazine01Default } from './data'
import { advantagesMagazine01Schema } from './schema'
import { AdvantagesMagazine01Editor } from './Editor'

export const AdvantagesMagazine01: BlockDefinition = {
  id: 'advantages-magazine-01',
  name: 'Advantages Magazine 01 — Cards',
  category: 'advantages',
  icon: 'fa-star',
  description: 'Журнальные карточки преимуществ с иконками из медиабиблиотеки и настраиваемым цветом.',
  version: '1.0.0',
  tags: ['advantages', 'magazine', 'editorial', 'nordic'],
  schema: advantagesMagazine01Schema,
  getDefaultData: () => advantagesMagazine01Default,
  Editor: AdvantagesMagazine01Editor,
}
