import type { BlockDefinition } from '@/types'
import { teamGrid01Default } from './data'
import { teamGrid01Schema } from './schema'
import { TeamGrid01Editor } from './Editor'

export const TeamGrid01: BlockDefinition = {
  id: 'team-grid-01',
  name: 'Team Grid 01',
  category: 'team',
  icon: 'fa-users',
  description: 'Команда с live-подключением к InstantCMS.',
  version: '1.0.0',
  tags: ['team', 'cms', 'dynamic', 'instant'],
  schema: teamGrid01Schema,
  getDefaultData: () => teamGrid01Default,
  Editor: TeamGrid01Editor,
  contentBinding: {
    supported: true,
    defaultEntityType: 'team',
    entityTypes: ['team'],
    mappingPreset: 'teamGrid',
    supportsManualFallback: true,
  },
}
