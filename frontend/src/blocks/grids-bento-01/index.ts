import type { BlockDefinition } from '@/types'
import { gridsBento01Default } from './data'
import { gridsBento01Schema } from './schema'
import { GridsBento01Editor } from './Editor'

export const GridsBento01: BlockDefinition = {
  id: 'grids-bento-01',
  name: 'Сетки Bento 01 — 3 колонки',
  category: 'grids',
  icon: 'fa-border-all',
  description: 'Bento-сетка в 3 колонки: 4 карточки с иконками, текстом и медиа. В Mobile Preview — одна колонка.',
  version: '1.0.0',
  tags: ['grids', 'bento', 'cards', 'magazine', 'nordic'],
  schema: gridsBento01Schema,
  getDefaultData: () => gridsBento01Default,
  Editor: GridsBento01Editor,
}
