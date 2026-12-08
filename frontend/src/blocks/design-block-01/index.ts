import type { BlockDefinition } from '@/types'
import { designBlock01Default } from './data'
import { designBlock01Schema } from './schema'
import { DesignBlock01Editor } from './Editor'

export const DesignBlock01: BlockDefinition = {
  id: 'design-block-01',
  name: 'Дизайн блок',
  category: 'custom',
  icon: 'fa-pen-ruler',
  description: 'Секция “с нуля” как Zero-блок: элементы (текст/картинка/кнопка/фигура/иконка) с позиционированием и адаптивом через 768/480. Экспорт — чистый HTML/CSS.',
  version: '0.1.0',
  tags: ['zero', 'design', 'custom'],
  schema: designBlock01Schema,
  getDefaultData: () => designBlock01Default,
  Editor: DesignBlock01Editor,
}
