import type { BlockDefinition } from '@/types'
import { stepsMagazine01Default } from './data'
import { stepsMagazine01Schema } from './schema'
import { StepsMagazine01Editor } from './Editor'

export const StepsMagazine01: BlockDefinition = {
  id: 'steps-magazine-01',
  name: 'Этапы Magazine 01 — Карточки',
  category: 'steps',
  icon: 'fa-route',
  description: 'Журнальная сетка этапов: карточки с иконками, фото и нумерацией. Поддерживает смену фона/тона и цвета текста.',
  version: '1.0.0',
  tags: ['steps', 'process', 'magazine', 'nordic'],
  schema: stepsMagazine01Schema,
  getDefaultData: () => stepsMagazine01Default,
  Editor: StepsMagazine01Editor,
}
