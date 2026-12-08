import type { BlockDefinition } from '@/types'
import { partnersTeam02Default } from './data'
import { partnersTeam02Schema } from './schema'
import { PartnersTeam02Editor } from './Editor'

export const PartnersTeam02: BlockDefinition = {
  id: 'partners-team-02',
  name: 'Команда 02 (список 6)',
  category: 'team',
  icon: 'fa-people-group',
  description: 'Компактный список сотрудников: аватар + имя/должность + соцсети.',
  version: '1.0.0',
  tags: ['team', 'about', 'people', 'social'],
  schema: partnersTeam02Schema,
  getDefaultData: () => partnersTeam02Default,
  Editor: PartnersTeam02Editor,
}

export default PartnersTeam02
