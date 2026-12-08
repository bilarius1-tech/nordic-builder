import type { BlockDefinition } from '@/types'
import { advantagesMagazine11Default } from './data'
import { advantagesMagazine11Schema } from './schema'
import { AdvantagesMagazine11Editor } from './Editor'

export const AdvantagesMagazine11: BlockDefinition = {
  id: 'advantages-magazine-11',
  name: 'Advantages Magazine 11 — Proof Tape',
  category: 'advantages',
  icon: 'fa-clipboard-check',
  description: 'Лента доказательств: фото, кейс и измеримый результат в карточках.',
  version: '1.0.0',
  tags: ['advantages', 'magazine', 'proof', 'testimonials'],
  schema: advantagesMagazine11Schema,
  getDefaultData: () => advantagesMagazine11Default,
  Editor: AdvantagesMagazine11Editor,
}
