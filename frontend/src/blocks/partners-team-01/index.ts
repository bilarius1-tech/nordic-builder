import type { BlockDefinition } from '@/types'
import { partnersTeam01Default } from './data'
import { partnersTeam01Schema } from './schema'
import { PartnersTeam01Editor } from './Editor'

export const PartnersTeam01: BlockDefinition = {
  id: 'partners-team-01',
  name: 'Команда 01 (карточки 3)',
  category: 'team',
  icon: 'fa-people-group',
  description: 'Секция «Наша команда» на 3 карточки: фото, должность, соцсети.',
  version: '1.0.0',
  tags: ['team', 'about', 'people', 'social'],
  schema: partnersTeam01Schema,
  getDefaultData: () => partnersTeam01Default,
  Editor: PartnersTeam01Editor,
}

export default PartnersTeam01
